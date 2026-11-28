import type { EquipmentItem, Rarity } from '../types';

export const LOOT_DISCOVERY_STORAGE_KEY = 'dungeon_ascension_loot_discovery_v1';

export const LOOT_HINT_TEXTS = {
  firstDrop: 'Inimigos podem deixar equipamentos. Passe por cima deles para coletá-los!',
  firstPickup: 'Novo equipamento adquirido! Abra o inventário para equipá-lo e aumentar seu poder.',
} as const;

export type LootHintKind = 'first_drop' | 'first_pickup';

export interface LootDiscoveryState {
  hasSeenFirstDropHint: boolean;
  hasSeenFirstPickupHint: boolean;
  hasEquippedAnyItem: boolean;
  lastDropReminderAt: number;
  lastEquipReminderAt: number;
  dropsSinceDropReminder: number;
  pickupsSinceEquipReminder: number;
}

export interface LootHintNotification {
  id: number;
  kind: LootHintKind;
  text: string;
  durationMs: number;
}

export interface LootToastNotification {
  id: number;
  item: EquipmentItem;
  durationMs: number;
}

export interface LootVisualProfile {
  auraScale: number;
  auraAlphaMin: number;
  auraAlphaMax: number;
  ringRadius: number;
  ringAlpha: number;
  pulseSpeed: number;
  hasPillarBeam: boolean;
  pillarScaleX: number;
  pillarScaleY: number;
  pillarAlpha: number;
  hasOuterRuneRing: boolean;
  ambientSparkInterval: number; // 0 = no ambient floor sparks
  burstCount: number;
  labelRange: number;
  dropSoundTier: 'none' | 'subtle' | 'epic' | 'legendary' | 'mythic';
}

export const DROP_REMINDER_COOLDOWN_MS = 95_000;
export const DROP_REMINDER_MIN_DROPS = 3;
export const EQUIP_REMINDER_COOLDOWN_MS = 120_000;
export const EQUIP_REMINDER_MIN_PICKUPS = 3;
export const MAX_VISIBLE_LOOT_TOASTS = 3;

export function createDefaultLootDiscoveryState(): LootDiscoveryState {
  return {
    hasSeenFirstDropHint: false,
    hasSeenFirstPickupHint: false,
    hasEquippedAnyItem: false,
    lastDropReminderAt: 0,
    lastEquipReminderAt: 0,
    dropsSinceDropReminder: 0,
    pickupsSinceEquipReminder: 0,
  };
}

