import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeAmbientGain } from './audioEngine';
import { createDefaultSettings, validateAndMigrateSave } from './saveManager';

describe('Dungeon Ambience Mute Controls', () => {
  it('returns 0 gain whenever ambientMuted or global muted or masterVolume <= 0', () => {
    assert.equal(computeAmbientGain(0.7, false, true), 0);
    assert.equal(computeAmbientGain(0.7, true, false), 0);
    assert.equal(computeAmbientGain(0, false, false), 0);
    assert.equal(computeAmbientGain(-0.2, false, false), 0);
  });

  it('returns positive bounded gain when unmuted and masterVolume > 0', () => {
    const mid = computeAmbientGain(0.7, false, false);
    assert.ok(mid > 0 && mid <= 0.11);
    assert.equal(computeAmbientGain(1, false, false), 0.075);
  });

  it('defaults ambientMuted to false and preserves saved boolean across migration', () => {
    const defaults = createDefaultSettings();
    assert.equal(defaults.ambientMuted, false);

    const legacy = validateAndMigrateSave({ settings: { muted: false } });
    assert.equal(legacy.settings.ambientMuted, false);

    const mutedAmb = validateAndMigrateSave({ settings: { ambientMuted: true, muted: false } });
    assert.equal(mutedAmb.settings.ambientMuted, true);
    assert.equal(mutedAmb.settings.muted, false);
  });
});
