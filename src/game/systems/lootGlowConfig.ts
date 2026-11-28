import type { Rarity, SettingsData } from '../types';

export type GraphicsQuality = SettingsData['graphicsQuality'];

export interface LootGlowParticleProfile {
  rarity: Rarity;
  /** Primary rarity hex color (0xRRGGBB) */
  primaryColor: number;
  /** Secondary highlight/ember tint for multi-tone glow shimmer */
  secondaryColor: number;
  /** Angular frequency (rad/s) of the persistent pulsing aura & ring */
  pulseFrequency: number;
  /** Minimum & maximum alpha of the underlying soft aura glow */
  auraAlphaMin: number;
  auraAlphaMax: number;
  /** Minimum & maximum scale multiplier applied to the base aura scale */
  auraScaleMin: number;
  auraScaleMax: number;
  /** Amplitude of the ground halo ring scale breathing */
  ringScalePulse: number;
  /** Base seconds between persistent particle emissions (always > 0 for all rarities) */
  emitIntervalSec: number;
  /** Number of glowing particles spawned per emission pulse */
  particlesPerPulse: number;
  /** Particle lifetime bounds in seconds */
  particleLifeMin: number;
  particleLifeMax: number;
  /** Upward drift velocity bounds in px/s */
  riseSpeedMin: number;
  riseSpeedMax: number;
  /** Subtle horizontal sway amplitude (px/s) and frequency (rad/s) */
  swayAmplitude: number;
  swayFrequency: number;
  /** Angular orbit speed (rad/s) around item center (0 for simple float, >0 for swirling aura) */
  orbitSpeed: number;
  /** Spawn ellipse radii around the ground drop anchor */
  spawnRadiusX: number;
  spawnRadiusY: number;
  /** Scale bounds of emitted mote/spark particles */
  particleScaleMin: number;
  particleScaleMax: number;
  /** Probability [0..1] of spawning a crisp diamond spark instead of a soft orb mote */
  sparkAccentChance: number;
  /** Initial burst particle count when the item hits the ground */
  dropBurstCount: number;
  /** Celebratory burst particle count when collected */
  collectBurstCount: number;
}

export interface LootPulseState {
  /** Normalized [0..1] primary breathing pulse */
  pulse: number;
  /** Normalized [0..1] faster harmonic shimmer */
  shimmer: number;
  /** Computed aura alpha in [auraAlphaMin, auraAlphaMax] */
  auraAlpha: number;
  /** Computed aura scale multiplier in [auraScaleMin, auraScaleMax] */
  auraScaleMultiplier: number;
  /** Computed ground ring scale */
  ringScale: number;
  /** Combined glow intensity [0..1] */
  glowIntensity: number;
}

export interface QualityParticleBudget {
  /** Hard cap on simultaneously active loot glow particles */
  maxActiveParticles: number;
  /** Multiplier on emitIntervalSec (> 1 = fewer particles on lower quality) */
  emitIntervalMultiplier: number;
  /** Cap on particles emitted per single emitter tick */
  maxParticlesPerPulseCap: number;
  /** Maximum particles allowed to spawn in a single frame across all drops */
  maxSpawnsPerFrame: number;
  /** Whether particles run orbital spiral kinematics */
  allowOrbit: boolean;
}

export interface CullRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const LOOT_GLOW_POOL_CAPACITY = 160;

