import type { CSSProperties } from 'react';
import type { AvatarId } from '../game/types';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

export type PodiumRank = 1 | 2 | 3;

export interface PodiumParticleSpec {
  id: string;
  kind: 'rise' | 'orbit';
  shape: 'spark' | 'diamond' | 'orb';
  sizePx: number;
  color: string;
  glowColor: string;
  durationSec: number;
  delaySec: number;
  peakOpacity: number;
  /** Starting/trajectory coordinates for rising embers */
  x0?: number;
  y0?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  x3?: number;
  y3?: number;
  /** Starting angle & radius for orbiting arcane wisps */
  startDeg?: number;
  radiusPx?: number;
}

export interface PodiumAuraConfig {
  rank: PodiumRank;
  themeName: string;
  haloGradient: string;
  secondaryHaloGradient: string;
  ringPrimary: string;
  ringSecondary: string;
  frameShadow: string;
  glintGradient: string;
  auraDurationSec: number;
  orbitDurationSec: number;
  orbitDirection: 'cw' | 'ccw';
  particles: ReadonlyArray<PodiumParticleSpec>;
}

const PODIUM_AURA_CONFIGS: Record<PodiumRank, PodiumAuraConfig> = {
  // 1º Lugar: Brilho Dourado Solar & Centelhas Imperiais
  1: {
    rank: 1,
    themeName: 'Brilho Dourado Solar',
    haloGradient:
      'radial-gradient(circle, rgba(254, 240, 138, 0.52) 0%, rgba(234, 179, 8, 0.34) 44%, rgba(180, 83, 9, 0.08) 72%, transparent 100%)',
    secondaryHaloGradient:
      'radial-gradient(circle, rgba(255, 251, 235, 0.34) 0%, rgba(245, 158, 11, 0.16) 55%, transparent 100%)',
    ringPrimary: '#fde047',
    ringSecondary: '#d97706',
    frameShadow:
      'drop-shadow(0 0 8px rgba(250, 204, 21, 0.62)) drop-shadow(0 0 16px rgba(217, 119, 6, 0.36))',
    glintGradient:
      'linear-gradient(90deg, transparent 0%, rgba(255, 251, 214, 0.72) 50%, transparent 100%)',
    auraDurationSec: 2.8,
    orbitDurationSec: 14,
    orbitDirection: 'cw',
    particles: [
      {
        id: 'g1',
        kind: 'rise',
        shape: 'spark',
        sizePx: 6,
        color: '#fef9c3',
        glowColor: 'rgba(250, 204, 21, 0.9)',
        durationSec: 2.4,
        delaySec: 0,
        peakOpacity: 0.98,
        x0: -15,
        y0: 14,
        x1: -19,
        y1: -2,
        x2: -13,
        y2: -18,
        x3: -17,
        y3: -29,
      },
      {
        id: 'g2',
        kind: 'rise',
        shape: 'diamond',
        sizePx: 5,
        color: '#fde047',
        glowColor: 'rgba(245, 158, 11, 0.85)',
        durationSec: 2.7,
        delaySec: 0.55,
        peakOpacity: 0.95,
        x0: 14,
        y0: 15,
        x1: 18,
        y1: -1,
        x2: 12,
        y2: -17,
        x3: 16,
        y3: -28,
      },
      {
        id: 'g3',
        kind: 'rise',
        shape: 'orb',
        sizePx: 3.5,
        color: '#fffbeb',
        glowColor: 'rgba(250, 204, 21, 0.95)',
        durationSec: 2.1,
        delaySec: 1.15,
        peakOpacity: 0.92,
        x0: -4,
        y0: 17,
        x1: -8,
        y1: 0,
        x2: -2,
        y2: -16,
        x3: -6,
        y3: -28,
      },
      {
        id: 'g4',
        kind: 'rise',
        shape: 'spark',
        sizePx: 5.5,
        color: '#fcd34d',
        glowColor: 'rgba(234, 179, 8, 0.85)',
        durationSec: 2.9,
        delaySec: 1.7,
        peakOpacity: 0.9,
        x0: 7,
        y0: 16,
        x1: 12,
        y1: -2,
        x2: 5,
        y2: -19,
        x3: 9,
        y3: -30,
      },
      {
        id: 'g5',
        kind: 'rise',
        shape: 'orb',
        sizePx: 3,
        color: '#fef08a',
        glowColor: 'rgba(251, 191, 36, 0.9)',
        durationSec: 2.3,
        delaySec: 0.85,
        peakOpacity: 0.88,
        x0: -20,
        y0: 6,
        x1: -24,
        y1: -8,
        x2: -20,
        y2: -21,
        x3: -23,
        y3: -29,
      },
      {
        id: 'g6',
        kind: 'rise',
        shape: 'diamond',
        sizePx: 4,
        color: '#fbbf24',
        glowColor: 'rgba(245, 158, 11, 0.85)',
        durationSec: 2.5,
        delaySec: 2.05,
        peakOpacity: 0.86,
        x0: 21,
        y0: 5,
        x1: 24,
        y1: -9,
        x2: 19,
        y2: -20,
        x3: 22,
        y3: -28,
      },
      {
        id: 'g7',
        kind: 'orbit',
        shape: 'spark',
        sizePx: 5,
        color: '#fef9c3',
        glowColor: 'rgba(250, 204, 21, 0.95)',
        durationSec: 3.4,
        delaySec: 0.2,
        peakOpacity: 0.95,
        startDeg: -45,
        radiusPx: 27,
      },
      {
        id: 'g8',
        kind: 'orbit',
        shape: 'diamond',
        sizePx: 4,
        color: '#fde047',
        glowColor: 'rgba(234, 179, 8, 0.9)',
        durationSec: 3.8,
        delaySec: 1.9,
        peakOpacity: 0.9,
        startDeg: 135,
        radiusPx: 27,
      },
    ],
  },

  // 2º Lugar: Aura Arcana Roxa & Prata Astral (Núcleo da Ascensão)
  2: {
    rank: 2,
    themeName: 'Aura Arcana Roxa',
    haloGradient:
      'radial-gradient(circle, rgba(216, 180, 254, 0.46) 0%, rgba(168, 85, 247, 0.34) 45%, rgba(107, 33, 168, 0.08) 74%, transparent 100%)',
    secondaryHaloGradient:
      'radial-gradient(circle, rgba(226, 232, 240, 0.28) 0%, rgba(192, 132, 252, 0.16) 58%, transparent 100%)',
    ringPrimary: '#d8b4fe',
    ringSecondary: '#9333ea',
    frameShadow:
      'drop-shadow(0 0 8px rgba(192, 132, 252, 0.6)) drop-shadow(0 0 15px rgba(147, 51, 234, 0.38))',
    glintGradient:
      'linear-gradient(90deg, transparent 0%, rgba(243, 232, 255, 0.68) 50%, transparent 100%)',
    auraDurationSec: 3.2,
    orbitDurationSec: 17,
    orbitDirection: 'ccw',
    particles: [
      {
        id: 'a1',
        kind: 'orbit',
        shape: 'diamond',
        sizePx: 5,
        color: '#f3e8ff',
        glowColor: 'rgba(192, 132, 252, 0.95)',
        durationSec: 3.5,
        delaySec: 0,
        peakOpacity: 0.95,
        startDeg: -20,
        radiusPx: 26,
      },
      {
        id: 'a2',
        kind: 'orbit',
        shape: 'orb',
        sizePx: 4,
        color: '#c084fc',
        glowColor: 'rgba(168, 85, 247, 0.9)',
        durationSec: 3.9,
        delaySec: 1.3,
        peakOpacity: 0.9,
        startDeg: 110,
        radiusPx: 27,
      },
      {
        id: 'a3',
        kind: 'orbit',
        shape: 'spark',
        sizePx: 5,
        color: '#e2e8f0',
        glowColor: 'rgba(216, 180, 254, 0.92)',
        durationSec: 4.1,
        delaySec: 2.4,
        peakOpacity: 0.92,
        startDeg: 225,
        radiusPx: 26,
      },
      {
        id: 'a4',
        kind: 'rise',
        shape: 'diamond',
        sizePx: 4.5,
        color: '#d8b4fe',
        glowColor: 'rgba(168, 85, 247, 0.88)',
        durationSec: 2.8,
        delaySec: 0.4,
        peakOpacity: 0.92,
        x0: -14,
        y0: 14,
        x1: -18,
        y1: -2,
        x2: -13,
        y2: -17,
        x3: -16,
        y3: -27,
      },
      {
        id: 'a5',
        kind: 'rise',
        shape: 'orb',
        sizePx: 3.5,
        color: '#f5d0fe',
        glowColor: 'rgba(192, 132, 252, 0.9)',
        durationSec: 2.6,
        delaySec: 1.5,
        peakOpacity: 0.88,
        x0: 15,
        y0: 13,
        x1: 19,
        y1: -3,
        x2: 14,
        y2: -18,
        x3: 17,
        y3: -27,
      },
      {
        id: 'a6',
        kind: 'rise',
        shape: 'spark',
        sizePx: 4.5,
        color: '#e9d5ff',
        glowColor: 'rgba(147, 51, 234, 0.85)',
        durationSec: 3.0,
        delaySec: 2.1,
        peakOpacity: 0.85,
        x0: 2,
        y0: 16,
        x1: -3,
        y1: -1,
        x2: 4,
        y2: -16,
        x3: 0,
        y3: -27,
      },
    ],
  },

  // 3º Lugar: Brasas de Bronze Forjado & Âmbar
  3: {
    rank: 3,
    themeName: 'Brasas de Bronze Forjado',
    haloGradient:
      'radial-gradient(circle, rgba(253, 186, 116, 0.44) 0%, rgba(217, 119, 6, 0.3) 45%, rgba(124, 45, 18, 0.08) 74%, transparent 100%)',
    secondaryHaloGradient:
      'radial-gradient(circle, rgba(255, 237, 213, 0.24) 0%, rgba(234, 88, 12, 0.14) 56%, transparent 100%)',
    ringPrimary: '#fdba74',
    ringSecondary: '#c2410c',
    frameShadow:
      'drop-shadow(0 0 7px rgba(251, 146, 60, 0.56)) drop-shadow(0 0 13px rgba(194, 65, 12, 0.34))',
    glintGradient:
      'linear-gradient(90deg, transparent 0%, rgba(255, 237, 213, 0.62) 50%, transparent 100%)',
    auraDurationSec: 3.5,
    orbitDurationSec: 20,
    orbitDirection: 'cw',
    particles: [
      {
        id: 'b1',
        kind: 'rise',
        shape: 'diamond',
        sizePx: 4.5,
        color: '#fed7aa',
        glowColor: 'rgba(251, 146, 60, 0.9)',
        durationSec: 2.6,
        delaySec: 0,
        peakOpacity: 0.92,
        x0: -13,
        y0: 14,
        x1: -17,
        y1: -1,
        x2: -11,
        y2: -16,
        x3: -15,
        y3: -26,
      },
      {
        id: 'b2',
        kind: 'rise',
        shape: 'orb',
        sizePx: 3.5,
        color: '#fb923c',
        glowColor: 'rgba(234, 88, 12, 0.9)',
        durationSec: 2.9,
        delaySec: 0.75,
        peakOpacity: 0.88,
        x0: 13,
        y0: 15,
        x1: 17,
        y1: 0,
        x2: 12,
        y2: -15,
        x3: 15,
        y3: -25,
      },
      {
        id: 'b3',
        kind: 'rise',
        shape: 'spark',
        sizePx: 4.5,
        color: '#ffedd5',
        glowColor: 'rgba(251, 146, 60, 0.92)',
        durationSec: 2.4,
        delaySec: 1.45,
        peakOpacity: 0.9,
        x0: 0,
        y0: 16,
        x1: 5,
        y1: -2,
        x2: -2,
        y2: -16,
        x3: 3,
        y3: -26,
      },
      {
        id: 'b4',
        kind: 'rise',
        shape: 'orb',
        sizePx: 3,
        color: '#fdba74',
        glowColor: 'rgba(217, 119, 6, 0.85)',
        durationSec: 3.1,
        delaySec: 2.0,
        peakOpacity: 0.84,
        x0: -19,
        y0: 7,
        x1: -22,
        y1: -6,
        x2: -18,
        y2: -18,
        x3: -21,
        y3: -25,
      },
      {
        id: 'b5',
        kind: 'orbit',
        shape: 'diamond',
        sizePx: 4,
        color: '#fed7aa',
        glowColor: 'rgba(251, 146, 60, 0.88)',
        durationSec: 4.0,
        delaySec: 0.9,
        peakOpacity: 0.86,
        startDeg: 40,
        radiusPx: 25,
      },
    ],
  },
};

