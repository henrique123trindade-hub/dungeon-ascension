import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  Timestamp,
  where,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { CLASSES } from '../data/classes';
import {
  buildLeaderboardId,
  createDefaultCompetitiveStats,
  evaluateMilestoneCompetitiveTitles,
  evaluateRankBasedTitles,
  getPeriodKey,
  RANKING_CATEGORY_MAP,
  type RankingCategoryId,
  type RankingPeriod,
} from '../data/rankings';
import type {
  AvatarId,
  ClassId,
  CompetitiveStats,
  PlayerProfileData,
  RecordBannerPayload,
  SaveData,
} from '../types';

export interface LeaderboardEntry {
  uid: string;
  username: string;
  avatarId: AvatarId;
  equippedTitle: string;
  classId: ClassId;
  score: number;
  category: RankingCategoryId;
  periodKey: string;
  boardId: string;
  lastRunId: string;
  updatedAtIso: string;
}

export interface LeaderboardPageResult {
  boardId: string;
  periodKey: string;
  entries: LeaderboardEntry[];
  lastDoc: DocumentSnapshot | null;
  hasMore: boolean;
  totalEntries: number;
}

export interface PlayerBoardRankResult {
  entry: LeaderboardEntry;
  rank: number;
  totalEntries: number;
}

export interface PublicPlayerProfile {
  uid: string;
  username: string;
  avatarId: AvatarId;
  equippedTitle: string;
  favoriteClass: ClassId;
  publicProfile: boolean;
  bestFloor: number;
  bestLevel: number;
  totalKills: number;
  totalBossKills: number;
  totalRuns: number;
  totalPlayTimeSec: number;
  ascensionLevel: number;
  achievementsCount: number;
  competitive: CompetitiveStats;
  createdAtIso: string;
}

export interface RankingSyncInput {
  profile: PlayerProfileData;
  save: SaveData;
  kind: 'run_end' | 'ascension' | 'career_sync';
  runId: string;
  classId: ClassId;
  floor: number;
  level: number;
  kills: number;
  bossesKilled: number;
  maxCombo: number;
  goldEarned: number;
  highestSingleHit: number;
  durationSec: number;
  damageTakenTotal: number;
  noDamageFloor10: boolean;
  isTestMode: boolean;
}

export interface RankingSyncOutcome {
  synced: boolean;
  rejectedReasons: string[];
  banners: Array<Omit<RecordBannerPayload, 'id'>>;
  newlyUnlockedTitles: string[];
}

