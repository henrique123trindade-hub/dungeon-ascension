import { useEffect, useRef, useState } from 'react';
import { Coins, Lock, ShieldCheck, Star, Unlock } from 'lucide-react';
import { BALANCE_CONFIG } from '../game/data/balanceConfig';
import { CLASSES } from '../game/data/classes';
import { getSkillEvolutionTier, SKILL_LIST, SKILLS, SYNERGIES } from '../game/data/skills';
import {
  getSkillEvolutionProgressLabel,
  getSkillVisualGrade,
  isSkillPartOfActiveSynergy,
} from '../game/data/skillVisuals';
import { phaserBridge } from '../game/phaser/PhaserBridge';
import {
  EQUIPMENT_SLOT_LABELS,
  EQUIPMENT_SLOTS,
  findBestEquipmentUpgrades,
  getEquipmentPowerScore,
  getEquipmentUpgradeCost,
  RARITY_META,
} from '../game/systems/balance';
import {
  evaluateEquipmentAgainstEquipped,
  isEquipmentProtectedFromAutoSell,
  LOOT_FILTER_DESCRIPTIONS,
  MAX_INVENTORY_SIZE,
  partitionInferiorInventoryItems,
} from '../game/systems/equipmentManager';
import type { EquipmentItem, LootFilterMode, RunHUDSnapshot, SkillId } from '../game/types';
import {
  AttributesIcon,
  EquipmentSlotIcon,
  GoldCoinIcon,
  InventoryIcon,
  SkillIcon,
  SkillsIcon,
  SynergyIcon,
} from './Icons';
import {
  RpgButton,
  RpgModalShell,
  RpgPanel,
  RpgSectionLabel,
  RpgTabBar,
} from './ui/RpgPrimitives';

interface CharacterOverlayProps {
  hud: RunHUDSnapshot;
  initialTab: 'inventory' | 'skills' | 'stats';
  lootFilterMode: LootFilterMode;
  onChangeLootFilterMode: (mode: LootFilterMode) => void;
  unseenItemIds?: string[];
  onViewedInventory?: () => void;
  onClose: () => void;
}

