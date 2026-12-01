import type {
  ComputedPlayerStats,
  EquipmentItem,
  EquipmentSlot,
  EquipmentStats,
  Rarity,
} from '../types';
import {
  generateEquipmentItem,
  getEnemyScaling,
  getRarityWeights,
} from './balance';

export type AdminGameSpeed = 0.5 | 1 | 2 | 5;

export interface AdminGameplayFlags {
  godMode: boolean;
  noCooldowns: boolean;
  oneShotKill: boolean;
  freezeEnemies: boolean;
  gameSpeed: AdminGameSpeed;
  difficultyMult: number; // 0.25 .. 10
  biomeOverride: number | null; // 0..9 or null (auto)
  unlockAllClassesTemp: boolean;
}

export interface AdminStatOverrides {
  damageBonus: number; // flat damage delta
  armorBonus: number; // flat armor delta
  resistancePct: number; // additive damage reduction 0..0.95 (or negative)
  moveSpeedPct: number; // additive move speed % (-0.5..3.0)
  attackSpeedPct: number; // additive attack speed % (-0.5..5.0)
  critChancePct: number; // additive crit chance % (-0.5..1.0)
  critDamagePct: number; // additive crit damage % (-0.5..8.0)
  xpMult: number; // multiplicative XP multiplier (0.25..50)
  damageMult: number; // multiplicative damage multiplier (0.25..50)
  goldMult: number; // multiplicative gold multiplier (0.25..50)
}

export interface AdminDebugOverlays {
  hitboxes: boolean;
  collisions: boolean;
  ranges: boolean;
  aoe: boolean;
  spawns: boolean;
}

export interface AdminCustomEquipmentSpec {
  slot: EquipmentSlot;
  rarity: Rarity;
  floorLevel: number;
  upgradeLevel?: number;
  customName?: string;
  customStats?: Partial<EquipmentStats>;
  exclusive?: boolean;
}

export interface AdminRuntimeErrorEntry {
  id: number;
  timestampIso: string;
  source: string;
  message: string;
}

export interface AdminAuditClientEntry {
  id: string;
  timestampIso: string;
  uid: string;
  category: string;
  action: string;
  runId: string | null;
  summary: string;
}

export interface AdminDiagnosticsSnapshot {
  runId: string;
  isTestMode: boolean;
  fps: number;
  frameDeltaMs: number;
  floor: number;
  biomeIndex: number;
  biomeName: string;
  floorLoadMs: number;
  entities: {
    enemies: number;
    elites: number;
    bosses: number;
    minions: number;
    pickups: number;
    interactables: number;
    hazards: number;
    total: number;
  };
  projectiles: number;
  particles: number;
  dpsCurrent: number;
  dpsPeak: number;
  xpPerMin: number;
  levelsPerMin: number;
  totalXpMultiplier: number;
  totalDamageMultiplier: number;
  totalGoldMultiplier: number;
  enemyScaling: {
    hpMult: number;
    damageMult: number;
    speedMult: number;
    difficultyMult: number;
  };
  rarityProbabilities: Record<Rarity, number>;
  dropChances: {
    normalEnemyGearPct: number;
    eliteGearPct: number;
    bossGearPct: number;
  };
  flags: AdminGameplayFlags;
  statOverrides: AdminStatOverrides;
  overlays: AdminDebugOverlays;
  runtimeErrors: AdminRuntimeErrorEntry[];
}

export function createDefaultAdminFlags(): AdminGameplayFlags {
  return {
    godMode: false,
    noCooldowns: false,
    oneShotKill: false,
    freezeEnemies: false,
    gameSpeed: 1,
    difficultyMult: 1,
    biomeOverride: null,
    unlockAllClassesTemp: false,
  };
}

export function createDefaultAdminStatOverrides(): AdminStatOverrides {
  return {
    damageBonus: 0,
    armorBonus: 0,
    resistancePct: 0,
    moveSpeedPct: 0,
    attackSpeedPct: 0,
    critChancePct: 0,
    critDamagePct: 0,
    xpMult: 1,
    damageMult: 1,
    goldMult: 1,
  };
}