interface ValidationApiResponse {
  ok: boolean;
  legitimate: boolean;
  duplicate?: boolean;
  rejectedReasons: string[];
  validationToken?: string;
  sanitized?: {
    runId: string;
    kind: 'run_end' | 'ascension' | 'career_sync';
    classId: ClassId;
    floor: number;
    level: number;
    kills: number;
    bossesKilled: number;
    maxCombo: number;
    goldEarned: number;
    highestSingleHit: number;
    durationSec: number;
    noDamageFloor10: boolean;
    ascensionLevel: number;
    careerTotals: {
      bestFloor: number;
      bestLevel: number;
      totalKills: number;
      totalBossKills: number;
      highestCombo: number;
      totalGoldEarned: number;
      highestSingleHit: number;
      ascensionLevel: number;
      classBestFloors: Partial<Record<ClassId, number>>;
    };
  };
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function parseEntryDoc(snap: DocumentSnapshot): LeaderboardEntry | null {
  if (!snap.exists()) return null;
  const d = snap.data();
  if (!d) return null;
  return {
    uid: String(d.uid ?? snap.id),
    username: String(d.username ?? 'Ascendente'),
    avatarId: (d.avatarId as AvatarId) ?? 'crest_emblem',
    equippedTitle: String(d.equippedTitle ?? 'novato_masmorra'),
    classId: (d.classId as ClassId) ?? 'warrior',
    score: typeof d.score === 'number' && Number.isFinite(d.score) ? Math.floor(d.score) : 0,
    category: (d.category as RankingCategoryId) ?? 'highest_floor',
    periodKey: String(d.periodKey ?? 'all_time'),
    boardId: String(d.boardId ?? ''),
    lastRunId: String(d.lastRunId ?? ''),
    updatedAtIso: tsToIso(d.updatedAt),
  };
}

function parseCompetitiveStats(raw: unknown): CompetitiveStats {
  const def = createDefaultCompetitiveStats();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  const classBestFloors: Partial<Record<ClassId, number>> = {};
  if (obj.classBestFloors && typeof obj.classBestFloors === 'object') {
    for (const [k, v] of Object.entries(obj.classBestFloors as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        classBestFloors[k as ClassId] = Math.floor(v);
      }
    }
  }
  const unlockedTitles = Array.isArray(obj.unlockedTitles)
    ? obj.unlockedTitles.filter((t): t is string => typeof t === 'string').slice(0, 32)
    : [];

  return {
    highestCombo: typeof obj.highestCombo === 'number' && Number.isFinite(obj.highestCombo) ? Math.floor(obj.highestCombo) : 0,
    totalGoldEarned: typeof obj.totalGoldEarned === 'number' && Number.isFinite(obj.totalGoldEarned) ? Math.floor(obj.totalGoldEarned) : 0,
    highestSingleHit: typeof obj.highestSingleHit === 'number' && Number.isFinite(obj.highestSingleHit) ? Math.floor(obj.highestSingleHit) : 0,
    noDamageFloor10: Boolean(obj.noDamageFloor10),
    classBestFloors,
    unlockedTitles,
  };
}

export async function fetchLeaderboardPage(params: {
  category: RankingCategoryId;
  period: RankingPeriod;
  classId?: ClassId;
  pageSize?: number;
  cursor?: DocumentSnapshot | null;
}): Promise<LeaderboardPageResult> {
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
  const periodKey = getPeriodKey(params.period);
  const boardId = buildLeaderboardId(params.category, periodKey, params.classId);
  const colRef = collection(db, 'leaderboards', boardId, 'entries');

  const q = params.cursor
    ? query(colRef, orderBy('score', 'desc'), startAfter(params.cursor), limit(pageSize + 1))
    : query(colRef, orderBy('score', 'desc'), limit(pageSize + 1));

  const [snap, countSnap] = await Promise.all([
    getDocs(q),
    getCountFromServer(colRef).catch(() => null),
  ]);

  const docs = snap.docs;
  const hasMore = docs.length > pageSize;
  const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
  const entries: LeaderboardEntry[] = [];
  for (const d of pageDocs) {
    const parsed = parseEntryDoc(d);
    if (parsed) entries.push(parsed);
  }

  return {
    boardId,
    periodKey,
    entries,
    lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
    hasMore,
    totalEntries: countSnap ? countSnap.data().count : entries.length,
  };
}

export async function fetchPlayerBoardRank(params: {
  category: RankingCategoryId;
  period: RankingPeriod;
  classId?: ClassId;
  uid: string;
}): Promise<PlayerBoardRankResult | null> {
  const periodKey = getPeriodKey(params.period);
  const boardId = buildLeaderboardId(params.category, periodKey, params.classId);
  const colRef = collection(db, 'leaderboards', boardId, 'entries');
  const docSnap = await getDoc(doc(colRef, params.uid));
  const entry = parseEntryDoc(docSnap);
  if (!entry) return null;

  const [aheadSnap, totalSnap] = await Promise.all([
    getCountFromServer(query(colRef, where('score', '>', entry.score))),
    getCountFromServer(colRef),
  ]);

  return {
    entry,
    rank: aheadSnap.data().count + 1,
    totalEntries: totalSnap.data().count,
  };
}

export async function fetchPublicPlayerProfile(targetUid: string): Promise<PublicPlayerProfile | null> {
  if (!targetUid || !/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid)) return null;
  try {
    const snap = await getDoc(doc(db, 'players', targetUid));
    if (!snap.exists()) return null;
    const p = snap.data();
    if (!p) return null;
    return {
      uid: targetUid,
      username: String(p.username ?? 'Ascendente'),
      avatarId: (p.avatarId as AvatarId) ?? 'crest_emblem',
      equippedTitle: String(p.equippedTitle ?? 'novato_masmorra'),
      favoriteClass: (p.favoriteClass as ClassId) ?? 'warrior',
      publicProfile: Boolean(p.publicProfile),
      bestFloor: Number(p.bestFloor ?? 0),
      bestLevel: Number(p.bestLevel ?? 1),
      totalKills: Number(p.totalKills ?? 0),
      totalBossKills: Number(p.totalBossKills ?? 0),
      totalRuns: Number(p.totalRuns ?? 0),
      totalPlayTimeSec: Number(p.totalPlayTimeSec ?? 0),
      ascensionLevel: Number(p.ascensionLevel ?? 0),
      achievementsCount: Number(p.achievementsCount ?? 0),
      competitive: parseCompetitiveStats(p.competitive),
      createdAtIso: tsToIso(p.createdAt),
    };
  } catch {
    return null;
  }
}

