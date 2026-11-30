import type { Rarity, SettingsData } from '../types';

const FARID_VOICE_URL = '/assets/aistudio/ssstik__mp3cut.net__c9a7cf13.mp3';

export function computeAmbientGain(
  masterVolume: number,
  muted: boolean,
  ambientMuted: boolean
): number {
  if (muted || ambientMuted || !Number.isFinite(masterVolume) || masterVolume <= 0) {
    return 0;
  }
  return Math.min(0.11, Math.max(0, masterVolume) * 0.075);
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterVolume = 0.7;
  private sfxVolume = 0.85;
  private muted = false;
  private ambientMuted = false;

  private faridVoiceRawPromise: Promise<ArrayBuffer | null> | null = null;
  private faridVoiceRaw: ArrayBuffer | null = null;
  private faridVoiceBuffer: AudioBuffer | null = null;
  private faridVoiceDecoding = false;
  private faridVoiceGain: GainNode | null = null;
  private activeFallbackAudios = new Set<HTMLAudioElement>();

  // Subtle dark-fantasy ambient drone nodes (per biome or cinematic)
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientMode: string | null = null;
  private lastAmbientRequest: {
    modeKey: string;
    freqs: number[];
    filterFreq: number;
    wave: OscillatorType;
  } | null = null;

  constructor() {
    this.preloadFaridVoice();
  }

  public applySettings(settings: SettingsData) {
    this.masterVolume = settings.masterVolume;
    this.sfxVolume = settings.sfxVolume;
    this.muted = settings.muted;
    this.ambientMuted = Boolean(settings.ambientMuted);

    const voiceVol = this.muted ? 0 : Math.min(1, Math.max(0, this.masterVolume * this.sfxVolume));
    if (this.faridVoiceGain && this.ctx) {
      this.faridVoiceGain.gain.setValueAtTime(voiceVol, this.ctx.currentTime);
    }
    for (const audio of this.activeFallbackAudios) {
      audio.muted = this.muted;
      audio.volume = voiceVol;
    }

    const ambVol = computeAmbientGain(this.masterVolume, this.muted, this.ambientMuted);
    if (ambVol <= 0) {
      this.stopAmbientOscillatorsOnly();
    } else if (this.ambientGain && this.ctx && this.ambientOscs.length > 0) {
      this.ambientGain.gain.setTargetAtTime(ambVol, this.ctx.currentTime, 0.15);
    } else if (this.lastAmbientRequest) {
      const req = this.lastAmbientRequest;
      this.startAmbientChord(req.modeKey, req.freqs, req.filterFreq, req.wave);
    }
  }

  public preloadFaridVoice() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    if (!this.faridVoiceRawPromise) {
      this.faridVoiceRawPromise = fetch(FARID_VOICE_URL)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => {
          this.faridVoiceRaw = buf;
          if (buf && this.ctx) {
            this.ensureFaridVoiceDecoded(this.ctx);
          }
          return buf;
        })
        .catch(() => null);
    } else if (this.faridVoiceRaw && this.ctx && !this.faridVoiceBuffer) {
      this.ensureFaridVoiceDecoded(this.ctx);
    }
  }

  private ensureFaridVoiceDecoded(ctx: AudioContext) {
    if (this.faridVoiceBuffer || this.faridVoiceDecoding || !this.faridVoiceRaw) return;
    this.faridVoiceDecoding = true;
    const copy = this.faridVoiceRaw.slice(0);
    ctx
      .decodeAudioData(copy)
      .then((decoded) => {
        this.faridVoiceBuffer = decoded;
      })
      .catch(() => {})
      .finally(() => {
        this.faridVoiceDecoding = false;
      });
  }

  private ensureAudioContext(): AudioContext | null {
    if (this.muted || this.masterVolume <= 0) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.faridVoiceRaw && !this.faridVoiceBuffer) {
      this.ensureFaridVoiceDecoded(this.ctx);
    }
    return this.ctx;
  }

  private getContext(): AudioContext | null {
    if (this.sfxVolume <= 0) return null;
    return this.ensureAudioContext();
  }

  private gainLevel(base: number): number {
    return Math.min(0.45, base * this.masterVolume * this.sfxVolume);
  }

  private pitchJitter(freq: number, pct = 0.08): number {
    return freq * (1 + (Math.random() * 2 - 1) * pct);
  }

  private playTone(opts: {
    type: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    duration: number;
    gain: number;
    delay?: number;
  }) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(24, opts.freqStart), now);
    if (opts.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, opts.freqEnd), now + opts.duration);
    }
    const peak = this.gainLevel(opts.gain);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + opts.duration + 0.02);
  }

  private playNoise(duration: number, gain: number, cutoffFreq = 800, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffFreq, ctx.currentTime + delay);

      const g = ctx.createGain();
      const now = ctx.currentTime + delay;
      const peak = this.gainLevel(gain);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch {
      // Ignore in headless audio environments
    }
  }

  public playAttack(style: 'melee' | 'dagger' | 'arcane' | 'bow' | 'banana' | 'ball_blue' | 'ball_red') {
    if (style === 'melee') {
      this.playTone({
        type: 'sawtooth',
        freqStart: this.pitchJitter(190),
        freqEnd: 70,
        duration: 0.11,
        gain: 0.14,
      });
    } else if (style === 'dagger') {
      this.playTone({
        type: 'triangle',
        freqStart: this.pitchJitter(680),
        freqEnd: 260,
        duration: 0.075,
        gain: 0.12,
      });
    } else if (style === 'bow') {
      this.playTone({
        type: 'triangle',
        freqStart: this.pitchJitter(420),
        freqEnd: 165,
        duration: 0.09,
        gain: 0.12,
      });
    } else if (style === 'banana') {
      // Crisp spinning boomerang-like banana toss whoosh
      this.playTone({
        type: 'sine',
        freqStart: this.pitchJitter(340),
        freqEnd: 610,
        duration: 0.065,
        gain: 0.11,
      });
      this.playTone({
        type: 'triangle',
        freqStart: this.pitchJitter(590),
        freqEnd: 290,
        duration: 0.08,
        gain: 0.09,
        delay: 0.03,
      });
    } else if (style === 'ball_blue') {
      // Crisp stadium kick thump + electric blue shimmer
      this.playTone({
        type: 'sine',
        freqStart: this.pitchJitter(175),
        freqEnd: 62,
        duration: 0.09,
        gain: 0.16,
      });
      this.playTone({
        type: 'triangle',
        freqStart: this.pitchJitter(540),
        freqEnd: 880,
        duration: 0.07,
        gain: 0.09,
        delay: 0.015,
      });
    } else if (style === 'ball_red') {
      // Heavy fiery kick thump + blazing crackle
      this.playTone({
        type: 'sine',
        freqStart: this.pitchJitter(160),
        freqEnd: 54,
        duration: 0.1,
        gain: 0.17,
      });
      this.playTone({
        type: 'sawtooth',
        freqStart: this.pitchJitter(310),
        freqEnd: 145,
        duration: 0.085,
        gain: 0.09,
        delay: 0.015,
      });
    } else {
      this.playTone({
        type: 'sine',
        freqStart: this.pitchJitter(520),
        freqEnd: 290,
        duration: 0.11,
        gain: 0.13,
      });
    }
  }

  public playHit(isCrit: boolean) {
    if (isCrit) {
      this.playTone({
        type: 'sawtooth',
        freqStart: this.pitchJitter(540),
        freqEnd: 180,
        duration: 0.14,
        gain: 0.18,
      });
      this.playTone({
        type: 'triangle',
        freqStart: this.pitchJitter(980),
        freqEnd: 1320,
        duration: 0.12,
        gain: 0.14,
        delay: 0.02,
      });
    } else {
      this.playTone({
        type: 'square',
        freqStart: this.pitchJitter(170),
        freqEnd: 75,
        duration: 0.07,
        gain: 0.1,
      });
    }
  }

  public playEnemyDeath(isBoss = false) {
    if (isBoss) {
      this.playTone({ type: 'sawtooth', freqStart: 140, freqEnd: 38, duration: 0.55, gain: 0.28 });
      this.playTone({ type: 'triangle', freqStart: 320, freqEnd: 640, duration: 0.4, gain: 0.2, delay: 0.15 });
      this.playTone({ type: 'sine', freqStart: 480, freqEnd: 960, duration: 0.45, gain: 0.18, delay: 0.3 });
    } else {
      this.playTone({
        type: 'sawtooth',
        freqStart: this.pitchJitter(240),
        freqEnd: 62,
        duration: 0.14,
        gain: 0.14,
      });
    }
  }

  public playDash() {
    this.playTone({
      type: 'sine',
      freqStart: this.pitchJitter(310),
      freqEnd: 120,
      duration: 0.12,
      gain: 0.14,
    });
  }

  public playSkill(element: string) {
    switch (element) {
      case 'fire':
        this.playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 58, duration: 0.24, gain: 0.2 });
        break;
      case 'lightning':
        this.playTone({ type: 'square', freqStart: 920, freqEnd: 240, duration: 0.16, gain: 0.16 });
        this.playTone({ type: 'square', freqStart: 1280, freqEnd: 380, duration: 0.12, gain: 0.12, delay: 0.04 });
        break;
      case 'ice':
        this.playTone({ type: 'sine', freqStart: 1120, freqEnd: 620, duration: 0.28, gain: 0.16 });
        break;
      case 'gravity':
        this.playTone({ type: 'sine', freqStart: 95, freqEnd: 46, duration: 0.35, gain: 0.22 });
        break;
      case 'primate':
        this.playTone({ type: 'triangle', freqStart: 320, freqEnd: 560, duration: 0.12, gain: 0.15 });
        this.playTone({ type: 'sine', freqStart: 560, freqEnd: 260, duration: 0.14, gain: 0.13, delay: 0.07 });
        break;
      default:
        this.playTone({ type: 'triangle', freqStart: 460, freqEnd: 180, duration: 0.2, gain: 0.17 });
        break;
    }
  }

  public playSlattSkill(kind: 'banana_bomb' | 'banana_peel' | 'primate_fury' | 'banana_rain' | 'peel_slip') {
    if (kind === 'banana_bomb') {
      this.playTone({ type: 'sine', freqStart: 360, freqEnd: 720, duration: 0.1, gain: 0.14 });
      this.playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 68, duration: 0.22, gain: 0.18, delay: 0.06 });
    } else if (kind === 'banana_peel') {
      this.playTone({ type: 'triangle', freqStart: 520, freqEnd: 300, duration: 0.09, gain: 0.12 });
      this.playTone({ type: 'sine', freqStart: 640, freqEnd: 420, duration: 0.08, gain: 0.1, delay: 0.06 });
    } else if (kind === 'peel_slip') {
      this.playTone({ type: 'sine', freqStart: 660, freqEnd: 240, duration: 0.12, gain: 0.11 });
    } else if (kind === 'primate_fury') {
      // Energetic primal battle-cry triad
      this.playTone({ type: 'sawtooth', freqStart: 260, freqEnd: 440, duration: 0.14, gain: 0.16 });
      this.playTone({ type: 'triangle', freqStart: 440, freqEnd: 660, duration: 0.16, gain: 0.16, delay: 0.09 });
      this.playTone({ type: 'triangle', freqStart: 587, freqEnd: 880, duration: 0.2, gain: 0.15, delay: 0.18 });
    } else {
      // Banana rain whistle + barrage
      this.playTone({ type: 'sine', freqStart: 880, freqEnd: 320, duration: 0.22, gain: 0.14 });
      this.playTone({ type: 'triangle', freqStart: 620, freqEnd: 240, duration: 0.2, gain: 0.12, delay: 0.1 });
    }
  }

  public playFaridSkill(
    kind: 'chute_tricolor' | 'imortal_shield' | 'avalanche_tricolor' | 'gloria_imortal' | 'espirito_imortal'
  ) {
    if (kind === 'chute_tricolor') {
      this.playTone({ type: 'sine', freqStart: 190, freqEnd: 52, duration: 0.13, gain: 0.2 });
      this.playTone({ type: 'triangle', freqStart: 580, freqEnd: 1120, duration: 0.16, gain: 0.15, delay: 0.02 });
    } else if (kind === 'imortal_shield') {
      this.playTone({ type: 'sine', freqStart: 392, freqEnd: 587, duration: 0.2, gain: 0.15 });
      this.playTone({ type: 'triangle', freqStart: 587, freqEnd: 784, duration: 0.22, gain: 0.14, delay: 0.08 });
    } else if (kind === 'avalanche_tricolor') {
      this.playTone({ type: 'sawtooth', freqStart: 240, freqEnd: 78, duration: 0.28, gain: 0.19 });
      this.playTone({ type: 'sine', freqStart: 420, freqEnd: 180, duration: 0.24, gain: 0.15, delay: 0.05 });
    } else if (kind === 'gloria_imortal') {
      this.playTone({ type: 'triangle', freqStart: 523, freqEnd: 784, duration: 0.16, gain: 0.14 });
      this.playTone({ type: 'sine', freqStart: 784, freqEnd: 340, duration: 0.24, gain: 0.14, delay: 0.09 });
    } else {
      // Espírito Imortal heroic surge
      [392, 494, 587, 784].forEach((n, idx) => {
        this.playTone({ type: 'triangle', freqStart: n, duration: 0.22, gain: 0.14, delay: idx * 0.06 });
      });
    }
  }

  /**
   * Exclusive voice clip for Farid active skills (Q, E, R, F).
   * Always overlaps cleanly without interrupting prior playbacks or applying any cooldown.
   */
  public playFaridSkillVoice() {
    if (this.muted || this.masterVolume <= 0 || this.sfxVolume <= 0) return;
    if (typeof window === 'undefined') return;

    const voiceVol = Math.min(1, Math.max(0, this.masterVolume * this.sfxVolume));
    const ctx = this.getContext();

    if (ctx && this.faridVoiceBuffer) {
      if (!this.faridVoiceGain) {
        this.faridVoiceGain = ctx.createGain();
        this.faridVoiceGain.connect(ctx.destination);
      }
      this.faridVoiceGain.gain.setValueAtTime(voiceVol, ctx.currentTime);
      const source = ctx.createBufferSource();
      source.buffer = this.faridVoiceBuffer;
      source.connect(this.faridVoiceGain);
      source.start(0);
      return;
    }

    // Ensure preloaded buffer finishes decoding while falling back immediately to an independent Audio element
    this.preloadFaridVoice();
    if (ctx && this.faridVoiceRaw) {
      this.ensureFaridVoiceDecoded(ctx);
    }

    if (typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(FARID_VOICE_URL);
        audio.volume = voiceVol;
        audio.muted = this.muted;
        this.activeFallbackAudios.add(audio);
        const cleanup = () => {
          this.activeFallbackAudios.delete(audio);
        };
        audio.addEventListener('ended', cleanup, { once: true });
        audio.addEventListener('error', cleanup, { once: true });
        audio.play().catch(cleanup);
      } catch {
        // Ignore autoplay restrictions in headless contexts
      }
    }
  }

  public playBaldassoSkill(
    kind: 'chute_colorado' | 'muralha_colorada' | 'furia_beira_rio' | 'inferno_colorado'
  ) {
    if (kind === 'chute_colorado') {
      this.playTone({ type: 'sine', freqStart: 165, freqEnd: 48, duration: 0.14, gain: 0.21 });
      this.playTone({ type: 'sawtooth', freqStart: 310, freqEnd: 92, duration: 0.22, gain: 0.17, delay: 0.03 });
    } else if (kind === 'muralha_colorada') {
      this.playTone({ type: 'sawtooth', freqStart: 140, freqEnd: 220, duration: 0.22, gain: 0.17 });
      this.playTone({ type: 'triangle', freqStart: 280, freqEnd: 440, duration: 0.22, gain: 0.14, delay: 0.07 });
    } else if (kind === 'furia_beira_rio') {
      this.playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 330, duration: 0.16, gain: 0.18 });
      this.playTone({ type: 'sawtooth', freqStart: 330, freqEnd: 494, duration: 0.18, gain: 0.16, delay: 0.09 });
      this.playTone({ type: 'triangle', freqStart: 440, freqEnd: 659, duration: 0.22, gain: 0.16, delay: 0.18 });
    } else {
      // Inferno Colorado roaring flame eruption
      this.playTone({ type: 'sawtooth', freqStart: 195, freqEnd: 56, duration: 0.34, gain: 0.2 });
      this.playTone({ type: 'triangle', freqStart: 360, freqEnd: 120, duration: 0.28, gain: 0.14, delay: 0.08 });
    }
  }

  public playSecretUnlock(theme: 'gold' | 'tricolor' | 'colorado' = 'gold') {
    const notes =
      theme === 'tricolor'
        ? [392, 494, 587, 784, 988, 1175]
        : theme === 'colorado'
          ? [293, 370, 440, 587, 740, 880]
          : [330, 440, 554, 659, 880, 1108];
    const bassStart = theme === 'colorado' ? 146 : theme === 'tricolor' ? 196 : 165;
    this.playTone({
      type: theme === 'colorado' ? 'sawtooth' : 'sine',
      freqStart: bassStart,
      freqEnd: bassStart * 1.25,
      duration: 0.65,
      gain: 0.14,
    });
    notes.forEach((n, idx) => {
      this.playTone({
        type: idx >= 3 ? 'triangle' : 'sine',
        freqStart: n,
        freqEnd: n * 1.02,
        duration: 0.34,
        gain: 0.15,
        delay: idx * 0.07,
      });
    });
  }

  public playPlayerHurt() {
    this.playTone({ type: 'sawtooth', freqStart: 155, freqEnd: 52, duration: 0.18, gain: 0.22 });
  }

  public playPickup(kind: 'xp' | 'gold' | 'crystal' | 'gear', rarity?: Rarity) {
    if (kind === 'xp') {
      this.playTone({ type: 'sine', freqStart: this.pitchJitter(640), freqEnd: 880, duration: 0.07, gain: 0.07 });
    } else if (kind === 'gold') {
      this.playTone({ type: 'triangle', freqStart: this.pitchJitter(980), freqEnd: 1360, duration: 0.09, gain: 0.1 });
    } else if (kind === 'crystal') {
      this.playTone({ type: 'sine', freqStart: 740, freqEnd: 1180, duration: 0.15, gain: 0.14 });
      this.playTone({ type: 'sine', freqStart: 1180, freqEnd: 1560, duration: 0.14, gain: 0.11, delay: 0.06 });
    } else {
      const r = rarity ?? 'common';
      if (r === 'mythic') {
        this.playTone({ type: 'sine', freqStart: 220, freqEnd: 330, duration: 0.36, gain: 0.14 });
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, idx) => {
          this.playTone({
            type: idx >= 2 ? 'triangle' : 'sine',
            freqStart: n,
            freqEnd: n * 1.03,
            duration: 0.28,
            gain: 0.15,
            delay: idx * 0.05,
          });
        });
      } else if (r === 'legendary') {
        this.playTone({ type: 'sine', freqStart: 247, freqEnd: 330, duration: 0.28, gain: 0.12 });
        [493.88, 659.25, 783.99, 987.77].forEach((n, idx) => {
          this.playTone({
            type: 'triangle',
            freqStart: n,
            freqEnd: n * 1.02,
            duration: 0.24,
            gain: 0.14,
            delay: idx * 0.055,
          });
        });
      } else if (r === 'epic') {
        this.playTone({ type: 'triangle', freqStart: 587, freqEnd: 784, duration: 0.15, gain: 0.14 });
        this.playTone({ type: 'sine', freqStart: 784, freqEnd: 1046, duration: 0.18, gain: 0.13, delay: 0.06 });
        this.playTone({ type: 'triangle', freqStart: 1046, freqEnd: 1175, duration: 0.2, gain: 0.11, delay: 0.11 });
      } else if (r === 'rare') {
        this.playTone({ type: 'triangle', freqStart: 554, freqEnd: 740, duration: 0.13, gain: 0.14 });
        this.playTone({ type: 'sine', freqStart: 740, freqEnd: 988, duration: 0.17, gain: 0.12, delay: 0.065 });
      } else {
        // Common / Uncommon crisp metallic relic pickup chime
        this.playTone({ type: 'triangle', freqStart: this.pitchJitter(510, 0.04), freqEnd: 740, duration: 0.11, gain: 0.13 });
        this.playTone({ type: 'sine', freqStart: 740, freqEnd: 940, duration: 0.13, gain: 0.11, delay: 0.055 });
      }
    }
  }

  public playLootDrop(rarity: Rarity) {
    if (rarity === 'mythic') {
      this.playTone({ type: 'sine', freqStart: 165, freqEnd: 247, duration: 0.42, gain: 0.15 });
      this.playTone({ type: 'triangle', freqStart: 659, freqEnd: 988, duration: 0.26, gain: 0.15, delay: 0.03 });
      this.playTone({ type: 'sine', freqStart: 988, freqEnd: 1318, duration: 0.34, gain: 0.14, delay: 0.1 });
    } else if (rarity === 'legendary') {
      this.playTone({ type: 'triangle', freqStart: 523, freqEnd: 784, duration: 0.22, gain: 0.14 });
      this.playTone({ type: 'sine', freqStart: 784, freqEnd: 1046, duration: 0.28, gain: 0.13, delay: 0.08 });
    } else if (rarity === 'epic') {
      this.playTone({ type: 'triangle', freqStart: 622, freqEnd: 830, duration: 0.16, gain: 0.1 });
    } else if (rarity === 'rare') {
      this.playTone({ type: 'sine', freqStart: 698, freqEnd: 880, duration: 0.12, gain: 0.08 });
    }
  }

  public playLevelUp(highestRarity: Rarity) {
    const notes =
      highestRarity === 'mythic'
        ? [440, 554, 659, 880, 1108, 1318]
        : highestRarity === 'legendary'
          ? [392, 494, 587, 784, 988]
          : [330, 440, 554, 659];
    // Warm resonant foundation chord
    this.playTone({
      type: 'sine',
      freqStart: 165,
      freqEnd: 220,
      duration: 0.42,
      gain: 0.12,
    });
    notes.forEach((n, idx) => {
      this.playTone({
        type: highestRarity === 'mythic' || highestRarity === 'legendary' ? 'triangle' : 'sine',
        freqStart: n,
        duration: 0.26,
        gain: 0.15,
        delay: idx * 0.06,
      });
    });
  }

  public playUpgradeSelect(rarity: Rarity) {
    const base =
      rarity === 'mythic'
        ? 659
        : rarity === 'legendary'
          ? 587
          : rarity === 'epic'
            ? 523
            : rarity === 'rare'
              ? 494
              : 440;
    this.playTone({
      type: 'triangle',
      freqStart: base,
      freqEnd: base * 1.25,
      duration: 0.13,
      gain: 0.14,
    });
    this.playTone({
      type: 'sine',
      freqStart: base * 1.5,
      freqEnd: base * 2,
      duration: 0.18,
      gain: rarity === 'mythic' || rarity === 'legendary' ? 0.16 : 0.11,
      delay: 0.045,
    });
  }

  public playPortalOpen() {
    this.playTone({ type: 'sine', freqStart: 220, freqEnd: 520, duration: 0.35, gain: 0.18 });
    this.playTone({ type: 'triangle', freqStart: 330, freqEnd: 660, duration: 0.32, gain: 0.14, delay: 0.1 });
  }

  public playBossTelegraph() {
    this.playTone({ type: 'sawtooth', freqStart: 120, freqEnd: 310, duration: 0.28, gain: 0.16 });
  }

  public playDefeat() {
    [293, 261, 220, 164].forEach((n, idx) => {
      this.playTone({ type: 'sawtooth', freqStart: n, freqEnd: n * 0.92, duration: 0.26, gain: 0.16, delay: idx * 0.12 });
    });
  }

  public playUiClick() {
    this.playTone({ type: 'triangle', freqStart: 420, freqEnd: 320, duration: 0.05, gain: 0.08 });
  }

  private stopAmbientOscillatorsOnly() {
    this.ambientMode = null;
    const gainNode = this.ambientGain;
    this.ambientGain = null;
    if (gainNode && this.ctx) {
      try {
        gainNode.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      } catch {
        // Ignore
      }
    }
    const oscs = this.ambientOscs;
    this.ambientOscs = [];
    if (oscs.length > 0) {
      setTimeout(() => {
        for (const osc of oscs) {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // Ignore
          }
        }
      }, 240);
    }
  }

  public stopAmbience() {
    this.lastAmbientRequest = null;
    this.stopAmbientOscillatorsOnly();
  }

  private startAmbientChord(modeKey: string, freqs: number[], filterFreq: number, wave: OscillatorType = 'sine') {
    this.lastAmbientRequest = { modeKey, freqs, filterFreq, wave };
    const targetVol = computeAmbientGain(this.masterVolume, this.muted, this.ambientMuted);
    if (targetVol <= 0) {
      this.stopAmbientOscillatorsOnly();
      return;
    }
    if (this.ambientMode === modeKey && this.ambientOscs.length > 0) return;
    this.stopAmbientOscillatorsOnly();
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    try {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);

      const masterAmb = ctx.createGain();
      masterAmb.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterAmb.gain.linearRampToValueAtTime(targetVol, ctx.currentTime + 1.1);

      filter.connect(masterAmb);
      masterAmb.connect(ctx.destination);

      const created: OscillatorNode[] = [];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const subGain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : wave;
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        subGain.gain.setValueAtTime(idx === 0 ? 0.55 : 0.25, ctx.currentTime);
        osc.connect(subGain);
        subGain.connect(filter);
        osc.start();
        created.push(osc);
      });

      this.ambientGain = masterAmb;
      this.ambientOscs = created;
      this.ambientMode = modeKey;
    } catch {
      // Non-fatal in headless audio environments
    }
  }

  public startBiomeAmbience(biomeIndex: number) {
    // Distinct harmonic drone palette per biome (0..9)
    const profiles: Array<{ freqs: number[]; filter: number; wave: OscillatorType }> = [
      { freqs: [65.4, 98.0, 146.8], filter: 320, wave: 'triangle' }, // 0 Ruins: solemn minor stone drone
      { freqs: [73.4, 110.0, 174.6], filter: 420, wave: 'sine' }, // 1 Caverns: crystal resonance
      { freqs: [69.3, 103.8, 155.6], filter: 360, wave: 'sine' }, // 2 Forest: eerie hollow wind
      { freqs: [55.0, 82.4, 116.5], filter: 280, wave: 'sawtooth' }, // 3 Fortress: deep magma rumble
      { freqs: [82.4, 123.5, 246.9], filter: 560, wave: 'sine' }, // 4 Frozen: crystalline frost shimmer
      { freqs: [49.0, 73.4, 138.6], filter: 300, wave: 'triangle' }, // 5 Abyss: void dissonance
      { freqs: [58.3, 87.3, 130.8], filter: 310, wave: 'triangle' }, // 6 Temple: funereal choir drone
      { freqs: [61.7, 92.5, 146.8], filter: 260, wave: 'sine' }, // 7 Shadow: hushed eclipse hum
      { freqs: [55.0, 77.8, 123.5], filter: 390, wave: 'sawtooth' }, // 8 Chaos: unstable tritone pulse
      { freqs: [73.4, 110.0, 164.8, 220.0], filter: 620, wave: 'triangle' }, // 9 Celestial: sacred golden chord
    ];
    const p = profiles[Math.max(0, Math.min(profiles.length - 1, biomeIndex))];
    this.startAmbientChord(`biome_${biomeIndex}`, p.freqs, p.filter, p.wave);
  }

  public startCinematicAmbience() {
    this.setCinematicAmbience('aetherion');
  }

  public setCinematicAmbience(
    theme:
      | 'aetherion'
      | 'ritual'
      | 'tower_birth'
      | 'fallen'
      | 'awakening'
      | 'celestial_truth'
      | 'infinite'
  ) {
    const profiles: Record<
      typeof theme,
      { freqs: number[]; filter: number; wave: OscillatorType }
    > = {
      // Solemn cathedral twilight fifths (A minor / D dorian gold resonance)
      aetherion: { freqs: [65.4, 98.0, 146.8, 196.0], filter: 420, wave: 'triangle' },
      // Tense ritual tritone & low rumbling obsidian sub-drone
      ritual: { freqs: [51.9, 73.4, 103.8, 155.6], filter: 320, wave: 'sawtooth' },
      // Colossal monolith sub-bass & fractured arcane overtone
      tower_birth: { freqs: [43.7, 65.4, 98.0, 138.6], filter: 280, wave: 'sawtooth' },
      // Mournful cold subterranean wind & hollow minor ninth
      fallen: { freqs: [58.3, 87.3, 130.8, 174.6], filter: 300, wave: 'sine' },
      // Resolute warm dark-fantasy horn-like fifth before the threshold
      awakening: { freqs: [55.0, 82.4, 110.0, 164.8], filter: 460, wave: 'triangle' },
      // Luminous radiant high celestial cathedral chord
      celestial_truth: { freqs: [73.4, 110.0, 164.8, 220.0], filter: 640, wave: 'triangle' },
      // Expansive shimmering starlit fifths
      infinite: { freqs: [65.4, 98.0, 146.8, 246.9], filter: 720, wave: 'sine' },
    };
    const p = profiles[theme] ?? profiles.aetherion;
    this.startAmbientChord(`cinematic_${theme}`, p.freqs, p.filter, p.wave);
  }

  public playCinematicSceneCue(
    theme:
      | 'aetherion'
      | 'ritual'
      | 'tower_birth'
      | 'fallen'
      | 'awakening'
      | 'celestial_truth'
      | 'infinite'
  ) {
    if (theme === 'aetherion') {
      // Distant cathedral bell toll + warm crystal shimmer
      this.playTone({ type: 'sine', freqStart: 196, freqEnd: 194, duration: 1.2, gain: 0.14 });
      this.playTone({ type: 'triangle', freqStart: 392, freqEnd: 390, duration: 0.9, gain: 0.08, delay: 0.06 });
      this.playTone({ type: 'sine', freqStart: 587.3, freqEnd: 584, duration: 0.75, gain: 0.05, delay: 0.18 });
    } else if (theme === 'ritual') {
      // Arcane fracture crack + crimson lightning rumble
      this.playNoise(0.32, 0.14, 950);
      this.playTone({ type: 'sawtooth', freqStart: 146, freqEnd: 52, duration: 0.95, gain: 0.18 });
      this.playTone({ type: 'triangle', freqStart: 466, freqEnd: 185, duration: 0.55, gain: 0.1, delay: 0.08 });
    } else if (theme === 'tower_birth') {
      // Tectonic stone monolith eruption
      this.playNoise(0.55, 0.16, 420);
      this.playTone({ type: 'sawtooth', freqStart: 92, freqEnd: 38, duration: 1.25, gain: 0.2 });
      this.playTone({ type: 'sine', freqStart: 138.6, freqEnd: 69.3, duration: 1.0, gain: 0.12, delay: 0.14 });
    } else if (theme === 'fallen') {
      // Hollow mournful crypt wind & distant spectral bell
      this.playNoise(0.6, 0.07, 680);
      this.playTone({ type: 'sine', freqStart: 233.1, freqEnd: 174.6, duration: 0.95, gain: 0.11 });
      this.playTone({ type: 'triangle', freqStart: 349.2, freqEnd: 293.7, duration: 0.85, gain: 0.06, delay: 0.22 });
    } else if (theme === 'awakening') {
      // Low war-horn swell + warm ember ignition
      this.playTone({ type: 'sawtooth', freqStart: 110, freqEnd: 110.5, duration: 1.15, gain: 0.13 });
      this.playTone({ type: 'triangle', freqStart: 164.8, freqEnd: 220, duration: 0.95, gain: 0.1, delay: 0.14 });
      this.playTone({ type: 'sine', freqStart: 329.6, freqEnd: 330, duration: 0.8, gain: 0.06, delay: 0.28 });
    } else if (theme === 'celestial_truth') {
      // Sacred golden harmonic bloom
      [220, 293.7, 329.6, 440, 587.3].forEach((freq, idx) => {
        this.playTone({
          type: idx % 2 === 0 ? 'sine' : 'triangle',
          freqStart: freq,
          freqEnd: freq * 1.005,
          duration: 1.0,
          gain: 0.09,
          delay: idx * 0.09,
        });
      });
    } else {
      // Infinite ascension resonance
      [196, 293.7, 392, 523.3].forEach((freq, idx) => {
        this.playTone({
          type: 'sine',
          freqStart: freq,
          freqEnd: freq * 1.02,
          duration: 0.95,
          gain: 0.09,
          delay: idx * 0.1,
        });
      });
    }
  }

  public playCinematicBeatAdvance() {
    this.playTone({ type: 'sine', freqStart: 240, freqEnd: 180, duration: 0.09, gain: 0.055 });
    this.playTone({ type: 'triangle', freqStart: 480, freqEnd: 390, duration: 0.06, gain: 0.035, delay: 0.02 });
  }

  public playCinematicPulse() {
    this.playTone({ type: 'sine', freqStart: 110, freqEnd: 65, duration: 0.9, gain: 0.16 });
    this.playTone({ type: 'triangle', freqStart: 220, freqEnd: 293.6, duration: 0.7, gain: 0.09, delay: 0.12 });
  }

  public playChapterTransition(biomeIndex: number) {
    const root = 110 + (biomeIndex % 5) * 22;
    this.playTone({ type: 'sine', freqStart: root, freqEnd: root * 0.75, duration: 0.7, gain: 0.17 });
    this.playTone({ type: 'triangle', freqStart: root * 2, freqEnd: root * 3, duration: 0.5, gain: 0.12, delay: 0.1 });
  }

  public playMemoryFragment() {
    [440, 554.4, 659.3, 880].forEach((n, idx) => {
      this.playTone({ type: 'sine', freqStart: n, freqEnd: n * 1.01, duration: 0.35, gain: 0.12, delay: idx * 0.08 });
    });
  }

  public playTowerWhisper() {
    if (this.ambientMuted) return;
    this.playTone({ type: 'sine', freqStart: 185, freqEnd: 138, duration: 0.65, gain: 0.13 });
    this.playTone({ type: 'triangle', freqStart: 370, freqEnd: 277, duration: 0.55, gain: 0.08, delay: 0.14 });
  }

  public playEnvHazard(kind: 'trap' | 'crystal' | 'lava' | 'celestial' | 'chaos') {
    if (kind === 'trap') {
      this.playTone({ type: 'sawtooth', freqStart: 420, freqEnd: 140, duration: 0.16, gain: 0.15 });
    } else if (kind === 'crystal') {
      this.playTone({ type: 'triangle', freqStart: 780, freqEnd: 210, duration: 0.28, gain: 0.18 });
      this.playTone({ type: 'sawtooth', freqStart: 240, freqEnd: 70, duration: 0.25, gain: 0.14, delay: 0.04 });
    } else if (kind === 'lava') {
      this.playTone({ type: 'sawtooth', freqStart: 130, freqEnd: 65, duration: 0.2, gain: 0.12 });
    } else if (kind === 'celestial') {
      this.playTone({ type: 'sine', freqStart: 880, freqEnd: 440, duration: 0.34, gain: 0.16 });
      this.playTone({ type: 'triangle', freqStart: 1320, freqEnd: 660, duration: 0.28, gain: 0.12, delay: 0.05 });
    } else {
      this.playTone({ type: 'square', freqStart: 310, freqEnd: 520, duration: 0.22, gain: 0.12 });
    }
  }
}

export const audioEngine = new AudioEngine();
