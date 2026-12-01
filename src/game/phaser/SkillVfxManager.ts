import Phaser from 'phaser';
import {
  ELEMENT_VFX_PALETTES,
  getQualityBudgetMultiplier,
  type GraphicsQuality,
  type SkillVfxProfile,
  type VfxElement,
  type VfxTier,
} from './skillVfxConfig';

export type VfxParticleTexture =
  | 'fx_spark'
  | 'fx_spark_streak'
  | 'fx_ember'
  | 'fx_smoke'
  | 'fx_ice_shard';

export interface SkillVfxHost {
  spawnParticle: (
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: number,
    life: number,
    scale: number,
    texture?: VfxParticleTexture,
    drag?: number,
    blendAdd?: boolean
  ) => void;
  spawnGroundScorch: (x: number, y: number, scale?: number) => void;
  getGraphicsQuality: () => GraphicsQuality;
}

export interface OngoingHazardVfx {
  x: number;
  y: number;
  radius: number;
  delay: number;
  maxDelay: number;
  color: number;
  kind: string;
  duration: number;
  triggered: boolean;
  lv?: number;
}

/**
 * Dedicated dark-fantasy combat VFX renderer for skills, projectiles,
 * elemental explosions, forked lightning, celestial beams, and enemy impacts.
 * Purely visual — zero gameplay/hitbox/balance modifications.
 */
export class SkillVfxManager {
  private readonly scene: Phaser.Scene;
  private readonly host: SkillVfxHost;

  constructor(scene: Phaser.Scene, host: SkillVfxHost) {
    this.scene = scene;
    this.host = host;
  }

  private get quality(): GraphicsQuality {
    return this.host.getGraphicsQuality();
  }

  private budget(baseCount: number): number {
    const mult = getQualityBudgetMultiplier(this.quality);
    return Math.max(1, Math.round(baseCount * mult));
  }

  /**
   * 1. CAST MOMENT VFX — crisp visual feedback at the exact instant a skill is cast.
   */
  public playCastEffect(
    x: number,
    y: number,
    aimAngle: number,
    profile: SkillVfxProfile,
    kind: 'directional' | 'radial' | 'targeted' | 'buff'
  ) {
    const { palette, tier, grade, hasRuneCircle } = profile;

    if (kind === 'directional') {
      const mx = x + Math.cos(aimAngle) * 20;
      const my = y + Math.sin(aimAngle) * 20;

      // Muzzle glow flare
      const flare = this.scene.add
        .sprite(mx, my, 'fx_glow')
        .setDepth(64)
        .setTint(palette.primary)
        .setScale(0.28 * profile.scaleMult)
        .setAlpha(0.72)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: flare,
        scale: 0.62 * profile.scaleMult,
        alpha: 0,
        duration: 155,
        ease: 'Cubic.Out',
        onComplete: () => flare.destroy(),
      });

      // Directional energy recoil arc centered on caster (local origin so scale expands radially)
      const g = this.scene.add.graphics({ x, y }).setDepth(63).setBlendMode(Phaser.BlendModes.ADD);
      g.lineStyle(2.6 + tier * 0.5, palette.core, 0.92);
      g.beginPath();
      g.arc(0, 0, 22, aimAngle - 0.65, aimAngle + 0.65, false);
      g.strokePath();
      if (tier >= 2) {
        g.lineStyle(1.8, palette.primary, 0.75);
        g.beginPath();
        g.arc(0, 0, 29, aimAngle - 0.82, aimAngle + 0.82, false);
        g.strokePath();
      }
      this.scene.tweens.add({
        targets: g,
        alpha: 0,
        scale: 1.45,
        duration: 165,
        ease: 'Cubic.Out',
        onComplete: () => g.destroy(),
      });

