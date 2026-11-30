import type { ClassId, CompetitiveStats, SaveData } from '../types';

export type RankingCategoryId =
  | 'highest_floor'
  | 'total_kills'
  | 'boss_kills'
  | 'highest_level'
  | 'highest_combo'
  | 'total_gold'
  | 'ascensions'
  | 'highest_hit'
  | 'class_master';

export type RankingPeriod = 'weekly' | 'monthly' | 'all_time';

export type RankingScoreAggregation = 'max' | 'cumulative';

export interface RankingCategoryDef {
  id: RankingCategoryId;
  name: string;
  shortName: string;
  description: string;
  scoreLabel: string;
  aggregation: RankingScoreAggregation;
  showsClass: boolean;
  requiresClassFilter?: boolean;
  maxAllowedScore: number;
  formatScore: (score: number) => string;
}

export const RANKING_CATEGORIES: ReadonlyArray<RankingCategoryDef> = [
  {
    id: 'highest_floor',
    name: 'Maior Andar',
    shortName: 'Maior Andar',
    description: 'Maior andar alcançado em uma única expedição.',
    scoreLabel: 'Andar',
    aggregation: 'max',
    showsClass: true,
    maxAllowedScore: 1000,
    formatScore: (score) => `Andar ${Math.floor(score).toLocaleString('pt-BR')}`,
  },
  {
    id: 'total_kills',
    name: 'Exterminador',
    shortName: 'Exterminador',
    description: 'Maior quantidade total de inimigos eliminados.',
    scoreLabel: 'Abates',
    aggregation: 'cumulative',
    showsClass: false,
    maxAllowedScore: 100_000_000,
    formatScore: (score) => `${Math.floor(score).toLocaleString('pt-BR')} abates`,
  },
  {
    id: 'boss_kills',
    name: 'Caçador de Bosses',
    shortName: 'Bosses',
    description: 'Maior quantidade de guardiões e chefes derrotados.',
    scoreLabel: 'Chefes',
    aggregation: 'cumulative',
    showsClass: false,
    maxAllowedScore: 10_000_000,
    formatScore: (score) => `${Math.floor(score).toLocaleString('pt-BR')} chefes`,
  },
  {
    id: 'highest_level',
    name: 'Poder Absoluto',
    shortName: 'Poder',
    description: 'Maior nível de personagem alcançado em uma única partida.',
    scoreLabel: 'Nível',
    aggregation: 'max',
    showsClass: true,
    maxAllowedScore: 9999,
    formatScore: (score) => `Nível ${Math.floor(score).toLocaleString('pt-BR')}`,
  },
  {
    id: 'highest_combo',
    name: 'Combo Supremo',
    shortName: 'Combo',
    description: 'Maior sequência contínua de golpes registrada em combate.',
    scoreLabel: 'Golpes',
    aggregation: 'max',
    showsClass: true,
    maxAllowedScore: 100_000,
    formatScore: (score) => `${Math.floor(score).toLocaleString('pt-BR')} golpes`,
  },
  {
    id: 'total_gold',
    name: 'Fortuna',
    shortName: 'Fortuna',
    description: 'Maior quantidade total de ouro conquistado legitimamente.',
    scoreLabel: 'Ouro',
    aggregation: 'cumulative',
    showsClass: false,
    maxAllowedScore: 500_000_000,
    formatScore: (score) => `${Math.floor(score).toLocaleString('pt-BR')} ouro`,
  },
  {
    id: 'ascensions',
    name: 'Ascendente',
    shortName: 'Ascensões',
    description: 'Maior quantidade de ascensões realizadas no Santuário.',
    scoreLabel: 'Ascensões',
    aggregation: 'cumulative',
    showsClass: false,
    maxAllowedScore: 1000,
    formatScore: (score) => `Ascensão ${Math.floor(score).toLocaleString('pt-BR')}`,
  },
  {
    id: 'highest_hit',
    name: 'Dano Devastador',
    shortName: 'Maior Dano',
    description: 'Maior dano causado em um único golpe.',
    scoreLabel: 'Dano',
    aggregation: 'max',
    showsClass: true,
    maxAllowedScore: 50_000_000,
    formatScore: (score) => `${Math.floor(score).toLocaleString('pt-BR')} dano`,
  },
  {
    id: 'class_master',
    name: 'Mestre da Classe',
    shortName: 'Mestre da Classe',
    description: 'Maior andar alcançado dominando cada classe da masmorra.',
    scoreLabel: 'Andar',
    aggregation: 'max',
    showsClass: true,
    requiresClassFilter: true,
    maxAllowedScore: 1000,
    formatScore: (score) => `Andar ${Math.floor(score).toLocaleString('pt-BR')}`,
  },
];