interface BoardWriteSpec {
  category: RankingCategoryId;
  period: RankingPeriod;
  periodKey: string;
  boardId: string;
  classId: ClassId;
  mode: 'max' | 'delta';
  value: number;
}

function buildBoardWriteSpecs(
  sanitized: NonNullable<ValidationApiResponse['sanitized']>,
  now: Date
): BoardWriteSpec[] {
  const specs: BoardWriteSpec[] = [];
  const weeklyKey = getPeriodKey('weekly', now);
  const monthlyKey = getPeriodKey('monthly', now);
  const allTimeKey = 'all_time';

  const pushMax = (category: RankingCategoryId, runVal: number, careerVal: number, classId: ClassId) => {
    if (careerVal > 0) {
      specs.push({
        category,
        period: 'all_time',
        periodKey: allTimeKey,
        boardId: buildLeaderboardId(category, allTimeKey, classId),
        classId,
        mode: 'max',
        value: careerVal,
      });
    }
    if (runVal > 0 && sanitized.kind === 'run_end') {
      specs.push({
        category,
        period: 'weekly',
        periodKey: weeklyKey,
        boardId: buildLeaderboardId(category, weeklyKey, classId),
        classId,
        mode: 'max',
        value: runVal,
      });
      specs.push({
        category,
        period: 'monthly',
        periodKey: monthlyKey,
        boardId: buildLeaderboardId(category, monthlyKey, classId),
        classId,
        mode: 'max',
        value: runVal,
      });
    }
  };

  const pushCumulative = (category: RankingCategoryId, runDelta: number, careerTotal: number, classId: ClassId) => {
    if (careerTotal > 0) {
      specs.push({
        category,
        period: 'all_time',
        periodKey: allTimeKey,
        boardId: buildLeaderboardId(category, allTimeKey, classId),
        classId,
        mode: 'max',
        value: careerTotal,
      });
    }
    if (runDelta > 0) {
      specs.push({
        category,
        period: 'weekly',
        periodKey: weeklyKey,
        boardId: buildLeaderboardId(category, weeklyKey, classId),
        classId,
        mode: 'delta',
        value: runDelta,
      });
      specs.push({
        category,
        period: 'monthly',
        periodKey: monthlyKey,
        boardId: buildLeaderboardId(category, monthlyKey, classId),
        classId,
        mode: 'delta',
        value: runDelta,
      });
    }
  };

  const c = sanitized.careerTotals;

  if (sanitized.kind === 'ascension') {
    pushCumulative('ascensions', 1, c.ascensionLevel, sanitized.classId);
    return specs;
  }

  pushMax('highest_floor', sanitized.floor, c.bestFloor, sanitized.classId);
  pushMax('highest_level', sanitized.level, c.bestLevel, sanitized.classId);
  pushMax('highest_combo', sanitized.maxCombo, c.highestCombo, sanitized.classId);
  pushMax('highest_hit', sanitized.highestSingleHit, c.highestSingleHit, sanitized.classId);

  const classCareerBest = Math.max(sanitized.floor, c.classBestFloors[sanitized.classId] ?? 0);
  pushMax('class_master', sanitized.floor, classCareerBest, sanitized.classId);

  pushCumulative('total_kills', sanitized.kind === 'run_end' ? sanitized.kills : 0, c.totalKills, sanitized.classId);
  pushCumulative('boss_kills', sanitized.kind === 'run_end' ? sanitized.bossesKilled : 0, c.totalBossKills, sanitized.classId);
  pushCumulative('total_gold', sanitized.kind === 'run_end' ? sanitized.goldEarned : 0, c.totalGoldEarned, sanitized.classId);
  pushCumulative('ascensions', 0, c.ascensionLevel, sanitized.classId);

  return specs;
}