const LOOT_GLOW_PROFILES: Record<Rarity, LootGlowParticleProfile> = {
  common: {
    rarity: 'common',
    primaryColor: 0xcbd5e1,
    secondaryColor: 0xf1f5f9,
    pulseFrequency: 2.35,
    auraAlphaMin: 0.22,
    auraAlphaMax: 0.42,
    auraScaleMin: 0.92,
    auraScaleMax: 1.08,
    ringScalePulse: 0.08,
    emitIntervalSec: 0.52,
    particlesPerPulse: 1,
    particleLifeMin: 0.65,
    particleLifeMax: 0.95,
    riseSpeedMin: 16,
    riseSpeedMax: 28,
    swayAmplitude: 8,
    swayFrequency: 3.1,
    orbitSpeed: 0,
    spawnRadiusX: 12,
    spawnRadiusY: 6,
    particleScaleMin: 0.34,
    particleScaleMax: 0.52,
    sparkAccentChance: 0,
    dropBurstCount: 4,
    collectBurstCount: 7,
  },
  uncommon: {
    rarity: 'uncommon',
    primaryColor: 0x4ade80,
    secondaryColor: 0xbbf7d0,
    pulseFrequency: 2.85,
    auraAlphaMin: 0.28,
    auraAlphaMax: 0.54,
    auraScaleMin: 0.93,
    auraScaleMax: 1.12,
    ringScalePulse: 0.1,
    emitIntervalSec: 0.38,
    particlesPerPulse: 1,
    particleLifeMin: 0.7,
    particleLifeMax: 1.05,
    riseSpeedMin: 22,
    riseSpeedMax: 36,
    swayAmplitude: 11,
    swayFrequency: 3.6,
    orbitSpeed: 0.85,
    spawnRadiusX: 14,
    spawnRadiusY: 7,
    particleScaleMin: 0.4,
    particleScaleMax: 0.6,
    sparkAccentChance: 0.12,
    dropBurstCount: 6,
    collectBurstCount: 10,
  },
  rare: {
    rarity: 'rare',
    primaryColor: 0x38bdf8,
    secondaryColor: 0xbae6fd,
    pulseFrequency: 3.55,
    auraAlphaMin: 0.36,
    auraAlphaMax: 0.68,
    auraScaleMin: 0.93,
    auraScaleMax: 1.16,
    ringScalePulse: 0.13,
    emitIntervalSec: 0.25,
    particlesPerPulse: 2,
    particleLifeMin: 0.78,
    particleLifeMax: 1.18,
    riseSpeedMin: 28,
    riseSpeedMax: 48,
    swayAmplitude: 14,
    swayFrequency: 4.4,
    orbitSpeed: 1.55,
    spawnRadiusX: 16,
    spawnRadiusY: 8,
    particleScaleMin: 0.46,
    particleScaleMax: 0.72,
    sparkAccentChance: 0.28,
    dropBurstCount: 9,
    collectBurstCount: 14,
  },
  epic: {
    rarity: 'epic',
    primaryColor: 0xc084fc,
    secondaryColor: 0xf0abfc,
    pulseFrequency: 4.15,
    auraAlphaMin: 0.42,
    auraAlphaMax: 0.76,
    auraScaleMin: 0.94,
    auraScaleMax: 1.2,
    ringScalePulse: 0.15,
    emitIntervalSec: 0.2,
    particlesPerPulse: 2,
    particleLifeMin: 0.82,
    particleLifeMax: 1.28,
    riseSpeedMin: 34,
    riseSpeedMax: 58,
    swayAmplitude: 16,
    swayFrequency: 4.9,
    orbitSpeed: 2.05,
    spawnRadiusX: 18,
    spawnRadiusY: 9,
    particleScaleMin: 0.52,
    particleScaleMax: 0.8,
    sparkAccentChance: 0.38,
    dropBurstCount: 12,
    collectBurstCount: 18,
  },
  legendary: {
    rarity: 'legendary',
    primaryColor: 0xf59e0b,
    secondaryColor: 0xfef08a,
    pulseFrequency: 4.9,
    auraAlphaMin: 0.52,
    auraAlphaMax: 0.9,
    auraScaleMin: 0.94,
    auraScaleMax: 1.26,
    ringScalePulse: 0.18,
    emitIntervalSec: 0.13,
    particlesPerPulse: 3,
    particleLifeMin: 0.9,
    particleLifeMax: 1.42,
    riseSpeedMin: 44,
    riseSpeedMax: 78,
    swayAmplitude: 19,
    swayFrequency: 5.5,
    orbitSpeed: 2.7,
    spawnRadiusX: 22,
    spawnRadiusY: 11,
    particleScaleMin: 0.58,
    particleScaleMax: 0.92,
    sparkAccentChance: 0.52,
    dropBurstCount: 16,
    collectBurstCount: 22,
  },
  mythic: {
    rarity: 'mythic',
    primaryColor: 0xf43f5e,
    secondaryColor: 0xfde047,
    pulseFrequency: 5.65,
    auraAlphaMin: 0.6,
    auraAlphaMax: 0.98,
    auraScaleMin: 0.95,
    auraScaleMax: 1.32,
    ringScalePulse: 0.22,
    emitIntervalSec: 0.1,
    particlesPerPulse: 3,
    particleLifeMin: 0.98,
    particleLifeMax: 1.55,
    riseSpeedMin: 52,
    riseSpeedMax: 92,
    swayAmplitude: 22,
    swayFrequency: 6.2,
    orbitSpeed: 3.15,
    spawnRadiusX: 25,
    spawnRadiusY: 12,
    particleScaleMin: 0.64,
    particleScaleMax: 1.0,
    sparkAccentChance: 0.62,
    dropBurstCount: 22,
    collectBurstCount: 28,
  },
};

