import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySoftDiminishing,
  calculateAttackDamage,
  COMBO_MIN_HITS,
  COMBO_WINDOW_SEC,
  computeBossXpValue,
  computeComboMultiplier,
  computeEffectiveXpMultiplier,
  computeEnemyXpValue,
  computeFloorClearXp,
  computePlayerStats,
  createEmptyModifiers,
  createStarterWeapon,
  findBestEquipmentUpgrades,
  generateDungeonLayout,
  generateEquipmentItem,
  generateLevelUpOptions,
  getEliteChance,
  getEnemyScaling,
  getEquipmentPowerScore,
  getEquipmentUpgradeCost,
  getFloorEnemyCount,
  getFloorWavePlan,
  getRarityWeights,
  RARITY_META,
  RARITY_ORDER,
  rollRarity,
  stackSpecialMultiplier,
  xpForLevel,
} from './balance';
import { BALANCE_CONFIG } from '../data/balanceConfig';
import { ENEMY_LIST } from '../data/enemies';
import { getClassEvolution } from '../data/classes';
import { computeActiveSynergies, getSkillEvolutionTier } from '../data/skills';
import { getBiomeForFloor, getInfiniteModifierForFloor } from '../data/biomes';
import { getBossForFloor, isBossFloor, isMegaBossFloor } from '../data/bosses';
import {
  canPerformAscension,
  createDefaultPermanentUpgrades,
  createDefaultSave,
  performAscension,
  purchasePermanentUpgrade,
  validateAndMigrateSave,
} from './saveManager';

test('rarity weights at luck 0 match exact canonical probabilities', () => {
  const w = getRarityWeights(0);
  assert.ok(Math.abs(w.common - 50) < 0.01);
  assert.ok(Math.abs(w.uncommon - 25) < 0.01);
  assert.ok(Math.abs(w.rare - 15) < 0.01);
  assert.ok(Math.abs(w.epic - 7) < 0.01);
  assert.ok(Math.abs(w.legendary - 2.5) < 0.01);
  assert.ok(Math.abs(w.mythic - 0.5) < 0.01);

  const boosted = getRarityWeights(150);
  assert.ok(boosted.legendary > w.legendary);
  assert.ok(boosted.mythic > w.mythic);
  assert.ok(boosted.common < w.common);
});

test('rollRarity honors minimum rarity floor', () => {
  for (let i = 0; i < 50; i++) {
    const r = rollRarity(0, 'rare', () => i / 50);
    assert.ok(RARITY_ORDER.indexOf(r) >= RARITY_ORDER.indexOf('rare'));
  }
});

test('XP curve scales smoothly and level 100 stats vastly surpass level 1', () => {
  assert.ok(xpForLevel(2) > xpForLevel(1));
  assert.ok(xpForLevel(50) > xpForLevel(20));

  const mods = createEmptyModifiers();
  const perm = createDefaultPermanentUpgrades();
  const lv1 = computePlayerStats({
    classId: 'warrior',
    level: 1,
    mods,
    equipped: {},
    permanent: perm,
    ascensionLevel: 0,
    activeSynergies: [],
    skills: {},
  });
  const lv100 = computePlayerStats({
    classId: 'warrior',
    level: 100,
    mods,
    equipped: {},
    permanent: perm,
    ascensionLevel: 0,
    activeSynergies: [],
    skills: {},
  });

  assert.ok(lv100.damage > lv1.damage * 15, 'Lv 100 warrior should feel exponentially stronger than Lv 1');
  assert.ok(lv100.maxHp > lv1.maxHp * 10);
});

test('class evolutions trigger at levels 25, 50, and 100', () => {
  assert.equal(getClassEvolution('mage', 24), null);
  assert.equal(getClassEvolution('mage', 25)?.title, 'Arquimago Elemental');
  assert.equal(getClassEvolution('mage', 50)?.title, 'Sábio da Ruptura');
  assert.equal(getClassEvolution('mage', 100)?.title, 'Arconte Astral');
});

test('skill evolutions and secret synergies unlock accurately', () => {
  assert.equal(getSkillEvolutionTier('fireball', 1).name, 'Bola de Fogo');
  assert.equal(getSkillEvolutionTier('fireball', 4).name, 'Chamas Infernais');
  assert.equal(getSkillEvolutionTier('fireball', 7).name, 'Meteoro Apocalíptico');

  const syn = computeActiveSynergies({ fireball: 2, orbital_blades: 1, black_hole: 1 });
  assert.ok(syn.includes('fire_tornado'));
  assert.ok(syn.includes('supernova'));
  assert.ok(!syn.includes('glacial_storm'));
});

