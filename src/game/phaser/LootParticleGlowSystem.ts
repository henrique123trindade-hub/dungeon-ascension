import Phaser from 'phaser';
import type { Rarity } from '../types';
import {
  computeLootParticleFrame,
  computeLootPulseState,
  CullRect,
  getLootGlowProfile,
  getQualityParticleBudget,
  GraphicsQuality,
  isWithinGlowCullBounds,
  LOOT_GLOW_POOL_CAPACITY,
  LootGlowParticleProfile,
  LootPulseState,
} from '../systems/lootGlowConfig';

interface LootGlowEmitter {
  id: number;
  x: number;
  y: number;
  rarity: Rarity;
  profile: LootGlowParticleProfile;
  ageSec: number;
  emitTimer: number;
  phase: number;
}

interface PooledLootParticle {
  sprite: Phaser.GameObjects.Sprite;
  active: boolean;
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxLife: number;
  baseScale: number;
  pulseFreq: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  orbitAngle: number;
  orbitRadius: number;
  orbitSpeed: number;
  isBurst: boolean;
  drag: number;
}

export interface LootGlowDebugStats {
  activeEmitters: number;
  activeParticles: number;
  poolCapacity: number;
  maxAllowedParticles: number;
  quality: GraphicsQuality;
}

/**
 * Dedicated, zero-allocation Phaser particle glow subsystem for dropped loot.
 *
 * Pre-allocates a fixed sprite pool with additive blending so persistent
 * rarity-scaled pulsing particles never compete with combat hit-sparks,
 * never allocate/destroy Phaser GameObjects per frame, and automatically
 * cull off-screen drops and scale with graphics quality.
 */
export class LootParticleGlowSystem {
  private readonly scene: Phaser.Scene;
  private readonly pool: PooledLootParticle[] = [];
  private readonly freeIndices: number[] = [];
  private readonly activeIndices: number[] = [];
  private readonly emitters = new Map<number, LootGlowEmitter>();
  private nextEmitterId = 1;
  private quality: GraphicsQuality;
  private destroyed = false;