export function createDefaultAdminDebugOverlays(): AdminDebugOverlays {
  return {
    hitboxes: false,
    collisions: false,
    ranges: false,
    aoe: false,
    spawns: false,
  };
}

export function hasActiveStatOverrides(ov: AdminStatOverrides): boolean {
  return (
    ov.damageBonus !== 0 ||
    ov.armorBonus !== 0 ||
    ov.resistancePct !== 0 ||
    ov.moveSpeedPct !== 0 ||
    ov.attackSpeedPct !== 0 ||
    ov.critChancePct !== 0 ||
    ov.critDamagePct !== 0 ||
    ov.xpMult !== 1 ||
    ov.damageMult !== 1 ||
    ov.goldMult !== 1
  );
}

/**
 * Applies owner admin stat overrides on top of normal ComputedPlayerStats.
 * When overrides are neutral, returns the original stats completely unchanged.
 */
export function applyAdminStatOverrides(
  base: ComputedPlayerStats,
  ov: AdminStatOverrides
): ComputedPlayerStats {
  if (!hasActiveStatOverrides(ov)) return base;

  const damageMult = Math.max(0.1, Math.min(100, ov.damageMult));
  const xpMult = Math.max(0.1, Math.min(100, ov.xpMult));
  const goldMult = Math.max(0.1, Math.min(100, ov.goldMult));

  const nextArmor = Math.max(0, Math.round(base.armor + ov.armorBonus));
  const armorReduction = nextArmor / (nextArmor + 95);
  const baseNonArmorReduction = Math.max(
    0,
    base.damageReduction - base.armor / (base.armor + 95)
  );
  const nextReduction = Math.max(
    0,
    Math.min(0.95, armorReduction + baseNonArmorReduction + ov.resistancePct)
  );

  return {
    ...base,
    damage: Math.max(1, Math.round((base.damage + ov.damageBonus) * damageMult)),
    armor: nextArmor,
    damageReduction: nextReduction,
    moveSpeed: Math.max(70, Math.min(900, Math.round(base.moveSpeed * (1 + ov.moveSpeedPct)))),
    attackSpeed: Math.max(0.25, Math.min(18, Number((base.attackSpeed * (1 + ov.attackSpeedPct)).toFixed(2)))),
    critChance: Math.max(0, Math.min(1, base.critChance + ov.critChancePct)),
    critDamage: Math.max(1.1, Math.min(20, base.critDamage + ov.critDamagePct)),
    xpMultiplier: Number((base.xpMultiplier * xpMult).toFixed(2)),
    goldMultiplier: Number((base.goldMultiplier * goldMult).toFixed(2)),
    damageMult: Number((base.damageMult * damageMult).toFixed(2)),
  };
}

const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

const RARITY_SELL_BASE: Record<Rarity, number> = {
  common: 24,
  uncommon: 48,
  rare: 92,
  epic: 185,
  legendary: 360,
  mythic: 680,
};

/**
 * Generates an equipment item matching exact admin specifications (slot, rarity, level,
 * upgrade level, and optional custom attribute overrides).
 */