test('biomes, bosses, mega-bosses, and infinite post-100 scaling work past floor 100', () => {
  assert.equal(getBiomeForFloor(1).name, 'Ruínas Abandonadas');
  assert.equal(getBiomeForFloor(45).name, 'Reino Congelado');
  assert.equal(getBiomeForFloor(100).name, 'Domínio Celestial');
  assert.equal(getBiomeForFloor(105).name, 'Ruínas Abandonadas');

  assert.equal(isBossFloor(9), false);
  assert.equal(isBossFloor(10), true);
  assert.equal(getBossForFloor(10)?.name, 'Rei dos Goblins');
  assert.equal(isMegaBossFloor(50), true);
  assert.equal(getBossForFloor(50)?.name, 'Dragão Glacial');
  assert.equal(getBossForFloor(100)?.name, 'Deus da Masmorra');
  assert.ok(getBossForFloor(110)?.name.includes('Ascendido'));
  assert.equal(getInfiniteModifierForFloor(100), null);
  assert.ok(getInfiniteModifierForFloor(101) !== null);

  const s10 = getEnemyScaling(10, 0);
  const s110 = getEnemyScaling(110, 0);
  assert.ok(s110.hpScale > s10.hpScale * 10);
});

test('level up generator always produces 3 distinct options', () => {
  const opts = generateLevelUpOptions({ luck: 20, currentSkills: { fireball: 1 } });
  assert.equal(opts.length, 3);
  const ids = new Set(opts.map((o) => o.id));
  assert.equal(ids.size, 3);
});

test('equipment generation, upgrade cost, and attack damage crit/boss math work', () => {
  const eq = generateEquipmentItem({ floor: 12, luck: 30, slot: 'weapon', minRarity: 'epic' });
  assert.equal(eq.slot, 'weapon');
  assert.ok((eq.stats.damage ?? 0) > 0);
  assert.ok(getEquipmentUpgradeCost(eq) > 0);

  const critHit = calculateAttackDamage(
    100,
    { critChance: 1, critDamage: 2.0, bossDamageMult: 2.0 },
    true,
    0,
    0,
    () => 0
  );
  assert.equal(critHit.isCrit, true);
  assert.equal(critHit.damage, 400);
});

test('dungeon layout guarantees safe player spawn clearance from walls, pillars, and enemies', () => {
  const layout = generateDungeonLayout(5, false, 12, () => 0.42);
  assert.ok(layout.playerSpawn.x >= layout.tileSize * 2);
  assert.ok(layout.playerSpawn.y <= layout.roomHeight - layout.tileSize * 2);

  for (const p of layout.pillars) {
    const dist = Math.hypot(p.x - layout.playerSpawn.x, p.y - layout.playerSpawn.y);
    assert.ok(dist >= 160, 'Pillar must not block player spawn');
  }
  for (const e of layout.enemySpawns) {
    const dist = Math.hypot(e.x - layout.playerSpawn.x, e.y - layout.playerSpawn.y);
    assert.ok(dist >= 270, 'Enemies must not spawn on top of player');
  }
});

test('save validation, permanent upgrades, and Ascension rebirth preserve integrity', () => {
  const migrated = validateAndMigrateSave({ crystals: -50, selectedClass: 'invalid_class' });
  assert.equal(migrated.crystals, 0);
  assert.equal(migrated.selectedClass, 'warrior');

  const save = createDefaultSave();
  save.crystals = 100;
  const bought = purchasePermanentUpgrade(save, 'startingDamage');
  assert.ok(bought !== null);
  assert.equal(bought.permanentUpgrades.startingDamage, 1);
  assert.ok(bought.crystals < 100);

  assert.equal(canPerformAscension(bought), false);
  bought.bestFloor = 25;
  assert.equal(canPerformAscension(bought), true);
  const ascended = performAscension(bought);
  assert.ok(ascended !== null);
  assert.equal(ascended.ascensionLevel, 1);
  assert.equal(ascended.permanentUpgrades.startingDamage, 0);
  assert.ok(ascended.crystals > bought.crystals);
});

