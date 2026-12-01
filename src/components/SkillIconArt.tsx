import { useState } from 'react';
import { SKILLS, SYNERGIES } from '../game/data/skills';
import {
  getSkillAssetUrl,
  getSkillElementPalette,
  getSkillFrameSpec,
  getSkillVisualGrade,
  getSkillVisualTier,
  type SkillArtId,
  type SkillVisualGrade,
} from '../game/data/skillVisuals';
import type { Rarity, SkillId, SynergyId } from '../game/types';

export interface SkillIconProps {
  skillId: SkillId;
  className?: string;
  level?: number;
  rarity?: Rarity;
  hasSynergy?: boolean;
  framed?: boolean;
  dimmed?: boolean;
  ready?: boolean;
  justCast?: boolean;
  justEvolved?: boolean;
  showTierPips?: boolean;
  alt?: string;
}

export interface SynergyIconProps {
  synergyId: SynergyId;
  active?: boolean;
  className?: string;
  framed?: boolean;
}

export interface DashSkillArtProps {
  className?: string;
  dimmed?: boolean;
  ready?: boolean;
  justCast?: boolean;
}

/**
 * Fallback geometric crest used strictly if an image asset fails to load.
 */
function FallbackCrest({ color, label }: { color: string; label: string }) {
  return (
    <span
      className="w-full h-full flex items-center justify-center font-display font-bold text-xs select-none"
      style={{
        background: `radial-gradient(circle at 50% 35%, ${color}44 0%, #100b1a 78%)`,
        color,
      }}
      aria-hidden="true"
    >
      {label.slice(0, 2).toUpperCase()}
    </span>
  );
}

interface IllustratedArtFrameProps {
  artId: SkillArtId;
  alt: string;
  accentColor: string;
  surfaceColor: string;
  grade: SkillVisualGrade;
  tier: 1 | 2 | 3;
  className?: string;
  framed?: boolean;
  dimmed?: boolean;
  ready?: boolean;
  justCast?: boolean;
  justEvolved?: boolean;
  showTierPips?: boolean;
  hasSynergy?: boolean;
}

function IllustratedArtFrame({
  artId,
  alt,
  accentColor,
  surfaceColor,
  grade,
  tier,
  className = 'w-10 h-10',
  framed = false,
  dimmed = false,
  ready = false,
  justCast = false,
  justEvolved = false,
  showTierPips = false,
  hasSynergy = false,
}: IllustratedArtFrameProps) {
  const [imgError, setImgError] = useState(false);
  const src = getSkillAssetUrl(artId);
  const frameSpec = getSkillFrameSpec(grade, accentColor, tier);

  const imageFilterClass = dimmed
    ? 'brightness-[0.55] saturate-[0.35] contrast-[0.98]'
    : ready
      ? 'brightness-[1.06] contrast-[1.06] saturate-[1.1]'
      : 'brightness-[1.02] contrast-[1.04]';

  if (!framed) {
    return (
      <span
        className={`relative inline-flex items-center justify-center overflow-hidden rounded-[3px] shrink-0 select-none ${
          justCast ? 'animate-skill-cast' : ''
        } ${className}`}
        style={{
          backgroundColor: surfaceColor,
          boxShadow: ready
            ? `inset 0 0 0 1px ${accentColor}88, 0 0 8px ${accentColor}35`
            : `inset 0 0 0 1px rgba(247, 222, 156, 0.24)`,
        }}
      >
        {!imgError ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover pointer-events-none transition-[filter,transform] duration-150 ${imageFilterClass}`}
          />
        ) : (
          <FallbackCrest color={accentColor} label={alt} />
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.55)',
          }}
        />
      </span>
    );
  }

  return (
    <span
      data-skill-grade={grade}
      data-skill-tier={tier}
      className={`relative inline-flex rpg-chamfer-xs p-[1.5px] shrink-0 select-none ${
        justCast ? 'animate-skill-cast' : ''
      } ${!dimmed && frameSpec.showAura ? 'skill-mythic-aura' : ''} ${
        !dimmed && ready && !frameSpec.showAura ? 'skill-ready-cue' : ''
      } ${className}`}
      style={{
        background: dimmed
          ? 'linear-gradient(160deg, #4b4557 0%, #262230 100%)'
          : frameSpec.borderGradient,
        boxShadow: dimmed ? 'none' : frameSpec.outerGlow,
      }}
    >
      {/* Inner artwork container */}
      <span
        className="relative w-full h-full rpg-chamfer-xs overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: surfaceColor }}
      >
        {!imgError ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover pointer-events-none transition-[filter,transform] duration-150 ${imageFilterClass}`}
          />
        ) : (
          <FallbackCrest color={accentColor} label={alt} />
        )}

        {/* Painterly inner depth vignette & forged metallic inner bevel */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: dimmed
              ? 'inset 0 0 12px rgba(0, 0, 0, 0.78)'
              : `inset 0 0 0 1px ${frameSpec.innerRingColor}, inset 0 -6px 12px rgba(5, 3, 10, 0.62), inset 0 5px 10px rgba(255, 245, 214, 0.08)`,
          }}
        />

        {/* Ornate corner filigree dots for Legendary & Mythic evolution tiers */}
        {!dimmed && frameSpec.showCornerFiligree && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[2px] left-[2px] w-1.5 h-1.5 rotate-45"
              style={{
                background: grade === 'mythic' ? '#f5d0fe' : '#fef08a',
                boxShadow: `0 0 4px ${accentColor}`,
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[2px] right-[2px] w-1.5 h-1.5 rotate-45"
              style={{
                background: grade === 'mythic' ? '#f5d0fe' : '#fef08a',
                boxShadow: `0 0 4px ${accentColor}`,
              }}
            />
          </>
        )}

        {/* Discrete metallic sheen glint for evolved / legendary / mythic icons */}
        {!dimmed && frameSpec.showGlint && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skill-evo-glint"
            style={{
              background:
                grade === 'mythic'
                  ? 'linear-gradient(105deg, transparent 0%, rgba(255, 244, 214, 0.42) 45%, rgba(232, 121, 249, 0.32) 60%, transparent 100%)'
                  : 'linear-gradient(105deg, transparent 0%, rgba(255, 244, 214, 0.34) 50%, transparent 100%)',
            }}
          />
        )}

        {/* Cast activation luminous flash overlay */}
        {justCast && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-skill-cast-ring"
            style={{
              background: `radial-gradient(circle, rgba(255, 252, 235, 0.68) 0%, ${accentColor}55 48%, transparent 78%)`,
            }}
          />
        )}

        {/* Evolution / Synergy upgrade burst */}
        {justEvolved && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-skill-upgrade-burst"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 249, 219, 0.92) 0%, rgba(232, 121, 249, 0.55) 52%, transparent 82%)',
            }}
          />
        )}

        {/* Synergy empowerment corner prism indicator */}
        {!dimmed && hasSynergy && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 rotate-45 border border-[#fff4cc]/90"
            style={{
              background: 'linear-gradient(135deg, #f5d0fe, #a855f7)',
              boxShadow: '0 0 6px rgba(216, 180, 254, 0.95)',
            }}
          />
        )}

        {/* Evolution tier diamond pips (I / II / III) */}
        {showTierPips && !dimmed && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[2px] left-1/2 -translate-x-1/2 flex items-center gap-[3px] px-1 py-[1px] bg-[#07050c]/75"
          >
            {[1, 2, 3].map((pip) => {
              const filled = pip <= tier;
              return (
                <span
                  key={pip}
                  className="w-[4px] h-[4px] rotate-45"
                  style={{
                    backgroundColor: filled
                      ? grade === 'mythic'
                        ? '#f5d0fe'
                        : tier === 3
                          ? '#fef08a'
                          : accentColor
                      : 'rgba(148, 138, 162, 0.35)',
                    boxShadow: filled ? `0 0 4px ${accentColor}` : 'none',
                  }}
                />
              );
            })}
          </span>
        )}
      </span>
    </span>
  );
}