export function loadLootDiscoveryState(): LootDiscoveryState {
  const fallback = createDefaultLootDiscoveryState();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(LOOT_DISCOVERY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LootDiscoveryState>;
    return {
      hasSeenFirstDropHint: Boolean(parsed.hasSeenFirstDropHint),
      hasSeenFirstPickupHint: Boolean(parsed.hasSeenFirstPickupHint),
      hasEquippedAnyItem: Boolean(parsed.hasEquippedAnyItem),
      lastDropReminderAt: typeof parsed.lastDropReminderAt === 'number' ? parsed.lastDropReminderAt : 0,
      lastEquipReminderAt: typeof parsed.lastEquipReminderAt === 'number' ? parsed.lastEquipReminderAt : 0,
      dropsSinceDropReminder:
        typeof parsed.dropsSinceDropReminder === 'number' ? parsed.dropsSinceDropReminder : 0,
      pickupsSinceEquipReminder:
        typeof parsed.pickupsSinceEquipReminder === 'number' ? parsed.pickupsSinceEquipReminder : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveLootDiscoveryState(state: LootDiscoveryState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LOOT_DISCOVERY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy restrictions
  }
}

export function getLootHintDurationMs(kind: LootHintKind): number {
  return kind === 'first_pickup' ? 6000 : 5500;
}

export function shouldShowRareLootToast(rarity: Rarity): boolean {
  return rarity === 'rare' || rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic';
}

export function getLootToastDurationMs(rarity: Rarity): number {
  switch (rarity) {
    case 'mythic':
      return 6200;
    case 'legendary':
      return 5400;
    case 'epic':
      return 4600;
    case 'rare':
    default:
      return 4200;
  }
}

export function evaluateGearDropHint(
  state: LootDiscoveryState,
  nowMs: number,
  source: 'enemy' | 'other'
): { nextState: LootDiscoveryState; hint: Omit<LootHintNotification, 'id'> | null } {
  if (source !== 'enemy') {
    return { nextState: state, hint: null };
  }

  // First enemy equipment drop ever: always show the discovery hint
  if (!state.hasSeenFirstDropHint) {
    return {
      nextState: {
        ...state,
        hasSeenFirstDropHint: true,
        lastDropReminderAt: nowMs,
        dropsSinceDropReminder: 0,
      },
      hint: {
        kind: 'first_drop',
        text: LOOT_HINT_TEXTS.firstDrop,
        durationMs: getLootHintDurationMs('first_drop'),
      },
    };
  }

  // Once the player has picked up or equipped any item, never repeat drop hints
  if (state.hasSeenFirstPickupHint || state.hasEquippedAnyItem) {
    return { nextState: state, hint: null };
  }

  // Occasional gentle reminder only if player still has never picked up a drop
  const dropsCount = state.dropsSinceDropReminder + 1;
  if (dropsCount >= DROP_REMINDER_MIN_DROPS && nowMs - state.lastDropReminderAt >= DROP_REMINDER_COOLDOWN_MS) {
    return {
      nextState: {
        ...state,
        lastDropReminderAt: nowMs,
        dropsSinceDropReminder: 0,
      },
      hint: {
        kind: 'first_drop',
        text: LOOT_HINT_TEXTS.firstDrop,
        durationMs: getLootHintDurationMs('first_drop'),
      },
    };
  }

  return {
    nextState: {
      ...state,
      dropsSinceDropReminder: dropsCount,
    },
    hint: null,
  };
}

export function evaluateGearPickupHint(
  state: LootDiscoveryState,
  nowMs: number,
  hasEquippedInRun: boolean
): { nextState: LootDiscoveryState; hint: Omit<LootHintNotification, 'id'> | null } {
  // First time collecting equipment: always show the inventory/equip discovery hint
  if (!state.hasSeenFirstPickupHint) {
    return {
      nextState: {
        ...state,
        hasSeenFirstDropHint: true,
        hasSeenFirstPickupHint: true,
        lastEquipReminderAt: nowMs,
        pickupsSinceEquipReminder: 0,
      },
      hint: {
        kind: 'first_pickup',
        text: LOOT_HINT_TEXTS.firstPickup,
        durationMs: getLootHintDurationMs('first_pickup'),
      },
    };
  }

  // Once the player has equipped an item (ever or in this run), stop reminders completely
  if (state.hasEquippedAnyItem || hasEquippedInRun) {
    return { nextState: state, hint: null };
  }

  // Occasional reminder if the player keeps collecting gear without equipping any
  const pickupsCount = state.pickupsSinceEquipReminder + 1;
  if (
    pickupsCount >= EQUIP_REMINDER_MIN_PICKUPS &&
    nowMs - state.lastEquipReminderAt >= EQUIP_REMINDER_COOLDOWN_MS
  ) {
    return {
      nextState: {
        ...state,
        lastEquipReminderAt: nowMs,
        pickupsSinceEquipReminder: 0,
      },
      hint: {
        kind: 'first_pickup',
        text: LOOT_HINT_TEXTS.firstPickup,
        durationMs: getLootHintDurationMs('first_pickup'),
      },
    };
  }

  return {
    nextState: {
      ...state,
      pickupsSinceEquipReminder: pickupsCount,
    },
    hint: null,
  };
}

export function markEquipmentEquipped(state: LootDiscoveryState): LootDiscoveryState {
  if (state.hasEquippedAnyItem && state.hasSeenFirstDropHint && state.hasSeenFirstPickupHint) {
    return state;
  }
  return {
    ...state,
    hasSeenFirstDropHint: true,
    hasSeenFirstPickupHint: true,
    hasEquippedAnyItem: true,
    dropsSinceDropReminder: 0,
    pickupsSinceEquipReminder: 0,
  };
}

export function getLootVisualProfile(rarity: Rarity): LootVisualProfile {
  switch (rarity) {
    case 'common':
      return {
        auraScale: 0.62,
        auraAlphaMin: 0.22,
        auraAlphaMax: 0.36,
        ringRadius: 15,
        ringAlpha: 0.34,
        pulseSpeed: 2.2,
        hasPillarBeam: false,
        pillarScaleX: 0,
        pillarScaleY: 0,
        pillarAlpha: 0,
        hasOuterRuneRing: false,
        ambientSparkInterval: 0,
        burstCount: 9,
        labelRange: 195,
        dropSoundTier: 'none',
      };
    case 'uncommon':
      return {
        auraScale: 0.72,
        auraAlphaMin: 0.28,
        auraAlphaMax: 0.44,
        ringRadius: 16,
        ringAlpha: 0.44,
        pulseSpeed: 2.6,
        hasPillarBeam: false,
        pillarScaleX: 0,
        pillarScaleY: 0,
        pillarAlpha: 0,
        hasOuterRuneRing: false,
        ambientSparkInterval: 0,
        burstCount: 11,
        labelRange: 205,
        dropSoundTier: 'none',
      };
    case 'rare':
      return {
        auraScale: 0.84,
        auraAlphaMin: 0.34,
        auraAlphaMax: 0.56,
        ringRadius: 18,
        ringAlpha: 0.56,
        pulseSpeed: 3.1,
        hasPillarBeam: false,
        pillarScaleX: 0,
        pillarScaleY: 0,
        pillarAlpha: 0,
        hasOuterRuneRing: false,
        ambientSparkInterval: 0.9,
        burstCount: 14,
        labelRange: 225,
        dropSoundTier: 'subtle',
      };
    case 'epic':
      return {
        auraScale: 0.96,
        auraAlphaMin: 0.4,
        auraAlphaMax: 0.66,
        ringRadius: 20,
        ringAlpha: 0.66,
        pulseSpeed: 3.6,
        hasPillarBeam: false,
        pillarScaleX: 0,
        pillarScaleY: 0,
        pillarAlpha: 0,
        hasOuterRuneRing: false,
        ambientSparkInterval: 0.58,
        burstCount: 17,
        labelRange: 245,
        dropSoundTier: 'epic',
      };
    case 'legendary':
      return {
        auraScale: 1.18,
        auraAlphaMin: 0.52,
        auraAlphaMax: 0.82,
        ringRadius: 23,
        ringAlpha: 0.82,
        pulseSpeed: 4.2,
        hasPillarBeam: true,
        pillarScaleX: 0.92,
        pillarScaleY: 0.88,
        pillarAlpha: 0.62,
        hasOuterRuneRing: true,
        ambientSparkInterval: 0.32,
        burstCount: 22,
        labelRange: 295,
        dropSoundTier: 'legendary',
      };
    case 'mythic':
      return {
        auraScale: 1.34,
        auraAlphaMin: 0.62,
        auraAlphaMax: 0.94,
        ringRadius: 26,
        ringAlpha: 0.92,
        pulseSpeed: 5.0,
        hasPillarBeam: true,
        pillarScaleX: 1.15,
        pillarScaleY: 1.08,
        pillarAlpha: 0.78,
        hasOuterRuneRing: true,
        ambientSparkInterval: 0.2,
        burstCount: 28,
        labelRange: 330,
        dropSoundTier: 'mythic',
      };
  }
}

export function addUnseenItemId(unseenIds: string[], itemId: string): string[] {
  if (!itemId || unseenIds.includes(itemId)) return unseenIds;
  return [...unseenIds, itemId];
}

export function pruneUnseenItemIds(unseenIds: string[], currentInventoryIds: string[]): string[] {
  if (unseenIds.length === 0) return unseenIds;
  const present = new Set(currentInventoryIds);
  const next = unseenIds.filter((id) => present.has(id));
  return next.length === unseenIds.length ? unseenIds : next;
}

export function pushLootToast(
  current: LootToastNotification[],
  toast: LootToastNotification,
  maxVisible = MAX_VISIBLE_LOOT_TOASTS
): LootToastNotification[] {
  const withoutDup = current.filter((t) => t.item.id !== toast.item.id);
  const next = [...withoutDup, toast];
  if (next.length <= maxVisible) return next;
  return next.slice(next.length - maxVisible);
}