export function getPodiumAuraConfig(rank: PodiumRank): PodiumAuraConfig {
  return PODIUM_AURA_CONFIGS[rank];
}

interface PodiumAvatarAuraProps {
  avatarId: AvatarId;
  rank: PodiumRank;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SCALE_BY_SIZE: Record<'sm' | 'md' | 'lg', number> = {
  sm: 0.72,
  md: 1,
  lg: 1.32,
};

const WRAPPER_PADDING: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'p-1.5',
  md: 'p-2.5',
  lg: 'p-3.5',
};

function renderParticleGlyph(particle: PodiumParticleSpec) {
  if (particle.shape === 'spark') {
    return (
      <svg
        width={particle.sizePx * 1.65}
        height={particle.sizePx * 1.65}
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
        style={{ filter: `drop-shadow(0 0 3px ${particle.glowColor})` }}
      >
        <path
          d="M6 0.6 L7.3 4.7 L11.4 6 L7.3 7.3 L6 11.4 L4.7 7.3 L0.6 6 L4.7 4.7 Z"
          fill={particle.color}
        />
      </svg>
    );
  }

  if (particle.shape === 'diamond') {
    return (
      <span
        className="block rotate-45"
        style={{
          width: `${particle.sizePx}px`,
          height: `${particle.sizePx}px`,
          backgroundColor: particle.color,
          boxShadow: `0 0 6px ${particle.glowColor}`,
        }}
      />
    );
  }

  return (
    <span
      className="block rounded-full"
      style={{
        width: `${particle.sizePx}px`,
        height: `${particle.sizePx}px`,
        backgroundColor: particle.color,
        boxShadow: `0 0 6px ${particle.glowColor}`,
      }}
    />
  );
}