test('rebalance config enforces rarity separation, biome difficulty jumps, wave escalation, and early multiplier gates', () => {
  // Common upgrades are modest while high rarities scale strongly
  assert.ok(RARITY_META.common.statMult < 1);
  assert.ok(RARITY_META.legendary.statMult >= RARITY_META.common.statMult * 3);
  assert.ok(RARITY_META.mythic.statMult > RARITY_META.legendary.statMult);

  // Biome block jump (Floor 11 vs Floor 10) produces a noticeable step-up in enemy HP & damage
  const f1 = getEnemyScaling(1, 0);
  const f10 = getEnemyScaling(10, 0);
  const f11 = getEnemyScaling(11, 0);
  assert.ok(f1.hpScale >= 1.2 && f1.damageScale >= 1.2);
  assert.ok(f11.hpScale > f10.hpScale * 1.18, 'New biome block at Floor 11 should step up enemy HP');
  assert.ok(f11.damageScale > f10.damageScale * 1.12, 'New biome block at Floor 11 should step up enemy damage');
  assert.ok(getEliteChance(11) > getEliteChance(10));

  // Wave plans escalate from 2 waves early to 3 waves with guaranteed elite climax on Floor 4+
  const waveF1 = getFloorWavePlan(1, false);
  const waveF5 = getFloorWavePlan(5, false);
  const waveBoss = getFloorWavePlan(10, true);
  assert.equal(waveF1.waves.length, 2);
  assert.equal(waveF5.waves.length, 3);
  assert.ok(waveF5.waves[2].guaranteedElites >= 1, 'Climax wave on Floor 5 must guarantee an elite');
  assert.equal(waveBoss.waves.length, 1);
  assert.equal(waveBoss.totalEnemies, 1);

  // Early player level (Lv 1) should never receive major multiplicative snowball cards
  for (let i = 0; i < 40; i++) {
    const opts = generateLevelUpOptions({ luck: 0, currentSkills: {}, playerLevel: 1 });
    assert.equal(opts.length, 3);
    assert.ok(
      opts.every((o) => o.kind !== 'multiplier'),
      `Level 1 should be gated below utilityMinLevel (${BALANCE_CONFIG.multiplierGates.utilityMinLevel})`
    );
  }

  // Deterministic modest starter weapon
  const starter = createStarterWeapon('warrior');
  assert.equal(starter.rarity, 'common');
  assert.equal(starter.requiredLevel, 1);
  assert.equal(starter.stats.damage, 4);
});

test('Floor 10 Goblin King stays challenging without unfair 2-shot damage or bloated HP sponge', () => {
  const goblinKing = getBossForFloor(10)!;
  const glacialDragon = getBossForFloor(50)!;
  const f10 = getEnemyScaling(10, 0);
  const f50 = getEnemyScaling(50, 0);
  const bc = BALANCE_CONFIG.bosses;

  const gkHp = Math.round(bc.baseHpAnchor * goblinKing.hpMultiplier * f10.hpScale);
  const gkDmg = Math.round(bc.baseDamageAnchor * goblinKing.damageMultiplier * f10.damageScale);
  const gdHp = Math.round(bc.baseHpAnchor * glacialDragon.hpMultiplier * f50.hpScale);

  const lv10Warrior = computePlayerStats({
    classId: 'warrior',
    level: 10,
    mods: { ...createEmptyModifiers(), damagePct: 0.35, maxHpPct: 0.2 },
    equipped: { weapon: createStarterWeapon('warrior') },
    permanent: createDefaultPermanentUpgrades(),
    ascensionLevel: 0,
    activeSynergies: [],
    skills: { shadow_slash: 2 },
  });

  // Challenging HP band (~3,000 - 4,800 HP) and fair punishing hits (4-6 hits to kill hero, never 2-shot)
  assert.ok(gkHp >= 3000 && gkHp <= 4800, `Goblin King HP (${gkHp}) should sit in the fair milestone band`);
  const effectiveHit = gkDmg * (1 - lv10Warrior.damageReduction);
  const hitsToKillWarrior = lv10Warrior.maxHp / effectiveHit;
  assert.ok(
    hitsToKillWarrior >= 4.2 && hitsToKillWarrior <= 7.5,
    `Goblin King hits-to-kill Lv10 Warrior (${hitsToKillWarrior.toFixed(2)}) should punish mistakes without 2-shotting`
  );
  assert.ok(gdHp > gkHp * 20, 'Floor 50 Mega-Boss must scale steeply above Floor 10 mini-boss');
});