/**
 * Validates a legitimate run or ascension through Express `/api/rankings/validate`,
 * writes verified entries to Firestore `/leaderboards/{boardId}/entries/{uid}`,
 * evaluates rank-based competitive titles, and returns non-intrusive rank notifications.
 */
export async function submitValidatedRankingUpdate(
  input: RankingSyncInput
): Promise<RankingSyncOutcome> {
  if (input.isTestMode || !input.profile.publicProfile) {
    return { synced: false, rejectedReasons: [], banners: [], newlyUnlockedTitles: [] };
  }

  const comp = input.save.competitive ?? createDefaultCompetitiveStats();
  const requestBody = {
    uid: input.profile.uid,
    runId: input.runId,
    kind: input.kind,
    classId: input.classId,
    floor: Math.floor(input.floor),
    level: Math.floor(input.level),
    kills: Math.floor(input.kills),
    bossesKilled: Math.floor(input.bossesKilled),
    maxCombo: Math.floor(input.maxCombo),
    goldEarned: Math.floor(input.goldEarned),
    highestSingleHit: Math.floor(input.highestSingleHit),
    durationSec: Math.floor(input.durationSec),
    damageTakenTotal: Math.floor(input.damageTakenTotal),
    noDamageFloor10: Boolean(input.noDamageFloor10),
    ascensionLevel: Math.floor(input.save.ascensionLevel),
    isTestMode: Boolean(input.isTestMode),
    careerTotals: {
      bestFloor: Math.floor(input.save.bestFloor),
      bestLevel: Math.floor(input.save.bestLevel),
      totalKills: Math.floor(input.save.totalKills),
      totalBossKills: Math.floor(input.save.totalBossKills),
      highestCombo: Math.floor(comp.highestCombo),
      totalGoldEarned: Math.floor(comp.totalGoldEarned),
      highestSingleHit: Math.floor(comp.highestSingleHit),
      ascensionLevel: Math.floor(input.save.ascensionLevel),
      classBestFloors: comp.classBestFloors,
    },
  };

  let verdict: ValidationApiResponse | null = null;
  try {
    const res = await fetch('/api/rankings/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'DungeonAscension',
      },
      body: JSON.stringify(requestBody),
    });
    verdict = (await res.json().catch(() => null)) as ValidationApiResponse | null;
  } catch {
    return {
      synced: false,
      rejectedReasons: ['Servidor de validação indisponível no momento.'],
      banners: [],
      newlyUnlockedTitles: [],
    };
  }

  if (!verdict || !verdict.ok || !verdict.legitimate || !verdict.sanitized || !verdict.validationToken) {
    return {
      synced: false,
      rejectedReasons: verdict?.rejectedReasons ?? ['Validação de ranking recusada.'],
      banners: [],
      newlyUnlockedTitles: [],
    };
  }

  const sanitized = verdict.sanitized;
  const validationToken = verdict.validationToken;
  const now = new Date();
  const specs = buildBoardWriteSpecs(sanitized, now);

  const improvedBoards: Array<{ category: RankingCategoryId; period: RankingPeriod; classId: ClassId; score: number }> = [];

  // Process board writes in small parallel batches to stay responsive & never spam
  const BATCH_SIZE = 4;
  for (let i = 0; i < specs.length; i += BATCH_SIZE) {
    const batch = specs.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (spec) => {
        const catDef = RANKING_CATEGORY_MAP[spec.category];
        const ref = doc(db, 'leaderboards', spec.boardId, 'entries', input.profile.uid);
        try {
          const updatedScore = await runTransaction(db, async (tx) => {
            const snap = await tx.get(ref);
            let prevScore = 0;
            let prevLastRunId = '';
            if (snap.exists()) {
              const d = snap.data();
              prevScore = typeof d.score === 'number' && Number.isFinite(d.score) ? Math.floor(d.score) : 0;
              prevLastRunId = typeof d.lastRunId === 'string' ? d.lastRunId : '';
            }

            let nextScore = prevScore;
            if (spec.mode === 'max') {
              nextScore = Math.max(prevScore, spec.value);
            } else {
              // Idempotent delta accumulation for weekly/monthly buckets
              if (prevLastRunId === sanitized.runId) {
                return null;
              }
              nextScore = prevScore + spec.value;
            }

            nextScore = Math.min(catDef.maxAllowedScore, Math.max(0, Math.floor(nextScore)));
            if (nextScore <= 0) return null;
            if (snap.exists() && nextScore < prevScore) return null;

            const shouldWrite =
              !snap.exists() ||
              nextScore > prevScore ||
              snap.data()?.username !== input.profile.username ||
              snap.data()?.avatarId !== input.profile.avatarId ||
              snap.data()?.equippedTitle !== input.profile.equippedTitle;

            if (!shouldWrite) return null;

            tx.set(ref, {
              uid: input.profile.uid,
              username: input.profile.username,
              avatarId: input.profile.avatarId,
              equippedTitle: input.profile.equippedTitle,
              classId: spec.classId,
              score: nextScore,
              category: spec.category,
              periodKey: spec.periodKey,
              boardId: spec.boardId,
              lastRunId: sanitized.runId,
              isLegitimate: true,
              validationToken,
              updatedAt: serverTimestamp(),
            });

            return nextScore > prevScore ? nextScore : null;
          });

          if (updatedScore !== null) {
            improvedBoards.push({
              category: spec.category,
              period: spec.period,
              classId: spec.classId,
              score: updatedScore,
            });
          }
        } catch {
          // Non-fatal per board so one transient conflict never breaks remaining boards or gameplay
        }
      })
    );
  }

  // Evaluate exact ranks on key all_time boards to award rank-based titles & subtle banners
  const banners: Array<Omit<RecordBannerPayload, 'id'>> = [];
  const rankCheckTargets: Array<{ category: RankingCategoryId; classId?: ClassId }> = [
    { category: 'highest_floor' },
    { category: 'total_kills' },
    { category: 'boss_kills' },
    { category: 'class_master', classId: sanitized.classId },
  ];

  const evaluatedRanks: Array<{ category: RankingCategoryId; rank: number; classId?: ClassId }> = [];
  await Promise.all(
    rankCheckTargets.map(async (target) => {
      try {
        const res = await fetchPlayerBoardRank({
          category: target.category,
          period: 'all_time',
          classId: target.classId,
          uid: input.profile.uid,
        });
        if (res) {
          evaluatedRanks.push({ category: target.category, rank: res.rank, classId: target.classId });
        }
      } catch {
        // Ignore transient rank count failure
      }
    })
  );

  // Build concise, non-spammy rank notifications only for improved all_time boards
  const improvedAllTimeSet = new Set(
    improvedBoards.filter((b) => b.period === 'all_time').map((b) => b.category)
  );
  for (const r of evaluatedRanks) {
    if (!improvedAllTimeSet.has(r.category)) continue;
    if (r.category === 'class_master' && r.classId && r.rank <= 10) {
      const clsName = CLASSES[r.classId]?.name ?? r.classId;
      banners.push({
        title: `Top ${r.rank} de ${clsName}!`,
        detail: `Você entrou no Top 10 de ${clsName} no Hall dos Ascendentes.`,
        accent: 'gold',
      });
    } else if (r.rank === 1) {
      const catName = RANKING_CATEGORY_MAP[r.category].name;
      banners.push({
        title: `1º Lugar Global — ${catName}!`,
        detail: 'Seu nome agora lidera o topo do Hall dos Ascendentes.',
        accent: 'gold',
      });
    } else if (r.rank <= 10) {
      const catName = RANKING_CATEGORY_MAP[r.category].name;
      banners.push({
        title: `Top 10 Global — ${catName}!`,
        detail: `Posição atual: #${r.rank} no ranking global.`,
        accent: 'arcane',
      });
    } else if (r.rank <= 100) {
      const catName = RANKING_CATEGORY_MAP[r.category].name;
      banners.push({
        title: 'Você alcançou o Top 100 global!',
        detail: `Posição #${r.rank} em ${catName}.`,
        accent: 'emerald',
      });
    }
  }

  const prevTitles = new Set(comp.unlockedTitles);
  const milestoneTitles = evaluateMilestoneCompetitiveTitles(input.save);
  const rankTitles = evaluateRankBasedTitles(evaluatedRanks);
  const newlyUnlockedTitles: string[] = [];
  for (const tid of [...milestoneTitles, ...rankTitles]) {
    if (!prevTitles.has(tid)) {
      newlyUnlockedTitles.push(tid);
      prevTitles.add(tid);
    }
  }

  return {
    synced: true,
    rejectedReasons: [],
    banners: banners.slice(0, 2),
    newlyUnlockedTitles,
  };
}

