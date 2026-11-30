import type { EquipmentItem, EquipmentSlot, LootFilterMode } from '../types';
import { getEquipmentPowerScore, RARITY_ORDER } from './balance';

export const MAX_INVENTORY_SIZE = 32;

export const INVENTORY_FULL_WARNING_MESSAGE =
  'Inventário cheio! Venda ou descarte equipamentos para liberar espaço.';

export const LOOT_FILTER_LABELS: Record<LootFilterMode, string> = {
  normal: 'Coleta Normal',
  smart: 'Coleta Inteligente',
  auto_sell: 'Venda Automática',
};

export const LOOT_FILTER_DESCRIPTIONS: Record<LootFilterMode, string> = {
  normal: 'Coleta todos os equipamentos enquanto houver espaço na mochila (até 32 itens).',
  smart: 'Coleta apenas equipamentos iguais ou superiores aos equipados (compara atributos reais).',
  auto_sell: 'Coleta itens relevantes e vende automaticamente equipamentos inferiores por ouro.',
};

export type EquipmentComparisonStatus = 'empty_slot' | 'superior' | 'equal' | 'inferior';

export interface EquipmentEvaluation {
  status: EquipmentComparisonStatus;
  isInferior: boolean;
  candidateScore: number;
  equippedScore: number;
  delta: number;
  rarityDiff: number;
  levelDiff: number;
}

export type GroundPickupDecision =
  | { action: 'collect'; evaluation: EquipmentEvaluation }
  | { action: 'auto_sell'; goldGained: number; evaluation: EquipmentEvaluation }
  | { action: 'ignore_filtered'; evaluation: EquipmentEvaluation }
  | { action: 'leave_inventory_full'; evaluation: EquipmentEvaluation };

export function normalizeLootFilterMode(value: unknown): LootFilterMode {
  if (value === 'smart' || value === 'auto_sell' || value === 'normal') {
    return value;
  }
  return 'normal';
}

/**
 * Returns true if the equipment item MUST NEVER be auto-sold (neither on pickup
 * nor via bulk "Sell All Inferior"). Protects:
 * - Currently equipped items
 * - Player-favorited items
 * - Player-protected/locked items
 * - Exclusive items (and pinnacle Mythic relics)
 */
export function isEquipmentProtectedFromAutoSell(
  item: EquipmentItem,
  equipped: Partial<Record<EquipmentSlot, EquipmentItem>>
): boolean {
  if (item.favorite || item.protected || item.exclusive) {
    return true;
  }
  if (item.rarity === 'mythic') {
    return true;
  }
  for (const eq of Object.values(equipped)) {
    if (eq && eq.id === item.id) {
      return true;
    }
  }
  return false;
}

/**
 * Compares a candidate equipment item against the currently equipped item
 * in the same slot, prioritizing real scaled attributes (via getEquipmentPowerScore)
 * and using rarity, upgrade level, and required level as secondary tie-breakers.
 *
 * If the player has nothing equipped in that slot, returns `empty_slot` (`isInferior: false`).
 */
export function evaluateEquipmentAgainstEquipped(
  candidate: EquipmentItem,
  equipped: Partial<Record<EquipmentSlot, EquipmentItem>>
): EquipmentEvaluation {
  const current = equipped[candidate.slot];
  const candidateScore = getEquipmentPowerScore(candidate);

  if (!current) {
    return {
      status: 'empty_slot',
      isInferior: false,
      candidateScore,
      equippedScore: 0,
      delta: candidateScore,
      rarityDiff: RARITY_ORDER.indexOf(candidate.rarity),
      levelDiff: candidate.requiredLevel,
    };
  }

  const equippedScore = getEquipmentPowerScore(current);
  const delta = candidateScore - equippedScore;
  const rarityDiff = RARITY_ORDER.indexOf(candidate.rarity) - RARITY_ORDER.indexOf(current.rarity);
  const upgradeDiff = candidate.upgradeLevel - current.upgradeLevel;
  const levelDiff = candidate.requiredLevel - current.requiredLevel;

  if (delta > 0) {
    return {
      status: 'superior',
      isInferior: false,
      candidateScore,
      equippedScore,
      delta,
      rarityDiff,
      levelDiff,
    };
  }

  if (delta < 0) {
    return {
      status: 'inferior',
      isInferior: true,
      candidateScore,
      equippedScore,
      delta,
      rarityDiff,
      levelDiff,
    };
  }

  // Exact attribute score tie -> resolve cleanly by rarity, upgrade level, then required level
  if (rarityDiff > 0 || (rarityDiff === 0 && (upgradeDiff > 0 || (upgradeDiff === 0 && levelDiff > 0)))) {
    return {
      status: 'superior',
      isInferior: false,
      candidateScore,
      equippedScore,
      delta,
      rarityDiff,
      levelDiff,
    };
  }

  if (rarityDiff < 0 || (rarityDiff === 0 && (upgradeDiff < 0 || (upgradeDiff === 0 && levelDiff < 0)))) {
    return {
      status: 'inferior',
      isInferior: true,
      candidateScore,
      equippedScore,
      delta,
      rarityDiff,
      levelDiff,
    };
  }

  return {
    status: 'equal',
    isInferior: false,
    candidateScore,
    equippedScore,
    delta: 0,
    rarityDiff: 0,
    levelDiff: 0,
  };
}

