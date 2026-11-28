import { useState } from 'react';
import { ACHIEVEMENTS } from '../game/data/achievements';
import { BOSSES } from '../game/data/bosses';
import { CLASSES } from '../game/data/classes';
import { ENEMY_LIST } from '../game/data/enemies';
import type { SaveData } from '../game/types';
import {
  AchievementsIcon,
  CheckIcon,
  CrystalIcon,
  LeaderboardIcon,
  SkullBossIcon,
  StoryIcon,
} from './Icons';
import {
  RpgButton,
  RpgModalShell,
  RpgPanel,
  RpgSectionLabel,
  RpgStatPlate,
  RpgTabBar,
  type RpgTabItem,
} from './ui/RpgPrimitives';

interface CodexModalProps {
  save: SaveData;
  onClaimAchievement: (achievementId: string) => void;
  onClose: () => void;
}

type CodexTabId = 'bestiary' | 'achievements' | 'records';

export function CodexModal({ save, onClaimAchievement, onClose }: CodexModalProps) {
  const [tab, setTab] = useState<CodexTabId>('bestiary');

  const claimableCount = ACHIEVEMENTS.filter(
    (ach) => ach.check(save).done && !save.claimedAchievements.includes(ach.id)
  ).length;

  const tabs: Array<RpgTabItem<CodexTabId>> = [
    {
      id: 'bestiary',
      label: 'Bestiário',
      icon: <SkullBossIcon className="w-4 h-4" />,
    },
    {
      id: 'achievements',
      label: 'Conquistas',
      icon: <AchievementsIcon className="w-4 h-4" />,
      badge: `${save.unlockedAchievements.length}/${ACHIEVEMENTS.length}`,
    },
    {
      id: 'records',
      label: 'Histórico de Recordes',
      icon: <LeaderboardIcon className="w-4 h-4" />,
      badge: save.records.length > 0 ? save.records.length : undefined,
    },
  ];

  return (
    <RpgModalShell
      title="Códice da Masmorra"
      subtitle="Bestiário · Conquistas · Recordes"
      icon={<StoryIcon className="w-6 h-6" />}
      ariaLabel="Códice da Masmorra"
      maxWidthClass="max-w-5xl"
      heightClass="h-[86vh]"
      headerRight={
        claimableCount > 0 ? (
          <div className="rpg-bezel-gold rpg-chamfer-xs p-[1px]">
            <div className="rpg-chamfer-xs bg-[#261433] px-3 py-1.5 flex items-center gap-1.5 text-xs font-mono-num text-[#f7de9c]">
              <CrystalIcon className="w-3.5 h-3.5" />
              <span>{claimableCount} para resgatar</span>
            </div>
          </div>
        ) : undefined
      }
      onClose={onClose}
    >
      <RpgTabBar
        tabs={tabs}
        activeTab={tab}
        onSelect={setTab}
        ariaLabel="Seções do Códice da Masmorra"
      />

      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6">
        {tab === 'bestiary' && (
          <div className="space-y-6">
            <div>
              <RpgSectionLabel className="mb-3">Criaturas da Masmorra</RpgSectionLabel>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ENEMY_LIST.map((en) => {
                  const kills = save.bestiaryKills[en.id] ?? 0;
                  return (
                    <RpgPanel
                      key={en.id}
                      bezel={kills > 0 ? 'subtle' : 'iron'}
                      chamfer="sm"
                      innerClassName="p-4"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-bold text-base text-[#f7e7c1]">
                          {en.name}
                        </span>
                        <span className="font-mono-num text-xs text-[#e5bd6c] tabular-nums">
                          Abates: {kills}
                        </span>
                      </div>
                      <div className="text-[11px] uppercase tracking-[0.12em] text-[#9a9083] mt-0.5">
                        {en.role} · A partir do Andar {en.minFloor}
                      </div>
                      <p className="text-xs text-[#cfc5b5] mt-2 leading-relaxed">{en.lore}</p>
                    </RpgPanel>
                  );
                })}
              </div>
            </div>

            <div>
              <RpgSectionLabel accent="arcane" className="mb-3">
                Chefes e Senhores Ancestrais
              </RpgSectionLabel>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {BOSSES.map((b) => {
                  const kills = save.bestiaryKills[b.id] ?? 0;
                  return (
                    <RpgPanel
                      key={b.id}
                      bezel={b.isMegaBoss ? 'gold' : 'arcane'}
                      chamfer="sm"
                      innerClassName="p-4"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-bold text-base text-[#f7de9c]">
                          {b.name} {b.isMegaBoss ? '· Ancestral' : ''}
                        </span>
                        <span className="font-mono-num text-xs text-[#d8b4fe] tabular-nums">
                          Andar {b.floorMilestone} · Abates: {kills}
                        </span>
                      </div>
                      <div className="text-xs text-[#b89b63] mt-0.5">{b.title}</div>
                      <p className="text-xs text-[#cfc5b5] mt-2 leading-relaxed">{b.lore}</p>
                    </RpgPanel>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'achievements' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {ACHIEVEMENTS.map((ach) => {
              const st = ach.check(save);
              const claimed = save.claimedAchievements.includes(ach.id);
              const canClaim = st.done && !claimed;

              return (
                <RpgPanel
                  key={ach.id}
                  bezel={canClaim ? 'gold' : claimed ? 'arcane' : 'iron'}
                  chamfer="sm"
                  innerClassName="p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="font-display font-bold text-sm text-[#f7e7c1] tracking-wide">
                        {ach.name}
                      </h4>
                      <span className="font-mono-num text-xs text-[#d8b4fe] inline-flex items-center gap-1 shrink-0">
                        <CrystalIcon className="w-3.5 h-3.5" />+{ach.rewardCrystals}
                      </span>
                    </div>
                    <p className="text-xs text-[#c7bdb0] mt-1 leading-relaxed">{ach.description}</p>
                    <div className="mt-3 flex items-center gap-2.5">
                      <div className="flex-1 h-2 bg-[#09070d] border border-[#c99a45]/30 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            claimed
                              ? 'bg-gradient-to-r from-[#22c55e] to-[#4ade80]'
                              : canClaim
                                ? 'bg-gradient-to-r from-[#b8862b] via-[#e5bd6c] to-[#fff0bc]'
                                : 'bg-gradient-to-r from-[#7e22ce] to-[#c084fc]'
                          }`}
                          style={{
                            width: `${Math.min(100, (st.progress / Math.max(1, st.target)) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="font-mono-num text-[11px] text-[#b4a99a] tabular-nums">
                        {st.progress}/{st.target}
                      </span>
                    </div>
                  </div>

                  {canClaim ? (
                    <RpgButton
                      variant="gold"
                      size="sm"
                      fullWidth
                      icon={<CrystalIcon className="w-3.5 h-3.5" />}
                      onClick={() => onClaimAchievement(ach.id)}
                    >
                      Resgatar {ach.rewardCrystals} Cristais
                    </RpgButton>
                  ) : (
                    <div
                      className={`text-[11px] font-mono-num inline-flex items-center gap-1.5 ${
                        claimed ? 'text-[#4ade80]' : 'text-[#8e857a]'
                      }`}
                    >
                      {claimed && <CheckIcon className="w-3.5 h-3.5" />}
                      <span>{claimed ? 'Recompensa resgatada' : 'Em andamento'}</span>
                    </div>
                  )}
                </RpgPanel>
              );
            })}
          </div>
        )}

        {tab === 'records' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <RpgStatPlate
                label="Melhor Andar"
                value={save.bestFloor > 0 ? `Andar ${save.bestFloor}` : '—'}
              />
              <RpgStatPlate label="Maior Nível" value={`Nível ${save.bestLevel}`} />
              <RpgStatPlate label="Total de Abates" value={`${save.totalKills}`} />
              <RpgStatPlate
                label="Chefes Derrotados"
                value={`${save.totalBossKills}`}
                accentColor="#d8b4fe"
              />
            </div>

            {save.records.length === 0 ? (
              <RpgPanel bezel="iron" chamfer="sm" innerClassName="p-8 text-center">
                <p className="text-sm text-[#a79c8e]">
                  Nenhuma expedição concluída ainda. Entre na masmorra para registrar seu primeiro
                  recorde.
                </p>
              </RpgPanel>
            ) : (
              <RpgPanel bezel="subtle" chamfer="sm" innerClassName="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono-num">
                    <thead className="bg-[#1b1628] text-[#d4a64a] uppercase border-b border-[#c99a45]/30">
                      <tr>
                        <th className="py-3 px-3.5 font-display tracking-wider">Classe</th>
                        <th className="py-3 px-3.5">Andar</th>
                        <th className="py-3 px-3.5">Nível</th>
                        <th className="py-3 px-3.5">Abates</th>
                        <th className="py-3 px-3.5">Chefes</th>
                        <th className="py-3 px-3.5">Cristais</th>
                        <th className="py-3 px-3.5">Tempo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#c99a45]/12">
                      {save.records.map((rec) => (
                        <tr key={rec.id} className="hover:bg-[#231b33]/75 transition-colors">
                          <td className="py-2.5 px-3.5 font-sans font-semibold text-[#f7e7c1]">
                            {CLASSES[rec.classId]?.name ?? rec.classId}
                          </td>
                          <td className="py-2.5 px-3.5 text-[#f7de9c] font-bold">{rec.floor}</td>
                          <td className="py-2.5 px-3.5 text-[#e6dfd2]">{rec.level}</td>
                          <td className="py-2.5 px-3.5 text-[#e6dfd2]">{rec.kills}</td>
                          <td className="py-2.5 px-3.5 text-[#e6dfd2]">{rec.bossesKilled}</td>
                          <td className="py-2.5 px-3.5 text-[#d8b4fe]">+{rec.crystalsEarned}</td>
                          <td className="py-2.5 px-3.5 text-[#a79c8e]">
                            {Math.floor(rec.durationSec / 60)}m {rec.durationSec % 60}s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </RpgPanel>
            )}
          </div>
        )}
      </div>
    </RpgModalShell>
  );
}
