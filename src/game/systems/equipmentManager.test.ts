import test from 'node:test';
import assert from 'node:assert/strict';
import type { EquipmentItem, EquipmentSlot } from '../types';
import {
  decideGroundPickupAction,
  evaluateEquipmentAgainstEquipped,
  InventoryFullWarningThrottler,
  isEquipmentProtectedFromAutoSell,
  MAX_INVENTORY_SIZE,
  partitionInferiorInventoryItems,
} from './equipmentManager';

function makeItem(overrides: Partial<EquipmentItem> & { id: string; slot?: EquipmentSlot }): EquipmentItem {
  return {
    id: overrides.id,
    name: overrides.name ?? `Item ${overrides.id}`,
    slot: overrides.slot ?? 'weapon',
    rarity: overrides.rarity ?? 'common',
    requiredLevel: overrides.requiredLevel ?? 1,
    upgradeLevel: overrides.upgradeLevel ?? 0,
    stats: overrides.stats ?? { damage: 10 },
    specialEffect: overrides.specialEffect,
    sellValue: overrides.sellValue ?? 25,
    favorite: overrides.favorite,
    protected: overrides.protected,
    exclusive: overrides.exclusive,
  };
}

test('comparison prioritizes real scaled attributes over rarity alone', () => {
  // Equipped epic with weak stats vs candidate rare with strong upgraded stats
  const equippedEpic = makeItem({
    id: 'eq_epic',
    slot: 'weapon',
    rarity: 'epic',
    requiredLevel: 5,
    stats: { damage: 12 },
  });
  const strongRare = makeItem({
    id: 'cand_rare',
    slot: 'weapon',
    rarity: 'rare',
    requiredLevel: 6,
    upgradeLevel: 2,
    stats: { damage: 30, damagePct: 0.12 },
  });

  const evalStrong = evaluateEquipmentAgainstEquipped(strongRare, { weapon: equippedEpic });
  assert.equal(evalStrong.status, 'superior');
  assert.equal(evalStrong.isInferior, false);
  assert.ok(evalStrong.delta > 0);

  // Reverse: high-rarity drop with worse real stats than a heavily upgraded rare is inferior
  const weakLegendary = makeItem({
    id: 'cand_leg_weak',
    slot: 'weapon',
    rarity: 'legendary',
    requiredLevel: 2,
    stats: { damage: 5 },
  });
  const evalWeak = evaluateEquipmentAgainstEquipped(weakLegendary, { weapon: strongRare });
  assert.equal(evalWeak.status, 'inferior');
  assert.equal(evalWeak.isInferior, true);
  assert.ok(evalWeak.delta < 0);
});

test('empty slot is never considered inferior across all loot filter modes', () => {
  const ring = makeItem({ id: 'ring_1', slot: 'ring', rarity: 'common', stats: { critChance: 0.02 } });
  const equipped = { weapon: makeItem({ id: 'w1', slot: 'weapon', stats: { damage: 100 } }) };

  for (const mode of ['normal', 'smart', 'auto_sell'] as const) {
    const decision = decideGroundPickupAction({
      item: ring,
      equipped,
      inventoryCount: 0,
      lootFilterMode: mode,
    });
    assert.equal(decision.action, 'collect', `mode ${mode} should collect empty-slot item`);
    assert.equal(decision.evaluation.status, 'empty_slot');
  }
});

test('protection strictly blocks auto-sell for equipped, favorite, protected, exclusive, and mythic items', () => {
  const strongWeapon = makeItem({ id: 'strong_w', slot: 'weapon', rarity: 'legendary', stats: { damage: 80 } });
  const equipped = { weapon: strongWeapon };

  const weakFavorite = makeItem({ id: 'fav', slot: 'weapon', stats: { damage: 5 }, favorite: true });
  const weakProtected = makeItem({ id: 'prot', slot: 'weapon', stats: { damage: 5 }, protected: true });
  const weakExclusive = makeItem({ id: 'excl', slot: 'weapon', stats: { damage: 5 }, exclusive: true });
  const weakMythic = makeItem({ id: 'myth', slot: 'weapon', rarity: 'mythic', stats: { damage: 5 } });

  assert.equal(isEquipmentProtectedFromAutoSell(strongWeapon, equipped), true);
  assert.equal(isEquipmentProtectedFromAutoSell(weakFavorite, equipped), true);
  assert.equal(isEquipmentProtectedFromAutoSell(weakProtected, equipped), true);
  assert.equal(isEquipmentProtectedFromAutoSell(weakExclusive, equipped), true);
  assert.equal(isEquipmentProtectedFromAutoSell(weakMythic, equipped), true);

  for (const protectedItem of [weakFavorite, weakProtected, weakExclusive, weakMythic]) {
    const decision = decideGroundPickupAction({
      item: protectedItem,
      equipped,
      inventoryCount: 5,
      lootFilterMode: 'auto_sell',
    });
    assert.equal(decision.action, 'collect', `protected item ${protectedItem.id} must never auto-sell`);
  }
});

