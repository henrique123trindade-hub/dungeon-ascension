import assert from 'node:assert/strict';
import test from 'node:test';
import type { ComputedPlayerStats } from '../types';
import {
  applyAdminStatOverrides,
  createAdminCustomEquipment,
  createDefaultAdminStatOverrides,
  DiagnosticsMetricsTracker,
  hasActiveStatOverrides,
  simulateDropProbabilities,
} from './adminConfig.ts';

const SAMPLE_STATS: ComputedPlayerStats = {
  maxHp: 220,
  damage: 40,
  attackSpeed: 1.5,
  moveSpeed: 210,
  critChance: 0.15,
  critDamage: 1.8,
  armor: 20,
  damageReduction: 20 / 115,
  dodge: 0.08,
  lifeSteal: 0.02,
  range: 140,
  cooldownReduction: 0.1,
  projectiles: 1,
  piercing: 0,
  luck: 12,
  xpMultiplier: 1.1,
  goldMultiplier: 1.2,
  bossDamageMult: 1,
  damageMult: 1,
  attackSpeedMult: 1,
};

test('applyAdminStatOverrides is a pure no-op when overrides are neutral', () => {
  const neutral = createDefaultAdminStatOverrides();
  assert.equal(hasActiveStatOverrides(neutral), false);
  const out = applyAdminStatOverrides(SAMPLE_STATS, neutral);
  assert.equal(out, SAMPLE_STATS);
});

test('applyAdminStatOverrides applies damage, resistance, crit, speed, and multipliers within safe clamps', () => {
  const ov = {
    ...createDefaultAdminStatOverrides(),
    damageBonus: 60,
    damageMult: 2,
    armorBonus: 80,
    resistancePct: 0.25,
    moveSpeedPct: 0.5,
    attackSpeedPct: 1.0,
    critChancePct: 0.5,
    critDamagePct: 1.2,
    xpMult: 5,
    goldMult: 3,
  };
  assert.equal(hasActiveStatOverrides(ov), true);
  const out = applyAdminStatOverrides(SAMPLE_STATS, ov);

  assert.equal(out.damage, 200); // (40 + 60) * 2
  assert.equal(out.armor, 100);
  assert.ok(out.damageReduction > 0.7 && out.damageReduction <= 0.95);
  assert.equal(out.moveSpeed, 315);
  assert.equal(out.attackSpeed, 3.0);
  assert.equal(out.critChance, 0.65);
  assert.equal(out.critDamage, 3.0);
  assert.equal(out.xpMultiplier, 5.5);
  assert.equal(out.goldMultiplier, 3.6);
});

test('createAdminCustomEquipment builds custom rarity, slot, level, upgrades, and stats', () => {
  const item = createAdminCustomEquipment({
    slot: 'weapon',
    rarity: 'mythic',
    floorLevel: 50,
    upgradeLevel: 5,
    customName: 'Lâmina do Arquiteto',
    customStats: { damage: 250, critChance: 0.25 },
    exclusive: true,
  });

  assert.equal(item.slot, 'weapon');
  assert.equal(item.rarity, 'mythic');
  assert.equal(item.requiredLevel, 50);
  assert.equal(item.upgradeLevel, 5);
  assert.equal(item.name, 'Lâmina do Arquiteto');
  assert.equal(item.exclusive, true);
  // 250 * (1 + 5 * 0.12) = 400
  assert.equal(item.stats.damage, 400);
  assert.equal(item.stats.critChance, 0.4);
});

test('simulateDropProbabilities computes valid rarity distributions and responds to luck/floor', () => {
  const lowLuck = simulateDropProbabilities(1, 0, 0, 500, () => 0.5);
  const highLuck = simulateDropProbabilities(80, 120, 10, 500, () => 0.5);

  const sumLow = Object.values(lowLuck.theoreticalPct).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sumLow - 100) < 0.2);

  const highTierLow = lowLuck.theoreticalPct.legendary + lowLuck.theoreticalPct.mythic;
  const highTierHigh = highLuck.theoreticalPct.legendary + highLuck.theoreticalPct.mythic;
  assert.ok(highTierHigh > highTierLow);
  assert.ok(highLuck.gearDropRates.normalEnemyPct > lowLuck.gearDropRates.normalEnemyPct);
});

test('DiagnosticsMetricsTracker tracks rolling DPS, peak DPS, XP/min, Lv/min, and bounded errors', () => {
  const tracker = new DiagnosticsMetricsTracker(5000, 60_000);
  const t0 = 100_000;
  tracker.recordDamage(500, t0);
  tracker.recordDamage(500, t0 + 1000);
  assert.equal(tracker.getCurrentDps(t0 + 2000), 500);
  assert.ok(tracker.getPeakDps() >= 500);

  // After 5s window expires, live DPS returns to 0 while peak stays preserved
  assert.equal(tracker.getCurrentDps(t0 + 10_000), 0);
  assert.ok(tracker.getPeakDps() >= 500);

  tracker.recordXp(1200, t0);
  tracker.recordXp(1200, t0 + 30_000);
  assert.ok(tracker.getXpPerMin(t0 + 60_000) >= 2400);

  tracker.recordLevelUp(t0);
  tracker.recordLevelUp(t0 + 20_000);
  assert.ok(tracker.getLevelsPerMin(t0 + 60_000) >= 2);

  for (let i = 0; i < 45; i++) {
    tracker.recordError('scene', `err-${i}`);
  }
  assert.equal(tracker.getErrors().length, 40);
  assert.equal(tracker.getErrors()[0].message, 'err-44');
});
