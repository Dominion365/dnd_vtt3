import * as anime from 'animejs';

// Import renderers
import * as WeaponEffects from './animations/WeaponEffects';
import * as MeleeEffects from './animations/MeleeEffects';
import * as ExplosionEffects from './animations/ExplosionEffects';
import * as TokenEffects from './animations/TokenEffects';
import * as MagicMissile from './animations/MagicMissile';
import * as BeamEffects from './animations/BeamEffects';
import * as AreaEffects from './animations/AreaEffects';
import * as StatusEffects from './animations/StatusEffects';
import * as BarrierEffects from './animations/BarrierEffects';
import * as TeleportEffects from './animations/TeleportEffects';
import * as AuraEffects from './animations/AuraEffects';
import * as GroundEffects from './animations/GroundEffects';
import * as DivineEffects from './animations/DivineEffects';
import * as NatureEffects from './animations/NatureEffects';
import * as ElementalEffects from './animations/ElementalEffects';

export const ANIMATION_TYPES = {
  GUNFIRE: 'gunfire',
  MUZZLE_FLASH: 'muzzle_flash',
  PROJECTILE: 'projectile',
  SWORD_SLASH: 'sword_slash',
  GRENADE_THROW: 'grenade_throw',
  EXPLOSION: 'explosion',
  DEBRIS: 'debris',
  HIT_IMPACT: 'hit_impact',
  BLOOD_SPLATTER: 'blood_splatter',
  LASER_BEAM: 'laser_beam',
  TOKEN_SHAKE: 'token_shake',
  TOKEN_FLASH: 'token_flash',
  TOKEN_PUSHBACK: 'token_pushback',
  FLOATING_TEXT: 'floating_text',

  // New Spell Types
  MAGIC_MISSILE: 'magic_missile',
  SPELL_BEAM: 'spell_beam',
  SPELL_CONE: 'spell_cone',
  SPELL_SPHERE: 'spell_sphere',
  SPELL_BUFF: 'spell_buff',
  SLEEP_ZZZ: 'sleep_zzz',
  WALL_RISE: 'wall_rise',
  TELEPORT_FLASH: 'teleport_flash',
  AURA_SPIN: 'aura_spin',
  GROUND_EFFECT: 'ground_effect',
  CHAIN_BEAM: 'chain_beam',
  DRAIN_BEAM: 'drain_beam',
  ACID_SPLATTER: 'acid_splatter',
  ICE_FALL: 'ice_fall',
  SHOCKWAVE: 'shockwave',
  DIVINE_PILLAR: 'divine_pillar',
  CHAOS_BEAM: 'chaos_beam',
  DARKNESS_CLOUD: 'darkness_cloud',
  SPIRIT_GUARDIANS: 'spirit_guardians',
  VINE_GROWTH: 'vine_growth',
  WEB_TRAP: 'web_trap',
  BLADE_BARRIER: 'blade_barrier',
  LIGHTNING_STORM: 'lightning_storm',
  METEOR_FALL: 'meteor_fall',
  SUNBURST: 'sunburst',
  BONE_SPIRIT: 'bone_spirit',
  MOONBEAM: 'moonbeam',
  SACRED_FLAME: 'sacred_flame',
  HEALING_PULSE: 'healing_pulse',
  INSECT_SWARM: 'insect_swarm',
  THORN_WHIP: 'thorn_whip',
  SPIRITUAL_WEAPON: 'spiritual_weapon',
  RADIANT_NOVA: 'radiant_nova',
  FAERIE_FIRE: 'faerie_fire',
  SONIC_RIPPLE: 'sonic_ripple',
  ICE_SHARD: 'ice_shard',
  ARCANE_ORB: 'arcane_orb',
  GREASE_SLICK: 'grease_slick',
  SPECTRAL_HAND: 'spectral_hand',
  DARK_TENDRILS: 'dark_tendrils',
  GLITTER_BURST: 'glitter_burst',
  SANCTUARY_SHIELD: 'sanctuary_shield',
  RESTORATIVE_GLOW: 'restorative_glow',

  // Spell Charging Effects
  SPELL_CHARGE_AURA: 'spell_charge_aura',
  SPELL_CHARGE_VORTEX: 'spell_charge_vortex',
  SPELL_CHARGE_RUNES: 'spell_charge_runes',
  SPELL_CHARGE_SURGE: 'spell_charge_surge',
  SPELL_CHARGE_RADIANCE: 'spell_charge_radiance'
};

