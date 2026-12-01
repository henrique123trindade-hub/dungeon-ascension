import type { Rarity, SkillDef, SkillId, SynergyId } from '../types';
import { SKILLS, SYNERGIES } from './skills';

export type SkillArtId = SkillId | SynergyId | 'dash';
export type SkillVisualTier = 1 | 2 | 3;
export type SkillVisualGrade = 'base' | 'evolved' | 'ascended' | 'legendary' | 'mythic';

export interface ElementVisualPalette {
  primary: string;
  secondary: string;
  glow: string;
  surface: string;
  label: string;
}

export const SKILL_ELEMENT_PALETTE: Record<SkillDef['element'], ElementVisualPalette> = {
  fire: {
    primary: '#f97316',
    secondary: '#fde047',
    glow: 'rgba(249, 115, 22, 0.55)',
    surface: '#2a1208',
    label: 'Fogo',
  },
  shadow: {
    primary: '#a855f7',
    secondary: '#e879f9',
    glow: 'rgba(168, 85, 247, 0.58)',
    surface: '#1c0c2b',
    label: 'Sombra',
  },
  lightning: {
    primary: '#38bdf8',
    secondary: '#bae6fd',
    glow: 'rgba(56, 189, 248, 0.58)',
    surface: '#0a1c2e',
    label: 'Raio',
  },
  arcane: {
    primary: '#d946ef',
    secondary: '#f5d0fe',
    glow: 'rgba(217, 70, 239, 0.55)',
    surface: '#230d2e',
    label: 'Arcano',
  },
  ice: {
    primary: '#67e8f9',
    secondary: '#ecfeff',
    glow: 'rgba(103, 232, 249, 0.55)',
    surface: '#08202c',
    label: 'Gelo',
  },
  divine: {
    primary: '#facc15',
    secondary: '#fef9c3',
    glow: 'rgba(250, 204, 21, 0.55)',
    surface: '#261d09',
    label: 'Divino',
  },
  gravity: {
    primary: '#818cf8',
    secondary: '#c4b5fd',
    glow: 'rgba(129, 140, 248, 0.55)',
    surface: '#11102a',
    label: 'Gravidade',
  },
  blood: {
    primary: '#f43f5e',
    secondary: '#fda4af',
    glow: 'rgba(244, 63, 94, 0.58)',
    surface: '#2b0913',
    label: 'Sangue',
  },
  primate: {
    primary: '#f59e0b',
    secondary: '#fef08a',
    glow: 'rgba(245, 158, 11, 0.58)',
    surface: '#261808',
    label: 'Primata',
  },
  tricolor: {
    primary: '#38bdf8',
    secondary: '#f8fafc',
    glow: 'rgba(56, 189, 248, 0.6)',
    surface: '#0b1929',
    label: 'Tricolor',
  },
  colorado: {
    primary: '#ef4444',
    secondary: '#fecaca',
    glow: 'rgba(239, 68, 68, 0.6)',
    surface: '#2b0a0a',
    label: 'Colorado',
  },
};

export const SKILL_ASSET_URLS: Record<SkillArtId, string> = {
  // Core 15 skills
  fireball: '/assets/skills/fireball.webp',
  shadow_slash: '/assets/skills/shadow_slash.webp',
  meteor_shower: '/assets/skills/meteor_shower.webp',
  electric_aura: '/assets/skills/electric_aura.webp',
  chain_lightning: '/assets/skills/chain_lightning.webp',
  orbital_blades: '/assets/skills/orbital_blades.webp',
  regeneration: '/assets/skills/regeneration.webp',
  divine_shield: '/assets/skills/divine_shield.webp',
  time_freeze: '/assets/skills/time_freeze.webp',
  arcane_blast: '/assets/skills/arcane_blast.webp',
  life_drain: '/assets/skills/life_drain.webp',
  black_hole: '/assets/skills/black_hole.webp',
  shadow_summon: '/assets/skills/shadow_summon.webp',
  celestial_bolt: '/assets/skills/celestial_bolt.webp',
  demonic_fury: '/assets/skills/demonic_fury.webp',
  // Secret Class: Slatt
  banana_bomb: '/assets/skills/banana_bomb.webp',
  banana_peel: '/assets/skills/banana_peel.webp',
  primate_fury: '/assets/skills/primate_fury.webp',
  banana_rain: '/assets/skills/banana_rain.webp',
  primate_instinct: '/assets/skills/primate_instinct.webp',
  // Secret Class: Farid
  chute_tricolor: '/assets/skills/chute_tricolor.webp',
  imortal_shield: '/assets/skills/imortal_shield.webp',
  avalanche_tricolor: '/assets/skills/avalanche_tricolor.webp',
  gloria_imortal: '/assets/skills/gloria_imortal.webp',
  espirito_imortal: '/assets/skills/espirito_imortal.webp',
  // Secret Class: Baldasso
  chute_colorado: '/assets/skills/chute_colorado.webp',
  muralha_colorada: '/assets/skills/muralha_colorada.webp',
  furia_beira_rio: '/assets/skills/furia_beira_rio.webp',
  inferno_colorado: '/assets/skills/inferno_colorado.webp',
  sangue_colorado: '/assets/skills/sangue_colorado.webp',
  // 5 Synergies
  fire_tornado: '/assets/skills/fire_tornado.webp',
  glacial_storm: '/assets/skills/glacial_storm.webp',
  vampiric_aura: '/assets/skills/vampiric_aura.webp',
  supernova: '/assets/skills/supernova.webp',
  assassin_legion: '/assets/skills/assassin_legion.webp',
  // Core Mobility
  dash: '/assets/skills/dash.webp',
};