/**
 * Decides what happens when the player touches a ground equipment pickup
 * given the active LootFilterMode, equipped gear, and 32-item inventory cap.
 */
export function decideGroundPickupAction(params: {
  item: EquipmentItem;
  equipped: Partial<Record<EquipmentSlot, EquipmentItem>>;
  inventoryCount: number;
  lootFilterMode: LootFilterMode;
  maxInventorySize?: number;
}): GroundPickupDecision {
  const maxSize = params.maxInventorySize ?? MAX_INVENTORY_SIZE;
  const evaluation = evaluateEquipmentAgainstEquipped(params.item, params.equipped);
  const isProtected = isEquipmentProtectedFromAutoSell(params.item, params.equipped);
  const hasSpace = params.inventoryCount < maxSize;

  if (params.lootFilterMode === 'auto_sell') {
    if (evaluation.isInferior && !isProtected) {
      return {
        action: 'auto_sell',
        goldGained: Math.max(0, Math.round(params.item.sellValue)),
        evaluation,
      };
    }
    return hasSpace
      ? { action: 'collect', evaluation }
      : { action: 'leave_inventory_full', evaluation };
  }

  if (params.lootFilterMode === 'smart') {
    if (evaluation.isInferior && !isProtected) {
      return { action: 'ignore_filtered', evaluation };
    }
    return hasSpace
      ? { action: 'collect', evaluation }
      : { action: 'leave_inventory_full', evaluation };
  }

  // Normal collection mode
  return hasSpace
    ? { action: 'collect', evaluation }
    : { action: 'leave_inventory_full', evaluation };
}

export interface BulkSellResult {
  sellable: EquipmentItem[];
  remaining: EquipmentItem[];
  totalGold: number;
}

/**
 * Identifies all unprotected inferior items in the player's inventory compared
 * to currently equipped gear, returning both the items to sell and the remaining
 * inventory without mutating inputs or losing/duplicating items.
 */
export function partitionInferiorInventoryItems(
  inventory: EquipmentItem[],
  equipped: Partial<Record<EquipmentSlot, EquipmentItem>>
): BulkSellResult {
  const sellable: EquipmentItem[] = [];
  const remaining: EquipmentItem[] = [];
  let totalGold = 0;

  for (const item of inventory) {
    if (isEquipmentProtectedFromAutoSell(item, equipped)) {
      remaining.push(item);
      continue;
    }
    const evaluation = evaluateEquipmentAgainstEquipped(item, equipped);
    if (evaluation.isInferior) {
      sellable.push(item);
      totalGold += Math.max(0, Math.round(item.sellValue));
    } else {
      remaining.push(item);
    }
  }

  return { sellable, remaining, totalGold };
}

/**
 * Prevents spamming the "Inventory full" warning while the player stands over
 * or walks repeatedly past uncollected ground equipment.
 */
export class InventoryFullWarningThrottler {
  private lastGlobalWarnMs = -Infinity;
  private lastPickupWarnMs = new Map<string, number>();

  constructor(
    private readonly globalCooldownMs = 4500,
    private readonly perItemCooldownMs = 9000
  ) {}

  public shouldWarn(itemId: string, nowMs: number): boolean {
    if (nowMs - this.lastGlobalWarnMs < this.globalCooldownMs) {
      return false;
    }
    const lastForItem = this.lastPickupWarnMs.get(itemId);
    if (lastForItem !== undefined && nowMs - lastForItem < this.perItemCooldownMs) {
      return false;
    }
    this.lastGlobalWarnMs = nowMs;
    this.lastPickupWarnMs.set(itemId, nowMs);
    if (this.lastPickupWarnMs.size > 64) {
      // Prune stale entries to keep memory bounded
      for (const [k, ts] of this.lastPickupWarnMs) {
        if (nowMs - ts > this.perItemCooldownMs * 2) {
          this.lastPickupWarnMs.delete(k);
        }
      }
    }
    return true;
  }

  public reset(): void {
    this.lastGlobalWarnMs = -Infinity;
    this.lastPickupWarnMs.clear();
  }
}
