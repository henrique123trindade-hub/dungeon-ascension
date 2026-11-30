import { useCallback, useEffect, useRef, useState } from 'react';
import type { DocumentSnapshot } from 'firebase/firestore';
import { ACHIEVEMENTS } from '../game/data/achievements';
import { CLASSES, getVisibleClasses } from '../game/data/classes';
import {
  COMPETITIVE_TITLES,
  formatPeriodResetCountdown,
  RANKING_CATEGORIES,
  RANKING_CATEGORY_MAP,
  RANKING_PERIODS,
  type RankingCategoryId,
  type RankingPeriod,
} from '../game/data/rankings';
import { formatPlayTime, getTitleDef, getTitleLabel } from '../game/systems/accountLogic';
import {
  fetchLeaderboardPage,
  fetchPlayerBoardRank,
  fetchPublicPlayerProfile,
  type LeaderboardEntry,
  type PlayerBoardRankResult,
  type PublicPlayerProfile,
} from '../game/systems/rankingService';
import type { ClassId, PlayerProfileData, SaveData } from '../game/types';
import {
  ClassIcon,
  CloseIcon,
  GoldCoinIcon,
  HallOfAscendantsIcon,
  LockIcon,
  PlayIcon,
  ProfileIcon,
  RankCrestIcon,
  ShieldCrestIcon,
  SpinnerSigilIcon,
} from './Icons';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';
import { PodiumAvatarAura, type PodiumRank } from './PodiumAvatarAura';
import {
  RpgButton,
  RpgModalShell,
  RpgPanel,
  RpgSectionLabel,
  RpgStatPlate,
} from './ui/RpgPrimitives';

interface HallOfAscendantsModalProps {
  save: SaveData;
  profile: PlayerProfileData | null;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onClose: () => void;
}

const PAGE_SIZE = 25;
const MAX_TOP_RANK = 100;

function formatMemberSince(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}

function getTitleAccent(titleId: string): string {
  return getTitleDef(titleId)?.accentColor ?? '#cbb997';
}

