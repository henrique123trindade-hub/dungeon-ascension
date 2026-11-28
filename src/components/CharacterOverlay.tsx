import { useEffect, useRef, useState } from 'react';
import { BALANCE_CONFIG } from '../game/data/balanceConfig';
import { CLASSES } from '../game/data/classes';
import { getSkillEvolutionTier, SKILL_LIST, SKILLS, SYNERGIES } from '../game/data/skills';
import { phaserBridge } from '../game/phaser/PhaserBridge';
import {
  EQUIPMENT_SLOT_LABELS,
  EQUIPMENT_SLOTS,
  findBestEquipmentUpgrades,
  getEquipmentPowerScore,
  getEquipmentUpgradeCost,
  RARITY_META,
} from '../game/systems/balance';
import type { EquipmentItem, RunHUDSnapshot, SkillId } from '../game/types';
import {
  AttributesIcon,
  EquipmentSlotIcon,
  GoldCoinIcon,
  InventoryIcon,
  SkillIcon,
  SkillsIcon,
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
  unseenItemIds?: string[];
  onViewedInventory?: () => void;
  onClose: () => void;
}

export function CharacterOverlay({
  hud,
  initialTab,
  unseenItemIds = [],
  onViewedInventory,
  onClose,
}: CharacterOverlayProps) {
  const [tab, setTab] = useState<'inventory' | 'skills' | 'stats'>(initialTab);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(hud.inventory[0]?.id ?? null);
  const [equipBestFeedback, setEquipBestFeedback] = useState<string | null>(null);
  const highlightedNewIdsRef = useRef<Set<string>>(new Set(unseenItemIds));

  useEffect(() => {
    if (tab === 'inventory') {
      onViewedInventory?.();
    }
  }, [tab, onViewedInventory]);

  useEffect(() => {
    if (!equipBestFeedback) return;
    const timer = window.setTimeout(() => setEquipBestFeedback(null), 2800);
    return () => window.clearTimeout(timer);
  }, [equipBestFeedback]);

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

  const bestUpgrades = findBestEquipmentUpgrades(hud.inventory, hud.equipped, hud.level);
  const totalBestDelta = bestUpgrades.reduce((acc, u) => acc + u.delta, 0);

  const ctrl = phaserBridge.getController();

  const handleEquipBest = () => {
    if (!ctrl || bestUpgrades.length === 0) return;
    const topUpgrade = bestUpgrades.reduce((best, cur) => (cur.delta > best.delta ? cur : best), bestUpgrades[0]);
    const equippedCount = ctrl.equipBestItems();
    if (equippedCount > 0) {
      setSelectedItemId(topUpgrade.item.id);
      const itemLabel = equippedCount === 1 ? '1 equipamento equipado' : `${equippedCount} equipamentos equipados`;
      setEquipBestFeedback(
        totalBestDelta > 0 ? `${itemLabel} (+${totalBestDelta} Poder)` : itemLabel
      );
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
            badge: `${hud.inventory.length}/32`,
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
                        <div className="text-[10px] uppercase tracking-[0.14em] text-[#9a9083]">
                          {EQUIPMENT_SLOT_LABELS[slot]}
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
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <RpgSectionLabel>Mochila</RpgSectionLabel>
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
              </div>
              {equipBestFeedback && (
                <div
                  role="status"
                  data-testid="equip-best-feedback"
                  className="mb-2.5 px-3 py-1.5 bg-[#12261c] border border-[#4ade80]/45 text-[11px] font-mono-num font-semibold text-[#86efac]"
                >
                  ◆ {equipBestFeedback}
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
                    const eqCurrent = hud.equipped[item.slot];
                    const delta = eqCurrent
                      ? getEquipmentPowerScore(item) - getEquipmentPowerScore(eqCurrent)
                      : getEquipmentPowerScore(item);
                    const isNewlyPicked = highlightedNewIdsRef.current.has(item.id);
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
                            <div className="flex items-center gap-1.5 shrink-0">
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
              <RpgPanel bezel="subtle" chamfer="md" className="h-full" innerClassName="p-5 flex flex-col justify-between">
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
                        className="font-display text-lg font-bold mt-1.5"
                        style={{ color: RARITY_META[selectedItem.rarity].color }}
                      >
                        {selectedItem.name} {selectedItem.upgradeLevel > 0 ? `+${selectedItem.upgradeLevel}` : ''}
                      </h4>
                      <div className="text-xs text-[#9a9083] mt-1 font-mono-num">
                        Nível necessário: {selectedItem.requiredLevel}{' '}
                        {hud.level < selectedItem.requiredLevel && (
                          <span className="text-[#f87171]">(Bloqueado)</span>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#c99a45]/25 space-y-1.5 text-sm font-mono-num">
                        {formatItemStats(selectedItem).map((line) => (
                          <div key={line} className="text-[#f2ead9]">
                            {line}
                          </div>
                        ))}
                      </div>

                      {selectedItem.specialEffect && (
                        <div className="mt-3 p-2.5 bg-[#23113a] border border-[#c084fc]/50 text-xs text-[#f3d4ff]">
                          ◆ {selectedItem.specialEffect.label}
                        </div>
                      )}

                      {compareEquipped && (
                        <div className="mt-4 pt-3 border-t border-[#c99a45]/25">
                          <div className="text-[11px] uppercase tracking-wider text-[#9a9083]">
                            Comparação com Equipado ({compareEquipped.name})
                          </div>
                          <div className="text-xs font-mono-num mt-1">
                            Diferença de Poder:{' '}
                            <span
                              className={
                                getEquipmentPowerScore(selectedItem) >= getEquipmentPowerScore(compareEquipped)
                                  ? 'text-[#4ade80] font-bold'
                                  : 'text-[#f87171] font-bold'
                              }
                            >
                              {getEquipmentPowerScore(selectedItem) - getEquipmentPowerScore(compareEquipped) >= 0
                                ? '+'
                                : ''}
                              {getEquipmentPowerScore(selectedItem) - getEquipmentPowerScore(compareEquipped)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#c99a45]/25 flex flex-col gap-2">
                      {isSelectedEquipped ? (
                        <RpgButton
                          variant="secondary"
                          size="sm"
                          fullWidth
                          onClick={() => ctrl?.unequipSlot(selectedItem.slot)}
                        >
                          Desequipar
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
                            onClick={() => ctrl?.sellItem(selectedItem.id)}
                          >
                            Vender (+{selectedItem.sellValue}g)
                          </RpgButton>
                          <RpgButton
                            variant="danger"
                            size="sm"
                            fullWidth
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
        )}

        {tab === 'skills' && (
          <div className="space-y-6">
            {/* Active Slot Mapping */}
            <div>
              <RpgSectionLabel className="mb-3">
                Barra de Habilidades Ativas (Q · E · R · F)
              </RpgSectionLabel>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {hud.activeSlots.map((slot) => (
                  <RpgPanel
                    key={slot.key}
                    bezel={slot.skillId ? 'subtle' : 'iron'}
                    chamfer="sm"
                    innerClassName="p-3 flex items-center gap-3"
                  >
                    <span className="font-mono-num text-sm font-bold text-[#f7de9c] w-7 text-center bg-[#0a0810] border border-[#c99a45]/45 py-1">
                      {slot.key}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#f7e7c1] truncate">{slot.name}</div>
                      <div className="text-xs text-[#9a9083]">
                        {slot.skillId ? `Nível ${slot.level}` : 'Espaço livre'}
                      </div>
                    </div>
                  </RpgPanel>
                ))}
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
                  return (
                    <RpgPanel
                      key={sk.id}
                      bezel={lv > 0 ? 'subtle' : 'iron'}
                      chamfer="sm"
                      className={lv > 0 ? '' : 'opacity-65'}
                      innerClassName="p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-9 h-9 bg-[#0b0912] border border-[#c99a45]/35 flex items-center justify-center shrink-0"
                            style={{ color: sk.color }}
                          >
                            <SkillIcon skillId={sk.id} className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-display text-sm font-bold text-[#f7e7c1]">{tier.name}</div>
                            <div className="text-[11px] text-[#9a9083]">
                              {sk.type === 'active' ? 'Ativa' : 'Passiva'} ·{' '}
                              {lv > 0 ? `Nível ${lv}/${sk.maxLevel}` : 'Bloqueada'}
                            </div>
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
                      innerClassName="p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-display font-bold text-sm"
                          style={{ color: active ? syn.color : '#9a9083' }}
                        >
                          {active ? syn.name : 'Combinação Desconhecida'}
                        </span>
                        <span
                          className={`text-[11px] font-mono-num font-bold ${
                            active ? 'text-[#d8b4fe]' : 'text-[#8c8294]'
                          }`}
                        >
                          {active ? 'ATIVA' : 'Inativa'}
                        </span>
                      </div>
                      <p className="text-xs text-[#cfc3b0] mt-1.5">
                        {active
                          ? syn.bonusText
                          : `Combine ${syn.requiresSkills.map((s) => SKILLS[s].name).join(' + ')} para despertar.`}
                      </p>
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
