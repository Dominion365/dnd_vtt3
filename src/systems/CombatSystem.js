import { rollDice, getSkillDiceNotation, checkSuccess } from '../utils/dice';
import sfxManager from '../utils/sfxManager';
import { AnimationManager } from './AnimationManager';

export const SUCCESS_THRESHOLD = 9; // Design doc specifies 9 or higher
export const BASE_MOVEMENT_RANGE = 4;
export const GRENADE_RANGE = 6;
export const GRENADE_AOE_SIZE = 3; // 3x3 area

export const COMBAT_ACTIONS = {
  MOVE: 'move',
  STRIKE: 'strike',
  SHOOT: 'shoot',
  THROW_GRENADE: 'throw_grenade',
  RELOAD: 'reload',
  REST: 'rest',
  USE_SKILL: 'use_skill',
  INTERACT: 'interact'
};

export const COVER_TYPES = {
  NONE: 'none',
  HALF: 'half',
  FULL: 'full'
};

export const TERRAIN_TYPES = {
  NORMAL: 'normal',
  HIGH_GROUND: 'high_ground',
  LOW_GROUND: 'low_ground',
  COVER: 'cover'
};

export const DAMAGE_TYPES = {
  PHYSICAL: 'physical',
  ENERGY: 'energy',
  EXPLOSIVE: 'explosive'
};

export class CombatSystem {
  constructor(gameState, dispatch, animationManager = null) {
    this.gameState = gameState;
    this.dispatch = dispatch;
    this.animationManager = animationManager || new AnimationManager();
  }

  calculateDistance(entity1, entity2) {
    // Use Chebyshev distance for grid-based range calculations
    // In D&D 5e, diagonal adjacent squares are still 5ft away (1 square)
    const dx = Math.abs(entity1.gridX - entity2.gridX);
    const dy = Math.abs(entity1.gridY - entity2.gridY);
    return Math.max(dx, dy);
  }

  isInRange(attacker, target, range) {
    const distance = this.calculateDistance(attacker, target);
    return distance <= range;
  }