test('combo multiplier escalates across hit streak tiers and stays inactive below minimum threshold', () => {
  assert.ok(COMBO_WINDOW_SEC > 1.5 && COMBO_WINDOW_SEC <= 4);
  assert.equal(COMBO_MIN_HITS, 3);
  assert.equal(computeComboMultiplier(0), 1);
  assert.equal(computeComboMultiplier(2), 1);
  assert.equal(computeComboMultiplier(3), 1.1);
  assert.equal(computeComboMultiplier(5), 1.1);
  assert.equal(computeComboMultiplier(6), 1.25);
  assert.equal(computeComboMultiplier(9), 1.25);
  assert.equal(computeComboMultiplier(10), 1.5);
  assert.equal(computeComboMultiplier(15), 1.75);
  assert.equal(computeComboMultiplier(25), 2.0);
  assert.equal(computeComboMultiplier(80), 2.0);
});

test('XP multiplier diminishing returns stay strictly monotonic, grant full first-card value, and prevent runaway scaling', () => {
  const xpCfg = BALANCE_CONFIG.multiplierStacking.xpMult;
  // First XP card grants 100% of its bonus
  const after1 = stackSpecialMultiplier('xpMult', 1, xpCfg.factor);
  assert.equal(after1, xpCfg.factor);

  // Subsequent picks yield progressively smaller gains and stay capped
  const after2 = stackSpecialMultiplier('xpMult', after1, xpCfg.factor);
  const after3 = stackSpecialMultiplier('xpMult', after2, xpCfg.factor);
  const after6 = [after3, 0, 0].reduce((acc) => stackSpecialMultiplier('xpMult', acc, xpCfg.factor), after3);

  assert.ok(after2 > after1 && after2 - after1 < after1 - 1, '2nd XP card should have diminishing return');
  assert.ok(after3 > after2 && after3 - after2 < after2 - after1, '3rd XP card should diminish further');
  assert.ok(after6 <= xpCfg.cap, `Stacked XP cards (${after6}) must respect cap (${xpCfg.cap})`);

  // Combined effective XP multiplier stays rewarding yet bounded even under extreme stacking
  const base = computeEffectiveXpMultiplier(0, 1, 0);
  const oneCard = computeEffectiveXpMultiplier(0.15, 1, 0);
  const midBuild = computeEffectiveXpMultiplier(0.55, after1, 0);
  const extremeBuild = computeEffectiveXpMultiplier(3.5, xpCfg.cap, 0);
  assert.equal(base, 1);
  assert.ok(oneCard > 1.1 && oneCard <= 1.2);
  assert.ok(midBuild > oneCard && midBuild < 2.0);
  assert.ok(extremeBuild > midBuild && extremeBuild <= BALANCE_CONFIG.xp.maxTotalXpMultBase);
});

test('combat multiplier stacking and soft diminishing returns preserve early stats while curbing late-game power snowball', () => {
  // Below linear threshold, applySoftDiminishing is an exact identity (early game preserved)
  assert.equal(applySoftDiminishing(0.4, 0.8, 0.5), 0.4);
  assert.equal(applySoftDiminishing(0.8, 0.8, 0.5), 0.8);
  assert.ok(applySoftDiminishing(2.8, 0.8, 0.5) < 2.8);
  assert.ok(applySoftDiminishing(2.8, 0.8, 0.5) > 1.7);

  // Special combat multipliers respect diminishing returns and caps
  const dmgCfg = BALANCE_CONFIG.multiplierStacking.damageMult;
  const d1 = stackSpecialMultiplier('damageMult', 1, dmgCfg.minorFactor);
  const d2 = stackSpecialMultiplier('damageMult', d1, dmgCfg.majorFactor);
  const d5 = stackSpecialMultiplier('damageMult', stackSpecialMultiplier('damageMult', stackSpecialMultiplier('damageMult', d2, dmgCfg.majorFactor), dmgCfg.majorFactor), dmgCfg.majorFactor);
  assert.equal(d1, dmgCfg.minorFactor);
  assert.ok(d2 > d1 && d2 < d1 * dmgCfg.majorFactor);
  assert.ok(d5 <= dmgCfg.cap);

  // Extreme stacked build respects hard caps on attackSpeed, critDamage, projectiles, piercing, and bossDamageMult
  const extreme = computePlayerStats({
    classId: 'warrior',
    level: 80,
    mods: {
      ...createEmptyModifiers(),
      damagePct: 6.0,
      attackSpeedPct: 5.0,
      critDamage: 4.5,
      extraProjectiles: 20,
      piercing: 20,
      damageMult: 9.0,
      attackSpeedMult: 9.0,
      bossDamageMult: 9.0,
      xpGainPct: 4.0,
      xpMult: 9.0,
    },
    equipped: { weapon: generateEquipmentItem({ floor: 80, luck: 100, slot: 'weapon', minRarity: 'legendary', rng: () => 0.5 }) },
    permanent: createDefaultPermanentUpgrades(),
    ascensionLevel: 0,
    activeSynergies: [],
    skills: {},
  });

  assert.ok(extreme.attackSpeed <= BALANCE_CONFIG.player.maxAttackSpeed);
  assert.ok(extreme.critDamage <= BALANCE_CONFIG.player.maxCritDamage);
  assert.ok(extreme.projectiles <= BALANCE_CONFIG.player.maxProjectiles);
  assert.ok(extreme.piercing <= BALANCE_CONFIG.player.maxPiercing);
  assert.equal(extreme.damageMult, BALANCE_CONFIG.multiplierStacking.damageMult.cap);
  assert.equal(extreme.attackSpeedMult, BALANCE_CONFIG.multiplierStacking.attackSpeedMult.cap);
  assert.equal(extreme.bossDamageMult, BALANCE_CONFIG.multiplierStacking.bossDamageMult.cap);
  assert.ok(extreme.xpMultiplier <= BALANCE_CONFIG.xp.maxTotalXpMultBase);
});