  constructor(scene: Phaser.Scene, quality: GraphicsQuality = 'high') {
    this.scene = scene;
    this.quality = quality;
    const defaultTex = scene.textures.exists('loot_glow_mote') ? 'loot_glow_mote' : 'fx_spark';

    for (let i = 0; i < LOOT_GLOW_POOL_CAPACITY; i++) {
      const sprite = scene.add
        .sprite(-9999, -9999, defaultTex)
        .setDepth(49)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false)
        .setActive(false);

      this.pool.push({
        sprite,
        active: false,
        anchorX: 0,
        anchorY: 0,
        x: -9999,
        y: -9999,
        vx: 0,
        vy: 0,
        age: 0,
        maxLife: 0.8,
        baseScale: 0.5,
        pulseFreq: 3,
        phase: 0,
        swayAmp: 0,
        swayFreq: 0,
        orbitAngle: 0,
        orbitRadius: 0,
        orbitSpeed: 0,
        isBurst: false,
        drag: 1,
      });
      this.freeIndices.push(i);
    }
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.quality = quality;
  }

  public registerDrop(x: number, y: number, rarity: Rarity): number {
    if (this.destroyed) return -1;
    const id = this.nextEmitterId++;
    const profile = getLootGlowProfile(rarity);
    const phase = (id * 1.6180339) % (Math.PI * 2);

    this.emitters.set(id, {
      id,
      x,
      y,
      rarity,
      profile,
      ageSec: 0,
      emitTimer: Math.min(0.08, profile.emitIntervalSec * 0.3),
      phase,
    });

    this.spawnRarityBurst(x, y, profile, profile.dropBurstCount, 88);
    return id;
  }

  public syncDropPosition(id: number, x: number, y: number, ageSec: number): LootPulseState | null {
    const emitter = this.emitters.get(id);
    if (!emitter) return null;
    emitter.x = x;
    emitter.y = y;
    emitter.ageSec = ageSec;
    return computeLootPulseState(ageSec, emitter.profile, emitter.phase);
  }

  public emitCollectBurst(id: number | undefined, x: number, y: number, rarity: Rarity): void {
    if (id !== undefined) {
      this.emitters.delete(id);
    }
    if (this.destroyed) return;
    const profile = getLootGlowProfile(rarity);
    this.spawnRarityBurst(x, y, profile, profile.collectBurstCount, 125);
  }

  public unregisterDrop(id: number | undefined): void {
    if (id === undefined) return;
    this.emitters.delete(id);
  }

  public clearAll(): void {
    this.emitters.clear();
    for (let i = this.activeIndices.length - 1; i >= 0; i--) {
      const idx = this.activeIndices[i];
      const p = this.pool[idx];
      p.active = false;
      p.sprite.setVisible(false);
      p.sprite.setActive(false);
      this.freeIndices.push(idx);
    }
    this.activeIndices.length = 0;
  }

  public update(dt: number, cameraViewRect?: CullRect | null): void {
    if (this.destroyed || dt <= 0) return;
    const budget = getQualityParticleBudget(this.quality);

    // 1. Emit persistent pulsing glow particles for on-screen loot drops
    if (this.emitters.size > 0) {
      let spawnedThisFrame = 0;
      for (const emitter of this.emitters.values()) {
        if (!isWithinGlowCullBounds(emitter.x, emitter.y, cameraViewRect, 96)) {
          continue;
        }
        emitter.emitTimer -= dt;
        if (emitter.emitTimer <= 0) {
          const jitter = 0.82 + Math.random() * 0.36;
          emitter.emitTimer = emitter.profile.emitIntervalSec * budget.emitIntervalMultiplier * jitter;

          if (spawnedThisFrame >= budget.maxSpawnsPerFrame) continue;
          const count = Math.min(emitter.profile.particlesPerPulse, budget.maxParticlesPerPulseCap);
          for (let n = 0; n < count; n++) {
            if (
              spawnedThisFrame >= budget.maxSpawnsPerFrame ||
              this.activeIndices.length >= budget.maxActiveParticles
            ) {
              break;
            }
            this.spawnAmbientGlowParticle(emitter, budget.allowOrbit);
            spawnedThisFrame++;
          }
        }
      }
    }

    // 2. Step only currently active pooled particles (O(active), zero work when idle)
    for (let i = this.activeIndices.length - 1; i >= 0; i--) {
      const idx = this.activeIndices[i];
      const p = this.pool[idx];
      p.age += dt;
      if (p.age >= p.maxLife) {
        p.active = false;
        p.sprite.setVisible(false);
        p.sprite.setActive(false);
        this.freeIndices.push(idx);

        // O(1) swap-remove from activeIndices
        const lastIdx = this.activeIndices.length - 1;
        if (i !== lastIdx) {
          this.activeIndices[i] = this.activeIndices[lastIdx];
        }
        this.activeIndices.pop();
        continue;
      }

      if (p.isBurst) {
        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else if (p.orbitSpeed !== 0) {
        p.orbitAngle += p.orbitSpeed * dt;
        p.anchorY += p.vy * dt;
        // Gently tighten spiral as particle rises
        const progress = p.age / p.maxLife;
        const radius = p.orbitRadius * (1 - progress * 0.38);
        p.x = p.anchorX + Math.cos(p.orbitAngle) * radius;
        p.y = p.anchorY + Math.sin(p.orbitAngle) * (radius * 0.42);
      } else {
        p.x += (p.vx + Math.sin(p.age * p.swayFreq + p.phase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
      }

      const progress = p.age / p.maxLife;
      const frame = computeLootParticleFrame(progress, p.baseScale, p.pulseFreq, p.age, p.phase);
      p.sprite.setPosition(p.x, p.y);
      p.sprite.setAlpha(frame.alpha);
      p.sprite.setScale(frame.scale);
    }
  }

  public getStats(): LootGlowDebugStats {
    const budget = getQualityParticleBudget(this.quality);
    return {
      activeEmitters: this.emitters.size,
      activeParticles: this.activeIndices.length,
      poolCapacity: LOOT_GLOW_POOL_CAPACITY,
      maxAllowedParticles: budget.maxActiveParticles,
      quality: this.quality,
    };
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.emitters.clear();
    this.activeIndices.length = 0;
    this.freeIndices.length = 0;
    for (const p of this.pool) {
      p.sprite.destroy();
    }
    this.pool.length = 0;
  }

  private acquireSlot(maxAllowed: number): PooledLootParticle | null {
    if (this.activeIndices.length >= maxAllowed || this.freeIndices.length === 0) {
      return null;
    }
    const idx = this.freeIndices.pop()!;
    this.activeIndices.push(idx);
    const slot = this.pool[idx];
    slot.active = true;
    return slot;
  }

  private pickTextureKey(sparkChance: number): string {
    const useSpark = sparkChance > 0 && Math.random() < sparkChance;
    if (useSpark && this.scene.textures.exists('fx_spark')) {
      return 'fx_spark';
    }
    return this.scene.textures.exists('loot_glow_mote') ? 'loot_glow_mote' : 'fx_spark';
  }

  private spawnAmbientGlowParticle(emitter: LootGlowEmitter, allowOrbit: boolean): void {
    const budget = getQualityParticleBudget(this.quality);
    const p = this.acquireSlot(budget.maxActiveParticles);
    if (!p) return;

    const prof = emitter.profile;
    const angle = Math.random() * Math.PI * 2;
    const radialFactor = 0.35 + Math.random() * 0.65;
    const rx = prof.spawnRadiusX * radialFactor;
    const ry = prof.spawnRadiusY * radialFactor;

    const startX = emitter.x + Math.cos(angle) * rx;
    const startY = emitter.y + 3 + Math.sin(angle) * ry;
    const rise = prof.riseSpeedMin + Math.random() * (prof.riseSpeedMax - prof.riseSpeedMin);
    const life = prof.particleLifeMin + Math.random() * (prof.particleLifeMax - prof.particleLifeMin);
    const baseScale =
      prof.particleScaleMin + Math.random() * (prof.particleScaleMax - prof.particleScaleMin);
    const tex = this.pickTextureKey(prof.sparkAccentChance);
    const tint = Math.random() < 0.34 ? prof.secondaryColor : prof.primaryColor;

    p.anchorX = emitter.x;
    p.anchorY = emitter.y + 3;
    p.x = startX;
    p.y = startY;
    p.vx = (Math.random() - 0.5) * 10;
    p.vy = -rise;
    p.age = 0;
    p.maxLife = life;
    p.baseScale = tex === 'fx_spark' ? baseScale * 0.72 : baseScale;
    p.pulseFreq = prof.pulseFrequency;
    p.phase = Math.random() * Math.PI * 2;
    p.swayAmp = prof.swayAmplitude;
    p.swayFreq = prof.swayFrequency;
    p.orbitAngle = angle;
    p.orbitRadius = rx;
    p.orbitSpeed =
      allowOrbit && prof.orbitSpeed > 0
        ? prof.orbitSpeed * (Math.random() < 0.5 ? 1 : -1) * (0.75 + Math.random() * 0.5)
        : 0;
    p.isBurst = false;
    p.drag = 1;

    p.sprite
      .setTexture(tex)
      .setPosition(startX, startY)
      .setTint(tint)
      .setScale(p.baseScale * 0.5)
      .setAlpha(0.15)
      .setActive(true)
      .setVisible(true);
  }

  private spawnRarityBurst(
    x: number,
    y: number,
    profile: LootGlowParticleProfile,
    count: number,
    speed: number
  ): void {
    const budget = getQualityParticleBudget(this.quality);
    const scaledCount =
      this.quality === 'low'
        ? Math.max(2, Math.round(count * 0.45))
        : this.quality === 'medium'
          ? Math.max(3, Math.round(count * 0.72))
          : count;

    for (let i = 0; i < scaledCount; i++) {
      const p = this.acquireSlot(budget.maxActiveParticles);
      if (!p) break;

      const ang = (i / scaledCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.65);
      const tex = this.pickTextureKey(Math.min(0.75, profile.sparkAccentChance + 0.18));
      const tint = i % 3 === 0 ? profile.secondaryColor : profile.primaryColor;
      const baseScale =
        profile.particleScaleMin +
        Math.random() * (profile.particleScaleMax - profile.particleScaleMin) * 1.1;

      p.anchorX = x;
      p.anchorY = y;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 26;
      p.age = 0;
      p.maxLife = 0.32 + Math.random() * 0.28;
      p.baseScale = tex === 'fx_spark' ? baseScale * 0.8 : baseScale;
      p.pulseFreq = profile.pulseFrequency;
      p.phase = Math.random() * Math.PI * 2;
      p.swayAmp = 0;
      p.swayFreq = 0;
      p.orbitAngle = 0;
      p.orbitRadius = 0;
      p.orbitSpeed = 0;
      p.isBurst = true;
      p.drag = 0.9;

      p.sprite
        .setTexture(tex)
        .setPosition(x, y)
        .setTint(tint)
        .setScale(p.baseScale)
        .setAlpha(0.9)
        .setActive(true)
        .setVisible(true);
    }
  }
}