export const HIT_EFFECT_TYPES = {
  NONE: 'none',
  SHAKE: 'shake',
  FLASH: 'flash',
  BLOOD: 'blood',
  PUSHBACK: 'pushback',
  DODGE: 'dodge'
};

// Map animation types to render functions
const RENDER_MAP = {
    [ANIMATION_TYPES.MUZZLE_FLASH]: WeaponEffects.renderMuzzleFlash,
    [ANIMATION_TYPES.PROJECTILE]: WeaponEffects.renderProjectile,

    [ANIMATION_TYPES.SWORD_SLASH]: MeleeEffects.renderSwordSlash,

    [ANIMATION_TYPES.GRENADE_THROW]: ExplosionEffects.renderGrenadeThrow,
    [ANIMATION_TYPES.EXPLOSION]: ExplosionEffects.renderExplosion,
    [ANIMATION_TYPES.DEBRIS]: ExplosionEffects.renderDebris,

    [ANIMATION_TYPES.HIT_IMPACT]: TokenEffects.renderHitImpact,
    [ANIMATION_TYPES.TOKEN_SHAKE]: TokenEffects.renderTokenShake,
    [ANIMATION_TYPES.TOKEN_FLASH]: TokenEffects.renderTokenFlash,
    [ANIMATION_TYPES.BLOOD_SPLATTER]: TokenEffects.renderBloodSplatter,
    [ANIMATION_TYPES.TOKEN_PUSHBACK]: TokenEffects.renderTokenPushback,

    [ANIMATION_TYPES.MAGIC_MISSILE]: MagicMissile.renderMagicMissile,

    [ANIMATION_TYPES.LASER_BEAM]: BeamEffects.renderLaserBeam,
    [ANIMATION_TYPES.SPELL_BEAM]: BeamEffects.renderLaserBeam, // Reusing laser beam for generic spell beam
    [ANIMATION_TYPES.DRAIN_BEAM]: BeamEffects.renderDrainBeam,
    [ANIMATION_TYPES.CHAOS_BEAM]: BeamEffects.renderChaosBeam,

    [ANIMATION_TYPES.SPELL_CONE]: AreaEffects.renderSpellCone,
    [ANIMATION_TYPES.SHOCKWAVE]: AreaEffects.renderShockwave,
    [ANIMATION_TYPES.RADIANT_NOVA]: AreaEffects.renderRadiantNova,
    [ANIMATION_TYPES.SUNBURST]: AreaEffects.renderSunburst,
    [ANIMATION_TYPES.GLITTER_BURST]: AreaEffects.renderGlitterBurst,

    [ANIMATION_TYPES.FLOATING_TEXT]: StatusEffects.renderFloatingText,
    [ANIMATION_TYPES.SLEEP_ZZZ]: StatusEffects.renderSleepZzz,

    [ANIMATION_TYPES.WALL_RISE]: BarrierEffects.renderWallRise,
    [ANIMATION_TYPES.BLADE_BARRIER]: BarrierEffects.renderBladeBarrier,

    [ANIMATION_TYPES.TELEPORT_FLASH]: TeleportEffects.renderTeleportFlash,

    [ANIMATION_TYPES.AURA_SPIN]: AuraEffects.renderAuraSpin,
    [ANIMATION_TYPES.SPIRIT_GUARDIANS]: AuraEffects.renderSpiritGuardians,
    [ANIMATION_TYPES.SPELL_CHARGE_AURA]: AuraEffects.renderSpellChargeAura,
    [ANIMATION_TYPES.SPELL_CHARGE_VORTEX]: AuraEffects.renderSpellChargeVortex,
    [ANIMATION_TYPES.SPELL_CHARGE_RUNES]: AuraEffects.renderSpellChargeRunes,
    [ANIMATION_TYPES.SPELL_CHARGE_SURGE]: AuraEffects.renderSpellChargeSurge,
    [ANIMATION_TYPES.SPELL_CHARGE_RADIANCE]: AuraEffects.renderSpellChargeRadiance,

    [ANIMATION_TYPES.GROUND_EFFECT]: GroundEffects.renderGroundEffect,
    [ANIMATION_TYPES.ACID_SPLATTER]: GroundEffects.renderAcidSplatter,
    [ANIMATION_TYPES.ICE_FALL]: GroundEffects.renderIceFall,
    [ANIMATION_TYPES.GREASE_SLICK]: GroundEffects.renderGreaseSlick,

    [ANIMATION_TYPES.DIVINE_PILLAR]: DivineEffects.renderDivinePillar,
    [ANIMATION_TYPES.MOONBEAM]: DivineEffects.renderMoonbeam,
    [ANIMATION_TYPES.SACRED_FLAME]: DivineEffects.renderSacredFlame,
    [ANIMATION_TYPES.HEALING_PULSE]: DivineEffects.renderHealingPulse,
    [ANIMATION_TYPES.SPIRITUAL_WEAPON]: DivineEffects.renderSpiritualWeapon,
    [ANIMATION_TYPES.SPECTRAL_HAND]: DivineEffects.renderSpectralHand,
    [ANIMATION_TYPES.DARK_TENDRILS]: DivineEffects.renderDarkTendrils,
    [ANIMATION_TYPES.SANCTUARY_SHIELD]: DivineEffects.renderSanctuaryShield,
    [ANIMATION_TYPES.RESTORATIVE_GLOW]: DivineEffects.renderRestorativeGlow,

    [ANIMATION_TYPES.INSECT_SWARM]: NatureEffects.renderInsectSwarm,
    [ANIMATION_TYPES.THORN_WHIP]: NatureEffects.renderThornWhip,
    [ANIMATION_TYPES.FAERIE_FIRE]: NatureEffects.renderFaerieFire,
    [ANIMATION_TYPES.VINE_GROWTH]: NatureEffects.renderVineGrowth,
    [ANIMATION_TYPES.WEB_TRAP]: NatureEffects.renderWebTrap,

    [ANIMATION_TYPES.LIGHTNING_STORM]: ElementalEffects.renderLightningStorm,
    [ANIMATION_TYPES.METEOR_FALL]: ElementalEffects.renderMeteorFall,
    [ANIMATION_TYPES.DARKNESS_CLOUD]: ElementalEffects.renderDarknessCloud,
    [ANIMATION_TYPES.BONE_SPIRIT]: ElementalEffects.renderBoneSpirit,
    [ANIMATION_TYPES.SONIC_RIPPLE]: ElementalEffects.renderSonicRipple,
    [ANIMATION_TYPES.ICE_SHARD]: ElementalEffects.renderIceShard,
    [ANIMATION_TYPES.ARCANE_ORB]: ElementalEffects.renderArcaneOrb
};

