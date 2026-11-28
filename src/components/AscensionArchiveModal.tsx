import React, { useMemo, useState } from 'react';
import { BOSSES } from '../game/data/bosses';
import { CLASS_LIST } from '../game/data/classes';
import { ENEMY_LIST } from '../game/data/enemies';
import { CINEMATIC_ARTWORKS } from '../game/data/cinematicAssets';
import {
  BOSS_DIALOGUES,
  CHAPTERS,
  CINEMATICS,
  CLASS_LORE,
  LORE_CHRONICLES,
  MEMORY_FRAGMENTS,
  type CinematicDef,
} from '../game/data/lore';
import { computeLoreCompletion } from '../game/systems/narrativeManager';
import type { SaveData } from '../game/types';
import {
  LeaderboardIcon,
  LockIcon,
  MapIcon,
  ProfileIcon,
  ScrollFragmentIcon,
  SkullBossIcon,
  SparkleRuneIcon,
  StoryIcon,
  VisionFilmIcon,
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

type ArchiveTab = 'chronicles' | 'chapters' | 'fragments' | 'guardians' | 'ascendants' | 'cinematics';

interface AscensionArchiveModalProps {
  save: SaveData;
  onClose: () => void;
  onReplayCinematic: (cinematicId: CinematicDef['id']) => void;
}

export const AscensionArchiveModal: React.FC<AscensionArchiveModalProps> = ({
  save,
  onClose,
  onReplayCinematic,
}) => {
  const [activeTab, setActiveTab] = useState<ArchiveTab>('chronicles');
  const [selectedFragmentId, setSelectedFragmentId] = useState<string>(MEMORY_FRAGMENTS[0].id);
  const [selectedChapterIdx, setSelectedChapterIdx] = useState<number>(0);

  const completion = useMemo(() => computeLoreCompletion(save), [save]);
  const narrative = save.narrative;

  const discoveredChaptersSet = useMemo(
    () => new Set(narrative.discoveredChapters),
    [narrative.discoveredChapters]
  );
  const collectedFragmentsSet = useMemo(
    () => new Set(narrative.collectedFragments),
    [narrative.collectedFragments]
  );
  const defeatedBossesSet = useMemo(
    () => new Set(narrative.defeatedBosses),
    [narrative.defeatedBosses]
  );
  const unlockedRevSet = useMemo(
    () => new Set(narrative.unlockedRevelations),
    [narrative.unlockedRevelations]
  );
  const unlockedCinematicsSet = useMemo(
    () => new Set(narrative.unlockedCinematics),
    [narrative.unlockedCinematics]
  );

  const selectedFragment =
    MEMORY_FRAGMENTS.find((f) => f.id === selectedFragmentId) ?? MEMORY_FRAGMENTS[0];
  const selectedFragmentUnlocked = collectedFragmentsSet.has(selectedFragment.id);

  const selectedChapter = CHAPTERS[selectedChapterIdx] ?? CHAPTERS[0];
  const selectedChapterUnlocked = discoveredChaptersSet.has(selectedChapter.index);
  const selectedChapterRevelationUnlocked = unlockedRevSet.has(selectedChapter.index);

  const tabs: Array<RpgTabItem<ArchiveTab>> = [
    { id: 'chronicles', label: 'Crônicas', icon: <StoryIcon className="w-4 h-4" /> },
    { id: 'chapters', label: 'Capítulos', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'fragments', label: 'Memórias', icon: <ScrollFragmentIcon className="w-4 h-4" /> },
    { id: 'guardians', label: 'Guardiões', icon: <SkullBossIcon className="w-4 h-4" /> },
    { id: 'ascendants', label: 'Ascendentes', icon: <ProfileIcon className="w-4 h-4" /> },
    { id: 'cinematics', label: 'Visões', icon: <VisionFilmIcon className="w-4 h-4" /> },
  ];

  return (
    <RpgModalShell
      title="Arquivo da Ascensão"
      subtitle="Grimório Oficial · Torre do Abismo"
      icon={<StoryIcon className="w-6 h-6" />}
      ariaLabel="Arquivo da Ascensão"
      testId="ascension-archive-modal"
      maxWidthClass="max-w-5xl"
      heightClass="max-h-[90vh]"
      headerRight={
        <div className="text-right hidden sm:block">
          <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#a79c8e]">
            Conhecimento da Torre
          </div>
          <div className="flex items-baseline justify-end gap-2 mt-0.5">
            <span className="font-display font-bold text-lg text-[#f7de9c] tabular-nums">
              {completion.percent}%
            </span>
            <span className="font-mono-num text-xs text-[#9a9083] tabular-nums">
              ({completion.discoveredTotal}/{completion.possibleTotal})
            </span>
          </div>
          <div className="w-36 h-1.5 bg-[#09070d] border border-[#c99a45]/35 mt-1 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#a855f7] via-[#d4a64a] to-[#fff0bc] transition-all duration-300"
              style={{ width: `${completion.percent}%` }}
            />
          </div>
        </div>
      }
      onClose={onClose}
    >
      <RpgTabBar
        tabs={tabs}
        activeTab={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Seções do Arquivo da Ascensão"
      />

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6">
        {/* TAB 1: CRÔNICAS */}
        {activeTab === 'chronicles' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <RpgStatPlate
                label="Capítulos"
                value={`${completion.chapters.unlocked}/${completion.chapters.total}`}
              />
              <RpgStatPlate
                label="Memórias"
                value={`${completion.fragments.unlocked}/${completion.fragments.total}`}
              />
              <RpgStatPlate
                label="Guardiões"
                value={`${completion.bosses.unlocked}/${completion.bosses.total}`}
                accentColor="#d8b4fe"
              />
              <RpgStatPlate
                label="Anomalias"
                value={`${completion.anomalies.unlocked}/${completion.anomalies.total}`}
                accentColor="#c084fc"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LORE_CHRONICLES.map((entry) => {
                const unlocked = entry.requiresInfiniteAscension
                  ? narrative.infiniteAscensionUnlocked
                  : entry.minChapterUnlocked !== undefined
                    ? discoveredChaptersSet.has(entry.minChapterUnlocked)
                    : true;

                return (
                  <RpgPanel
                    key={entry.id}
                    bezel={unlocked ? 'subtle' : 'iron'}
                    chamfer="sm"
                    innerClassName={`p-5 ${unlocked ? '' : 'opacity-75'}`}
                  >
                    <article>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#d4a64a]">
                            {unlocked ? entry.subtitle : 'Registro Selado'}
                          </div>
                          <h3 className="font-display font-bold text-lg tracking-[0.06em] text-[#f7e7c1] mt-1">
                            {unlocked ? entry.title : 'Crônica Oculta'}
                          </h3>
                        </div>
                        {!unlocked && <LockIcon className="w-4 h-4 text-[#8c8299] shrink-0 mt-1" />}
                      </div>

                      {unlocked ? (
                        <div className="mt-3 space-y-2.5 text-sm text-[#d4cab9] leading-relaxed">
                          {entry.paragraphs.map((p, idx) => (
                            <p key={idx}>{p}</p>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-3 text-xs italic text-[#958ba3] leading-relaxed">
                          {entry.unlockRequirementText}
                        </p>
                      )}
                    </article>
                  </RpgPanel>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: CAPÍTULOS I-X */}
        {activeTab === 'chapters' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-5 space-y-2">
              {CHAPTERS.map((ch) => {
                const unlocked = discoveredChaptersSet.has(ch.index);
                const selected = selectedChapterIdx === ch.index;
                return (
                  <button
                    key={ch.index}
                    type="button"
                    onClick={() => setSelectedChapterIdx(ch.index)}
                    className={`w-full rpg-chamfer-xs p-[1.5px] text-left transition-all cursor-pointer ${
                      selected ? 'rpg-bezel-gold rpg-arcane-shadow' : 'rpg-bezel-iron hover:brightness-110'
                    }`}
                  >
                    <span
                      className={`rpg-chamfer-xs flex items-center justify-between px-4 py-3 w-full ${
                        selected
                          ? 'bg-gradient-to-b from-[#361563] to-[#1a0d2e]'
                          : 'bg-[#120e1a]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#b4a99a]">
                          {ch.roman} · Andares {ch.floorRange[0]}–{ch.floorRange[1]}
                        </div>
                        <div className="font-display font-bold text-sm tracking-[0.06em] text-[#f7e7c1] truncate mt-0.5">
                          {unlocked ? ch.region : 'Região Desconhecida'}
                        </div>
                      </div>
                      {unlocked ? (
                        <span
                          className="w-2.5 h-2.5 rotate-45 shrink-0 ml-3 border border-[#f7de9c]/70"
                          style={{ backgroundColor: ch.accentColor }}
                        />
                      ) : (
                        <LockIcon className="w-3.5 h-3.5 text-[#7c7388] shrink-0 ml-3" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <RpgPanel
              bezel={selectedChapterUnlocked ? 'gold' : 'iron'}
              chamfer="md"
              className="md:col-span-7"
              innerClassName="p-6 flex flex-col justify-between"
            >
              {selectedChapterUnlocked ? (
                <div>
                  <div
                    className="text-xs font-mono-num uppercase tracking-[0.22em] font-semibold"
                    style={{ color: selectedChapter.accentColor }}
                  >
                    {selectedChapter.roman} · Andares {selectedChapter.floorRange[0]}–
                    {selectedChapter.floorRange[1]}
                  </div>
                  <h3 className="font-display font-bold text-2xl tracking-[0.1em] uppercase text-[#f7e7c1] mt-1">
                    {selectedChapter.region}
                  </h3>
                  <p className="text-xs uppercase tracking-[0.18em] text-[#b8a991] mt-0.5">
                    {selectedChapter.title}
                  </p>

                  <blockquote className="mt-4 py-3 px-4 bg-[#0b0812] border-y border-[#c99a45]/30 text-sm italic text-[#efe3cc]">
                    “{selectedChapter.transitionQuote}”
                  </blockquote>

                  <div className="mt-5 space-y-4 text-sm">
                    <div>
                      <RpgSectionLabel className="mb-1">Atmosfera e Arquitetura</RpgSectionLabel>
                      <p className="text-[#d4cab9] leading-relaxed">
                        {selectedChapter.environmentSummary}
                      </p>
                    </div>

                    <div>
                      <RpgSectionLabel accent="arcane" className="mb-1">
                        Mecânica Ambiental · {selectedChapter.mechanicName}
                      </RpgSectionLabel>
                      <p className="text-[#d4cab9] leading-relaxed">
                        {selectedChapter.mechanicDescription}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#c99a45]/25">
                      <div className="text-[11px] font-display font-bold uppercase tracking-[0.18em] text-[#e5bd6c] flex items-center gap-2">
                        <LeaderboardIcon className="w-4 h-4" />
                        <span>Revelação do Capítulo</span>
                      </div>
                      {selectedChapterRevelationUnlocked ? (
                        <p className="text-[#f7e7c1] mt-1.5 leading-relaxed">
                          {selectedChapter.revelation}
                        </p>
                      ) : (
                        <p className="text-xs italic text-[#958ba3] mt-1.5">
                          Derrote o guardião deste capítulo ({selectedChapter.bossName}) para
                          revelar este registro.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center space-y-3">
                  <LockIcon className="w-8 h-8 text-[#7c7388] mx-auto" />
                  <div className="font-display font-bold text-lg uppercase tracking-[0.12em] text-[#cfc5b5]">
                    {selectedChapter.roman} · Selado
                  </div>
                  <p className="text-sm text-[#958ba3] max-w-md mx-auto">
                    Alcance o Andar {selectedChapter.floorRange[0]} na Torre do Abismo para
                    registrar esta região no Arquivo da Ascensão.
                  </p>
                </div>
              )}
            </RpgPanel>
          </div>
        )}

        {/* TAB 3: FRAGMENTOS DE MEMÓRIA */}
        {activeTab === 'fragments' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-5 space-y-2 max-h-[54vh] overflow-y-auto custom-scroll pr-1">
              {MEMORY_FRAGMENTS.map((frag) => {
                const found = collectedFragmentsSet.has(frag.id);
                const active = selectedFragmentId === frag.id;
                return (
                  <button
                    key={frag.id}
                    type="button"
                    onClick={() => setSelectedFragmentId(frag.id)}
                    className={`w-full rpg-chamfer-xs p-[1.5px] text-left transition-all cursor-pointer ${
                      active ? 'rpg-bezel-gold rpg-arcane-shadow' : 'rpg-bezel-iron hover:brightness-110'
                    }`}
                  >
                    <span
                      className={`rpg-chamfer-xs flex items-center justify-between px-3.5 py-2.5 w-full ${
                        active
                          ? 'bg-gradient-to-b from-[#361563] to-[#1a0d2e]'
                          : 'bg-[#120e1a]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#9a9083] tabular-nums">
                          Fragmento #{String(frag.order).padStart(2, '0')}
                        </div>
                        <div className="text-sm font-display font-bold text-[#f7e7c1] truncate mt-0.5">
                          {found ? frag.title : 'Fragmento Perdido'}
                        </div>
                      </div>
                      {found ? (
                        <SparkleRuneIcon className="w-4 h-4 shrink-0 ml-2" />
                      ) : (
                        <LockIcon className="w-3.5 h-3.5 text-[#7c7388] shrink-0 ml-2" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <RpgPanel
              bezel={selectedFragmentUnlocked ? 'gold' : 'iron'}
              chamfer="md"
              className="md:col-span-7"
              innerClassName="p-6"
            >
              <div className="text-[11px] font-mono-num uppercase tracking-[0.22em] text-[#d4a64a] tabular-nums">
                Fragmento de Memória #{String(selectedFragment.order).padStart(2, '0')} ·{' '}
                {selectedFragmentUnlocked ? selectedFragment.era : 'Memória Não Recuperada'}
              </div>

              {selectedFragmentUnlocked ? (
                <>
                  <h3 className="font-display font-bold text-2xl tracking-[0.06em] text-[#f7e7c1] mt-1.5">
                    {selectedFragment.title}
                  </h3>
                  <p className="mt-4 py-3 px-4 bg-[#0b0812] border-y border-[#c99a45]/30 text-sm italic text-[#f7de9c]">
                    “{selectedFragment.excerpt}”
                  </p>
                  <p className="mt-5 text-sm text-[#d4cab9] leading-relaxed">
                    {selectedFragment.body}
                  </p>
                </>
              ) : (
                <div className="py-10 text-center space-y-3">
                  <LockIcon className="w-7 h-7 text-[#7c7388] mx-auto" />
                  <h3 className="font-display font-bold text-lg uppercase tracking-[0.1em] text-[#cfc5b5]">
                    Eco Adormecido
                  </h3>
                  <p className="text-sm text-[#958ba3] max-w-md mx-auto leading-relaxed">
                    {selectedFragment.sourceHint}
                  </p>
                </div>
              )}
            </RpgPanel>
          </div>
        )}

        {/* TAB 4: GUARDIÕES & BESTIÁRIO */}
        {activeTab === 'guardians' && (
          <div className="space-y-6">
            <div>
              <RpgSectionLabel className="mb-3">
                Guardiões da Torre ({completion.bosses.unlocked}/{completion.bosses.total})
              </RpgSectionLabel>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {BOSSES.map((boss) => {
                  const defeated = defeatedBossesSet.has(boss.id);
                  const kills = save.bestiaryKills[boss.id] ?? 0;
                  const dlg = BOSS_DIALOGUES[boss.id];
                  return (
                    <RpgPanel
                      key={boss.id}
                      bezel={defeated ? (boss.isMegaBoss ? 'gold' : 'arcane') : 'iron'}
                      chamfer="sm"
                      innerClassName={`p-4 ${defeated ? '' : 'opacity-70'}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#b4a99a]">
                            Andar {boss.floorMilestone}
                            {boss.isMegaBoss ? ' · Mega Chefe' : ''}
                          </div>
                          <div className="font-display font-bold text-base tracking-[0.06em] text-[#f7e7c1] mt-0.5">
                            {defeated ? boss.name : 'Guardião Desconhecido'}
                          </div>
                          {defeated && <div className="text-xs text-[#d4a64a]">{boss.title}</div>}
                        </div>
                        {defeated ? (
                          <span className="font-mono-num text-xs text-[#d8b4fe] tabular-nums">
                            {kills} {kills === 1 ? 'vitória' : 'vitórias'}
                          </span>
                        ) : (
                          <LockIcon className="w-4 h-4 text-[#7c7388]" />
                        )}
                      </div>

                      {defeated && dlg ? (
                        <div className="mt-3 space-y-2">
                          <p className="text-xs italic text-[#f7de9c]">“{dlg.intro}”</p>
                          <p className="text-xs text-[#cfc5b5] leading-relaxed">{dlg.chronicle}</p>
                        </div>
                      ) : (
                        <p className="mt-3 text-xs italic text-[#8e8599]">
                          Derrote o guardião do Andar {boss.floorMilestone} para revelar sua
                          história.
                        </p>
                      )}
                    </RpgPanel>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#c99a45]/20">
              <RpgSectionLabel className="mb-3">Criaturas da Masmorra</RpgSectionLabel>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {ENEMY_LIST.map((en) => {
                  const kills = save.bestiaryKills[en.id] ?? 0;
                  const seen = kills > 0;
                  return (
                    <RpgPanel
                      key={en.id}
                      bezel={seen ? 'subtle' : 'iron'}
                      chamfer="xs"
                      innerClassName={`p-3 ${seen ? '' : 'opacity-60'}`}
                    >
                      <div className="text-xs font-display font-bold text-[#f7e7c1] truncate">
                        {seen ? en.name : '???'}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#a79c8e] tabular-nums mt-1">
                        {seen ? `${kills} abatidos` : 'Não encontrado'}
                      </div>
                    </RpgPanel>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ASCENDENTES & ANOMALIAS DIMENSIONAIS */}
        {activeTab === 'ascendants' && (
          <div className="space-y-6">
            <div>
              <RpgSectionLabel className="mb-3">Ordens dos Ascendentes</RpgSectionLabel>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CLASS_LIST.filter((c) => !c.secret).map((cls) => {
                  const lore = CLASS_LORE[cls.id];
                  return (
                    <RpgPanel key={cls.id} bezel="subtle" chamfer="sm" innerClassName="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display font-bold text-lg text-[#f7e7c1]">
                          {cls.name}
                        </h4>
                        <span
                          className="text-[11px] font-mono-num uppercase tracking-[0.14em]"
                          style={{ color: cls.accentColor }}
                        >
                          {lore.epithet}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#a79c8e] mt-0.5">{lore.origin}</div>
                      <p className="text-xs text-[#d4cab9] leading-relaxed mt-2.5">{lore.lore}</p>
                    </RpgPanel>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#c99a45]/20">
              <RpgSectionLabel accent="arcane" className="mb-1">
                Anomalias Dimensionais ({completion.anomalies.unlocked}/{completion.anomalies.total})
              </RpgSectionLabel>
              <p className="text-xs text-[#a79c8e] mb-3.5">
                Quando a Torre do Abismo rompe fronteiras entre mundos, entidades impossíveis
                atravessam a fenda.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {CLASS_LIST.filter((c) => c.secret).map((cls) => {
                  const unlocked = save.unlockedSecretClasses.includes(cls.id);
                  const lore = CLASS_LORE[cls.id];
                  return (
                    <RpgPanel
                      key={cls.id}
                      bezel={unlocked ? 'arcane' : 'iron'}
                      chamfer="sm"
                      innerClassName={`p-4 ${unlocked ? '' : 'opacity-70'}`}
                    >
                      {unlocked ? (
                        <>
                          <div
                            className="text-[10px] font-mono-num uppercase tracking-[0.2em]"
                            style={{ color: cls.accentColor }}
                          >
                            {lore.origin}
                          </div>
                          <h4 className="font-display font-bold text-lg text-[#f7e7c1] mt-1">
                            {cls.name} — {lore.epithet}
                          </h4>
                          <p className="text-xs text-[#d4cab9] leading-relaxed mt-2.5">
                            {lore.lore}
                          </p>
                        </>
                      ) : (
                        <div className="py-5 text-center space-y-2">
                          <LockIcon className="w-5 h-5 text-[#7c7388] mx-auto" />
                          <div className="font-display font-bold text-sm uppercase tracking-[0.14em] text-[#cfc5b5]">
                            Anomalia Selada
                          </div>
                          <p className="text-xs italic text-[#8e8599]">
                            Uma fenda desconhecida aguarda ser despertada por um código antigo.
                          </p>
                        </div>
                      )}
                    </RpgPanel>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: CINEMATOGRÁFICAS */}
        {activeTab === 'cinematics' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {Object.values(CINEMATICS).map((cin) => {
              const unlocked =
                cin.id === 'intro'
                  ? true
                  : narrative.infiniteAscensionUnlocked || unlockedCinematicsSet.has(cin.id);
              const previewArt = CINEMATIC_ARTWORKS[cin.previewArtworkKey];

              return (
                <RpgPanel
                  key={cin.id}
                  bezel={unlocked ? 'gold' : 'iron'}
                  chamfer="sm"
                  innerClassName={`overflow-hidden flex flex-col justify-between ${
                    unlocked ? '' : 'opacity-80'
                  }`}
                >
                  <div>
                    <div
                      className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#c99a45]/25"
                      style={{ background: previewArt.fallbackGradient }}
                    >
                      <img
                        src={previewArt.src}
                        alt={unlocked ? previewArt.alt : 'Visão selada da Torre do Abismo'}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover transition-transform duration-500 ${
                          unlocked ? 'brightness-90 hover:scale-[1.03]' : 'brightness-[0.28] grayscale'
                        }`}
                        style={{ objectPosition: previewArt.focalPoint }}
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(6,5,10,0.12) 0%, rgba(6,5,10,0.82) 100%)',
                        }}
                      />
                      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#e3b55c]">
                            {cin.subtitle}
                          </div>
                          <h3 className="font-display font-bold text-xl text-[#f7e7c1] mt-0.5 drop-shadow">
                            {unlocked ? cin.title : 'Visão Selada'}
                          </h3>
                        </div>
                        {!unlocked && <LockIcon className="w-5 h-5 text-[#9a90a6] shrink-0" />}
                      </div>
                    </div>

                    <div className="p-5 pb-3">
                      <p className="text-xs text-[#cdc2b2] leading-relaxed">
                        {unlocked ? cin.synopsis : cin.unlockHint}
                      </p>
                      {unlocked && (
                        <div className="mt-3 text-[10px] font-mono-num uppercase tracking-[0.16em] text-[#9b9082]">
                          {cin.scenes.length} atos ilustrados · Avanço controlado pelo jogador
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2">
                    {unlocked ? (
                      <RpgButton
                        variant="arcane"
                        size="md"
                        icon={<VisionFilmIcon className="w-4 h-4" />}
                        onClick={() => onReplayCinematic(cin.id)}
                        data-testid={`replay-cinematic-${cin.id}`}
                      >
                        {narrative.introSeen || cin.id !== 'intro'
                          ? 'Rever Visão'
                          : 'Assistir Prólogo'}
                      </RpgButton>
                    ) : (
                      <RpgButton variant="ghost" size="sm" locked>
                        Bloqueada
                      </RpgButton>
                    )}
                  </div>
                </RpgPanel>
              );
            })}
          </div>
        )}
      </div>
    </RpgModalShell>
  );
};
