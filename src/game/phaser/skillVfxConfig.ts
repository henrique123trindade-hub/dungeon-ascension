import { SKILLS } from '../data/skills';
import { getSkillVisualGrade, getSkillVisualTier, isSkillPartOfActiveSynergy } from '../data/skillVisuals';
import type { SettingsData, SkillId, SynergyId } from '../types';

export type GraphicsQuality = SettingsData['graphicsQuality'];

export type VfxElement =
  | 'fire'
  | 'ice'
  | 'lightning'
  | 'shadow'
  | 'arcane'
  | 'divine'
  | 'blood'
  | 'gravity'
  | 'physical'
  | 'primate'
  | 'tricolor'
  | 'colorado';

export type VfxTier = 1 | 2 | 3;
export type VfxGrade = 'common' | 'rare' | 'legendary' | 'mythic';

export interface ElementVfxPalette {
  core: number; // White-hot / bright focal flash
  primary: number; // Main elemental hue
  secondary: number; // Rich darker accent / outer rim
  smoke: number; // Atmospheric smoke / frost mist / dust tint
  damageHex: string; // Optional accent hex
}

export const ELEMENT_VFX_PALETTES: Record<VfxElement, ElementVfxPalette> = {
  fire: {
    core: 0xfff7ed,
    primary: 0xf97316,
    secondary: 0xdc2626,
    smoke: 0x2b1714,
    damageHex: '#fb923c',
  },
  ice: {
    core: 0xf0f9ff,
    primary: 0x67e8f9,
    secondary: 0x0284c7,
    smoke: 0xbae6fd,
    damageHex: '#67e8f9',
  },
  lightning: {
    core: 0xffffff,
    primary: 0x38bdf8,
    secondary: 0x2563eb,
    smoke: 0xe0f2fe,
    damageHex: '#7dd3fc',
  },
  shadow: {
    core: 0xf5d0fe,
    primary: 0xa855f7,
    secondary: 0x4c1d95,
    smoke: 0x180a26,
    damageHex: '#c084fc',
  },
  arcane: {
    core: 0xfdf4ff,
    primary: 0xd946ef,
    secondary: 0x7e22ce,
    smoke: 0x2a103b,
    damageHex: '#e879f9',
  },
  divine: {
    core: 0xfefce8,
    primary: 0xfacc15,
    secondary: 0xd97706,
    smoke: 0xfef08a,
    damageHex: '#fde047',
  },
  blood: {
    core: 0xffe4e6,
    primary: 0xf43f5e,
    secondary: 0x881337,
    smoke: 0x290812,
    damageHex: '#fb7185',
  },
  gravity: {
    core: 0xede9fe,
    primary: 0x818cf8,
    secondary: 0x312e81,
    smoke: 0x130c29,
    damageHex: '#a5b4fc',
  },
  physical: {
    core: 0xf8fafc,
    primary: 0xcbd5e1,
    secondary: 0xfdba74,
    smoke: 0x78716c,
    damageHex: '#f8fafc',
  },
  primate: {
    core: 0xfefce8,
    primary: 0xfacc15,
    secondary: 0xea580c,
    smoke: 0x422006,
    damageHex: '#facc15',
  },
  tricolor: {
    core: 0xf8fafc,
    primary: 0x38bdf8,
    secondary: 0x0369a1,
    smoke: 0x0f172a,
    damageHex: '#38bdf8',
  },
  colorado: {
    core: 0xfff5f5,
    primary: 0xef4444,
    secondary: 0xb91c1c,
    smoke: 0x2e0b0b,
    damageHex: '#f87171',
  },
};

export interface SkillVfxProfile {
  skillId?: SkillId;
  element: VfxElement;
  tier: VfxTier;
  grade: VfxGrade;
  palette: ElementVfxPalette;
  hasSynergy: boolean;
  /** Visual scale multiplier for rings/flares (never alters gameplay hitboxes) */
  scaleMult: number;
  /** Number of concentric shockwave layers */
  ringLayers: 1 | 2 | 3;
  /** Secondary lightning branches for chain/celestial arcs */
  forkCount: number;
  /** Whether to project a brief dark-fantasy ground rune ring on cast/detonation */
  hasRuneCircle: boolean;
  /** Multiplier for particle count (strictly bounded for readability) */
  particleDensity: number;
  /** Max particle cap per burst to keep combat readable */
  maxBurstParticles: number;
  /** Restrained camera shake impulse */
  shakeImpulse: number;
}

export function resolveVfxElementFromSkill(skillId: SkillId): VfxElement {
  const def = SKILLS[skillId];
  if (skillId === 'orbital_blades') return 'physical';
  return def.element as VfxElement;
}

