import { CLASSES, getVisibleClasses } from '../game/data/classes';
import { SKILLS } from '../game/data/skills';
import type { ClassId } from '../game/types';
import { ClassIcon, PlayIcon, SkillIcon } from './Icons';
import {
  RpgButton,
  RpgModalShell,
  RpgPanel,
  RpgSectionLabel,
  RpgStatPlate,
} from './ui/RpgPrimitives';

interface ClassSelectModalProps {
  selectedClass: ClassId;
  unlockedSecretClasses: ClassId[];
  adminUnlockAllClasses?: boolean;
  onSelectClass: (id: ClassId) => void;
  onStartWithClass: (id: ClassId) => void;
  onClose: () => void;
}

const ALL_SECRET_CLASS_IDS: ClassId[] = ['slatt', 'farid', 'baldasso'];

export function ClassSelectModal({
  selectedClass,
  unlockedSecretClasses,
  adminUnlockAllClasses = false,
  onSelectClass,
  onStartWithClass,
  onClose,
}: ClassSelectModalProps) {
  const effectiveUnlocked = adminUnlockAllClasses
    ? Array.from(new Set<ClassId>([...unlockedSecretClasses, ...ALL_SECRET_CLASS_IDS]))
    : unlockedSecretClasses;
  const visibleClasses = getVisibleClasses(effectiveUnlocked);
  const active =
    visibleClasses.find((cls) => cls.id === selectedClass) ?? visibleClasses[0] ?? CLASSES.warrior;

  return (
    <RpgModalShell
      title="Escolha sua Classe"
      subtitle="Ordens dos Ascendentes · Evoluções nos Níveis 25, 50 e 100"
      icon={<ClassIcon classId={active.id} className="w-6 h-6" />}
      ariaLabel="Seleção de Classe"
      maxWidthClass="max-w-5xl"
      onClose={onClose}
    >
      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Class selector column */}
        <div className="lg:col-span-5 flex flex-col gap-2.5">
          {visibleClasses.map((cls) => {
            const isSelected = cls.id === active.id;
            const isTempAdminUnlocked =
              Boolean(cls.secret) && adminUnlockAllClasses && !unlockedSecretClasses.includes(cls.id);
            return (
              <button
                key={cls.id}
                type="button"
                data-testid={`class-option-${cls.id}`}
                onClick={() => onSelectClass(cls.id)}
                className={`w-full rpg-chamfer-sm p-[1.5px] text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'rpg-bezel-arcane rpg-arcane-shadow'
                    : 'rpg-bezel-iron hover:rpg-bezel-gold-subtle'
                }`}
              >
                <div
                  className={`rpg-chamfer-sm p-3.5 flex items-center gap-3.5 transition-colors ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#3f166f] via-[#261242] to-[#150d24]'
                      : 'bg-gradient-to-b from-[#171321] to-[#100d17] hover:from-[#211a30]'
                  }`}
                >
                  <div
                    className="rpg-bezel-gold-subtle rpg-chamfer-xs p-[1px] shrink-0"
                  >
                    <div
                      className="rpg-chamfer-xs w-11 h-11 flex items-center justify-center bg-[#0c0913]"
                      style={{ color: cls.accentColor }}
                    >
                      <ClassIcon classId={cls.id} className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display font-bold text-base text-[#f7e7c1] flex items-center gap-2">
                        <span>{cls.name}</span>
                        {cls.secret && (
                          <span className="text-[10px] font-mono-num uppercase tracking-wider text-[#f7de9c] border border-[#c084fc]/60 bg-[#2d124c] px-1.5 py-0.5">
                            Secreta
                          </span>
                        )}
                        {isTempAdminUnlocked && (
                          <span className="text-[10px] font-mono-num uppercase tracking-wider text-[#fda4af] border border-[#f43f5e]/60 bg-[#2a1019] px-1.5 py-0.5">
                            Teste
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-[#9a9083] truncate">{cls.weaponName}</span>
                    </div>
                    <p className="text-xs text-[#b7aa97] mt-0.5">{cls.archetype}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Class detailed sheet */}
        <div className="lg:col-span-7">
          <RpgPanel bezel="subtle" chamfer="md" innerClassName="p-4 sm:p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3.5 pb-3 border-b border-[#c99a45]/25">
                <div className="rpg-bezel-gold rpg-chamfer-sm p-[1.5px] shrink-0">
                  <div
                    className="rpg-chamfer-sm w-12 h-12 flex items-center justify-center bg-[#0f0c17]"
                    style={{ color: active.accentColor }}
                  >
                    <ClassIcon classId={active.id} className="w-7 h-7" />
                  </div>
                </div>
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#f7de9c] tracking-wide uppercase">
                    {active.name}
                  </h3>
                  <p className="text-xs text-[#b7aa97] mt-0.5">
                    {active.archetype} · Arma Inicial: <strong className="text-[#f2ead9]">{active.weaponName}</strong>
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#ddd3c2] leading-relaxed mt-3">{active.description}</p>

              {/* Base Attributes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3.5">
                <RpgStatPlate label="Vida Base" value={`${active.baseStats.maxHp}`} />
                <RpgStatPlate label="Dano Base" value={`${active.baseStats.damage}`} />
                <RpgStatPlate label="Vel. Ataque" value={`${active.baseStats.attackSpeed.toFixed(2)}/s`} />
                <RpgStatPlate label="Crítico" value={`${Math.round(active.baseStats.critChance * 100)}%`} />
                <RpgStatPlate label="Dano Crítico" value={`${Math.round(active.baseStats.critDamage * 100)}%`} />
                <RpgStatPlate label="Armadura" value={`${active.baseStats.armor}`} />
                <RpgStatPlate label="Esquiva" value={`${Math.round(active.baseStats.dodge * 100)}%`} />
                <RpgStatPlate label="Velocidade" value={`${active.baseStats.moveSpeed}`} />
              </div>

              {/* Starting Skills */}
              <div className="mt-4">
                <RpgSectionLabel className="mb-2">Habilidades Iniciais</RpgSectionLabel>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {active.startingSkills.map((sid) => {
                    const sk = SKILLS[sid];
                    const spanFull = active.startingSkills.length % 2 === 1 && sk.type === 'passive';
                    return (
                      <RpgPanel
                        key={sid}
                        bezel="iron"
                        chamfer="xs"
                        className={spanFull ? 'sm:col-span-2' : ''}
                        innerClassName="p-2.5 flex items-start gap-2.5"
                      >
                        <SkillIcon
                          skillId={sid}
                          framed
                          level={1}
                          className="w-10 h-10 mt-0.5"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs sm:text-sm font-semibold text-[#f7e7c1] truncate">
                              {sk.name}
                            </span>
                            <span className="text-[10px] font-mono-num uppercase tracking-wider text-[#9c9184] shrink-0">
                              {sk.type === 'active' ? 'Ativa' : 'Passiva'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#a59b8c] mt-0.5 leading-snug">{sk.description}</div>
                        </div>
                      </RpgPanel>
                    );
                  })}
                </div>
              </div>

              {/* Class Evolution Path */}
              <div className="mt-4">
                <RpgSectionLabel accent="arcane" className="mb-2">
                  Evoluções de Classe
                </RpgSectionLabel>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {active.evolutions.map((evo) => (
                    <RpgPanel key={evo.level} bezel="subtle" chamfer="xs" innerClassName="p-2.5">
                      <div className="text-[10px] font-mono-num text-[#d8b4fe]">Nível {evo.level}</div>
                      <div className="font-display text-xs sm:text-sm font-bold text-[#f7de9c] mt-0.5">{evo.title}</div>
                      <div className="text-[11px] text-[#a59b8c] mt-0.5 leading-snug">{evo.bonusDesc}</div>
                    </RpgPanel>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#c99a45]/25 flex flex-wrap items-center justify-end gap-3">
              <RpgButton variant="ghost" size="md" onClick={onClose}>
                Confirmar e Voltar
              </RpgButton>
              <RpgButton
                variant="primary"
                size="md"
                icon={<PlayIcon className="w-3.5 h-3.5" />}
                onClick={() => onStartWithClass(active.id)}
              >
                Jogar como {active.name}
              </RpgButton>
            </div>
          </RpgPanel>
        </div>
      </div>
    </RpgModalShell>
  );
}
