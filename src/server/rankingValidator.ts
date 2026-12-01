import crypto from 'node:crypto';
import type { ClassId } from '../game/types';

export interface RankingSubmissionPayload {
  uid: string;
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
  damageTakenTotal: number;
  noDamageFloor10: boolean;
  ascensionLevel: number;
  isTestMode: boolean;
  careerTotals?: {
    bestFloor: number;
    bestLevel: number;
    totalKills: number;
    totalBossKills: number;
    highestCombo: number;
    totalGoldEarned: number;
    highestSingleHit: number;
    ascensionLevel: number;
    classBestFloors?: Partial<Record<ClassId, number>>;
  };
}

export interface SanitizedRankingMetrics {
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
}

export interface RankingValidationVerdict {
  ok: boolean;
  legitimate: boolean;
  duplicate?: boolean;
  rejectedReasons: string[];
  validationToken?: string;
  sanitized?: SanitizedRankingMetrics;
}

const VALID_CLASSES = new Set<ClassId>([
  'warrior',
  'assassin',
  'mage',
  'necromancer',
  'archer',
  'slatt',
  'farid',
  'baldasso',
]);

const SERVER_SIGNING_SECRET =
  process.env.RANKING_HMAC_SECRET ||
  crypto.createHash('sha256').update(`dungeon_ascension_ranking_v1_${process.cwd()}`).digest('hex');

function isFiniteNonNegInt(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

function toSafeInt(val: unknown, min: number, max: number): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  const n = Math.floor(val);
  if (n < min || n > max) return null;
  return n;
}

/**
 * Bounded in-memory deduplication store preventing replayed runId submissions
 * from inflating weekly/monthly cumulative scores.
 */
export class RunSubmissionDeduplicator {
  private readonly entries = new Map<string, number>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(ttlMs = 24 * 60 * 60 * 1000, maxEntries = 10_000) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }

  public hasSeen(uid: string, runId: string, kind: string, now = Date.now()): boolean {
    const key = `${uid}:${kind}:${runId}`;
    const exp = this.entries.get(key);
    if (exp === undefined) return false;
    if (now > exp) {
      this.entries.delete(key);
      return false;
    }
    return true;
  }

  public markSeen(uid: string, runId: string, kind: string, now = Date.now()): void {
    const key = `${uid}:${kind}:${runId}`;
    if (this.entries.size >= this.maxEntries) {
      for (const [k, exp] of this.entries.entries()) {
        if (now > exp) this.entries.delete(k);
        if (this.entries.size < this.maxEntries * 0.85) break;
      }
      if (this.entries.size >= this.maxEntries) {
        const oldestKey = this.entries.keys().next().value;
        if (oldestKey) this.entries.delete(oldestKey);
      }
    }
    this.entries.set(key, now + this.ttlMs);
  }
}

export function signValidationReceipt(uid: string, metrics: SanitizedRankingMetrics): string {
  const canonical = [
    uid,
    metrics.runId,
    metrics.kind,
    metrics.classId,
    metrics.floor,
    metrics.level,
    metrics.kills,
    metrics.bossesKilled,
    metrics.maxCombo,
    metrics.goldEarned,
    metrics.highestSingleHit,
    metrics.ascensionLevel,
    metrics.noDamageFloor10 ? '1' : '0',
  ].join('|');

  return crypto
    .createHmac('sha256', SERVER_SIGNING_SECRET)
    .update(canonical)
    .digest('hex')
    .slice(0, 48);
}

export interface TaintedRunLookup {
  isTainted: (runId: string, now?: number) => boolean;
}

/**
 * Pure server-side anti-cheat & statistical consistency validator for ranking submissions.
 * Rejects debug/test runs, server-tainted admin test runs, duplicate runIds, impossible stats,
 * tampered DPS/multipliers, impossible kill rates, and inconsistent boss/gold/floor progression.
 */