/**
 * Illustrated RPG Skill Icon backed by bespoke WebP artwork for every skill,
 * with evolution-tier and rarity frame progression.
 */
export function SkillIconArt({
  skillId,
  className = 'w-6 h-6',
  level = 1,
  rarity,
  hasSynergy = false,
  framed = false,
  dimmed = false,
  ready = false,
  justCast = false,
  justEvolved = false,
  showTierPips = false,
  alt,
}: SkillIconProps) {
  const def = SKILLS[skillId];
  const palette = getSkillElementPalette(skillId);
  const tier = getSkillVisualTier(skillId, Math.max(1, level));
  const grade = getSkillVisualGrade({ skillId, level, rarity, hasSynergy });

  return (
    <IllustratedArtFrame
      artId={skillId}
      alt={alt ?? def.name}
      accentColor={def.color || palette.primary}
      surfaceColor={palette.surface}
      grade={grade}
      tier={tier}
      className={className}
      framed={framed}
      dimmed={dimmed}
      ready={ready}
      justCast={justCast}
      justEvolved={justEvolved}
      showTierPips={showTierPips}
      hasSynergy={hasSynergy}
    />
  );
}

/**
 * Illustrated Emblem for the 5 elemental Synergies.
 */
export function SynergyIconArt({
  synergyId,
  active = true,
  className = 'w-10 h-10',
  framed = true,
}: SynergyIconProps) {
  const def = SYNERGIES.find((s) => s.id === synergyId);
  const accent = def?.color ?? '#c084fc';
  return (
    <IllustratedArtFrame
      artId={synergyId}
      alt={def?.name ?? synergyId}
      accentColor={accent}
      surfaceColor="#130a22"
      grade={active ? 'mythic' : 'base'}
      tier={active ? 3 : 1}
      className={className}
      framed={framed}
      dimmed={!active}
      ready={active}
      hasSynergy={active}
    />
  );
}

/**
 * Illustrated artwork for the Spacebar Dash (Esquiva) skill slot.
 */
export function DashSkillArt({
  className = 'w-full h-full',
  dimmed = false,
  ready = true,
  justCast = false,
}: DashSkillArtProps) {
  return (
    <IllustratedArtFrame
      artId="dash"
      alt="Esquiva"
      accentColor="#c084fc"
      surfaceColor="#160a29"
      grade="ascended"
      tier={2}
      className={className}
      framed={false}
      dimmed={dimmed}
      ready={ready}
      justCast={justCast}
    />
  );
}
