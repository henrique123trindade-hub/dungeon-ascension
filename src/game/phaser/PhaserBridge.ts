import type {
  ActiveEventPayload,
  ClassId,
  EliteModifierId,
  EnemyArchetypeId,
  EquipmentItem,
  EquipmentSlot,
  Rarity,
  RecordBannerPayload,
  RunHUDSnapshot,
  RunSummarySnapshot,
  SaveData,
  SettingsData,
  SkillId,
  SynergyId,
  UpgradeOption,
} from '../types';
import type {
  AdminCustomEquipmentSpec,
  AdminDebugOverlays,
  AdminDiagnosticsSnapshot,
  AdminGameplayFlags,
  AdminStatOverrides,
} from '../systems/adminConfig';

export interface LevelUpOfferPayload {
  offerId: number;
  level: number;
  pendingCount: number;
  options: UpgradeOption[];
  pointerWasDown: boolean;
}

export interface BossDialogueEventPayload {
  bossId: string;
  bossName: string;
  stage: 'intro' | 'midPhase' | 'defeat';
  text: string;
  accentColor: string;
}

export interface BridgeCallbacks {
  onHudUpdate: (hud: RunHUDSnapshot) => void;
  onLevelUpOffer: (payload: LevelUpOfferPayload) => void;
  onEventTrigger: (payload: ActiveEventPayload) => void;
  onSynergyUnlocked: (synergyId: SynergyId) => void;
  onEnemyKilled: (archetypeOrBossId: string, isBoss: boolean) => void;
  onRunEnded: (summary: RunSummarySnapshot) => void;
  onQuickSaveProgress: (delta: {
    floor: number;
    level: number;
    crystalsDelta: number;
  }) => void;
  onFloorEntered?: (floor: number, previousFloor: number) => void;
  onBossDialogue?: (payload: BossDialogueEventPayload) => void;
  onBossDefeatedNarrative?: (bossId: string, floor: number) => void;
  onMemoryFragmentSource?: (
    source: 'boss' | 'chest' | 'altar' | 'event' | 'secret_room' | 'exploration',
    floor: number,
    bossId?: string
  ) => void;
  onMythicPicked?: () => void;
  onGearDropped?: (item: EquipmentItem, source: 'enemy' | 'other') => void;
  onGearCollected?: (item: EquipmentItem, inventoryFullSold: boolean, hasEquippedAny: boolean) => void;
  onGearEquipped?: (item: EquipmentItem) => void;
  onRecordMilestone?: (payload: Omit<RecordBannerPayload, 'id'>) => void;
}

export interface DungeonController {
  startNewRun: (
    classId: ClassId,
    save: SaveData,
    options?: { isTestMode?: boolean; runId?: string }
  ) => void;
  setPaused: (paused: boolean) => void;
  selectUpgrade: (option: UpgradeOption) => { hasMorePending: boolean };
  openNextPendingLevelUp: () => void;
  resumeAfterLevelUp: () => void;
  resolveEventChoice: (choiceId: string) => void;
  equipItem: (itemId: string) => void;
  equipBestItems: () => number;
  unequipSlot: (slot: EquipmentSlot) => void;
  upgradeItem: (itemId: string) => boolean;
  sellItem: (itemId: string) => void;
  sellInferiorItems: () => { count: number; gold: number };
  toggleItemFavorite: (itemId: string) => void;
  toggleItemProtected: (itemId: string) => void;
  discardItem: (itemId: string) => void;
  assignSkillToSlot: (skillId: SkillId, slotIndex: number) => void;
  castSkillSlot: (slotIndex: number) => void;
  triggerDash: () => void;
  triggerInteract: () => void;
  setMobileInput: (moveX: number, moveY: number, aimX: number, aimY: number, firing: boolean) => void;
  applySettings: (settings: SettingsData) => void;
  clearHeldInputs: () => void;
  hasPendingCast: () => boolean;
  cancelPendingCast: () => void;
  stopRun: () => void;
  getCurrentHud: () => RunHUDSnapshot | null;
  debugGrantXp?: (amount: number) => void;
  debugJumpToFloor?: (floor: number) => void;
  debugSpawnLoot?: (rarity: Rarity, offsetX?: number, offsetY?: number, slot?: EquipmentSlot) => void;
  debugGetGroundGearCount?: () => number;
  getLootGlowStats?: () => {
    activeEmitters: number;
    activeParticles: number;
    poolCapacity: number;
    maxAllowedParticles: number;
    quality: SettingsData['graphicsQuality'];
  } | null;

