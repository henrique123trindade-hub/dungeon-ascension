import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLootParticleFrame,
  computeLootPulseState,
  getLootGlowProfile,
  getQualityParticleBudget,
  isWithinGlowCullBounds,
  LOOT_GLOW_POOL_CAPACITY,
} from './lootGlowConfig';
import type { Rarity } from '../types';

const ALL_RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

test('all rarities including common have persistent pulsing glow and positive particle emission', () => {
  for (const rarity of ALL_RARITIES) {
    const p = getLootGlowProfile(rarity);
    assert.equal(p.rarity, rarity);
    assert.ok(p.emitIntervalSec > 0, `${rarity} must emit persistent particles`);
    assert.ok(p.particlesPerPulse >= 1, `${rarity} must spawn at least 1 particle per pulse`);
    assert.ok(p.pulseFrequency > 0, `${rarity} must pulse continuously`);
    assert.ok(p.auraAlphaMax > p.auraAlphaMin, `${rarity} aura alpha must oscillate`);
    assert.ok(p.auraScaleMax > p.auraScaleMin, `${rarity} aura scale must breathe`);
  }
});

test('visual prominence scales monotonically from common to rare to legendary to mythic', () => {
  const common = getLootGlowProfile('common');
  const rare = getLootGlowProfile('rare');
  const legendary = getLootGlowProfile('legendary');
  const mythic = getLootGlowProfile('mythic');

  // Higher rarities pulse faster
  assert.ok(common.pulseFrequency < rare.pulseFrequency);
  assert.ok(rare.pulseFrequency < legendary.pulseFrequency);
  assert.ok(legendary.pulseFrequency < mythic.pulseFrequency);

  // Higher rarities emit particles more frequently
  assert.ok(common.emitIntervalSec > rare.emitIntervalSec);
  assert.ok(rare.emitIntervalSec > legendary.emitIntervalSec);
  assert.ok(legendary.emitIntervalSec > mythic.emitIntervalSec);

  // Higher rarities emit more particles per pulse and richer bursts
  assert.ok(common.particlesPerPulse < rare.particlesPerPulse);
  assert.ok(rare.particlesPerPulse < legendary.particlesPerPulse);
  assert.ok(common.dropBurstCount < rare.dropBurstCount);
  assert.ok(rare.dropBurstCount < legendary.dropBurstCount);

  // Distinct primary colors for common, rare, legendary
  assert.notEqual(common.primaryColor, rare.primaryColor);
  assert.notEqual(rare.primaryColor, legendary.primaryColor);
  assert.notEqual(common.primaryColor, legendary.primaryColor);
});

test('computeLootPulseState oscillates smoothly within profile bounds over time', () => {
  const profile = getLootGlowProfile('legendary');
  const samples: number[] = [];

  for (let i = 0; i <= 40; i++) {
    const t = i * 0.05;
    const state = computeLootPulseState(t, profile, 0);
    assert.ok(state.pulse >= 0 && state.pulse <= 1);
    assert.ok(state.shimmer >= 0 && state.shimmer <= 1);
    assert.ok(state.auraAlpha >= profile.auraAlphaMin - 1e-6 && state.auraAlpha <= profile.auraAlphaMax + 1e-6);
    assert.ok(
      state.auraScaleMultiplier >= profile.auraScaleMin - 1e-6 &&
        state.auraScaleMultiplier <= profile.auraScaleMax + 1e-6
    );
    samples.push(state.pulse);
  }

  const minPulse = Math.min(...samples);
  const maxPulse = Math.max(...samples);
  assert.ok(maxPulse - minPulse > 0.85, 'pulse must span nearly full [0,1] oscillation');
});

test('computeLootParticleFrame fades in smoothly, twinkles mid-life, and fades out at end', () => {
  const start = computeLootParticleFrame(0, 0.7, 3.5, 0, 0);
  const mid = computeLootParticleFrame(0.35, 0.7, 3.5, 0.4, 0);
  const end = computeLootParticleFrame(1, 0.7, 3.5, 1.0, 0);

  assert.equal(start.alpha, 0);
  assert.ok(mid.alpha > 0.5, 'particle must be clearly visible mid-lifetime');
  assert.equal(end.alpha, 0);
  assert.ok(mid.scale > end.scale);
});

test('getQualityParticleBudget scales performance budgets safely across quality tiers', () => {
  const low = getQualityParticleBudget('low');
  const med = getQualityParticleBudget('medium');
  const high = getQualityParticleBudget('high');

  assert.ok(low.maxActiveParticles < med.maxActiveParticles);
  assert.ok(med.maxActiveParticles < high.maxActiveParticles);
  assert.equal(high.maxActiveParticles, LOOT_GLOW_POOL_CAPACITY);
  assert.ok(low.emitIntervalMultiplier > med.emitIntervalMultiplier);
  assert.ok(med.emitIntervalMultiplier > high.emitIntervalMultiplier);
  assert.equal(low.allowOrbit, false);
  assert.equal(high.allowOrbit, true);
});

test('isWithinGlowCullBounds accurately culls off-screen pickups and retains on-screen ones', () => {
  const view = { left: 100, top: 100, right: 900, bottom: 700 };

  assert.equal(isWithinGlowCullBounds(500, 400, view, 96), true);
  assert.equal(isWithinGlowCullBounds(20, 400, view, 96), true, 'inside 96px margin');
  assert.equal(isWithinGlowCullBounds(-50, 400, view, 96), false, 'far left culled');
  assert.equal(isWithinGlowCullBounds(1100, 400, view, 96), false, 'far right culled');
  assert.equal(isWithinGlowCullBounds(500, 850, view, 96), false, 'far bottom culled');
  assert.equal(isWithinGlowCullBounds(500, 500, null, 96), true, 'null bounds defaults visible');
});
