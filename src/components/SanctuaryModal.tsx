import { useState } from 'react';
import { getPermanentUpgradeCost, PERMANENT_UPGRADES } from '../game/data/achievements';
import { getAscensionMultiplier } from '../game/systems/balance';
import { canPerformAscension, getAscensionRequirementFloor } from '../game/systems/saveManager';
import type { PermanentUpgrades, SaveData } from '../game/types';
import { CloseIcon, CrystalIcon, ShopIcon, SparkleRuneIcon } from './Icons';
import { RpgButton, RpgPanel, RpgSectionLabel } from './ui/RpgPrimitives';

interface SanctuaryModalProps {
  save: SaveData;
  onBuyUpgrade: (key: keyof PermanentUpgrades) => void;
  onAscend: () => void;
  onClose: () => void;
}

export function SanctuaryModal({ save, onBuyUpgrade, onAscend, onClose }: SanctuaryModalProps) {
  const [confirmAscend, setConfirmAscend] = useState(false);
  const reqFloor = getAscensionRequirementFloor(save.ascensionLevel);
  const canAscend = canPerformAscension(save);
  const curAscBonus = getAscensionMultiplier(save.ascensionLevel);
  const nextAscBonus = getAscensionMultiplier(save.ascensionLevel + 1);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040307]/86 p-3 sm:p-6">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rpg-panel-shadow animate-modal-enter">
        <div className="rpg-bezel-gold rpg-chamfer-lg p-[2px] flex flex-col max-h-full overflow-hidden">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Santuário de Progressão Permanente"
            className="rpg-stone-surface rpg-chamfer-lg flex flex-col max-h-full overflow-hidden"
          >
            {/* Atmospheric Sanctuary Header Banner */}
            <div className="relative h-28 sm:h-32 shrink-0 overflow-hidden border-b border-[#c99a45]/45">
              <img
                src="/src/assets/images/sanctuary_bg_1795609213765.jpg"
                alt="Altar de cristais do Santuário"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,8,16,0.45) 0%, rgba(12,9,20,0.92) 100%)',
                }}
              />
              <div className="absolute inset-0 px-5 sm:px-6 py-4 flex items-end justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="rpg-bezel-gold rpg-chamfer-sm p-[1.5px] shrink-0">
                    <div className="rpg-chamfer-sm w-12 h-12 bg-[#120d1b] flex items-center justify-center">
                      <ShopIcon className="w-7 h-7" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-num text-[#d8b4fe] uppercase tracking-[0.2em]">
                      ◆ Progressão Permanente · Ascensão {save.ascensionLevel}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f7e7c1] uppercase tracking-[0.08em] mt-0.5 truncate">
                      Santuário dos Cristais
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="rpg-bezel-arcane rpg-chamfer-xs p-[1px]">
                    <div className="rpg-chamfer-xs bg-[#120b1f] px-3 py-1.5 text-right font-mono-num">
                      <div className="text-[10px] uppercase tracking-wider text-[#b7aa97]">Cristais</div>
                      <div className="text-base font-bold text-[#e9d5ff] inline-flex items-center gap-1.5">
                        <CrystalIcon className="w-4 h-4" />
                        {save.crystals}
                      </div>
                    </div>
                  </div>
                  <RpgButton
                    variant="ghost"
                    size="sm"
                    onClick={onClose}
                    icon={<CloseIcon className="w-3.5 h-3.5" />}
                  >
                    Fechar
                  </RpgButton>
                </div>
              </div>
            </div>

            {/* Upgrades + Ascension Body */}
            <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-5">
              <RpgSectionLabel>Melhorias Permanentes do Núcleo</RpgSectionLabel>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PERMANENT_UPGRADES.map((upg) => {
                  const lv = save.permanentUpgrades[upg.key];
                  const isMax = lv >= upg.maxLevel;
                  const cost = getPermanentUpgradeCost(upg, lv);
                  const canAfford = save.crystals >= cost && !isMax;

                  return (
                    <RpgPanel
                      key={upg.key}
                      bezel={canAfford ? 'subtle' : 'iron'}
                      chamfer="sm"
                      innerClassName="p-4 flex flex-col justify-between gap-3 h-full"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display font-bold text-sm sm:text-base text-[#f7de9c]">
                            {upg.name}
                          </h3>
                          <span className="font-mono-num text-xs font-bold text-[#d8b4fe]">
                            Nv.{lv}/{upg.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs text-[#b7aa97] mt-1.5 leading-relaxed">{upg.description}</p>
                        <div className="text-xs font-mono-num text-[#4ade80] font-semibold mt-2">
                          {upg.bonusPerLevelLabel}
                        </div>
                      </div>

                      <RpgButton
                        variant="arcane"
                        size="sm"
                        fullWidth
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(upg.key)}
                        icon={!isMax ? <CrystalIcon className="w-3.5 h-3.5" /> : undefined}
                      >
                        {isMax ? 'Nível Máximo' : `${cost} Cristais`}
                      </RpgButton>
                    </RpgPanel>
                  );
                })}
              </div>

              {/* Ascension (Rebirth) Panel */}
              <RpgPanel
                bezel="arcane"
                chamfer="md"
                innerClassName="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="max-w-2xl">
                  <div className="text-xs font-mono-num text-[#f7de9c] uppercase tracking-[0.18em] flex items-center gap-1.5">
                    <SparkleRuneIcon className="w-4 h-4" />
                    <span>Sistema de Renascimento · Ascensão Atual: {save.ascensionLevel}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#faf5eb] mt-1 uppercase tracking-wide">
                    Ritual de Ascensão
                  </h3>
                  <p className="text-sm text-[#cfc3b0] mt-1.5 leading-relaxed">
                    Reinicia os níveis de melhoria do Santuário em troca de um salto permanente de poder global, sorte mítica e ganho de cristais.
                    Bônus atual:{' '}
                    <span className="font-mono-num text-[#f7de9c] font-semibold">
                      ×{curAscBonus.powerMult.toFixed(1)} Poder
                    </span>{' '}
                    ·{' '}
                    <span className="font-mono-num text-[#d8b4fe] font-semibold">
                      ×{curAscBonus.crystalXpMult.toFixed(1)} EXP/Cristais
                    </span>
                    . Próximo nível:{' '}
                    <span className="font-mono-num text-[#4ade80] font-semibold">
                      ×{nextAscBonus.powerMult.toFixed(1)} Poder
                    </span>{' '}
                    e{' '}
                    <span className="font-mono-num text-[#4ade80] font-semibold">
                      +{120 + save.ascensionLevel * 80} Cristais imediatos
                    </span>
                    .
                  </p>
                  {!canAscend && (
                    <p className="text-xs font-mono-num text-[#fca5a5] mt-2">
                      Requisito: alcançar o Andar {reqFloor} (Melhor atual: Andar {save.bestFloor}).
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  {!confirmAscend ? (
                    <RpgButton
                      variant="gold"
                      size="md"
                      locked={!canAscend}
                      onClick={() => setConfirmAscend(true)}
                      icon={<SparkleRuneIcon className="w-4 h-4" />}
                    >
                      Realizar Ascensão
                    </RpgButton>
                  ) : (
                    <div className="flex items-center gap-2">
                      <RpgButton variant="ghost" size="sm" onClick={() => setConfirmAscend(false)}>
                        Cancelar
                      </RpgButton>
                      <RpgButton
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setConfirmAscend(false);
                          onAscend();
                        }}
                      >
                        Confirmar Ascensão
                      </RpgButton>
                    </div>
                  )}
                </div>
              </RpgPanel>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