export function createAdminCustomEquipment(spec: AdminCustomEquipmentSpec): EquipmentItem {
  const safeFloor = Math.max(1, Math.min(250, Math.floor(spec.floorLevel || 1)));
  const generated = generateEquipmentItem({
    floor: safeFloor,
    luck: 0,
    minRarity: spec.rarity,
    slot: spec.slot,
  });

  const mergedStats: EquipmentStats = { ...generated.stats };
  if (spec.customStats) {
    for (const [key, value] of Object.entries(spec.customStats) as Array<[keyof EquipmentStats, number | undefined]>) {
      if (typeof value === 'number' && Number.isFinite(value) && value !== 0) {
        mergedStats[key] = value;
      }
    }
  }

  const upgradeLevel = Math.max(0, Math.min(10, Math.floor(spec.upgradeLevel ?? 0)));
  const upgradeScale = 1 + upgradeLevel * 0.12;
  if (upgradeLevel > 0) {
    for (const key of Object.keys(mergedStats) as Array<keyof EquipmentStats>) {
      const val = mergedStats[key];
      if (typeof val === 'number') {
        mergedStats[key] =
          key === 'damage' || key === 'maxHp' || key === 'armor' || key === 'luck'
            ? Math.round(val * upgradeScale)
            : Number((val * upgradeScale).toFixed(4));
      }
    }
  }

  const cleanName = spec.customName?.trim();
  const sellValue = Math.round(RARITY_SELL_BASE[spec.rarity] * (1 + safeFloor * 0.08) * (1 + upgradeLevel * 0.15));

  return {
    ...generated,
    name: cleanName ? cleanName.slice(0, 48) : generated.name,
    slot: spec.slot,
    rarity: spec.rarity,
    requiredLevel: safeFloor,
    upgradeLevel,
    stats: mergedStats,
    sellValue,
    exclusive: Boolean(spec.exclusive),
  };
}

export interface DropSimulationResult {
  floor: number;
  luck: number;
  rareLootLevel: number;
  rolls: number;
  theoreticalPct: Record<Rarity, number>;
  simulatedCounts: Record<Rarity, number>;
  simulatedPct: Record<Rarity, number>;
  gearDropRates: {
    normalEnemyPct: number;
    elitePct: number;
    bossPct: number;
  };
  enemyScaling: {
    hpMult: number;
    damageMult: number;
    speedMult: number;
  };
}

/**
 * Pure drop-rate calculator and Monte Carlo simulator matching balance.ts weights.
 */
export function simulateDropProbabilities(
  floor: number,
  luck: number,
  rareLootLevel: number,
  rolls = 1000,
  rng: () => number = Math.random
): DropSimulationResult {
  const safeFloor = Math.max(1, Math.min(500, Math.floor(floor)));
  const safeLuck = Math.max(0, luck);
  const safeRolls = Math.max(10, Math.min(20_000, Math.floor(rolls)));
  const effectiveLuck = safeLuck + Math.max(0, rareLootLevel) * 8 + Math.min(80, safeFloor * 0.45);
  const weights = getRarityWeights(effectiveLuck);

  const totalWeight = RARITY_ORDER.reduce((sum, r) => sum + (weights[r] ?? 0), 0) || 1;
  const theoreticalPct = {} as Record<Rarity, number>;
  const simulatedCounts = {} as Record<Rarity, number>;
  const simulatedPct = {} as Record<Rarity, number>;

  for (const r of RARITY_ORDER) {
    theoreticalPct[r] = Number((((weights[r] ?? 0) / totalWeight) * 100).toFixed(2));
    simulatedCounts[r] = 0;
  }

  for (let i = 0; i < safeRolls; i++) {
    let roll = rng() * totalWeight;
    let picked: Rarity = 'common';
    for (const r of RARITY_ORDER) {
      roll -= weights[r] ?? 0;
      if (roll <= 0) {
        picked = r;
        break;
      }
    }
    simulatedCounts[picked]++;
  }

  for (const r of RARITY_ORDER) {
    simulatedPct[r] = Number(((simulatedCounts[r] / safeRolls) * 100).toFixed(2));
  }

  const lootMult = 1 + Math.max(0, rareLootLevel) * 0.07;
  const scaling = getEnemyScaling(safeFloor, 0);

  return {
    floor: safeFloor,
    luck: safeLuck,
    rareLootLevel,
    rolls: safeRolls,
    theoreticalPct,
    simulatedCounts,
    simulatedPct,
    gearDropRates: {
      normalEnemyPct: Number(Math.min(100, 8 * lootMult).toFixed(1)),
      elitePct: Number(Math.min(100, 45 * lootMult).toFixed(1)),
      bossPct: 100,
    },
    enemyScaling: {
      hpMult: Number(scaling.hpScale.toFixed(2)),
      damageMult: Number(scaling.damageScale.toFixed(2)),
      speedMult: Number(scaling.speedScale.toFixed(2)),
    },
  };
}