export function CharacterOverlay({
  hud,
  initialTab,
  lootFilterMode,
  onChangeLootFilterMode,
  unseenItemIds = [],
  onViewedInventory,
  onClose,
}: CharacterOverlayProps) {
  const [tab, setTab] = useState<'inventory' | 'skills' | 'stats'>(initialTab);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(hud.inventory[0]?.id ?? null);
  const [inventoryFeedback, setInventoryFeedback] = useState<{ text: string; tone: 'emerald' | 'gold' } | null>(null);
  const lastManualFilterRef = useRef<'normal' | 'smart'>(
    lootFilterMode === 'smart' ? 'smart' : 'normal'
  );
  const highlightedNewIdsRef = useRef<Set<string>>(new Set(unseenItemIds));

  useEffect(() => {
    if (tab === 'inventory') {
      onViewedInventory?.();
    }
  }, [tab, onViewedInventory]);

  useEffect(() => {
    if (lootFilterMode === 'normal' || lootFilterMode === 'smart') {
      lastManualFilterRef.current = lootFilterMode;
    }
  }, [lootFilterMode]);

  useEffect(() => {
    if (!inventoryFeedback) return;
    const timer = window.setTimeout(() => setInventoryFeedback(null), 3200);
    return () => window.clearTimeout(timer);
  }, [inventoryFeedback]);

  const selectedItem: EquipmentItem | null =
    hud.inventory.find((i) => i.id === selectedItemId) ??
    Object.values(hud.equipped).find((i) => i?.id === selectedItemId) ??
    hud.inventory[0] ??
    Object.values(hud.equipped)[0] ??
    null;

  const isSelectedEquipped = Boolean(
    selectedItem && hud.equipped[selectedItem.slot]?.id === selectedItem.id
  );
  const compareEquipped =
    selectedItem && !isSelectedEquipped ? hud.equipped[selectedItem.slot] ?? null : null;
  const selectedEval =
    selectedItem && !isSelectedEquipped
      ? evaluateEquipmentAgainstEquipped(selectedItem, hud.equipped)
      : null;
  const isSelectedAutoSellProtected = selectedItem
    ? isEquipmentProtectedFromAutoSell(selectedItem, hud.equipped)
    : false;

  const bestUpgrades = findBestEquipmentUpgrades(hud.inventory, hud.equipped, hud.level);
  const totalBestDelta = bestUpgrades.reduce((acc, u) => acc + u.delta, 0);
  const inferiorPartition = partitionInferiorInventoryItems(hud.inventory, hud.equipped);
  const inferiorCount = inferiorPartition.sellable.length;
  const inferiorGold = inferiorPartition.totalGold;
  const isInventoryFull = hud.inventory.length >= MAX_INVENTORY_SIZE;
  const isAutoSellEnabled = lootFilterMode === 'auto_sell';

  const ctrl = phaserBridge.getController();

  const handleEquipBest = () => {
    if (!ctrl || bestUpgrades.length === 0) return;
    const topUpgrade = bestUpgrades.reduce((best, cur) => (cur.delta > best.delta ? cur : best), bestUpgrades[0]);
    const equippedCount = ctrl.equipBestItems();
    if (equippedCount > 0) {
      setSelectedItemId(topUpgrade.item.id);
      const itemLabel = equippedCount === 1 ? '1 equipamento equipado' : `${equippedCount} equipamentos equipados`;
      setInventoryFeedback({
        text: totalBestDelta > 0 ? `${itemLabel} (+${totalBestDelta} Poder)` : itemLabel,
        tone: 'emerald',
      });
    }
  };

  const handleSellInferior = () => {
    if (!ctrl || inferiorCount === 0) return;
    const result = ctrl.sellInferiorItems();
    if (result.count > 0) {
      const label =
        result.count === 1
          ? `1 item inferior vendido (+${result.gold} Ouro)`
          : `${result.count} itens inferiores vendidos (+${result.gold} Ouro)`;
      setInventoryFeedback({ text: label, tone: 'gold' });
    }
  };

  const handleToggleAutoSell = () => {
    if (isAutoSellEnabled) {
      onChangeLootFilterMode(lastManualFilterRef.current);
    } else {
      onChangeLootFilterMode('auto_sell');
    }
  };

  return (
    <RpgModalShell
      title={`${CLASSES[hud.classId].name} · Nível ${hud.level}`}
      subtitle={`Painel do Ascendente · Andar ${hud.floor}`}
      icon={<InventoryIcon className="w-6 h-6" />}
      ariaLabel="Painel do Personagem"
      maxWidthClass="max-w-5xl"
      heightClass="h-[88vh]"
      onClose={onClose}
      closeLabel="Retomar"
      headerRight={
        <div className="rpg-bezel-gold-subtle rpg-chamfer-xs p-[1px]">
          <div className="rpg-chamfer-xs bg-[#0d0a14] px-3 py-1.5 inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-[#facc15]">
            <GoldCoinIcon className="w-4 h-4" />
            <span>{hud.gold} Ouro</span>
          </div>
        </div>
      }
    >
      <RpgTabBar
        ariaLabel="Abas do Personagem"
        activeTab={tab}
        onSelect={setTab}
        tabs={[
          {
            id: 'inventory',
            label: 'Inventário',
            badge: `${hud.inventory.length}/${MAX_INVENTORY_SIZE}`,
            icon: <InventoryIcon className="w-4 h-4" />,
          },
          {
            id: 'skills',
            label: 'Habilidades',
            icon: <SkillsIcon className="w-4 h-4" />,
          },
          {
            id: 'stats',
            label: 'Atributos',
            icon: <AttributesIcon className="w-4 h-4" />,
          },
        ]}
      />

      {/* Content Body */}
      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6">
        {tab === 'inventory' && (
          <div className="space-y-4">
            {/* Compact Loot Filter & Auto-Sell Control Strip */}
            <RpgPanel bezel="subtle" chamfer="sm" innerClassName="px-3.5 py-2.5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#f7de9c]">
                      Filtro de Coleta & Venda Automática
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isAutoSellEnabled}
                      data-testid="inventory-autosell-toggle"
                      onClick={handleToggleAutoSell}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono-num font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                        isAutoSellEnabled
                          ? 'bg-[#3b290b] border-[#facc15]/80 text-[#fef08a]'
                          : 'bg-[#120e1b] border-white/15 text-[#a89e90] hover:text-[#f2ead9]'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>Venda Auto: {isAutoSellEnabled ? 'Ativa' : 'Inativa'}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <p className="text-[11px] text-[#a59b8c]">
                      {LOOT_FILTER_DESCRIPTIONS[lootFilterMode]}
                    </p>
                    {hud.autoSellSummary && hud.autoSellSummary.count > 0 && (
                      <span
                        data-testid="inventory-autosell-summary"
                        className="text-[10px] font-mono-num text-[#e6c982] bg-[#1a140b] border border-[#c99a45]/35 px-2 py-0.5 shrink-0"
                      >
                        Vendidos auto: {hud.autoSellSummary.count} · +{hud.autoSellSummary.gold}g
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5 shrink-0"
                  role="group"
                  aria-label="Modo do filtro de coleta"
                >
                  {(
                    [
                      ['normal', 'Normal'],
                      ['smart', 'Inteligente'],
                      ['auto_sell', 'Venda Auto'],
                    ] as Array<[LootFilterMode, string]>
                  ).map(([mode, label]) => (
                    <RpgButton
                      key={mode}
                      size="sm"
                      variant={mode === 'auto_sell' && lootFilterMode === mode ? 'gold' : 'secondary'}
                      active={lootFilterMode === mode}
                      onClick={() => onChangeLootFilterMode(mode)}
                      data-testid={`loot-filter-btn-${mode}`}
                    >
                      {label}
                    </RpgButton>
                  ))}
                </div>
              </div>
            </RpgPanel>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Equipped Slots */}
            <div className="lg:col-span-4 flex flex-col gap-2">
              <RpgSectionLabel className="mb-1">
                Equipados ({CLASSES[hud.classId].name})
              </RpgSectionLabel>
              {EQUIPMENT_SLOTS.map((slot) => {
                const eq = hud.equipped[slot];
                const meta = eq ? RARITY_META[eq.rarity] : null;
                const isSelected = Boolean(eq && selectedItem?.id === eq.id);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => eq && setSelectedItemId(eq.id)}
                    className={`w-full rpg-chamfer-sm p-[1.5px] text-left transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? 'rpg-bezel-arcane'
                        : eq
                          ? 'rpg-bezel-gold-subtle hover:rpg-bezel-gold'
                          : 'rpg-bezel-iron'
                    }`}
                  >
                    <div
                      className={`rpg-chamfer-sm p-2.5 flex items-center gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#3a1665] to-[#1a1228]'
                          : 'bg-gradient-to-b from-[#171321] to-[#100d17] hover:from-[#211a2f]'
                      }`}
                    >
                      <div
                        className="w-10 h-10 bg-[#0b0910] border border-[#c99a45]/40 flex items-center justify-center shrink-0"
                        style={{ color: meta ? meta.color : '#5b5367' }}
                      >
                        <EquipmentSlotIcon slot={slot} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-[10px] uppercase tracking-[0.14em] text-[#9a9083]">
                          <span>{EQUIPMENT_SLOT_LABELS[slot]}</span>
                          {eq && (eq.favorite || eq.protected) && (
                            <span className="inline-flex items-center gap-1 shrink-0">
                              {eq.favorite && <Star className="w-3 h-3 text-[#facc15] fill-[#facc15]" />}
                              {eq.protected && <Lock className="w-3 h-3 text-[#38bdf8]" />}
                            </span>
                          )}
                        </div>
                        {eq ? (
                          <div className="text-sm font-semibold truncate mt-0.5" style={{ color: meta!.color }}>
                            {eq.name} {eq.upgradeLevel > 0 ? `+${eq.upgradeLevel}` : ''}
                          </div>
                        ) : (
                          <div className="text-xs text-[#645c6c] mt-0.5">Espaço vazio</div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Backpack Grid */}
            <div className="lg:col-span-4 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <RpgSectionLabel>
                  Mochila{' '}
                  <span
                    data-testid="inventory-capacity-label"
                    className={`font-mono-num ml-1 ${isInventoryFull ? 'text-[#f87171]' : 'text-[#b7aa97]'}`}
                  >
                    ({hud.inventory.length}/{MAX_INVENTORY_SIZE})
                  </span>
                </RpgSectionLabel>
              </div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <RpgButton
                  variant={bestUpgrades.length > 0 ? 'gold' : 'secondary'}
                  size="sm"
                  disabled={bestUpgrades.length === 0}
                  icon={<AttributesIcon className="w-3.5 h-3.5" />}
                  onClick={handleEquipBest}
                  data-testid="equip-best-button"
                  title={
                    bestUpgrades.length > 0
                      ? `Equipar automaticamente ${bestUpgrades.length} melhoria${bestUpgrades.length > 1 ? 's' : ''}${totalBestDelta > 0 ? ` (+${totalBestDelta} Poder)` : ''}`
                      : 'Você já está usando os melhores equipamentos disponíveis para o seu nível'
                  }
                >
                  {bestUpgrades.length > 0 ? `Equipar Melhor (${bestUpgrades.length})` : 'Equipar Melhor'}
                </RpgButton>
                <RpgButton
                  variant={inferiorCount > 0 ? 'secondary' : 'ghost'}
                  size="sm"
                  disabled={inferiorCount === 0}
                  icon={<Coins className="w-3.5 h-3.5" />}
                  onClick={handleSellInferior}
                  data-testid="sell-inferior-button"
                  title={
                    inferiorCount > 0
                      ? `Vender ${inferiorCount} equipamento${inferiorCount > 1 ? 's' : ''} inferior${inferiorCount > 1 ? 'es' : ''} por +${inferiorGold} Ouro (preserva favoritos, protegidos e exclusivos)`
                      : 'Nenhum equipamento inferior desprotegido na mochila'
                  }
                >
                  {inferiorCount > 0
                    ? `Vender Inferiores (${inferiorCount} · +${inferiorGold}g)`
                    : 'Vender Inferiores'}
                </RpgButton>
              </div>
              {isInventoryFull && (
                <div
                  role="status"
                  data-testid="inventory-full-banner"
                  className="mb-2.5 px-3 py-1.5 bg-[#2a1116] border border-[#f87171]/55 text-[11px] font-medium text-[#fecaca]"
                >
                  Inventário cheio (32/32). Venda ou descarte equipamentos para liberar espaço.
                </div>
              )}
              {inventoryFeedback && (
                <div
                  role="status"
                  data-testid="equip-best-feedback"
                  className={`mb-2.5 px-3 py-1.5 text-[11px] font-mono-num font-semibold border ${
                    inventoryFeedback.tone === 'gold'
                      ? 'bg-[#261e0d] border-[#facc15]/50 text-[#fef08a]'
                      : 'bg-[#12261c] border-[#4ade80]/45 text-[#86efac]'
                  }`}
                >
                  ◆ {inventoryFeedback.text}
                </div>
              )}
              {hud.inventory.length === 0 ? (
                <RpgPanel bezel="iron" chamfer="sm" innerClassName="p-6 text-sm text-[#9a9083] leading-relaxed">
                  Nenhum item na mochila. Derrote inimigos, elites, chefes ou abra baús para obter equipamentos.
                </RpgPanel>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {hud.inventory.map((item) => {
                    const meta = RARITY_META[item.rarity];
                    const active = selectedItem?.id === item.id;
                    const evaluation = evaluateEquipmentAgainstEquipped(item, hud.equipped);
                    const delta = evaluation.delta;
                    const isNewlyPicked = highlightedNewIdsRef.current.has(item.id);
                    const protectedAuto = isEquipmentProtectedFromAutoSell(item, hud.equipped);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedItemId(item.id)}
                        className="rpg-chamfer-sm p-[1.5px] text-left transition-all duration-150 cursor-pointer"
                        style={{
                          background: active
                            ? 'linear-gradient(180deg, #fff0ba, #c084fc)'
                            : `linear-gradient(180deg, ${meta.border}, #2d253a)`,
                        }}
                      >
                        <div
                          className={`rpg-chamfer-sm p-3 h-full ${
                            active
                              ? 'bg-gradient-to-b from-[#34145c] to-[#180d29]'
                              : 'bg-gradient-to-b from-[#171321] to-[#100d17] hover:from-[#221a30]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            <span className="text-[#9a9083] uppercase tracking-wider truncate">
                              {EQUIPMENT_SLOT_LABELS[item.slot]}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {item.favorite && (
                                <Star
                                  className="w-3 h-3 text-[#facc15] fill-[#facc15]"
                                  aria-label="Favorito"
                                />
                              )}
                              {item.protected && (
                                <Lock className="w-3 h-3 text-[#38bdf8]" aria-label="Protegido" />
                              )}
                              {!item.favorite && !item.protected && protectedAuto && (
                                <ShieldCheck
                                  className="w-3 h-3 text-[#d8b4fe]"
                                  aria-label="Exclusivo"
                                />
                              )}
                              {isNewlyPicked && (
                                <span className="px-1 py-[1px] bg-[#3b1c0e] border border-[#f7de9c]/75 font-mono-num text-[9px] font-bold text-[#f7de9c] tracking-wider leading-none">
                                  NOVO
                                </span>
                              )}
                              <span
                                className={`font-mono-num font-bold ${
                                  delta > 0 ? 'text-[#4ade80]' : delta < 0 ? 'text-[#f87171]' : 'text-[#9a9083]'
                                }`}
                              >
                                {delta > 0 ? `+${delta}` : delta}
                              </span>
                            </div>
                          </div>
                          <div className="text-xs font-semibold truncate mt-1.5" style={{ color: meta.color }}>
                            {item.name}
                          </div>
                          <div className="text-[11px] font-mono-num text-[#9a9083] mt-1">
                            Nv.{item.requiredLevel} · {item.sellValue}g
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Inspector & Comparison */}
            <div className="lg:col-span-4">
              <RpgPanel bezel="subtle" chamfer="md" className="h-full" innerClassName="p-4 flex flex-col justify-between">
                {selectedItem ? (
                  <>
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className="text-xs font-mono-num font-bold uppercase tracking-wider"
                          style={{ color: RARITY_META[selectedItem.rarity].color }}
                        >
                          ◆ {RARITY_META[selectedItem.rarity].label} · {EQUIPMENT_SLOT_LABELS[selectedItem.slot]}
                        </span>
                        <span className="font-mono-num text-xs text-[#f7de9c]">
                          Poder {getEquipmentPowerScore(selectedItem)}
                        </span>
                      </div>
                      <h4
                        className="font-display text-base font-bold mt-1 leading-snug"
                        style={{ color: RARITY_META[selectedItem.rarity].color }}
                      >
                        {selectedItem.name} {selectedItem.upgradeLevel > 0 ? `+${selectedItem.upgradeLevel}` : ''}
                      </h4>
                      <div className="text-xs text-[#9a9083] mt-0.5 font-mono-num">
                        Nível necessário: {selectedItem.requiredLevel}{' '}
                        {hud.level < selectedItem.requiredLevel && (
                          <span className="text-[#f87171]">(Bloqueado)</span>
                        )}
                      </div>

                      <div className="mt-2.5 pt-2.5 border-t border-[#c99a45]/25 space-y-1 text-xs font-mono-num">
                        {formatItemStats(selectedItem).map((line) => (
                          <div key={line} className="text-[#f2ead9]">
                            {line}
                          </div>
                        ))}
                      </div>

                      {selectedItem.specialEffect && (
                        <div className="mt-2.5 p-2 bg-[#23113a] border border-[#c084fc]/50 text-xs text-[#f3d4ff]">
                          ◆ {selectedItem.specialEffect.label}
                        </div>
                      )}

                      {compareEquipped && selectedEval && (
                        <div className="mt-2.5 pt-2.5 border-t border-[#c99a45]/25">
                          <div className="text-[10px] uppercase tracking-wider text-[#9a9083] truncate">
                            Comparação com Equipado ({compareEquipped.name})
                          </div>
                          <div className="text-xs font-mono-num mt-1 flex items-center justify-between gap-2">
                            <span>
                              Diferença de Poder:{' '}
                              <span
                                className={
                                  selectedEval.delta >= 0
                                    ? 'text-[#4ade80] font-bold'
                                    : 'text-[#f87171] font-bold'
                                }
                              >
                                {selectedEval.delta >= 0 ? '+' : ''}
                                {selectedEval.delta}
                              </span>
                            </span>
                            <span
                              className={`text-[10px] uppercase tracking-wider font-bold ${
                                selectedEval.isInferior
                                  ? 'text-[#f87171]'
                                  : selectedEval.status === 'equal'
                                    ? 'text-[#b7aa97]'
                                    : 'text-[#4ade80]'
                              }`}
                            >
                              {selectedEval.isInferior
                                ? 'Inferior'
                                : selectedEval.status === 'equal'
                                  ? 'Equivalente'
                                  : 'Superior'}
                            </span>
                          </div>
                        </div>
                      )}

                      {isSelectedAutoSellProtected && (
                        <div className="mt-2.5 px-2.5 py-1 bg-[#131d2b] border border-[#38bdf8]/40 text-[11px] text-[#bae6fd] flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#38bdf8]" />
                          <span>
                            Protegido contra venda automática (
                            {isSelectedEquipped
                              ? 'Equipado'
                              : selectedItem.protected
                                ? 'Protegido'
                                : selectedItem.favorite
                                  ? 'Favorito'
                                  : selectedItem.exclusive
                                    ? 'Exclusivo'
                                    : 'Relíquia Mítica'}
                            )
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#c99a45]/25 flex flex-col gap-1.5">
                      {/* Favorite & Protect toggles */}
                      <div className="grid grid-cols-2 gap-2">
                        <RpgButton
                          variant={selectedItem.favorite ? 'gold' : 'ghost'}
                          size="sm"
                          fullWidth
                          icon={
                            <Star
                              className={`w-3.5 h-3.5 ${selectedItem.favorite ? 'fill-current' : ''}`}
                            />
                          }
                          onClick={() => ctrl?.toggleItemFavorite(selectedItem.id)}
                          data-testid="toggle-favorite-btn"
                        >
                          {selectedItem.favorite ? 'Favorito' : 'Favoritar'}
                        </RpgButton>
                        <RpgButton
                          variant={selectedItem.protected ? 'arcane' : 'ghost'}
                          size="sm"
                          fullWidth
                          icon={
                            selectedItem.protected ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )
                          }
                          onClick={() => ctrl?.toggleItemProtected(selectedItem.id)}
                          data-testid="toggle-protected-btn"
                        >
                          {selectedItem.protected ? 'Protegido' : 'Proteger'}
                        </RpgButton>
                      </div>

                      {isSelectedEquipped ? (
                        <RpgButton
                          variant="secondary"
                          size="sm"
                          fullWidth
                          disabled={isInventoryFull}
                          title={
                            isInventoryFull
                              ? 'Inventário cheio (32/32). Libere espaço para desequipar.'
                              : 'Mover equipamento para a mochila'
                          }
                          onClick={() => ctrl?.unequipSlot(selectedItem.slot)}
                        >
                          {isInventoryFull ? 'Mochila Cheia (32/32)' : 'Desequipar'}
                        </RpgButton>
                      ) : (
                        <RpgButton
                          variant="primary"
                          size="sm"
                          fullWidth
                          disabled={hud.level < selectedItem.requiredLevel}
                          onClick={() => ctrl?.equipItem(selectedItem.id)}
                        >
                          Equipar
                        </RpgButton>
                      )}

                      <RpgButton
                        variant="gold"
                        size="sm"
                        fullWidth
                        disabled={hud.gold < getEquipmentUpgradeCost(selectedItem) || selectedItem.upgradeLevel >= 15}
                        onClick={() => ctrl?.upgradeItem(selectedItem.id)}
                      >
                        {selectedItem.upgradeLevel >= 15
                          ? 'Aprimoramento Máximo'
                          : `Forjar (+${Math.round(BALANCE_CONFIG.player.equipUpgradeStep * 100)}%) · ${getEquipmentUpgradeCost(selectedItem)}g`}
                      </RpgButton>

                      {!isSelectedEquipped && (
                        <div className="grid grid-cols-2 gap-2">
                          <RpgButton
                            variant="secondary"
                            size="sm"
                            fullWidth
                            disabled={Boolean(selectedItem.protected)}
                            title={
                              selectedItem.protected
                                ? 'Item protegido. Desative a proteção para vender.'
                                : `Vender por ${selectedItem.sellValue} Ouro`
                            }
                            onClick={() => ctrl?.sellItem(selectedItem.id)}
                          >
                            Vender (+{selectedItem.sellValue}g)
                          </RpgButton>
                          <RpgButton
                            variant="danger"
                            size="sm"
                            fullWidth
                            disabled={Boolean(selectedItem.protected)}
                            title={
                              selectedItem.protected
                                ? 'Item protegido. Desative a proteção para descartar.'
                                : 'Descartar equipamento permanentemente'
                            }
                            onClick={() => ctrl?.discardItem(selectedItem.id)}
                          >
                            Descartar
                          </RpgButton>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-[#9a9083]">Selecione um equipamento para inspecionar.</div>
                )}
              </RpgPanel>
            </div>
            </div>
          </div>
        )}

        {tab === 'skills' && (
          <div className="space-y-6">
            {/* Active Slot Mapping */}
            <div>
              <RpgSectionLabel className="mb-3">
                Barra de Habilidades Ativas (Q · E · R · F)
              </RpgSectionLabel>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {hud.activeSlots.map((slot) => {
                  const empowered = Boolean(
                    slot.skillId && isSkillPartOfActiveSynergy(slot.skillId, hud.activeSynergies)
                  );
                  return (
                    <RpgPanel
                      key={slot.key}
                      bezel={slot.skillId ? 'subtle' : 'iron'}
                      chamfer="sm"
                      innerClassName="p-3 flex items-center gap-2.5"
                    >
                      <span className="font-mono-num text-xs font-bold text-[#f7de9c] w-6 text-center bg-[#0a0810] border border-[#c99a45]/45 py-1 shrink-0">
                        {slot.key}
                      </span>
                      {slot.skillId ? (
                        <SkillIcon
                          skillId={slot.skillId}
                          level={slot.level}
                          hasSynergy={empowered}
                          framed
                          ready
                          className="w-9 h-9"
                        />
                      ) : (
                        <span className="w-9 h-9 bg-[#0a0810] border border-white/10 flex items-center justify-center shrink-0">
                          <span className="w-1.5 h-1.5 rotate-45 bg-[#463e54]" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[#f7e7c1] truncate">
                          {slot.name}
                        </div>
                        <div className="text-[11px] text-[#9a9083]">
                          {slot.skillId ? `Nível ${slot.level}` : 'Espaço livre'}
                        </div>
                      </div>
                    </RpgPanel>
                  );
                })}
              </div>
            </div>

            {/* All Skills Grid */}
            <div>
              <RpgSectionLabel className="mb-3">Árvore e Evoluções de Habilidades</RpgSectionLabel>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {SKILL_LIST.filter(
                  (sk) => !sk.exclusiveToClass || sk.exclusiveToClass === hud.classId
                ).map((sk) => {
                  const lv = hud.skills[sk.id] ?? 0;
                  const tier = getSkillEvolutionTier(sk.id, Math.max(1, lv));
                  const empowered = isSkillPartOfActiveSynergy(sk.id, hud.activeSynergies);
                  const grade = getSkillVisualGrade({
                    skillId: sk.id,
                    level: Math.max(1, lv),
                    hasSynergy: empowered,
                  });
                  const stageLabel = lv > 0 ? getSkillEvolutionProgressLabel(sk.id, lv) : null;
                  return (
                    <RpgPanel
                      key={sk.id}
                      bezel={
                        lv > 0
                          ? grade === 'mythic' || empowered
                            ? 'arcane'
                            : grade === 'legendary'
                              ? 'gold'
                              : 'subtle'
                          : 'iron'
                      }
                      chamfer="sm"
                      className={lv > 0 ? '' : 'opacity-70'}
                      innerClassName="p-4"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <SkillIcon
                            skillId={sk.id}
                            level={Math.max(1, lv)}
                            hasSynergy={empowered}
                            framed
                            dimmed={lv === 0}
                            ready={lv > 0}
                            showTierPips={lv > 0}
                            className="w-12 h-12"
                          />
                          <div className="min-w-0">
                            <div className="font-display text-sm font-bold text-[#f7e7c1] truncate">
                              {tier.name}
                            </div>
                            <div className="text-[11px] text-[#9a9083]">
                              {sk.type === 'active' ? 'Ativa' : 'Passiva'} ·{' '}
                              {lv > 0 ? `Nível ${lv}/${sk.maxLevel}` : 'Bloqueada'}
                            </div>
                            {stageLabel && (
                              <div
                                className="text-[10px] font-mono-num font-semibold mt-0.5"
                                style={{
                                  color:
                                    grade === 'mythic'
                                      ? '#f5d0fe'
                                      : grade === 'legendary'
                                        ? '#fde047'
                                        : sk.color,
                                }}
                              >
                                {stageLabel}
                                {empowered ? ' · Sinergia' : ''}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-[#cfc3b0] mt-2.5 leading-relaxed">{sk.description}</p>
                      <div className="mt-2.5 text-[11px] text-[#9a9083]">
                        Evoluções: {sk.evolutions.map((e) => e.name).join(' → ')}
                      </div>
                      {lv > 0 && sk.type === 'active' && (
                        <div className="mt-3 flex items-center gap-1.5">
                          <span className="text-[11px] text-[#9a9083] mr-1">Equipar:</span>
                          {(['Q', 'E', 'R', 'F'] as const).map((k, idx) => (
                            <RpgButton
                              key={k}
                              size="sm"
                              variant="secondary"
                              active={hud.activeSlots[idx]?.skillId === sk.id}
                              onClick={() => ctrl?.assignSkillToSlot(sk.id as SkillId, idx)}
                            >
                              {k}
                            </RpgButton>
                          ))}
                        </div>
                      )}
                    </RpgPanel>
                  );
                })}
              </div>
            </div>

            {/* Secret Synergies */}
            <div>
              <RpgSectionLabel accent="arcane" className="mb-3">
                Combinações Secretas ({hud.activeSynergies.length}/{SYNERGIES.length} Ativas)
              </RpgSectionLabel>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {SYNERGIES.map((syn) => {
                  const active = hud.activeSynergies.includes(syn.id);
                  return (
                    <RpgPanel
                      key={syn.id}
                      bezel={active ? 'arcane' : 'iron'}
                      chamfer="sm"
                      innerClassName="p-4 flex items-start gap-3"
                    >
                      <SynergyIcon
                        synergyId={syn.id}
                        active={active}
                        framed
                        className="w-12 h-12"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-display font-bold text-sm truncate"
                            style={{ color: active ? syn.color : '#9a9083' }}
                          >
                            {active ? syn.name : 'Combinação Desconhecida'}
                          </span>
                          <span
                            className={`text-[11px] font-mono-num font-bold shrink-0 ${
                              active ? 'text-[#d8b4fe]' : 'text-[#8c8294]'
                            }`}
                          >
                            {active ? 'ATIVA' : 'Inativa'}
                          </span>
                        </div>
                        <p className="text-xs text-[#cfc3b0] mt-1">
                          {active
                            ? syn.bonusText
                            : `Combine ${syn.requiresSkills.map((s) => SKILLS[s].name).join(' + ')} para despertar.`}
                        </p>
                        <div className="mt-2 flex items-center gap-1.5">
                          {syn.requiresSkills.map((reqId, rIdx) => {
                            const owned = (hud.skills[reqId] ?? 0) >= 1;
                            return (
                              <span key={reqId} className="inline-flex items-center gap-1">
                                {rIdx > 0 && <span className="text-[10px] text-[#8c8294] mr-0.5">+</span>}
                                <SkillIcon
                                  skillId={reqId}
                                  framed
                                  dimmed={!owned}
                                  level={Math.max(1, hud.skills[reqId] ?? 1)}
                                  className="w-6 h-6"
                                />
                                <span
                                  className={`text-[10px] ${
                                    owned ? 'text-[#f2e8d4] font-semibold' : 'text-[#8c8294]'
                                  }`}
                                >
                                  {SKILLS[reqId].name}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </RpgPanel>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'stats' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <RpgPanel bezel="subtle" chamfer="md" innerClassName="p-5">
              <RpgSectionLabel className="pb-3 border-b border-[#c99a45]/25">
                Atributos de Combate
              </RpgSectionLabel>
              <div className="mt-3 space-y-2 text-sm font-mono-num">
                <AttrRow label="Dano de Ataque" value={`${hud.computedStats.damage}`} />
                <AttrRow label="Vida Máxima" value={`${hud.computedStats.maxHp}`} />
                <AttrRow label="Velocidade de Ataque" value={`${hud.computedStats.attackSpeed.toFixed(2)}/s`} />
                <AttrRow label="Chance Crítica" value={`${Math.round(hud.computedStats.critChance * 100)}%`} />
                <AttrRow label="Dano Crítico" value={`${Math.round(hud.computedStats.critDamage * 100)}%`} />
                <AttrRow
                  label="Armadura / Mitigação"
                  value={`${hud.computedStats.armor} (${Math.round(hud.computedStats.damageReduction * 100)}%)`}
                />
                <AttrRow label="Esquiva" value={`${Math.round(hud.computedStats.dodge * 100)}%`} />
                <AttrRow label="Roubo de Vida" value={`${Math.round(hud.computedStats.lifeSteal * 100)}%`} />
                <AttrRow label="Velocidade de Movimento" value={`${Math.round(hud.computedStats.moveSpeed)}`} />
                <AttrRow label="Redução de Recarga" value={`${Math.round(hud.computedStats.cooldownReduction * 100)}%`} />
                <AttrRow label="Projéteis / Perfuração" value={`${hud.computedStats.projectiles} / +${hud.computedStats.piercing}`} />
                <AttrRow label="Sorte" value={`${hud.computedStats.luck}`} />
              </div>
            </RpgPanel>

            <RpgPanel bezel="subtle" chamfer="md" innerClassName="p-5">
              <RpgSectionLabel accent="arcane" className="pb-3 border-b border-[#c99a45]/25">
                Estatísticas da Expedição
              </RpgSectionLabel>
              <div className="mt-3 space-y-2 text-sm font-mono-num">
                <AttrRow label="Classe / Título" value={hud.evolutionTitle} />
                <AttrRow label="Andar Atual" value={`${hud.floor} (${hud.biomeName})`} />
                <AttrRow label="Nível do Herói" value={`${hud.level}`} />
                <AttrRow label="Inimigos Abatidos" value={`${hud.kills}`} />
                <AttrRow label="Chefes Derrotados" value={`${hud.bossesKilled}`} />
                <AttrRow label="Tempo Decorrido" value={`${Math.floor(hud.elapsedSec / 60)}m ${hud.elapsedSec % 60}s`} />
                <AttrRow label="Multiplicador de Dano" value={`×${hud.computedStats.damageMult.toFixed(2)}`} />
                <AttrRow label="Multiplicador vs Chefes" value={`×${hud.computedStats.bossDamageMult.toFixed(2)}`} />
                <AttrRow label="Multiplicador de EXP" value={`×${hud.computedStats.xpMultiplier.toFixed(2)}`} />
                <AttrRow label="Multiplicador de Ouro" value={`×${hud.computedStats.goldMultiplier.toFixed(2)}`} />
              </div>
            </RpgPanel>
          </div>
        )}
      </div>
    </RpgModalShell>
  );
}

function AttrRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-white/5">
      <span className="text-[#a59b8c] font-sans">{label}</span>
      <span className="text-[#f7e7c1] font-semibold">{value}</span>
    </div>
  );
}

function formatItemStats(item: EquipmentItem): string[] {
  const upg = 1 + item.upgradeLevel * BALANCE_CONFIG.player.equipUpgradeStep;
  const s = item.stats;
  const lines: string[] = [];
  if (s.damage) lines.push(`+${Math.round(s.damage * upg)} Dano Base`);
  if (s.damagePct) lines.push(`+${Math.round(s.damagePct * upg * 100)}% Dano`);
  if (s.maxHp) lines.push(`+${Math.round(s.maxHp * upg)} Vida Máxima`);
  if (s.armor) lines.push(`+${Math.round(s.armor * upg)} Armadura`);
  if (s.attackSpeedPct) lines.push(`+${Math.round(s.attackSpeedPct * upg * 100)}% Vel. Ataque`);
  if (s.critChance) lines.push(`+${Math.round(s.critChance * 100)}% Chance Crítica`);
  if (s.critDamage) lines.push(`+${Math.round(s.critDamage * 100)}% Dano Crítico`);
  if (s.moveSpeedPct) lines.push(`+${Math.round(s.moveSpeedPct * 100)}% Velocidade`);
  if (s.lifeSteal) lines.push(`+${Math.round(s.lifeSteal * 100)}% Roubo de Vida`);
  if (s.dodge) lines.push(`+${Math.round(s.dodge * 100)}% Esquiva`);
  if (s.luck) lines.push(`+${Math.round(s.luck * upg)} Sorte`);
  if (s.cooldownReduction) lines.push(`-${Math.round(s.cooldownReduction * 100)}% Recarga`);
  if (s.xpGainPct) lines.push(`+${Math.round(s.xpGainPct * 100)}% Experiência`);
  return lines;
}