export const RANKING_CATEGORY_MAP: Record<RankingCategoryId, RankingCategoryDef> =
  RANKING_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<RankingCategoryId, RankingCategoryDef>
  );

export const STANDARD_CLASS_IDS: ReadonlyArray<ClassId> = [
  'warrior',
  'assassin',
  'mage',
  'necromancer',
  'archer',
];

export const ALL_CLASS_IDS: ReadonlyArray<ClassId> = [
  'warrior',
  'assassin',
  'mage',
  'necromancer',
  'archer',
  'slatt',
  'farid',
  'baldasso',
];

export const RANKING_PERIODS: ReadonlyArray<{
  id: RankingPeriod;
  label: string;
  description: string;
}> = [
  { id: 'weekly', label: 'Semanal', description: 'Reinicia toda segunda-feira às 00:00 UTC.' },
  { id: 'monthly', label: 'Mensal', description: 'Reinicia no 1º dia de cada mês às 00:00 UTC.' },
  { id: 'all_time', label: 'Todos os Tempos', description: 'Histórico eterno dos maiores ascendentes.' },
];

export interface CompetitiveTitleDef {
  id: string;
  label: string;
  requirement: string;
  accentColor: string;
  rankBased: boolean;
  isUnlockedFromSave: (save: SaveData) => boolean;
}

export const COMPETITIVE_TITLES: ReadonlyArray<CompetitiveTitleDef> = [
  {
    id: 'soberano_torre',
    label: 'Soberano da Torre',
    requirement: 'Alcance o 1º lugar no ranking Maior Andar',
    accentColor: '#facc15',
    rankBased: true,
    isUnlockedFromSave: (s) => Boolean(s.competitive?.unlockedTitles.includes('soberano_torre')),
  },
  {
    id: 'lenda_abismo',
    label: 'Lenda do Abismo',
    requirement: 'Alcance o Top 10 global em qualquer categoria',
    accentColor: '#d8b4fe',
    rankBased: true,
    isUnlockedFromSave: (s) => Boolean(s.competitive?.unlockedTitles.includes('lenda_abismo')),
  },
  {
    id: 'exterminador_supremo',
    label: 'Exterminador Supremo',
    requirement: 'Entre no Top 10 do ranking Exterminador',
    accentColor: '#f87171',
    rankBased: true,
    isUnlockedFromSave: (s) => Boolean(s.competitive?.unlockedTitles.includes('exterminador_supremo')),
  },
  {
    id: 'matador_deuses',
    label: 'Matador de Deuses',
    requirement: 'Entre no Top 10 do ranking Caçador de Bosses',
    accentColor: '#fb923c',
    rankBased: true,
    isUnlockedFromSave: (s) => Boolean(s.competitive?.unlockedTitles.includes('matador_deuses')),
  },
  {
    id: 'alem_limites',
    label: 'Além dos Limites',
    requirement: 'Alcance o Andar 100 na Torre do Abismo',
    accentColor: '#38bdf8',
    rankBased: false,
    isUnlockedFromSave: (s) =>
      s.bestFloor >= 100 || Boolean(s.competitive?.unlockedTitles.includes('alem_limites')),
  },
  {
    id: 'ascendente_infinito',
    label: 'Ascendente Infinito',
    requirement: 'Alcance o Andar 250 na Torre do Abismo',
    accentColor: '#f59e0b',
    rankBased: false,
    isUnlockedFromSave: (s) =>
      s.bestFloor >= 250 || Boolean(s.competitive?.unlockedTitles.includes('ascendente_infinito')),
  },
  {
    id: 'o_intocavel',
    label: 'O Intocável',
    requirement: 'Conclua até o Andar 10 em uma partida sem sofrer dano',
    accentColor: '#4ade80',
    rankBased: false,
    isUnlockedFromSave: (s) =>
      Boolean(s.competitive?.noDamageFloor10) ||
      Boolean(s.competitive?.unlockedTitles.includes('o_intocavel')),
  },
];