/**
 * Pure rolling-window telemetry tracker for live DPS, XP/min, Levels/min,
 * and runtime gameplay errors.
 */
export class DiagnosticsMetricsTracker {
  private readonly damageEvents: Array<{ tMs: number; amount: number }> = [];
  private readonly xpEvents: Array<{ tMs: number; amount: number }> = [];
  private readonly levelEvents: Array<{ tMs: number }> = [];
  private readonly errors: AdminRuntimeErrorEntry[] = [];
  private peakDps = 0;
  private errorCounter = 1;
  private readonly dpsWindowMs: number;
  private readonly rateWindowMs: number;

  constructor(dpsWindowMs = 5000, rateWindowMs = 60_000) {
    this.dpsWindowMs = dpsWindowMs;
    this.rateWindowMs = rateWindowMs;
  }

  public reset() {
    this.damageEvents.length = 0;
    this.xpEvents.length = 0;
    this.levelEvents.length = 0;
    this.peakDps = 0;
  }

  public recordDamage(amount: number, nowMs = Date.now()) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.damageEvents.push({ tMs: nowMs, amount });
    this.prune(nowMs);
    const curDps = this.getCurrentDps(nowMs);
    if (curDps > this.peakDps) this.peakDps = curDps;
  }

  public recordXp(amount: number, nowMs = Date.now()) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.xpEvents.push({ tMs: nowMs, amount });
    this.prune(nowMs);
  }

  public recordLevelUp(nowMs = Date.now()) {
    this.levelEvents.push({ tMs: nowMs });
    this.prune(nowMs);
  }

  public recordError(source: string, message: string) {
    this.errors.unshift({
      id: this.errorCounter++,
      timestampIso: new Date().toISOString(),
      source: source.slice(0, 48),
      message: message.slice(0, 220),
    });
    if (this.errors.length > 40) {
      this.errors.length = 40;
    }
  }

  private prune(nowMs: number) {
    const dmgCutoff = nowMs - this.dpsWindowMs;
    while (this.damageEvents.length > 0 && this.damageEvents[0].tMs < dmgCutoff) {
      this.damageEvents.shift();
    }
    const rateCutoff = nowMs - this.rateWindowMs;
    while (this.xpEvents.length > 0 && this.xpEvents[0].tMs < rateCutoff) {
      this.xpEvents.shift();
    }
    while (this.levelEvents.length > 0 && this.levelEvents[0].tMs < rateCutoff) {
      this.levelEvents.shift();
    }
  }

  public getCurrentDps(nowMs = Date.now()): number {
    this.prune(nowMs);
    if (this.damageEvents.length === 0) return 0;
    const total = this.damageEvents.reduce((s, e) => s + e.amount, 0);
    const spanSec = Math.max(1, Math.min(this.dpsWindowMs / 1000, (nowMs - this.damageEvents[0].tMs) / 1000 || 1));
    return Math.round(total / spanSec);
  }

  public getPeakDps(): number {
    return Math.round(this.peakDps);
  }

  public getXpPerMin(nowMs = Date.now()): number {
    this.prune(nowMs);
    if (this.xpEvents.length === 0) return 0;
    const total = this.xpEvents.reduce((s, e) => s + e.amount, 0);
    const elapsedMin = Math.max(1 / 12, Math.min(1, (nowMs - this.xpEvents[0].tMs) / 60_000 || 1 / 12));
    return Math.round(total / elapsedMin);
  }

  public getLevelsPerMin(nowMs = Date.now()): number {
    this.prune(nowMs);
    if (this.levelEvents.length === 0) return 0;
    const elapsedMin = Math.max(1 / 6, Math.min(1, (nowMs - this.levelEvents[0].tMs) / 60_000 || 1 / 6));
    return Number((this.levelEvents.length / elapsedMin).toFixed(1));
  }

  public getErrors(): AdminRuntimeErrorEntry[] {
    return [...this.errors];
  }
}

export function generateRunId(): string {
  return `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
