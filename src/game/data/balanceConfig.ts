import type { Rarity } from '../types';

/**
 * Centralized gameplay & difficulty balance configuration for Dungeon Ascension.
 * Adjust these values to fine-tune early pressure, mid-game pacing, boss spikes,
 * healing sustain, and rarity scaling without hunting through scene logic.
 */
export const BALANCE_CONFIG = {
  player: {
    /** Base dash cooldown in seconds (before CDR) */
    dashCooldownSec: 1.65,
    /** Dash invulnerability window in seconds */
    dashInvulnSec: 0.2,
    /** Post-hit invulnerability window in seconds */
    hitInvulnSec: 0.34,
    /** Fraction of max HP restored when leveling up */
    levelUpHealPct: 0.14,
    /** Hard cap for life steal (prevents immortal face-tanking early/mid) */
    maxLifeSteal: 0.22,
    /** Hard cap for dodge chance */
    maxDodge: 0.52,
    /** Hard cap for armor damage reduction */
    maxDamageReduction: 0.68,
    /** Hard caps for offensive scaling so builds stay thrilling without breaking combat */
    maxAttackSpeed: 5.2,
    maxProjectiles: 7,
    maxPiercing: 6,
    critDamageSoftStart: 2.45,
    critDamageDecay: 0.6,
    maxCritDamage: 3.45,
    /** Soft diminishing returns on stacked additive % modifiers (100% linear below threshold) */
    damagePctLinearThreshold: 0.8,
    damagePctDecay: 0.5,
    attackSpeedPctLinearThreshold: 0.7,
    attackSpeedPctDecay: 0.55,
    maxHpPctLinearThreshold: 0.8,
    maxHpPctDecay: 0.5,
    /** Armor formula denominator: reduction = armor / (armor + armorSoftCap) */
    armorSoftCap: 130,
    /** Natural per-level damage scaling */
    levelDamageLinear: 0.055,
    levelDamageCurveExp: 1.2,
    levelDamageCurveCoef: 0.008,
    /** Portion of levelDamageScale applied to flat weapon damage (prevents quadratic floor*level explosion) */
    eqFlatLevelShare: 0.25,
    /** Natural flat HP gained per level */
    levelHpPerLevel: 9,
    /** Equipment upgrade bonus per +1 forge level */
    equipUpgradeStep: 0.11,
    /** Healing potion drop chance & heal amount */
    potionDropChance: 0.055,
    potionHealPct: 0.2,
    /** Permanent sanctuary upgrade scaling */
    permDamagePerRank: 0.06,
    permHpPerRank: 0.075,
    permArmorPerRank: 4,
    permLuckPerRank: 6,
    permXpPerRank: 0.06,
    permGoldPerRank: 0.1,
    /** Dark Altar pact modifiers (high-risk, balanced reward) */
    altarPowerDamagePct: 0.55,
    altarPowerHpPenaltyPct: 0.25,
    altarCritChance: 0.18,
    altarCritAspdPct: 0.22,
  },

  xp: {
    /** Level XP curve: preserves Lv 1-5 early feel, steepens smoothly for mid/late levels */
    baseXp: 68,
    linearPerLevel: 36,
    curveCoef: 10.2,
    curveExp: 1.66,
    midTierStartLevel: 12,
    midTierCoef: 12.5,
    midTierExp: 1.78,

    /** Floor clear XP reward */
    floorClearBase: 26,
    floorClearPerFloor: 10,
    floorClearCurveCoef: 0.75,
    floorClearCurveExp: 1.38,

    /** Per-enemy XP scaling decoupled from gold rewardScale + attenuated by room crowd density */
    enemyXpLinear: 0.095,
    enemyXpCurveCoef: 0.018,
    enemyXpCurveExp: 1.32,
    enemyXpBiomeStep: 0.05,
    enemyXpAscensionPerRank: 0.22,
    /** Reference enemy count on Floor 1 where crowd attenuation = 1.0 (0% reduction) */
    crowdRefEnemies: 9,
    /** Exponent for crowd attenuation: (crowdRef / floorEnemyCount)^exp */
    crowdXpExponent: 0.52,
    /** Elite XP bonus multiplier (down from 2.4 to prevent mid/late elite density XP spikes) */
    eliteXpMult: 1.85,
    /** Boss XP progression */
    bossBaseXp: 290,
    bossXpLinear: 0.14,
    bossXpCurveCoef: 0.04,
    bossXpCurveExp: 1.36,
    bossXpBiomeStep: 0.12,
    bossXpAscensionPerRank: 0.25,
    megaBossXpMult: 2.0,
    /** Cursed floor XP bonus (gold/loot stays 2x) */
    cursedFloorXpMult: 1.5,
    cursedFloorGoldMult: 2.0,

    /** Base value (%) for the "Mente Iluminada" XP stat card */
    xpCardBaseValuePct: 13,
    /** Hyperbolic diminishing returns on additive XP% bonuses (cards + gear + sanctuary) */
    additiveSoftCap: 1.05,
    additiveMaxBonus: 1.1,
    /** Ascension XP scaling */
    ascensionXpPerRank: 0.2,
    ascensionXpMaxBonus: 1.0,
    /** Smooth soft ceiling on final combined XP multiplier */
    maxTotalXpMultBase: 2.75,
    maxTotalXpMultPerAsc: 0.25,
    totalXpSoftnessRatio: 0.72,
  },

  /**
   * Canonical probabilities remain 50 / 25 / 15 / 7 / 2.5 / 0.5 at 0 Luck.
   * statMult separates common upgrades (modest) from high rarities (build-defining).
   */
  rarityStatMult: {
    common: 0.8,
    uncommon: 1.12,
    rare: 1.52,
    epic: 2.05,
    legendary: 2.85,
    mythic: 3.9,
  } as Record<Rarity, number>,

  /**
   * Minimum player level gates for special multiplicative cards so builds
   * don't snowball out of control on Floors 1–3.
   */
  multiplierGates: {
    utilityMinLevel: 4, // EXP, Gold
    combatMinorMinLevel: 7, // Damage (minor), Attack Speed, Boss
    combatMajorMinLevel: 14, // Damage (Legendary)
  },

  /**
   * Centralized diminishing-returns rules for stackable special multiplier cards.
   * The first card grants 100% of its bonus; repeated picks decay smoothly toward cap.
   */
  multiplierStacking: {
    mythicFactorBoost: 1.12,
    damageMult: { minorFactor: 1.22, majorFactor: 1.38, decay: 1.6, cap: 1.95 },
    attackSpeedMult: { factor: 1.2, decay: 1.8, cap: 1.65 },
    xpMult: { factor: 1.45, decay: 1.6, cap: 2.2 },
    goldMult: { factor: 1.65, decay: 1.2, cap: 3.0 },
    bossDamageMult: { factor: 1.35, decay: 1.6, cap: 1.9 },
  },

  equipment: {
    /** Floor scaling for dropped equipment base stats (1.0 on Floor 1) */
    floorScaleLinear: 0.1,
    floorScaleCurveCoef: 0.04,
    floorScaleCurveExp: 0.85,
  },

  enemies: {
    /** Concurrent windup attack tokens (scales up with floor depth) */
    baseAttackTokens: 6,
    midFloorAttackTokens: 8,
    midFloorThreshold: 16,
    lateFloorAttackTokens: 10,
    lateFloorThreshold: 32,
    /** HP scaling formula: Floors 1-10 remain identical; gentle mid/late ramp starts after Floor 10 */
    hpBase: 1.24,
    hpLinear: 0.31,
    hpCurveExp: 1.47,
    hpCurveCoef: 0.058,
    hpBiomeBlockStep: 0.18,
    hpMidStartFloor: 10,
    hpMidCurveCoef: 0.068,
    hpMidCurveExp: 1.94,
    /** Damage scaling formula: Floors 1-10 remain identical; stronger threat on mid/late floors */
    dmgBase: 1.2,
    dmgLinear: 0.175,
    dmgCurveExp: 1.28,
    dmgCurveCoef: 0.03,
    dmgBiomeBlockStep: 0.14,
    dmgMidStartFloor: 10,
    dmgMidLinear: 0.08,
    dmgMidCurveCoef: 0.022,
    dmgMidCurveExp: 1.62,
    /** Attack cooldown cadence multiplier (1.0 on Floors 1-10, sharper mid/late enemy pressure) */
    cadenceStartFloor: 10,
    cadencePerFloor: 0.0075,
    cadenceCap: 1.42,
    /** Movement speed scaling */
    speedBase: 1.06,
    speedPerFloor: 0.011,
    speedBiomeBlockStep: 0.032,
    speedCap: 1.92,
    /** Resistance starts at floor 3 */
    resistanceStartFloor: 3,
    resistancePerFloor: 0.006,
    resistanceCap: 0.54,
    /** Elite probability escalation */
    eliteBaseChance: 0.1,
    elitePerFloor: 0.012,
    elitePerBiomeBlock: 0.045,
    eliteCap: 0.46,
    /** Reinforcement wave telegraph warning duration (seconds) */
    waveTelegraphSec: 0.8,
  },

  bosses: {
    baseHpAnchor: 96,
    baseDamageAnchor: 13.5,
    baseResistanceBonus: 0.1,
    bossResistanceCap: 0.56,
    phase2SpeedBoost: 0.22,
    phase3SpeedBoost: 0.4,
    /** Enraged cooldown reduction per phase */
    phaseCooldownStep: 0.24,
    /** Boss minion summon cap */
    maxBossAdds: 3,
    /** Post-charge recovery punish window (seconds) */
    chargeRecoverySec: 0.55,
  },

  skills: {
    /** Per-level power scaling for skills (Lv 1 stays balanced, Lv 4/7 evolutions shine) */
    perLevelScaling: 0.17,
    /** Regeneration passive: % maxHP/sec base + per level */
    regenBasePct: 0.0075,
    regenPerLevelPct: 0.0035,
    /** Divine Shield passive: % maxHP cap base + per level */
    shieldBasePct: 0.14,
    shieldPerLevelPct: 0.03,
    /** Life Drain passive: fraction of damage converted to HP */
    lifeDrainHealRatio: 0.11,
  },
} as const;
