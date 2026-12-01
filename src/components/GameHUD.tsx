import { useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { CLASSES } from '../game/data/classes';
import { getSkillEvolutionTier, SKILLS, SYNERGIES } from '../game/data/skills';
import {
  getSkillFrameSpec,
  getSkillVisualGrade,
  getSkillVisualTier,
  isSkillPartOfActiveSynergy,
} from '../game/data/skillVisuals';
import { phaserBridge } from '../game/phaser/PhaserBridge';
import type { LootHintNotification, LootToastNotification } from '../game/systems/lootDiscovery';
import type { NarrativeOverlayPayload, RunHUDSnapshot, SettingsData } from '../game/types';
import {
  AudioIcon,
  ClassIcon,
  CrystalIcon,
  DashSkillArt,
  GoldCoinIcon,
  InventoryIcon,
  PauseIcon,
  ProfileIcon,
  SettingsIcon,
  ShieldCrestIcon,
  SkillIcon,
  SkillsIcon,
  SkullBossIcon,
  SynergyIcon,
} from './Icons';
import { LootHintBanner, LootToastStack } from './LootFeedbackOverlay';
import { RpgIconButton } from './ui/RpgPrimitives';

interface GameHUDProps {
  hud: RunHUDSnapshot;
  settings: SettingsData;
  narrativeOverlay?: NarrativeOverlayPayload | null;
  unseenInventoryCount?: number;
  lootHint?: LootHintNotification | null;
  lootToasts?: LootToastNotification[];
  onDismissLootHint?: () => void;
  onDismissLootToast?: (id: number) => void;
  onDismissNarrativeOverlay?: () => void;
  onOpenCharacterTab: (tab: 'inventory' | 'skills' | 'stats') => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onOpenPause: () => void;
  isAdminVerified?: boolean;
  isAdminPanelOpen?: boolean;
  onToggleAdminPanel?: () => void;
}

export function GameHUD({
  hud,
  settings,
  narrativeOverlay = null,
  unseenInventoryCount = 0,
  lootHint = null,
  lootToasts = [],
  onDismissLootHint,
  onDismissLootToast,
  onDismissNarrativeOverlay,
  onOpenCharacterTab,
  onToggleMute,
  onOpenSettings,
  onOpenPause,
  isAdminVerified = false,
  isAdminPanelOpen = false,
  onToggleAdminPanel,
}: GameHUDProps) {
  const [ghostHpPct, setGhostHpPct] = useState(100);
  const [bossGhostPct, setBossGhostPct] = useState(100);
  const [hitFlash, setHitFlash] = useState(false);
  const [dismissedNoticeId, setDismissedNoticeId] = useState<number | null>(null);
  const [castFlashKeys, setCastFlashKeys] = useState<Record<string, number>>({});
  const [readyFlashKeys, setReadyFlashKeys] = useState<Record<string, number>>({});
  const [evolveBurstKeys, setEvolveBurstKeys] = useState<Record<string, number>>({});
  const prevDamageAtRef = useRef(0);
  const prevSlotCooldownsRef = useRef<Record<string, number>>({});
  const prevSkillTiersRef = useRef<Record<string, number>>({});
  const prevSynergyCountRef = useRef(0);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxHp)) * 100));
  const bossHpPct = hud.boss ? Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)) : 0;

  // Delayed trailing damage ghost bar (player)
  useEffect(() => {
    const id = window.setTimeout(() => {
      setGhostHpPct(hpPct);
    }, 220);
    return () => window.clearTimeout(id);
  }, [hpPct]);

  // Delayed trailing damage ghost bar (boss)
  useEffect(() => {
    if (!hud.boss) {
      setBossGhostPct(100);
      return;
    }
    const id = window.setTimeout(() => {
      setBossGhostPct(bossHpPct);
    }, 240);
    return () => window.clearTimeout(id);
  }, [bossHpPct, hud.boss?.name]);

  // Brief crimson peripheral pulse whenever the player takes damage
  useEffect(() => {
    if (hud.lastDamagedAt > 0 && hud.lastDamagedAt !== prevDamageAtRef.current) {
      prevDamageAtRef.current = hud.lastDamagedAt;
      setHitFlash(true);
      const id = window.setTimeout(() => setHitFlash(false), 230);
      return () => window.clearTimeout(id);
    }
  }, [hud.lastDamagedAt]);

  // Detect fresh skill casts, dash activations, and cooldown completion for combat feedback
  useEffect(() => {
    const prev = prevSlotCooldownsRef.current;
    const triggeredCast: string[] = [];
    const triggeredReady: string[] = [];

    for (const slot of hud.activeSlots) {
      const prevCd = prev[slot.key] ?? 0;
      if (slot.skillId && slot.cooldownRemaining > prevCd + 0.15) {
        triggeredCast.push(slot.key);
      } else if (slot.skillId && prevCd > 0.08 && slot.cooldownRemaining <= 0.05) {
        triggeredReady.push(slot.key);
      }
      prev[slot.key] = slot.cooldownRemaining;
    }

    const prevDash = prev.ESP ?? 0;
    if (hud.dashCooldown > prevDash + 0.12) {
      triggeredCast.push('ESP');
    } else if (prevDash > 0.08 && hud.dashCooldown <= 0.05) {
      triggeredReady.push('ESP');
    }
    prev.ESP = hud.dashCooldown;

    if (triggeredCast.length === 0 && triggeredReady.length === 0) return;
    const now = Date.now();
    const timers: number[] = [];

    if (triggeredCast.length > 0) {
      setCastFlashKeys((cur) => {
        const next = { ...cur };
        for (const k of triggeredCast) next[k] = now;
        return next;
      });
      timers.push(
        window.setTimeout(() => {
          setCastFlashKeys((cur) => {
            const next = { ...cur };
            for (const k of triggeredCast) {
              if (next[k] === now) delete next[k];
            }
            return next;
          });
        }, 420)
      );
    }

    if (triggeredReady.length > 0) {
      setReadyFlashKeys((cur) => {
        const next = { ...cur };
        for (const k of triggeredReady) next[k] = now;
        return next;
      });
      timers.push(
        window.setTimeout(() => {
          setReadyFlashKeys((cur) => {
            const next = { ...cur };
            for (const k of triggeredReady) {
              if (next[k] === now) delete next[k];
            }
            return next;
          });
        }, 460)
      );
    }

    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [hud.activeSlots, hud.dashCooldown]);

  // Detect skill evolution tier-ups or new synergy activations for visual celebration burst
  useEffect(() => {
    const prevTiers = prevSkillTiersRef.current;
    const evolvedIds: string[] = [];

    for (const [sid, lv] of Object.entries(hud.skills)) {
      if (!lv || lv <= 0) continue;
      const tier = getSkillVisualTier(sid as keyof typeof SKILLS, lv);
      const oldTier = prevTiers[sid] ?? 0;
      if (oldTier > 0 && tier > oldTier) {
        evolvedIds.push(sid);
      }
      prevTiers[sid] = tier;
    }

    if (hud.activeSynergies.length > prevSynergyCountRef.current) {
      for (const synId of hud.activeSynergies) {
        const syn = SYNERGIES.find((s) => s.id === synId);
        if (syn) evolvedIds.push(...syn.requiresSkills);
      }
    }
    prevSynergyCountRef.current = hud.activeSynergies.length;

    if (evolvedIds.length === 0) return;
    const now = Date.now();
    setEvolveBurstKeys((cur) => {
      const next = { ...cur };
      for (const id of evolvedIds) next[id] = now;
      return next;
    });
    const timer = window.setTimeout(() => {
      setEvolveBurstKeys((cur) => {
        const next = { ...cur };
        for (const id of evolvedIds) {
          if (next[id] === now) delete next[id];
        }
        return next;
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [hud.skills, hud.activeSynergies]);

  const cls = CLASSES[hud.classId];
  const lowHpCritical = hpPct > 0 && hpPct <= 28;
  const isTouchEnv =
    settings.mobileControls === 'on' ||
    (settings.mobileControls === 'auto' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0));

  const mmW = 122;
  const mmH = 88;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* Subtle critical low-HP or fresh-hit peripheral crimson vignette */}
      {(lowHpCritical || hitFlash) && (
        <div
          className={`fixed inset-0 pointer-events-none transition-opacity duration-200 ${
            lowHpCritical && !hitFlash ? 'animate-low-hp' : ''
          }`}
          style={{
            boxShadow: hitFlash
              ? 'inset 0 0 130px rgba(220, 38, 38, 0.68)'
              : 'inset 0 0 95px rgba(185, 28, 28, 0.5)',
          }}
        />
      )}

      {/* ====================================================================
          TOP-LEFT CLUSTER: Chamfered Class Medallion + Forged Vitality/XP Bar
          ==================================================================== */}
      <div className="fixed top-3 left-3.5 flex flex-col gap-2 w-[288px] sm:w-[322px]">
        <div className="flex items-stretch gap-1.5 rpg-hud-shadow">
          {/* Square Chamfered Class Emblem + Level Badge */}
          <div className="rpg-bezel-gold rpg-chamfer-sm p-[1.5px] shrink-0">
            <div
              className="rpg-stone-surface rpg-chamfer-sm w-[56px] h-full min-h-[58px] px-1.5 py-1.5 flex flex-col items-center justify-center"
              style={{
                color: cls.accentColor,
                boxShadow: `inset 0 0 16px ${cls.accentColor}26`,
              }}
            >
              <ClassIcon classId={hud.classId} className="w-6 h-6" />
              <span className="font-mono-num text-[11px] font-bold text-[#f7de9c] leading-none mt-1 tracking-tight">
                Nv. {hud.level}
              </span>
            </div>
          </div>

          {/* Chamfered Vitality & XP Plate */}
          <div className="flex-1 min-w-0 rpg-bezel-gold rpg-chamfer-sm p-[1.5px]">
            <div className="rpg-stone-surface rpg-chamfer-sm h-full px-3 py-2 flex flex-col justify-center">
              <div className="flex items-baseline justify-between gap-2 hud-text-shadow">
                <span className="font-display text-xs sm:text-[13px] font-bold text-[#f7e7c1] tracking-wider uppercase truncate">
                  {hud.evolutionTitle}
                </span>
                <span className="font-mono-num text-[11px] sm:text-xs font-bold text-[#f4efe6] shrink-0">
                  {hud.hp}/{hud.maxHp}
                  {hud.shield > 0 ? <span className="text-[#facc15]"> +{hud.shield}</span> : null}
                </span>
              </div>

              {/* Layered Crimson-to-Amber HP Bar + Trailing Damage + Shield */}
              <div
                className={`relative h-3.5 mt-1.5 bg-[#09070d] border overflow-hidden ${
                  lowHpCritical ? 'border-[#ef4444]' : 'border-[#c99a45]/60'
                }`}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-[#f59e0b]/80 transition-[width] duration-300"
                  style={{ width: `${Math.max(hpPct, ghostHpPct)}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 hud-bar-sheen transition-[width] duration-100"
                  style={{
                    width: `${hpPct}%`,
                    background: 'linear-gradient(90deg, #b8292b 0%, #d93829 65%, #e55330 100%)',
                  }}
                />
                {shieldPct > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#d97706]/80 to-[#facc15]/85 border-r border-[#fef08a] hud-bar-sheen"
                    style={{ width: `${Math.min(100, shieldPct)}%` }}
                  />
                )}
                <div className="absolute inset-y-0 left-1/4 w-px bg-black/45 pointer-events-none" />
                <div className="absolute inset-y-0 left-1/2 w-px bg-black/45 pointer-events-none" />
                <div className="absolute inset-y-0 left-3/4 w-px bg-black/45 pointer-events-none" />
              </div>

              {/* Sleek Cerulean Arcane XP Bar */}
              <div className="flex items-center gap-2 mt-1.5">
                <div className="relative flex-1 h-1.5 bg-[#08070c] border border-[#c99a45]/35 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 hud-bar-sheen transition-[width] duration-200"
                    style={{
                      width: `${xpPct}%`,
                      background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 70%, #7dd3fc 100%)',
                    }}
                  />
                </div>
                <span className="font-mono-num text-[9px] text-[#9fb2c7] tracking-wider shrink-0">
                  {Math.round(xpPct)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Active Multipliers & Buffs Strip */}
        {(hud.activeMultipliers.length > 0 || hud.activeBuffs.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-num pl-0.5">
            {hud.activeMultipliers.map((m) => (
              <span
                key={m.label}
                className="px-2 py-0.5 bg-[#120e1a]/92 border border-[#c99a45]/45 text-[#f7de9c] hud-text-shadow"
              >
                {m.label} {m.value}
              </span>
            ))}
            {hud.activeBuffs.map((b) => (
              <span
                key={b.label}
                className="px-2 py-0.5 bg-[#120e1a]/92 border border-white/15 hud-text-shadow"
                style={{ color: b.color, borderColor: `${b.color}66` }}
              >
                {b.label} {b.remainingSec.toFixed(1)}s
              </span>
            ))}
          </div>
        )}

        {/* Temporary Combo Multiplier Banner */}
        {hud.combo &&
          (() => {
            const mult = hud.combo.multiplier;
            const accent =
              mult >= 2.0
                ? '#facc15'
                : mult >= 1.75
                  ? '#f43f5e'
                  : mult >= 1.5
                    ? '#fb923c'
                    : mult >= 1.25
                      ? '#f59e0b'
                      : '#f7de9c';
            const timerPct = Math.max(
              0,
              Math.min(100, (hud.combo.remainingSec / Math.max(0.1, hud.combo.maxWindowSec)) * 100)
            );
            const multLabel = `×${mult.toFixed(2).replace(/0$/, '')}`;

            return (
              <div
                data-testid="hud-combo-indicator"
                className="rpg-hud-shadow w-fit min-w-[176px]"
              >
                <div
                  className="rpg-chamfer-xs p-[1.5px]"
                  style={{
                    background: `linear-gradient(90deg, ${accent}, rgba(201,154,69,0.45), transparent)`,
                  }}
                >
                  <div className="rpg-chamfer-xs bg-[#120e1a]/95 px-3 py-1.5 hud-text-shadow">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-[10px] font-bold tracking-[0.18em] text-[#c7bfb2] uppercase">
                          Combo
                        </span>
                        <span
                          key={hud.combo.hits}
                          className="font-mono-num text-lg font-extrabold leading-none tracking-tight animate-combo-pop"
                          style={{ color: accent }}
                        >
                          {multLabel}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] font-semibold text-[#f2ead9]">
                        {hud.combo.hits} golpes
                      </span>
                    </div>
                    <div className="mt-1.5 h-[2px] w-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-75"
                        style={{ width: `${timerPct}%`, backgroundColor: accent }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
      </div>

      {/* ====================================================================
          TOP-CENTER: Boss Health Plaque OR Timed Challenge OR Floor Notice
          ==================================================================== */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 w-[90vw] max-w-[490px]">
        {hud.boss && (
          <div className="w-full rpg-hud-shadow">
            <div className="rpg-bezel-crimson rpg-chamfer-md p-[2px]">
              <div className="rpg-stone-surface rpg-chamfer-md px-4 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <SkullBossIcon className="w-5 h-5 shrink-0" />
                    <div className="min-w-0 flex items-baseline gap-2">
                      <span className="font-display text-sm sm:text-base font-bold text-[#f7de9c] tracking-wider uppercase truncate">
                        {hud.boss.name}
                      </span>
                      <span className="text-[11px] text-[#c4b8a5] hidden sm:inline truncate">
                        {hud.boss.title}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className="flex items-center gap-1"
                      aria-label={`Fase ${hud.boss.phase} de ${hud.boss.maxPhases}`}
                    >
                      {Array.from({ length: hud.boss.maxPhases }).map((_, pIdx) => {
                        const active = pIdx + 1 <= hud.boss!.phase;
                        return (
                          <span
                            key={pIdx}
                            className={`w-2 h-2 rotate-45 border ${
                              active
                                ? 'bg-[#a855f7] border-[#f7de9c]'
                                : 'bg-[#1a1522] border-[#c99a45]/40'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono-num text-[11px] font-bold text-[#fca5a5]">
                      {hud.boss.hp}/{hud.boss.maxHp}
                    </span>
                  </div>
                </div>

                <div className="relative h-4 mt-1.5 bg-[#08060c] border border-[#dc2626]/70 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#f59e0b]/80 transition-[width] duration-300"
                    style={{ width: `${Math.max(bossHpPct, bossGhostPct)}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 hud-bar-sheen transition-[width] duration-100"
                    style={{
                      width: `${bossHpPct}%`,
                      background: 'linear-gradient(90deg, #991b1b 0%, #dc2626 55%, #b91c1c 100%)',
                    }}
                  />
                  {hud.boss.maxPhases === 3 ? (
                    <>
                      <div className="absolute inset-y-0 left-[35%] w-0.5 bg-[#fef08a]/85" />
                      <div className="absolute inset-y-0 left-[70%] w-0.5 bg-[#fef08a]/85" />
                    </>
                  ) : (
                    <div className="absolute inset-y-0 left-[50%] w-0.5 bg-[#fef08a]/85" />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {hud.timedChallenge && (
          <div className="rpg-bezel-gold rpg-chamfer-xs p-[1.5px] rpg-hud-shadow">
            <div className="rpg-stone-surface rpg-chamfer-xs px-3.5 py-1 text-xs font-mono-num font-semibold text-[#f7de9c]">
              Desafio Contra o Tempo · {hud.timedChallenge.remainingSec.toFixed(1)}s
            </div>
          </div>
        )}

        {hud.recentNotice && hud.recentNotice.id !== dismissedNoticeId && (
          <button
            key={hud.recentNotice.id}
            type="button"
            tabIndex={-1}
            data-hud-surface="true"
            aria-label={`${hud.recentNotice.text}. Clique para dispensar.`}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              if (hud.recentNotice) setDismissedNoticeId(hud.recentNotice.id);
            }}
            className="pointer-events-auto cursor-pointer rpg-hud-shadow animate-modal-enter"
          >
            <div
              className="rpg-chamfer-xs p-[1.5px]"
              style={{
                background:
                  hud.recentNotice.tone === 'crimson'
                    ? 'linear-gradient(90deg, #dc2626, #f59e0b, #dc2626)'
                    : hud.recentNotice.tone === 'violet'
                      ? 'linear-gradient(90deg, #9333ea, #e9d5ff, #9333ea)'
                      : hud.recentNotice.tone === 'emerald'
                        ? 'linear-gradient(90deg, #16a34a, #86efac, #16a34a)'
                        : 'linear-gradient(90deg, #9e732a, #f7de9c, #9e732a)',
              }}
            >
              <div
                className="rpg-chamfer-xs bg-[#110d19]/96 px-4 py-1.5 text-xs font-medium tracking-wide hud-text-shadow flex items-center gap-2"
                style={{
                  color:
                    hud.recentNotice.tone === 'crimson'
                      ? '#fca5a5'
                      : hud.recentNotice.tone === 'violet'
                        ? '#e9d5ff'
                        : hud.recentNotice.tone === 'emerald'
                          ? '#a7f3d0'
                          : '#f7de9c',
                }}
              >
                <span>{hud.recentNotice.text}</span>
                <span aria-hidden="true" className="text-[10px] opacity-60">×</span>
              </div>
            </div>
          </button>
        )}

        {lootHint && (
          <LootHintBanner hint={lootHint} onDismiss={() => onDismissLootHint?.()} />
        )}
      </div>

      {/* ====================================================================
          TOP-RIGHT CLUSTER: Floor/Biome Banner + Crowned Minimap + 6 Utility Icons
          ==================================================================== */}
      <div className="fixed top-3 right-3.5 z-30 flex flex-col items-end">
        <div
          data-hud-surface="true"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className="pointer-events-auto cursor-default flex items-start gap-2 rpg-hud-shadow"
        >
          {/* Wide Chamfered Floor, Biome, Enemy & Currency Banner */}
          <div className="rpg-bezel-gold rpg-chamfer-sm p-[1.5px]">
            <div className="rpg-stone-surface rpg-chamfer-sm px-3.5 py-2 text-right">
              <div className="font-display text-xs sm:text-[13px] font-bold text-[#f7de9c] tracking-[0.1em] uppercase leading-tight">
                Andar {hud.floor} <span className="text-[#c99a45] mx-0.5">·</span> {hud.biomeName}
              </div>
              <div className="text-[11px] text-[#d7ccb8] font-mono-num mt-1 flex items-center justify-end gap-2">
                <span>
                  {hud.portalOpen ? (
                    <span className="text-[#4ade80] font-semibold">Portal Aberto</span>
                  ) : (
                    <>
                      {hud.waveTotal > 1 ? (
                        <span className="text-[#f7de9c] mr-1.5">
                          Onda {hud.waveIndex}/{hud.waveTotal} ·
                        </span>
                      ) : null}
                      Inimigos <strong className="text-white">{hud.enemiesRemaining}</strong>
                    </>
                  )}
                </span>
                <span className="text-[#c99a45]/60" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#facc15] font-semibold">
                  <GoldCoinIcon className="w-3.5 h-3.5" />
                  {hud.gold}
                </span>
                <span className="text-[#c99a45]/60" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#d8b4fe] font-semibold">
                  <CrystalIcon className="w-3.5 h-3.5" />
                  {hud.crystalsRun}
                </span>
              </div>
              {hud.floorModifier && (
                <div className="text-[11px] text-[#fca5a5] mt-1 font-medium">{hud.floorModifier}</div>
              )}
              {hud.chaosModifier && (
                <div className="text-[11px] text-[#38bdf8] mt-1 font-medium">{hud.chaosModifier}</div>
              )}
              {hud.autoSellSummary && hud.autoSellSummary.count > 0 && (
                <div
                  data-testid="hud-autosell-summary"
                  className="text-[10px] font-mono-num text-[#e2c67c]/90 mt-1 tracking-wide"
                >
                  Venda auto: {hud.autoSellSummary.count}{' '}
                  {hud.autoSellSummary.count === 1 ? 'item' : 'itens'} · +{hud.autoSellSummary.gold}g
                </div>
              )}
              {isAdminVerified && hud.isTestMode && (
                <div
                  data-testid="hud-test-mode-badge"
                  className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 bg-[#2a1019] border border-[#f43f5e]/60 text-[10px] font-mono-num font-bold tracking-[0.12em] uppercase text-[#fda4af]"
                >
                  <ShieldAlert className="w-3 h-3 text-[#f43f5e]" />
                  <span>ADMIN — MODO TESTE</span>
                </div>
              )}
            </div>
          </div>

          {/* Chamfered Corner Minimap crowned with Arcane Violet Diamond Gem */}
          <div className="relative hidden sm:block">
            <div className="rpg-bezel-gold rpg-chamfer-sm p-[1.5px]">
              <div className="rpg-chamfer-sm bg-[#0d0a14] p-1">
                <svg width={mmW} height={mmH} viewBox={`0 0 ${hud.minimap.roomWidth} ${hud.minimap.roomHeight}`}>
                  <rect
                    x="0"
                    y="0"
                    width={hud.minimap.roomWidth}
                    height={hud.minimap.roomHeight}
                    fill="#110e1a"
                  />
                  <rect
                    x="24"
                    y="24"
                    width={hud.minimap.roomWidth - 48}
                    height={hud.minimap.roomHeight - 48}
                    fill="none"
                    stroke="#2b233a"
                    strokeWidth="22"
                  />
                  {hud.minimap.pillars.map((p, i) => (
                    <rect
                      key={i}
                      x={p.x - p.w / 2}
                      y={p.y - p.h / 2}
                      width={p.w}
                      height={p.h}
                      fill="#423954"
                    />
                  ))}
                  {hud.minimap.interactables.map((it, i) => (
                    <circle key={i} cx={it.x} cy={it.y} r="30" fill="#f59e0b" />
                  ))}
                  {hud.minimap.portal && (
                    <circle cx={hud.minimap.portal.x} cy={hud.minimap.portal.y} r="44" fill="#a855f7" />
                  )}
                  {hud.minimap.enemies.map((e, i) => (
                    <circle
                      key={i}
                      cx={e.x}
                      cy={e.y}
                      r={e.isBoss ? 52 : e.isElite ? 34 : 22}
                      fill={e.isBoss ? '#facc15' : e.isElite ? '#fb923c' : '#ef4444'}
                    />
                  ))}
                  <circle
                    cx={hud.minimap.player.x}
                    cy={hud.minimap.player.y}
                    r="36"
                    fill="#38bdf8"
                    stroke="#f8fafc"
                    strokeWidth="10"
                  />
                </svg>
              </div>
            </div>
            {/* Top-center Arcane Violet Diamond Crown (matching reference HUD) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-gradient-to-br from-[#f5d0fe] via-[#a855f7] to-[#4c1d95] border-[1.5px] border-[#f7de9c] shadow-[0_0_8px_rgba(168,85,247,0.7)]"
            />
          </div>
        </div>

        {/* 6-Button Forged Utility Icon Bar (Directly matching Reference HUD) */}
        <div
          data-hud-surface="true"
          data-testid="hud-utility-bar"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="relative z-30 mt-2.5 pointer-events-auto cursor-default flex items-center gap-2"
        >
          <RpgIconButton
            size="lg"
            tabIndex={-1}
            data-hud-surface="true"
            data-testid="hud-inventory-button"
            aria-label={
              unseenInventoryCount > 0
                ? `Inventário (I) — ${unseenInventoryCount} ${unseenInventoryCount === 1 ? 'novo item' : 'novos itens'}`
                : 'Inventário (I)'
            }
            tooltipTitle="Inventário"
            tooltipDesc={
              unseenInventoryCount > 0
                ? `${unseenInventoryCount} ${unseenInventoryCount === 1 ? 'novo equipamento coletado' : 'novos equipamentos coletados'}. Abra para equipar e fortalecer seu herói.`
                : 'Gerencie equipamentos, relíquias e itens coletados na incursão.'
            }
            tooltipAlign="left"
            hotkey="I"
            badge={unseenInventoryCount > 0 ? unseenInventoryCount : undefined}
            className={unseenInventoryCount > 0 ? 'animate-inventory-alert' : ''}
            icon={<InventoryIcon className="w-7 h-7" />}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onOpenCharacterTab('inventory');
            }}
          />
          <RpgIconButton
            size="lg"
            tabIndex={-1}
            data-hud-surface="true"
            aria-label="Habilidades e Sinergias (K)"
            tooltipTitle="Habilidades e Sinergias"
            tooltipDesc="Visualize níveis de habilidades, evoluções e sinergias ativas."
            hotkey="K"
            icon={<SkillsIcon className="w-7 h-7" />}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onOpenCharacterTab('skills');
            }}
          />
          <RpgIconButton
            size="lg"
            tabIndex={-1}
            data-hud-surface="true"
            aria-label="Atributos (C)"
            tooltipTitle="Atributos do Herói"
            tooltipDesc="Consulte atributos de combate, resistências e estatísticas da expedição."
            hotkey="C"
            icon={<ProfileIcon className="w-7 h-7" />}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onOpenCharacterTab('stats');
            }}
          />
          <RpgIconButton
            size="lg"
            tabIndex={-1}
            data-hud-surface="true"
            aria-label={settings.muted ? 'Ativar som (M)' : 'Silenciar som (M)'}
            tooltipTitle={settings.muted ? 'Ativar som' : 'Silenciar som'}
            tooltipDesc={
              settings.muted
                ? 'Reativa os efeitos sonoros e a trilha da masmorra.'
                : 'Silencia os efeitos sonoros e a trilha da masmorra.'
            }
            hotkey="M"
            active={settings.muted}
            icon={<AudioIcon muted={settings.muted} className="w-7 h-7" />}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onToggleMute();
            }}
          />
          <RpgIconButton
            size="lg"
            tabIndex={-1}
            data-hud-surface="true"
            aria-label="Configurações"
            tooltipTitle="Configurações"
            tooltipDesc="Ajuste áudio, gráficos, mira e modos de conjuração."
            icon={<SettingsIcon className="w-7 h-7" />}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onOpenSettings();
            }}
          />
          <RpgIconButton
            size="lg"
            tabIndex={-1}
            data-hud-surface="true"
            aria-label="Pausar (Esc)"
            tooltipTitle="Pausar jogo"
            tooltipDesc="Interrompe o combate e abre o menu de pausa."
            hotkey="ESC"
            icon={<PauseIcon className="w-7 h-7" />}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onOpenPause();
            }}
          />
          {isAdminVerified && onToggleAdminPanel && (
            <RpgIconButton
              size="lg"
              tabIndex={-1}
              data-hud-surface="true"
              data-testid="hud-admin-button"
              aria-label="Painel Administrativo (F8)"
              tooltipTitle="Console Administrativo"
              tooltipDesc="Abre ou fecha as ferramentas de desenvolvedor do proprietário (F8)."
              hotkey="F8"
              active={isAdminPanelOpen}
              icon={<ShieldAlert className="w-6 h-6 text-[#fda4af]" />}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onToggleAdminPanel();
              }}
            />
          )}
        </div>
      </div>

      {/* ====================================================================
          BOTTOM-LEFT: Forged Narrative Ribbon (Boss Dialogue / Whisper / Fragment)
          ==================================================================== */}
      {narrativeOverlay && (
        <button
          key={narrativeOverlay.id}
          type="button"
          tabIndex={-1}
          data-hud-surface="true"
          data-testid="hud-narrative-overlay"
          aria-label={`${narrativeOverlay.speaker}: ${narrativeOverlay.text}. Clique para dispensar.`}
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            onDismissNarrativeOverlay?.();
          }}
          className="fixed bottom-24 sm:bottom-5 left-4 z-30 pointer-events-auto cursor-pointer text-left w-[min(90vw,394px)] rpg-hud-shadow animate-modal-enter group"
        >
          <div
            className="rpg-chamfer-sm p-[1.5px]"
            style={{
              background: `linear-gradient(135deg, ${
                narrativeOverlay.accentColor ??
                (narrativeOverlay.kind === 'tower_whisper'
                  ? '#a855f7'
                  : narrativeOverlay.kind === 'fragment'
                    ? '#d4a64a'
                    : '#ef4444')
              }, rgba(201,154,69,0.45), rgba(35,28,48,0.8))`,
            }}
          >
            <div className="rpg-stone-surface rpg-chamfer-sm px-4 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <span
                  className="font-display text-[10px] font-bold uppercase tracking-[0.2em]"
                  style={{
                    color:
                      narrativeOverlay.accentColor ??
                      (narrativeOverlay.kind === 'tower_whisper'
                        ? '#d8b4fe'
                        : narrativeOverlay.kind === 'fragment'
                          ? '#f7de9c'
                          : '#fca5a5'),
                  }}
                >
                  ◆{' '}
                  {narrativeOverlay.kind === 'tower_whisper'
                    ? narrativeOverlay.speaker.toLowerCase().includes('torre')
                      ? narrativeOverlay.speaker
                      : `Sussurro da Torre · ${narrativeOverlay.speaker}`
                    : narrativeOverlay.kind === 'fragment'
                      ? `Fragmento de Memória · ${narrativeOverlay.speaker}`
                      : narrativeOverlay.speaker}
                </span>
                <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#9a9083] group-hover:text-[#f7de9c] transition-colors shrink-0">
                  {narrativeOverlay.kind === 'fragment' ? 'Arquivo · ×' : '×'}
                </span>
              </div>
              <p
                className={`mt-1 text-xs sm:text-[13px] leading-snug ${
                  narrativeOverlay.kind === 'fragment'
                    ? 'text-[#f2ead9]'
                    : 'italic text-[#f7f2e8]'
                }`}
              >
                {narrativeOverlay.kind === 'fragment'
                  ? narrativeOverlay.text
                  : `“${narrativeOverlay.text}”`}
              </p>
            </div>
          </div>
        </button>
      )}

      {/* Compact Side Rare+ Loot Notifications */}
      <LootToastStack
        toasts={lootToasts}
        onDismissToast={(id) => onDismissLootToast?.(id)}
      />

      {/* ====================================================================
          BOTTOM-CENTER: Interaction Prompt + Level Crest + Forged Skill Hotbar
          ==================================================================== */}
      <div className="fixed bottom-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        {hud.nearbyPrompt && (
          <button
            type="button"
            tabIndex={-1}
            data-hud-surface="true"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              phaserBridge.getController()?.triggerInteract();
            }}
            className="pointer-events-auto rpg-btn-shell rpg-chamfer-sm cursor-pointer"
            data-variant="arcane"
          >
            <span className="rpg-btn-inner rpg-chamfer-sm px-4 py-1.5 text-xs font-display font-bold tracking-wider uppercase">
              {hud.nearbyPrompt}
            </span>
          </button>
        )}

        {/* Passive & Synergy Strip + Mounted [Shield] Nv. X Crest Plaque */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="rpg-bezel-gold rpg-chamfer-xs p-[1px] rpg-hud-shadow">
            <div className="rpg-chamfer-xs bg-[#110d19] px-3 py-1 inline-flex items-center gap-1.5">
              <ShieldCrestIcon className="w-3.5 h-3.5" />
              <span className="font-mono-num text-[11px] font-bold text-[#f7de9c] leading-none">
                Nv. {hud.level}
              </span>
            </div>
          </div>

          {Object.entries(hud.skills)
            .filter(([sid, lv]) => lv > 0 && !hud.activeSlots.some((s) => s.skillId === sid))
            .slice(0, 6)
            .map(([sid, lv]) => {
              const skillId = sid as keyof typeof SKILLS;
              const tierInfo = getSkillEvolutionTier(skillId, lv);
              const empowered = isSkillPartOfActiveSynergy(skillId, hud.activeSynergies);
              return (
                <span
                  key={sid}
                  title={`${tierInfo.name} (Passiva · Nv.${lv}) — ${tierInfo.description}`}
                  className="rpg-bezel-iron rpg-chamfer-xs p-[1px] inline-flex rpg-hud-shadow"
                >
                  <span className="rpg-chamfer-xs inline-flex items-center gap-1.5 text-[10px] font-mono-num text-[#f2e8d4] bg-[#120d1d]/95 pl-0.5 pr-2 py-0.5 hud-text-shadow">
                    <SkillIcon
                      skillId={skillId}
                      level={lv}
                      hasSynergy={empowered}
                      justEvolved={Boolean(evolveBurstKeys[sid])}
                      framed
                      className="w-5 h-5"
                    />
                    <span className="font-bold text-[#f7de9c]">Nv.{lv}</span>
                  </span>
                </span>
              );
            })}

          {hud.activeSynergies.length > 0 && (
            <span
              className="rpg-bezel-arcane rpg-chamfer-xs p-[1px] inline-flex rpg-hud-shadow"
              title={hud.activeSynergies
                .map((id) => SYNERGIES.find((s) => s.id === id)?.name ?? id)
                .join(' · ')}
            >
              <span className="rpg-chamfer-xs inline-flex items-center gap-1.5 text-[11px] font-mono-num font-semibold text-[#f3d4ff] bg-[#240e3f]/95 pl-1 pr-2 py-0.5 hud-text-shadow">
                <span className="inline-flex items-center -space-x-1">
                  {hud.activeSynergies.slice(0, 3).map((synId) => (
                    <SynergyIcon
                      key={synId}
                      synergyId={synId}
                      active
                      framed={false}
                      className="w-4 h-4 ring-1 ring-[#f7de9c]/60"
                    />
                  ))}
                </span>
                <span>
                  {hud.activeSynergies.length} Sinergia{hud.activeSynergies.length > 1 ? 's' : ''}
                </span>
              </span>
            </span>
          )}
        </div>

        {/* Centered Chamfered Obsidian-Gold Skill Dock (Q E R F + ESP Dash) */}
        <div
          data-hud-surface="true"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="pointer-events-auto cursor-default rpg-hud-shadow"
        >
          <div className="rpg-bezel-gold rpg-chamfer-md p-[2px]">
            <div className="rpg-stone-surface rpg-chamfer-md px-3 py-2 flex items-center gap-2">
              {hud.activeSlots.map((slot, idx) => {
                const cdRatio =
                  slot.skillId && slot.cooldownTotal > 0
                    ? Math.min(1, Math.max(0, slot.cooldownRemaining / slot.cooldownTotal))
                    : 0;
                const onCooldown = Boolean(slot.skillId && slot.cooldownRemaining > 0.05);
                const ready = Boolean(slot.skillId && !onCooldown);
                const isAiming = hud.activeCastSlot === idx;
                const justCast = Boolean(castFlashKeys[slot.key]);
                const justEvolved = Boolean(slot.skillId && evolveBurstKeys[slot.skillId]);
                const hasSynergy = Boolean(
                  slot.skillId && isSkillPartOfActiveSynergy(slot.skillId, hud.activeSynergies)
                );
                const tier = slot.skillId ? getSkillVisualTier(slot.skillId, Math.max(1, slot.level)) : 1;
                const grade = slot.skillId
                  ? getSkillVisualGrade({ skillId: slot.skillId, level: slot.level, hasSynergy })
                  : 'base';
                const frameSpec = slot.skillId ? getSkillFrameSpec(grade, slot.color, tier) : null;
                const cdDeg = Math.round(cdRatio * 360);
                const tierInfo = slot.skillId
                  ? getSkillEvolutionTier(slot.skillId, Math.max(1, slot.level))
                  : null;

                return (
                  <button
                    key={slot.key}
                    type="button"
                    tabIndex={-1}
                    disabled={!slot.skillId}
                    data-testid={`hud-skill-slot-${slot.key}`}
                    data-skill-ready={ready ? 'true' : 'false'}
                    data-skill-grade={slot.skillId ? grade : 'empty'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      phaserBridge.getController()?.castSkillSlot(idx);
                    }}
                    title={
                      slot.skillId && tierInfo
                        ? `${tierInfo.name} (Nv.${slot.level} · Estágio ${tier}) — ${tierInfo.description}`
                        : `Espaço ${slot.key} vazio`
                    }
                    aria-label={slot.skillId ? `Usar ${slot.name} (${slot.key})` : `Espaço ${slot.key} vazio`}
                    className={`relative rpg-chamfer-sm p-[2px] transition-all duration-150 ${
                      justCast ? 'animate-skill-cast' : ''
                    } ${
                      slot.skillId
                        ? isAiming
                          ? 'cursor-pointer -translate-y-0.5'
                          : ready
                            ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0'
                            : 'cursor-default'
                        : 'opacity-50 cursor-default'
                    }`}
                    style={{
                      background: !slot.skillId
                        ? '#2a2435'
                        : isAiming
                          ? 'linear-gradient(180deg, #bbf7d0 0%, #4ade80 50%, #16a34a 100%)'
                          : ready && frameSpec
                            ? frameSpec.borderGradient
                            : 'linear-gradient(180deg, #4b4458 0%, #241f2e 100%)',
                      boxShadow:
                        slot.skillId && ready && !isAiming && frameSpec
                          ? frameSpec.outerGlow !== 'none'
                            ? frameSpec.outerGlow
                            : `0 0 10px ${slot.color}38`
                          : isAiming
                            ? '0 0 14px rgba(74, 222, 128, 0.58)'
                            : 'none',
                    }}
                  >
                    <span
                      className={`relative rpg-chamfer-sm w-12 h-12 sm:w-[58px] sm:h-[58px] flex items-center justify-center overflow-hidden ${
                        slot.skillId ? 'bg-[#0c0814]' : 'bg-[#09070f]'
                      }`}
                    >
                      {slot.skillId ? (
                        <>
                          <SkillIcon
                            skillId={slot.skillId}
                            level={slot.level}
                            hasSynergy={hasSynergy}
                            dimmed={onCooldown}
                            ready={ready}
                            className="w-full h-full rounded-none"
                          />

                          {/* Subtle inner beveled metallic rim & readiness bottom glow */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0"
                            style={{
                              boxShadow: ready
                                ? `inset 0 0 0 1px ${frameSpec?.innerRingColor ?? 'rgba(247, 222, 156, 0.35)'}, inset 0 -14px 18px rgba(5, 3, 10, 0.72), inset 0 -2px 0 ${slot.color}dd`
                                : 'inset 0 0 14px rgba(4, 3, 8, 0.85)',
                            }}
                          />

                          {/* Evolution sheen glint for Tier 2/3 & Legendary/Mythic skills when ready */}
                          {ready && frameSpec?.showGlint && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skill-evo-glint"
                              style={{
                                background:
                                  grade === 'mythic'
                                    ? 'linear-gradient(105deg, transparent 0%, rgba(255, 244, 214, 0.42) 45%, rgba(232, 121, 249, 0.34) 62%, transparent 100%)'
                                    : 'linear-gradient(105deg, transparent 0%, rgba(255, 244, 214, 0.32) 50%, transparent 100%)',
                              }}
                            />
                          )}

                          {/* Synergy empowerment diamond gem */}
                          {ready && hasSynergy && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1 right-1 w-2 h-2 rotate-45 border border-[#fff4cc]/90"
                              style={{
                                background: 'linear-gradient(135deg, #f5d0fe, #a855f7)',
                                boxShadow: '0 0 6px rgba(216, 180, 254, 0.95)',
                              }}
                            />
                          )}

                          {/* Cast Activation or Cooldown-Ready Flash Ring */}
                          {(justCast || Boolean(readyFlashKeys[slot.key])) && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 animate-skill-cast-ring"
                              style={{
                                background: justCast
                                  ? `radial-gradient(circle, rgba(255, 252, 238, 0.76) 0%, ${slot.color}66 48%, transparent 78%)`
                                  : `radial-gradient(circle, rgba(255, 249, 219, 0.65) 0%, rgba(247, 222, 156, 0.35) 55%, transparent 80%)`,
                              }}
                            />
                          )}

                          {/* Evolution / Synergy Unlock Burst */}
                          {justEvolved && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 animate-skill-upgrade-burst"
                              style={{
                                background:
                                  'radial-gradient(circle, rgba(255, 249, 219, 0.94) 0%, rgba(232, 121, 249, 0.56) 52%, transparent 82%)',
                              }}
                            />
                          )}

                          {/* Radial Clock-Sweep Cooldown Overlay */}
                          {onCooldown && (
                            <div
                              data-testid={`hud-skill-cd-${slot.key}`}
                              className="pointer-events-none absolute inset-0 flex items-center justify-center"
                              style={{
                                background: `conic-gradient(from 0deg, rgba(6, 4, 12, 0.74) 0deg ${Math.max(0, cdDeg - 3)}deg, rgba(247, 222, 156, 0.62) ${Math.max(0, cdDeg - 3)}deg ${cdDeg}deg, rgba(6, 4, 12, 0.1) ${cdDeg}deg 360deg)`,
                              }}
                            >
                              <span
                                className="font-mono-num text-[13px] sm:text-sm font-bold text-[#fff4d2] tracking-tight leading-none"
                                style={{
                                  textShadow: '0 1px 4px rgba(0,0,0,0.98), 0 0 8px rgba(0,0,0,0.95)',
                                }}
                              >
                                {slot.cooldownRemaining >= 10
                                  ? Math.ceil(slot.cooldownRemaining)
                                  : slot.cooldownRemaining.toFixed(1)}
                              </span>
                            </div>
                          )}

                          {/* Evolution Tier Pips (bottom-left) */}
                          {tier >= 2 && !onCooldown && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-1 left-1 flex items-center gap-[2.5px] px-1 py-[1.5px] bg-[#07050c]/80"
                            >
                              {[1, 2, 3].map((pip) => (
                                <span
                                  key={pip}
                                  className="w-[3.5px] h-[3.5px] rotate-45"
                                  style={{
                                    backgroundColor:
                                      pip <= tier
                                        ? grade === 'mythic'
                                          ? '#f5d0fe'
                                          : tier === 3
                                            ? '#fef08a'
                                            : slot.color
                                        : 'rgba(148, 138, 162, 0.3)',
                                  }}
                                />
                              ))}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="w-2 h-2 rotate-45 border border-[#564c66]/55 bg-[#161121]" />
                      )}

                      {/* Keycap Plaque */}
                      <span className="pointer-events-none absolute top-0.5 left-0.5 px-1 py-[1px] bg-[#08060e]/82 border border-[#c99a45]/35 font-mono-num text-[9px] text-[#f4e4c1] font-bold leading-none">
                        {slot.key}
                      </span>

                      {/* Level Badge */}
                      {slot.level > 0 && (
                        <span className="pointer-events-none absolute bottom-0.5 right-0.5 px-1 py-[1px] bg-[#08060e]/85 font-mono-num text-[9px] font-bold text-[#f7de9c] leading-none">
                          {slot.level}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}

              <div className="w-px h-10 bg-gradient-to-b from-transparent via-[#c99a45]/60 to-transparent mx-0.5" />

              {/* Arcane-Violet Rim Space Dash Socket (ESP) */}
              {(() => {
                const dashOnCd = hud.dashCooldown > 0.05;
                const dashReady = !dashOnCd;
                const dashRatio = dashOnCd
                  ? Math.min(1, Math.max(0, hud.dashCooldown / Math.max(0.1, hud.dashCooldownMax)))
                  : 0;
                const dashDeg = Math.round(dashRatio * 360);
                const dashJustCast = Boolean(castFlashKeys.ESP);

                return (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-skill-slot-ESP"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      phaserBridge.getController()?.triggerDash();
                    }}
                    title="Esquiva (Espaço) — Avanço rápido com invulnerabilidade breve"
                    aria-label="Esquiva (Espaço)"
                    className={`relative rpg-chamfer-sm p-[2px] transition-all duration-150 cursor-pointer ${
                      dashJustCast ? 'animate-skill-cast' : ''
                    } ${
                      hud.activeCastSlot === -1
                        ? 'bg-gradient-to-b from-[#bbf7d0] via-[#4ade80] to-[#16a34a] -translate-y-0.5'
                        : dashReady
                          ? 'bg-gradient-to-b from-[#f7de9c] via-[#c084fc] to-[#7c3aed] hover:-translate-y-0.5 active:translate-y-0'
                          : 'bg-gradient-to-b from-[#554470] to-[#241a33]'
                    }`}
                    style={{
                      boxShadow: dashReady
                        ? '0 0 10px rgba(192, 132, 252, 0.35)'
                        : undefined,
                    }}
                  >
                    <span className="relative rpg-chamfer-sm w-12 h-12 sm:w-[58px] sm:h-[58px] flex items-center justify-center overflow-hidden bg-[#120a21]">
                      <DashSkillArt
                        dimmed={dashOnCd}
                        ready={dashReady}
                        className="w-full h-full rounded-none"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          boxShadow: dashReady
                            ? 'inset 0 0 0 1px rgba(233, 213, 255, 0.34), inset 0 -12px 16px rgba(6, 3, 12, 0.72), inset 0 -2px 0 rgba(192, 132, 252, 0.85)'
                            : 'inset 0 0 14px rgba(4, 3, 8, 0.85)',
                        }}
                      />
                      {(dashJustCast || Boolean(readyFlashKeys.ESP)) && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 animate-skill-cast-ring"
                          style={{
                            background: dashJustCast
                              ? 'radial-gradient(circle, rgba(255, 252, 240, 0.72) 0%, rgba(192, 132, 252, 0.55) 48%, transparent 78%)'
                              : 'radial-gradient(circle, rgba(243, 232, 255, 0.62) 0%, rgba(192, 132, 252, 0.35) 55%, transparent 80%)',
                          }}
                        />
                      )}
                      {dashOnCd && (
                        <div
                          className="pointer-events-none absolute inset-0 flex items-center justify-center"
                          style={{
                            background: `conic-gradient(from 0deg, rgba(6, 4, 12, 0.74) 0deg ${Math.max(0, dashDeg - 3)}deg, rgba(233, 213, 255, 0.62) ${Math.max(0, dashDeg - 3)}deg ${dashDeg}deg, rgba(6, 4, 12, 0.1) ${dashDeg}deg 360deg)`,
                          }}
                        >
                          <span
                            className="font-mono-num text-[13px] sm:text-sm font-bold text-[#f3e8ff] leading-none"
                            style={{
                              textShadow: '0 1px 4px rgba(0,0,0,0.98), 0 0 8px rgba(0,0,0,0.95)',
                            }}
                          >
                            {hud.dashCooldown.toFixed(1)}
                          </span>
                        </div>
                      )}
                      <span className="pointer-events-none absolute top-0.5 left-0.5 px-1 py-[1px] bg-[#08060e]/85 border border-[#c084fc]/40 font-mono-num text-[8px] text-[#e9d5ff] font-bold leading-none">
                        ESP
                      </span>
                    </span>
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* Optional / Auto-Detected Mobile Touch Virtual Controls */}
      {isTouchEnv && <MobileTouchControls />}
    </div>
  );
}

function MobileTouchControls() {
  const padRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ mx: 0, my: 0, firing: false });

  const sync = () => {
    const s = stateRef.current;
    phaserBridge.getController()?.setMobileInput(s.mx, s.my, s.mx, s.my, s.firing);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const rect = padRef.current?.getBoundingClientRect();
    const touch = e.touches[0];
    if (!rect || !touch) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (touch.clientX - cx) / (rect.width / 2);
    const dy = (touch.clientY - cy) / (rect.height / 2);
    const mag = Math.min(1, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    stateRef.current.mx = Math.cos(ang) * mag;
    stateRef.current.my = Math.sin(ang) * mag;
    sync();
  };

  const handleTouchEnd = () => {
    stateRef.current.mx = 0;
    stateRef.current.my = 0;
    sync();
  };

  return (
    <div className="fixed inset-x-4 bottom-20 flex items-end justify-between pointer-events-none">
      <div
        ref={padRef}
        onTouchStart={handleTouchMove}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="pointer-events-auto w-28 h-28 rounded-full bg-[#120e1a]/80 border-2 border-[#c99a45]/60 flex items-center justify-center touch-none shadow-lg"
      >
        <div className="w-10 h-10 rounded-full bg-[#c99a45]/40 border border-[#f7de9c]/75" />
      </div>

      <button
        type="button"
        onTouchStart={() => {
          stateRef.current.firing = true;
          sync();
        }}
        onTouchEnd={() => {
          stateRef.current.firing = false;
          sync();
        }}
        className="pointer-events-auto w-20 h-20 rounded-full bg-gradient-to-b from-[#6b21a8] to-[#3b0f6b] border-2 border-[#f7de9c]/80 font-display text-xs font-bold text-[#fff5d6] touch-none shadow-lg"
      >
        ATACAR
      </button>
    </div>
  );
}