test('monster XP crowd attenuation and 100-floor progression preserve early game while eliminating mid/late level spam', () => {
  // Floor 1 scaling preserves early game (crowd factor = 1.0, attack cadence = 1.0)
  const s1 = getEnemyScaling(1, 0);
  const s10 = getEnemyScaling(10, 0);
  const s30 = getEnemyScaling(30, 0);
  const s60 = getEnemyScaling(60, 0);
  assert.equal(s1.attackCadenceScale, 1);
  assert.equal(s10.attackCadenceScale, 1);
  assert.ok(s30.attackCadenceScale > 1.1 && s60.attackCadenceScale > s30.attackCadenceScale);
  assert.ok(s60.attackCadenceScale <= BALANCE_CONFIG.enemies.cadenceCap);

  // Per-enemy XP grows much more conservatively than gold rewardScale as enemy count rises
  assert.ok(s30.xpScale < s30.rewardScale * 0.75, 'Crowd-attenuated xpScale should stay well below gold rewardScale');

  // Simulate normal run vs heavy XP build across Floors 1-50
  const runSim = (getXpMult: (floor: number) => number) => {
    let lv = 1;
    let xp = 0;
    const snapshots: Record<number, { lv: number; gainedLvs: number }> = {};
    for (let f = 1; f <= 50; f++) {
      let baseXp = 0;
      if (isBossFloor(f)) {
        const b = getBossForFloor(f)!;
        baseXp = computeBossXpValue(f, 0, b.isMegaBoss);
      } else {
        const cnt = getFloorEnemyCount(f, false);
        const elig = ENEMY_LIST.filter((e) => e.minFloor <= f);
        const avgBase = elig.reduce((a, e) => a + e.xpValue, 0) / elig.length;
        const eliteCh = getEliteChance(f);
        const normalXp = computeEnemyXpValue(avgBase, f, 0, false, 1);
        const eliteXp = computeEnemyXpValue(avgBase, f, 0, true, 1);
        baseXp = Math.round(cnt * (normalXp * (1 - eliteCh) + eliteXp * eliteCh));
      }
      baseXp += computeFloorClearXp(f);
      xp += Math.round(baseXp * getXpMult(f));
      let gainedLvs = 0;
      while (xp >= xpForLevel(lv)) {
        xp -= xpForLevel(lv);
        lv++;
        gainedLvs++;
      }
      snapshots[f] = { lv, gainedLvs };
    }
    return snapshots;
  };

  const normal = runSim(() => 1.0);
  const heavyXp = runSim((f) =>
    f < 4
      ? computeEffectiveXpMultiplier(0.2, 1, 0)
      : f < 12
        ? computeEffectiveXpMultiplier(0.7, 1.45, 0)
        : computeEffectiveXpMultiplier(1.8, 2.0, 0)
  );

  // Early game (Floor 1-3) stays snappy & welcoming
  assert.ok(normal[1].lv >= 2 && normal[1].lv <= 3, `Floor 1 should reach Lv 2-3 (got ${normal[1].lv})`);
  assert.ok(normal[3].lv >= 5 && normal[3].lv <= 6, `Floor 3 should reach Lv 5-6 (got ${normal[3].lv})`);

  // Floor 10 aligns cleanly with Goblin King milestone
  assert.ok(normal[10].lv >= 11 && normal[10].lv <= 15, `Floor 10 normal level (${normal[10].lv}) should fit milestone band`);

  // Mid/late floors never spam 3+ level-ups in a single room even with heavy XP stacking
  for (let f = 12; f <= 50; f++) {
    assert.ok(
      heavyXp[f].gainedLvs <= 2,
      `Heavy XP build on Floor ${f} gained ${heavyXp[f].gainedLvs} levels in one room (expected <= 2)`
    );
  }

  // Heavy XP build still meaningfully outlevels normal build without breaking progression
  assert.ok(heavyXp[25].lv > normal[25].lv + 3 && heavyXp[25].lv <= 40);
  assert.ok(normal[50].lv >= 40 && normal[50].lv <= 52, `Floor 50 normal level (${normal[50].lv}) should align near Lv 50 evolution`);
  assert.ok(heavyXp[50].lv > normal[50].lv && heavyXp[50].lv <= 65);
});