export function getSkillAssetUrl(artId: SkillArtId): string {
  return SKILL_ASSET_URLS[artId];
}

export function getSkillElementPalette(skillId: SkillId): ElementVisualPalette {
  const def = SKILLS[skillId];
  return SKILL_ELEMENT_PALETTE[def.element];
}

/**
 * Returns the visual evolution stage (1, 2, or 3) matching the skill's
 * evolution milestones in `SKILLS[skillId].evolutions`.
 */
export function getSkillVisualTier(skillId: SkillId, level: number): SkillVisualTier {
  const def = SKILLS[skillId];
  if (level >= def.evolutions[2].minLevel) return 3;
  if (level >= def.evolutions[1].minLevel) return 2;
  return 1;
}

/**
 * Computes the visual frame grade for a skill icon based on evolution tier,
 * level, offer rarity, and active synergy empowerment. Purely visual.
 */
export function getSkillVisualGrade(params: {
  skillId?: SkillId;
  level?: number;
  rarity?: Rarity;
  hasSynergy?: boolean;
}): SkillVisualGrade {
  const { skillId, level = 1, rarity, hasSynergy = false } = params;
  const tier: SkillVisualTier = skillId ? getSkillVisualTier(skillId, level) : 1;

  if (rarity === 'mythic' || level >= 9 || (tier === 3 && hasSynergy)) {
    return 'mythic';
  }
  if (rarity === 'legendary' || tier === 3 || (tier === 2 && hasSynergy)) {
    return 'legendary';
  }
  if (rarity === 'epic' || tier === 2 || hasSynergy) {
    return 'ascended';
  }
  if (rarity === 'rare' || level >= 2) {
    return 'evolved';
  }
  return 'base';
}

export interface SkillFrameVisualSpec {
  grade: SkillVisualGrade;
  borderGradient: string;
  outerGlow: string;
  innerRingColor: string;
  pipCount: 1 | 2 | 3;
  showGlint: boolean;
  showAura: boolean;
  showCornerFiligree: boolean;
  gradeLabel: string | null;
}

export function getSkillFrameSpec(
  grade: SkillVisualGrade,
  accentColor: string,
  tier: SkillVisualTier
): SkillFrameVisualSpec {
  switch (grade) {
    case 'mythic':
      return {
        grade,
        borderGradient: `linear-gradient(145deg, #fff4c2 0%, #f59e0b 26%, #e879f9 58%, ${accentColor} 84%, #fef08a 100%)`,
        outerGlow: `0 0 14px rgba(232, 121, 249, 0.55), 0 0 6px ${accentColor}88`,
        innerRingColor: 'rgba(255, 244, 194, 0.72)',
        pipCount: 3,
        showGlint: true,
        showAura: true,
        showCornerFiligree: true,
        gradeLabel: 'Mítica',
      };
    case 'legendary':
      return {
        grade,
        borderGradient: `linear-gradient(145deg, #fff2bf 0%, #f59e0b 45%, ${accentColor} 82%, #92400e 100%)`,
        outerGlow: `0 0 12px rgba(245, 158, 11, 0.52), 0 0 5px ${accentColor}66`,
        innerRingColor: 'rgba(253, 224, 71, 0.58)',
        pipCount: tier === 3 ? 3 : 2,
        showGlint: true,
        showAura: true,
        showCornerFiligree: true,
        gradeLabel: 'Lendária',
      };
    case 'ascended':
      return {
        grade,
        borderGradient: `linear-gradient(155deg, #f3d58c 0%, ${accentColor} 52%, #6d28d9 100%)`,
        outerGlow: `0 0 8px ${accentColor}48`,
        innerRingColor: 'rgba(233, 213, 255, 0.42)',
        pipCount: tier >= 2 ? 2 : 1,
        showGlint: true,
        showAura: false,
        showCornerFiligree: false,
        gradeLabel: 'Evoluída',
      };
    case 'evolved':
      return {
        grade,
        borderGradient: `linear-gradient(160deg, #e5c47a 0%, ${accentColor}cc 62%, #3a3147 100%)`,
        outerGlow: `0 0 6px ${accentColor}30`,
        innerRingColor: 'rgba(247, 222, 156, 0.28)',
        pipCount: tier,
        showGlint: false,
        showAura: false,
        showCornerFiligree: false,
        gradeLabel: null,
      };
    case 'base':
    default:
      return {
        grade: 'base',
        borderGradient: `linear-gradient(160deg, rgba(212, 175, 95, 0.72) 0%, ${accentColor}88 55%, rgba(54, 46, 68, 0.92) 100%)`,
        outerGlow: 'none',
        innerRingColor: 'rgba(247, 222, 156, 0.18)',
        pipCount: 1,
        showGlint: false,
        showAura: false,
        showCornerFiligree: false,
        gradeLabel: null,
      };
  }
}

export function isSkillPartOfActiveSynergy(
  skillId: SkillId,
  activeSynergies: SynergyId[]
): boolean {
  if (!activeSynergies.length) return false;
  for (const syn of SYNERGIES) {
    if (activeSynergies.includes(syn.id) && syn.requiresSkills.includes(skillId)) {
      return true;
    }
  }
  return false;
}

export function getSkillEvolutionProgressLabel(skillId: SkillId, level: number): string {
  const tier = getSkillVisualTier(skillId, Math.max(1, level));
  if (tier === 3) return 'Estágio III · Suprema';
  if (tier === 2) return 'Estágio II · Evoluída';
  return 'Estágio I · Base';
}