test('inventory capacity limit of 32 blocks normal/relevant pickups and leaves them on ground', () => {
  assert.equal(MAX_INVENTORY_SIZE, 32);
  const equipped = { weapon: makeItem({ id: 'eq_w', slot: 'weapon', stats: { damage: 20 } }) };
  const upgradeWeapon = makeItem({ id: 'up_w', slot: 'weapon', stats: { damage: 50 }, sellValue: 90 });
  const inferiorWeapon = makeItem({ id: 'inf_w', slot: 'weapon', stats: { damage: 8 }, sellValue: 18 });

  // Normal mode at 32/32 -> stays on ground
  assert.equal(
    decideGroundPickupAction({
      item: inferiorWeapon,
      equipped,
      inventoryCount: 32,
      lootFilterMode: 'normal',
    }).action,
    'leave_inventory_full'
  );

  // Smart mode at 32/32 -> superior stays on ground (inventory full), inferior ignored by filter
  assert.equal(
    decideGroundPickupAction({
      item: upgradeWeapon,
      equipped,
      inventoryCount: 32,
      lootFilterMode: 'smart',
    }).action,
    'leave_inventory_full'
  );
  assert.equal(
    decideGroundPickupAction({
      item: inferiorWeapon,
      equipped,
      inventoryCount: 32,
      lootFilterMode: 'smart',
    }).action,
    'ignore_filtered'
  );

  // Auto-sell mode at 32/32 -> inferior item IS auto-sold even when inventory is full, superior stays on ground!
  const autoSellDecision = decideGroundPickupAction({
    item: inferiorWeapon,
    equipped,
    inventoryCount: 32,
    lootFilterMode: 'auto_sell',
  });
  assert.equal(autoSellDecision.action, 'auto_sell');
  if (autoSellDecision.action === 'auto_sell') {
    assert.equal(autoSellDecision.goldGained, 18);
  }

  assert.equal(
    decideGroundPickupAction({
      item: upgradeWeapon,
      equipped,
      inventoryCount: 32,
      lootFilterMode: 'auto_sell',
    }).action,
    'leave_inventory_full'
  );
});

test('smart filter collects equal or superior items and ignores inferior items', () => {
  const equipped = { weapon: makeItem({ id: 'eq_w', slot: 'weapon', rarity: 'rare', requiredLevel: 3, stats: { damage: 20 } }) };
  const equalItem = makeItem({ id: 'eq_same', slot: 'weapon', rarity: 'rare', requiredLevel: 3, stats: { damage: 20 } });
  const superiorItem = makeItem({ id: 'eq_sup', slot: 'weapon', rarity: 'uncommon', requiredLevel: 3, stats: { damage: 25 } });
  const inferiorItem = makeItem({ id: 'eq_inf', slot: 'weapon', rarity: 'epic', requiredLevel: 3, stats: { damage: 12 } });

  assert.equal(
    decideGroundPickupAction({ item: equalItem, equipped, inventoryCount: 2, lootFilterMode: 'smart' }).action,
    'collect'
  );
  assert.equal(
    decideGroundPickupAction({ item: superiorItem, equipped, inventoryCount: 2, lootFilterMode: 'smart' }).action,
    'collect'
  );
  assert.equal(
    decideGroundPickupAction({ item: inferiorItem, equipped, inventoryCount: 2, lootFilterMode: 'smart' }).action,
    'ignore_filtered'
  );
});

test('bulk sell partitions inferior items cleanly without losing, duplicating, or selling protected gear', () => {
  const equipped = {
    weapon: makeItem({ id: 'eq_w', slot: 'weapon', rarity: 'rare', stats: { damage: 30 } }),
    armor: makeItem({ id: 'eq_a', slot: 'armor', rarity: 'rare', stats: { maxHp: 120, armor: 15 } }),
  };

  const inventory: EquipmentItem[] = [
    makeItem({ id: 'inf_1', slot: 'weapon', stats: { damage: 10 }, sellValue: 22 }),
    makeItem({ id: 'inf_2', slot: 'armor', stats: { maxHp: 40, armor: 5 }, sellValue: 35 }),
    makeItem({ id: 'inf_fav', slot: 'weapon', stats: { damage: 8 }, sellValue: 20, favorite: true }),
    makeItem({ id: 'inf_prot', slot: 'armor', stats: { maxHp: 30 }, sellValue: 18, protected: true }),
    makeItem({ id: 'inf_excl', slot: 'weapon', stats: { damage: 8 }, sellValue: 50, exclusive: true }),
    makeItem({ id: 'sup_1', slot: 'weapon', stats: { damage: 45 }, sellValue: 80 }),
    makeItem({ id: 'empty_slot_ring', slot: 'ring', stats: { critChance: 0.02 }, sellValue: 15 }),
  ];

  const result = partitionInferiorInventoryItems(inventory, equipped);

  assert.deepEqual(
    result.sellable.map((i) => i.id),
    ['inf_1', 'inf_2']
  );
  assert.equal(result.totalGold, 57);
  assert.deepEqual(
    result.remaining.map((i) => i.id),
    ['inf_fav', 'inf_prot', 'inf_excl', 'sup_1', 'empty_slot_ring']
  );
  // Zero items lost or duplicated
  assert.equal(result.sellable.length + result.remaining.length, inventory.length);
});

test('InventoryFullWarningThrottler suppresses repeated warnings while standing over an item', () => {
  const throttler = new InventoryFullWarningThrottler(4000, 9000);

  assert.equal(throttler.shouldWarn('item_a', 1000), true);
  // Standing on same item 200ms later -> suppressed
  assert.equal(throttler.shouldWarn('item_a', 1200), false);
  // Stepping on different item 1s later -> still within global cooldown
  assert.equal(throttler.shouldWarn('item_b', 2000), false);
  // Different item after global cooldown (5.5s) -> allowed
  assert.equal(throttler.shouldWarn('item_b', 5500), true);
  // Original item still within per-item cooldown (6s - 1s = 5s < 9s) -> suppressed
  assert.equal(throttler.shouldWarn('item_a', 9600), false);
  // Original item after both global & per-item cooldown -> allowed
  assert.equal(throttler.shouldWarn('item_a', 10500), true);
});