      // Directional elemental cast sparks
      const sparkCount = this.budget(tier >= 3 ? 8 : tier === 2 ? 6 : 4);
      const tex: VfxParticleTexture =
        profile.element === 'fire' || profile.element === 'colorado'
          ? 'fx_ember'
          : profile.element === 'ice'
            ? 'fx_ice_shard'
            : 'fx_spark_streak';
      for (let i = 0; i < sparkCount; i++) {
        const a = aimAngle + (Math.random() - 0.5) * 0.85;
        const spd = 110 + Math.random() * 145;
        this.host.spawnParticle(
          mx,
          my,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          i % 3 === 0 ? palette.core : palette.primary,
          0.16 + Math.random() * 0.12,
          0.65 + Math.random() * 0.45,
          tex,
          0.08,
          true
        );
      }
      if (profile.element === 'shadow' && this.quality !== 'low') {
        for (let i = 0; i < 3; i++) {
          const a = aimAngle + (Math.random() - 0.5) * 1.1;
          this.host.spawnParticle(
            mx,
            my,
            Math.cos(a) * 65,
            Math.sin(a) * 65,
            palette.smoke,
            0.28 + Math.random() * 0.14,
            0.7 + Math.random() * 0.4,
            'fx_smoke',
            0.22,
            false
          );
        }
      }
      return;
    }

    // Radial / Buff / Targeted cast ritual flare around the caster
    if (hasRuneCircle && this.quality !== 'low') {
      const rune = this.scene.add
        .sprite(x, y + 6, 'fx_rune_ring')
        .setDepth(13)
        .setTint(grade === 'mythic' ? 0xf5d0fe : palette.primary)
        .setScale(0.32 * profile.scaleMult)
        .setAlpha(0.78)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: rune,
        scale: (kind === 'buff' ? 0.85 : 0.72) * profile.scaleMult,
        rotation: 0.75,
        alpha: 0,
        duration: 340,
        ease: 'Cubic.Out',
        onComplete: () => rune.destroy(),
      });
    }

    const coreFlash = this.scene.add
      .circle(x, y, 16, palette.core, 0.24)
      .setStrokeStyle(2.4 + tier * 0.4, palette.primary, 0.9)
      .setDepth(63)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({
      targets: coreFlash,
      scale: (kind === 'buff' ? 2.9 : 2.2) * profile.scaleMult,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.Out',
      onComplete: () => coreFlash.destroy(),
    });

    if (kind === 'buff') {
      // Rising elemental energy motes around hero
      const count = this.budget(tier >= 3 ? 16 : 11);
      const tex: VfxParticleTexture =
        profile.element === 'fire' || profile.element === 'colorado' || profile.element === 'primate'
          ? 'fx_ember'
          : 'fx_spark';
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const rad = 12 + Math.random() * 20;
        this.host.spawnParticle(
          x + Math.cos(ang) * rad,
          y + Math.sin(ang) * rad * 0.65 + 6,
          Math.cos(ang) * 38,
          -65 - Math.random() * 75,
          i % 3 === 0 ? palette.core : palette.primary,
          0.32 + Math.random() * 0.24,
          0.75 + Math.random() * 0.5,
          tex,
          0.25,
          true
        );
      }
    }
  }

  /**
   * 2. FLIGHT TRAIL VFX — element-specific trail wisps behind flying projectiles.
   */
  public spawnProjectileTrail(
    x: number,
    y: number,
    vx: number,
    vy: number,
    element: VfxElement,
    tier: VfxTier = 1
  ) {
    if (this.quality === 'low') return;
    const chance = this.quality === 'high' ? 0.62 : 0.34;
    if (Math.random() > chance) return;

    const pal = ELEMENT_VFX_PALETTES[element];
    const jitterX = (Math.random() - 0.5) * 8;
    const jitterY = (Math.random() - 0.5) * 8;

    switch (element) {
      case 'fire':
      case 'colorado': {
        // Hot glowing embers + occasional dark volcanic smoke puff
        this.host.spawnParticle(
          x + jitterX,
          y + jitterY,
          -vx * 0.14 + (Math.random() - 0.5) * 32,
          -vy * 0.14 - 16 + (Math.random() - 0.5) * 28,
          Math.random() < 0.35 ? pal.core : pal.primary,
          0.22 + Math.random() * 0.14,
          0.68 + tier * 0.1,
          'fx_ember',
          0.18,
          true
        );
        if (Math.random() < 0.38) {
          this.host.spawnParticle(
            x - vx * 0.018 + jitterX,
            y - vy * 0.018 + jitterY,
            -vx * 0.06,
            -vy * 0.06 - 14,
            pal.smoke,
            0.3 + Math.random() * 0.12,
            0.55 + tier * 0.08,
            'fx_smoke',
            0.3,
            false
          );
        }
        break;
      }
      case 'shadow': {
        // Dark void smoke + crisp violet streak sparks
        this.host.spawnParticle(
          x + jitterX,
          y + jitterY,
          -vx * 0.08 + (Math.random() - 0.5) * 34,
          -vy * 0.08 + (Math.random() - 0.5) * 34,
          pal.smoke,
          0.28 + Math.random() * 0.14,
          0.72 + tier * 0.1,
          'fx_smoke',
          0.24,
          false
        );
        if (Math.random() < 0.65) {
          this.host.spawnParticle(
            x + jitterX,
            y + jitterY,
            -vx * 0.16 + (Math.random() - 0.5) * 40,
            -vy * 0.16 + (Math.random() - 0.5) * 40,
            Math.random() < 0.35 ? pal.core : pal.primary,
            0.18,
            0.72 + tier * 0.08,
            'fx_spark_streak',
            0.08,
            true
          );
        }
        break;
      }
      case 'ice': {
        this.host.spawnParticle(
          x + jitterX,
          y + jitterY,
          -vx * 0.1 + (Math.random() - 0.5) * 26,
          -vy * 0.1 + (Math.random() - 0.5) * 26,
          Math.random() < 0.45 ? pal.core : pal.primary,
          0.24,
          0.62 + tier * 0.08,
          Math.random() < 0.5 ? 'fx_ice_shard' : 'fx_smoke',
          0.2,
          true
        );
        break;
      }
      case 'tricolor':
      case 'arcane':
      case 'primate': {
        this.host.spawnParticle(
          x + jitterX,
          y + jitterY,
          -vx * 0.12 + (Math.random() - 0.5) * 26,
          -vy * 0.12 + (Math.random() - 0.5) * 26,
          Math.random() < 0.35 ? pal.core : pal.primary,
          0.2,
          0.65 + tier * 0.08,
          Math.random() < 0.55 ? 'fx_spark_streak' : 'fx_spark',
          0.12,
          true
        );
        break;
      }
      case 'physical':
      default: {
        // Subtle crisp motion streak
        if (Math.random() < 0.45) {
          this.host.spawnParticle(
            x,
            y,
            -vx * 0.1,
            -vy * 0.1,
            pal.primary,
            0.13,
            0.52,
            'fx_spark_streak',
            0.06,
            true
          );
        }
        break;
      }
    }
  }

  /**
   * 3. ELEMENTAL EXPLOSION / AoE IMPACT VFX — layered, distinctive, high-contrast
   *    and strictly bounded so enemies & loot stay readable.
   */
  public playImpactExplosion(
    x: number,
    y: number,
    radius: number,
    profile: SkillVfxProfile,
    opts?: { leaveScorch?: boolean; isSupernova?: boolean }
  ) {
    const { element, palette, tier, grade, ringLayers, hasRuneCircle, maxBurstParticles } = profile;
    const visualR = Math.max(28, radius);

    // A) Short white-hot impact flash core (0.11s) — gives immediate punch
    const flash = this.scene.add
      .sprite(x, y, 'fx_glow')
      .setDepth(66)
      .setTint(palette.core)
      .setScale((visualR / 78) * 0.72)
      .setAlpha(0.75)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({
      targets: flash,
      scale: (visualR / 52) * 1.12,
      alpha: 0,
      duration: 150,
      ease: 'Cubic.Out',
      onComplete: () => flash.destroy(),
    });

    // B) Primary shockwave ring (exact AoE radius read!)
    const baseRing = this.scene.add
      .circle(x, y, visualR * 0.24, palette.primary, element === 'shadow' ? 0.16 : 0.14)
      .setStrokeStyle(2.8 + tier * 0.6, palette.core, 0.92)
      .setDepth(63)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({
      targets: baseRing,
      scale: 4.15,
      alpha: 0,
      duration: 245,
      ease: 'Cubic.Out',
      onComplete: () => baseRing.destroy(),
    });

    // C) Tier 2 / Tier 3 / Mythic secondary shockwave + ground rune sigil
    if (ringLayers >= 2) {
      const outerRing = this.scene.add
        .circle(x, y, visualR * 0.22, palette.secondary, 0.08)
        .setStrokeStyle(2.2, palette.primary, 0.82)
        .setDepth(62);
      this.scene.tweens.add({
        targets: outerRing,
        scale: 4.55,
        alpha: 0,
        delay: 45,
        duration: 290,
        ease: 'Cubic.Out',
        onComplete: () => outerRing.destroy(),
      });
    }

    if ((hasRuneCircle || opts?.isSupernova) && this.quality !== 'low') {
      const runeScale = (visualR * 2.05) / 128;
      const rune = this.scene.add
        .sprite(x, y + 4, 'fx_rune_ring')
        .setDepth(12) // Below enemies for clean combat readability!
        .setTint(opts?.isSupernova ? 0xfacc15 : grade === 'mythic' ? 0xf5d0fe : palette.primary)
        .setScale(runeScale * 0.55)
        .setAlpha(0.72)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: rune,
        scale: runeScale * 1.04,
        rotation: element === 'ice' ? -0.45 : 0.65,
        alpha: 0,
        duration: ringLayers >= 3 ? 440 : 320,
        ease: 'Cubic.Out',
        onComplete: () => rune.destroy(),
      });
    }

    if (ringLayers >= 3 || opts?.isSupernova) {
      const star = this.scene.add
        .sprite(x, y, 'fx_crit_star')
        .setDepth(68)
        .setTint(opts?.isSupernova ? 0xfef08a : palette.core)
        .setScale(0.5)
        .setRotation(Math.random() * Math.PI)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: star,
        scale: Math.min(2.6, (visualR / 46) * 1.15),
        rotation: star.rotation + 0.55,
        alpha: 0,
        duration: 240,
        ease: 'Cubic.Out',
        onComplete: () => star.destroy(),
      });
    }

    // D) Element-specific particle signatures
    switch (element) {
      case 'fire':
      case 'colorado':
      case 'primate': {
        // Hot billowing smoke core + incandescent flame embers + directional sparks
        const emberCount = Math.max(6, Math.round(maxBurstParticles * 0.72));
        for (let i = 0; i < emberCount; i++) {
          const a = (Math.PI * 2 * i) / emberCount + (Math.random() - 0.5) * 0.4;
          const spd = (visualR * 1.6 + 65) * (0.45 + Math.random() * 0.65);
          this.host.spawnParticle(
            x + Math.cos(a) * 8,
            y + Math.sin(a) * 8,
            Math.cos(a) * spd,
            Math.sin(a) * spd - 22,
            i % 3 === 0 ? palette.core : i % 2 === 0 ? palette.primary : palette.secondary,
            0.26 + Math.random() * 0.22,
            0.78 + Math.random() * 0.55,
            'fx_ember',
            0.12,
            true
          );
        }
        if (this.quality !== 'low') {
          const smokeCount = Math.max(3, Math.round(maxBurstParticles * 0.3));
          for (let i = 0; i < smokeCount; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = (visualR * 0.65 + 25) * (0.4 + Math.random() * 0.6);
            this.host.spawnParticle(
              x + Math.cos(a) * 10,
              y + Math.sin(a) * 10,
              Math.cos(a) * spd,
              Math.sin(a) * spd - 28,
              palette.smoke,
              0.38 + Math.random() * 0.2,
              0.75 + Math.random() * 0.55,
              'fx_smoke',
              0.25,
              false
            );
          }
        }
        if (opts?.leaveScorch !== false) {
          this.host.spawnGroundScorch(x, y, Math.min(1.65, visualR / 58));
        }
        break;
      }

      case 'ice': {
        // Geometric flying ice crystal shards + cold frost mist ring
        const shardCount = Math.max(8, Math.round(maxBurstParticles * 0.75));
        for (let i = 0; i < shardCount; i++) {
          const a = (Math.PI * 2 * i) / shardCount + (Math.random() - 0.5) * 0.22;
          const spd = (visualR * 1.7 + 75) * (0.55 + Math.random() * 0.55);
          this.host.spawnParticle(
            x + Math.cos(a) * 12,
            y + Math.sin(a) * 12,
            Math.cos(a) * spd,
            Math.sin(a) * spd,
            i % 3 === 0 ? palette.core : palette.primary,
            0.26 + Math.random() * 0.16,
            0.82 + Math.random() * 0.45,
            'fx_ice_shard',
            0.09,
            true
          );
        }
        if (this.quality !== 'low') {
          const mistCount = Math.max(4, Math.round(maxBurstParticles * 0.35));
          for (let i = 0; i < mistCount; i++) {
            const a = (Math.PI * 2 * i) / mistCount;
            const r = visualR * (0.35 + Math.random() * 0.48);
            this.host.spawnParticle(
              x + Math.cos(a) * r,
              y + Math.sin(a) * r,
              Math.cos(a) * 24,
              Math.sin(a) * 24 - 12,
              palette.smoke,
              0.44 + Math.random() * 0.2,
              0.9 + Math.random() * 0.45,
              'fx_smoke',
              0.35,
              true
            );
          }
        }
        break;
      }

      case 'lightning': {
        // Radiating mini electric branches + ozone sparks
        const branches = Math.min(6, 2 + profile.forkCount);
        for (let b = 0; b < branches; b++) {
          const a = (Math.PI * 2 * b) / branches + Math.random() * 0.5;
          const len = visualR * (0.62 + Math.random() * 0.35);
          this.drawSingleForkedArc(
            x,
            y,
            x + Math.cos(a) * len,
            y + Math.sin(a) * len,
            palette.primary,
            palette.core,
            1.9,
            135
          );
        }
        for (let i = 0; i < maxBurstParticles; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 120 + Math.random() * 170;
          this.host.spawnParticle(
            x,
            y,
            Math.cos(a) * spd,
            Math.sin(a) * spd,
            i % 2 === 0 ? palette.core : palette.primary,
            0.16 + Math.random() * 0.12,
            0.7 + Math.random() * 0.4,
            'fx_spark_streak',
            0.05,
            true
          );
        }
        break;
      }

      case 'shadow':
      case 'gravity':
      case 'blood': {
        // Dark void smoke swirl + bright purple/crimson energy slashes
        const smokeCount = Math.max(4, Math.round(maxBurstParticles * 0.42));
        for (let i = 0; i < smokeCount; i++) {
          const a = (Math.PI * 2 * i) / smokeCount + Math.random() * 0.4;
          const spd = (visualR * 0.95 + 35) * (0.45 + Math.random() * 0.55);
          this.host.spawnParticle(
            x,
            y,
            Math.cos(a) * spd,
            Math.sin(a) * spd,
            palette.smoke,
            0.34 + Math.random() * 0.18,
            0.85 + Math.random() * 0.5,
            'fx_smoke',
            0.22,
            false
          );
        }
        const streakCount = Math.max(6, Math.round(maxBurstParticles * 0.65));
        for (let i = 0; i < streakCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = (visualR * 1.45 + 65) * (0.5 + Math.random() * 0.6);
          this.host.spawnParticle(
            x,
            y,
            Math.cos(a) * spd,
            Math.sin(a) * spd,
            i % 3 === 0 ? palette.core : palette.primary,
            0.2 + Math.random() * 0.14,
            0.75 + Math.random() * 0.42,
            'fx_spark_streak',
            0.08,
            true
          );
        }
        break;
      }

      case 'divine': {
        // Rising golden holy sparks + radiant cross glow
        for (let i = 0; i < maxBurstParticles; i++) {
          const a = (Math.PI * 2 * i) / maxBurstParticles + Math.random() * 0.35;
          const spd = (visualR * 1.2 + 55) * (0.4 + Math.random() * 0.65);
          this.host.spawnParticle(
            x + Math.cos(a) * 10,
            y + Math.sin(a) * 10,
            Math.cos(a) * spd,
            Math.sin(a) * spd - 45,
            i % 3 === 0 ? palette.core : palette.primary,
            0.28 + Math.random() * 0.2,
            0.75 + Math.random() * 0.45,
            'fx_spark',
            0.16,
            true
          );
        }
        break;
      }

      case 'arcane':
      case 'tricolor':
      case 'physical':
      default: {
        // Crisp directional starburst streaks + subtle impact dust
        for (let i = 0; i < maxBurstParticles; i++) {
          const a = (Math.PI * 2 * i) / maxBurstParticles + (Math.random() - 0.5) * 0.25;
          const spd = (visualR * 1.65 + 75) * (0.5 + Math.random() * 0.6);
          this.host.spawnParticle(
            x,
            y,
            Math.cos(a) * spd,
            Math.sin(a) * spd,
            i % 3 === 0 ? palette.core : palette.primary,
            0.18 + Math.random() * 0.14,
            0.78 + Math.random() * 0.45,
            'fx_spark_streak',
            0.07,
            true
          );
        }
        if (this.quality !== 'low') {
          for (let i = 0; i < 4; i++) {
            const a = Math.random() * Math.PI * 2;
            this.host.spawnParticle(
              x,
              y,
              Math.cos(a) * 55,
              Math.sin(a) * 55,
              palette.smoke,
              0.3,
              0.72,
              'fx_smoke',
              0.25,
              false
            );
          }
        }
        break;
      }
    }
  }

  /**
   * 4. MULTI-LAYERED FORKED LIGHTNING / LIFE-DRAIN ARC
   */
  public playLightningChain(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    profile: SkillVfxProfile
  ) {
    const { palette, forkCount, tier } = profile;
    const width = 2.6 + tier * 0.55;
    this.drawSingleForkedArc(x1, y1, x2, y2, palette.primary, palette.core, width, 185);

    // Secondary jagged side branches for evolved / high-tier lightning
    if (this.quality !== 'low' && forkCount >= 2) {
      const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
      const baseAng = Phaser.Math.Angle.Between(x1, y1, x2, y2);
      const branches = Math.min(2, forkCount - 1);
      for (let b = 0; b < branches; b++) {
        const t = 0.3 + b * 0.28 + Math.random() * 0.12;
        const bx = Phaser.Math.Linear(x1, x2, t);
        const by = Phaser.Math.Linear(y1, y2, t);
        const branchAng = baseAng + (b % 2 === 0 ? 1 : -1) * (0.48 + Math.random() * 0.36);
        const branchLen = Math.min(72, Math.max(26, dist * 0.32));
        this.drawSingleForkedArc(
          bx,
          by,
          bx + Math.cos(branchAng) * branchLen,
          by + Math.sin(branchAng) * branchLen,
          palette.secondary,
          palette.primary,
          1.5,
          140
        );
      }
    }

    // Endpoint crackling impact node
    const node = this.scene.add
      .circle(x2, y2, 7 + tier * 2, palette.core, 0.45)
      .setStrokeStyle(2, palette.primary, 0.95)
      .setDepth(74)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({
      targets: node,
      scale: 2.3,
      alpha: 0,
      duration: 150,
      ease: 'Cubic.Out',
      onComplete: () => node.destroy(),
    });
  }

  private drawSingleForkedArc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    outerColor: number,
    coreColor: number,
    coreWidth: number,
    durationMs: number
  ) {
    const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    const segs = Math.max(4, Math.min(9, Math.round(dist / 36)));
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    const perpX = -(y2 - y1) / Math.max(1, dist);
    const perpY = (x2 - x1) / Math.max(1, dist);
    const jitterAmp = Math.min(26, Math.max(9, dist * 0.13));

    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const offset = (Math.random() - 0.5) * 2 * jitterAmp;
      pts.push({
        x: Phaser.Math.Linear(x1, x2, t) + perpX * offset,
        y: Phaser.Math.Linear(y1, y2, t) + perpY * offset,
      });
    }
    pts.push({ x: x2, y: y2 });

    const g = this.scene.add.graphics().setDepth(73).setBlendMode(Phaser.BlendModes.ADD);
    // Soft outer plasma glow
    g.lineStyle(coreWidth * 2.8, outerColor, 0.34);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.strokePath();

    // Vivid electric mid layer
    g.lineStyle(coreWidth * 1.3, outerColor, 0.92);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.strokePath();

    // White-hot razor core
    g.lineStyle(Math.max(1.2, coreWidth * 0.55), coreColor, 1);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.strokePath();

    this.scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: durationMs,
      ease: 'Quad.Out',
      onComplete: () => g.destroy(),
    });
  }

  /**
   * 5. CELESTIAL SMITE PILLAR — heavenly golden light beam + sacred ground sigil.
   */
  public playCelestialPillar(x: number, y: number, radius: number, profile: SkillVfxProfile) {
    const { palette, tier } = profile;
    const scaleX = (0.72 + tier * 0.16) * profile.scaleMult;
    const scaleY = 1.05 + tier * 0.06;

    const beam = this.scene.add
      .sprite(x, y + 14, 'fx_celestial_beam')
      .setOrigin(0.5, 0.92)
      .setDepth(72)
      .setScale(scaleX, scaleY)
      .setAlpha(0.96)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.scene.tweens.add({
      targets: beam,
      scaleX: scaleX * 0.18,
      scaleY: scaleY * 1.06,
      alpha: 0,
      duration: 330,
      ease: 'Cubic.Out',
      onComplete: () => beam.destroy(),
    });

    // Radiant holy sparks ascending through the light column
    const columnMotes = this.budget(6 + tier * 2);
    for (let i = 0; i < columnMotes; i++) {
      this.host.spawnParticle(
        x + (Math.random() - 0.5) * 34 * scaleX,
        y - Math.random() * 170,
        (Math.random() - 0.5) * 28,
        -78 - Math.random() * 95,
        i % 2 === 0 ? palette.core : palette.primary,
        0.34 + Math.random() * 0.18,
        0.72 + Math.random() * 0.4,
        'fx_spark',
        0.22,
        true
      );
    }

    this.playImpactExplosion(x, y, radius, profile, { leaveScorch: false });
  }

  /**
   * 6. FALLING VOLCANIC METEOR SPRITE + TRAIL FOR METEOR SHOWER
   */
  public spawnFallingMeteor(tx: number, ty: number, delaySec: number, profile: SkillVfxProfile) {
    const startX = tx - 92;
    const startY = ty - 275;
    const meteor = this.scene.add
      .sprite(startX, startY, 'proj_meteor')
      .setDepth(70)
      .setScale(0.75 * profile.scaleMult)
      .setRotation(Math.atan2(ty - startY, tx - startX));

    const durMs = Math.max(150, Math.round(delaySec * 1000));
    const trailEvent =
      this.quality !== 'low'
        ? this.scene.time.addEvent({
            delay: this.quality === 'high' ? 38 : 65,
            repeat: Math.max(2, Math.floor(durMs / (this.quality === 'high' ? 38 : 65))),
            callback: () => {
              if (!meteor.active) return;
              this.spawnProjectileTrail(meteor.x, meteor.y, 180, 520, 'fire', profile.tier);
            },
          })
        : null;

    this.scene.tweens.add({
      targets: meteor,
      x: tx,
      y: ty,
      scale: 1.15 * profile.scaleMult,
      duration: durMs,
      ease: 'Quad.In',
      onComplete: () => {
        trailEvent?.remove(false);
        if (meteor.active) meteor.destroy();
      },
    });

    return meteor;
  }

  /**
   * 7. ELEMENTAL ENEMY HIT EFFECT — distinct visual feedback whenever a skill or
   *    weapon strikes an enemy (slash marks, embers, frost splinters, electric crackles).
   */
  public playEnemyHitEffect(
    x: number,
    y: number,
    hitAngle: number,
    element: VfxElement,
    isCrit: boolean,
    isHeavy: boolean,
    tier: VfxTier = 1
  ) {
    const pal = ELEMENT_VFX_PALETTES[element];
    const sparkColor = isCrit ? 0xfef08a : pal.primary;
    const sparkCount = this.budget(isCrit ? 8 : isHeavy ? 6 : 4);
    const speed = isCrit ? 255 : isHeavy ? 205 : 170;

    // Choose elemental particle silhouette
    const particleTex: VfxParticleTexture =
      element === 'fire' || element === 'colorado' || element === 'primate'
        ? 'fx_ember'
        : element === 'ice'
          ? 'fx_ice_shard'
          : 'fx_spark_streak';

    for (let i = 0; i < sparkCount; i++) {
      const a = hitAngle + (Math.random() - 0.5) * 1.3;
      const spd = speed * (0.5 + Math.random() * 0.65);
      this.host.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        i % 3 === 0 ? pal.core : sparkColor,
        0.16 + Math.random() * 0.12,
        (0.68 + Math.random() * 0.45) * (isCrit ? 1.15 : 1),
        particleTex,
        0.06,
        true
      );
    }

    // Crisp diagonal slash scar on Physical, Shadow, and Critical hits
    if (element === 'physical' || element === 'shadow' || isHeavy || isCrit) {
      const slash = this.scene.add
        .sprite(x, y, 'fx_slash_impact')
        .setDepth(75)
        .setTint(isCrit ? 0xfef08a : element === 'shadow' ? pal.primary : pal.core)
        .setRotation(hitAngle + (Math.random() - 0.5) * 0.4)
        .setScale((isCrit ? 0.92 : 0.68) * (1 + (tier - 1) * 0.1))
        .setAlpha(0.92)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: slash,
        scale: slash.scaleX * 1.48,
        alpha: 0,
        duration: 135,
        ease: 'Cubic.Out',
        onComplete: () => slash.destroy(),
      });
    }

    // Element-specific secondary accent (kept crisp & short)
    if (element === 'lightning' && this.quality !== 'low') {
      const ang = Math.random() * Math.PI * 2;
      this.drawSingleForkedArc(
        x - Math.cos(ang) * 16,
        y - Math.sin(ang) * 16,
        x + Math.cos(ang) * 18,
        y + Math.sin(ang) * 18,
        pal.primary,
        pal.core,
        1.5,
        105
      );
    } else if ((element === 'shadow' || element === 'blood') && this.quality !== 'low') {
      this.host.spawnParticle(
        x,
        y,
        Math.cos(hitAngle) * 42,
        Math.sin(hitAngle) * 42,
        pal.smoke,
        0.26,
        0.72,
        'fx_smoke',
        0.22,
        false
      );
    } else if (element === 'ice' && this.quality !== 'low') {
      const frost = this.scene.add
        .circle(x, y, 10, pal.primary, 0.22)
        .setStrokeStyle(1.8, pal.core, 0.85)
        .setDepth(65)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: frost,
        scale: 2.1,
        alpha: 0,
        duration: 160,
        ease: 'Cubic.Out',
        onComplete: () => frost.destroy(),
      });
    }

    // Unmistakable 4-point star flare on critical strikes + crisp shock ring
    if (isCrit) {
      const star = this.scene.add
        .sprite(x, y, 'fx_crit_star')
        .setDepth(76)
        .setTint(element === 'physical' ? 0xfef08a : pal.core)
        .setScale(0.46)
        .setRotation(Math.random() * Math.PI)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: star,
        scale: 1.42,
        alpha: 0,
        duration: 165,
        ease: 'Cubic.Out',
        onComplete: () => star.destroy(),
      });
    }

    if (isCrit || isHeavy) {
      const ring = this.scene.add
        .circle(x, y, isCrit ? 12 : 9, isCrit ? 0xfacc15 : pal.primary, 0.16)
        .setStrokeStyle(isCrit ? 2.4 : 1.7, isCrit ? 0xfef08a : pal.core, 0.88)
        .setDepth(64)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: ring,
        scale: isCrit ? 2.85 : 2.05,
        alpha: 0,
        duration: 150,
        ease: 'Cubic.Out',
        onComplete: () => ring.destroy(),
      });
    }
  }

  /**
   * 8. HEALING / SACRED PULSE VFX (Regeneration, Divine Shield recharge)
   */
  public playHealingPulse(x: number, y: number, kind: 'regen' | 'shield', tier: VfxTier = 1) {
    const isShield = kind === 'shield';
    const primary = isShield ? 0xfacc15 : 0x4ade80;
    const core = isShield ? 0xfef9c3 : 0xbbf7d0;

    const halo = this.scene.add
      .circle(x, y, 16, primary, 0.12)
      .setStrokeStyle(2.2, core, 0.82)
      .setDepth(62)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({
      targets: halo,
      scale: isShield ? 2.6 : 1.9,
      alpha: 0,
      duration: 280,
      ease: 'Cubic.Out',
      onComplete: () => halo.destroy(),
    });

    const motes = this.budget(isShield ? 8 + tier * 2 : 4 + tier);
    for (let i = 0; i < motes; i++) {
      const ang = (Math.PI * 2 * i) / motes + Math.random() * 0.4;
      const r = 10 + Math.random() * 14;
      this.host.spawnParticle(
        x + Math.cos(ang) * r,
        y + Math.sin(ang) * r * 0.6 + 8,
        Math.cos(ang) * 18,
        -48 - Math.random() * 44,
        i % 2 === 0 ? core : primary,
        0.38 + Math.random() * 0.2,
        0.62 + Math.random() * 0.35,
        'fx_spark',
        0.25,
        true
      );
    }
  }

  /**
   * 9. LIVING PERSISTENT HAZARD RENDERER (Black Hole, Fire Tornado, Inferno Colorado, Meteor Telegraphs)
   */
  public renderHazard(g: Phaser.GameObjects.Graphics, h: OngoingHazardVfx, elapsedSec: number) {
    if (!h.triggered) {
      const prog = 1 - Math.max(0, h.delay / Math.max(0.01, h.maxDelay));
      const isPlayerZone = h.kind === 'meteor' || h.kind === 'banana_rain' || h.kind === 'gloria_ball';
      g.fillStyle(h.color, isPlayerZone ? 0.08 + prog * 0.16 : 0.14 + prog * 0.24);
      g.lineStyle(isPlayerZone ? 1.6 : 2.3, h.color, isPlayerZone ? 0.62 : 0.94);
      g.fillCircle(h.x, h.y, h.radius * prog);
      g.strokeCircle(h.x, h.y, h.radius);
      // Subtle center cross reticle (never clutters overlapping meteor strikes)
      const cross = Math.min(8, h.radius * 0.16);
      g.lineStyle(1.1, 0xfff7ed, isPlayerZone ? 0.38 + prog * 0.25 : 0.65);
      g.lineBetween(h.x - cross, h.y, h.x + cross, h.y);
      g.lineBetween(h.x, h.y - cross, h.x, h.y + cross);
      return;
    }

    if (h.kind === 'black_hole') {
      const spin = elapsedSec * 4.4;
      // Outer gravitational pull rim
      g.fillStyle(0x1e1038, 0.22);
      g.fillCircle(h.x, h.y, h.radius);
      g.lineStyle(2.4, 0x818cf8, 0.72);
      g.strokeCircle(h.x, h.y, h.radius);

      // 3 spiraling accretion vortex arms
      for (let arm = 0; arm < 3; arm++) {
        const baseA = spin + (Math.PI * 2 * arm) / 3;
        g.lineStyle(2.4, arm === 0 ? 0xf5d0fe : 0xa855f7, 0.78);
        g.beginPath();
        for (let step = 0; step <= 8; step++) {
          const t = step / 8;
          const r = 18 + (h.radius * 0.86 - 18) * t;
          const a = baseA + t * 1.95;
          const px = h.x + Math.cos(a) * r;
          const py = h.y + Math.sin(a) * r;
          if (step === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }

      // Event horizon dark singularity core + golden-violet photon ring
      g.fillStyle(0x05030a, 0.94);
      g.fillCircle(h.x, h.y, 24);
      g.lineStyle(2.8, 0xf5d0fe, 0.92);
      g.strokeCircle(h.x, h.y, 24 + Math.sin(elapsedSec * 11) * 1.8);

      // Occasional inward-sucked void starlight motes
      if (this.quality !== 'low' && Math.random() < 0.42) {
        const a = Math.random() * Math.PI * 2;
        const r = h.radius * (0.75 + Math.random() * 0.3);
        const sx = h.x + Math.cos(a) * r;
        const sy = h.y + Math.sin(a) * r;
        const inward = Math.atan2(h.y - sy, h.x - sx) + 0.45;
        this.host.spawnParticle(
          sx,
          sy,
          Math.cos(inward) * 135,
          Math.sin(inward) * 135,
          Math.random() < 0.4 ? 0xf5d0fe : 0x818cf8,
          0.32,
          0.62,
          'fx_spark_streak',
          0.18,
          true
        );
      }
      return;
    }

    if (h.kind === 'fire_tornado') {
      const spin = elapsedSec * 7.2;
      g.fillStyle(0xf97316, 0.16);
      g.fillCircle(h.x, h.y, h.radius * 0.82);
      g.lineStyle(2.6, 0xfacc15, 0.82);
      g.strokeCircle(h.x, h.y, h.radius);

      // Rotating flame & blade spiral ribbons
      for (let arm = 0; arm < 3; arm++) {
        const a0 = spin + (Math.PI * 2 * arm) / 3;
        g.lineStyle(3.2, arm % 2 === 0 ? 0xf97316 : 0xfef08a, 0.88);
        g.beginPath();
        g.arc(h.x, h.y, h.radius * (0.45 + arm * 0.16), a0, a0 + 1.35, false);
        g.strokePath();
      }

      if (this.quality !== 'low' && Math.random() < 0.5) {
        const a = Math.random() * Math.PI * 2;
        const r = h.radius * (0.3 + Math.random() * 0.65);
        this.host.spawnParticle(
          h.x + Math.cos(a) * r,
          h.y + Math.sin(a) * r,
          -Math.sin(a) * 95,
          Math.cos(a) * 95 - 45,
          Math.random() < 0.45 ? 0xfef08a : 0xf97316,
          0.34,
          0.72,
          'fx_ember',
          0.22,
          true
        );
      }
      return;
    }

    if (h.kind === 'banana_peel') {
      const pulseAlpha = h.duration < 1.2 ? Math.max(0.12, h.duration * 0.25) : 0.34;
      g.fillStyle(0xfde047, 0.08);
      g.lineStyle(1.5, 0xfde047, pulseAlpha);
      g.fillCircle(h.x, h.y, h.radius);
      g.strokeCircle(h.x, h.y, h.radius);
      return;
    }

    if (h.kind === 'inferno_colorado') {
      const fade = h.duration < 0.8 ? Math.max(0.2, h.duration / 0.8) : 1;
      const pulse = 0.9 + Math.sin(elapsedSec * 9.5) * 0.1;
      g.fillStyle(0x991b1b, 0.24 * fade);
      g.fillCircle(h.x, h.y, h.radius);
      g.lineStyle(3.0, 0xf97316, 0.9 * fade);
      g.strokeCircle(h.x, h.y, h.radius);
      g.lineStyle(1.8, 0xfef08a, 0.65 * fade);
      g.strokeCircle(h.x, h.y, h.radius * 0.66 * pulse);
      // Scorched volcanic fissure rays
      g.lineStyle(1.6, 0xfb923c, 0.5 * fade);
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + 0.25;
        g.lineBetween(
          h.x + Math.cos(a) * 14,
          h.y + Math.sin(a) * 14,
          h.x + Math.cos(a) * h.radius * 0.85,
          h.y + Math.sin(a) * h.radius * 0.85
        );
      }
    }
  }
}
