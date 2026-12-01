import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AdminPanel } from './components/AdminPanel';
import { AscensionArchiveModal } from './components/AscensionArchiveModal';
import { AuthModal, type AuthModalStep } from './components/AuthModal';
import { ChapterTransitionOverlay } from './components/ChapterTransitionOverlay';
import { CharacterOverlay } from './components/CharacterOverlay';
import { CinematicSequence } from './components/CinematicSequence';
import { ClassSelectModal } from './components/ClassSelectModal';
import { CodexModal } from './components/CodexModal';
import { EventModal } from './components/EventModal';
import { GameHUD } from './components/GameHUD';
import { HallOfAscendantsModal } from './components/HallOfAscendantsModal';
import { LevelUpModal } from './components/LevelUpModal';
import { ProfileModal } from './components/ProfileModal';
import { RecordBannerToast } from './components/RecordBannerToast';
import { RedeemCodeModal } from './components/RedeemCodeModal';
import { SanctuaryModal } from './components/SanctuaryModal';
import { GameOverModal, PauseModal, SettingsModal } from './components/SystemModals';
import { TitleScreen } from './components/TitleScreen';
import { ACHIEVEMENTS } from './game/data/achievements';
import { preloadCinematicArtworks } from './game/data/cinematicAssets';
import { BOSSES } from './game/data/bosses';
import {
  CHAPTERS,
  getBossDialogue,
  getChapterForFloor,
  MEMORY_FRAGMENTS,
  type CinematicDef,
  type TowerWhisperDef,
} from './game/data/lore';
import { createDefaultCompetitiveStats, evaluateMilestoneCompetitiveTitles } from './game/data/rankings';
import { phaserBridge, type LevelUpOfferPayload } from './game/phaser/PhaserBridge';
import { PhaserCanvas } from './game/phaser/PhaserCanvas';
import {
  getTitleLabel,
  hasMeaningfulLocalProgress,
  mergeLocalAndCloudSave,
  reconcileSameAccountSave,
} from './game/systems/accountLogic';
import { audioEngine } from './game/systems/audioEngine';
import {
  createInitialAccountDocs,
  loadAccountBundle,
  loadCachedAccountSave,
  markAccountLocalMigrated,
  persistCachedAccountSave,
  recordCloudRun,
  redeemSecretCodeSecure,
  resetCloudAccountProgress,
  signOutAccount,
  syncCloudSave,
  updatePlayerProfile,
} from './game/systems/cloudSaveService';
import { normalizeLootFilterMode } from './game/systems/equipmentManager';
import {
  submitValidatedRankingUpdate,
  syncProfileAppearanceToLeaderboards,
} from './game/systems/rankingService';
import {
  createDefaultSave,
  loadSaveData,
  performAscension,
  persistSaveData,
  purchasePermanentUpgrade,
  syncAchievements,
} from './game/systems/saveManager';
import {
  createDefaultAdminDebugOverlays,
  createDefaultAdminFlags,
  createDefaultAdminStatOverrides,
  generateRunId,
  type AdminAuditClientEntry,
  type AdminDebugOverlays,
  type AdminGameplayFlags,
  type AdminStatOverrides,
} from './game/systems/adminConfig';
import {
  clearAdminSession,
  fetchAdminAuditLog,
  recordAdminAuditAction,
  taintRunOnServer,
  verifyOwnerAdminSession,
} from './game/systems/adminService';
import {
  createDefaultNarrativeProgress,
  evaluateTowerWhisper,
  pickMemoryFragmentForEvent,
  shouldShowChapterTransition,
} from './game/systems/narrativeManager';
import {
  addUnseenItemId,
  evaluateGearDropHint,
  evaluateGearPickupHint,
  getLootToastDurationMs,
  loadLootDiscoveryState,
  markEquipmentEquipped,
  pruneUnseenItemIds,
  pushLootToast,
  saveLootDiscoveryState,
  shouldShowRareLootToast,
  type LootDiscoveryState,
  type LootHintNotification,
  type LootToastNotification,
} from './game/systems/lootDiscovery';
import type { RedeemCodeResult } from './game/systems/secretCodeManager';
import type {
  ActiveEventPayload,
  ActiveModalType,
  AvatarId,
  ClassId,
  GameStateMode,
  NarrativeOverlayPayload,
  PermanentUpgrades,
  PlayerAccountMeta,
  PlayerProfileData,
  RecordBannerPayload,
  RunHUDSnapshot,
  RunRecord,
  RunSummarySnapshot,
  SaveData,
  SettingsData,
  SynergyId,
  UpgradeOption,
} from './game/types';
import { auth } from './lib/firebase';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [gameState, setGameState] = useState<GameStateMode>('title');
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [characterTab, setCharacterTab] = useState<'inventory' | 'skills' | 'stats'>('inventory');
  const [hud, setHud] = useState<RunHUDSnapshot | null>(null);
  const [levelUpOffer, setLevelUpOffer] = useState<LevelUpOfferPayload | null>(null);
  const [activeEvent, setActiveEvent] = useState<ActiveEventPayload | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummarySnapshot | null>(null);
  const [phaserReady, setPhaserReady] = useState(false);

  // Account & Cloud Save state
  const [authLoading, setAuthLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfileData | null>(null);
  const [accountMeta, setAccountMeta] = useState<PlayerAccountMeta | null>(null);
  const [authModalStep, setAuthModalStep] = useState<AuthModalStep>('login');
  const [pendingCloudSaveForMigration, setPendingCloudSaveForMigration] = useState<SaveData | null>(null);
  const [guestSaveSnapshot, setGuestSaveSnapshot] = useState<SaveData>(() => loadSaveData());

  // Narrative, Cinematics & Environmental Storytelling state
  const [activeCinematic, setActiveCinematic] = useState<CinematicDef['id'] | null>(null);
  const [cinematicReturnContext, setCinematicReturnContext] = useState<'startRun' | 'archive' | 'resumePlay' | null>(null);
  const [chapterTransition, setChapterTransition] = useState<{
    chapterIndex: number;
    floor: number;
    isFirstDiscovery: boolean;
  } | null>(null);
  const [narrativeOverlay, setNarrativeOverlay] = useState<NarrativeOverlayPayload | null>(null);
  const [recordBanner, setRecordBanner] = useState<RecordBannerPayload | null>(null);
  const [unseenItemIds, setUnseenItemIds] = useState<string[]>([]);
  const [activeLootHint, setActiveLootHint] = useState<LootHintNotification | null>(null);
  const [lootToasts, setLootToasts] = useState<LootToastNotification[]>([]);

  // Owner-only Administration & Developer Tools state (never persisted; server-verified only)
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [isSandboxSaveActive, setIsSandboxSaveActive] = useState(false);
  const [isCurrentRunTestMode, setIsCurrentRunTestMode] = useState(false);
  const [adminFlags, setAdminFlags] = useState<AdminGameplayFlags>(() => createDefaultAdminFlags());
  const [adminOverrides, setAdminOverrides] = useState<AdminStatOverrides>(() =>
    createDefaultAdminStatOverrides()
  );
  const [adminOverlays, setAdminOverlays] = useState<AdminDebugOverlays>(() =>
    createDefaultAdminDebugOverlays()
  );
  const [adminAuditEntries, setAdminAuditEntries] = useState<AdminAuditClientEntry[]>([]);
  const [adminTaintedRunCount, setAdminTaintedRunCount] = useState(0);

  const saveRef = useRef(save);
  saveRef.current = save;
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const activeModalRef = useRef(activeModal);
  activeModalRef.current = activeModal;
  const characterTabRef = useRef(characterTab);
  characterTabRef.current = characterTab;
  const activeCinematicRef = useRef(activeCinematic);
  activeCinematicRef.current = activeCinematic;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const firebaseUserRef = useRef(firebaseUser);
  firebaseUserRef.current = firebaseUser;
  const isAdminVerifiedRef = useRef(isAdminVerified);
  isAdminVerifiedRef.current = isAdminVerified;
  const adminFlagsRef = useRef(adminFlags);
  adminFlagsRef.current = adminFlags;
  const isSandboxSaveActiveRef = useRef(false);
  const isCurrentRunTestModeRef = useRef(false);
  const legitSaveBackupRef = useRef<SaveData | null>(null);
  const currentRunIdRef = useRef<string | null>(null);

  const pendingCloudSyncTimerRef = useRef<number | null>(null);
  const pendingCloudSyncDirtyRef = useRef(false);
  const cloudSyncBackoffUntilRef = useRef<number>(0);
  const cloudSyncConsecutiveFailsRef = useRef<number>(0);
  const globalPointerDownRef = useRef(false);
  const globalHeldKeysRef = useRef<Set<string>>(new Set());
  const pendingStartClassRef = useRef<ClassId | undefined>(undefined);
  const narrativeOverlayCounterRef = useRef(1);
  const narrativeOverlayTimerRef = useRef<number | null>(null);
  const recordBannerCounterRef = useRef(1);
  const recordBannerTimerRef = useRef<number | null>(null);
  const delayedWhisperTimerRef = useRef<number | null>(null);
  const lootDiscoveryRef = useRef<LootDiscoveryState>(loadLootDiscoveryState());
  const lootNotificationCounterRef = useRef(1);
  const lootHintTimerRef = useRef<number | null>(null);
  const lootToastTimersRef = useRef<Map<number, number>>(new Map());

  // Track primary pointer & Digit1-3 state continuously so level-up modal knows if combat input was already held
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0) globalPointerDownRef.current = true;
    };
    const onPointerUp = () => {
      globalPointerDownRef.current = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
        globalHeldKeysRef.current.add(e.code);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      globalHeldKeysRef.current.delete(e.code);
    };
    const onBlur = () => {
      globalPointerDownRef.current = false;
      globalHeldKeysRef.current.clear();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerUp, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerUp, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Flush versioned cloud save immediately when needed (never per frame or per attack!)
  const flushCloudSaveNow = useCallback(async (overrideSave?: SaveData, force = false) => {
    if (pendingCloudSyncTimerRef.current !== null) {
      window.clearTimeout(pendingCloudSyncTimerRef.current);
      pendingCloudSyncTimerRef.current = null;
    }
    if (isSandboxSaveActiveRef.current || isCurrentRunTestModeRef.current) return;
    const user = firebaseUserRef.current;
    const prof = profileRef.current;
    if (!user || !user.emailVerified || !prof) return;

    const now = Date.now();
    if (!force && now < cloudSyncBackoffUntilRef.current) {
      pendingCloudSyncDirtyRef.current = true;
      return;
    }

    pendingCloudSyncDirtyRef.current = false;
    const targetSave = overrideSave ?? saveRef.current;
    try {
      await syncCloudSave(user.uid, targetSave);
      cloudSyncConsecutiveFailsRef.current = 0;
      cloudSyncBackoffUntilRef.current = 0;
    } catch {
      // Back off automatic retries so transient permission/network issues never spam duplicate errors on every floor/event
      cloudSyncConsecutiveFailsRef.current = Math.min(5, cloudSyncConsecutiveFailsRef.current + 1);
      const backoffMs = Math.min(60000, 5000 * Math.pow(2, cloudSyncConsecutiveFailsRef.current - 1));
      cloudSyncBackoffUntilRef.current = Date.now() + backoffMs;
      pendingCloudSyncDirtyRef.current = true;
    }
  }, []);

  const scheduleCloudSave = useCallback(
    (delayMs: number, immediate = false) => {
      if (isSandboxSaveActiveRef.current || isCurrentRunTestModeRef.current) return;
      const user = firebaseUserRef.current;
      const prof = profileRef.current;
      if (!user || !user.emailVerified || !prof) return;

      pendingCloudSyncDirtyRef.current = true;
      if (immediate) {
        void flushCloudSaveNow(undefined, false);
        return;
      }
      if (Date.now() < cloudSyncBackoffUntilRef.current) {
        return;
      }
      if (pendingCloudSyncTimerRef.current !== null) {
        window.clearTimeout(pendingCloudSyncTimerRef.current);
      }
      pendingCloudSyncTimerRef.current = window.setTimeout(() => {
        pendingCloudSyncTimerRef.current = null;
        void flushCloudSaveNow(undefined, false);
      }, delayMs);
    },
    [flushCloudSaveNow]
  );

  // Flush any pending cloud sync on pagehide / reconnect so players do not lose recent progress
  useEffect(() => {
    const onPageHide = () => {
      if (pendingCloudSyncDirtyRef.current) {
        void flushCloudSaveNow();
      }
    };
    const onOnline = () => {
      if (pendingCloudSyncDirtyRef.current) {
        void flushCloudSaveNow();
      }
    };
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('online', onOnline);
    };
  }, [flushCloudSaveNow]);

  /**
   * Central state updater for SaveData.
   * syncMode controls cloud write cadence:
   * - 'none': local cache only (e.g. per-kill counter during combat, synced at floor/run end)
   * - 'debounced': debounced cloud sync (e.g. settings slider or floor milestone)
   * - 'immediate': immediate cloud sync (e.g. run end, permanent upgrade, ascension, achievement, code)
   */
  const updateSave = useCallback(
    (
      updater: (prev: SaveData) => SaveData,
      syncMode: 'none' | 'debounced' | 'immediate' = 'none'
    ) => {
      const prev = saveRef.current;
      const computed = syncAchievements(updater(prev)).save;
      const next: SaveData =
        syncMode === 'none'
          ? computed
          : { ...computed, saveVersion: Math.max(prev.saveVersion, computed.saveVersion) + 1 };

      saveRef.current = next;
      setSave(next);

      if (isSandboxSaveActiveRef.current || isCurrentRunTestModeRef.current) {
        // Admin sandbox / test run: keep changes strictly in-memory so legitimate progress is never contaminated
        return;
      }

      const user = firebaseUserRef.current;
      const prof = profileRef.current;
      if (user && prof) {
        persistCachedAccountSave(user.uid, next);
        if (syncMode === 'immediate') {
          void flushCloudSaveNow(next);
        } else if (syncMode === 'debounced') {
          scheduleCloudSave(1800, false);
        }
      } else {
        persistSaveData(next);
        setGuestSaveSnapshot(next);
      }
    },
    [flushCloudSaveNow, scheduleCloudSave]
  );

  const enterSandboxSave = useCallback(() => {
    if (isSandboxSaveActiveRef.current) return;
    legitSaveBackupRef.current = structuredClone(saveRef.current);
    if (pendingCloudSyncTimerRef.current !== null) {
      window.clearTimeout(pendingCloudSyncTimerRef.current);
      pendingCloudSyncTimerRef.current = null;
    }
    pendingCloudSyncDirtyRef.current = false;
    isSandboxSaveActiveRef.current = true;
    setIsSandboxSaveActive(true);
  }, []);

  const exitSandboxSave = useCallback(() => {
    if (!isSandboxSaveActiveRef.current) return;
    const restored = legitSaveBackupRef.current;
    legitSaveBackupRef.current = null;
    isSandboxSaveActiveRef.current = false;
    setIsSandboxSaveActive(false);
    isCurrentRunTestModeRef.current = false;
    setIsCurrentRunTestMode(false);
    setAdminFlags(createDefaultAdminFlags());
    setAdminOverrides(createDefaultAdminStatOverrides());
    setAdminOverlays(createDefaultAdminDebugOverlays());
    if (restored) {
      saveRef.current = restored;
      setSave(restored);
    }
  }, []);

  // Hydrate authenticated user bundle (profile, account meta, cloud save, onboarding / migration prompts)
  const hydrateAuthenticatedUser = useCallback(async (user: User) => {
    setFirebaseUser(user);

    if (!user.emailVerified) {
      clearAdminSession();
      setIsAdminVerified(false);
      setAdminPanelOpen(false);
      setProfile(null);
      setAccountMeta(null);
      setAuthModalStep('verifyEmail');
      setActiveModal('auth');
      setAuthLoading(false);
      return;
    }

    // Independently verify owner-only administrative privileges on the server via Firebase ID token
    void verifyOwnerAdminSession(user).then((verified) => {
      if (firebaseUserRef.current?.uid === user.uid) {
        setIsAdminVerified(verified);
        if (!verified) setAdminPanelOpen(false);
      }
    });

    try {
      const bundle = await loadAccountBundle(user);
      const currentGuestSave = loadSaveData();
      setGuestSaveSnapshot(currentGuestSave);

      if (!bundle) {
        // First login (Google or newly verified email/password): prompt for unique username
        setProfile(null);
        setAccountMeta(null);
        setPendingCloudSaveForMigration(null);
        setAuthModalStep('chooseUsername');
        setActiveModal('auth');
        setAuthLoading(false);
        return;
      }

      setProfile(bundle.profile);
      setAccountMeta(bundle.account);

      // Reconcile cloud save with same-UID offline cache (prevents overwriting newer progress)
      const cachedSameUid = loadCachedAccountSave(user.uid);
      let activeCloudSave = bundle.save;
      if (cachedSameUid) {
        const reconciled = reconcileSameAccountSave(cachedSameUid, bundle.save);
        activeCloudSave = reconciled.resolved;
        if (reconciled.shouldPushToCloud) {
          void syncCloudSave(user.uid, activeCloudSave).catch(() => {});
        }
      }

      // Check one-time local guest progress migration offer
      if (!bundle.account.localMigrated && hasMeaningfulLocalProgress(currentGuestSave)) {
        setSave(activeCloudSave);
        setPendingCloudSaveForMigration(activeCloudSave);
        setAuthModalStep('migrateLocal');
        setActiveModal('auth');
        setAuthLoading(false);
        return;
      }

      setSave(activeCloudSave);
      setPendingCloudSaveForMigration(null);
      if (activeModalRef.current === 'auth') {
        setActiveModal(null);
      }
    } catch {
      // Fallback to cached save for this UID if offline
      const cached = loadCachedAccountSave(user.uid);
      if (cached) {
        setSave(cached);
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  // Listen to Firebase Auth persistence across reloads
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        clearAdminSession();
        setIsAdminVerified(false);
        setAdminPanelOpen(false);
        legitSaveBackupRef.current = null;
        isSandboxSaveActiveRef.current = false;
        setIsSandboxSaveActive(false);
        isCurrentRunTestModeRef.current = false;
        setIsCurrentRunTestMode(false);
        setAdminFlags(createDefaultAdminFlags());
        setAdminOverrides(createDefaultAdminStatOverrides());
        setAdminOverlays(createDefaultAdminDebugOverlays());
        setAdminAuditEntries([]);
        setAdminTaintedRunCount(0);
        setFirebaseUser(null);
        setProfile(null);
        setAccountMeta(null);
        setPendingCloudSaveForMigration(null);
        const guest = loadSaveData();
        setGuestSaveSnapshot(guest);
        setSave(guest);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      void hydrateAuthenticatedUser(user);
    });
    return () => unsub();
  }, [hydrateAuthenticatedUser]);

  const handleCompleteUsernameSetup = useCallback(
    async (chosenUsername: string, avatarId: AvatarId) => {
      const user = firebaseUserRef.current;
      if (!user) return;

      const currentGuestSave = loadSaveData();
      const shouldOfferMigration = hasMeaningfulLocalProgress(currentGuestSave);

      const created = await createInitialAccountDocs({
        user,
        username: chosenUsername,
        avatarId,
        initialSave: createDefaultSave(),
        markLocalMigrated: !shouldOfferMigration,
      });

      setProfile(created.profile);
      setAccountMeta(created.account);

      if (shouldOfferMigration) {
        setGuestSaveSnapshot(currentGuestSave);
        setPendingCloudSaveForMigration(created.save);
        setSave(created.save);
        setAuthModalStep('migrateLocal');
        setActiveModal('auth');
      } else {
        setSave(created.save);
        setActiveModal(null);
      }
    },
    []
  );

  const handleConfirmLocalMigration = useCallback(async (importLocal: boolean) => {
    const user = firebaseUserRef.current;
    if (!user) return;

    const cloudBase = pendingCloudSaveForMigration ?? saveRef.current;
    const localGuest = loadSaveData();

    if (importLocal) {
      const merged = mergeLocalAndCloudSave(localGuest, cloudBase);
      await syncCloudSave(user.uid, merged);
      await markAccountLocalMigrated(user.uid);
      setSave(merged);
      setAccountMeta((prev) => (prev ? { ...prev, localMigrated: true } : prev));
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              bestFloor: merged.bestFloor,
              bestLevel: merged.bestLevel,
              totalKills: merged.totalKills,
              totalBossKills: merged.totalBossKills,
              totalRuns: merged.totalRuns,
              totalPlayTimeSec: merged.totalPlayTimeSec,
              ascensionLevel: merged.ascensionLevel,
              achievementsCount: merged.unlockedAchievements.length,
            }
          : prev
      );
    } else {
      await markAccountLocalMigrated(user.uid);
      setSave(cloudBase);
      setAccountMeta((prev) => (prev ? { ...prev, localMigrated: true } : prev));
    }

    setPendingCloudSaveForMigration(null);
    setActiveModal(null);
  }, [pendingCloudSaveForMigration]);

  const handleVerifyEmailRefresh = useCallback(async (): Promise<boolean> => {
    const user = auth.currentUser;
    if (!user) return false;
    await user.reload();
    await user.getIdToken(true);
    if (user.emailVerified) {
      await hydrateAuthenticatedUser(user);
      return true;
    }
    return false;
  }, [hydrateAuthenticatedUser]);

  const handleSignOut = useCallback(async () => {
    if (pendingCloudSyncDirtyRef.current) {
      await flushCloudSaveNow();
    }
    await signOutAccount();
    setActiveModal(null);
  }, [flushCloudSaveNow]);

  const handleUpdateProfile = useCallback(
    async (patch: {
      username: string;
      avatarId: AvatarId;
      equippedTitle: string;
      favoriteClass: ClassId;
      publicProfile: boolean;
    }) => {
      const cur = profileRef.current;
      if (!cur) return;
      const updated = await updatePlayerProfile(cur, patch);
      setProfile(updated);
      void syncProfileAppearanceToLeaderboards(updated, saveRef.current).catch(() => {});
    },
    []
  );

  // Mirror game state & custom gameplay reticle visibility to document.body.dataset
  useEffect(() => {
    document.body.dataset.state = gameState;
    document.body.dataset.reticle =
      gameState === 'playing' && activeModal === null && activeCinematic === null ? 'true' : 'false';
  }, [gameState, activeModal, activeCinematic]);

  // Expose internal bridge reference for automated QA checks without adding any visible debug UI
  useEffect(() => {
    (window as unknown as { __dungeonBridge?: typeof phaserBridge }).__dungeonBridge = phaserBridge;
    return () => {
      if (narrativeOverlayTimerRef.current !== null) {
        window.clearTimeout(narrativeOverlayTimerRef.current);
      }
      if (recordBannerTimerRef.current !== null) {
        window.clearTimeout(recordBannerTimerRef.current);
      }
      if (delayedWhisperTimerRef.current !== null) {
        window.clearTimeout(delayedWhisperTimerRef.current);
      }
      if (lootHintTimerRef.current !== null) {
        window.clearTimeout(lootHintTimerRef.current);
      }
      for (const tId of lootToastTimersRef.current.values()) {
        window.clearTimeout(tId);
      }
      lootToastTimersRef.current.clear();
    };
  }, []);

  const dismissRecordBanner = useCallback(() => {
    if (recordBannerTimerRef.current !== null) {
      window.clearTimeout(recordBannerTimerRef.current);
      recordBannerTimerRef.current = null;
    }
    setRecordBanner(null);
  }, []);

  const showRecordBanner = useCallback(
    (payload: Omit<RecordBannerPayload, 'id'>, durationMs = 4600) => {
      if (recordBannerTimerRef.current !== null) {
        window.clearTimeout(recordBannerTimerRef.current);
      }
      const id = recordBannerCounterRef.current++;
      setRecordBanner({ ...payload, id });
      recordBannerTimerRef.current = window.setTimeout(() => {
        recordBannerTimerRef.current = null;
        setRecordBanner((cur) => (cur?.id === id ? null : cur));
      }, durationMs);
    },
    []
  );

  const dismissNarrativeOverlay = useCallback(() => {
    if (narrativeOverlayTimerRef.current !== null) {
      window.clearTimeout(narrativeOverlayTimerRef.current);
      narrativeOverlayTimerRef.current = null;
    }
    setNarrativeOverlay(null);
  }, []);

  const dismissLootHint = useCallback(() => {
    if (lootHintTimerRef.current !== null) {
      window.clearTimeout(lootHintTimerRef.current);
      lootHintTimerRef.current = null;
    }
    setActiveLootHint(null);
  }, []);

  const dismissLootToast = useCallback((id: number) => {
    const timer = lootToastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      lootToastTimersRef.current.delete(id);
    }
    setLootToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearLootNotifications = useCallback(() => {
    if (lootHintTimerRef.current !== null) {
      window.clearTimeout(lootHintTimerRef.current);
      lootHintTimerRef.current = null;
    }
    for (const timer of lootToastTimersRef.current.values()) {
      window.clearTimeout(timer);
    }
    lootToastTimersRef.current.clear();
    setActiveLootHint(null);
    setLootToasts([]);
    setUnseenItemIds([]);
  }, []);

  const showLootHint = useCallback((hintData: Omit<LootHintNotification, 'id'>) => {
    if (lootHintTimerRef.current !== null) {
      window.clearTimeout(lootHintTimerRef.current);
    }
    const id = lootNotificationCounterRef.current++;
    setActiveLootHint({ ...hintData, id });
    lootHintTimerRef.current = window.setTimeout(() => {
      lootHintTimerRef.current = null;
      setActiveLootHint((cur) => (cur?.id === id ? null : cur));
    }, hintData.durationMs);
  }, []);

  const enqueueLootToast = useCallback((toastData: Omit<LootToastNotification, 'id'>) => {
    const id = lootNotificationCounterRef.current++;
    const toast: LootToastNotification = { ...toastData, id };
    setLootToasts((prev) => {
      const next = pushLootToast(prev, toast);
      const nextIds = new Set(next.map((t) => t.id));
      for (const old of prev) {
        if (!nextIds.has(old.id)) {
          const oldTimer = lootToastTimersRef.current.get(old.id);
          if (oldTimer !== undefined) {
            window.clearTimeout(oldTimer);
            lootToastTimersRef.current.delete(old.id);
          }
        }
      }
      return next;
    });
    const timer = window.setTimeout(() => {
      lootToastTimersRef.current.delete(id);
      setLootToasts((prev) => prev.filter((t) => t.id !== id));
    }, toastData.durationMs);
    lootToastTimersRef.current.set(id, timer);
  }, []);

  const markInventoryViewed = useCallback(() => {
    setUnseenItemIds((prev) => (prev.length === 0 ? prev : []));
  }, []);

  const dismissChapterTransition = useCallback(() => {
    setChapterTransition(null);
  }, []);

  const showNarrativeOverlay = useCallback(
    (payload: Omit<NarrativeOverlayPayload, 'id'>, durationMs = 5000) => {
      if (narrativeOverlayTimerRef.current !== null) {
        window.clearTimeout(narrativeOverlayTimerRef.current);
      }
      const id = narrativeOverlayCounterRef.current++;
      setNarrativeOverlay({ ...payload, id });
      narrativeOverlayTimerRef.current = window.setTimeout(() => {
        narrativeOverlayTimerRef.current = null;
        setNarrativeOverlay((cur) => (cur?.id === id ? null : cur));
      }, durationMs);
    },
    []
  );

  const tryTriggerWhisper = useCallback(
    (triggerId: TowerWhisperDef['id'], delayMs = 0) => {
      const whisper = evaluateTowerWhisper(saveRef.current.narrative.triggeredWhispers, triggerId);
      if (!whisper) return;

      updateSave(
        (prev) =>
          prev.narrative.triggeredWhispers.includes(whisper.id)
            ? prev
            : {
                ...prev,
                narrative: {
                  ...prev.narrative,
                  triggeredWhispers: [...prev.narrative.triggeredWhispers, whisper.id],
                },
              },
        'debounced'
      );

      const fire = () => {
        audioEngine.playTowerWhisper();
        showNarrativeOverlay(
          {
            kind: 'tower_whisper',
            speaker: whisper.title,
            text: whisper.message,
            accentColor: '#c084fc',
          },
          5000
        );
      };

      if (delayMs > 0) {
        if (delayedWhisperTimerRef.current !== null) {
          window.clearTimeout(delayedWhisperTimerRef.current);
        }
        delayedWhisperTimerRef.current = window.setTimeout(() => {
          delayedWhisperTimerRef.current = null;
          fire();
        }, delayMs);
      } else {
        fire();
      }
    },
    [showNarrativeOverlay, updateSave]
  );

  // Apply audio & Phaser settings on mount and change
  useEffect(() => {
    audioEngine.applySettings(save.settings);
    phaserBridge.getController()?.applySettings(save.settings);
  }, [save.settings, phaserReady]);

  // Register Phaser -> React event callbacks
  useEffect(() => {
    phaserBridge.setCallbacks({
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
        setUnseenItemIds((prev) =>
          prev.length === 0
            ? prev
            : pruneUnseenItemIds(
                prev,
                snapshot.inventory.map((i) => i.id)
              )
        );
      },
      onLevelUpOffer: (payload) => {
        setLevelUpOffer(payload);
        setActiveModal('levelUp');
      },
      onEventTrigger: (payload) => {
        setActiveEvent(payload);
        setActiveModal('event');
      },
      onSynergyUnlocked: (synergyId: SynergyId) => {
        updateSave(
          (prev) =>
            prev.discoveredSynergies.includes(synergyId)
              ? prev
              : { ...prev, discoveredSynergies: [...prev.discoveredSynergies, synergyId] },
          'debounced'
        );
      },
      onEnemyKilled: (id, isBoss) => {
        // Never write to cloud per kill; only update local state and flush on floor milestone / run end
        updateSave(
          (prev) => ({
            ...prev,
            totalKills: prev.totalKills + 1,
            totalBossKills: prev.totalBossKills + (isBoss ? 1 : 0),
            bestiaryKills: {
              ...prev.bestiaryKills,
              [id]: (prev.bestiaryKills[id] ?? 0) + 1,
            },
          }),
          'none'
        );
      },
      onQuickSaveProgress: (delta) => {
        // Triggered on floor clear / meaningful milestone — debounced cloud save
        updateSave(
          (prev) => ({
            ...prev,
            crystals: prev.crystals + delta.crystalsDelta,
            totalCrystalsEarned: prev.totalCrystalsEarned + delta.crystalsDelta,
            bestFloor: Math.max(prev.bestFloor, delta.floor),
            bestLevel: Math.max(prev.bestLevel, delta.level),
          }),
          'debounced'
        );
      },
      onFloorEntered: (floor, prevFloor) => {
        const chapter = getChapterForFloor(floor);
        const curNarrative = saveRef.current.narrative;
        const transition = shouldShowChapterTransition({
          floor,
          previousFloor: prevFloor,
          discoveredChapters: curNarrative.discoveredChapters,
          skipRepeatedTransitions: Boolean(saveRef.current.settings.skipRepeatedTransitions),
        });

        const needsUpdate =
          !curNarrative.discoveredChapters.includes(chapter.index) ||
          !curNarrative.reachedBiomes.includes(chapter.index) ||
          (floor > 100 && !curNarrative.infiniteAscensionUnlocked);

        if (needsUpdate) {
          updateSave(
            (prev) => ({
              ...prev,
              narrative: {
                ...prev.narrative,
                discoveredChapters: prev.narrative.discoveredChapters.includes(chapter.index)
                  ? prev.narrative.discoveredChapters
                  : [...prev.narrative.discoveredChapters, chapter.index].sort((a, b) => a - b),
                reachedBiomes: prev.narrative.reachedBiomes.includes(chapter.index)
                  ? prev.narrative.reachedBiomes
                  : [...prev.narrative.reachedBiomes, chapter.index].sort((a, b) => a - b),
                infiniteAscensionUnlocked: prev.narrative.infiniteAscensionUnlocked || floor > 100,
              },
            }),
            'debounced'
          );
        }

        if (transition.show) {
          setChapterTransition({
            chapterIndex: transition.chapterIndex,
            floor,
            isFirstDiscovery: transition.isFirstDiscovery,
          });
          audioEngine.playChapterTransition(chapter.index);
        }

        if (floor === 1) {
          tryTriggerWhisper('first_run', 3100);
        } else if (floor >= 150) {
          tryTriggerWhisper('floor_150', 1200);
        } else if (floor >= 100) {
          tryTriggerWhisper('floor_100', 1200);
        } else if (floor >= 50) {
          tryTriggerWhisper('floor_50', 1200);
        }
      },
      onBossDialogue: (payload) => {
        if (!saveRef.current.narrative.discoveredBosses.includes(payload.bossId)) {
          updateSave(
            (prev) => ({
              ...prev,
              narrative: {
                ...prev.narrative,
                discoveredBosses: prev.narrative.discoveredBosses.includes(payload.bossId)
                  ? prev.narrative.discoveredBosses
                  : [...prev.narrative.discoveredBosses, payload.bossId],
              },
            }),
            'debounced'
          );
        }
        showNarrativeOverlay(
          {
            kind: 'boss_dialogue',
            speaker: payload.bossName,
            text: payload.text,
            accentColor: payload.accentColor,
          },
          5000
        );
      },
      onBossDefeatedNarrative: (bossId, floor) => {
        const chapter = getChapterForFloor(floor);
        const alreadyUnlockedInfinite = saveRef.current.narrative.infiniteAscensionUnlocked;
        const triggerFloor100Cinematic =
          (bossId === 'dungeon_god' || floor === 100) && !alreadyUnlockedInfinite;

        updateSave(
          (prev) => {
            const n = prev.narrative;
            return {
              ...prev,
              narrative: {
                ...n,
                discoveredBosses: n.discoveredBosses.includes(bossId)
                  ? n.discoveredBosses
                  : [...n.discoveredBosses, bossId],
                defeatedBosses: n.defeatedBosses.includes(bossId)
                  ? n.defeatedBosses
                  : [...n.defeatedBosses, bossId],
                unlockedRevelations: n.unlockedRevelations.includes(chapter.index)
                  ? n.unlockedRevelations
                  : [...n.unlockedRevelations, chapter.index].sort((a, b) => a - b),
                infiniteAscensionUnlocked: n.infiniteAscensionUnlocked || triggerFloor100Cinematic,
                unlockedCinematics:
                  triggerFloor100Cinematic && !n.unlockedCinematics.includes('floor100_ascension')
                    ? [...n.unlockedCinematics, 'floor100_ascension']
                    : n.unlockedCinematics,
              },
            };
          },
          triggerFloor100Cinematic ? 'immediate' : 'debounced'
        );

        tryTriggerWhisper('first_boss', 2600);

        if (triggerFloor100Cinematic) {
          phaserBridge.getController()?.setPaused(true);
          setChapterTransition(null);
          setCinematicReturnContext('resumePlay');
          setActiveCinematic('floor100_ascension');
        }
      },
      onMemoryFragmentSource: (source, floor, bossId) => {
        const frag = pickMemoryFragmentForEvent({
          collectedIds: saveRef.current.narrative.collectedFragments,
          source,
          floor,
          bossId,
        });
        if (!frag) return;
        updateSave(
          (prev) => ({
            ...prev,
            narrative: {
              ...prev.narrative,
              collectedFragments: prev.narrative.collectedFragments.includes(frag.id)
                ? prev.narrative.collectedFragments
                : [...prev.narrative.collectedFragments, frag.id],
            },
          }),
          'debounced'
        );
        audioEngine.playMemoryFragment();
        showNarrativeOverlay(
          {
            kind: 'fragment',
            speaker: frag.title,
            text: frag.excerpt,
            accentColor: '#d4a64a',
          },
          5000
        );
      },
      onMythicPicked: () => {
        tryTriggerWhisper('first_mythic', 450);
      },
      onGearDropped: (_item, source) => {
        const result = evaluateGearDropHint(lootDiscoveryRef.current, Date.now(), source);
        if (result.nextState !== lootDiscoveryRef.current) {
          lootDiscoveryRef.current = result.nextState;
          saveLootDiscoveryState(result.nextState);
        }
        if (result.hint) {
          showLootHint(result.hint);
        }
      },
      onGearCollected: (item, autoSold, hasEquippedAny) => {
        if (!autoSold) {
          const isViewingInventory =
            activeModalRef.current === 'character' && characterTabRef.current === 'inventory';
          if (!isViewingInventory) {
            setUnseenItemIds((prev) => addUnseenItemId(prev, item.id));
          }

          const hintEval = evaluateGearPickupHint(
            lootDiscoveryRef.current,
            Date.now(),
            hasEquippedAny
          );
          if (hintEval.nextState !== lootDiscoveryRef.current) {
            lootDiscoveryRef.current = hintEval.nextState;
            saveLootDiscoveryState(hintEval.nextState);
          }
          if (hintEval.hint) {
            showLootHint(hintEval.hint);
          }
          if (shouldShowRareLootToast(item.rarity)) {
            enqueueLootToast({
              item,
              durationMs: getLootToastDurationMs(item.rarity),
            });
          }
        }
      },
      onGearEquipped: () => {
        const nextDiscovery = markEquipmentEquipped(lootDiscoveryRef.current);
        if (nextDiscovery !== lootDiscoveryRef.current) {
          lootDiscoveryRef.current = nextDiscovery;
          saveLootDiscoveryState(nextDiscovery);
        }
        dismissLootHint();
      },
      onRecordMilestone: (payload) => {
        showRecordBanner(payload, 4400);
      },
      onRunEnded: (summary) => {
        const runId = summary.runId || currentRunIdRef.current || generateRunId();
        const runIsTestMode = Boolean(
          summary.isTestMode || isCurrentRunTestModeRef.current || isSandboxSaveActiveRef.current
        );
        const effectiveSummary: RunSummarySnapshot = runIsTestMode
          ? { ...summary, runId, isTestMode: true, isNewFloorRecord: false }
          : { ...summary, runId };

        setRunSummary(effectiveSummary);
        setActiveModal(null);
        setLevelUpOffer(null);
        setActiveEvent(null);
        setChapterTransition(null);
        clearLootNotifications();
        document.body.dataset.state = 'gameover';
        setGameState('gameover');

        if (runIsTestMode) {
          // Test runs are strictly isolated: never alter legitimate records, cloud runs, or global rankings
          return;
        }

        const record: RunRecord = {
          id: runId,
          date: new Date().toISOString(),
          classId: summary.classId,
          floor: summary.floor,
          level: summary.level,
          kills: summary.kills,
          bossesKilled: summary.bossesKilled,
          durationSec: summary.durationSec,
          crystalsEarned: summary.crystalsEarned,
          ascensionLevel: saveRef.current.ascensionLevel,
        };

        const runGoldEarned = Math.max(0, Math.floor(summary.goldEarned ?? 0));
        const runMaxCombo = Math.max(0, Math.floor(summary.maxCombo ?? 0));
        const runHighestHit = Math.max(0, Math.floor(summary.highestSingleHit ?? 0));
        const runDamageTaken = Math.max(0, Math.floor(summary.damageTakenTotal ?? 0));
        const runNoDamageFloor10 = Boolean(summary.noDamageFloor10);

        let updatedSaveForRanking: SaveData = saveRef.current;

        updateSave(
          (prev) => {
            const prevComp = prev.competitive ?? createDefaultCompetitiveStats();
            const nextClassBest = {
              ...prevComp.classBestFloors,
              [summary.classId]: Math.max(
                prevComp.classBestFloors[summary.classId] ?? 0,
                summary.floor
              ),
            };
            const draft: SaveData = {
              ...prev,
              totalRuns: prev.totalRuns + 1,
              totalPlayTimeSec: prev.totalPlayTimeSec + Math.max(0, Math.floor(summary.durationSec)),
              bestFloor: Math.max(prev.bestFloor, summary.floor),
              bestLevel: Math.max(prev.bestLevel, summary.level),
              records: [record, ...prev.records]
                .sort((a, b) => b.floor - a.floor || b.level - a.level)
                .slice(0, 20),
              competitive: {
                highestCombo: Math.max(prevComp.highestCombo, runMaxCombo),
                totalGoldEarned: Math.min(500_000_000, prevComp.totalGoldEarned + runGoldEarned),
                highestSingleHit: Math.max(prevComp.highestSingleHit, runHighestHit),
                noDamageFloor10: prevComp.noDamageFloor10 || runNoDamageFloor10,
                classBestFloors: nextClassBest,
                unlockedTitles: [...prevComp.unlockedTitles],
              },
            };
            draft.competitive = {
              ...draft.competitive!,
              unlockedTitles: evaluateMilestoneCompetitiveTitles(draft),
            };
            updatedSaveForRanking = draft;
            return draft;
          },
          'immediate'
        );

        tryTriggerWhisper('first_death', 350);

        // Append immutable expedition entry & submit server-validated ranking update for authenticated legitimate runs
        const user = firebaseUserRef.current;
        const prof = profileRef.current;
        if (user && user.emailVerified && prof) {
          void recordCloudRun(user.uid, record).catch(() => {});

          if (!runIsTestMode && prof.publicProfile) {
            void submitValidatedRankingUpdate({
              profile: prof,
              save: updatedSaveForRanking,
              kind: 'run_end',
              runId,
              classId: summary.classId,
              floor: summary.floor,
              level: summary.level,
              kills: summary.kills,
              bossesKilled: summary.bossesKilled,
              maxCombo: runMaxCombo,
              goldEarned: runGoldEarned,
              highestSingleHit: runHighestHit,
              durationSec: summary.durationSec,
              damageTakenTotal: runDamageTaken,
              noDamageFloor10: runNoDamageFloor10,
              isTestMode: runIsTestMode,
            })
              .then((outcome) => {
                if (outcome.newlyUnlockedTitles.length > 0) {
                  updateSave((prev) => {
                    const c = prev.competitive ?? createDefaultCompetitiveStats();
                    const merged = Array.from(
                      new Set([...c.unlockedTitles, ...outcome.newlyUnlockedTitles])
                    ).slice(0, 32);
                    return {
                      ...prev,
                      competitive: { ...c, unlockedTitles: merged },
                    };
                  }, 'debounced');
                  const firstTitleLabel = getTitleLabel(outcome.newlyUnlockedTitles[0]);
                  showRecordBanner(
                    {
                      title: 'Novo Título Competitivo!',
                      detail: `“${firstTitleLabel}” desbloqueado no seu Perfil.`,
                      accent: 'gold',
                    },
                    5200
                  );
                } else if (outcome.banners.length > 0) {
                  showRecordBanner(outcome.banners[0], 5000);
                }
              })
              .catch(() => {});
          }
        }
      },
    });
    return () => phaserBridge.setCallbacks(null);
  }, [
    clearLootNotifications,
    dismissLootHint,
    enqueueLootToast,
    showLootHint,
    showNarrativeOverlay,
    showRecordBanner,
    tryTriggerWhisper,
    updateSave,
  ]);

  const launchRunNow = useCallback(
    (overrideClass?: ClassId, isTestMode = false) => {
      const effectiveTestMode = Boolean(
        isTestMode || isSandboxSaveActiveRef.current || adminFlagsRef.current.unlockAllClassesTemp
      );
      const runId = generateRunId();
      currentRunIdRef.current = runId;
      isCurrentRunTestModeRef.current = effectiveTestMode;
      setIsCurrentRunTestMode(effectiveTestMode);

      if (effectiveTestMode) {
        enterSandboxSave();
        if (isAdminVerifiedRef.current && firebaseUserRef.current) {
          void taintRunOnServer(firebaseUserRef.current, runId, 'started_in_test_mode');
        }
      }

      // Sync Admin Panel toggles with fresh run state (preserving unlockAllClassesTemp & debug overlays)
      setAdminFlags((prev) => ({
        ...createDefaultAdminFlags(),
        unlockAllClassesTemp: prev.unlockAllClassesTemp,
      }));
      setAdminOverrides(createDefaultAdminStatOverrides());

      const cls = overrideClass ?? saveRef.current.selectedClass;
      if (overrideClass && overrideClass !== saveRef.current.selectedClass) {
        updateSave((prev) => ({ ...prev, selectedClass: overrideClass }), 'debounced');
      }
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      audioEngine.playUiClick();
      setActiveModal(null);
      setLevelUpOffer(null);
      setActiveEvent(null);
      setRunSummary(null);
      dismissNarrativeOverlay();
      dismissRecordBanner();
      setChapterTransition(null);
      clearLootNotifications();
      lootDiscoveryRef.current = loadLootDiscoveryState();
      document.body.dataset.state = 'playing';
      setGameState('playing');
      phaserBridge
        .getController()
        ?.startNewRun(cls, saveRef.current, { isTestMode: effectiveTestMode, runId });
    },
    [
      clearLootNotifications,
      dismissNarrativeOverlay,
      dismissRecordBanner,
      enterSandboxSave,
      updateSave,
    ]
  );

  const startRun = useCallback(
    (overrideClass?: ClassId) => {
      const isAutostart = new URLSearchParams(window.location.search).get('autostart') === '1';
      if (!saveRef.current.narrative.introSeen && !isAutostart) {
        pendingStartClassRef.current = overrideClass;
        audioEngine.playUiClick();
        setActiveModal(null);
        setCinematicReturnContext('startRun');
        setActiveCinematic('intro');
        return;
      }
      launchRunNow(overrideClass, isAutostart);
    },
    [launchRunNow]
  );

  const handleCinematicComplete = useCallback(() => {
    const cid = activeCinematic;
    const ctx = cinematicReturnContext;
    setActiveCinematic(null);
    setCinematicReturnContext(null);

    if (cid === 'intro') {
      updateSave(
        (prev) => ({
          ...prev,
          narrative: {
            ...prev.narrative,
            introSeen: true,
            unlockedCinematics: prev.narrative.unlockedCinematics.includes('intro')
              ? prev.narrative.unlockedCinematics
              : [...prev.narrative.unlockedCinematics, 'intro'],
          },
        }),
        'debounced'
      );
    } else if (cid === 'floor100_ascension') {
      updateSave(
        (prev) => ({
          ...prev,
          narrative: {
            ...prev.narrative,
            infiniteAscensionUnlocked: true,
            unlockedCinematics: prev.narrative.unlockedCinematics.includes('floor100_ascension')
              ? prev.narrative.unlockedCinematics
              : [...prev.narrative.unlockedCinematics, 'floor100_ascension'],
          },
        }),
        'immediate'
      );
    }

    if (ctx === 'startRun') {
      const chosen = pendingStartClassRef.current;
      pendingStartClassRef.current = undefined;
      launchRunNow(chosen);
    } else if (ctx === 'resumePlay') {
      phaserBridge.getController()?.setPaused(false);
    }
  }, [activeCinematic, cinematicReturnContext, launchRunNow, updateSave]);

  // Support ?autostart=1 query param for instant testing & jump-in
  const autostartTriggered = useRef(false);
  useEffect(() => {
    if (!phaserReady || autostartTriggered.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autostartTriggered.current = true;
      startRun();
    }
  }, [phaserReady, startRun]);

  const openPause = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    if (activeModalRef.current === 'levelUp' || activeModalRef.current === 'event') return;
    setActiveModal(null);
    phaserBridge.getController()?.setPaused(true);
    document.body.dataset.state = 'paused';
    setGameState('paused');
  }, []);

  const resumePlaying = useCallback(() => {
    setActiveModal(null);
    document.body.dataset.state = 'playing';
    setGameState('playing');
    phaserBridge.getController()?.setPaused(false);
  }, []);

  const returnToTitle = useCallback(() => {
    phaserBridge.getController()?.stopRun();
    setHud(null);
    setActiveModal(null);
    setLevelUpOffer(null);
    setActiveEvent(null);
    setRunSummary(null);
    setChapterTransition(null);
    dismissNarrativeOverlay();
    clearLootNotifications();
    document.body.dataset.state = 'title';
    setGameState('title');
    if (pendingCloudSyncDirtyRef.current) {
      void flushCloudSaveNow();
    }
  }, [clearLootNotifications, dismissNarrativeOverlay, flushCloudSaveNow]);

  const openCharacterTab = useCallback((tab: 'inventory' | 'skills' | 'stats') => {
    if (gameStateRef.current !== 'playing') return;
    if (activeModalRef.current === 'levelUp' || activeModalRef.current === 'event') return;
    setCharacterTab(tab);
    setActiveModal('character');
    phaserBridge.getController()?.setPaused(true);
  }, []);

  const openSettingsInGame = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    if (activeModalRef.current === 'levelUp' || activeModalRef.current === 'event') return;
    setActiveModal('settings');
    phaserBridge.getController()?.setPaused(true);
  }, []);

  const toggleMute = useCallback(() => {
    updateSave(
      (prev) => ({
        ...prev,
        settings: { ...prev.settings, muted: !prev.settings.muted },
      }),
      'debounced'
    );
  }, [updateSave]);

  // Global keyboard shortcuts during play / pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (activeCinematicRef.current !== null) return;
      const st = gameStateRef.current;
      const modal = activeModalRef.current;

      const target = e.target;
      const isTextInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      // Owner-only Admin Panel toggle (F8) — completely inert unless server verified owner session
      if (e.code === 'F8' && isAdminVerifiedRef.current) {
        e.preventDefault();
        setAdminPanelOpen((prev) => !prev);
        return;
      }

      if (e.code === 'KeyM' && st === 'playing' && !modal && !isTextInput) {
        toggleMute();
        return;
      }

      if (e.code === 'Escape' || (e.code === 'KeyP' && !isTextInput)) {
        if (st === 'playing') {
          if (e.code === 'Escape' && !modal && phaserBridge.getController()?.hasPendingCast()) {
            phaserBridge.getController()?.cancelPendingCast();
            return;
          }
          if (modal === 'character') {
            resumePlaying();
          } else if (modal === 'settings') {
            resumePlaying();
          } else if (!modal) {
            openPause();
          }
        } else if (st === 'paused') {
          if (modal === 'settings') {
            setActiveModal(null);
          } else {
            resumePlaying();
          }
        } else if (st === 'title' && modal) {
          // Do not dismiss mandatory onboarding steps via Escape
          if (
            modal === 'auth' &&
            (authModalStep === 'chooseUsername' || authModalStep === 'migrateLocal')
          ) {
            return;
          }
          setActiveModal(null);
        }
        return;
      }

      if (st === 'playing' && modal !== 'levelUp' && modal !== 'event') {
        if (e.code === 'KeyI') {
          if (modal === 'character' && characterTab === 'inventory') resumePlaying();
          else openCharacterTab('inventory');
        } else if (e.code === 'KeyK') {
          if (modal === 'character' && characterTab === 'skills') resumePlaying();
          else openCharacterTab('skills');
        } else if (e.code === 'KeyC') {
          if (modal === 'character' && characterTab === 'stats') resumePlaying();
          else openCharacterTab('stats');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalStep, characterTab, openCharacterTab, openPause, resumePlaying, toggleMute]);

  const handleCommitUpgrade = useCallback((option: UpgradeOption): { hasMorePending: boolean } => {
    const result = phaserBridge.getController()?.selectUpgrade(option);
    return result ?? { hasMorePending: false };
  }, []);

  const handleLevelUpTransitionComplete = useCallback((hasMorePending: boolean) => {
    const ctrl = phaserBridge.getController();
    if (hasMorePending) {
      ctrl?.openNextPendingLevelUp();
    } else {
      setLevelUpOffer(null);
      setActiveModal(null);
      ctrl?.resumeAfterLevelUp();
    }
  }, []);

  const handleResolveEvent = useCallback((choiceId: string) => {
    audioEngine.playUiClick();
    setActiveEvent(null);
    setActiveModal(null);
    phaserBridge.getController()?.resolveEventChoice(choiceId);
  }, []);

  const handleBuyPermanent = useCallback(
    (key: keyof PermanentUpgrades) => {
      const next = purchasePermanentUpgrade(saveRef.current, key);
      if (next) {
        audioEngine.playPickup('crystal');
        updateSave(() => next, 'immediate');
      }
    },
    [updateSave]
  );

  const handleAscend = useCallback(() => {
    const next = performAscension(saveRef.current);
    if (next) {
      audioEngine.playLevelUp('mythic');
      updateSave(() => next, 'immediate');
      if (isSandboxSaveActiveRef.current || isCurrentRunTestModeRef.current) {
        return;
      }
      const user = firebaseUserRef.current;
      const prof = profileRef.current;
      if (user && user.emailVerified && prof && prof.publicProfile) {
        void submitValidatedRankingUpdate({
          profile: prof,
          save: next,
          kind: 'ascension',
          runId: `asc_${next.ascensionLevel}_${Date.now().toString(36)}`,
          classId: next.selectedClass,
          floor: next.bestFloor,
          level: next.bestLevel,
          kills: 0,
          bossesKilled: 0,
          maxCombo: 0,
          goldEarned: 0,
          highestSingleHit: 0,
          durationSec: 0,
          damageTakenTotal: 0,
          noDamageFloor10: false,
          isTestMode: false,
        })
          .then((outcome) => {
            if (outcome.banners.length > 0) {
              showRecordBanner(outcome.banners[0], 5000);
            }
          })
          .catch(() => {});
      }
    }
  }, [showRecordBanner, updateSave]);

  const handleClaimAchievement = useCallback(
    (achievementId: string) => {
      const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
      if (!def) return;
      updateSave(
        (prev) => {
          if (prev.claimedAchievements.includes(achievementId)) return prev;
          if (!def.check(prev).done) return prev;
          audioEngine.playPickup('crystal');
          return {
            ...prev,
            crystals: prev.crystals + def.rewardCrystals,
            totalCrystalsEarned: prev.totalCrystalsEarned + def.rewardCrystals,
            claimedAchievements: [...prev.claimedAchievements, achievementId],
          };
        },
        'immediate'
      );
    },
    [updateSave]
  );

  // Warm up cinematic paintings in background so transitions never wait on image decoding
  useEffect(() => {
    void preloadCinematicArtworks();
  }, []);

  const handleUpdateSettings = useCallback(
    (nextSettings: SettingsData) => {
      updateSave((prev) => ({ ...prev, settings: nextSettings }), 'debounced');
    },
    [updateSave]
  );

  const handleResetSave = useCallback(() => {
    if (isSandboxSaveActiveRef.current) {
      const fresh = createDefaultSave();
      saveRef.current = fresh;
      setSave(fresh);
      setActiveModal(null);
      return;
    }
    const user = firebaseUserRef.current;
    const prof = profileRef.current;
    if (user && user.emailVerified && prof) {
      void resetCloudAccountProgress(user.uid, saveRef.current)
        .then((fresh) => {
          setSave(fresh);
          setActiveModal(null);
        })
        .catch(() => {
          setActiveModal(null);
        });
      return;
    }

    const fresh = createDefaultSave();
    persistSaveData(fresh);
    setGuestSaveSnapshot(fresh);
    setSave(fresh);
    setActiveModal(null);
  }, []);

  const handleRedeemCode = useCallback(
    async (rawCode: string): Promise<RedeemCodeResult> => {
      const user = firebaseUserRef.current;
      const uid =
        !isSandboxSaveActiveRef.current && user && user.emailVerified && profileRef.current
          ? user.uid
          : null;
      const result = await redeemSecretCodeSecure({
        rawCode,
        save: saveRef.current,
        uid,
      });

      if (result.status === 'success') {
        audioEngine.playSecretUnlock(result.codeDef?.theme);
        const reward = result.codeDef?.reward;
        updateSave(
          (prev) => ({
            ...prev,
            redeemedCodes: Array.from(new Set([...prev.redeemedCodes, ...result.save.redeemedCodes])),
            unlockedSecretClasses: Array.from(
              new Set([...prev.unlockedSecretClasses, ...result.save.unlockedSecretClasses])
            ),
            crystals:
              reward?.type === 'crystals' ? prev.crystals + reward.amount : prev.crystals,
            totalCrystalsEarned:
              reward?.type === 'crystals'
                ? prev.totalCrystalsEarned + reward.amount
                : prev.totalCrystalsEarned,
          }),
          'immediate'
        );
      } else {
        audioEngine.playUiClick();
      }
      return result;
    },
    [updateSave]
  );

  const openAuthModal = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModalStep(mode);
    setActiveModal('auth');
  }, []);

  // ============================================================================
  // OWNER-ONLY ADMIN & DEVELOPER TOOLS HANDLERS
  // ============================================================================
  const handleAdminRunAction = useCallback(
    (category: string, action: string, summary: string, fn: () => void) => {
      if (!isAdminVerifiedRef.current) return;
      enterSandboxSave();
      isCurrentRunTestModeRef.current = true;
      setIsCurrentRunTestMode(true);
      phaserBridge.getController()?.adminMarkTestMode?.();
      fn();
      const user = firebaseUserRef.current;
      if (user) {
        void recordAdminAuditAction(user, {
          category,
          action,
          summary,
          runId: currentRunIdRef.current || undefined,
        }).then((entry) => {
          if (entry) {
            setAdminAuditEntries((prev) => [entry, ...prev].slice(0, 80));
          }
        });
      }
    },
    [enterSandboxSave]
  );

  const handleAdminUpdateFlags = useCallback(
    (partial: Partial<AdminGameplayFlags>, summary: string) => {
      handleAdminRunAction('gameplay', 'update_flags', summary, () => {
        setAdminFlags((prev) => ({ ...prev, ...partial }));
        phaserBridge.getController()?.adminSetFlags?.(partial);
      });
    },
    [handleAdminRunAction]
  );

  const handleAdminUpdateOverrides = useCallback(
    (partial: Partial<AdminStatOverrides>, summary: string) => {
      handleAdminRunAction('character', 'update_stat_overrides', summary, () => {
        setAdminOverrides((prev) => ({ ...prev, ...partial }));
        phaserBridge.getController()?.adminSetStatOverrides?.(partial);
      });
    },
    [handleAdminRunAction]
  );

  const handleAdminResetOverrides = useCallback(() => {
    handleAdminRunAction('character', 'reset_stat_overrides', 'Restaurar atributos originais', () => {
      const fresh = createDefaultAdminStatOverrides();
      setAdminOverrides(fresh);
      phaserBridge.getController()?.adminResetStatOverrides?.();
    });
  }, [handleAdminRunAction]);

  const handleAdminUpdateOverlays = useCallback(
    (partial: Partial<AdminDebugOverlays>) => {
      const summary = Object.entries(partial)
        .map(([k, v]) => `${k}=${v ? 'ON' : 'OFF'}`)
        .join(', ');
      handleAdminRunAction('diagnostics', 'toggle_overlay', `Debug visual: ${summary}`, () => {
        setAdminOverlays((prev) => ({ ...prev, ...partial }));
        phaserBridge.getController()?.adminSetDebugOverlays?.(partial);
      });
    },
    [handleAdminRunAction]
  );

  const handleAdminToggleUnlockAllClasses = useCallback(
    (next: boolean) => {
      handleAdminRunAction(
        'skills',
        'unlock_all_classes_temp',
        `Desbloquear todas as classes (Teste): ${next ? 'ON' : 'OFF'}`,
        () => {
          setAdminFlags((prev) => ({ ...prev, unlockAllClassesTemp: next }));
        }
      );
    },
    [handleAdminRunAction]
  );

  const handleAdminChangeLootFilter = useCallback(
    (mode: import('./game/types').LootFilterMode) => {
      handleAdminRunAction('equipment', 'loot_filter_mode', `Filtro de coleta: ${mode}`, () => {
        updateSave((prev) => ({ ...prev, settings: { ...prev.settings, lootFilterMode: mode } }), 'none');
      });
    },
    [handleAdminRunAction, updateSave]
  );

  const handleAdminAddSandboxCrystals = useCallback(
    (delta: number) => {
      handleAdminRunAction(
        'economy',
        'sandbox_crystals',
        `Cristais (Sandbox) ${delta >= 0 ? '+' : ''}${delta}`,
        () => {
          updateSave(
            (prev) => ({
              ...prev,
              crystals: Math.max(0, prev.crystals + delta),
            }),
            'none'
          );
        }
      );
    },
    [handleAdminRunAction, updateSave]
  );

  const handleAdminPlayCinematic = useCallback(
    (id: CinematicDef['id']) => {
      handleAdminRunAction('story', 'play_cinematic', `Reproduzir cutscene: ${id}`, () => {
        if (gameStateRef.current === 'playing') {
          phaserBridge.getController()?.setPaused(true);
          setCinematicReturnContext('resumePlay');
        } else {
          setCinematicReturnContext('archive');
        }
        setChapterTransition(null);
        setActiveCinematic(id);
      });
    },
    [handleAdminRunAction]
  );

  const handleAdminTriggerChapterTransition = useCallback(
    (chapterIndex: number, isFirstDiscovery: boolean) => {
      const ch = CHAPTERS[chapterIndex] ?? CHAPTERS[0];
      handleAdminRunAction(
        'story',
        'chapter_transition',
        `Transição ${ch.roman} (${isFirstDiscovery ? '1ª descoberta' : 'padrão'})`,
        () => {
          setChapterTransition({
            chapterIndex: ch.index,
            floor: ch.floorRange[0],
            isFirstDiscovery,
          });
          audioEngine.playChapterTransition(ch.index);
        }
      );
    },
    [handleAdminRunAction]
  );

  const handleAdminPlayBossDialogue = useCallback(
    (bossId: string, stage: 'intro' | 'midPhase' | 'defeat') => {
      const boss = BOSSES.find((b) => b.id === bossId) ?? BOSSES[0];
      const dialogue = getBossDialogue(boss.id);
      if (!dialogue) return;
      handleAdminRunAction(
        'story',
        'boss_dialogue',
        `Diálogo de ${boss.name} (${stage})`,
        () => {
          showNarrativeOverlay(
            {
              kind: 'boss_dialogue',
              speaker: boss.name,
              text: dialogue[stage],
              accentColor: boss.accentColor,
            },
            5500
          );
        }
      );
    },
    [handleAdminRunAction, showNarrativeOverlay]
  );

  const handleAdminUnlockFragment = useCallback(
    (fragmentId: string | 'all') => {
      handleAdminRunAction(
        'story',
        'unlock_fragment',
        fragmentId === 'all'
          ? `Desbloquear todos os ${MEMORY_FRAGMENTS.length} fragmentos (Sandbox)`
          : `Desbloquear fragmento ${fragmentId} (Sandbox)`,
        () => {
          updateSave((prev) => {
            const nextIds =
              fragmentId === 'all'
                ? MEMORY_FRAGMENTS.map((f) => f.id)
                : prev.narrative.collectedFragments.includes(fragmentId)
                  ? prev.narrative.collectedFragments
                  : [...prev.narrative.collectedFragments, fragmentId];
            return {
              ...prev,
              narrative: { ...prev.narrative, collectedFragments: nextIds },
            };
          }, 'none');
          audioEngine.playMemoryFragment();
        }
      );
    },
    [handleAdminRunAction, updateSave]
  );

  const handleAdminSimulateNewPlayer = useCallback(() => {
    handleAdminRunAction(
      'story',
      'simulate_new_player',
      'Simular experiência de novo jogador (Sandbox)',
      () => {
        updateSave((prev) => ({ ...prev, narrative: createDefaultNarrativeProgress() }), 'none');
        if (gameStateRef.current === 'playing') {
          phaserBridge.getController()?.setPaused(true);
          setCinematicReturnContext('resumePlay');
        } else {
          setCinematicReturnContext('archive');
        }
        setActiveCinematic('intro');
      }
    );
  }, [handleAdminRunAction, updateSave]);

  const handleAdminResetSandboxNarrative = useCallback(() => {
    handleAdminRunAction(
      'story',
      'reset_sandbox_narrative',
      'Resetar progresso narrativo no Sandbox',
      () => {
        updateSave((prev) => ({ ...prev, narrative: createDefaultNarrativeProgress() }), 'none');
      }
    );
  }, [handleAdminRunAction, updateSave]);

  const handleAdminRefreshAudit = useCallback(() => {
    const user = firebaseUserRef.current;
    if (!isAdminVerifiedRef.current || !user) return;
    void fetchAdminAuditLog(user, 80).then((res) => {
      if (res) {
        setAdminAuditEntries(res.entries);
        setAdminTaintedRunCount(res.taintedRunCount);
      }
    });
  }, []);

  const toggleAdminPanel = useCallback(() => {
    if (!isAdminVerifiedRef.current) return;
    setAdminPanelOpen((prev) => !prev);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0a0e]">
      {/* Isolated Phaser 3 WebGL + Arcade Physics Engine */}
      <PhaserCanvas onReady={() => setPhaserReady(true)} />

      {/* Title Screen */}
      {gameState === 'title' && (
        <TitleScreen
          save={save}
          profile={profile}
          authLoading={authLoading}
          onStartRun={() => startRun()}
          onOpenClassSelect={() => setActiveModal('classSelect')}
          onOpenSanctuary={() => setActiveModal('sanctuary')}
          onOpenCodex={() => setActiveModal('codex')}
          onOpenRankings={() => setActiveModal('rankings')}
          onOpenArchive={() => setActiveModal('archive')}
          onOpenProfile={() => setActiveModal('profile')}
          onOpenAuth={() => openAuthModal('login')}
          onOpenRedeemCode={() => setActiveModal('redeemCode')}
          onOpenSettings={() => setActiveModal('settings')}
          hasModalOpen={activeModal !== null || activeCinematic !== null}
          isAdminVerified={isAdminVerified}
          isAdminPanelOpen={adminPanelOpen}
          isTestSandboxActive={isSandboxSaveActive}
          onToggleAdminPanel={toggleAdminPanel}
        />
      )}

      {/* Active Gameplay HUD */}
      {(gameState === 'playing' || gameState === 'paused') && hud && (
        <GameHUD
          hud={hud}
          settings={save.settings}
          narrativeOverlay={narrativeOverlay}
          unseenInventoryCount={unseenItemIds.length}
          lootHint={activeLootHint}
          lootToasts={lootToasts}
          onDismissLootHint={dismissLootHint}
          onDismissLootToast={dismissLootToast}
          onDismissNarrativeOverlay={dismissNarrativeOverlay}
          onOpenCharacterTab={openCharacterTab}
          onToggleMute={toggleMute}
          onOpenSettings={openSettingsInGame}
          onOpenPause={openPause}
          isAdminVerified={isAdminVerified}
          isAdminPanelOpen={adminPanelOpen}
          onToggleAdminPanel={toggleAdminPanel}
        />
      )}

      {/* Narrative Ribbon preview when triggered from Title Screen via Owner Admin Story tab */}
      {gameState === 'title' && isAdminVerified && narrativeOverlay && (
        <button
          type="button"
          onClick={dismissNarrativeOverlay}
          className="fixed bottom-5 left-5 z-[65] max-w-md text-left bg-[#120d1c]/96 border border-[#c99a45]/60 px-4 py-3 shadow-2xl cursor-pointer"
        >
          <div
            className="font-display text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ color: narrativeOverlay.accentColor ?? '#f7de9c' }}
          >
            ◆ {narrativeOverlay.speaker} (Prévia Admin)
          </div>
          <p className="mt-1 text-xs text-[#f5efe2] italic leading-snug">“{narrativeOverlay.text}”</p>
        </button>
      )}

      {/* Non-blocking Atmospheric Chapter Transition Overlay */}
      {(gameState === 'playing' || isAdminVerified) && chapterTransition && !activeCinematic && (
        <ChapterTransitionOverlay
          chapterIndex={chapterTransition.chapterIndex}
          floor={chapterTransition.floor}
          isFirstDiscovery={chapterTransition.isFirstDiscovery}
          onDismiss={dismissChapterTransition}
        />
      )}

      {/* Class Selection Modal */}
      {activeModal === 'classSelect' && (
        <ClassSelectModal
          selectedClass={save.selectedClass}
          unlockedSecretClasses={save.unlockedSecretClasses}
          adminUnlockAllClasses={isAdminVerified && adminFlags.unlockAllClassesTemp}
          onSelectClass={(id) => updateSave((prev) => ({ ...prev, selectedClass: id }), 'debounced')}
          onStartWithClass={(id) => startRun(id)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Player Profile Modal */}
      {activeModal === 'profile' && (
        <ProfileModal
          save={save}
          profile={profile}
          account={accountMeta}
          onUpdateProfile={handleUpdateProfile}
          onOpenAuth={(mode) => openAuthModal(mode)}
          onSignOut={handleSignOut}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Authentication, Onboarding & Local Migration Modal */}
      {activeModal === 'auth' && (
        <AuthModal
          initialStep={authModalStep}
          firebaseUser={firebaseUser}
          localSave={guestSaveSnapshot}
          cloudSavePreview={pendingCloudSaveForMigration}
          onCompleteUsernameSetup={handleCompleteUsernameSetup}
          onConfirmLocalMigration={handleConfirmLocalMigration}
          onVerifyEmailRefresh={handleVerifyEmailRefresh}
          onSignOut={handleSignOut}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Redeem Secret Code Modal */}
      {activeModal === 'redeemCode' && (
        <RedeemCodeModal
          redeemedCodes={save.redeemedCodes}
          onRedeem={handleRedeemCode}
          onPlayClass={(classId) => startRun(classId)}
          onOpenClasses={(selectClassId) => {
            if (selectClassId) {
              updateSave((prev) => ({ ...prev, selectedClass: selectClassId }), 'debounced');
            }
            setActiveModal('classSelect');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Sanctuary (Permanent Crystal Upgrades & Ascension Rebirth) */}
      {activeModal === 'sanctuary' && (
        <SanctuaryModal
          save={save}
          onBuyUpgrade={handleBuyPermanent}
          onAscend={handleAscend}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Codex (Bestiary, Achievements, Run Records) */}
      {activeModal === 'codex' && (
        <CodexModal
          save={save}
          onClaimAchievement={handleClaimAchievement}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Arquivo da Ascensão (Lore Grimoire, Chapters, 20 Memory Fragments, Guardians, Cinematics) */}
      {activeModal === 'archive' && (
        <AscensionArchiveModal
          save={save}
          onReplayCinematic={(cid) => {
            setCinematicReturnContext('archive');
            setActiveCinematic(cid);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Hall dos Ascendentes (Global Rankings & Public Player Profiles) */}
      {activeModal === 'rankings' && (
        <HallOfAscendantsModal
          save={save}
          profile={profile}
          onOpenAuth={() => openAuthModal('login')}
          onOpenProfile={() => setActiveModal('profile')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Level-Up 3-Choice Modal */}
      {activeModal === 'levelUp' && levelUpOffer && (
        <LevelUpModal
          offer={levelUpOffer}
          luck={hud?.computedStats.luck ?? 0}
          initialPointerHeld={globalPointerDownRef.current}
          initialHeldKeys={Array.from(globalHeldKeysRef.current)}
          onCommitChoice={handleCommitUpgrade}
          onTransitionComplete={handleLevelUpTransitionComplete}
        />
      )}

      {/* Character Overlay (Inventory, Skills/Synergies, Attributes) */}
      {activeModal === 'character' && hud && (
        <CharacterOverlay
          hud={hud}
          initialTab={characterTab}
          lootFilterMode={normalizeLootFilterMode(save.settings.lootFilterMode)}
          onChangeLootFilterMode={(mode) =>
            handleUpdateSettings({ ...save.settings, lootFilterMode: mode })
          }
          unseenItemIds={unseenItemIds}
          onViewedInventory={markInventoryViewed}
          onClose={resumePlaying}
        />
      )}

      {/* Random Dungeon Event Modal */}
      {activeModal === 'event' && activeEvent && (
        <EventModal event={activeEvent} onSelectChoice={handleResolveEvent} />
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && activeModal !== 'settings' && hud && (
        <PauseModal
          floor={hud.floor}
          biomeName={hud.biomeName}
          level={hud.level}
          kills={hud.kills}
          onResume={resumePlaying}
          onRestart={() => startRun()}
          onOpenSettings={() => setActiveModal('settings')}
          onReturnTitle={returnToTitle}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'gameover' && activeModal !== 'sanctuary' && runSummary && (
        <GameOverModal
          summary={runSummary}
          bestFloor={save.bestFloor}
          onRetry={() => startRun()}
          onOpenSanctuary={() => setActiveModal('sanctuary')}
          onReturnTitle={returnToTitle}
        />
      )}

      {/* Settings Modal */}
      {activeModal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          unlockedSecretClasses={save.unlockedSecretClasses}
          isCloudAccount={Boolean(profile)}
          onUpdate={handleUpdateSettings}
          onResetSave={handleResetSave}
          onClose={() => {
            if (gameState === 'playing') {
              resumePlaying();
            } else {
              setActiveModal(null);
            }
          }}
        />
      )}

      {/* Non-intrusive Personal Record & Global Rank-Up Banner */}
      <RecordBannerToast banner={recordBanner} onDismiss={dismissRecordBanner} />

      {/* Interactive Dark-Fantasy Cinematics (Intro & Floor 100 Ascension) */}
      {activeCinematic && (
        <CinematicSequence
          cinematicId={activeCinematic}
          onComplete={handleCinematicComplete}
        />
      )}

      {/* Exclusive Owner-Only Floating Admin & Developer Tools Panel */}
      {isAdminVerified && adminPanelOpen && (
        <AdminPanel
          inRun={gameState === 'playing' || gameState === 'paused'}
          isTestModeActive={isCurrentRunTestMode || Boolean(hud?.isTestMode)}
          isSandboxSaveActive={isSandboxSaveActive}
          hud={hud}
          save={save}
          flags={adminFlags}
          overrides={adminOverrides}
          overlays={adminOverlays}
          auditEntries={adminAuditEntries}
          taintedRunCount={adminTaintedRunCount}
          onClose={() => setAdminPanelOpen(false)}
          onExitSandboxSave={exitSandboxSave}
          onUpdateFlags={handleAdminUpdateFlags}
          onUpdateOverrides={handleAdminUpdateOverrides}
          onResetOverrides={handleAdminResetOverrides}
          onUpdateOverlays={handleAdminUpdateOverlays}
          onToggleUnlockAllClasses={handleAdminToggleUnlockAllClasses}
          onChangeLootFilter={handleAdminChangeLootFilter}
          onAddSandboxCrystals={handleAdminAddSandboxCrystals}
          onPlayCinematic={handleAdminPlayCinematic}
          onTriggerChapterTransition={handleAdminTriggerChapterTransition}
          onPlayBossDialogue={handleAdminPlayBossDialogue}
          onUnlockFragment={handleAdminUnlockFragment}
          onSimulateNewPlayer={handleAdminSimulateNewPlayer}
          onResetSandboxNarrative={handleAdminResetSandboxNarrative}
          onRefreshAudit={handleAdminRefreshAudit}
          onRunAction={handleAdminRunAction}
        />
      )}
    </div>
  );
}