  async performStrike(attacker, target) {
    console.log(`[Combat] ${attacker.role || attacker.name} strikes ${target.role || target.name}`);

    if (!this.isInRange(attacker, target, 1.5)) {
      return {
        success: false,
        message: 'Target out of range for melee attack',
        hits: 0,
        damage: 0
      };
    }

    const meleeNotation = getSkillDiceNotation(attacker, 'melee');
    const meleeRoll = rollDice(meleeNotation);
    
    sfxManager.playDice(meleeNotation);

    // Always play sword slash animation
    if (this.animationManager) {
      this.animationManager.playSwordSlash(attacker.gridX, attacker.gridY, target.gridX, target.gridY);
    }

    const hits = meleeRoll.rolls.filter(roll => roll >= SUCCESS_THRESHOLD).length;

    if (hits > 0) {
      // Get equipped weapon damage or use base damage
      const equippedWeapon = attacker.inventory?.equipped?.main_hand;
      const baseDamage = equippedWeapon?.damage || attacker.attackDamage || 1;
      const totalDamage = baseDamage * hits;

      this.playCombatSound('melee', attacker);

      // Play hit impact animation on successful hit
      if (this.animationManager) {
        const hitEffect = this.gameState.settings?.hitEffect || 'flash';
        this.animationManager.playHitImpact(target.gridX, target.gridY, hitEffect, attacker.gridX, attacker.gridY);
      }

      this.applyDamage(target, totalDamage);

      this.dispatch({
        type: 'COMBAT_LOG',
        payload: {
          attacker: attacker.role || attacker.name,
          target: target.role || target.name,
          action: 'strike',
          hits: hits,
          damage: totalDamage
        }
      });

      // Send detailed chat message
      const rollTotal = meleeRoll.total;
      const rollBase = meleeRoll.rolls.reduce((a, b) => a + b, 0);
      const rollBonus = meleeRoll.modifier;

      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: attacker.role || attacker.name,
          content: `Attacks ${target.role || target.name} with melee: [${rollBase}] ${rollBonus >= 0 ? '+' : ''}${rollBonus} = ${rollTotal}. HIT! Dealt ${totalDamage} damage.`,
          type: 'system',
          timestamp: Date.now()
        }
      });

      // Dispatch descriptive dice roll log
      this.dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          id: `roll-${Date.now()}-${Math.random()}`,
          user: attacker.name || attacker.role,
          character: attacker,
          purpose: `Melee Attack vs ${target.name || target.role}`,
          rollType: 'attack',
          target: target.name || target.role,
          dieType: meleeRoll.parsed?.dice || '2d12',
          notation: meleeNotation,
          modifier: meleeRoll.modifier || 0,
          result: meleeRoll,
          total: meleeRoll.total,
          timestamp: Date.now()
        }
      });

      return {
        success: true,
        hits: hits,
        meleeRoll,
        damage: totalDamage,
        message: `${hits} hit${hits > 1 ? 's' : ''}! Dealt ${totalDamage} damage`
      };
    } else {
      this.dispatch({
        type: 'COMBAT_LOG',
        payload: {
          attacker: attacker.role || attacker.name,
          target: target.role || target.name,
          action: 'strike',
          hits: 0,
          damage: 0
        }
      });

      // Send detailed chat message
      const rollTotal = meleeRoll.total;
      const rollBase = meleeRoll.rolls.reduce((a, b) => a + b, 0);
      const rollBonus = meleeRoll.modifier;

      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: attacker.role || attacker.name,
          content: `Attacks ${target.role || target.name} with melee: [${rollBase}] ${rollBonus >= 0 ? '+' : ''}${rollBonus} = ${rollTotal}. MISS!`,
          type: 'system',
          timestamp: Date.now()
        }
      });

      // Dispatch descriptive dice roll log
      this.dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          id: `roll-${Date.now()}-${Math.random()}`,
          user: attacker.name || attacker.role,
          character: attacker,
          purpose: `Melee Attack vs ${target.name || target.role}`,
          rollType: 'attack',
          target: target.name || target.role,
          dieType: meleeRoll.parsed?.dice || '2d12',
          notation: meleeNotation,
          modifier: meleeRoll.modifier || 0,
          result: meleeRoll,
          total: meleeRoll.total,
          timestamp: Date.now()
        }
      });

      return {
        success: true,
        hits: 0,
        meleeRoll,
        damage: 0,
        message: 'Miss!'
      };
    }
  }

  async performMove(entity, targetX, targetY, extendedMovement = false) {
    console.log(`[Combat] ${entity.role || entity.name} moves to (${targetX}, ${targetY})`);

    const distance = this.calculateDistance(
      { gridX: entity.gridX, gridY: entity.gridY },
      { gridX: targetX, gridY: targetY }
    );

    let maxMovement = BASE_MOVEMENT_RANGE;

    // Extended movement with Agility test
    if (extendedMovement && entity.sp > 0) {
      const agilityNotation = getSkillDiceNotation(entity, 'agility');
      const agilityRoll = rollDice(agilityNotation);
      
      sfxManager.playDice(agilityNotation);

      const successes = agilityRoll.rolls.filter(roll => roll >= SUCCESS_THRESHOLD).length;
      const extraSquares = successes * 2;
      maxMovement += extraSquares;

      // Spend 1 SP for extended movement roll
      this.dispatch({
        type: 'UPDATE_SP',
        payload: {
          entityId: entity.id,
          newSp: entity.sp - 1,
          isPlayer: entity.isPlayer
        }
      });

      console.log(`[Combat] Extended movement: ${successes} successes, +${extraSquares} squares`);
    }

    if (distance > maxMovement) {
      return {
        success: false,
        message: `Target too far. Can move ${maxMovement} squares, target is ${Math.ceil(distance)} squares away`,
        distance,
        maxMovement
      };
    }

    this.dispatch({
      type: 'MOVE_ENTITY',
      payload: {
        entityId: entity.id,
        gridX: targetX,
        gridY: targetY,
        isPlayer: entity.isPlayer
      }
    });

    return {
      success: true,
      distance,
      maxMovement,
      message: `Moved ${Math.ceil(distance)} squares`
    };
  }

  async performShoot(attacker, target, maxRange = 6, coverModifier = 0, terrainModifier = 0) {
    console.log(`[Combat] ${attacker.role || attacker.name} shoots ${target.role || target.name}`);

    const distance = this.calculateDistance(attacker, target);
    
    if (distance > maxRange) {
      return {
        success: false,
        message: 'Target out of range',
        hits: 0,
        damage: 0
      };
    }

    // Calculate cover and terrain modifiers
    const targetCover = this.getCoverStatus(target);
    const attackerTerrain = this.getTerrainStatus(attacker);
    const targetTerrain = this.getTerrainStatus(target);

    let diceModifier = 0;

    // Cover penalty: -1 die when target is in cover
    if (targetCover !== COVER_TYPES.NONE) {
      diceModifier -= 1;
    }

    // High ground bonus: +1 die when attacking from high ground to low ground
    if (attackerTerrain === TERRAIN_TYPES.HIGH_GROUND &&
        targetTerrain === TERRAIN_TYPES.LOW_GROUND) {
      diceModifier += 1;
      // High ground cancels cover bonus for low ground targets
      if (targetCover !== COVER_TYPES.NONE) {
        diceModifier += 1; // Cancels the -1 from cover
      }
    }

    const aimNotation = getSkillDiceNotation(attacker, 'ranged', diceModifier);
    const aimRoll = rollDice(aimNotation);
    
    sfxManager.playDice(aimNotation);

    // Always play gunfire animation with weapon type
    if (this.animationManager) {
      const equippedWeapon = attacker.inventory?.equipped?.main_hand;
      const weaponType = equippedWeapon?.weaponType?.toLowerCase() || 'rifle';
      this.animationManager.playGunfire(attacker.gridX, attacker.gridY, target.gridX, target.gridY, weaponType);
    }

    const hits = aimRoll.rolls.filter(roll => roll >= SUCCESS_THRESHOLD).length;

    if (hits > 0) {
      // Get equipped weapon damage or use base damage
      const equippedWeapon = attacker.inventory?.equipped?.main_hand;
      let baseDamage = equippedWeapon?.damage || attacker.attackDamage || 2;
      let totalDamage = baseDamage * hits;

      // Cover reduces damage by 1
      if (targetCover !== COVER_TYPES.NONE) {
        totalDamage = Math.max(1, totalDamage - 1);
      }

      this.playCombatSound('ranged', attacker);

      // Play hit impact animation on successful hit
      if (this.animationManager) {
        const hitEffect = this.gameState.settings?.hitEffect || 'flash';
        this.animationManager.playHitImpact(target.gridX, target.gridY, hitEffect, attacker.gridX, attacker.gridY);
      }

      this.applyDamage(target, totalDamage);

      this.dispatch({
        type: 'COMBAT_LOG',
        payload: {
          attacker: attacker.role || attacker.name,
          target: target.role || target.name,
          action: 'shoot',
          hits: hits,
          damage: totalDamage,
          distance
        }
      });

      // Send detailed chat message
      const rollTotal = aimRoll.total;
      const rollBase = aimRoll.rolls.reduce((a, b) => a + b, 0);
      const rollBonus = aimRoll.modifier;

      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: attacker.role || attacker.name,
          content: `Shoots at ${target.role || target.name}: [${rollBase}] ${rollBonus >= 0 ? '+' : ''}${rollBonus} = ${rollTotal}. HIT! Dealt ${totalDamage} damage.`,
          type: 'system',
          timestamp: Date.now()
        }
      });

      // Dispatch descriptive dice roll log
      this.dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          id: `roll-${Date.now()}-${Math.random()}`,
          user: attacker.name || attacker.role,
          character: attacker,
          purpose: `Ranged Attack vs ${target.name || target.role}`,
          rollType: 'attack',
          target: target.name || target.role,
          dieType: aimRoll.parsed?.dice || '2d12',
          notation: aimNotation,
          modifier: aimRoll.modifier || 0,
          result: aimRoll,
          total: aimRoll.total,
          timestamp: Date.now()
        }
      });

      return {
        success: true,
        hits: hits,
        aimRoll,
        damage: totalDamage,
        distance,
        message: `${hits} hit${hits > 1 ? 's' : ''}! Dealt ${totalDamage} damage`
      };
    } else {
      this.dispatch({
        type: 'COMBAT_LOG',
        payload: {
          attacker: attacker.role || attacker.name,
          target: target.role || target.name,
          action: 'shoot',
          hits: 0,
          damage: 0,
          distance
        }
      });

      // Send detailed chat message
      const rollTotal = aimRoll.total;
      const rollBase = aimRoll.rolls.reduce((a, b) => a + b, 0);
      const rollBonus = aimRoll.modifier;

      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: attacker.role || attacker.name,
          content: `Shoots at ${target.role || target.name}: [${rollBase}] ${rollBonus >= 0 ? '+' : ''}${rollBonus} = ${rollTotal}. MISS!`,
          type: 'system',
          timestamp: Date.now()
        }
      });

      // Dispatch descriptive dice roll log
      this.dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          id: `roll-${Date.now()}-${Math.random()}`,
          user: attacker.name || attacker.role,
          character: attacker,
          purpose: `Ranged Attack vs ${target.name || target.role}`,
          rollType: 'attack',
          target: target.name || target.role,
          dieType: aimRoll.parsed?.dice || '2d12',
          notation: aimNotation,
          modifier: aimRoll.modifier || 0,
          result: aimRoll,
          total: aimRoll.total,
          timestamp: Date.now()
        }
      });

      return {
        success: true,
        hits: 0,
        aimRoll,
        damage: 0,
        distance,
        message: 'Miss!'
      };
    }
  }

  async performRest(entity) {
    console.log(`[Combat] ${entity.role || entity.name} rests`);

    const survivalNotation = getSkillDiceNotation(entity, 'survival');
    const survivalRoll = rollDice(survivalNotation);
    
    sfxManager.playDice(survivalNotation);

    const successes = survivalRoll.rolls.filter(roll => roll >= SUCCESS_THRESHOLD).length;
    const baseGain = 1;
    const totalGain = baseGain + successes;

    const isSPFull = entity.sp >= entity.maxSp;

    if (isSPFull) {
      this.applyHealing(entity, totalGain);
      
      this.dispatch({
        type: 'COMBAT_LOG',
        payload: {
          entity: entity.role || entity.name,
          action: 'rest_heal',
          healing: totalGain,
          successes
        }
      });

      return {
        success: true,
        survivalRoll,
        successes,
        healing: totalGain,
        message: `Rested and gained ${totalGain} HP`
      };
    } else {
      this.dispatch({
        type: 'UPDATE_SP',
        payload: {
          entityId: entity.id,
          newSp: Math.min(entity.maxSp, entity.sp + totalGain),
          spGain: totalGain,
          isPlayer: entity.isPlayer
        }
      });

      this.dispatch({
        type: 'COMBAT_LOG',
        payload: {
          entity: entity.role || entity.name,
          action: 'rest',
          spGain: totalGain,
          successes
        }
      });

      return {
        success: true,
        survivalRoll,
        successes,
        spGain: totalGain,
        message: `Rested and gained ${totalGain} SP`
      };
    }
  }

  applyDamage(target, damage) {
    // Handle both hp and hitPoints.current formats
    const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
    const newHp = Math.max(0, currentHp - damage);
    
    this.dispatch({
      type: 'UPDATE_HP',
      payload: {
        entityId: target.id,
        newHp,
        damage,
        isPlayer: target.isPlayer
      }
    });

    if (newHp === 0) {
      this.handleDeath(target);
    }

    return newHp;
  }

  applyHealing(target, healAmount) {
    // Handle both hp/maxHp and hitPoints formats
    const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
    const maxHp = target.maxHp ?? target.hitPoints?.max ?? currentHp;
    const newHp = Math.min(maxHp, currentHp + healAmount);
    
    this.dispatch({
      type: 'UPDATE_HP',
      payload: {
        entityId: target.id,
        newHp,
        healing: healAmount,
        isPlayer: target.isPlayer
      }
    });

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        target: target.role || target.name,
        action: 'heal',
        healing: healAmount
      }
    });

    return newHp;
  }

  handleDeath(entity) {
    console.log(`[Combat] ${entity.role || entity.name} has been defeated`);
    
    this.dispatch({
      type: 'ENTITY_DEFEATED',
      payload: {
        entityId: entity.id,
        isPlayer: entity.isPlayer,
        name: entity.role || entity.name
      }
    });

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        entity: entity.role || entity.name,
        action: 'defeated'
      }
    });
  }

  async performThrowGrenade(attacker, targetX, targetY) {
    console.log(`[Combat] ${attacker.role || attacker.name} throws grenade at (${targetX}, ${targetY})`);

    const distance = this.calculateDistance(
      attacker,
      { gridX: targetX, gridY: targetY }
    );

    if (distance > GRENADE_RANGE) {
      return {
        success: false,
        message: `Target out of grenade range (max ${GRENADE_RANGE} squares)`,
        distance
      };
    }

    const aimNotation = getSkillDiceNotation(attacker, 'ranged');
    const aimRoll = rollDice(aimNotation);
    
    sfxManager.playDice(aimNotation);

    const hits = aimRoll.rolls.filter(roll => roll >= SUCCESS_THRESHOLD).length;

    let finalTargetX = targetX;
    let finalTargetY = targetY;

    if (hits === 0) {
      const scatterDistance = Math.floor(Math.random() * 2) + 1;
      const scatterAngle = Math.random() * Math.PI * 2;
      finalTargetX = Math.round(targetX + Math.cos(scatterAngle) * scatterDistance);
      finalTargetY = Math.round(targetY + Math.sin(scatterAngle) * scatterDistance);
      console.log(`[Combat] Grenade scattered to (${finalTargetX}, ${finalTargetY})`);
    }

    const equippedGrenade = attacker.inventory?.equipped?.grenade;
    const baseDamage = equippedGrenade?.damage || 5;

    this.playCombatSound('explosive', attacker);

    const affectedTargets = this.getEntitiesInArea(finalTargetX, finalTargetY, GRENADE_AOE_SIZE);
    const results = [];

    for (const affectedEntity of affectedTargets) {
      const speedNotation = getSkillDiceNotation(affectedEntity, 'agility');
      const speedRoll = rollDice(speedNotation);
      const speedSuccesses = speedRoll.rolls.filter(roll => roll >= SUCCESS_THRESHOLD).length;

      let finalDamage = baseDamage;
      let evaded = false;

      const distanceFromCenter = this.calculateDistance(
        { gridX: finalTargetX, gridY: finalTargetY },
        affectedEntity
      );

      const isCenter = distanceFromCenter < 1;
      
      if (!isCenter) {
        finalDamage = Math.floor(baseDamage * 0.5);
      }

      if (speedSuccesses > 0) {
        if (speedSuccesses >= Math.ceil(distanceFromCenter) + 1) {
          evaded = true;
          finalDamage = 0;
        } else if (!isCenter && speedSuccesses >= 1) {
          evaded = true;
          finalDamage = 0;
        } else if (isCenter && speedSuccesses >= 1) {
          finalDamage = Math.floor(baseDamage * 0.5);
        }
      }

      if (finalDamage > 0) {
        this.applyDamage(affectedEntity, finalDamage);
      }

      results.push({
        target: affectedEntity,
        damage: finalDamage,
        evaded,
        speedSuccesses,
        isCenter
      });
    }

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        attacker: attacker.role || attacker.name,
        action: 'throw_grenade',
        targetX: finalTargetX,
        targetY: finalTargetY,
        scattered: hits === 0,
        targets: results.length,
        baseDamage
      }
    });

    return {
      success: true,
      aimRoll,
      hits,
      scattered: hits === 0,
      targetX: finalTargetX,
      targetY: finalTargetY,
      baseDamage,
      affectedTargets: results,
      message: hits > 0 ? 'Grenade hit target!' : 'Grenade scattered!'
    };
  }

  async performReload(entity) {
    console.log(`[Combat] ${entity.role || entity.name} reloads weapon`);

    const equippedWeapon = entity.inventory?.equipped?.main_hand;
    
    if (!equippedWeapon) {
      return {
        success: false,
        message: 'No weapon equipped'
      };
    }

    if (!equippedWeapon.needsReload) {
      return {
        success: false,
        message: 'Weapon does not need reloading'
      };
    }

    const weaponType = equippedWeapon.type || 'pistol';
    const reloadSounds = {
      pistol: ['/assets/sfx/combat/reload_pistol/reload_pistol1.mp3', '/assets/sfx/combat/reload_pistol/reload_pistol2.mp3'],
      rifle: ['/assets/sfx/combat/reload_rifle/mag_reload.mp3', '/assets/sfx/combat/reload_rifle/mag_reload2.mp3'],
      shotgun: ['/assets/sfx/combat/reload_shotgun/shotgun_reload.mp3', '/assets/sfx/combat/reload_shotgun/shotgun_reload2.mp3']
    };

    const sounds = reloadSounds[weaponType] || reloadSounds.pistol;
    const randomSound = sounds[Math.floor(Math.random() * sounds.length)];
    sfxManager.play(randomSound);

    this.dispatch({
      type: 'RELOAD_WEAPON',
      payload: {
        entityId: entity.id,
        isPlayer: entity.isPlayer
      }
    });

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        entity: entity.role || entity.name,
        action: 'reload',
        weapon: equippedWeapon.name
      }
    });

    return {
      success: true,
      message: `Reloaded ${equippedWeapon.name}`
    };
  }

  async performInteract(entity, targetX, targetY, interactionType = 'generic') {
    console.log(`[Combat] ${entity.role || entity.name} interacts at (${targetX}, ${targetY})`);

    const distance = this.calculateDistance(
      entity,
      { gridX: targetX, gridY: targetY }
    );

    if (distance > 1.5) {
      return {
        success: false,
        message: 'Too far to interact. Must be adjacent.',
        distance
      };
    }

    let skillCheck = null;
    let success = true;

    if (interactionType === 'hack') {
      const techNotation = getSkillDiceNotation(entity, 'tech');
      skillCheck = rollDice(techNotation);
      sfxManager.playDice(techNotation);
      success = skillCheck.rolls.some(roll => roll >= SUCCESS_THRESHOLD);
    }

    this.dispatch({
      type: 'INTERACT',
      payload: {
        entityId: entity.id,
        targetX,
        targetY,
        interactionType,
        success,
        isPlayer: entity.isPlayer
      }
    });

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        entity: entity.role || entity.name,
        action: 'interact',
        interactionType,
        success
      }
    });

    return {
      success,
      skillCheck,
      interactionType,
      message: success ? 'Interaction successful' : 'Interaction failed'
    };
  }

  getCoverStatus(entity) {
    return entity.cover || COVER_TYPES.NONE;
  }

  getTerrainStatus(entity) {
    return entity.terrain || TERRAIN_TYPES.NORMAL;
  }

  getEntitiesInArea(centerX, centerY, size) {
    const entities = [...this.gameState.characters, ...this.gameState.enemies];
    const halfSize = Math.floor(size / 2);
    
    return entities.filter(entity => {
      // Handle both hp and hitPoints.current formats
      const currentHp = entity.hp ?? entity.hitPoints?.current ?? 0;
      if (currentHp <= 0) return false;
      
      const inRangeX = entity.gridX >= centerX - halfSize && entity.gridX <= centerX + halfSize;
      const inRangeY = entity.gridY >= centerY - halfSize && entity.gridY <= centerY + halfSize;
      
      return inRangeX && inRangeY;
    });
  }

  async performExplosiveAttack(attacker, target, radius = 2, explosiveDamage = 5) {
    console.log(`[Combat] ${attacker.role || attacker.name} performs explosive attack`);

    const attackNotation = getSkillDiceNotation(attacker, 'ranged');
    const attackRoll = rollDice(attackNotation);
    
    sfxManager.playDice(attackNotation);

    // Use fixed explosive damage (from grenade or weapon)
    const equippedGrenade = attacker.inventory?.equipped?.grenade;
    const baseDamage = equippedGrenade?.damage || explosiveDamage;
    
    this.playCombatSound('explosive', attacker);

    const affectedTargets = this.getEntitiesInRadius(target.gridX, target.gridY, radius);

    const results = [];

    for (const affectedTarget of affectedTargets) {
      const distance = this.calculateDistance(target, affectedTarget);
      const damageMultiplier = 1 - (distance / radius) * 0.5;
      const finalDamage = Math.max(1, Math.floor(baseDamage * damageMultiplier));

      this.applyDamage(affectedTarget, finalDamage);

      results.push({
        target: affectedTarget,
        damage: finalDamage
      });
    }

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        attacker: attacker.role || attacker.name,
        action: 'explosive_attack',
        targets: results.length,
        baseDamage: baseDamage
      }
    });

    return {
      success: true,
      attackRoll,
      baseDamage: baseDamage,
      affectedTargets: results
    };
  }

  getEntitiesInRadius(centerX, centerY, radius) {
    const entities = [...this.gameState.characters, ...this.gameState.enemies];
    
    return entities.filter(entity => {
      // Handle both hp and hitPoints.current formats
      const currentHp = entity.hp ?? entity.hitPoints?.current ?? 0;
      if (currentHp <= 0) return false;
      const distance = Math.sqrt(
        Math.pow(entity.gridX - centerX, 2) + 
        Math.pow(entity.gridY - centerY, 2)
      );
      return distance <= radius;
    });
  }

  calculateCriticalHit(attacker, baseDamage) {
    const critChance = 0.1;
    const isCrit = Math.random() < critChance;

    if (isCrit) {
      const critMultiplier = 1.5;
      const critDamage = Math.floor(baseDamage * critMultiplier);
      
      this.dispatch({
        type: 'COMBAT_LOG',
        payload: {
          attacker: attacker.role || attacker.name,
          action: 'critical_hit',
          damage: critDamage
        }
      });

      return { isCrit: true, damage: critDamage };
    }

    return { isCrit: false, damage: baseDamage };
  }

  playCombatSound(combatType, attacker) {
    const soundMappings = {
      melee: [
        '/assets/sfx/combat/punches/punch-1.mp3',
        '/assets/sfx/combat/punches/punch-2.mp3',
        '/assets/sfx/combat/punches/hard-punch.mp3'
      ],
      ranged: [
        '/assets/sfx/combat/single_rifle/rifle_fire.mp3',
        '/assets/sfx/combat/single_rifle/rifle_fire2.mp3',
        '/assets/sfx/combat/smg/smg_fire1.mp3'
      ],
      explosive: [
        '/assets/sfx/combat/explosions/explosion_1.mp3',
        '/assets/sfx/combat/explosions/explosion_2.mp3',
        '/assets/sfx/combat/explosions/explosion_3.mp3'
      ]
    };

    const sounds = soundMappings[combatType] || soundMappings.melee;
    const randomSound = sounds[Math.floor(Math.random() * sounds.length)];
    
    sfxManager.play(randomSound);
  }

  getEntityById(entityId) {
    const allEntities = [...this.gameState.characters, ...this.gameState.enemies];
    return allEntities.find(e => e.id === entityId);
  }

  canAttack(attacker, target, attackType = 'melee') {
    if (!attacker || !target) return false;
    // Handle both hp and hitPoints.current formats
    const targetHp = target.hp ?? target.hitPoints?.current ?? 0;
    if (targetHp <= 0) return false;

    const maxRange = attackType === 'melee' ? 1.5 : 6;
    return this.isInRange(attacker, target, maxRange);
  }
}

export function createCombatSystem(gameState, dispatch) {
  return new CombatSystem(gameState, dispatch);
}

export function calculateDamage(weaponDamage, bonusDamage = 0) {
  // weaponDamage is now a fixed number, not dice notation
  return Math.max(1, weaponDamage + bonusDamage);
}

export function calculateArmorReduction(armor, damage) {
  const reduction = Math.floor(armor / 2);
  return Math.max(1, damage - reduction);
}
