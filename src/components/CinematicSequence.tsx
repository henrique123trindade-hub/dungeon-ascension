import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import {
  CINEMATIC_ARTWORKS,
  isCinematicArtworkReady,
  preloadCinematicArtwork,
  preloadCinematicArtworks,
  type CinematicArtworkKey,
} from '../game/data/cinematicAssets';
import {
  CINEMATICS,
  type CinematicCameraMotion,
  type CinematicDef,
  type CinematicSceneDef,
} from '../game/data/lore';
import { audioEngine } from '../game/systems/audioEngine';
import {
  computeAutoAdvanceProgress,
  computeRevealCharCount,
  createInitialPlaybackState,
  DEFAULT_REVEAL_CHARS_PER_SEC,
  flattenCinematicBeats,
  handlePrimaryAdvance,
  handleStepBack,
  type CinematicPlaybackState,
} from '../game/systems/cinematicLogic';
import { SkipIcon } from './Icons';
import { RpgButton } from './ui/RpgPrimitives';

interface CinematicSequenceProps {
  cinematicId: CinematicDef['id'];
  onComplete: () => void;
}

interface AtmosphericParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  kind: 'ember' | 'ash' | 'spark' | 'wisp' | 'star';
}

function createParticlePool(count: number): AtmosphericParticle[] {
  const pool: AtmosphericParticle[] = [];
  for (let i = 0; i < count; i++) {
    pool.push({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.018,
      vy: -(0.01 + Math.random() * 0.032),
      size: 1.1 + Math.random() * 2.6,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      kind: i % 5 === 0 ? 'spark' : i % 3 === 0 ? 'wisp' : 'ember',
    });
  }
  return pool;
}

function drawAtmosphericOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: CinematicSceneDef['theme'],
  accentColor: string,
  secondaryColor: string,
  t: number,
  dt: number,
  particles: AtmosphericParticle[]
) {
  ctx.clearRect(0, 0, w, h);

  // 1. Scene-matched volumetric atmospheric lighting (subtle, enhances painted art without obscuring it)
  if (theme === 'aetherion') {
    ctx.save();
    const beamAlpha = 0.055 + Math.sin(t * 0.9) * 0.018;
    const beam = ctx.createLinearGradient(w * 0.52, 0, w * 0.35, h * 0.85);
    beam.addColorStop(0, `rgba(248, 227, 168, ${beamAlpha})`);
    beam.addColorStop(0.55, `rgba(212, 166, 74, ${beamAlpha * 0.55})`);
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(w * 0.44, 0);
    ctx.lineTo(w * 0.66, 0);
    ctx.lineTo(w * 0.46, h * 0.92);
    ctx.lineTo(w * 0.22, h * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (theme === 'ritual') {
    const pulse = Math.pow(Math.max(0, Math.sin(t * 2.1 + Math.sin(t * 0.7))), 6);
    const radial = ctx.createRadialGradient(w * 0.5, h * 0.34, 10, w * 0.5, h * 0.34, Math.max(w, h) * 0.46);
    radial.addColorStop(0, `rgba(244, 63, 94, ${0.09 + pulse * 0.14})`);
    radial.addColorStop(0.5, `rgba(168, 85, 247, ${0.05 + pulse * 0.07})`);
    radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, w, h);
  } else if (theme === 'tower_birth') {
    const storm = Math.pow(Math.max(0, Math.sin(t * 1.45) * Math.sin(t * 3.7)), 8);
    if (storm > 0.05) {
      const flash = ctx.createRadialGradient(w * 0.54, h * 0.22, 10, w * 0.54, h * 0.28, w * 0.5);
      flash.addColorStop(0, `rgba(216, 180, 254, ${storm * 0.22})`);
      flash.addColorStop(0.6, `rgba(147, 51, 234, ${storm * 0.08})`);
      flash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (theme === 'fallen') {
    // Low drifting crypt mist along the floor
    const mistShift = Math.sin(t * 0.35) * w * 0.06;
    const mist = ctx.createLinearGradient(0, h * 0.48, 0, h);
    mist.addColorStop(0, 'rgba(99, 102, 241, 0)');
    mist.addColorStop(0.55, 'rgba(148, 163, 184, 0.06)');
    mist.addColorStop(1, 'rgba(15, 16, 26, 0.22)');
    ctx.fillStyle = mist;
    ctx.fillRect(mistShift * 0.2 - 30, h * 0.45, w + 60, h * 0.55);
  } else if (theme === 'awakening') {
    // Warm left & right brazier flicker + soft violet resonance inside the open portal
    const flickL = 0.08 + Math.sin(t * 6.3) * 0.025 + Math.cos(t * 9.7) * 0.015;
    const flickR = 0.08 + Math.cos(t * 5.8) * 0.025 + Math.sin(t * 8.4) * 0.015;
    const gL = ctx.createRadialGradient(w * 0.16, h * 0.44, 4, w * 0.16, h * 0.44, w * 0.22);
    gL.addColorStop(0, `rgba(251, 146, 60, ${flickL})`);
    gL.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gL;
    ctx.fillRect(0, 0, w, h);

    const gR = ctx.createRadialGradient(w * 0.85, h * 0.44, 4, w * 0.85, h * 0.44, w * 0.22);
    gR.addColorStop(0, `rgba(251, 146, 60, ${flickR})`);
    gR.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gR;
    ctx.fillRect(0, 0, w, h);

    const corePulse = 0.07 + Math.sin(t * 1.9) * 0.03;
    const gCore = ctx.createRadialGradient(w * 0.6, h * 0.42, 6, w * 0.6, h * 0.42, w * 0.24);
    gCore.addColorStop(0, `rgba(192, 132, 252, ${corePulse})`);
    gCore.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gCore;
    ctx.fillRect(0, 0, w, h);
  } else if (theme === 'celestial_truth' || theme === 'infinite') {
    const glowA = 0.09 + Math.sin(t * 1.2) * 0.03;
    const gSun = ctx.createRadialGradient(w * 0.36, h * 0.16, 12, w * 0.38, h * 0.25, w * 0.55);
    gSun.addColorStop(0, `rgba(250, 204, 21, ${glowA})`);
    gSun.addColorStop(0.5, `rgba(192, 132, 252, ${glowA * 0.55})`);
    gSun.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gSun;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Scene-coherent floating atmospheric particles (embers, sparks, mist wisps, golden motes)
  const speedScale =
    theme === 'ritual' || theme === 'tower_birth' ? 1.45 : theme === 'fallen' ? 0.55 : 0.9;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const driftX =
      theme === 'fallen'
        ? 0.014 + Math.sin(t * 0.6 + p.phase) * 0.008
        : p.vx + Math.sin(t * 0.9 + p.phase) * 0.009;
    const driftY = theme === 'fallen' ? -0.006 : p.vy * speedScale;

    p.x += driftX * dt;
    p.y += driftY * dt;

    if (p.y < -0.05) {
      p.y = 1.04;
      p.x = Math.random();
    } else if (p.y > 1.06) {
      p.y = -0.04;
    }
    if (p.x < -0.05) p.x = 1.05;
    if (p.x > 1.05) p.x = -0.05;

    const px = p.x * w;
    const py = p.y * h;
    const twinkle = 0.5 + 0.5 * Math.sin(t * 2.4 + p.phase);
    const alpha = p.alpha * (0.4 + twinkle * 0.6);

    ctx.save();
    if (theme === 'fallen' && p.kind === 'wisp') {
      const r = p.size * 5.2;
      const wg = ctx.createRadialGradient(px, py, 0, px, py, r);
      wg.addColorStop(0, `rgba(196, 181, 253, ${alpha * 0.34})`);
      wg.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = Math.min(0.85, alpha);
      ctx.fillStyle = i % 3 === 0 ? secondaryColor : accentColor;
      ctx.shadowColor = i % 3 === 0 ? secondaryColor : accentColor;
      ctx.shadowBlur = p.size * 3;
      ctx.beginPath();
      ctx.arc(px, py, p.size * (0.75 + twinkle * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function computeCameraTransform(motion: CinematicCameraMotion, progress01: number): string {
  const p = Math.max(0, Math.min(1, progress01));
  // Smooth ease-in-out sine curve for natural cinema crane/dolly feel
  const eased = 0.5 - 0.5 * Math.cos(p * Math.PI);
  switch (motion) {
    case 'dolly_in': {
      const scale = 1.04 + eased * 0.085;
      const ty = -eased * 1.4;
      return `translate3d(0%, ${ty.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
    }
    case 'pan_right': {
      const scale = 1.1;
      const tx = -2.4 + eased * 4.8;
      return `translate3d(${tx.toFixed(3)}%, 0%, 0) scale(${scale.toFixed(4)})`;
    }
    case 'pan_left': {
      const scale = 1.1;
      const tx = 2.4 - eased * 4.8;
      return `translate3d(${tx.toFixed(3)}%, 0%, 0) scale(${scale.toFixed(4)})`;
    }
    case 'tilt_up': {
      const scale = 1.11;
      const ty = 2.6 - eased * 5.0;
      return `translate3d(0%, ${ty.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
    }
    case 'slow_pull':
    default: {
      const scale = 1.125 - eased * 0.075;
      const ty = -0.8 + eased * 0.8;
      return `translate3d(0%, ${ty.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
    }
  }
}

export const CinematicSequence: React.FC<CinematicSequenceProps> = ({
  cinematicId,
  onComplete,
}) => {
  const cinematic = CINEMATICS[cinematicId];
  const beats = useMemo(() => flattenCinematicBeats(cinematic), [cinematic]);
  const sceneArtworkKeys = useMemo(
    () => Array.from(new Set(cinematic.scenes.map((s) => s.artworkKey))),
    [cinematic]
  );

  const [playback, setPlayback] = useState<CinematicPlaybackState>(() =>
    createInitialPlaybackState()
  );
  const [visibleChars, setVisibleChars] = useState<number>(0);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(false);
  const [autoProgress, setAutoProgress] = useState<number>(0);
  const [cameraProgress, setCameraProgress] = useState<number>(0);

  // Double-buffered crossfade state: outgoing layer stays 100% opaque underneath while
  // the incoming layer smoothly fades 0 -> 1 ONLY once decoded, preventing solid-color flashes.
  const firstArtworkKey = cinematic.scenes[0]?.artworkKey ?? 'aetherion_citadel';
  const [displayedArtworkKey, setDisplayedArtworkKey] =
    useState<CinematicArtworkKey>(firstArtworkKey);
  const [outgoingArtworkKey, setOutgoingArtworkKey] = useState<CinematicArtworkKey | null>(null);
  const [outgoingTransform, setOutgoingTransform] = useState<string>(
    computeCameraTransform(cinematic.scenes[0]?.cameraMotion ?? 'dolly_in', 0)
  );
  const [incomingVisible, setIncomingVisible] = useState<boolean>(true);
  const [readyArtworks, setReadyArtworks] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const key of sceneArtworkKeys) {
      if (isCinematicArtworkReady(key)) initial[key] = true;
    }
    return initial;
  });
  const [failedArtworks, setFailedArtworks] = useState<Record<string, boolean>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<AtmosphericParticle[]>(createParticlePool(64));
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const beatStartPerfRef = useRef<number>(performance.now());
  const revealedAtPerfRef = useRef<number | null>(null);
  const sceneStartPerfRef = useRef<number>(performance.now());
  const activeSceneIndexRef = useRef<number>(0);
  const transitionTokenRef = useRef<number>(0);
  const fadeClearTimerRef = useRef<number | null>(null);
  const displayedArtworkRef = useRef<CinematicArtworkKey>(firstArtworkKey);
  displayedArtworkRef.current = displayedArtworkKey;
  const cameraTransformRef = useRef<string>(
    computeCameraTransform(cinematic.scenes[0]?.cameraMotion ?? 'dolly_in', 0)
  );

  const currentBeat = beats[playback.beatIndex] ?? beats[0];
  const currentScene = currentBeat.scene;
  const isFinalBeat = playback.beatIndex >= beats.length - 1;

  // Keep latest state in refs for stable RAF & keyboard handlers
  const playbackRef = useRef(playback);
  playbackRef.current = playback;
  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;
  const currentBeatRef = useRef(currentBeat);
  currentBeatRef.current = currentBeat;

  const finishCinematic = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    audioEngine.stopAmbience();
    onCompleteRef.current();
  }, []);

  // Preload & decode every artwork used in this cinematic immediately on mount
  useEffect(() => {
    let cancelled = false;
    void preloadCinematicArtworks(sceneArtworkKeys).then((results) => {
      if (cancelled) return;
      setReadyArtworks((prev) => {
        const next = { ...prev };
        sceneArtworkKeys.forEach((key, idx) => {
          if (results[idx]) next[key] = true;
        });
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [sceneArtworkKeys]);

  // Reset state cleanly if cinematicId changes
  useEffect(() => {
    completedRef.current = false;
    transitionTokenRef.current += 1;
    if (fadeClearTimerRef.current !== null) {
      window.clearTimeout(fadeClearTimerRef.current);
      fadeClearTimerRef.current = null;
    }

    const init = createInitialPlaybackState();
    const firstScene = cinematic.scenes[0];
    const startKey = firstScene?.artworkKey ?? 'aetherion_citadel';

    setPlayback(init);
    setVisibleChars(0);
    setAutoProgress(0);
    setCameraProgress(0);
    setDisplayedArtworkKey(startKey);
    displayedArtworkRef.current = startKey;
    setOutgoingArtworkKey(null);
    setIncomingVisible(true);
    beatStartPerfRef.current = performance.now();
    revealedAtPerfRef.current = null;
    sceneStartPerfRef.current = performance.now();
    activeSceneIndexRef.current = 0;

    if (firstScene) {
      audioEngine.setCinematicAmbience(firstScene.theme);
      audioEngine.playCinematicSceneCue(firstScene.theme);
    }

    return () => {
      if (fadeClearTimerRef.current !== null) {
        window.clearTimeout(fadeClearTimerRef.current);
        fadeClearTimerRef.current = null;
      }
      audioEngine.stopAmbience();
    };
  }, [cinematic]);

  const startCrossfade = useCallback((fromKey: CinematicArtworkKey, toKey: CinematicArtworkKey) => {
    if (fadeClearTimerRef.current !== null) {
      window.clearTimeout(fadeClearTimerRef.current);
      fadeClearTimerRef.current = null;
    }
    setOutgoingTransform(cameraTransformRef.current);
    setOutgoingArtworkKey(fromKey);
    setDisplayedArtworkKey(toKey);
    displayedArtworkRef.current = toKey;
    setIncomingVisible(false);

    // Double RAF ensures the incoming pre-mounted layer commits opacity:0 before transitioning to 1
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIncomingVisible(true);
      });
    });

    fadeClearTimerRef.current = window.setTimeout(() => {
      setOutgoingArtworkKey(null);
      fadeClearTimerRef.current = null;
    }, 620);
  }, []);

  const transitionToScene = useCallback(
    (_fromArtwork: CinematicArtworkKey, nextScene: CinematicSceneDef) => {
      const targetKey = nextScene.artworkKey;
      const currentShownKey = displayedArtworkRef.current;

      sceneStartPerfRef.current = performance.now();
      setCameraProgress(0);
      audioEngine.setCinematicAmbience(nextScene.theme);
      audioEngine.playCinematicSceneCue(nextScene.theme);

      if (currentShownKey === targetKey) {
        return;
      }

      const token = ++transitionTokenRef.current;
      if (isCinematicArtworkReady(targetKey)) {
        startCrossfade(currentShownKey, targetKey);
      } else {
        // Hold current artwork fully visible until the next image finishes decoding (zero solid flash)
        void preloadCinematicArtwork(targetKey).then((ok) => {
          if (completedRef.current || transitionTokenRef.current !== token) return;
          if (ok) {
            setReadyArtworks((prev) => ({ ...prev, [targetKey]: true }));
          }
          startCrossfade(displayedArtworkRef.current, targetKey);
        });
      }
    },
    [startCrossfade]
  );

  const advance = useCallback(() => {
    if (completedRef.current) return;
    const prevBeat = beats[playbackRef.current.beatIndex];
    const result = handlePrimaryAdvance(playbackRef.current, beats);

    if (result.action === 'complete') {
      finishCinematic();
      return;
    }

    if (result.action === 'reveal_beat') {
      setPlayback(result.nextState);
      setVisibleChars(prevBeat.line.text.length);
      revealedAtPerfRef.current = performance.now();
      setAutoProgress(0);
      return;
    }

    // Advanced to next beat
    const nextBeat = beats[result.nextState.beatIndex];
    beatStartPerfRef.current = performance.now();
    revealedAtPerfRef.current = null;
    setVisibleChars(0);
    setAutoProgress(0);
    setPlayback(result.nextState);

    if (result.sceneChanged && nextBeat) {
      activeSceneIndexRef.current = nextBeat.sceneIndex;
      transitionToScene(prevBeat.scene.artworkKey, nextBeat.scene);
    } else {
      audioEngine.playCinematicBeatAdvance();
    }
  }, [beats, finishCinematic, transitionToScene]);

  const stepBack = useCallback(() => {
    if (completedRef.current) return;
    const prevBeat = beats[playbackRef.current.beatIndex];
    const res = handleStepBack(playbackRef.current, beats);
    if (!res.moved) return;

    const targetBeat = beats[res.nextState.beatIndex];
    beatStartPerfRef.current = performance.now();
    revealedAtPerfRef.current = performance.now();
    setVisibleChars(targetBeat.line.text.length);
    setAutoProgress(0);
    setPlayback(res.nextState);

    if (res.sceneChanged && targetBeat) {
      activeSceneIndexRef.current = targetBeat.sceneIndex;
      transitionToScene(prevBeat.scene.artworkKey, targetBeat.scene);
    } else {
      audioEngine.playCinematicBeatAdvance();
    }
  }, [beats, transitionToScene]);

  const jumpToScene = useCallback(
    (targetSceneIdx: number) => {
      if (completedRef.current) return;
      const firstBeatIdx = beats.findIndex((b) => b.sceneIndex === targetSceneIdx);
      if (firstBeatIdx < 0) return;
      const prevBeat = beats[playbackRef.current.beatIndex];
      const targetBeat = beats[firstBeatIdx];
      beatStartPerfRef.current = performance.now();
      revealedAtPerfRef.current = null;
      setVisibleChars(0);
      setAutoProgress(0);
      setPlayback({
        beatIndex: firstBeatIdx,
        isBeatFullyRevealed: false,
        completed: false,
      });
      if (prevBeat.sceneIndex !== targetSceneIdx) {
        activeSceneIndexRef.current = targetSceneIdx;
        transitionToScene(prevBeat.scene.artworkKey, targetBeat.scene);
      }
    },
    [beats, transitionToScene]
  );

  // Keyboard controls: Space/Enter/ArrowRight = advance, ArrowLeft = back, A = toggle auto, Esc = skip
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        finishCinematic();
      } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        advance();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepBack();
      } else if (e.code === 'KeyA') {
        e.preventDefault();
        setAutoAdvance((prev) => {
          const next = !prev;
          if (next && playbackRef.current.isBeatFullyRevealed) {
            revealedAtPerfRef.current = performance.now();
            setAutoProgress(0);
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advance, finishCinematic, stepBack]);

  // Unified animation loop: atmospheric canvas, gentle camera choreography, typewriter reveal & optional auto-advance
  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();
    const mountPerf = lastPerf;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastPerf) / 1000));
      lastPerf = now;
      const elapsedSec = (now - mountPerf) / 1000;

      const beat = currentBeatRef.current;
      const pb = playbackRef.current;

      // 1. Update smooth camera progress across the scene (~18s sweep)
      const sceneElapsedSec = (now - sceneStartPerfRef.current) / 1000;
      setCameraProgress(Math.min(1, sceneElapsedSec / 18));

      // 2. Update typewriter character reveal
      if (!pb.isBeatFullyRevealed) {
        const beatElapsedMs = now - beatStartPerfRef.current;
        const count = computeRevealCharCount(
          beat.line.text,
          beatElapsedMs,
          DEFAULT_REVEAL_CHARS_PER_SEC
        );
        setVisibleChars(count);
        if (count >= beat.line.text.length) {
          revealedAtPerfRef.current = now;
          setPlayback((cur) =>
            cur.beatIndex === beat.beatIndex && !cur.isBeatFullyRevealed
              ? { ...cur, isBeatFullyRevealed: true }
              : cur
          );
        }
      } else if (autoAdvanceRef.current) {
        if (revealedAtPerfRef.current === null) {
          revealedAtPerfRef.current = now;
        }
        const holdElapsed = now - revealedAtPerfRef.current;
        const prog = computeAutoAdvanceProgress(holdElapsed, beat.readingHoldMs);
        setAutoProgress(prog);
        if (prog >= 1) {
          advance();
        }
      }

      // 3. Render atmospheric lighting & particles on canvas overlay
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w > 0 && h > 0) {
          const targetW = Math.floor(w * dpr);
          const targetH = Math.floor(h * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.save();
            ctx.scale(dpr, dpr);
            drawAtmosphericOverlay(
              ctx,
              w,
              h,
              beat.scene.theme,
              beat.scene.accentColor,
              beat.scene.secondaryColor,
              elapsedSec,
              dt,
              particlesRef.current
            );
            ctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [advance]);

  const displayedText = playback.isBeatFullyRevealed
    ? currentBeat.line.text
    : currentBeat.line.text.slice(0, visibleChars);

  const cameraTransform = computeCameraTransform(currentScene.cameraMotion, cameraProgress);
  cameraTransformRef.current = cameraTransform;

  const finalCtaLabel =
    cinematicId === 'floor100_ascension' ? 'Despertar Ascensão Infinita' : 'Adentrar as Ruínas';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#040307] flex flex-col justify-between overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label={cinematic.title}
      data-testid="cinematic-sequence"
    >
      {/* FULL-STAGE PAINTED SCENE & CAMERA CHOREOGRAPHY (PRE-MOUNTED COMPOSITOR LAYERS) */}
      <div
        className="absolute inset-0 overflow-hidden cursor-pointer"
        onClick={advance}
        aria-label="Clique para revelar ou avançar o texto"
      >
        {sceneArtworkKeys.map((artKey) => {
          const asset = CINEMATIC_ARTWORKS[artKey];
          const isDisplayed = artKey === displayedArtworkKey;
          const isOutgoing = artKey === outgoingArtworkKey && !isDisplayed;
          const isFailed = Boolean(failedArtworks[artKey]);
          const isReady = Boolean(readyArtworks[artKey]) || isCinematicArtworkReady(artKey);

          const layerOpacity = isDisplayed
            ? incomingVisible
              ? 1
              : 0
            : isOutgoing
              ? 1
              : 0;
          const layerZIndex = isDisplayed ? 2 : isOutgoing ? 1 : 0;
          const shouldAnimateOpacity = isDisplayed && incomingVisible;

          return (
            <div
              key={artKey}
              data-testid={isDisplayed ? 'cinematic-active-artwork' : undefined}
              data-artwork-key={artKey}
              data-artwork-ready={isReady ? 'true' : 'false'}
              className="absolute inset-0 pointer-events-none"
              style={{
                background: isFailed ? asset.fallbackGradient : '#040307',
                zIndex: layerZIndex,
                opacity: layerOpacity,
                transition: shouldAnimateOpacity ? 'opacity 540ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
                visibility: isDisplayed || isOutgoing ? 'visible' : 'hidden',
                willChange: isDisplayed || isOutgoing ? 'opacity' : 'auto',
              }}
            >
              {!isFailed && (
                <img
                  src={asset.src}
                  alt={isDisplayed ? asset.alt : ''}
                  aria-hidden={!isDisplayed}
                  loading="eager"
                  decoding="sync"
                  referrerPolicy="no-referrer"
                  onLoad={() =>
                    setReadyArtworks((prev) => (prev[artKey] ? prev : { ...prev, [artKey]: true }))
                  }
                  onError={() =>
                    setFailedArtworks((prev) => ({ ...prev, [artKey]: true }))
                  }
                  className="w-full h-full object-cover will-change-transform"
                  style={{
                    objectPosition: asset.focalPoint,
                    transform: isDisplayed
                      ? cameraTransform
                      : isOutgoing
                        ? outgoingTransform
                        : 'translate3d(0%, 0%, 0) scale(1.04)',
                  }}
                />
              )}
            </div>
          );
        })}

        {/* Real-time atmospheric lighting & particle overlay */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-[3]"
        />

        {/* Cinema vignette + high-contrast top/bottom reading scrims */}
        <div
          className="absolute inset-0 pointer-events-none z-[4]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, rgba(4,3,7,0.04) 24%, rgba(4,3,7,0.68) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-36 pointer-events-none z-[4]"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,3,7,0.92) 0%, rgba(4,3,7,0.52) 55%, rgba(4,3,7,0) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[52%] pointer-events-none z-[4]"
          style={{
            background:
              'linear-gradient(0deg, rgba(4,3,7,0.98) 0%, rgba(7,5,12,0.88) 48%, rgba(7,5,12,0.34) 80%, rgba(4,3,7,0) 100%)',
          }}
        />
      </div>

      {/* TOP LETTERBOX BAR: ACT IDENTITY & PLAYBACK CONTROLS */}
      <header className="relative z-10 flex items-start justify-between gap-4 px-5 sm:px-9 pt-5 sm:pt-7 pointer-events-none">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 text-[11px] font-mono-num uppercase tracking-[0.24em]">
            <span
              className="inline-block w-2 h-2 rotate-45 shrink-0"
              style={{
                backgroundColor: currentScene.accentColor,
                boxShadow: `0 0 10px ${currentScene.accentColor}`,
              }}
            />
            <span style={{ color: currentScene.accentColor }} data-testid="cinematic-act-label">
              {currentScene.actLabel}
            </span>
          </div>
          <h1
            className="font-display font-bold text-lg sm:text-2xl tracking-[0.07em] text-[#f7e7c1] mt-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
            data-testid="cinematic-scene-title"
          >
            {currentScene.title}
          </h1>
          <div className="text-[11px] font-mono-num uppercase tracking-[0.16em] text-[#b4a99a] mt-0.5">
            {currentScene.locationLabel}
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          <RpgButton
            variant={autoAdvance ? 'gold' : 'secondary'}
            size="sm"
            icon={
              autoAdvance ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />
            }
            onClick={(e) => {
              e.stopPropagation();
              setAutoAdvance((prev) => {
                const next = !prev;
                if (next && playbackRef.current.isBeatFullyRevealed) {
                  revealedAtPerfRef.current = performance.now();
                  setAutoProgress(0);
                }
                return next;
              });
            }}
            data-testid="cinematic-auto-toggle"
          >
            {autoAdvance ? 'Auto: Ligado' : 'Auto: Manual'}
          </RpgButton>
          <RpgButton
            variant="secondary"
            size="sm"
            icon={<SkipIcon className="w-3.5 h-3.5" />}
            onClick={(e) => {
              e.stopPropagation();
              finishCinematic();
            }}
            data-testid="cinematic-skip-btn"
          >
            Pular
          </RpgButton>
        </div>
      </header>

      {/* BOTTOM THEATER NARRATION STAGE */}
      <footer className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-8 pb-6 sm:pb-8">
        <div
          className="relative bg-[#0a0811]/92 border border-[#c99a45]/35 shadow-[0_20px_60px_rgba(0,0,0,0.85)] overflow-hidden"
          onClick={(e) => {
            e.stopPropagation();
            advance();
          }}
        >
          {/* Auto-advance reading progress hairline along top edge */}
          <div className="h-[2px] w-full bg-[#1a1524]">
            <div
              className="h-full transition-[width] duration-75"
              style={{
                width: autoAdvance
                  ? `${Math.round(autoProgress * 100)}%`
                  : `${Math.round(((playback.beatIndex + 1) / Math.max(1, beats.length)) * 100)}%`,
                background: `linear-gradient(90deg, ${currentScene.secondaryColor}, ${currentScene.accentColor}, #fff0bc)`,
              }}
            />
          </div>

          <div className="px-5 sm:px-8 pt-5 pb-4 sm:pt-6 sm:pb-5 cursor-pointer">
            {/* Speaker Attribution + Beat Counter */}
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="text-[11px] font-display font-bold uppercase tracking-[0.22em]"
                  style={{ color: currentScene.accentColor }}
                  data-testid="cinematic-speaker"
                >
                  {currentBeat.line.speaker ?? cinematic.title}
                </span>
                <span className="h-px w-8 bg-[#c99a45]/35 hidden sm:inline-block" />
              </div>
              <span className="text-[11px] font-mono-num uppercase tracking-[0.16em] text-[#9b9082] tabular-nums shrink-0">
                {playback.beatIndex + 1} / {beats.length}
              </span>
            </div>

            {/* Narration Prose */}
            <div className="min-h-[82px] sm:min-h-[88px] flex items-center">
              <p
                className={
                  currentBeat.line.emphasis === 'final'
                    ? 'font-display font-bold text-xl sm:text-3xl tracking-[0.06em] text-[#fff0bc] leading-snug'
                    : currentBeat.line.emphasis === 'accent'
                      ? 'text-[16px] sm:text-[19px] font-medium text-[#f5ead4] leading-[1.7] tracking-[0.01em]'
                      : 'text-[16px] sm:text-[18px] text-[#ded5c6] leading-[1.72]'
                }
                data-testid="cinematic-narration-text"
              >
                {displayedText}
                {!playback.isBeatFullyRevealed && (
                  <span
                    className="inline-block w-[2px] h-[1em] align-[-0.12em] ml-1 animate-pulse"
                    style={{ backgroundColor: currentScene.accentColor }}
                  />
                )}
              </p>
            </div>
          </div>

          {/* Controls & Segmented Act Navigator */}
          <div
            className="px-5 sm:px-8 py-3 bg-[#07050c]/95 border-t border-[#c99a45]/20 flex flex-wrap items-center justify-between gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Scene jump segments */}
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Atos da sequência cinematográfica"
            >
              {cinematic.scenes.map((sc, idx) => {
                const isCurrent = idx === currentBeat.sceneIndex;
                const isPast = idx < currentBeat.sceneIndex;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    title={`${sc.actLabel} — ${sc.title}`}
                    onClick={() => jumpToScene(idx)}
                    className="group py-1.5 px-0.5 cursor-pointer focus:outline-none"
                  >
                    <span
                      className="block h-1.5 transition-all duration-300"
                      style={{
                        width: isCurrent ? 30 : 14,
                        backgroundColor: isCurrent
                          ? currentScene.accentColor
                          : isPast
                            ? 'rgba(212, 166, 74, 0.55)'
                            : 'rgba(148, 163, 184, 0.25)',
                      }}
                    />
                  </button>
                );
              })}
              <span className="hidden md:inline-block ml-2 text-[10px] font-mono-num uppercase tracking-[0.14em] text-[#8d8377]">
                Espaço Avançar · ← Voltar · Esc Pular
              </span>
            </div>

            {/* Step Back + Primary Advance */}
            <div className="flex items-center gap-2 ml-auto">
              <RpgButton
                variant="ghost"
                size="sm"
                icon={<ChevronLeft className="w-4 h-4" />}
                disabled={playback.beatIndex === 0}
                onClick={stepBack}
                data-testid="cinematic-prev-btn"
              >
                Anterior
              </RpgButton>
              <RpgButton
                variant={isFinalBeat && playback.isBeatFullyRevealed ? 'gold' : 'arcane'}
                size="sm"
                onClick={advance}
                data-testid="cinematic-next-btn"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span>
                    {!playback.isBeatFullyRevealed
                      ? 'Revelar'
                      : isFinalBeat
                        ? finalCtaLabel
                        : 'Avançar'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </RpgButton>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
