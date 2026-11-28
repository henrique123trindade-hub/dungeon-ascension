import test from 'node:test';
import assert from 'node:assert/strict';
import { CINEMATICS } from '../data/lore';
import {
  computeAutoAdvanceProgress,
  computeReadingHoldMs,
  computeRevealCharCount,
  createInitialPlaybackState,
  flattenCinematicBeats,
  handlePrimaryAdvance,
  handleStepBack,
} from './cinematicLogic';

test('flattenCinematicBeats flattens intro and floor100 cinematics with consistent indices', () => {
  const introBeats = flattenCinematicBeats(CINEMATICS.intro);
  assert.ok(introBeats.length >= 6);
  assert.equal(introBeats[0].beatIndex, 0);
  assert.equal(introBeats[0].totalBeats, introBeats.length);
  assert.equal(introBeats[introBeats.length - 1].beatIndex, introBeats.length - 1);

  const f100Beats = flattenCinematicBeats(CINEMATICS.floor100_ascension);
  assert.ok(f100Beats.length >= 3);
  assert.equal(f100Beats[0].totalScenes, CINEMATICS.floor100_ascension.scenes.length);
});

test('handlePrimaryAdvance reveals text first, then advances beat, then completes on last beat', () => {
  const beats = flattenCinematicBeats(CINEMATICS.intro);
  let state = createInitialPlaybackState();

  // First click reveals text of beat 0
  const r1 = handlePrimaryAdvance(state, beats);
  assert.equal(r1.action, 'reveal_beat');
  assert.equal(r1.nextState.beatIndex, 0);
  assert.equal(r1.nextState.isBeatFullyRevealed, true);
  assert.equal(r1.nextState.completed, false);
  state = r1.nextState;

  // Second click advances to beat 1
  const r2 = handlePrimaryAdvance(state, beats);
  assert.equal(r2.action, 'next_beat');
  assert.equal(r2.nextState.beatIndex, 1);
  assert.equal(r2.nextState.isBeatFullyRevealed, false);
  state = r2.nextState;

  // Jump to final beat revealed -> next advance completes cinematic
  const finalState = {
    beatIndex: beats.length - 1,
    isBeatFullyRevealed: true,
    completed: false,
  };
  const rEnd = handlePrimaryAdvance(finalState, beats);
  assert.equal(rEnd.action, 'complete');
  assert.equal(rEnd.nextState.completed, true);
});

test('handleStepBack steps to previous beat immediately revealed and clamps at beat 0', () => {
  const beats = flattenCinematicBeats(CINEMATICS.intro);
  const atStart = createInitialPlaybackState();
  const resStart = handleStepBack(atStart, beats);
  assert.equal(resStart.moved, false);
  assert.equal(resStart.nextState.beatIndex, 0);

  const atTwo = { beatIndex: 2, isBeatFullyRevealed: false, completed: false };
  const resBack = handleStepBack(atTwo, beats);
  assert.equal(resBack.moved, true);
  assert.equal(resBack.nextState.beatIndex, 1);
  assert.equal(resBack.nextState.isBeatFullyRevealed, true);
});

test('computeRevealCharCount and computeReadingHoldMs produce generous, bounded pacing', () => {
  const sample = 'Nas alturas brancas de Aetherion, o Núcleo da Ascensão iluminava cada ponte.';
  assert.equal(computeRevealCharCount(sample, 0, 50), 0);
  assert.equal(computeRevealCharCount(sample, 500, 50), 25);
  assert.equal(computeRevealCharCount(sample, 10000, 50), sample.length);

  const shortHold = computeReadingHoldMs({ text: 'A ascensão começa agora.', durationSec: 2.0 });
  const longHold = computeReadingHoldMs({
    text: 'Quando os sete soberanos encerraram o grande salão subterrâneo para exigir imortalidade, o cristal não lhes deu paz — partiu a terra ao meio.',
    durationSec: 4.5,
  });
  assert.ok(shortHold >= 3600);
  assert.ok(longHold > shortHold);
  assert.ok(longHold <= 9500);
  assert.equal(computeAutoAdvanceProgress(-50, 4000), 0);
  assert.equal(computeAutoAdvanceProgress(2000, 4000), 0.5);
  assert.equal(computeAutoAdvanceProgress(5000, 4000), 1);
});