export function createDefaultCompetitiveStats(): CompetitiveStats {
  return {
    highestCombo: 0,
    totalGoldEarned: 0,
    highestSingleHit: 0,
    noDamageFloor10: false,
    classBestFloors: {},
    unlockedTitles: [],
  };
}

/**
 * Computes ISO 8601 week bucket in UTC, e.g. `weekly_2026-W49`.
 * Automatically rolls over every Monday 00:00 UTC without resetting permanent player stats.
 */
export function getWeeklyPeriodKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `weekly_${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Computes UTC calendar month bucket, e.g. `monthly_2026-11`.
 * Automatically rolls over on the 1st of each month at 00:00 UTC.
 */
export function getMonthlyPeriodKey(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `monthly_${year}-${month}`;
}

export function getPeriodKey(period: RankingPeriod, date: Date = new Date()): string {
  if (period === 'weekly') return getWeeklyPeriodKey(date);
  if (period === 'monthly') return getMonthlyPeriodKey(date);
  return 'all_time';
}

export function getNextPeriodResetDate(period: RankingPeriod, now: Date = new Date()): Date | null {
  if (period === 'all_time') return null;

  if (period === 'weekly') {
    const dayOfWeek = now.getUTCDay(); // 0=Sun, 1=Mon...
    const daysUntilNextMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    return new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilNextMonday, 0, 0, 0)
    );
  }

  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0));
}

export function formatPeriodResetCountdown(period: RankingPeriod, now: Date = new Date()): string {
  const next = getNextPeriodResetDate(period, now);
  if (!next) return 'Classificação permanente';
  const diffMs = Math.max(0, next.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `Reinicia em ${days}d ${hours}h`;
  if (hours > 0) return `Reinicia em ${hours}h ${minutes}m`;
  return `Reinicia em ${Math.max(1, minutes)}m`;
}

/**
 * Builds deterministic Firestore board ID so all queries require only single-field `orderBy('score', 'desc')`.
 */
export function buildLeaderboardId(
  category: RankingCategoryId,
  periodKey: string,
  classId?: ClassId
): string {
  if (category === 'class_master') {
    const resolvedClass: ClassId = classId && ALL_CLASS_IDS.includes(classId) ? classId : 'warrior';
    return `class_master_${resolvedClass}__${periodKey}`;
  }
  return `${category}__${periodKey}`;
}

export function evaluateMilestoneCompetitiveTitles(save: SaveData): string[] {
  const unlocked = new Set<string>(save.competitive?.unlockedTitles ?? []);
  if (save.bestFloor >= 100) unlocked.add('alem_limites');
  if (save.bestFloor >= 250) unlocked.add('ascendente_infinito');
  if (save.competitive?.noDamageFloor10) unlocked.add('o_intocavel');
  return Array.from(unlocked);
}

export function evaluateRankBasedTitles(
  ranks: Array<{ category: RankingCategoryId; rank: number }>
): string[] {
  const earned = new Set<string>();
  for (const item of ranks) {
    if (!Number.isFinite(item.rank) || item.rank < 1) continue;
    if (item.rank <= 10) {
      earned.add('lenda_abismo');
    }
    if (item.category === 'highest_floor' && item.rank === 1) {
      earned.add('soberano_torre');
    }
    if (item.category === 'total_kills' && item.rank <= 10) {
      earned.add('exterminador_supremo');
    }
    if (item.category === 'boss_kills' && item.rank <= 10) {
      earned.add('matador_deuses');
    }
  }
  return Array.from(earned);
}
