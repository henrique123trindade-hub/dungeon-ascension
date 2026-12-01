import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleAuthProvider, handleFirestoreError, OperationType } from '../../lib/firebase';
import { createDefaultCompetitiveStats, evaluateMilestoneCompetitiveTitles } from '../data/rankings';
import { findSecretCodeDefById, matchesSecretCodeEntry, SECRET_CODES, type SecretCodeDef } from '../data/secretCodes';
import type {
  AuthProviderType,
  AvatarId,
  ClassId,
  CompetitiveStats,
  PlayerAccountMeta,
  PlayerProfileData,
  RunRecord,
  SaveData,
} from '../types';
import {
  computeFavoriteClass,
  createResetSavePreservingSecrets,
  mergeCompetitiveStats,
  validateUsername,
} from './accountLogic';
import { normalizeLootFilterMode } from './equipmentManager';
import { createDefaultSave, validateAndMigrateSave } from './saveManager';
import { mergeNarrativeProgress } from './narrativeManager';
import { applyValidatedSecretCode, redeemSecretCode, type RedeemCodeResult } from './secretCodeManager';

const ACCOUNT_CACHE_PREFIX = 'dungeon_ascension_account_save_v1_';

export interface LoadedAccountBundle {
  profile: PlayerProfileData;
  account: PlayerAccountMeta;
  save: SaveData;
  redeemedCodeIds: string[];
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function getAuthProviderFromUser(user: User): AuthProviderType {
  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google' : 'password';
}

export function translateAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  switch (code) {
    case 'auth/email-already-in-use':
      return 'Este endereço de e-mail já está cadastrado. Tente entrar ou recuperar sua senha.';
    case 'auth/invalid-email':
      return 'Endereço de e-mail inválido.';
    case 'auth/weak-password':
      return 'A senha escolhida é muito fraca. Use pelo menos 8 caracteres com letras e números.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
    case 'auth/popup-closed-by-user':
      return 'O login com Google foi cancelado antes da conclusão.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.';
    case 'auth/unauthorized-domain':
      return 'Este domínio ainda não está autorizado no Firebase Authentication. Adicione o endereço atual em Authentication → Configurações → Domínios autorizados no Console do Firebase.';
    case 'auth/account-exists-with-different-credential':
      return 'Já existe uma conta cadastrada com este e-mail usando outro método de login.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet no momento. Verifique sua rede e tente novamente.';
    case 'auth/operation-not-allowed':
      return 'O login por e-mail e senha ainda não foi ativado no console do Firebase deste projeto. Use "Entrar com Google" ou ative o provedor E-mail/Senha no Firebase Console.';
    case 'auth/requires-recent-login':
      return 'Por segurança, entre novamente na sua conta para concluir esta ação.';
    default:
      if (msg.includes('USERNAME_TAKEN')) {
        return 'Este nome de usuário já está em uso. Escolha outro nome.';
      }
      if (msg.includes('MISSING_OR_INSUFFICIENT_PERMISSIONS') || msg.includes('Missing or insufficient permissions')) {
        return 'Permissão negada ao salvar na nuvem. Verifique se seu e-mail está confirmado.';
      }
      return 'Não foi possível concluir a operação agora. Tente novamente em instantes.';
  }
}

