import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SKILL_LIST, SKILLS, SYNERGIES } from './skills';
import {
  getSkillAssetUrl,
  getSkillElementPalette,
  getSkillEvolutionProgressLabel,
  getSkillFrameSpec,
  getSkillVisualGrade,
  getSkillVisualTier,
  isSkillPartOfActiveSynergy,
  SKILL_ASSET_URLS,
} from './skillVisuals';

test('all 30 skills, 5 synergies, and dash have mapped WebP assets that exist on disk', () => {
  assert.equal(SKILL_LIST.length, 30);
  assert.equal(SYNERGIES.length, 5);

  const requiredIds = [
    ...SKILL_LIST.map((s) => s.id),
    ...SYNERGIES.map((s) => s.id),
    'dash' as const,
  ];

  for (const id of requiredIds) {
    const url = getSkillAssetUrl(id);
    assert.ok(url.startsWith('/assets/skills/'), `expected /assets/skills/ prefix for ${id}, got ${url}`);
    assert.ok(url.endsWith('.webp'), `expected .webp asset for ${id}, got ${url}`);

    const diskPath = path.resolve(process.cwd(), 'public', url.slice(1));
    assert.ok(fs.existsSync(diskPath), `missing skill icon asset on disk: ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 1500, `asset ${diskPath} appears unexpectedly small (${stat.size} bytes)`);
  }

  assert.equal(Object.keys(SKILL_ASSET_URLS).length, 36);
});

test('every skill has a distinct element visual palette', () => {
  for (const sk of SKILL_LIST) {
    const pal = getSkillElementPalette(sk.id);
    assert.ok(pal.primary.startsWith('#'), `invalid primary color for ${sk.id}`);
    assert.ok(pal.surface.startsWith('#'), `invalid surface color for ${sk.id}`);
    assert.ok(pal.label.length > 0, `missing label for ${sk.id}`);
  }
});

test('getSkillVisualTier aligns with each skill evolution milestones (1 -> 2 -> 3)', () => {
  for (const sk of SKILL_LIST) {
    assert.equal(getSkillVisualTier(sk.id, 1), 1);
    assert.equal(getSkillVisualTier(sk.id, sk.evolutions[1].minLevel - 1), 1);
    assert.equal(getSkillVisualTier(sk.id, sk.evolutions[1].minLevel), 2);
    assert.equal(getSkillVisualTier(sk.id, sk.evolutions[2].minLevel - 1), 2);
    assert.equal(getSkillVisualTier(sk.id, sk.evolutions[2].minLevel), 3);
    assert.equal(getSkillVisualTier(sk.id, sk.maxLevel), 3);
  }
});

test('getSkillVisualGrade and getSkillFrameSpec escalate visual finish across tiers, rarities, and synergies', () => {
  assert.equal(getSkillVisualGrade({ skillId: 'fireball', level: 1 }), 'base');
  assert.equal(getSkillVisualGrade({ skillId: 'fireball', level: 2 }), 'evolved');
  assert.equal(getSkillVisualGrade({ skillId: 'fireball', level: 4 }), 'ascended');
  assert.equal(getSkillVisualGrade({ skillId: 'fireball', level: 7 }), 'legendary');
  assert.equal(getSkillVisualGrade({ skillId: 'fireball', level: 9 }), 'mythic');
  assert.equal(getSkillVisualGrade({ skillId: 'fireball', level: 7, hasSynergy: true }), 'mythic');
  assert.equal(getSkillVisualGrade({ skillId: 'fireball', level: 1, rarity: 'legendary' }), 'legendary');
  assert.equal(getSkillVisualGrade({ skillId: 'fireball', level: 1, rarity: 'mythic' }), 'mythic');

  const baseSpec = getSkillFrameSpec('base', SKILLS.fireball.color, 1);
  assert.equal(baseSpec.showGlint, false);
  assert.equal(baseSpec.showCornerFiligree, false);

  const legSpec = getSkillFrameSpec('legendary', SKILLS.fireball.color, 3);
  assert.equal(legSpec.showGlint, true);
  assert.equal(legSpec.showAura, true);
  assert.equal(legSpec.showCornerFiligree, true);

  const mythicSpec = getSkillFrameSpec('mythic', SKILLS.shadow_slash.color, 3);
  assert.equal(mythicSpec.pipCount, 3);
  assert.equal(mythicSpec.gradeLabel, 'Mítica');
});

test('isSkillPartOfActiveSynergy and progress label work accurately', () => {
  assert.equal(isSkillPartOfActiveSynergy('fireball', []), false);
  assert.equal(isSkillPartOfActiveSynergy('fireball', ['fire_tornado']), true);
  assert.equal(isSkillPartOfActiveSynergy('orbital_blades', ['fire_tornado']), true);
  assert.equal(isSkillPartOfActiveSynergy('chain_lightning', ['fire_tornado']), false);

  assert.match(getSkillEvolutionProgressLabel('shadow_slash', 1), /Estágio I/);
  assert.match(getSkillEvolutionProgressLabel('shadow_slash', 5), /Estágio II/);
  assert.match(getSkillEvolutionProgressLabel('shadow_slash', 8), /Estágio III/);
});