test('findBestEquipmentUpgrades selects strictly stronger eligible items per slot and respects level requirements', () => {
  const starterWeapon = createStarterWeapon('warrior');
  const weakWeapon = {
    ...starterWeapon,
    id: 'weak_weapon',
    name: 'Espada Enferrujada',
    stats: { damage: 2 },
  };
  const strongWeapon = {
    ...starterWeapon,
    id: 'strong_weapon',
    name: 'Lâmina Rúnica',
    rarity: 'rare' as const,
    requiredLevel: 3,
    stats: { damage: 14, critChance: 0.06 },
  };
  const lockedMythicWeapon = {
    ...starterWeapon,
    id: 'locked_mythic_weapon',
    name: 'Espada do Fim',
    rarity: 'mythic' as const,
    requiredLevel: 20,
    stats: { damage: 120, critChance: 0.2 },
  };
  const armorLow = {
    id: 'armor_low',
    name: 'Peitoral de Couro',
    slot: 'armor' as const,
    rarity: 'common' as const,
    requiredLevel: 1,
    upgradeLevel: 0,
    stats: { maxHp: 20, armor: 4 },
    sellValue: 15,
  };
  const armorHigh = {
    id: 'armor_high',
    name: 'Armadura de Obsidiana',
    slot: 'armor' as const,
    rarity: 'epic' as const,
    requiredLevel: 4,
    upgradeLevel: 1,
    stats: { maxHp: 60, armor: 14 },
    sellValue: 45,
  };

  // Level 5: should upgrade weapon -> strongWeapon (ignoring lockedMythicWeapon & weakWeapon) and fill empty armor -> armorHigh
  const upgradesLv5 = findBestEquipmentUpgrades(
    [weakWeapon, strongWeapon, lockedMythicWeapon, armorLow, armorHigh],
    { weapon: starterWeapon },
    5
  );
  assert.equal(upgradesLv5.length, 2);
  const weaponUpg = upgradesLv5.find((u) => u.slot === 'weapon');
  const armorUpg = upgradesLv5.find((u) => u.slot === 'armor');
  assert.equal(weaponUpg?.item.id, 'strong_weapon');
  assert.equal(armorUpg?.item.id, 'armor_high');
  assert.ok((weaponUpg?.delta ?? 0) > 0);
  assert.equal(armorUpg?.currentScore, 0);
  assert.equal(armorUpg?.newScore, getEquipmentPowerScore(armorHigh));

  // Level 2: strongWeapon (req 3) and armorHigh (req 4) are locked, so only armorLow qualifies for empty slot
  const upgradesLv2 = findBestEquipmentUpgrades(
    [weakWeapon, strongWeapon, lockedMythicWeapon, armorLow, armorHigh],
    { weapon: starterWeapon },
    2
  );
  assert.equal(upgradesLv2.length, 1);
  assert.equal(upgradesLv2[0].slot, 'armor');
  assert.equal(upgradesLv2[0].item.id, 'armor_low');

  // Once best items are already equipped, returns empty array (button disabled)
  const noUpgrades = findBestEquipmentUpgrades(
    [starterWeapon, weakWeapon, armorLow, lockedMythicWeapon],
    { weapon: strongWeapon, armor: armorHigh },
    5
  );
  assert.equal(noUpgrades.length, 0);
});



