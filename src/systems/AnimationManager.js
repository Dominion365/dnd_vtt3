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
import * as LightEffects from './animations/LightEffects';
import * as ShapeChangeEffects from './animations/ShapeChangeEffects';
import * as ControlEffects from './animations/ControlEffects';
import * as SignatureEffects from './animations/SignatureEffects';
import * as ClassAbilityEffects from './animations/ClassAbilityEffects';

export const ANIMATION_TYPES = {
  GUNFIRE: 'gunfire',
  MUZZLE_FLASH: 'muzzle_flash',
  PROJECTILE: 'projectile',
  ARROW_PROJECTILE: 'arrow_projectile',
  BOLT_PROJECTILE: 'bolt_projectile',
  SWORD_SLASH: 'sword_slash',
  CLAW_SLASH: 'claw_slash',
  BITE_ATTACK: 'bite_attack',
  HEAVY_SLAM: 'heavy_slam',
  SPEAR_THRUST: 'spear_thrust',
  AXE_CHOP: 'axe_chop',
  DAGGER_STAB: 'dagger_stab',
  PUNCH_STRIKE: 'punch_strike',
  TAIL_SWEEP: 'tail_sweep',
  TENTACLE_SLAM: 'tentacle_slam',
  GRENADE_THROW: 'grenade_throw',
  EXPLOSION: 'explosion',
  FIREBALL: 'fireball',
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
  POLYMORPH: 'polymorph',
  WILD_SHAPE: 'wild_shape',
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
  LIGHTNING_BOLT: 'lightning_bolt',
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

  // New Light Effects
  HOLY_BEAM: 'holy_beam',
  NOVA_BLAST: 'nova_blast',
  FAIRY_LIGHTS: 'fairy_lights',
  ENERGY_BEAM: 'energy_beam',
  HEALING_PARTICLES: 'healing_particles',
  SLEEP_CLOUD: 'sleep_cloud',
  HYPNOTIC_PATTERN: 'hypnotic_pattern',
  HOLD_PERSON: 'hold_person',
  MIRROR_IMAGE: 'mirror_image',
  BLUR_FIELD: 'blur_field',
  HASTE_SURGE: 'haste_surge',
  SLOW_FIELD: 'slow_field',
  COUNTERSPELL: 'counterspell',
  DISPEL_MAGIC: 'dispel_magic',
  CLOUDKILL: 'cloudkill',
  BANISHMENT: 'banishment',
  FEAR_CONE: 'fear_cone',
  DISINTEGRATE_RAY: 'disintegrate_ray',
  WALL_OF_FORCE: 'wall_of_force',
  PRISMATIC_SPRAY: 'prismatic_spray',
  FORCECAGE: 'forcecage',
  CLOUD_OF_DAGGERS: 'cloud_of_daggers',
  BIGBYS_HAND: 'bigbys_hand',
  RESILIENT_SPHERE: 'resilient_sphere',
  POWER_WORD_KILL: 'power_word_kill',
  TIME_STOP: 'time_stop',
  CONFUSION_FIELD: 'confusion_field',
  SPELL_SIGNATURE: 'spell_signature',
  CLASS_ABILITY: 'class_ability',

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
  [ANIMATION_TYPES.ARROW_PROJECTILE]: WeaponEffects.renderArrowProjectile,
  [ANIMATION_TYPES.BOLT_PROJECTILE]: WeaponEffects.renderBoltProjectile,

  [ANIMATION_TYPES.SWORD_SLASH]: MeleeEffects.renderSwordSlash,
  [ANIMATION_TYPES.CLAW_SLASH]: MeleeEffects.renderClawSlash,
  [ANIMATION_TYPES.BITE_ATTACK]: MeleeEffects.renderBiteAttack,
  [ANIMATION_TYPES.HEAVY_SLAM]: MeleeEffects.renderHeavySlam,
  [ANIMATION_TYPES.SPEAR_THRUST]: MeleeEffects.renderSpearThrust,
  [ANIMATION_TYPES.AXE_CHOP]: MeleeEffects.renderAxeChop,
  [ANIMATION_TYPES.DAGGER_STAB]: MeleeEffects.renderDaggerStab,
  [ANIMATION_TYPES.PUNCH_STRIKE]: MeleeEffects.renderPunchStrike,
  [ANIMATION_TYPES.TAIL_SWEEP]: MeleeEffects.renderTailSweep,
  [ANIMATION_TYPES.TENTACLE_SLAM]: MeleeEffects.renderTentacleSlam,

  [ANIMATION_TYPES.GRENADE_THROW]: ExplosionEffects.renderGrenadeThrow,
  [ANIMATION_TYPES.EXPLOSION]: ExplosionEffects.renderExplosion,
  [ANIMATION_TYPES.FIREBALL]: ExplosionEffects.renderFireball,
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
  [ANIMATION_TYPES.PRISMATIC_SPRAY]: AreaEffects.renderPrismaticSpray,
  [ANIMATION_TYPES.CLOUD_OF_DAGGERS]: AreaEffects.renderCloudOfDaggers,

  [ANIMATION_TYPES.FLOATING_TEXT]: StatusEffects.renderFloatingText,
  [ANIMATION_TYPES.SLEEP_ZZZ]: StatusEffects.renderSleepZzz,

  [ANIMATION_TYPES.WALL_RISE]: BarrierEffects.renderWallRise,
  [ANIMATION_TYPES.BLADE_BARRIER]: BarrierEffects.renderBladeBarrier,
  [ANIMATION_TYPES.FORCECAGE]: BarrierEffects.renderForcecage,
  [ANIMATION_TYPES.RESILIENT_SPHERE]: BarrierEffects.renderResilientSphere,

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
  [ANIMATION_TYPES.BIGBYS_HAND]: DivineEffects.renderBigbysHand,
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
  [ANIMATION_TYPES.LIGHTNING_BOLT]: ElementalEffects.renderLightningBolt,
  [ANIMATION_TYPES.METEOR_FALL]: ElementalEffects.renderMeteorFall,
  [ANIMATION_TYPES.DARKNESS_CLOUD]: ElementalEffects.renderDarknessCloud,
  [ANIMATION_TYPES.BONE_SPIRIT]: ElementalEffects.renderBoneSpirit,
  [ANIMATION_TYPES.SONIC_RIPPLE]: ElementalEffects.renderSonicRipple,
  [ANIMATION_TYPES.ICE_SHARD]: ElementalEffects.renderIceShard,
  [ANIMATION_TYPES.ICE_SHARD]: ElementalEffects.renderIceShard,
  [ANIMATION_TYPES.ARCANE_ORB]: ElementalEffects.renderArcaneOrb,

  [ANIMATION_TYPES.HOLY_BEAM]: LightEffects.renderHolyBeam,
  [ANIMATION_TYPES.NOVA_BLAST]: LightEffects.renderNovaBlast,
  [ANIMATION_TYPES.FAIRY_LIGHTS]: LightEffects.renderFairyLights,
  [ANIMATION_TYPES.ENERGY_BEAM]: LightEffects.renderEnergyBeam,
  [ANIMATION_TYPES.HEALING_PARTICLES]: LightEffects.renderHealingParticles,

  [ANIMATION_TYPES.SLEEP_CLOUD]: ControlEffects.renderSleepCloud,
  [ANIMATION_TYPES.HYPNOTIC_PATTERN]: ControlEffects.renderHypnoticPattern,
  [ANIMATION_TYPES.HOLD_PERSON]: ControlEffects.renderHoldPerson,
  [ANIMATION_TYPES.MIRROR_IMAGE]: ControlEffects.renderMirrorImage,
  [ANIMATION_TYPES.BLUR_FIELD]: ControlEffects.renderBlurField,
  [ANIMATION_TYPES.HASTE_SURGE]: ControlEffects.renderHasteSurge,
  [ANIMATION_TYPES.SLOW_FIELD]: ControlEffects.renderSlowField,
  [ANIMATION_TYPES.COUNTERSPELL]: ControlEffects.renderCounterspell,
  [ANIMATION_TYPES.DISPEL_MAGIC]: ControlEffects.renderDispelMagic,
  [ANIMATION_TYPES.CLOUDKILL]: ControlEffects.renderCloudkill,
  [ANIMATION_TYPES.BANISHMENT]: ControlEffects.renderBanishment,
  [ANIMATION_TYPES.FEAR_CONE]: ControlEffects.renderFearCone,
  [ANIMATION_TYPES.POWER_WORD_KILL]: ControlEffects.renderPowerWordKill,
  [ANIMATION_TYPES.TIME_STOP]: ControlEffects.renderTimeStop,
  [ANIMATION_TYPES.CONFUSION_FIELD]: ControlEffects.renderConfusionField,
  [ANIMATION_TYPES.SPELL_SIGNATURE]: SignatureEffects.renderSpellSignature,
  [ANIMATION_TYPES.CLASS_ABILITY]: ClassAbilityEffects.renderClassAbilityEffect,

  [ANIMATION_TYPES.POLYMORPH]: ShapeChangeEffects.renderPolymorph,
  [ANIMATION_TYPES.WILD_SHAPE]: ShapeChangeEffects.renderWildShape,
  [ANIMATION_TYPES.DISINTEGRATE_RAY]: BeamEffects.renderDisintegrateRay,
  [ANIMATION_TYPES.WALL_OF_FORCE]: BarrierEffects.renderWallOfForce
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

  createOrUpdateSustainedAnimation(key, type, params) {
    if (!key) {
      return this.createAnimation(type, params);
    }

    const existing = this.activeAnimations.find(anim => anim.params?.sustained && anim.params.sustainKey === key);
    if (existing) {
      existing.type = type;
      existing.params = {
        ...existing.params,
        ...params,
        sustained: true,
        sustainKey: key
      };
      existing.completed = false;
      return existing;
    }

    return this.createAnimation(type, {
      ...params,
      sustained: true,
      sustainKey: key,
      duration: params.loopDuration || params.duration || 2000
    });
  }

  retainSustainedAnimations(activeKeys) {
    const keys = activeKeys instanceof Set ? activeKeys : new Set(activeKeys || []);
    this.activeAnimations = this.activeAnimations.filter(anim => (
      !anim.params?.sustained || keys.has(anim.params.sustainKey)
    ));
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
          controlPointOffset: (index % 2 === 0 ? 1 : -1) * (1.5 + Math.random()) // More offset variance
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
          targets[i + 1].gridX, targets[i + 1].gridY,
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

  playFireball(fromX, fromY, toX, toY, colorConfig, radius = 4) {
    this.createAnimation(ANIMATION_TYPES.FIREBALL, {
      fromX,
      fromY,
      x: toX,
      y: toY,
      radius,
      duration: 1650,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary,
      coreColor: '#fff8c8'
    });
  }

  playSpellCone(fromX, fromY, toX, toY, colorConfig, length = 5, variant = 'arcane') {
    const angle = Math.atan2(toY - fromY, toX - fromX);
    this.createAnimation(ANIMATION_TYPES.SPELL_CONE, {
      x: fromX,
      y: fromY,
      angle,
      length,
      duration: 600,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary,
      variant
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

  playPolymorph(x, y, size, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.POLYMORPH, {
      x, y,
      size: size || 1,
      duration: 1500,
      color: colorConfig?.primary
    });
  }

  playWildShape(x, y, size, colorConfig) {
    this.createAnimation(ANIMATION_TYPES.WILD_SHAPE, {
      x, y,
      size: size || 1,
      duration: 1800,
      color: colorConfig?.primary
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

  playLightningBolt(fromX, fromY, toX, toY, colorConfig, length = 20) {
    this.createAnimation(ANIMATION_TYPES.LIGHTNING_BOLT, {
      fromX,
      fromY,
      toX,
      toY,
      length,
      duration: 850,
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

  playSpiritualWeapon(x, y, colorConfig, weaponType = 'mace') {
    this.createAnimation(ANIMATION_TYPES.SPIRITUAL_WEAPON, {
      x,
      y,
      duration: 1000,
      color: colorConfig.primary,
      secondaryColor: colorConfig.secondary,
      weaponType
    });
  }

  playSpiritualWeaponStrike(weapon, target, options = {}) {
    const weaponType = (options.weaponType || weapon.spiritualWeaponType || weapon.form || 'mace').toLowerCase();
    const color = options.color || weapon.themeColor || '#add8e6';
    const secondaryColor = options.secondaryColor || '#ffffff';
    const strikeTiming = DivineEffects.getSpiritualWeaponStrikeTiming(weaponType);
    const duration = options.duration || strikeTiming.duration;

    const strikeAnim = this.createAnimation(ANIMATION_TYPES.SPIRITUAL_WEAPON, {
      x: weapon.gridX,
      y: weapon.gridY,
      targetX: target.gridX,
      targetY: target.gridY,
      duration,
      color,
      secondaryColor,
      weaponType,
      strike: true,
      persistent: true,
      showTokenBase: options.showTokenBase ?? false
    });

    if (options.hitEffectType && options.hitEffectType !== HIT_EFFECT_TYPES.NONE) {
      setTimeout(() => {
        this.playHitImpact(target.gridX, target.gridY, options.hitEffectType, weapon.gridX, weapon.gridY);
      }, Math.max(0, Math.min(duration - 80, duration * strikeTiming.contact)));
    }

    return strikeAnim;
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

  // ==========================================
  // Weapon Attack Animation Helpers
  // ==========================================

  /**
   * Play a melee slash animation at target
   * @param {number} x - Target grid X
   * @param {number} y - Target grid Y
   * @param {number} fromX - Attacker grid X (for direction)
   * @param {number} fromY - Attacker grid Y (for direction)
   */
  playMeleeSlash(x, y, fromX = null, fromY = null) {
    let direction = Math.random() * Math.PI * 2; // Random if no direction
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.SWORD_SLASH, {
      x,
      y,
      direction,
      radius: 30,
      duration: 300
    });
  }

  /**
   * Play a claw slash animation (for creatures like rats, wolves)
   */
  playClawSlash(x, y, fromX = null, fromY = null) {
    let direction = Math.PI * -0.25;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.CLAW_SLASH, {
      x,
      y,
      direction,
      size: 25,
      duration: 250
    });
  }

  /**
   * Play a bite attack animation
   */
  playBiteAttack(x, y, fromX = null, fromY = null) {
    let direction = 0;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.BITE_ATTACK, {
      x,
      y,
      direction,
      size: 20,
      duration: 350
    });
  }

  /**
   * Play a heavy slam animation (hammers, mauls, greatclubs)
   */
  playHeavySlam(x, y, fromX = null, fromY = null) {
    let direction = 0;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.HEAVY_SLAM, {
      x,
      y,
      direction,
      size: 35,
      duration: 500
    });
  }

  /**
   * Play a spear thrust animation
   */
  playSpearThrust(x, y, fromX = null, fromY = null) {
    let direction = 0;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.SPEAR_THRUST, {
      x,
      y,
      direction,
      length: 40,
      duration: 350
    });
  }

  /**
   * Play an axe chop animation
   */
  playAxeChop(x, y, fromX = null, fromY = null) {
    let direction = 0;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.AXE_CHOP, {
      x,
      y,
      direction,
      size: 30,
      duration: 400
    });
  }

  /**
   * Play a dagger stab animation
   */
  playDaggerStab(x, y, fromX = null, fromY = null) {
    let direction = 0;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.DAGGER_STAB, {
      x,
      y,
      direction,
      size: 20,
      duration: 250
    });
  }

  /**
   * Play a punch/unarmed strike animation
   */
  playPunchStrike(x, y, fromX = null, fromY = null) {
    let direction = 0;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.PUNCH_STRIKE, {
      x,
      y,
      direction,
      size: 22,
      duration: 280
    });
  }

  /**
   * Play a tail sweep animation (for monsters)
   */
  playTailSweep(x, y, fromX = null, fromY = null) {
    let direction = 0;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.TAIL_SWEEP, {
      x,
      y,
      direction,
      size: 40,
      duration: 450
    });
  }

  /**
   * Play a tentacle slam animation (for aberrations)
   */
  playTentacleSlam(x, y, fromX = null, fromY = null) {
    let direction = 0;
    if (fromX !== null && fromY !== null) {
      direction = Math.atan2(y - fromY, x - fromX);
    }

    return this.createAnimation(ANIMATION_TYPES.TENTACLE_SLAM, {
      x,
      y,
      direction,
      length: 35,
      duration: 400
    });
  }

  /**
   * Play an arrow projectile animation
   */
  playArrowProjectile(fromX, fromY, toX, toY) {
    return this.createAnimation(ANIMATION_TYPES.ARROW_PROJECTILE, {
      fromX,
      fromY,
      toX,
      toY,
      duration: 400,
      length: 20,
      width: 3
    });
  }

  /**
   * Play a crossbow bolt projectile animation
   */
  playBoltProjectile(fromX, fromY, toX, toY) {
    return this.createAnimation(ANIMATION_TYPES.BOLT_PROJECTILE, {
      fromX,
      fromY,
      toX,
      toY,
      duration: 300,
      length: 15,
      width: 2
    });
  }

  /**
   * Determine and play the appropriate weapon attack animation
   * @param {string} attackType - Type of attack ('melee', 'ranged', 'bite', 'claw', 'hammer', 'spear', 'axe', 'dagger', 'punch', 'tail', 'tentacle')
   * @param {Object} attacker - Attacker entity with gridX/gridY
   * @param {Object} target - Target entity with gridX/gridY
   * @param {Object} options - Additional options (weaponName, ammoType)
   */
  playWeaponAttack(attackType, attacker, target, options = {}) {
    const fromX = attacker.gridX;
    const fromY = attacker.gridY;
    const toX = target.gridX;
    const toY = target.gridY;

    switch (attackType) {
      case 'bite':
        return this.playBiteAttack(toX, toY, fromX, fromY);

      case 'spiritualWeapon':
      case 'spiritual-weapon':
      case 'spectralWeapon':
        return this.playSpiritualWeaponStrike(attacker, target, options);

      case 'claw':
      case 'talon':
        return this.playClawSlash(toX, toY, fromX, fromY);

      case 'ranged':
      case 'arrow':
        return this.playArrowProjectile(fromX, fromY, toX, toY);

      case 'bolt':
      case 'crossbow':
        return this.playBoltProjectile(fromX, fromY, toX, toY);

      case 'hammer':
      case 'maul':
      case 'club':
      case 'slam':
      case 'heavy':
        return this.playHeavySlam(toX, toY, fromX, fromY);

      case 'spear':
      case 'pike':
      case 'lance':
      case 'javelin':
      case 'trident':
      case 'thrust':
        return this.playSpearThrust(toX, toY, fromX, fromY);

      case 'axe':
      case 'hatchet':
      case 'battleaxe':
      case 'greataxe':
      case 'chop':
        return this.playAxeChop(toX, toY, fromX, fromY);

      case 'dagger':
      case 'knife':
      case 'shortsword':
      case 'stab':
        return this.playDaggerStab(toX, toY, fromX, fromY);

      case 'punch':
      case 'unarmed':
      case 'fist':
      case 'kick':
      case 'strike':
        return this.playPunchStrike(toX, toY, fromX, fromY);

      case 'tail':
      case 'tailsweep':
        return this.playTailSweep(toX, toY, fromX, fromY);

      case 'tentacle':
      case 'tendril':
        return this.playTentacleSlam(toX, toY, fromX, fromY);

      case 'melee':
      case 'slash':
      case 'sword':
      case 'longsword':
      case 'greatsword':
      case 'rapier':
      case 'scimitar':
      default:
        return this.playMeleeSlash(toX, toY, fromX, fromY);
    }
  }

  playFloatingText(x, y, text, color = '#ffffff') {
    return this.createAnimation(ANIMATION_TYPES.FLOATING_TEXT, {
      x,
      y,
      text,
      color,
      duration: 4800,
      riseDistance: 1.15
    });
  }

  playHitImpact(x, y, hitEffectType = 'flash', fromX = null, fromY = null) {
    const impactAnim = this.createAnimation(ANIMATION_TYPES.HIT_IMPACT, {
      x,
      y,
      duration: 300,
      size: 25
    });

    switch (hitEffectType) {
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
      if (anim.params?.sustained) {
        return true;
      }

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
      const duration = anim.params.loopDuration || anim.params.duration || 1000;
      const elapsed = currentTime - anim.startTime;
      const progress = anim.params?.sustained
        ? ((elapsed % duration) / duration)
        : elapsed / duration;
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
