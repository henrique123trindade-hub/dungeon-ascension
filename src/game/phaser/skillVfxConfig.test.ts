import assert from 'node:assert/strict';
import test from 'node:test';
import { SKILL_LIST } from '../data/skills';
import {
  buildAdHocVfxProfile,
  ELEMENT_VFX_PALETTES,
  getQualityBudgetMultiplier,
  getSkillVfxProfile,
  resolveVfxElementFromSkill,
  resolveVfxElementFromTexture,
} from './skillVfxConfig';

test('every registered skill resolves to a valid VFX element and high-contrast palette', () => {
  for (const sk of SKILL_LIST) {
    const el = resolveVfxElementFromSkill(sk.id);
    const pal = ELEMENT_VFX_PALETTES[el];
    assert.ok(pal, `missing VFX palette for ${sk.id} (${el})`);
    assert.equal(typeof pal.core, 'number');
    assert.equal(typeof pal.primary, 'number');
    assert.equal(typeof pal.secondary, 'number');
    assert.equal(typeof pal.smoke, 'number');
  }
  // Orbital blades is treated as physical blade combat
  assert.equal(resolveVfxElementFromSkill('orbital_blades'), 'physical');
});

test('skill VFX profiles escalate clearly from Common/Tier 1 -> Rare/Tier 2 -> Legendary/Tier 3 -> Mythic', () => {
  const t1 = getSkillVfxProfile('fireball', 1, [], 'high');
  const t2 = getSkillVfxProfile('fireball', 4, [], 'high');
  const t3 = getSkillVfxProfile('fireball', 7, [], 'high');
  const mythic = getSkillVfxProfile('fireball', 7, ['fire_tornado'], 'high');

  assert.equal(t1.tier, 1);
  assert.equal(t1.grade, 'common');
  assert.equal(t1.ringLayers, 1);

  assert.equal(t2.tier, 2);
  assert.equal(t2.grade, 'rare');
  assert.equal(t2.ringLayers, 2);
  assert.ok(t2.scaleMult > t1.scaleMult);
  assert.ok(t2.maxBurstParticles > t1.maxBurstParticles);
  assert.equal(t2.hasRuneCircle, true);

  assert.equal(t3.tier, 3);
  assert.equal(t3.grade, 'legendary');
  assert.equal(t3.ringLayers, 3);
  assert.ok(t3.scaleMult > t2.scaleMult);
  assert.ok(t3.forkCount >= 3);

  assert.equal(mythic.grade, 'mythic');
  assert.equal(mythic.hasSynergy, true);
  assert.ok(mythic.scaleMult >= t3.scaleMult);
});

test('graphicsQuality cleanly bounds particle budgets so low/medium never pollute combat', () => {
  assert.ok(getQualityBudgetMultiplier('low') < getQualityBudgetMultiplier('medium'));
  assert.ok(getQualityBudgetMultiplier('medium') < getQualityBudgetMultiplier('high'));

  const low = getSkillVfxProfile('meteor_shower', 9, [], 'low');
  const high = getSkillVfxProfile('meteor_shower', 9, [], 'high');
  assert.ok(low.maxBurstParticles < high.maxBurstParticles);
  assert.ok(high.maxBurstParticles <= 28, 'particle budget must remain capped for readability');
});

test('projectile textures resolve to distinct elemental hit VFX families', () => {
  assert.equal(resolveVfxElementFromTexture('proj_fireball'), 'fire');
  assert.equal(resolveVfxElementFromTexture('proj_shadow_wave'), 'shadow');
  assert.equal(resolveVfxElementFromTexture('proj_arcane'), 'arcane');
  assert.equal(resolveVfxElementFromTexture('proj_arrow'), 'physical');
  assert.equal(resolveVfxElementFromTexture('proj_dagger'), 'physical');
  assert.equal(resolveVfxElementFromTexture('proj_ball_tricolor_heavy'), 'tricolor');
  assert.equal(resolveVfxElementFromTexture('proj_ball_fire'), 'colorado');

  const ice = buildAdHocVfxProfile('ice', 2, 'high');
  assert.equal(ice.element, 'ice');
  assert.equal(ice.ringLayers, 2);
});