export function getLootGlowProfile(rarity: Rarity): LootGlowParticleProfile {
  return LOOT_GLOW_PROFILES[rarity] ?? LOOT_GLOW_PROFILES.common;
}

export function computeLootPulseState(
  ageSec: number,
  profile: LootGlowParticleProfile,
  phaseOffset = 0
): LootPulseState {
  const safeAge = Number.isFinite(ageSec) && ageSec >= 0 ? ageSec : 0;
  const phase = safeAge * profile.pulseFrequency + phaseOffset;
  const pulse = 0.5 + 0.5 * Math.sin(phase);
  const shimmer = 0.5 + 0.5 * Math.sin(phase * 1.65 + 1.1);
  const glowIntensity = pulse * 0.72 + shimmer * 0.28;

  const auraAlpha =
    profile.auraAlphaMin + (profile.auraAlphaMax - profile.auraAlphaMin) * pulse;
  const auraScaleMultiplier =
    profile.auraScaleMin + (profile.auraScaleMax - profile.auraScaleMin) * pulse;
  const ringScale = 0.94 + pulse * profile.ringScalePulse;

  return {
    pulse,
    shimmer,
    auraAlpha,
    auraScaleMultiplier,
    ringScale,
    glowIntensity,
  };
}

export function getQualityParticleBudget(quality: GraphicsQuality): QualityParticleBudget {
  if (quality === 'low') {
    return {
      maxActiveParticles: 40,
      emitIntervalMultiplier: 1.85,
      maxParticlesPerPulseCap: 1,
      maxSpawnsPerFrame: 6,
      allowOrbit: false,
    };
  }
  if (quality === 'medium') {
    return {
      maxActiveParticles: 96,
      emitIntervalMultiplier: 1.25,
      maxParticlesPerPulseCap: 2,
      maxSpawnsPerFrame: 12,
      allowOrbit: true,
    };
  }
  return {
    maxActiveParticles: LOOT_GLOW_POOL_CAPACITY,
    emitIntervalMultiplier: 1.0,
    maxParticlesPerPulseCap: 4,
    maxSpawnsPerFrame: 20,
    allowOrbit: true,
  };
}

export function computeLootParticleFrame(
  progress: number,
  baseScale: number,
  pulseFreq: number,
  ageSec: number,
  phase: number
): { alpha: number; scale: number } {
  const t = Math.max(0, Math.min(1, progress));
  // Smooth ease-in over initial 18% of lifetime, quadratic ease-out across remainder
  const fadeIn = t < 0.18 ? t / 0.18 : 1;
  const fadeOut = t > 0.22 ? Math.pow(1 - (t - 0.22) / 0.78, 1.45) : 1;
  const envelope = Math.max(0, Math.min(1, fadeIn * fadeOut));

  // Subtle harmonic twinkle so each glowing mote visibly pulses as it rises
  const twinkle = 0.74 + 0.26 * (0.5 + 0.5 * Math.sin(ageSec * (pulseFreq * 2.1) + phase));
  const alpha = Math.max(0, Math.min(1, envelope * twinkle));
  const scale = Math.max(0.05, baseScale * (0.52 + 0.48 * envelope) * (0.88 + 0.2 * twinkle));

  return { alpha, scale };
}

export function isWithinGlowCullBounds(
  x: number,
  y: number,
  bounds: CullRect | null | undefined,
  margin = 96
): boolean {
  if (!bounds) return true;
  return (
    x >= bounds.left - margin &&
    x <= bounds.right + margin &&
    y >= bounds.top - margin &&
    y <= bounds.bottom + margin
  );
}