export class AnimationManager {
  constructor() {
    this.activeAnimations = [];
    this.animationId = 0;
  }

  createAnimation(type, params) {
    const animation = {
      id: this.animationId++,
      type,
      params,
      startTime: Date.now(),
      completed: false
    };

    this.activeAnimations.push(animation);
    return animation;
  }

  // ==========================================
  // Generic Play Method
  // ==========================================

  /**
   * Generic method to play any animation by type.
   * Replaces specific playX methods to reduce boilerplate.
   * @param {string} type - The ANIMATION_TYPES value
   * @param {Object} params - Parameters required by the specific animation
   */
  playAnimation(type, params) {
      // Default duration if not provided
      if (!params.duration) {
          params.duration = 1000;
      }
      this.createAnimation(type, params);
  }

  // ==========================================
  // Legacy/Specific Helper Methods (Kept for backward compatibility)
  // ==========================================

  playSpellProjectile(fromX, fromY, toX, toY, colorConfig) {
    const angle = Math.atan2(toY - fromY, toX - fromX);
    const offsetDistance = 0.5;
    const offsetX = fromX + Math.cos(angle) * offsetDistance;
    const offsetY = fromY + Math.sin(angle) * offsetDistance;

    this.createAnimation(ANIMATION_TYPES.PROJECTILE, {
      fromX: offsetX,
      fromY: offsetY,
      toX,
      toY,
      duration: 400,
      color: colorConfig.primary,
      trailColor: colorConfig.secondary,
      width: 4
    });
  }

