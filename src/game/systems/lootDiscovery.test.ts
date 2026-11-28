import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addUnseenItemId,
  createDefaultLootDiscoveryState,
  DROP_REMINDER_COOLDOWN_MS,
  EQUIP_REMINDER_COOLDOWN_MS,
  evaluateGearDropHint,
  evaluateGearPickupHint,
  getLootHintDurationMs,
  getLootToastDurationMs,
  getLootVisualProfile,
  LOOT_HINT_TEXTS,
  markEquipmentEquipped,
  pruneUnseenItemIds,
  pushLootToast,
  shouldShowRareLootToast,
} from './lootDiscovery';
import type { EquipmentItem } from '../types';

function makeItem(id: string, rarity: EquipmentItem['rarity']): EquipmentItem {
  return {
    id,
    name: `Item ${id}`,
    slot: 'weapon',
    rarity,
    requiredLevel: 1,
    upgradeLevel: 0,
    stats: { damage: 10 },
    sellValue: 25,
  };
}

test('first enemy equipment drop triggers exact discovery hint and does not spam on immediate subsequent drops', () => {
  const s0 = createDefaultLootDiscoveryState();
  const r1 = evaluateGearDropHint(s0, 1000, 'enemy');
  assert.ok(r1.hint);
  assert.equal(r1.hint.kind, 'first_drop');
  assert.equal(r1.hint.text, LOOT_HINT_TEXTS.firstDrop);
  assert.equal(r1.nextState.hasSeenFirstDropHint, true);

  // Immediate 2nd and 3rd drops should NOT spam
  const r2 = evaluateGearDropHint(r1.nextState, 5000, 'enemy');
  assert.equal(r2.hint, null);
  const r3 = evaluateGearDropHint(r2.nextState, 9000, 'enemy');
  assert.equal(r3.hint, null);

  // Non-enemy drop source should not trigger enemy drop hint
  const rOther = evaluateGearDropHint(s0, 1000, 'other');
  assert.equal(rOther.hint, null);
});

test('occasional drop reminder appears only after cooldown and multiple uncollected drops', () => {
  let state = createDefaultLootDiscoveryState();
  state = evaluateGearDropHint(state, 1000, 'enemy').nextState;
  state = evaluateGearDropHint(state, 10_000, 'enemy').nextState;
  state = evaluateGearDropHint(state, 20_000, 'enemy').nextState;

  // Cooldown passed + 3rd drop since reminder -> gentle reminder triggers
  const r = evaluateGearDropHint(state, 1000 + DROP_REMINDER_COOLDOWN_MS + 100, 'enemy');
  assert.ok(r.hint);
  assert.equal(r.hint.text, LOOT_HINT_TEXTS.firstDrop);
});

test('first pickup triggers exact inventory hint, suppresses after equipping, and paces occasional reminders', () => {
  const s0 = createDefaultLootDiscoveryState();
  const p1 = evaluateGearPickupHint(s0, 2000, false);
  assert.ok(p1.hint);
  assert.equal(p1.hint.kind, 'first_pickup');
  assert.equal(p1.hint.text, LOOT_HINT_TEXTS.firstPickup);
  assert.ok(p1.hint.durationMs >= 4000 && p1.hint.durationMs <= 8000);

  // Immediate subsequent pickups do not spam
  const p2 = evaluateGearPickupHint(p1.nextState, 6000, false);
  assert.equal(p2.hint, null);
  const p3 = evaluateGearPickupHint(p2.nextState, 10_000, false);
  assert.equal(p3.hint, null);

  // After cooldown + 3rd unequipped pickup -> occasional reminder appears
  const p4 = evaluateGearPickupHint(p3.nextState, 2000 + EQUIP_REMINDER_COOLDOWN_MS + 50, false);
  assert.ok(p4.hint);
  assert.equal(p4.hint.text, LOOT_HINT_TEXTS.firstPickup);

  // Once equipped, NO more educational hints ever trigger
  const equippedState = markEquipmentEquipped(p4.nextState);
  assert.equal(equippedState.hasEquippedAnyItem, true);
  const afterEquipDrop = evaluateGearDropHint(equippedState, 999_999, 'enemy');
  assert.equal(afterEquipDrop.hint, null);
  const afterEquipPickup = evaluateGearPickupHint(equippedState, 999_999, true);
  assert.equal(afterEquipPickup.hint, null);
});

test('rare or higher equipment triggers side loot toast, common/uncommon do not', () => {
  assert.equal(shouldShowRareLootToast('common'), false);
  assert.equal(shouldShowRareLootToast('uncommon'), false);
  assert.equal(shouldShowRareLootToast('rare'), true);
  assert.equal(shouldShowRareLootToast('epic'), true);
  assert.equal(shouldShowRareLootToast('legendary'), true);
  assert.equal(shouldShowRareLootToast('mythic'), true);

  assert.ok(getLootToastDurationMs('mythic') > getLootToastDurationMs('legendary'));
  assert.ok(getLootToastDurationMs('legendary') > getLootToastDurationMs('rare'));
  assert.ok(getLootHintDurationMs('first_drop') > 3000);
});

test('legendary and mythic drops have stronger visual profiles (pillar beam, outer rune ring, more sparks)', () => {
  const common = getLootVisualProfile('common');
  const rare = getLootVisualProfile('rare');
  const legendary = getLootVisualProfile('legendary');
  const mythic = getLootVisualProfile('mythic');

  assert.equal(common.hasPillarBeam, false);
  assert.equal(rare.hasPillarBeam, false);
  assert.equal(legendary.hasPillarBeam, true);
  assert.equal(mythic.hasPillarBeam, true);
  assert.equal(legendary.hasOuterRuneRing, true);
  assert.equal(mythic.hasOuterRuneRing, true);
  assert.ok(mythic.auraScale > legendary.auraScale);
  assert.ok(legendary.auraScale > rare.auraScale);
  assert.ok(rare.auraScale > common.auraScale);
  assert.ok(mythic.burstCount > legendary.burstCount);
  assert.ok(legendary.labelRange > common.labelRange);
});

test('unseen inventory IDs add without duplicates and prune removed items cleanly', () => {
  let ids: string[] = [];
  ids = addUnseenItemId(ids, 'item_1');
  ids = addUnseenItemId(ids, 'item_1');
  ids = addUnseenItemId(ids, 'item_2');
  assert.deepEqual(ids, ['item_1', 'item_2']);

  // If item_1 is equipped/sold, pruning keeps only still-present backpack items
  const pruned = pruneUnseenItemIds(ids, ['item_2', 'item_3']);
  assert.deepEqual(pruned, ['item_2']);
});

test('side loot toast queue caps max visible items and deduplicates by item id', () => {
  let queue = pushLootToast([], { id: 1, item: makeItem('a', 'rare'), durationMs: 4200 }, 3);
  queue = pushLootToast(queue, { id: 2, item: makeItem('b', 'epic'), durationMs: 4600 }, 3);
  queue = pushLootToast(queue, { id: 3, item: makeItem('c', 'legendary'), durationMs: 5400 }, 3);
  queue = pushLootToast(queue, { id: 4, item: makeItem('d', 'mythic'), durationMs: 6200 }, 3);
  assert.equal(queue.length, 3);
  assert.deepEqual(
    queue.map((t) => t.item.id),
    ['b', 'c', 'd']
  );
});