/**
 * Keeps a player's existing active leaderboard rows aligned whenever they customize
 * their username, avatar, or equipped title — without modifying scores.
 */
export async function syncProfileAppearanceToLeaderboards(
  profile: PlayerProfileData,
  save: SaveData
): Promise<void> {
  if (!profile.publicProfile) return;
  const now = new Date();
  const periods = ['all_time', getPeriodKey('weekly', now), getPeriodKey('monthly', now)];
  const categories: RankingCategoryId[] = [
    'highest_floor',
    'total_kills',
    'boss_kills',
    'highest_level',
    'highest_combo',
    'total_gold',
    'ascensions',
    'highest_hit',
  ];

  const boardIds: string[] = [];
  for (const cat of categories) {
    for (const p of periods) {
      boardIds.push(buildLeaderboardId(cat, p));
    }
  }
  const playedClasses = new Set<ClassId>([
    profile.favoriteClass,
    save.selectedClass,
    ...(Object.keys(save.competitive?.classBestFloors ?? {}) as ClassId[]),
  ]);
  for (const cls of playedClasses) {
    for (const p of periods) {
      boardIds.push(buildLeaderboardId('class_master', p, cls));
    }
  }

  const BATCH = 6;
  for (let i = 0; i < boardIds.length; i += BATCH) {
    await Promise.all(
      boardIds.slice(i, i + BATCH).map(async (boardId) => {
        const ref = doc(db, 'leaderboards', boardId, 'entries', profile.uid);
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(ref);
            if (!snap.exists()) return;
            const d = snap.data();
            if (
              d.username === profile.username &&
              d.avatarId === profile.avatarId &&
              d.equippedTitle === profile.equippedTitle
            ) {
              return;
            }
            tx.update(ref, {
              username: profile.username,
              avatarId: profile.avatarId,
              equippedTitle: profile.equippedTitle,
              updatedAt: serverTimestamp(),
            });
          });
        } catch {
          // Non-fatal appearance sync
        }
      })
    );
  }
}