  playMagicMissile(fromX, fromY, targets, colorConfig) {
    targets.forEach((target, index) => {
      setTimeout(() => {
        this.createAnimation(ANIMATION_TYPES.MAGIC_MISSILE, {
          fromX,
          fromY,
          toX: target.gridX,
          toY: target.gridY,
          duration: 500,
          color: colorConfig.primary,
          trailColor: colorConfig.secondary,
          controlPointOffset: (index % 2 === 0 ? 1 : -1) * 2
        });

        setTimeout(() => {
            this.playHitImpact(target.gridX, target.gridY, HIT_EFFECT_TYPES.FLASH);
        }, 500);

      }, index * 150);
    });
  }

  playSpellBeam(fromX, fromY, toX, toY, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.SPELL_BEAM, {
      fromX,
      fromY,
      toX,
      toY,
      duration: 600,
      color: colorConfig.primary,
      coreColor: colorConfig.secondary,
      width: 5
    });
  }

  playChainBeam(fromX, fromY, targets, colorConfig) {
      const firstTarget = targets[0];
      if (!firstTarget) return;

      this.playSpellBeam(fromX, fromY, firstTarget.gridX, firstTarget.gridY, colorConfig);

      for (let i = 0; i < targets.length - 1; i++) {
          setTimeout(() => {
              this.playSpellBeam(
                  targets[i].gridX, targets[i].gridY,
                  targets[i+1].gridX, targets[i+1].gridY,
                  colorConfig
              );
          }, 200 * (i + 1));
      }
  }

  playDrainBeam(fromX, fromY, toX, toY, colorConfig) {
      this.playSpellBeam(fromX, fromY, toX, toY, colorConfig);
      setTimeout(() => {
          this.createAnimation(ANIMATION_TYPES.DRAIN_BEAM, {
              fromX: toX, fromY: toY,
              toX: fromX, toY: fromY,
              duration: 800,
              color: colorConfig.primary
          });
      }, 400);
  }

  playTeleport(x, y, colorConfig) {
      this.createAnimation(ANIMATION_TYPES.TELEPORT_FLASH, {
          x,
          y,
          duration: 600,
          color: colorConfig.primary,
          secondaryColor: colorConfig.secondary
      });
  }

  playAura(x, y, colorConfig) {
      this.createAnimation(ANIMATION_TYPES.AURA_SPIN, {
          x,
          y,
          duration: 2000,
          color: colorConfig.primary
      });
  }

  playGroundEffect(x, y, width, height, colorConfig) {
      this.createAnimation(ANIMATION_TYPES.GROUND_EFFECT, {
          x,
          y,
          width: width || 3,
          height: height || 3,
          duration: 3000,
          color: colorConfig.primary,
          secondaryColor: colorConfig.secondary
      });
  }

  playSpellExplosion(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.EXPLOSION, {
      x,
      y,
      duration: 800,
      size: 80,
      color: colorConfig.primary,
      coreColor: colorConfig.secondary
    });
  }

  playSpellCone(fromX, fromY, toX, toY, colorConfig, length = 5) {
      const angle = Math.atan2(toY - fromY, toX - fromX);
      this.createAnimation(ANIMATION_TYPES.SPELL_CONE, {
          x: fromX,
          y: fromY,
          angle,
          length,
          duration: 600,
          color: colorConfig.primary
      });
  }

  playDodge(x, y) {
      this.createAnimation(ANIMATION_TYPES.TOKEN_PUSHBACK, {
          x,
          y,
          angle: Math.random() * Math.PI * 2,
          distance: 15,
          duration: 300
      });
      this.playFloatingText(x, y, "DODGE", "#00ff00");
  }

  playSleepEffect(x, y) {
      this.createAnimation(ANIMATION_TYPES.SLEEP_ZZZ, {
          x,
          y,
          duration: 2000
      });
  }

  playWallRise(fromX, fromY, toX, toY, colorConfig) {
      this.createAnimation(ANIMATION_TYPES.WALL_RISE, {
          fromX, fromY, toX, toY,
          duration: 1000,
          color: colorConfig.primary
      });
  }

  playAcidSplatter(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.ACID_SPLATTER, {
      x,
      y,
      duration: 1200,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playIceFall(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.ICE_FALL, {
      x,
      y,
      duration: 1500,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playShockwave(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.SHOCKWAVE, {
      x,
      y,
      duration: 800,
      color: colorConfig.primary
    });
  }

  playDivinePillar(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.DIVINE_PILLAR, {
      x,
      y,
      duration: 2000,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playChaosBeam(fromX, fromY, toX, toY, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.CHAOS_BEAM, {
      fromX,
      fromY,
      toX,
      toY,
      duration: 800,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playDarknessCloud(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.DARKNESS_CLOUD, {
      x,
      y,
      duration: 3000,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playSpiritGuardians(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.SPIRIT_GUARDIANS, {
      x,
      y,
      duration: 4000,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playVineGrowth(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.VINE_GROWTH, {
      x,
      y,
      duration: 2500,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playWebTrap(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.WEB_TRAP, {
      x,
      y,
      duration: 3000,
      color: colorConfig.primary
    });
  }

  playBladeBarrier(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.BLADE_BARRIER, {
      x,
      y,
      duration: 3500,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playLightningStorm(x, y, radius, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.LIGHTNING_STORM, {
      x,
      y,
      radius: radius || 3,
      duration: 1500,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playMeteorFall(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.METEOR_FALL, {
      x,
      y,
      duration: 2000,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playSunburst(x, y, radius, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.SUNBURST, {
      x,
      y,
      radius: radius || 4,
      duration: 1200,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playBoneSpirit(fromX, fromY, toX, toY, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.BONE_SPIRIT, {
      fromX,
      fromY,
      toX,
      toY,
      duration: 1000,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playMoonbeam(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.MOONBEAM, {
      x,
      y,
      duration: 2500,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playSacredFlame(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.SACRED_FLAME, {
      x,
      y,
      duration: 1200,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playHealingPulse(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.HEALING_PULSE, {
      x,
      y,
      duration: 1500,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playInsectSwarm(x, y, radius, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.INSECT_SWARM, {
      x,
      y,
      radius: radius || 3,
      duration: 3000,
      color: colorConfig.primary
    });
  }

  playThornWhip(fromX, fromY, toX, toY, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.THORN_WHIP, {
      fromX,
      fromY,
      toX,
      toY,
      duration: 600,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playSpiritualWeapon(x, y, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.SPIRITUAL_WEAPON, {
      x,
      y,
      duration: 1000,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playRadiantNova(x, y, radius, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.RADIANT_NOVA, {
      x,
      y,
      radius: radius || 4,
      duration: 800,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playFaerieFire(x, y, radius, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.FAERIE_FIRE, {
      x,
      y,
      radius: radius || 3,
      duration: 2000,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  // Spell Charge Effects
  playSpellChargeAura(x, y, colorConfig, duration = 1500) {
    this.createAnimation(ANIMATION_TYPES.SPELL_CHARGE_AURA, {
      x,
      y,
      duration,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playSpellChargeVortex(x, y, colorConfig, duration = 1800) {
    this.createAnimation(ANIMATION_TYPES.SPELL_CHARGE_VORTEX, {
      x,
      y,
      duration,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playSpellChargeRunes(x, y, colorConfig, duration = 2000) {
    this.createAnimation(ANIMATION_TYPES.SPELL_CHARGE_RUNES, {
      x,
      y,
      duration,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playSpellChargeSurge(x, y, colorConfig, duration = 1600) {
    this.createAnimation(ANIMATION_TYPES.SPELL_CHARGE_SURGE, {
      x,
      y,
      duration,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playSpellChargeRadiance(x, y, colorConfig, duration = 1900) {
    this.createAnimation(ANIMATION_TYPES.SPELL_CHARGE_RADIANCE, {
      x,
      y,
      duration,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary
    });
  }

  playFloatingText(x, y, text, color = '#ffffff') {
    return this.createAnimation(ANIMATION_TYPES.FLOATING_TEXT, {
      x,
      y,
      text,
      color,
      duration: 3000,
      riseDistance: 1.5
    });
  }

  playHitImpact(x, y, hitEffectType = 'flash', fromX = null, fromY = null) {
    const impactAnim = this.createAnimation(ANIMATION_TYPES.HIT_IMPACT, {
      x,
      y,
      duration: 300,
      size: 25
    });
    
    switch(hitEffectType) {
      case HIT_EFFECT_TYPES.SHAKE:
        this.playTokenShake(x, y);
        break;
      case HIT_EFFECT_TYPES.FLASH:
        this.playTokenFlash(x, y);
        break;
      case HIT_EFFECT_TYPES.BLOOD:
        this.playBloodSplatter(x, y);
        break;
      case HIT_EFFECT_TYPES.PUSHBACK:
        this.playTokenPushback(x, y, fromX, fromY);
        break;
      case HIT_EFFECT_TYPES.DODGE:
        this.playDodge(x, y);
        break;
      case HIT_EFFECT_TYPES.NONE:
      default:
        break;
    }
    
    return impactAnim;
  }

  playTokenShake(x, y) {
    return this.createAnimation(ANIMATION_TYPES.TOKEN_SHAKE, {
      x,
      y,
      duration: 300,
      intensity: 5
    });
  }

  playTokenFlash(x, y) {
    return this.createAnimation(ANIMATION_TYPES.TOKEN_FLASH, {
      x,
      y,
      duration: 200
    });
  }

  playBloodSplatter(x, y) {
    return this.createAnimation(ANIMATION_TYPES.BLOOD_SPLATTER, {
      x,
      y,
      duration: 3500,
      particleCount: 12,
      explosionDuration: 400,
      lingerDuration: 2500,
      fadeDuration: 600
    });
  }

  playTokenPushback(x, y, fromX = null, fromY = null) {
    let angle = Math.random() * Math.PI * 2;
    if (fromX !== null && fromY !== null) {
      angle = Math.atan2(y - fromY, x - fromX);
    }
    
    return this.createAnimation(ANIMATION_TYPES.TOKEN_PUSHBACK, {
      x,
      y,
      angle,
      duration: 400,
      distance: 30
    });
  }

  getTokenShake(x, y) {
    return TokenEffects.getTokenShake(x, y, this.activeAnimations);
  }

  getTokenPushback(x, y) {
    return TokenEffects.getTokenPushback(x, y, this.activeAnimations);
  }

  update(currentTime) {
    this.activeAnimations = this.activeAnimations.filter(anim => {
      const elapsed = currentTime - anim.startTime;
      
      if (elapsed > anim.params.duration) {
        anim.completed = true;
        return false;
      }
      
      return true;
    });
  }

  render(ctx, gridSize, offsetX = 0, offsetY = 0) {
    const currentTime = Date.now();

    this.activeAnimations.forEach(anim => {
      const progress = (currentTime - anim.startTime) / anim.params.duration;
      const renderer = RENDER_MAP[anim.type];
      
      if (renderer) {
          // Note: Some renderers might need access to activeAnimations list (like shake),
          // but most just need params. We pass activeAnimations as 4th arg if needed (rare).
          renderer(ctx, anim.params, progress, gridSize, offsetX, offsetY, this.activeAnimations);
      }
    });

    this.update(currentTime);
  }

  clear() {
    this.activeAnimations = [];
  }
}
