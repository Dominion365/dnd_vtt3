export const STATUS_EFFECTS = {
  STUNNED: 'stunned',
  BLEEDING: 'bleeding',
  POISONED: 'poisoned',
  BURNING: 'burning',
  DEFENDED: 'defended',
  DODGING: 'dodging',
  INSPIRED: 'inspired',
  WEAKENED: 'weakened',
  ARMOR_BOOST: 'armor_boost',
  DAMAGE_BOOST: 'damage_boost'
};

export class StatusEffect {
  constructor(type, duration, strength = 1, source = null) {
    this.type = type;
    this.duration = duration;
    this.strength = strength;
    this.source = source;
    this.appliedAt = Date.now();
  }

  tick() {
    this.duration--;
    return this.duration > 0;
  }

  isExpired() {
    return this.duration <= 0;
  }
}

export class StatusEffectSystem {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
  }

  applyStatusEffect(entity, effectType, duration, strength = 1, source = null) {
    const effect = new StatusEffect(effectType, duration, strength, source);
    
    this.dispatch({
      type: 'ADD_STATUS_EFFECT',
      payload: {
        entityId: entity.id,
        effect,
        isPlayer: entity.isPlayer
      }
    });

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        entity: entity.role || entity.name,
        action: 'status_effect_applied',
        effectType,
        duration
      }
    });

    console.log(`[Status] Applied ${effectType} to ${entity.role || entity.name} for ${duration} turns`);

    return effect;
  }

  removeStatusEffect(entity, effectType) {
    this.dispatch({
      type: 'REMOVE_STATUS_EFFECT',
      payload: {
        entityId: entity.id,
        effectType,
        isPlayer: entity.isPlayer
      }
    });

    console.log(`[Status] Removed ${effectType} from ${entity.role || entity.name}`);
  }

  processStartOfTurnEffects(entity) {
    if (!entity.statusEffects || entity.statusEffects.length === 0) {
      return;
    }

    entity.statusEffects.forEach(effect => {
      switch (effect.type) {
        case STATUS_EFFECTS.BLEEDING:
          this.applyBleedingDamage(entity, effect);
          break;
        
        case STATUS_EFFECTS.POISONED:
          this.applyPoisonDamage(entity, effect);
          break;
        
        case STATUS_EFFECTS.BURNING:
          this.applyBurningDamage(entity, effect);
          break;
        
        case STATUS_EFFECTS.INSPIRED:
          console.log(`[Status] ${entity.role || entity.name} is inspired (+${effect.strength} to rolls)`);
          break;
        
        case STATUS_EFFECTS.WEAKENED:
          console.log(`[Status] ${entity.role || entity.name} is weakened (-${effect.strength} to rolls)`);
          break;
      }
    });
  }

  processEndOfTurnEffects(entity) {
    if (!entity.statusEffects || entity.statusEffects.length === 0) {
      return;
    }

    const expiredEffects = [];

    entity.statusEffects.forEach(effect => {
      const stillActive = effect.tick();
      
      if (!stillActive) {
        expiredEffects.push(effect.type);
      }
    });

    expiredEffects.forEach(effectType => {
      this.removeStatusEffect(entity, effectType);
    });
  }

  applyBleedingDamage(entity, effect) {
    const damage = Math.max(1, effect.strength);
    
    this.dispatch({
      type: 'UPDATE_HP',
      payload: {
        entityId: entity.id,
        newHp: Math.max(0, entity.hp - damage),
        damage,
        damageType: 'bleeding',
        isPlayer: entity.isPlayer
      }
    });

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        entity: entity.role || entity.name,
        action: 'bleeding_damage',
        damage
      }
    });

    console.log(`[Status] ${entity.role || entity.name} takes ${damage} bleeding damage`);
  }

  applyPoisonDamage(entity, effect) {
    const damage = Math.max(1, Math.floor(effect.strength * 1.5));
    
    this.dispatch({
      type: 'UPDATE_HP',
      payload: {
        entityId: entity.id,
        newHp: Math.max(0, entity.hp - damage),
        damage,
        damageType: 'poison',
        isPlayer: entity.isPlayer
      }
    });

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        entity: entity.role || entity.name,
        action: 'poison_damage',
        damage
      }
    });

    console.log(`[Status] ${entity.role || entity.name} takes ${damage} poison damage`);
  }

  applyBurningDamage(entity, effect) {
    const damage = Math.max(2, effect.strength * 2);
    
    this.dispatch({
      type: 'UPDATE_HP',
      payload: {
        entityId: entity.id,
        newHp: Math.max(0, entity.hp - damage),
        damage,
        damageType: 'burning',
        isPlayer: entity.isPlayer
      }
    });

    this.dispatch({
      type: 'COMBAT_LOG',
      payload: {
        entity: entity.role || entity.name,
        action: 'burning_damage',
        damage
      }
    });

    console.log(`[Status] ${entity.role || entity.name} takes ${damage} burning damage`);
  }

  hasStatusEffect(entity, effectType) {
    if (!entity.statusEffects) return false;
    return entity.statusEffects.some(effect => effect.type === effectType);
  }

  getStatusEffect(entity, effectType) {
    if (!entity.statusEffects) return null;
    return entity.statusEffects.find(effect => effect.type === effectType);
  }

  modifyAttackRoll(entity, baseRoll) {
    if (!entity.statusEffects) return baseRoll;

    let modifiedRoll = baseRoll;

    entity.statusEffects.forEach(effect => {
      switch (effect.type) {
        case STATUS_EFFECTS.INSPIRED:
          modifiedRoll += effect.strength;
          break;
        
        case STATUS_EFFECTS.WEAKENED:
          modifiedRoll -= effect.strength;
          break;
        
        case STATUS_EFFECTS.DAMAGE_BOOST:
          modifiedRoll += Math.floor(effect.strength * 1.5);
          break;
      }
    });

    return Math.max(1, modifiedRoll);
  }

  modifyDamage(entity, baseDamage) {
    if (!entity.statusEffects) return baseDamage;

    let modifiedDamage = baseDamage;

    entity.statusEffects.forEach(effect => {
      switch (effect.type) {
        case STATUS_EFFECTS.DAMAGE_BOOST:
          modifiedDamage += effect.strength;
          break;
        
        case STATUS_EFFECTS.WEAKENED:
          modifiedDamage = Math.floor(modifiedDamage * 0.75);
          break;
      }
    });

    return Math.max(1, modifiedDamage);
  }

  modifyDefenseRoll(entity, baseRoll) {
    if (!entity.statusEffects) return baseRoll;

    let modifiedRoll = baseRoll;

    entity.statusEffects.forEach(effect => {
      switch (effect.type) {
        case STATUS_EFFECTS.DEFENDED:
          modifiedRoll += effect.strength * 2;
          break;
        
        case STATUS_EFFECTS.DODGING:
          modifiedRoll += effect.strength * 3;
          break;
        
        case STATUS_EFFECTS.STUNNED:
          modifiedRoll = Math.floor(modifiedRoll * 0.5);
          break;
      }
    });

    return Math.max(0, modifiedRoll);
  }

  canAct(entity) {
    if (!entity.statusEffects) return true;
    
    return !this.hasStatusEffect(entity, STATUS_EFFECTS.STUNNED);
  }

  clearAllStatusEffects(entity) {
    this.dispatch({
      type: 'CLEAR_STATUS_EFFECTS',
      payload: {
        entityId: entity.id,
        isPlayer: entity.isPlayer
      }
    });

    console.log(`[Status] Cleared all status effects from ${entity.role || entity.name}`);
  }

  getStatusEffectDescription(effectType) {
    const descriptions = {
      [STATUS_EFFECTS.STUNNED]: 'Cannot act this turn',
      [STATUS_EFFECTS.BLEEDING]: 'Takes damage at start of turn',
      [STATUS_EFFECTS.POISONED]: 'Takes increased damage over time',
      [STATUS_EFFECTS.BURNING]: 'Takes fire damage each turn',
      [STATUS_EFFECTS.DEFENDED]: 'Increased defense against attacks',
      [STATUS_EFFECTS.DODGING]: 'Greatly increased evasion',
      [STATUS_EFFECTS.INSPIRED]: 'Bonus to all rolls',
      [STATUS_EFFECTS.WEAKENED]: 'Reduced damage and rolls',
      [STATUS_EFFECTS.ARMOR_BOOST]: 'Temporary armor increase',
      [STATUS_EFFECTS.DAMAGE_BOOST]: 'Increased damage dealt'
    };

    return descriptions[effectType] || 'Unknown effect';
  }
}

export function createStatusEffectSystem(gameState, dispatch) {
  return new StatusEffectSystem(gameState, dispatch);
}