  // Owner-only Admin & Developer Tools API (always irreversibly flags the run as isTestMode = true)
  adminMarkTestMode?: () => void;
  adminSetLevel?: (targetLevel: number) => void;
  adminAdjustLevel?: (delta: number) => void;
  adminGrantXp?: (amount: number) => void;
  adminHealFull?: () => void;
  adminSetFlags?: (partial: Partial<AdminGameplayFlags>) => void;
  adminGetFlags?: () => AdminGameplayFlags;
  adminSetStatOverrides?: (partial: Partial<AdminStatOverrides>) => void;
  adminResetStatOverrides?: () => void;
  adminSetSkillLevel?: (skillId: SkillId, level: number) => void;
  adminRemoveSkill?: (skillId: SkillId) => void;
  adminEvolveSkill?: (skillId: SkillId, targetTierLevel: 4 | 7 | 10) => void;
  adminUnlockSynergy?: (synergyId: SynergyId) => void;
  adminOpenForcedLevelUp?: (forcedRarity?: Rarity) => void;
  adminApplyUpgradeOption?: (option: UpgradeOption) => void;
  adminGrantMultipleUpgrades?: (count: number, forcedRarity?: Rarity) => void;
  adminClearSkillsAndUpgrades?: () => void;
  adminTeleportFloor?: (floor: number) => void;
  adminSelectBiome?: (biomeIndex: number | null) => void;
  adminResetFloor?: () => void;
  adminOpenPortal?: () => void;
  adminKillAllEnemies?: () => number;
  adminSpawnEnemies?: (
    archetypeId: EnemyArchetypeId,
    count: number,
    eliteMod: EliteModifierId | null
  ) => void;
  adminSpawnBoss?: (bossId: string, asMiniBoss?: boolean) => void;
  adminAddGold?: (delta: number) => void;
  adminSpawnCustomEquipment?: (
    spec: AdminCustomEquipmentSpec,
    destination: 'inventory' | 'ground' | 'equip'
  ) => EquipmentItem | null;
  adminFillTestInventory?: (rarity?: Rarity) => number;
  adminClearInventory?: () => void;
  adminUpgradeEquipment?: (itemId: string, targetUpgradeLevel?: number) => boolean;
  adminUpgradeAllEquipped?: (targetUpgradeLevel?: number) => number;
  adminSetDebugOverlays?: (partial: Partial<AdminDebugOverlays>) => void;
  adminGetDiagnostics?: () => AdminDiagnosticsSnapshot | null;
}

class PhaserBridge {
  private controller: DungeonController | null = null;
  private callbacks: BridgeCallbacks | null = null;

  public registerController(ctrl: DungeonController) {
    this.controller = ctrl;
  }

  public unregisterController() {
    this.controller = null;
  }

  public setCallbacks(cb: BridgeCallbacks | null) {
    this.callbacks = cb;
  }

  public getController(): DungeonController | null {
    return this.controller;
  }

  public emitHud(hud: RunHUDSnapshot) {
    this.callbacks?.onHudUpdate(hud);
  }

  public emitLevelUp(payload: LevelUpOfferPayload) {
    this.callbacks?.onLevelUpOffer(payload);
  }

  public emitEvent(payload: ActiveEventPayload) {
    this.callbacks?.onEventTrigger(payload);
  }

  public emitSynergy(id: SynergyId) {
    this.callbacks?.onSynergyUnlocked(id);
  }

  public emitKill(id: string, isBoss: boolean) {
    this.callbacks?.onEnemyKilled(id, isBoss);
  }

  public emitRunEnded(summary: RunSummarySnapshot) {
    this.callbacks?.onRunEnded(summary);
  }

  public emitQuickSave(delta: { floor: number; level: number; crystalsDelta: number }) {
    this.callbacks?.onQuickSaveProgress(delta);
  }

  public emitFloorEntered(floor: number, previousFloor: number) {
    this.callbacks?.onFloorEntered?.(floor, previousFloor);
  }

  public emitBossDialogue(payload: BossDialogueEventPayload) {
    this.callbacks?.onBossDialogue?.(payload);
  }

  public emitBossDefeatedNarrative(bossId: string, floor: number) {
    this.callbacks?.onBossDefeatedNarrative?.(bossId, floor);
  }

  public emitMemoryFragmentSource(
    source: 'boss' | 'chest' | 'altar' | 'event' | 'secret_room' | 'exploration',
    floor: number,
    bossId?: string
  ) {
    this.callbacks?.onMemoryFragmentSource?.(source, floor, bossId);
  }

  public emitMythicPicked() {
    this.callbacks?.onMythicPicked?.();
  }

  public emitGearDropped(item: EquipmentItem, source: 'enemy' | 'other') {
    this.callbacks?.onGearDropped?.(item, source);
  }

  public emitGearCollected(item: EquipmentItem, inventoryFullSold: boolean, hasEquippedAny: boolean) {
    this.callbacks?.onGearCollected?.(item, inventoryFullSold, hasEquippedAny);
  }

  public emitGearEquipped(item: EquipmentItem) {
    this.callbacks?.onGearEquipped?.(item);
  }

  public emitRecordMilestone(payload: Omit<RecordBannerPayload, 'id'>) {
    this.callbacks?.onRecordMilestone?.(payload);
  }
}

export const phaserBridge = new PhaserBridge();