export function resolveVfxElementFromTexture(textureKey: string): VfxElement {
  switch (textureKey) {
    case 'proj_fireball':
    case 'proj_meteor':
      return 'fire';
    case 'proj_shadow_wave':
    case 'proj_soul':
      return 'shadow';
    case 'proj_arcane':
      return 'arcane';
    case 'proj_banana':
    case 'proj_banana_bomb':
      return 'primate';
    case 'proj_ball_blue':
    case 'proj_ball_tricolor_heavy':
      return 'tricolor';
    case 'proj_ball_red':
    case 'proj_ball_fire':
      return 'colorado';
    case 'proj_orbital':
    case 'proj_dagger':
    case 'proj_arrow':
    default:
      return 'physical';
  }
}

export function resolveVfxTierFromLevel(level: number): VfxTier {
  if (level >= 7) return 3;
  if (level >= 4) return 2;
  return 1;
}

export function getQualityBudgetMultiplier(quality: GraphicsQuality): number {
  if (quality === 'low') return 0.45;
  if (quality === 'medium') return 0.75;
  return 1.0;
}

export function mapVisualGradeToVfxGrade(
  visualGrade: ReturnType<typeof getSkillVisualGrade>
): VfxGrade {
  switch (visualGrade) {
    case 'mythic':
      return 'mythic';
    case 'legendary':
      return 'legendary';
    case 'ascended':
    case 'evolved':
      return 'rare';
    case 'base':
    default:
      return 'common';
  }
}

export function getSkillVfxProfile(
  skillId: SkillId,
  level: number,
  activeSynergies: SynergyId[] = [],
  graphicsQuality: GraphicsQuality = 'high'
): SkillVfxProfile {
  const safeLv = Math.max(1, level);
  const element = resolveVfxElementFromSkill(skillId);
  const tier = getSkillVisualTier(skillId, safeLv);
  const hasSynergy = isSkillPartOfActiveSynergy(skillId, activeSynergies);
  const visualGrade = getSkillVisualGrade({ skillId, level: safeLv, hasSynergy });
  const grade = mapVisualGradeToVfxGrade(visualGrade);
  const qMult = getQualityBudgetMultiplier(graphicsQuality);

  const scaleMult =
    grade === 'mythic'
      ? 1.24
      : tier === 3
        ? 1.18
        : tier === 2
          ? 1.09
          : 1.0;

  const ringLayers: 1 | 2 | 3 =
    grade === 'mythic' || tier === 3 ? 3 : tier === 2 || hasSynergy ? 2 : 1;

  const forkCount =
    grade === 'mythic' || tier === 3 ? 3 : tier === 2 ? 2 : 1;

  const hasRuneCircle =
    tier >= 2 ||
    hasSynergy ||
    element === 'divine' ||
    element === 'arcane' ||
    element === 'gravity';

  const baseDensity =
    grade === 'mythic'
      ? 1.32
      : tier === 3
        ? 1.2
        : tier === 2
          ? 1.05
          : 0.88;

  const maxBurstParticles = Math.max(
    5,
    Math.min(28, Math.round((tier === 3 ? 22 : tier === 2 ? 16 : 12) * qMult))
  );

  const shakeImpulse =
    grade === 'mythic'
      ? 0.34
      : tier === 3
        ? 0.28
        : tier === 2
          ? 0.21
          : 0.14;

  return {
    skillId,
    element,
    tier,
    grade,
    palette: ELEMENT_VFX_PALETTES[element],
    hasSynergy,
    scaleMult,
    ringLayers,
    forkCount,
    hasRuneCircle,
    particleDensity: baseDensity * qMult,
    maxBurstParticles,
    shakeImpulse,
  };
}

export function buildAdHocVfxProfile(
  element: VfxElement,
  tier: VfxTier = 1,
  graphicsQuality: GraphicsQuality = 'high',
  isMythic = false
): SkillVfxProfile {
  const qMult = getQualityBudgetMultiplier(graphicsQuality);
  const grade: VfxGrade = isMythic
    ? 'mythic'
    : tier === 3
      ? 'legendary'
      : tier === 2
        ? 'rare'
        : 'common';
  return {
    element,
    tier,
    grade,
    palette: ELEMENT_VFX_PALETTES[element],
    hasSynergy: isMythic,
    scaleMult: isMythic ? 1.24 : tier === 3 ? 1.18 : tier === 2 ? 1.09 : 1.0,
    ringLayers: isMythic || tier === 3 ? 3 : tier === 2 ? 2 : 1,
    forkCount: isMythic || tier === 3 ? 3 : tier === 2 ? 2 : 1,
    hasRuneCircle: isMythic || tier >= 2 || element === 'divine' || element === 'arcane',
    particleDensity: (isMythic ? 1.3 : tier === 3 ? 1.18 : tier === 2 ? 1.04 : 0.88) * qMult,
    maxBurstParticles: Math.max(5, Math.min(28, Math.round((tier === 3 ? 22 : tier === 2 ? 16 : 12) * qMult))),
    shakeImpulse: isMythic ? 0.34 : tier === 3 ? 0.28 : tier === 2 ? 0.2 : 0.14,
  };
}