/**
 * Prestige aura & particle halo rendered around Top 3 player avatars in the Hall dos Ascendentes.
 * - #1: Solar gold radiance, forged runic ring, rising golden embers & sparks
 * - #2: Arcane violet & astral silver aura, counter-rotating mystic ring, swirling crystal wisps
 * - #3: Molten bronze & copper-amber glow, rising forge sparks
 */
export function PodiumAvatarAura({
  avatarId,
  rank,
  size = 'md',
  className = '',
}: PodiumAvatarAuraProps) {
  const cfg = getPodiumAuraConfig(rank);
  const scale = SCALE_BY_SIZE[size];
  const visibleParticles =
    size === 'sm' ? cfg.particles.slice(0, 4) : cfg.particles;

  return (
    <div
      data-testid={`podium-avatar-aura-${rank}`}
      data-aura-rank={rank}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${WRAPPER_PADDING[size]} ${className}`}
    >
      {/* Layer 1: Breathing outer radial aura */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 rounded-full podium-aura-breath"
        style={
          {
            background: cfg.haloGradient,
            '--aura-duration': `${cfg.auraDurationSec}s`,
          } as CSSProperties
        }
      />

      {/* Layer 2: Soft inner luminance core */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full opacity-90"
        style={{ background: cfg.secondaryHaloGradient }}
      />

      {/* Layer 3: Orbiting engraved runic filigree ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 72 72"
        fill="none"
        className={`pointer-events-none absolute inset-0 w-full h-full ${
          cfg.orbitDirection === 'cw' ? 'podium-orbit-cw' : 'podium-orbit-ccw'
        }`}
        style={{ '--orbit-duration': `${cfg.orbitDurationSec}s` } as CSSProperties}
      >
        <circle
          cx="36"
          cy="36"
          r="31"
          stroke={cfg.ringPrimary}
          strokeOpacity={rank === 1 ? 0.55 : 0.46}
          strokeWidth="1"
          strokeDasharray={rank === 1 ? '6 5 2 5' : rank === 2 ? '8 6' : '5 7'}
        />
        <circle
          cx="36"
          cy="36"
          r="26.5"
          stroke={cfg.ringSecondary}
          strokeOpacity="0.38"
          strokeWidth="0.75"
          strokeDasharray="2 6"
        />
        {/* Cardinal prestige diamond ticks */}
        <path d="M36 2.5 L38 5 L36 7.5 L34 5 Z" fill={cfg.ringPrimary} fillOpacity="0.92" />
        <path d="M36 64.5 L38 67 L36 69.5 L34 67 Z" fill={cfg.ringPrimary} fillOpacity="0.92" />
        <path d="M2.5 36 L5 34 L7.5 36 L5 38 Z" fill={cfg.ringSecondary} fillOpacity="0.88" />
        <path d="M64.5 36 L67 34 L69.5 36 L67 38 Z" fill={cfg.ringSecondary} fillOpacity="0.88" />
      </svg>

      {/* Layer 4: Avatar badge with rank-matched luminous drop shadow + periodic metallic glint */}
      <div className="relative z-10" style={{ filter: cfg.frameShadow }}>
        <div className="relative overflow-hidden rpg-chamfer-xs">
          <PlayerAvatarBadge
            avatarId={avatarId}
            size={size}
            className={size === 'sm' ? 'w-8 h-8' : ''}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/2 podium-glint-sweep"
            style={{ background: cfg.glintGradient }}
          />
        </div>
      </div>

      {/* Layer 5: Floating / Orbiting prestige particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-visible"
      >
        {visibleParticles.map((p) => {
          if (p.kind === 'orbit') {
            const r = Math.round((p.radiusPx ?? 26) * scale);
            return (
              <span
                key={p.id}
                className="absolute podium-particle-orbit"
                style={
                  {
                    '--p-start': `${p.startDeg ?? 0}deg`,
                    '--p-radius': `${r}px`,
                    '--p-dur': `${p.durationSec}s`,
                    '--p-delay': `${p.delaySec}s`,
                    '--p-peak': p.peakOpacity,
                  } as CSSProperties
                }
              >
                {renderParticleGlyph(p)}
              </span>
            );
          }

          return (
            <span
              key={p.id}
              className="absolute podium-particle-rise"
              style={
                {
                  '--p-x0': `${Math.round((p.x0 ?? 0) * scale)}px`,
                  '--p-y0': `${Math.round((p.y0 ?? 10) * scale)}px`,
                  '--p-x1': `${Math.round((p.x1 ?? 0) * scale)}px`,
                  '--p-y1': `${Math.round((p.y1 ?? -2) * scale)}px`,
                  '--p-x2': `${Math.round((p.x2 ?? 0) * scale)}px`,
                  '--p-y2': `${Math.round((p.y2 ?? -16) * scale)}px`,
                  '--p-x3': `${Math.round((p.x3 ?? 0) * scale)}px`,
                  '--p-y3': `${Math.round((p.y3 ?? -26) * scale)}px`,
                  '--p-dur': `${p.durationSec}s`,
                  '--p-delay': `${p.delaySec}s`,
                  '--p-peak': p.peakOpacity,
                } as CSSProperties
              }
            >
              {renderParticleGlyph(p)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
