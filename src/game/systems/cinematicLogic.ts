import type { CinematicDef, CinematicSceneDef, CinematicSceneLine } from '../data/lore';

export interface CinematicBeat {
  beatIndex: number;
  totalBeats: number;
  sceneIndex: number;
  totalScenes: number;
  lineIndexInScene: number;
  linesInScene: number;
  scene: CinematicSceneDef;
  line: CinematicSceneLine;
  readingHoldMs: number;
}

export interface CinematicPlaybackState {
  beatIndex: number;
  isBeatFullyRevealed: boolean;
  completed: boolean;
}

export interface AdvanceResult {
  nextState: CinematicPlaybackState;
  action: 'reveal_beat' | 'next_beat' | 'complete';
  sceneChanged: boolean;
}

export const DEFAULT_REVEAL_CHARS_PER_SEC = 48;

/**
 * Estimates a generous reading hold duration (after text finishes revealing)
 * so auto-advance mode never rushes the player through longer dark-fantasy prose.
 */
export function computeReadingHoldMs(line: CinematicSceneLine): number {
  const words = line.text.trim().split(/\s+/).filter(Boolean).length;
  const fromWords = 2400 + words * 195;
  const fromDurationSec = Math.round((line.durationSec ?? 3.5) * 1000);
  return Math.max(3600, Math.min(9500, Math.max(fromWords, fromDurationSec)));
}

/**
 * Flattens a CinematicDef's scenes and lines into an ordered list of playable beats.
 */
export function flattenCinematicBeats(cinematic: CinematicDef): CinematicBeat[] {
  const raw: Array<{
    sceneIndex: number;
    lineIndexInScene: number;
    linesInScene: number;
    scene: CinematicSceneDef;
    line: CinematicSceneLine;
  }> = [];

  cinematic.scenes.forEach((scene, sceneIndex) => {
    scene.lines.forEach((line, lineIndexInScene) => {
      raw.push({
        sceneIndex,
        lineIndexInScene,
        linesInScene: scene.lines.length,
        scene,
        line,
      });
    });
  });

  const totalBeats = raw.length;
  const totalScenes = cinematic.scenes.length;

  return raw.map((item, beatIndex) => ({
    ...item,
    beatIndex,
    totalBeats,
    totalScenes,
    readingHoldMs: computeReadingHoldMs(item.line),
  }));
}

export function createInitialPlaybackState(): CinematicPlaybackState {
  return {
    beatIndex: 0,
    isBeatFullyRevealed: false,
    completed: false,
  };
}

/**
 * Computes how many characters of a beat's text should be visible at elapsedMs.
 */
export function computeRevealCharCount(
  text: string,
  elapsedMs: number,
  charsPerSec = DEFAULT_REVEAL_CHARS_PER_SEC
): number {
  if (elapsedMs <= 0) return 0;
  const rawCount = Math.floor((elapsedMs / 1000) * Math.max(10, charsPerSec));
  return Math.min(text.length, Math.max(0, rawCount));
}

/**
 * Handles player-initiated primary advance (click / Space / Enter / ArrowRight):
 * 1. If the current beat is still revealing characters, immediately reveals all text.
 * 2. If already fully revealed and more beats remain, advances to the next beat.
 * 3. If on the final beat and fully revealed, marks the cinematic complete.
 */
export function handlePrimaryAdvance(
  state: CinematicPlaybackState,
  beats: ReadonlyArray<CinematicBeat>
): AdvanceResult {
  if (beats.length === 0 || state.completed) {
    return {
      nextState: { ...state, completed: true, isBeatFullyRevealed: true },
      action: 'complete',
      sceneChanged: false,
    };
  }

  if (!state.isBeatFullyRevealed) {
    return {
      nextState: { ...state, isBeatFullyRevealed: true },
      action: 'reveal_beat',
      sceneChanged: false,
    };
  }

  const nextIndex = state.beatIndex + 1;
  if (nextIndex >= beats.length) {
    return {
      nextState: {
        beatIndex: state.beatIndex,
        isBeatFullyRevealed: true,
        completed: true,
      },
      action: 'complete',
      sceneChanged: false,
    };
  }

  const prevSceneIndex = beats[state.beatIndex]?.sceneIndex ?? 0;
  const nextSceneIndex = beats[nextIndex]?.sceneIndex ?? 0;

  return {
    nextState: {
      beatIndex: nextIndex,
      isBeatFullyRevealed: false,
      completed: false,
    },
    action: 'next_beat',
    sceneChanged: prevSceneIndex !== nextSceneIndex,
  };
}

/**
 * Steps back to the previous beat (already revealed for instant re-reading).
 */
export function handleStepBack(
  state: CinematicPlaybackState,
  beats: ReadonlyArray<CinematicBeat>
): { nextState: CinematicPlaybackState; moved: boolean; sceneChanged: boolean } {
  if (state.beatIndex <= 0 || beats.length === 0) {
    return { nextState: state, moved: false, sceneChanged: false };
  }

  const prevIndex = state.beatIndex - 1;
  const oldScene = beats[state.beatIndex]?.sceneIndex ?? 0;
  const newScene = beats[prevIndex]?.sceneIndex ?? 0;

  return {
    nextState: {
      beatIndex: prevIndex,
      isBeatFullyRevealed: true,
      completed: false,
    },
    moved: true,
    sceneChanged: oldScene !== newScene,
  };
}

/**
 * Computes normalized auto-advance progress (0..1) once a beat has finished revealing.
 */
export function computeAutoAdvanceProgress(
  elapsedAfterRevealMs: number,
  readingHoldMs: number
): number {
  if (readingHoldMs <= 0) return 1;
  return Math.max(0, Math.min(1, elapsedAfterRevealMs / readingHoldMs));
}