export function HallOfAscendantsModal({
  save,
  profile,
  onOpenAuth,
  onOpenProfile,
  onClose,
}: HallOfAscendantsModalProps) {
  const [category, setCategory] = useState<RankingCategoryId>('highest_floor');
  const [period, setPeriod] = useState<RankingPeriod>('all_time');
  const [selectedClass, setSelectedClass] = useState<ClassId>(
    profile?.favoriteClass ?? save.selectedClass ?? 'warrior'
  );

  // Page 0-based (up to 4 pages = Top 100)
  const [pageIndex, setPageIndex] = useState(0);
  const pageCursorsRef = useRef<Array<DocumentSnapshot | null>>([null]);

  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);

  const [myRank, setMyRank] = useState<PlayerBoardRankResult | null>(null);
  const [myRankLoading, setMyRankLoading] = useState(false);

  // Public profile inspector state
  const [inspectedEntry, setInspectedEntry] = useState<LeaderboardEntry | null>(null);
  const [inspectedRank, setInspectedRank] = useState<PodiumRank | null>(null);
  const [inspectedProfile, setInspectedProfile] = useState<PublicPlayerProfile | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const categoryDef = RANKING_CATEGORY_MAP[category];
  const visibleClasses = getVisibleClasses(save.unlockedSecretClasses);
  const resetCountdown = formatPeriodResetCountdown(period);

  const loadBoard = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setErrorText(null);
      const cursor = pageCursorsRef.current[targetPage] ?? null;
      const effectiveClass = category === 'class_master' ? selectedClass : undefined;

      try {
        const res = await fetchLeaderboardPage({
          category,
          period,
          classId: effectiveClass,
          pageSize: PAGE_SIZE,
          cursor,
        });

        setEntries(res.entries);
        setTotalEntries(res.totalEntries);
        const withinTop100 = (targetPage + 1) * PAGE_SIZE < MAX_TOP_RANK;
        setHasMore(res.hasMore && withinTop100);
        if (res.lastDoc) {
          pageCursorsRef.current[targetPage + 1] = res.lastDoc;
        }
      } catch {
        setEntries([]);
        setTotalEntries(0);
        setHasMore(false);
        setErrorText('Não foi possível consultar o Hall dos Ascendentes agora. Tente novamente.');
      } finally {
        setLoading(false);
      }
    },
    [category, period, selectedClass]
  );

  const loadMyRank = useCallback(async () => {
    if (!profile) {
      setMyRank(null);
      return;
    }
    setMyRankLoading(true);
    try {
      const res = await fetchPlayerBoardRank({
        category,
        period,
        classId: category === 'class_master' ? selectedClass : undefined,
        uid: profile.uid,
      });
      setMyRank(res);
    } catch {
      setMyRank(null);
    } finally {
      setMyRankLoading(false);
    }
  }, [category, period, profile, selectedClass]);

  // Reset pagination whenever category, period, or class changes
  useEffect(() => {
    pageCursorsRef.current = [null];
    setPageIndex(0);
    void loadBoard(0);
    void loadMyRank();
  }, [loadBoard, loadMyRank]);

  const handleInspectPlayer = async (entry: LeaderboardEntry, rank?: number) => {
    setInspectedEntry(entry);
    setInspectedRank(rank === 1 || rank === 2 || rank === 3 ? rank : null);
    setInspectedProfile(null);
    setInspectLoading(true);
    try {
      const pub = await fetchPublicPlayerProfile(entry.uid);
      setInspectedProfile(pub);
    } finally {
      setInspectLoading(false);
    }
  };

  const handlePrevPage = () => {
    if (pageIndex <= 0 || loading) return;
    const prev = pageIndex - 1;
    setPageIndex(prev);
    void loadBoard(prev);
  };

  const handleNextPage = () => {
    if (!hasMore || loading) return;
    const next = pageIndex + 1;
    setPageIndex(next);
    void loadBoard(next);
  };

  const showPodium = pageIndex === 0 && entries.length > 0;
  const podiumEntries = showPodium ? entries.slice(0, 3) : [];
  const tableEntries = showPodium ? entries.slice(3) : entries;
  const tableStartRank = showPodium ? 4 : pageIndex * PAGE_SIZE + 1;

  return (
    <RpgModalShell
      title="Hall dos Ascendentes"
      subtitle={categoryDef.description.replace(/\.$/, '')}
      icon={<HallOfAscendantsIcon className="w-6 h-6" />}
      ariaLabel="Hall dos Ascendentes — Ranking Global"
      testId="hall-of-ascendants-modal"
      maxWidthClass="max-w-5xl"
      heightClass="h-[90vh] max-h-[92vh]"
      onClose={onClose}
    >
      {/* Period Selector & Board Summary Header */}
      <div className="px-5 sm:px-6 pt-3.5 pb-3 border-b border-[#c99a45]/20 bg-[#0d0a14]/70 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Período do Ranking">
            {RANKING_PERIODS.map((p) => {
              const active = period === p.id;
              return (
                <RpgButton
                  key={p.id}
                  size="sm"
                  variant={active ? 'gold' : 'ghost'}
                  active={active}
                  role="tab"
                  aria-selected={active}
                  data-testid={`ranking-period-${p.id}`}
                  onClick={() => setPeriod(p.id)}
                >
                  {p.label}
                </RpgButton>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono-num text-[#b5a998]">
            <span>{resetCountdown}</span>
            <span className="text-[#c99a45]/50" aria-hidden="true">◆</span>
            <span>
              {totalEntries === 0
                ? 'Sem registros'
                : `${totalEntries.toLocaleString('pt-BR')} ${totalEntries === 1 ? 'ascendente' : 'ascendentes'}`}
            </span>
          </div>
        </div>

        {/* 9 Competitive Categories Selector */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Categorias de Ranking"
        >
          {RANKING_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`ranking-cat-${cat.id}`}
                onClick={() => setCategory(cat.id)}
                className={`rpg-chamfer-xs p-[1px] transition-all cursor-pointer text-center ${
                  active
                    ? 'rpg-bezel-gold rpg-arcane-shadow'
                    : 'rpg-bezel-iron hover:brightness-115'
                }`}
              >
                <span
                  className={`rpg-chamfer-xs block px-2.5 py-1.5 text-[11px] font-display font-bold tracking-wider uppercase whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-b from-[#3b156b] to-[#1a0d2e] text-[#f9e29c]'
                      : 'bg-[#120e1a] text-[#b4a99a] hover:text-[#f3e4c2]'
                  }`}
                >
                  {cat.shortName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Class Sub-Selector when Mestre da Classe is active */}
        {category === 'class_master' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1" role="tablist" aria-label="Selecionar Classe">
            {visibleClasses.map((cls) => {
              const active = selectedClass === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`ranking-class-${cls.id}`}
                  onClick={() => setSelectedClass(cls.id)}
                  className={`rpg-chamfer-xs p-[1px] cursor-pointer transition-all ${
                    active ? 'rpg-bezel-gold' : 'rpg-bezel-iron hover:brightness-110'
                  }`}
                >
                  <span
                    className={`rpg-chamfer-xs px-2.5 py-1 inline-flex items-center gap-1.5 text-xs ${
                      active
                        ? 'bg-gradient-to-b from-[#34145c] to-[#170b28] text-[#f9e29c] font-semibold'
                        : 'bg-[#110d19] text-[#b4a99a] hover:text-[#f2e8d6]'
                    }`}
                  >
                    <span style={{ color: cls.accentColor }}>
                      <ClassIcon classId={cls.id} className="w-3.5 h-3.5" />
                    </span>
                    <span>{cls.name}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Scrollable Ranking Content */}
      <div className="flex-1 overflow-y-auto custom-scroll px-5 sm:px-6 py-4 space-y-4">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#b5a998]">
            <SpinnerSigilIcon className="w-7 h-7 animate-spin text-[#e2ad42]" />
            <span className="font-display text-xs uppercase tracking-[0.18em]">
              Consultando registros da Torre...
            </span>
          </div>
        ) : errorText ? (
          <RpgPanel bezel="crimson" chamfer="sm" innerClassName="p-6 text-center space-y-3">
            <p className="text-sm text-[#fecaca]">{errorText}</p>
            <RpgButton variant="secondary" size="sm" onClick={() => void loadBoard(pageIndex)}>
              Tentar Novamente
            </RpgButton>
          </RpgPanel>
        ) : entries.length === 0 ? (
          <RpgPanel
            bezel="subtle"
            chamfer="sm"
            innerClassName="p-8 sm:p-10 text-center flex flex-col items-center gap-3"
          >
            <div className="w-12 h-12 rpg-bezel-gold-subtle rpg-chamfer-sm p-[1px]">
              <div className="rpg-chamfer-sm w-full h-full bg-[#120d1b] flex items-center justify-center">
                <HallOfAscendantsIcon className="w-7 h-7 opacity-80" />
              </div>
            </div>
            <div className="font-display text-base font-bold text-[#f7e7c1] uppercase tracking-[0.14em]">
              Trono Ainda Vago
            </div>
            <p className="text-xs sm:text-sm text-[#b5a998] max-w-md leading-relaxed">
              Nenhum Ascendente gravou um recorde verificado em{' '}
              <strong className="text-[#f7de9c]">{categoryDef.name}</strong>
              {category === 'class_master' && CLASSES[selectedClass]
                ? ` (${CLASSES[selectedClass].name})`
                : ''}{' '}
              neste período. Conclua uma expedição legítima autenticado para conquistar o 1º lugar.
            </p>
          </RpgPanel>
        ) : (
          <>
            {/* Top 3 Metallic Podium */}
            {showPodium && (
              <div
                className="grid grid-cols-1 md:grid-cols-3 gap-3"
                data-testid="ranking-top3-podium"
              >
                {podiumEntries.map((entry, idx) => {
                  const rank = (idx + 1) as 1 | 2 | 3;
                  const isMe = profile?.uid === entry.uid;
                  const cls = CLASSES[entry.classId] ?? CLASSES.warrior;
                  const frameGradient =
                    rank === 1
                      ? 'linear-gradient(135deg, #fff3b8 0%, #d8a238 45%, #8a5a14 100%)'
                      : rank === 2
                        ? 'linear-gradient(135deg, #f3e8ff 0%, #a855f7 48%, #64748b 100%)'
                        : 'linear-gradient(135deg, #fed7aa 0%, #c86d3b 50%, #7c3214 100%)';
                  const scoreColor =
                    rank === 1 ? '#fde68a' : rank === 2 ? '#e9d5ff' : '#fdba74';
                  const rankTitle =
                    rank === 1 ? '1º Lugar' : rank === 2 ? '2º Lugar' : '3º Lugar';

                  return (
                    <button
                      key={entry.uid}
                      type="button"
                      data-testid={`ranking-row-${rank}`}
                      onClick={() => void handleInspectPlayer(entry, rank)}
                      className="text-left rpg-chamfer-sm p-[1.5px] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer group"
                      style={{ background: frameGradient }}
                    >
                      <div
                        className="rpg-chamfer-sm p-3.5 h-full flex flex-col justify-between gap-3"
                        style={{
                          background:
                            rank === 1
                              ? 'radial-gradient(circle at 18% 24%, rgba(250, 204, 21, 0.14) 0%, transparent 52%), linear-gradient(180deg, #261c11 0%, #140f1b 70%, #0e0b14 100%)'
                              : rank === 2
                                ? 'radial-gradient(circle at 18% 24%, rgba(168, 85, 247, 0.17) 0%, transparent 52%), linear-gradient(180deg, #211732 0%, #13101d 70%, #0e0b14 100%)'
                                : 'radial-gradient(circle at 18% 24%, rgba(234, 88, 12, 0.13) 0%, transparent 52%), linear-gradient(180deg, #231612 0%, #130f19 70%, #0e0b14 100%)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <PodiumAvatarAura avatarId={entry.avatarId} rank={rank} size="md" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-display font-bold text-sm text-[#f7f0df] truncate group-hover:text-[#fde68a] transition-colors">
                                  {entry.username}
                                </span>
                                {isMe && (
                                  <span className="text-[10px] font-mono-num uppercase text-[#d8b4fe] shrink-0">
                                    (Você)
                                  </span>
                                )}
                              </div>
                              <div
                                className="text-[11px] truncate mt-0.5"
                                style={{ color: getTitleAccent(entry.equippedTitle) }}
                              >
                                {getTitleLabel(entry.equippedTitle)}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end shrink-0">
                            <RankCrestIcon rank={rank} className="w-7 h-7" />
                            <span
                              className="font-display text-[10px] font-bold uppercase tracking-wider mt-0.5"
                              style={{ color: scoreColor }}
                            >
                              {rankTitle}
                            </span>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                          {categoryDef.showsClass ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-[#cfc3b0] min-w-0">
                              <span style={{ color: cls.accentColor }}>
                                <ClassIcon classId={cls.id} className="w-4 h-4" />
                              </span>
                              <span className="truncate">{cls.name}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] uppercase tracking-wider text-[#9a9083]">
                              {categoryDef.scoreLabel}
                            </span>
                          )}
                          <span
                            className="font-mono-num text-sm sm:text-base font-extrabold shrink-0"
                            style={{ color: scoreColor }}
                          >
                            {categoryDef.formatScore(entry.score)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Ranked Table (Positions #4..#100) */}
            {tableEntries.length > 0 && (
              <RpgPanel bezel="iron" chamfer="sm" innerClassName="overflow-hidden">
                <div className="grid grid-cols-[54px_1fr_auto] sm:grid-cols-[64px_1fr_132px_150px] gap-2 px-4 py-2.5 border-b border-[#c99a45]/20 bg-[#0d0a14] text-[10px] font-display uppercase tracking-[0.16em] text-[#9f9587]">
                  <span>Pos.</span>
                  <span>Ascendente</span>
                  {categoryDef.showsClass ? (
                    <span className="hidden sm:block">Classe</span>
                  ) : (
                    <span className="hidden sm:block">Título</span>
                  )}
                  <span className="text-right">{categoryDef.scoreLabel}</span>
                </div>

                <div className="divide-y divide-[#c99a45]/10">
                  {tableEntries.map((entry, idx) => {
                    const rank = tableStartRank + idx;
                    const isMe = profile?.uid === entry.uid;
                    const cls = CLASSES[entry.classId] ?? CLASSES.warrior;

                    return (
                      <button
                        key={entry.uid}
                        type="button"
                        data-testid={`ranking-row-${rank}`}
                        onClick={() => void handleInspectPlayer(entry)}
                        className={`w-full text-left grid grid-cols-[54px_1fr_auto] sm:grid-cols-[64px_1fr_132px_150px] items-center gap-2 px-4 py-2.5 transition-colors cursor-pointer ${
                          isMe
                            ? 'bg-[#2a1544]/65 hover:bg-[#351b54]/75'
                            : 'hover:bg-[#1b1526]/85'
                        }`}
                      >
                        <span className="font-mono-num text-xs font-bold text-[#c99a45]">
                          #{rank}
                        </span>

                        <div className="flex items-center gap-2.5 min-w-0">
                          <PlayerAvatarBadge avatarId={entry.avatarId} size="sm" className="w-8 h-8" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display font-bold text-xs sm:text-sm text-[#f4ede0] truncate">
                                {entry.username}
                              </span>
                              {isMe && (
                                <span className="text-[10px] font-mono-num text-[#d8b4fe] shrink-0">
                                  (Você)
                                </span>
                              )}
                            </div>
                            <div
                              className="text-[11px] truncate"
                              style={{ color: getTitleAccent(entry.equippedTitle) }}
                            >
                              {getTitleLabel(entry.equippedTitle)}
                            </div>
                          </div>
                        </div>

                        {categoryDef.showsClass ? (
                          <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#cfc3b0] min-w-0">
                            <span style={{ color: cls.accentColor }}>
                              <ClassIcon classId={cls.id} className="w-4 h-4" />
                            </span>
                            <span className="truncate">{cls.name}</span>
                          </div>
                        ) : (
                          <div
                            className="hidden sm:block text-xs truncate"
                            style={{ color: getTitleAccent(entry.equippedTitle) }}
                          >
                            {getTitleLabel(entry.equippedTitle)}
                          </div>
                        )}

                        <span className="font-mono-num text-xs sm:text-sm font-bold text-[#f7de9c] text-right whitespace-nowrap">
                          {categoryDef.formatScore(entry.score)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </RpgPanel>
            )}

            {/* Pagination Footer for Top 100 */}
            {(pageIndex > 0 || hasMore) && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-mono-num text-[#9a9083]">
                  Exibindo posições #{pageIndex * PAGE_SIZE + 1}–#
                  {pageIndex * PAGE_SIZE + entries.length} (Top {MAX_TOP_RANK})
                </span>
                <div className="flex items-center gap-2">
                  <RpgButton
                    size="sm"
                    variant="secondary"
                    disabled={pageIndex === 0 || loading}
                    onClick={handlePrevPage}
                  >
                    Anterior
                  </RpgButton>
                  <RpgButton
                    size="sm"
                    variant="secondary"
                    disabled={!hasMore || loading}
                    onClick={handleNextPage}
                  >
                    Próxima
                  </RpgButton>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Sticky Footer: Signed-in Player's Exact Rank (even outside Top 100) */}
      <div className="px-5 sm:px-6 py-3 border-t border-[#c99a45]/30 bg-[#0d0914]/95">
        {!profile ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs text-[#c7bdb0]">
              Entre na sua conta para gravar seus recordes legítimos e disputar o{' '}
              <strong className="text-[#f7de9c]">Hall dos Ascendentes</strong>.
            </div>
            <RpgButton
              variant="primary"
              size="sm"
              icon={<PlayIcon className="w-3.5 h-3.5" />}
              onClick={onOpenAuth}
            >
              Entrar / Criar Conta
            </RpgButton>
          </div>
        ) : !profile.publicProfile ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs text-[#c7bdb0]">
              Seu perfil está definido como <strong className="text-[#f7de9c]">Privado</strong>. Ative
              o perfil público para participar das classificações globais.
            </div>
            <RpgButton
              variant="secondary"
              size="sm"
              icon={<ProfileIcon className="w-3.5 h-3.5" />}
              onClick={onOpenProfile}
            >
              Ajustar Perfil
            </RpgButton>
          </div>
        ) : myRankLoading ? (
          <div className="flex items-center gap-2 text-xs text-[#a79c8e]">
            <SpinnerSigilIcon className="w-4 h-4 animate-spin text-[#e2ad42]" />
            <span>Calculando sua posição...</span>
          </div>
        ) : myRank ? (
          <div
            data-testid="ranking-my-position"
            className="flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="rpg-bezel-gold rpg-chamfer-xs p-[1px] shrink-0">
                <div className="rpg-chamfer-xs bg-[#1f1233] px-2.5 py-1 font-mono-num text-xs font-extrabold text-[#f9e29c]">
                  #{myRank.rank.toLocaleString('pt-BR')}
                </div>
              </div>
              {myRank.rank >= 1 && myRank.rank <= 3 ? (
                <PodiumAvatarAura
                  avatarId={profile.avatarId}
                  rank={myRank.rank as PodiumRank}
                  size="sm"
                />
              ) : (
                <PlayerAvatarBadge avatarId={profile.avatarId} size="sm" className="w-8 h-8" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-display font-bold text-[#f7e7c1] truncate">
                  Sua Posição · {profile.username}
                </div>
                <div className="text-[11px] text-[#a79c8e] truncate">
                  {getTitleLabel(profile.equippedTitle)} · Entre{' '}
                  {myRank.totalEntries.toLocaleString('pt-BR')}{' '}
                  {myRank.totalEntries === 1 ? 'jogador' : 'jogadores'}
                </div>
              </div>
            </div>
            <div className="font-mono-num text-sm font-extrabold text-[#f9e29c] shrink-0">
              {categoryDef.formatScore(myRank.entry.score)}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 text-xs text-[#b5a998]">
            <div className="flex items-center gap-2.5 min-w-0">
              <PlayerAvatarBadge avatarId={profile.avatarId} size="sm" className="w-7 h-7" />
              <span className="truncate">
                Você ainda não tem registro em <strong className="text-[#f7de9c]">{categoryDef.name}</strong>{' '}
                neste período. Conclua uma expedição para entrar no ranking.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Public Profile Viewer Sub-Overlay (Strictly Zero PII) */}
      {inspectedEntry && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setInspectedEntry(null)}
        >
          <div
            data-testid="public-profile-viewer"
            className="w-full max-w-xl rpg-bezel-gold rpg-chamfer-md p-[2px] rpg-hud-shadow animate-modal-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rpg-stone-surface rpg-chamfer-md max-h-[85vh] flex flex-col overflow-hidden">
              {/* Header */}
              <div className="px-5 py-4 border-b border-[#c99a45]/25 flex items-center justify-between gap-3 bg-[#120d1c]">
                <div className="flex items-center gap-3 min-w-0">
                  {inspectedRank ? (
                    <PodiumAvatarAura
                      avatarId={inspectedEntry.avatarId}
                      rank={inspectedRank}
                      size="md"
                    />
                  ) : (
                    <PlayerAvatarBadge avatarId={inspectedEntry.avatarId} size="md" />
                  )}
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#f9e6ba] tracking-wider uppercase truncate">
                      {inspectedProfile?.username ?? inspectedEntry.username}
                    </h3>
                    <div
                      className="text-xs truncate"
                      style={{
                        color: getTitleAccent(
                          inspectedProfile?.equippedTitle ?? inspectedEntry.equippedTitle
                        ),
                      }}
                    >
                      {getTitleLabel(
                        inspectedProfile?.equippedTitle ?? inspectedEntry.equippedTitle
                      )}
                      {inspectedProfile?.createdAtIso
                        ? ` · Desde ${formatMemberSince(inspectedProfile.createdAtIso)}`
                        : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Fechar perfil público"
                  onClick={() => setInspectedEntry(null)}
                  className="rpg-bezel-iron rpg-chamfer-xs p-[1px] cursor-pointer hover:brightness-120 shrink-0"
                >
                  <span className="rpg-chamfer-xs bg-[#171222] w-8 h-8 flex items-center justify-center text-[#d7ccb8]">
                    <CloseIcon className="w-4 h-4" />
                  </span>
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-5">
                {inspectLoading ? (
                  <div className="py-10 flex flex-col items-center justify-center gap-2 text-[#b5a998]">
                    <SpinnerSigilIcon className="w-6 h-6 animate-spin text-[#e2ad42]" />
                    <span className="text-xs font-display uppercase tracking-wider">
                      Carregando registros públicos...
                    </span>
                  </div>
                ) : !inspectedProfile ? (
                  <RpgPanel bezel="iron" chamfer="xs" innerClassName="p-5 text-center space-y-2">
                    <LockIcon className="w-5 h-5 mx-auto opacity-80" />
                    <p className="text-xs text-[#b5a998]">
                      Os detalhes completos deste perfil estão restritos pelo jogador.
                    </p>
                  </RpgPanel>
                ) : (
                  <>
                    {/* Career Stats */}
                    <div>
                      <RpgSectionLabel className="mb-2.5">Estatísticas Públicas</RpgSectionLabel>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <RpgStatPlate
                          label="Maior Andar"
                          value={inspectedProfile.bestFloor > 0 ? `${inspectedProfile.bestFloor}` : '—'}
                        />
                        <RpgStatPlate
                          label="Melhor Nível"
                          value={`${inspectedProfile.bestLevel}`}
                        />
                        <RpgStatPlate
                          label="Inimigos Eliminados"
                          value={inspectedProfile.totalKills.toLocaleString('pt-BR')}
                        />
                        <RpgStatPlate
                          label="Bosses Derrotados"
                          value={inspectedProfile.totalBossKills.toLocaleString('pt-BR')}
                          accentColor="#d8b4fe"
                        />
                        <RpgStatPlate
                          label="Combo Supremo"
                          value={
                            inspectedProfile.competitive.highestCombo > 0
                              ? `${inspectedProfile.competitive.highestCombo.toLocaleString('pt-BR')} golpes`
                              : '—'
                          }
                          accentColor="#facc15"
                        />
                        <RpgStatPlate
                          label="Maior Dano Único"
                          value={
                            inspectedProfile.competitive.highestSingleHit > 0
                              ? inspectedProfile.competitive.highestSingleHit.toLocaleString('pt-BR')
                              : '—'
                          }
                          accentColor="#fca5a5"
                        />
                        <RpgStatPlate
                          label="Fortuna Total"
                          value={
                            <span className="inline-flex items-center gap-1">
                              <GoldCoinIcon className="w-3.5 h-3.5" />
                              {inspectedProfile.competitive.totalGoldEarned.toLocaleString('pt-BR')}
                            </span>
                          }
                        />
                        <RpgStatPlate
                          label="Ascensões"
                          value={`${inspectedProfile.ascensionLevel}`}
                          accentColor="#c084fc"
                        />
                        <RpgStatPlate
                          label="Conquistas"
                          value={`${inspectedProfile.achievementsCount} / ${ACHIEVEMENTS.length}`}
                        />
                      </div>
                    </div>

                    {/* Favorite Class & Playtime */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <RpgPanel bezel="iron" chamfer="xs" innerClassName="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <span className="text-[#9f9587]">Classe Favorita</span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#f7de9c]">
                          <span style={{ color: (CLASSES[inspectedProfile.favoriteClass] ?? CLASSES.warrior).accentColor }}>
                            <ClassIcon classId={inspectedProfile.favoriteClass} className="w-4 h-4" />
                          </span>
                          {(CLASSES[inspectedProfile.favoriteClass] ?? CLASSES.warrior).name}
                        </span>
                      </RpgPanel>
                      <RpgPanel bezel="iron" chamfer="xs" innerClassName="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <span className="text-[#9f9587]">Tempo em Expedição</span>
                        <span className="font-mono-num text-[#f2ead9]">
                          {formatPlayTime(inspectedProfile.totalPlayTimeSec)}
                        </span>
                      </RpgPanel>
                    </div>

                    {/* Competitive Titles Unlocked */}
                    <div>
                      <RpgSectionLabel accent="arcane" className="mb-2.5">
                        Títulos Competitivos e Feitos
                      </RpgSectionLabel>
                      {(() => {
                        const unlockedSet = new Set(inspectedProfile.competitive.unlockedTitles);
                        if (inspectedProfile.bestFloor >= 100) unlockedSet.add('alem_limites');
                        if (inspectedProfile.bestFloor >= 250) unlockedSet.add('ascendente_infinito');
                        if (inspectedProfile.competitive.noDamageFloor10) unlockedSet.add('o_intocavel');

                        const earnedTitles = COMPETITIVE_TITLES.filter((t) => unlockedSet.has(t.id));
                        if (earnedTitles.length === 0) {
                          return (
                            <RpgPanel bezel="iron" chamfer="xs" innerClassName="p-3.5">
                              <p className="text-xs text-[#9a9083]">
                                Este Ascendente ainda está forjando seus primeiros títulos competitivos.
                              </p>
                            </RpgPanel>
                          );
                        }
                        return (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {earnedTitles.map((t) => (
                              <RpgPanel
                                key={t.id}
                                bezel="gold"
                                chamfer="xs"
                                innerClassName="px-3 py-2 flex items-start gap-2"
                              >
                                <ShieldCrestIcon className="w-4 h-4 shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <div
                                    className="font-display text-xs font-bold tracking-wide truncate"
                                    style={{ color: t.accentColor }}
                                  >
                                    {t.label}
                                  </div>
                                  <div className="text-[11px] text-[#a79c8e] leading-snug">
                                    {t.requirement}
                                  </div>
                                </div>
                              </RpgPanel>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Class Mastery Summary */}
                    {Object.keys(inspectedProfile.competitive.classBestFloors).length > 0 && (
                      <div>
                        <RpgSectionLabel className="mb-2.5">Domínio por Classe</RpgSectionLabel>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {(Object.entries(inspectedProfile.competitive.classBestFloors) as Array<
                            [ClassId, number]
                          >)
                            .filter(([, fl]) => fl > 0)
                            .sort((a, b) => b[1] - a[1])
                            .map(([clsId, bestFl]) => {
                              const cls = CLASSES[clsId];
                              if (!cls) return null;
                              return (
                                <RpgPanel
                                  key={clsId}
                                  bezel="iron"
                                  chamfer="xs"
                                  innerClassName="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="inline-flex items-center gap-1.5 min-w-0">
                                    <span style={{ color: cls.accentColor }}>
                                      <ClassIcon classId={cls.id} className="w-3.5 h-3.5" />
                                    </span>
                                    <span className="truncate text-[#e6dfd2]">{cls.name}</span>
                                  </span>
                                  <span className="font-mono-num font-bold text-[#f7de9c] shrink-0">
                                    Andar {bestFl}
                                  </span>
                                </RpgPanel>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </RpgModalShell>
  );
}