export function loadCachedAccountSave(uid: string): SaveData | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(`${ACCOUNT_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    return validateAndMigrateSave(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function persistCachedAccountSave(uid: string, save: SaveData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(`${ACCOUNT_CACHE_PREFIX}${uid}`, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

function clampInt(val: unknown, min: number, max: number, fallback = min): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : fallback;
  const clamped = Math.min(max, Math.max(min, n));
  return clamped === 0 ? 0 : clamped;
}

function ceilInt(val: unknown, min: number, max: number, fallback = min): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.ceil(val) : fallback;
  const clamped = Math.min(max, Math.max(min, n));
  return clamped === 0 ? 0 : clamped;
}

function clampUnitFloat(val: unknown, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  const clamped = Math.min(1, Math.max(0, n));
  return clamped === 0 ? 0 : clamped;
}

function sanitizeStringArray(arr: unknown, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of arr) {
    if (typeof item === 'string' && item.length > 0) {
      const safe = item.slice(0, 64);
      if (!seen.has(safe)) {
        seen.add(safe);
        out.push(safe);
      }
    }
    if (out.length >= maxLen) break;
  }
  return out;
}

function preserveRawStringList(raw: unknown, additions: string[], maxLen: number): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && item.length <= 64 && !seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
      if (out.length >= maxLen) return out;
    }
  }
  for (const item of additions) {
    if (typeof item === 'string' && item.length > 0) {
      const safe = item.slice(0, 64);
      if (!seen.has(safe)) {
        seen.add(safe);
        out.push(safe);
      }
    }
    if (out.length >= maxLen) break;
  }
  return out;
}

function sanitizeIntArray(arr: unknown, min: number, max: number, maxLen: number): number[] {
  if (!Array.isArray(arr)) return [];
  const out = new Set<number>();
  for (const item of arr) {
    if (typeof item === 'number' && Number.isFinite(item)) {
      out.add(clampInt(item, min, max, min));
    }
    if (out.size >= maxLen) break;
  }
  return Array.from(out).sort((a, b) => a - b);
}

function sanitizeBestiaryMap(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= 64) break;
    if (k && k.length <= 64 && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      out[k] = clampInt(v, 0, 100000000, 0);
      count++;
    }
  }
  return out;
}

function sanitizeSkillCastModes(raw: unknown): Record<string, 'normal' | 'quick' | 'quick_indicator'> {
  const out: Record<string, 'normal' | 'quick' | 'quick_indicator'> = {};
  if (!raw || typeof raw !== 'object') return out;
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= 40) break;
    if (v === 'normal' || v === 'quick' || v === 'quick_indicator') {
      out[k] = v;
      count++;
    }
  }
  return out;
}

const VALID_RECORD_CLASSES = new Set<ClassId>([
  'warrior',
  'assassin',
  'mage',
  'necromancer',
  'archer',
  'slatt',
  'farid',
  'baldasso',
]);

function sanitizeRunRecords(records: unknown): RunRecord[] {
  if (!Array.isArray(records)) return [];
  const out: RunRecord[] = [];
  for (const r of records) {
    if (out.length >= 20) break;
    if (!r || typeof r !== 'object') continue;
    const rec = r as Partial<RunRecord>;
    const cls: ClassId = rec.classId && VALID_RECORD_CLASSES.has(rec.classId) ? rec.classId : 'warrior';
    out.push({
      id: typeof rec.id === 'string' && rec.id.length > 0 ? rec.id.slice(0, 64) : `run_${out.length}`,
      date: typeof rec.date === 'string' && rec.date.length > 0 ? rec.date.slice(0, 64) : new Date().toISOString(),
      classId: cls,
      floor: clampInt(rec.floor, 1, 9999, 1),
      level: clampInt(rec.level, 1, 9999, 1),
      kills: clampInt(rec.kills, 0, 1000000, 0),
      bossesKilled: clampInt(rec.bossesKilled, 0, 10000, 0),
      durationSec: clampInt(rec.durationSec, 0, 86400, 0),
      crystalsEarned: clampInt(rec.crystalsEarned, 0, 1000000, 0),
      ascensionLevel: clampInt(rec.ascensionLevel, 0, 1000, 0),
    });
  }
  return out;
}

function sanitizeCompetitivePayload(raw?: CompetitiveStats): CompetitiveStats {
  const src = raw ?? createDefaultCompetitiveStats();
  const classBestFloors: Partial<Record<ClassId, number>> = {};
  for (const [k, v] of Object.entries(src.classBestFloors ?? {})) {
    if (VALID_RECORD_CLASSES.has(k as ClassId) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      classBestFloors[k as ClassId] = clampInt(v, 0, 9999, 0);
    }
  }
  const unlockedTitles = sanitizeStringArray(src.unlockedTitles, 32).filter((t) =>
    /^[a-z0-9_]{1,48}$/.test(t)
  );
  return {
    highestCombo: clampInt(src.highestCombo, 0, 100_000, 0),
    totalGoldEarned: clampInt(src.totalGoldEarned, 0, 500_000_000, 0),
    highestSingleHit: clampInt(src.highestSingleHit, 0, 50_000_000, 0),
    noDamageFloor10: Boolean(src.noDamageFloor10),
    classBestFloors,
    unlockedTitles,
  };
}

export function buildSaveDocPayload(
  uid: string,
  saveInput: SaveData,
  preservedRawLists?: { redeemedCodes?: unknown; unlockedSecretClasses?: unknown }
) {
  const s = validateAndMigrateSave(saveInput);
  const redeemedCodes = preserveRawStringList(preservedRawLists?.redeemedCodes, s.redeemedCodes, 64);
  const unlockedSecretClasses = preserveRawStringList(
    preservedRawLists?.unlockedSecretClasses,
    s.unlockedSecretClasses,
    16
  );
  return {
    uid,
    saveVersion: clampInt(s.saveVersion, 1, 10000000, 1),
    schemaVersion: 1,
    crystals: clampInt(s.crystals, 0, 10000000, 0),
    totalCrystalsEarned: clampInt(s.totalCrystalsEarned, 0, 50000000, 0),
    ascensionLevel: clampInt(s.ascensionLevel, 0, 1000, 0),
    selectedClass: s.selectedClass,
    permanentUpgrades: {
      startingDamage: clampInt(s.permanentUpgrades.startingDamage, 0, 25, 0),
      startingHp: clampInt(s.permanentUpgrades.startingHp, 0, 25, 0),
      luck: clampInt(s.permanentUpgrades.luck, 0, 20, 0),
      xpGain: clampInt(s.permanentUpgrades.xpGain, 0, 20, 0),
      goldGain: clampInt(s.permanentUpgrades.goldGain, 0, 20, 0),
      resistance: clampInt(s.permanentUpgrades.resistance, 0, 20, 0),
      rareLootChance: clampInt(s.permanentUpgrades.rareLootChance, 0, 15, 0),
    },
    bestFloor: clampInt(s.bestFloor, 0, 9999, 0),
    bestLevel: clampInt(s.bestLevel, 1, 9999, 1),
    totalKills: clampInt(s.totalKills, 0, 100000000, 0),
    totalBossKills: clampInt(s.totalBossKills, 0, 10000000, 0),
    totalRuns: clampInt(s.totalRuns, 0, 1000000, 0),
    totalPlayTimeSec: clampInt(s.totalPlayTimeSec, 0, 1000000000, 0),
    bestiaryKills: sanitizeBestiaryMap(s.bestiaryKills),
    discoveredSynergies: sanitizeStringArray(s.discoveredSynergies, 16),
    unlockedAchievements: sanitizeStringArray(s.unlockedAchievements, 64),
    claimedAchievements: sanitizeStringArray(s.claimedAchievements, 64),
    redeemedCodes,
    unlockedSecretClasses,
    records: sanitizeRunRecords(s.records),
    settings: {
      masterVolume: clampUnitFloat(s.settings.masterVolume, 0.7),
      sfxVolume: clampUnitFloat(s.settings.sfxVolume, 0.85),
      muted: Boolean(s.settings.muted),
      ambientMuted: Boolean(s.settings.ambientMuted),
      graphicsQuality: s.settings.graphicsQuality,
      screenShake: Boolean(s.settings.screenShake),
      damageNumbers: Boolean(s.settings.damageNumbers),
      mobileControls: s.settings.mobileControls,
      autoAttack: Boolean(s.settings.autoAttack),
      showAttackRange: Boolean(s.settings.showAttackRange),
      defaultCastMode: s.settings.defaultCastMode,
      dashCastMode: s.settings.dashCastMode,
      skillCastModes: sanitizeSkillCastModes(s.settings.skillCastModes),
      skipRepeatedTransitions: Boolean(s.settings.skipRepeatedTransitions),
      lootFilterMode: normalizeLootFilterMode(s.settings.lootFilterMode),
    },
    narrative: {
      introSeen: Boolean(s.narrative.introSeen),
      discoveredChapters: sanitizeIntArray(s.narrative.discoveredChapters, 0, 100, 10),
      reachedBiomes: sanitizeIntArray(s.narrative.reachedBiomes, 0, 100, 10),
      collectedFragments: sanitizeStringArray(s.narrative.collectedFragments, 32),
      discoveredBosses: sanitizeStringArray(s.narrative.discoveredBosses, 16),
      defeatedBosses: sanitizeStringArray(s.narrative.defeatedBosses, 16),
      unlockedCinematics: sanitizeStringArray(s.narrative.unlockedCinematics, 8),
      unlockedRevelations: sanitizeIntArray(s.narrative.unlockedRevelations, 0, 100, 10),
      triggeredWhispers: sanitizeStringArray(s.narrative.triggeredWhispers, 16),
      infiniteAscensionUnlocked: Boolean(s.narrative.infiniteAscensionUnlocked),
    },
    competitive: sanitizeCompetitivePayload(s.competitive),
    updatedAt: serverTimestamp(),
  };
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleAuthProvider);
  return result.user;
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  return result.user;
}

export async function registerWithEmailPassword(
  username: string,
  email: string,
  password: string
): Promise<User> {
  const check = validateUsername(username);
  if (!check.valid) {
    throw new Error(check.error || 'Nome de usuário inválido.');
  }
  const available = await checkUsernameAvailable(check.username);
  if (!available) {
    throw new Error('USERNAME_TAKEN');
  }

  const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  await updateProfile(cred.user, { displayName: check.username });
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function sendPasswordRecoveryEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function checkUsernameAvailable(rawUsername: string, currentUid?: string): Promise<boolean> {
  const parsed = validateUsername(rawUsername);
  if (!parsed.valid) return false;
  const path = `usernames/${parsed.usernameLower}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', parsed.usernameLower));
    if (!snap.exists()) return true;
    const data = snap.data();
    return Boolean(currentUid && data?.uid === currentUid);
  } catch (error) {
    // Allow form to stay responsive on transient offline checks
    if (error instanceof Error && error.message.includes('offline')) {
      return true;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadAccountBundle(user: User): Promise<LoadedAccountBundle | null> {
  const uid = user.uid;
  const profilePath = `players/${uid}`;
  const accountPath = `players/${uid}/private/account`;
  const savePath = `players/${uid}/private/save`;
  const redemptionsPath = `players/${uid}/redemptions`;

  try {
    const [profileSnap, accountSnap, saveSnap] = await Promise.all([
      getDoc(doc(db, 'players', uid)),
      getDoc(doc(db, 'players', uid, 'private', 'account')),
      getDoc(doc(db, 'players', uid, 'private', 'save')),
    ]);

    if (!profileSnap.exists() || !accountSnap.exists() || !saveSnap.exists()) {
      return null;
    }

    let redeemedCodeIds: string[] = [];
    try {
      const redemptionsQ = query(collection(db, 'players', uid, 'redemptions'), where('uid', '==', uid));
      const redemptionsSnap = await getDocs(redemptionsQ);
      redeemedCodeIds = redemptionsSnap.docs.map((d) => d.id);
    } catch {
      // Non-fatal if empty/unindexed
    }

    const p = profileSnap.data();
    const a = accountSnap.data();
    const sRaw = saveSnap.data();

    // Reconcile immutable redemptions ledger with cloud save
    const combinedRedeemed = Array.from(
      new Set([...(Array.isArray(sRaw.redeemedCodes) ? sRaw.redeemedCodes : []), ...redeemedCodeIds])
    );
    const save = validateAndMigrateSave({
      ...sRaw,
      redeemedCodes: combinedRedeemed,
    });

    const profile: PlayerProfileData = {
      uid,
      username: String(p.username ?? ''),
      usernameLower: String(p.usernameLower ?? ''),
      avatarId: (p.avatarId as AvatarId) ?? 'crest_emblem',
      equippedTitle: String(p.equippedTitle ?? 'novato_masmorra'),
      favoriteClass: (p.favoriteClass as ClassId) ?? save.selectedClass,
      publicProfile: typeof p.publicProfile === 'boolean' ? p.publicProfile : true,
      bestFloor: Number(p.bestFloor ?? save.bestFloor),
      bestLevel: Number(p.bestLevel ?? save.bestLevel),
      totalKills: Number(p.totalKills ?? save.totalKills),
      totalBossKills: Number(p.totalBossKills ?? save.totalBossKills),
      totalRuns: Number(p.totalRuns ?? save.totalRuns),
      totalPlayTimeSec: Number(p.totalPlayTimeSec ?? save.totalPlayTimeSec),
      ascensionLevel: Number(p.ascensionLevel ?? save.ascensionLevel),
      achievementsCount: Number(p.achievementsCount ?? save.unlockedAchievements.length),
      competitive: sanitizeCompetitivePayload(
        (p.competitive as CompetitiveStats | undefined) ?? save.competitive
      ),
      createdAtIso: tsToIso(p.createdAt),
      updatedAtIso: tsToIso(p.updatedAt),
      lastLoginAtIso: tsToIso(p.lastLoginAt),
    };

    const account: PlayerAccountMeta = {
      uid,
      email: String(a.email ?? user.email ?? ''),
      emailVerified: Boolean(user.emailVerified),
      authProvider: a.authProvider === 'google' ? 'google' : 'password',
      role: 'player',
      localMigrated: Boolean(a.localMigrated),
      createdAtIso: tsToIso(a.createdAt),
      lastLoginAtIso: tsToIso(a.lastLoginAt),
    };

    // Touch lastLoginAt quietly when email is verified
    if (user.emailVerified) {
      void Promise.all([
        updateDoc(doc(db, 'players', uid, 'private', 'account'), {
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        updateDoc(doc(db, 'players', uid), {
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      ]).catch(() => {
        // Non-critical login timestamp touch
      });
    }

    persistCachedAccountSave(uid, save);
    return { profile, account, save, redeemedCodeIds };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${profilePath} | ${accountPath} | ${savePath} | ${redemptionsPath}`);
  }
}

export async function createInitialAccountDocs(params: {
  user: User;
  username: string;
  avatarId: AvatarId;
  initialSave?: SaveData;
  markLocalMigrated?: boolean;
}): Promise<LoadedAccountBundle> {
  const { user, avatarId } = params;
  const uid = user.uid;
  const parsed = validateUsername(params.username);
  if (!parsed.valid) {
    throw new Error(parsed.error || 'Nome de usuário inválido.');
  }

  const baseSave = validateAndMigrateSave(params.initialSave ?? createDefaultSave());
  const favoriteClass = computeFavoriteClass(baseSave);
  const authProvider = getAuthProviderFromUser(user);
  const email = (user.email || `${uid}@dungeonascension.local`).trim().toLowerCase().slice(0, 160);

  const usernameRef = doc(db, 'usernames', parsed.usernameLower);
  const profileRef = doc(db, 'players', uid);
  const accountRef = doc(db, 'players', uid, 'private', 'account');
  const saveRef = doc(db, 'players', uid, 'private', 'save');

  try {
    await runTransaction(db, async (tx) => {
      const existingUsername = await tx.get(usernameRef);
      if (existingUsername.exists() && existingUsername.data()?.uid !== uid) {
        throw new Error('USERNAME_TAKEN');
      }

      if (!existingUsername.exists()) {
        tx.set(usernameRef, {
          uid,
          username: parsed.username,
          createdAt: serverTimestamp(),
        });
      }

      tx.set(profileRef, {
        uid,
        username: parsed.username,
        usernameLower: parsed.usernameLower,
        avatarId,
        equippedTitle: 'novato_masmorra',
        favoriteClass,
        publicProfile: true,
        bestFloor: baseSave.bestFloor,
        bestLevel: baseSave.bestLevel,
        totalKills: baseSave.totalKills,
        totalBossKills: baseSave.totalBossKills,
        totalRuns: baseSave.totalRuns,
        totalPlayTimeSec: baseSave.totalPlayTimeSec,
        ascensionLevel: baseSave.ascensionLevel,
        achievementsCount: baseSave.unlockedAchievements.length,
        competitive: sanitizeCompetitivePayload(baseSave.competitive),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });

      tx.set(accountRef, {
        uid,
        email,
        authProvider,
        role: 'player',
        localMigrated: Boolean(params.markLocalMigrated),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });

      tx.set(saveRef, buildSaveDocPayload(uid, baseSave));
    });

    // Also record any already-redeemed secret codes from migrated local save into the immutable ledger
    for (const stored of baseSave.redeemedCodes) {
      const def = SECRET_CODES.find((c) => matchesSecretCodeEntry(stored, c));
      if (def) {
        await recordCloudRedemption(
          uid,
          def.id,
          def.reward.type,
          def.reward.type === 'unlock_class' ? def.reward.classId : String(def.reward.amount)
        ).catch(() => {});
      }
    }

    const nowIso = new Date().toISOString();
    persistCachedAccountSave(uid, baseSave);

    return {
      profile: {
        uid,
        username: parsed.username,
        usernameLower: parsed.usernameLower,
        avatarId,
        equippedTitle: 'novato_masmorra',
        favoriteClass,
        publicProfile: true,
        bestFloor: baseSave.bestFloor,
        bestLevel: baseSave.bestLevel,
        totalKills: baseSave.totalKills,
        totalBossKills: baseSave.totalBossKills,
        totalRuns: baseSave.totalRuns,
        totalPlayTimeSec: baseSave.totalPlayTimeSec,
        ascensionLevel: baseSave.ascensionLevel,
        achievementsCount: baseSave.unlockedAchievements.length,
        competitive: sanitizeCompetitivePayload(baseSave.competitive),
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        lastLoginAtIso: nowIso,
      },
      account: {
        uid,
        email,
        emailVerified: Boolean(user.emailVerified),
        authProvider,
        role: 'player',
        localMigrated: Boolean(params.markLocalMigrated),
        createdAtIso: nowIso,
        lastLoginAtIso: nowIso,
      },
      save: baseSave,
      redeemedCodeIds: [],
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'USERNAME_TAKEN') {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `players/${uid}`);
  }
}

export async function updatePlayerProfile(
  currentProfile: PlayerProfileData,
  patch: {
    username?: string;
    avatarId?: AvatarId;
    equippedTitle?: string;
    favoriteClass?: ClassId;
    publicProfile?: boolean;
  }
): Promise<PlayerProfileData> {
  const uid = currentProfile.uid;
  const nextUsernameRaw = patch.username ?? currentProfile.username;
  const parsed = validateUsername(nextUsernameRaw);
  if (!parsed.valid) {
    throw new Error(parsed.error || 'Nome de usuário inválido.');
  }

  const nextAvatar = patch.avatarId ?? currentProfile.avatarId;
  const nextTitle = patch.equippedTitle ?? currentProfile.equippedTitle;
  const nextFav = patch.favoriteClass ?? currentProfile.favoriteClass;
  const nextPublic = patch.publicProfile ?? currentProfile.publicProfile;
  const usernameChanged = parsed.usernameLower !== currentProfile.usernameLower;

  const profileRef = doc(db, 'players', uid);

  try {
    if (usernameChanged) {
      const oldUsernameRef = doc(db, 'usernames', currentProfile.usernameLower);
      const newUsernameRef = doc(db, 'usernames', parsed.usernameLower);

      await runTransaction(db, async (tx) => {
        const targetSnap = await tx.get(newUsernameRef);
        if (targetSnap.exists() && targetSnap.data()?.uid !== uid) {
          throw new Error('USERNAME_TAKEN');
        }

        if (!targetSnap.exists()) {
          tx.set(newUsernameRef, {
            uid,
            username: parsed.username,
            createdAt: serverTimestamp(),
          });
        }
        tx.delete(oldUsernameRef);
        tx.update(profileRef, {
          username: parsed.username,
          usernameLower: parsed.usernameLower,
          avatarId: nextAvatar,
          equippedTitle: nextTitle,
          favoriteClass: nextFav,
          publicProfile: nextPublic,
          updatedAt: serverTimestamp(),
        });
      });
    } else {
      await updateDoc(profileRef, {
        username: parsed.username,
        usernameLower: parsed.usernameLower,
        avatarId: nextAvatar,
        equippedTitle: nextTitle,
        favoriteClass: nextFav,
        publicProfile: nextPublic,
        updatedAt: serverTimestamp(),
      });
    }

    return {
      ...currentProfile,
      username: parsed.username,
      usernameLower: parsed.usernameLower,
      avatarId: nextAvatar,
      equippedTitle: nextTitle,
      favoriteClass: nextFav,
      publicProfile: nextPublic,
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'USERNAME_TAKEN') {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `players/${uid}`);
  }
}

const cloudSyncQueues = new Map<string, Promise<void>>();

function enqueueUidSync<T>(uid: string, task: () => Promise<T>): Promise<T> {
  const prev = cloudSyncQueues.get(uid) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(task);
  const tail = next.then(
    () => {
      if (cloudSyncQueues.get(uid) === tail) {
        cloudSyncQueues.delete(uid);
      }
    },
    () => {
      if (cloudSyncQueues.get(uid) === tail) {
        cloudSyncQueues.delete(uid);
      }
    }
  );
  cloudSyncQueues.set(uid, tail);
  return next;
}

export async function syncCloudSave(
  uid: string,
  saveInput: SaveData,
  options?: { isReset?: boolean }
): Promise<SaveData> {
  return enqueueUidSync(uid, async () => {
    const sanitized = validateAndMigrateSave(saveInput);
    const saveRef = doc(db, 'players', uid, 'private', 'save');
    const profileRef = doc(db, 'players', uid);

    type SaveDocPayload = ReturnType<typeof buildSaveDocPayload>;
    let committedSave = sanitized;
    let committedPayload: SaveDocPayload | null = null;

    // 1. Update private cloud save in its own isolated transaction so profile contention or stat mismatches never fail save sync
    let lastAttemptDiag: Record<string, unknown> | null = null;
    try {
      const txResult = await runTransaction(db, async (tx): Promise<{ save: SaveData; payload: SaveDocPayload } | null> => {
        const saveSnap = await tx.get(saveRef);
        if (!saveSnap.exists()) {
          return null;
        }

        const rawRemote = saveSnap.data() as Record<string, unknown>;
        const remoteSave = validateAndMigrateSave(rawRemote);

        const rawRemoteVersion = ceilInt(rawRemote.saveVersion, 1, 10000000, remoteSave.saveVersion);
        const nextVersion = Math.min(
          10000000,
          Math.max(rawRemoteVersion, remoteSave.saveVersion, sanitized.saveVersion) + 1
        );

        if (options?.isReset) {
          const resetSave: SaveData = {
            ...sanitized,
            saveVersion: nextVersion,
            redeemedCodes: [...remoteSave.redeemedCodes],
            unlockedSecretClasses: [...remoteSave.unlockedSecretClasses],
            narrative: mergeNarrativeProgress(remoteSave.narrative, sanitized.narrative),
          };
          const payload = buildSaveDocPayload(uid, resetSave, {
            redeemedCodes: rawRemote.redeemedCodes,
            unlockedSecretClasses: rawRemote.unlockedSecretClasses,
          });

          lastAttemptDiag = {
            isReset: true,
            existingKeys: Object.keys(rawRemote).sort(),
            incomingKeys: Object.keys(payload).sort(),
            existingVersion: rawRemote.saveVersion ?? null,
            incomingVersion: payload.saveVersion,
          };

          tx.set(saveRef, payload);

          return { save: resetSave, payload };
        }

        // Preserve every raw existing remote secret code / secret class verbatim and enforce monotonic career counters
        const mergedRedeemed = preserveRawStringList(
          rawRemote.redeemedCodes,
          [...remoteSave.redeemedCodes, ...sanitized.redeemedCodes],
          64
        );
        const mergedSecretClasses = preserveRawStringList(
          rawRemote.unlockedSecretClasses,
          [...remoteSave.unlockedSecretClasses, ...sanitized.unlockedSecretClasses],
          16
        );

        const reconciledSave = validateAndMigrateSave({
          ...sanitized,
          saveVersion: nextVersion,
          totalCrystalsEarned: Math.max(
            ceilInt(rawRemote.totalCrystalsEarned, 0, 50000000, 0),
            remoteSave.totalCrystalsEarned,
            sanitized.totalCrystalsEarned
          ),
          ascensionLevel: Math.max(
            ceilInt(rawRemote.ascensionLevel, 0, 1000, 0),
            remoteSave.ascensionLevel,
            sanitized.ascensionLevel
          ),
          bestFloor: Math.max(
            ceilInt(rawRemote.bestFloor, 0, 9999, 0),
            remoteSave.bestFloor,
            sanitized.bestFloor
          ),
          bestLevel: Math.max(
            ceilInt(rawRemote.bestLevel, 1, 9999, 1),
            remoteSave.bestLevel,
            sanitized.bestLevel
          ),
          totalKills: Math.max(
            ceilInt(rawRemote.totalKills, 0, 100000000, 0),
            remoteSave.totalKills,
            sanitized.totalKills
          ),
          totalBossKills: Math.max(
            ceilInt(rawRemote.totalBossKills, 0, 10000000, 0),
            remoteSave.totalBossKills,
            sanitized.totalBossKills
          ),
          totalRuns: Math.max(
            ceilInt(rawRemote.totalRuns, 0, 1000000, 0),
            remoteSave.totalRuns,
            sanitized.totalRuns
          ),
          totalPlayTimeSec: Math.max(
            ceilInt(rawRemote.totalPlayTimeSec, 0, 1000000000, 0),
            remoteSave.totalPlayTimeSec,
            sanitized.totalPlayTimeSec
          ),
          discoveredSynergies: Array.from(
            new Set([...remoteSave.discoveredSynergies, ...sanitized.discoveredSynergies])
          ).slice(0, 16),
          unlockedAchievements: Array.from(
            new Set([...remoteSave.unlockedAchievements, ...sanitized.unlockedAchievements])
          ).slice(0, 64),
          claimedAchievements: Array.from(
            new Set([...remoteSave.claimedAchievements, ...sanitized.claimedAchievements])
          ).slice(0, 64),
          redeemedCodes: mergedRedeemed,
          unlockedSecretClasses: mergedSecretClasses,
          narrative: mergeNarrativeProgress(remoteSave.narrative, sanitized.narrative),
          competitive: mergeCompetitiveStats(remoteSave.competitive, sanitized.competitive),
        });
        reconciledSave.competitive = {
          ...(reconciledSave.competitive ?? createDefaultCompetitiveStats()),
          unlockedTitles: evaluateMilestoneCompetitiveTitles(reconciledSave),
        };

        const payload = buildSaveDocPayload(uid, reconciledSave, {
          redeemedCodes: rawRemote.redeemedCodes,
          unlockedSecretClasses: rawRemote.unlockedSecretClasses,
        });

        const extraRemoteKeys = Object.keys(rawRemote).filter(
          (k) => !(k in payload) && k !== 'version'
        );
        const missingExistingRedeemed = Array.isArray(rawRemote.redeemedCodes)
          ? rawRemote.redeemedCodes.filter(
              (c) => typeof c !== 'string' || !payload.redeemedCodes.includes(c)
            ).length
          : 0;
        const missingExistingSecrets = Array.isArray(rawRemote.unlockedSecretClasses)
          ? rawRemote.unlockedSecretClasses.filter(
              (c) => typeof c !== 'string' || !payload.unlockedSecretClasses.includes(c)
            ).length
          : 0;

        const numericCounterKeys = [
          'saveVersion',
          'totalCrystalsEarned',
          'bestFloor',
          'bestLevel',
          'totalKills',
          'totalBossKills',
          'totalRuns',
          'totalPlayTimeSec',
          'ascensionLevel',
        ] as const;
        const remoteBadTypes = numericCounterKeys
          .filter((k) => k in rawRemote && typeof rawRemote[k] !== 'number')
          .map((k) => `${k}:${typeof rawRemote[k]}`);
        const affectedKeys = Array.from(
          new Set([...Object.keys(rawRemote), ...Object.keys(payload)])
        ).filter((k) => k !== 'uid' && k !== 'updatedAt');

        lastAttemptDiag = {
          isReset: false,
          existingKeyCount: Object.keys(rawRemote).length,
          incomingKeyCount: Object.keys(payload).length,
          extraRemoteKeys,
          remoteBadTypes,
          affectedKeyCount: affectedKeys.length,
          existingUidMatches: rawRemote.uid === uid,
          existingVersion: rawRemote.saveVersion ?? null,
          incomingVersion: payload.saveVersion,
          selectedClass: payload.selectedClass,
          missingExistingRedeemed,
          missingExistingSecrets,
          recordsCount: payload.records.length,
          bestiaryCount: Object.keys(payload.bestiaryKills).length,
          settingsKeyCount: Object.keys(payload.settings).length,
          settingsKeys: Object.keys(payload.settings).sort(),
          narrativeKeyCount: Object.keys(payload.narrative).length,
          competitiveKeyCount: Object.keys(payload.competitive).length,
        };

        // Write full validated schema document (evaluates allow update on existing doc)
        tx.set(saveRef, payload);

        return { save: reconciledSave, payload };
      });
      if (txResult) {
        committedSave = txResult.save;
        committedPayload = txResult.payload;
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `players/${uid}/private/save`,
        lastAttemptDiag ?? undefined
      );
    }

    // 2. Best-effort sync of denormalized career summary on public profile doc
    if (committedPayload !== null) {
      const payload: SaveDocPayload = committedPayload;
      try {
        await runTransaction(db, async (tx) => {
          const profileSnap = await tx.get(profileRef);
          if (!profileSnap.exists()) return;
          const remoteProfile = profileSnap.data() as Record<string, unknown>;

          if (options?.isReset) {
            tx.update(profileRef, {
              bestFloor: 0,
              bestLevel: 1,
              totalKills: 0,
              totalBossKills: 0,
              totalRuns: 0,
              totalPlayTimeSec: 0,
              ascensionLevel: 0,
              achievementsCount: 0,
              updatedAt: serverTimestamp(),
            });
            return;
          }

          const mergedComp = mergeCompetitiveStats(
            remoteProfile.competitive as CompetitiveStats | undefined,
            payload.competitive
          );

          tx.update(profileRef, {
            bestFloor: Math.max(ceilInt(remoteProfile.bestFloor, 0, 9999, 0), payload.bestFloor),
            bestLevel: Math.max(ceilInt(remoteProfile.bestLevel, 1, 9999, 1), payload.bestLevel),
            totalKills: Math.max(ceilInt(remoteProfile.totalKills, 0, 100000000, 0), payload.totalKills),
            totalBossKills: Math.max(ceilInt(remoteProfile.totalBossKills, 0, 10000000, 0), payload.totalBossKills),
            totalRuns: Math.max(ceilInt(remoteProfile.totalRuns, 0, 1000000, 0), payload.totalRuns),
            totalPlayTimeSec: Math.max(ceilInt(remoteProfile.totalPlayTimeSec, 0, 1000000000, 0), payload.totalPlayTimeSec),
            ascensionLevel: Math.max(ceilInt(remoteProfile.ascensionLevel, 0, 1000, 0), payload.ascensionLevel),
            achievementsCount: clampInt(payload.unlockedAchievements.length, 0, 100, 0),
            favoriteClass: computeFavoriteClass(committedSave),
            competitive: sanitizeCompetitivePayload(mergedComp),
            updatedAt: serverTimestamp(),
          });
        });
      } catch {
        // Non-fatal: private cloud save is already safely persisted; public career summary will catch up on next sync
      }
    }

    persistCachedAccountSave(uid, committedSave);
    return committedSave;
  });
}

export async function resetCloudAccountProgress(uid: string, currentSave: SaveData): Promise<SaveData> {
  const fresh = createResetSavePreservingSecrets(currentSave);
  return syncCloudSave(uid, fresh, { isReset: true });
}

export async function markAccountLocalMigrated(uid: string): Promise<void> {
  const path = `players/${uid}/private/account`;
  try {
    await updateDoc(doc(db, 'players', uid, 'private', 'account'), {
      localMigrated: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordCloudRun(uid: string, record: RunRecord): Promise<void> {
  const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || `run_${Date.now()}`;
  const path = `players/${uid}/runs/${safeId}`;
  try {
    await setDoc(doc(db, 'players', uid, 'runs', safeId), {
      uid,
      classId: record.classId,
      floor: Math.max(1, Math.min(9999, Math.floor(record.floor))),
      level: Math.max(1, Math.min(9999, Math.floor(record.level))),
      kills: Math.max(0, Math.min(1000000, Math.floor(record.kills))),
      bossesKilled: Math.max(0, Math.min(10000, Math.floor(record.bossesKilled))),
      durationSec: Math.max(0, Math.min(86400, Math.floor(record.durationSec))),
      crystalsEarned: Math.max(0, Math.min(1000000, Math.floor(record.crystalsEarned))),
      ascensionLevel: Math.max(0, Math.min(1000, Math.floor(record.ascensionLevel))),
      seasonId: 'season_1',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function recordCloudRedemption(
  uid: string,
  codeId: string,
  rewardType: 'unlock_class' | 'crystals',
  rewardValue: string
): Promise<'created' | 'already_exists'> {
  const safeId = codeId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const ref = doc(db, 'players', uid, 'redemptions', safeId);
  const path = `players/${uid}/redemptions/${safeId}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return 'already_exists';
    }
    await setDoc(ref, {
      uid,
      codeId: safeId,
      rewardType,
      rewardValue: rewardValue.slice(0, 64),
      redeemedAt: serverTimestamp(),
    });
    return 'created';
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Primary server-side secret code validation flow (`/api/codes/redeem`)
 * backed by immutable Firestore redemptions ledger for logged-in accounts.
 */
export async function redeemSecretCodeSecure(params: {
  rawCode: string;
  save: SaveData;
  uid: string | null;
}): Promise<RedeemCodeResult> {
  const trimmed = params.rawCode.trim();
  if (!trimmed) {
    return {
      status: 'empty',
      message: 'Digite um código secreto para resgatar.',
      save: params.save,
    };
  }

  let validatedDef: SecretCodeDef | undefined;

  try {
    const response = await fetch('/api/codes/redeem', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'DungeonAscension',
      },
      body: JSON.stringify({ code: trimmed }),
    });

    const data = (await response.json().catch(() => null)) as
      | {
          ok?: boolean;
          status?: string;
          message?: string;
          codeId?: string;
          rewardDef?: Omit<SecretCodeDef, 'code' | 'codeDigest'>;
        }
      | null;

    if (response.status === 429) {
      return {
        status: 'rate_limited',
        message: data?.message || 'Muitas tentativas. Aguarde alguns segundos.',
        save: params.save,
      };
    }

    if (!response.ok || !data?.ok || !data.rewardDef) {
      return {
        status: data?.status === 'empty' ? 'empty' : 'invalid',
        message: data?.message || 'Código inválido. Verifique a grafia e tente novamente.',
        save: params.save,
      };
    }

    const catalogMatch = findSecretCodeDefById(data.rewardDef.id);
    validatedDef = {
      id: data.rewardDef.id,
      code: trimmed.toLowerCase(),
      codeDigest: catalogMatch?.codeDigest ?? '',
      title: data.rewardDef.title,
      subtitle: data.rewardDef.subtitle,
      description: data.rewardDef.description,
      theme: data.rewardDef.theme,
      reward: data.rewardDef.reward,
    };
  } catch {
    // Offline fallback using deterministic client digest (never embeds plaintext codes)
    const offlineResult = redeemSecretCode(params.save, trimmed);
    if (offlineResult.status !== 'success' || !offlineResult.codeDef) {
      return offlineResult;
    }
    validatedDef = offlineResult.codeDef;
  }

  // Apply to save state with duplicate guard (store opaque codeId in redeemedCodes for cleaner privacy)
  const applied = applyValidatedSecretCode(params.save, validatedDef, validatedDef.id);
  if (applied.status !== 'success') {
    return applied;
  }

  // If authenticated, persist immutable redemption doc in Firestore to block cross-device replay
  if (params.uid) {
    const rewardVal =
      validatedDef.reward.type === 'unlock_class'
        ? validatedDef.reward.classId
        : String(validatedDef.reward.amount);
    try {
      const ledgerState = await recordCloudRedemption(
        params.uid,
        validatedDef.id,
        validatedDef.reward.type,
        rewardVal
      );
      if (ledgerState === 'already_exists') {
        return {
          status: 'already_redeemed',
          message: 'Este código já foi resgatado nesta conta.',
          save: params.save,
          codeDef: validatedDef,
        };
      }
    } catch {
      // Save remains locally updated and will sync cleanly when connection resumes
    }
  }

  return {
    ...applied,
    save: {
      ...applied.save,
      saveVersion: applied.save.saveVersion + 1,
    },
  };
}