export function validateRankingSubmission(
  raw: unknown,
  deduper?: RunSubmissionDeduplicator,
  now = Date.now(),
  taintedRuns?: TaintedRunLookup
): RankingValidationVerdict {
  const rejectedReasons: string[] = [];

  if (!raw || typeof raw !== 'object') {
    return {
      ok: false,
      legitimate: false,
      rejectedReasons: ['Payload de ranking ausente ou inválido.'],
    };
  }

  const input = raw as Partial<RankingSubmissionPayload>;

  // 1. Identity & runId format validation
  const uid = typeof input.uid === 'string' ? input.uid.trim() : '';
  if (!uid || uid.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(uid)) {
    rejectedReasons.push('Identificador de jogador inválido.');
  }

  const runId = typeof input.runId === 'string' ? input.runId.trim() : '';
  if (!runId || runId.length < 3 || runId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(runId)) {
    rejectedReasons.push('Identificador de partida inválido.');
  }

  const kind =
    input.kind === 'run_end' || input.kind === 'ascension' || input.kind === 'career_sync'
      ? input.kind
      : null;
  if (!kind) {
    rejectedReasons.push('Tipo de evento de ranking inválido.');
  }

  if (input.isTestMode === true) {
    return {
      ok: false,
      legitimate: false,
      rejectedReasons: ['Partidas de teste ou debug não são enviadas ao ranking global.'],
    };
  }

  if (runId && taintedRuns?.isTainted(runId, now)) {
    return {
      ok: false,
      legitimate: false,
      rejectedReasons: [
        'Esta partida utilizou ferramentas administrativas (Partida de Teste) e não é elegível ao ranking global.',
      ],
    };
  }

  const classId = input.classId;
  if (!classId || !VALID_CLASSES.has(classId)) {
    rejectedReasons.push('Classe informada não reconhecida.');
  }

  if (rejectedReasons.length > 0 || !kind || !classId) {
    return { ok: false, legitimate: false, rejectedReasons };
  }

  // 2. Duplicate submission guard (idempotency for run_end & ascension)
  if (kind !== 'career_sync' && deduper?.hasSeen(uid, runId, kind, now)) {
    return {
      ok: false,
      legitimate: false,
      duplicate: true,
      rejectedReasons: ['Esta partida já foi registrada anteriormente.'],
    };
  }

  // 3. Strict numeric bounds
  const floor = toSafeInt(input.floor, kind === 'run_end' ? 1 : 0, 1000);
  const level = toSafeInt(input.level, 1, 9999);
  const kills = toSafeInt(input.kills, 0, 1_000_000);
  const bossesKilled = toSafeInt(input.bossesKilled, 0, 1000);
  const maxCombo = toSafeInt(input.maxCombo, 0, 100_000);
  const goldEarned = toSafeInt(input.goldEarned, 0, 50_000_000);
  const highestSingleHit = toSafeInt(input.highestSingleHit, 0, 50_000_000);
  const durationSec = toSafeInt(input.durationSec, 0, 86_400);
  const damageTakenTotal = toSafeInt(input.damageTakenTotal, 0, 1_000_000_000);
  const ascensionLevel = toSafeInt(input.ascensionLevel, 0, 1000);

  if (
    floor === null ||
    level === null ||
    kills === null ||
    bossesKilled === null ||
    maxCombo === null ||
    goldEarned === null ||
    highestSingleHit === null ||
    durationSec === null ||
    damageTakenTotal === null ||
    ascensionLevel === null
  ) {
    return {
      ok: false,
      legitimate: false,
      rejectedReasons: ['Valores fora dos limites aceitáveis de partida.'],
    };
  }

  // 4. Anti-cheat gameplay plausibility heuristics (only enforced on active run_end metrics)
  if (kind === 'run_end') {
    // 4a. Floor speed check (teleport / speedhack detection)
    if (floor >= 5) {
      const minPlausibleSec = (floor - 1) * 3;
      if (durationSec < minPlausibleSec) {
        rejectedReasons.push('Progressão de andares incompatível com o tempo de partida.');
      }
    }

    // 4b. Bosses killed cannot exceed boss floor intervals (1 boss every 10 floors + safety buffer of 1)
    const maxPlausibleBosses = Math.floor(floor / 10) + 1;
    if (bossesKilled > maxPlausibleBosses) {
      rejectedReasons.push('Quantidade de chefes derrotados incompatível com o andar alcançado.');
    }

    // 4c. Kill count and kills-per-second plausibility
    const maxPlausibleKills = Math.max(90, floor * 75);
    if (kills > maxPlausibleKills) {
      rejectedReasons.push('Número de inimigos eliminados incompatível com o andar alcançado.');
    }
    if (durationSec >= 10 && kills / durationSec > 20) {
      rejectedReasons.push('Taxa de eliminações por segundo acima do limite físico do jogo.');
    }

    // 4d. Level vs floor plausibility
    const maxPlausibleLevel = Math.max(25, floor * 5 + 35);
    if (level > maxPlausibleLevel) {
      rejectedReasons.push('Nível de personagem incompatível com a progressão da partida.');
    }

    // 4e. Combo vs hits/kills plausibility
    const maxPlausibleCombo = Math.max(60, kills * 18 + floor * 35);
    if (maxCombo > maxPlausibleCombo) {
      rejectedReasons.push('Combo máximo incompatível com os abates registrados.');
    }

    // 4f. Gold earned plausibility (scales generously with floor, kills, and ascension)
    const maxPlausibleGold = Math.round(
      (3500 + floor * 4200 + kills * 450) * (1 + ascensionLevel * 0.55)
    );
    if (goldEarned > maxPlausibleGold) {
      rejectedReasons.push('Ouro obtido acima do teto plausível para esta expedição.');
    }

    // 4g. Single-hit damage plausibility (allows huge late-game mythic crit multiplier builds while blocking injected values)
    const powerExponent = Math.min(180, floor + level * 0.55);
    const maxPlausibleHit = Math.min(
      50_000_000,
      Math.round(8000 * Math.pow(1.11, powerExponent) * (1 + ascensionLevel * 0.65))
    );
    if (highestSingleHit > maxPlausibleHit) {
      rejectedReasons.push('Dano em golpe único incompatível com o nível e andar da partida.');
    }
  }

  // 5. Verify O Intocável (No-damage floor 10)
  const verifiedNoDamageFloor10 =
    Boolean(input.noDamageFloor10) && floor >= 10 && damageTakenTotal === 0 && durationSec >= 25;

  if (input.noDamageFloor10 && !verifiedNoDamageFloor10 && kind === 'run_end') {
    rejectedReasons.push('Condição de invulnerabilidade até o Andar 10 inconsistente.');
  }

  // 6. Sanitize & bound career totals
  const rawCareer = input.careerTotals;
  const classBestFloors: Partial<Record<ClassId, number>> = {};
  if (rawCareer?.classBestFloors && typeof rawCareer.classBestFloors === 'object') {
    for (const [k, v] of Object.entries(rawCareer.classBestFloors)) {
      if (VALID_CLASSES.has(k as ClassId) && isFiniteNonNegInt(v)) {
        classBestFloors[k as ClassId] = Math.min(1000, Math.floor(v));
      }
    }
  }
  if (floor > 0) {
    classBestFloors[classId] = Math.max(classBestFloors[classId] ?? 0, floor);
  }

  const careerBestFloor = Math.min(
    1000,
    Math.max(floor, isFiniteNonNegInt(rawCareer?.bestFloor) ? Math.floor(rawCareer.bestFloor) : 0)
  );
  const careerBestLevel = Math.min(
    9999,
    Math.max(level, isFiniteNonNegInt(rawCareer?.bestLevel) ? Math.floor(rawCareer.bestLevel) : 1)
  );
  const careerTotalKills = Math.min(
    100_000_000,
    Math.max(kills, isFiniteNonNegInt(rawCareer?.totalKills) ? Math.floor(rawCareer.totalKills) : 0)
  );
  const careerTotalBossKills = Math.min(
    10_000_000,
    Math.max(
      bossesKilled,
      isFiniteNonNegInt(rawCareer?.totalBossKills) ? Math.floor(rawCareer.totalBossKills) : 0
    )
  );
  const careerHighestCombo = Math.min(
    100_000,
    Math.max(
      maxCombo,
      isFiniteNonNegInt(rawCareer?.highestCombo) ? Math.floor(rawCareer.highestCombo) : 0
    )
  );
  const careerTotalGold = Math.min(
    500_000_000,
    Math.max(
      goldEarned,
      isFiniteNonNegInt(rawCareer?.totalGoldEarned) ? Math.floor(rawCareer.totalGoldEarned) : 0
    )
  );
  const careerHighestHit = Math.min(
    50_000_000,
    Math.max(
      highestSingleHit,
      isFiniteNonNegInt(rawCareer?.highestSingleHit) ? Math.floor(rawCareer.highestSingleHit) : 0
    )
  );
  const careerAscension = Math.min(
    1000,
    Math.max(
      ascensionLevel,
      isFiniteNonNegInt(rawCareer?.ascensionLevel) ? Math.floor(rawCareer.ascensionLevel) : 0
    )
  );

  // Career consistency check: career boss kills cannot exceed career kills
  if (careerTotalBossKills > careerTotalKills + 5) {
    rejectedReasons.push('Estatísticas acumuladas inconsistentes (chefes excedem abates totais).');
  }

  if (rejectedReasons.length > 0) {
    return {
      ok: false,
      legitimate: false,
      rejectedReasons,
    };
  }

  const sanitized: SanitizedRankingMetrics = {
    runId,
    kind,
    classId,
    floor,
    level,
    kills,
    bossesKilled,
    maxCombo,
    goldEarned,
    highestSingleHit,
    durationSec,
    noDamageFloor10: verifiedNoDamageFloor10,
    ascensionLevel,
    careerTotals: {
      bestFloor: careerBestFloor,
      bestLevel: careerBestLevel,
      totalKills: careerTotalKills,
      totalBossKills: careerTotalBossKills,
      highestCombo: careerHighestCombo,
      totalGoldEarned: careerTotalGold,
      highestSingleHit: careerHighestHit,
      ascensionLevel: careerAscension,
      classBestFloors,
    },
  };

  if (kind !== 'career_sync') {
    deduper?.markSeen(uid, runId, kind, now);
  }

  const validationToken = signValidationReceipt(uid, sanitized);

  return {
    ok: true,
    legitimate: true,
    rejectedReasons: [],
    validationToken,
    sanitized,
  };
}
