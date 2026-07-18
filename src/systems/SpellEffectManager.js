/**
 * SpellEffectManager.js
 * 
 * Manages spell effects including buffs, debuffs, healing, and utility spells.
 * Handles effect application, duration tracking, and bonus calculations.
 */

// Effect type constants
export const EFFECT_TYPES = {
  BUFF: 'buff',
  DEBUFF: 'debuff',
  HEALING: 'healing',
  DAMAGE: 'damage',
  UTILITY: 'utility',
  SUMMONING: 'summoning',
  CONTROL: 'control',
  MOVEMENT: 'movement'
};

// Bonus type constants (what the effect modifies)
export const BONUS_TYPES = {
  ATTACK_ROLL: 'attackRoll',
  SAVING_THROW: 'savingThrow',
  ABILITY_CHECK: 'abilityCheck',
  AC: 'ac',
  DAMAGE: 'damage',
  SPEED: 'speed',
  MAX_HP: 'maxHP',
  TEMP_HP: 'tempHP'
};

/**
 * Spell effect definitions for common spells
 * Maps spell names to their effect configurations
 */
export const SPELL_EFFECT_DEFINITIONS = {
  // === BUFF SPELLS ===
  'Bless': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'multi', maxTargets: 3, range: 30, requiresAlly: true },
    concentration: true,
    duration: { rounds: 10 }, // 1 minute = 10 rounds
    bonuses: [
      { type: BONUS_TYPES.ATTACK_ROLL, value: '1d4' },
      { type: BONUS_TYPES.SAVING_THROW, value: '1d4' }
    ],
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Shield of Faith': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'single', range: 60, requiresAlly: true },
    concentration: true,
    duration: { rounds: 100 }, // 10 minutes
    bonuses: [{ type: BONUS_TYPES.AC, value: 2 }]
  },
  
  'Mage Armor': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', requiresAlly: true, noArmor: true },
    concentration: false,
    duration: { hours: 8 },
    effect: { type: 'setAC', baseAC: 13, addDex: true }
  },
  
  'Shield': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'reaction',
    duration: { rounds: 1 },
    bonuses: [{ type: BONUS_TYPES.AC, value: 5 }],
    special: { magicMissileImmunity: true }
  },
  
  'Heroism': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', requiresAlly: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['immuneFrightened'],
    special: { tempHPPerTurn: 'spellcastingMod' },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Aid': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'multi', maxTargets: 3, range: 30, requiresAlly: true },
    concentration: false,
    duration: { hours: 8 },
    effect: { type: 'maxHPIncrease', amount: 5, alsoHeals: true },
    upcasting: { amountPerLevel: 5 }
  },
  
  'Guidance': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', requiresAlly: true },
    concentration: true,
    duration: { rounds: 10 },
    bonuses: [{ type: BONUS_TYPES.ABILITY_CHECK, value: '1d4', uses: 1 }]
  },
  
  'Resistance': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', requiresAlly: true },
    concentration: true,
    duration: { rounds: 10 },
    bonuses: [{ type: BONUS_TYPES.SAVING_THROW, value: '1d4', uses: 1 }]
  },
  
  'Barkskin': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', requiresAlly: true },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'minAC', minimum: 16 }
  },
  
  'Blur': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'disadvantageToHit', requiresSight: true }
  },
  
  'Mirror Image': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    concentration: false,
    duration: { rounds: 10 },
    effect: { type: 'duplicates', count: 3, ac: 10, addDex: true }
  },
  
  'Invisibility': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    concentration: true,
    duration: { hours: 1 },
    conditions: ['invisible'],
    special: { endsOnAttack: true, endsOnCast: true },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Haste': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'single', range: 30, requiresAlly: true },
    concentration: true,
    duration: { rounds: 10 },
    bonuses: [
      { type: BONUS_TYPES.AC, value: 2 },
      { type: BONUS_TYPES.SPEED, value: 'double' }
    ],
    effect: { 
      type: 'haste', 
      advantageDex: true, 
      extraAction: ['attack', 'dash', 'disengage', 'hide', 'useObject'] 
    },
    special: { lethargyOnEnd: true }
  },
  
  // === DEBUFF SPELLS ===
  'Bane': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'multi', maxTargets: 3, range: 30, requiresEnemy: true },
    savingThrow: { type: 'cha', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    bonuses: [
      { type: BONUS_TYPES.ATTACK_ROLL, value: '-1d4' },
      { type: BONUS_TYPES.SAVING_THROW, value: '-1d4' }
    ],
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Hex': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'single', range: 90, requiresEnemy: true },
    concentration: true,
    duration: { hours: 1 },
    bonuses: [{ type: BONUS_TYPES.DAMAGE, value: '1d6', damageType: 'necrotic', onHit: true }],
    effect: { type: 'abilityDisadvantage', ability: 'choice' },
    special: { transferOnKill: true },
    upcasting: { duration: { 3: { hours: 8 }, 5: { hours: 24 } } }
  },
  
  "Hunter's Mark": {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'single', range: 90, requiresEnemy: true },
    concentration: true,
    duration: { hours: 1 },
    bonuses: [{ type: BONUS_TYPES.DAMAGE, value: '1d6', onHit: true }],
    effect: { type: 'tracking', advantage: true },
    special: { transferOnKill: true },
    upcasting: { duration: { 3: { hours: 8 }, 5: { hours: 24 } } }
  },
  
  'Hold Person': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'single', range: 60, creatureType: 'humanoid' },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['paralyzed'],
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Blindness/Deafness': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'single', range: 30 },
    savingThrow: { type: 'con', onSuccess: 'noEffect', repeatEnd: true },
    concentration: false,
    duration: { rounds: 10 },
    conditions: ['blinded'], // or 'deafened' - caster choice
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Faerie Fire': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'aoe', shape: 'cube', size: 20, range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'reveal', outline: true, light: 10, advantageToHit: true, noInvisible: true }
  },
  
  'Slow': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'aoe', shape: 'cube', size: 40, range: 120, maxTargets: 6 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    bonuses: [
      { type: BONUS_TYPES.AC, value: -2 },
      { type: BONUS_TYPES.SPEED, value: 'half' }
    ],
    effect: { type: 'slow', noReactions: true, oneAttackOnly: true, spellDelay: true }
  },
  
  // === HEALING SPELLS ===
  'Cure Wounds': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'touch', requiresAlly: true },
    healing: { dice: '1d8', addModifier: 'spellcasting' },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Healing Word': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'single', range: 60, requiresAlly: true },
    castingTime: 'bonus',
    healing: { dice: '1d4', addModifier: 'spellcasting' },
    upcasting: { dicePerLevel: '1d4' }
  },
  
  'Prayer of Healing': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'multi', maxTargets: 6, range: 30, requiresAlly: true },
    castingTime: '10 minutes',
    healing: { dice: '2d8', addModifier: 'spellcasting' },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Mass Healing Word': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'multi', maxTargets: 6, range: 60, requiresAlly: true },
    castingTime: 'bonus',
    healing: { dice: '1d4', addModifier: 'spellcasting' },
    upcasting: { dicePerLevel: '1d4' }
  },
  
  'Mass Cure Wounds': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'aoe', shape: 'sphere', radius: 30, range: 60, maxTargets: 6, requiresAlly: true },
    healing: { dice: '3d8', addModifier: 'spellcasting' },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  // === UTILITY SPELLS ===
  'Light': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch' },
    duration: { hours: 1 },
    effect: { type: 'light', radius: 20, dimRadius: 40 }
  },
  
  'Detect Magic': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    concentration: true,
    duration: { minutes: 10 },
    ritual: true,
    effect: { type: 'sense', detectMagic: true, range: 30 }
  },
  
  'Misty Step': {
    effectType: EFFECT_TYPES.MOVEMENT,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    effect: { type: 'teleport', distance: 30, mustSee: true }
  },
  
  'Dimension Door': {
    effectType: EFFECT_TYPES.MOVEMENT,
    targeting: { type: 'self' },
    effect: { type: 'teleport', distance: 500, canBringOne: true }
  },
  
  // === SUMMONING SPELLS ===
  'Find Familiar': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'point', range: 10 },
    ritual: true,
    duration: { type: 'untilDispelled' },
    summon: {
      type: 'familiar',
      choices: ['bat', 'cat', 'crab', 'frog', 'hawk', 'lizard', 'octopus', 'owl', 'poisonous snake', 'fish', 'rat', 'raven', 'sea horse', 'spider', 'weasel'],
      telepathy: 100,
      sharesSenses: true,
      canDeliverTouch: true
    }
  },
  
  'Find Steed': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'point', range: 30 },
    duration: { type: 'untilDispelled' },
    summon: {
      type: 'steed',
      choices: ['warhorse', 'pony', 'camel', 'elk', 'mastiff'],
      telepathy: 5280, // 1 mile in feet
      sharesSpells: true
    }
  },
  
  'Conjure Animals': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'point', range: 60 },
    concentration: true,
    duration: { hours: 1 },
    summon: {
      type: 'beast',
      crOptions: [
        { cr: 2, count: 1 },
        { cr: 1, count: 2 },
        { cr: 0.5, count: 4 },
        { cr: 0.25, count: 8 }
      ]
    }
  },
  
  // === DAMAGE CANTRIPS ===
  'Fire Bolt': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 120 },
    spellAttack: true,
    damage: { dice: '1d10', type: 'fire' },
    scaling: { 5: '2d10', 11: '3d10', 17: '4d10' }
  },
  
  'Sacred Flame': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect', noCover: true },
    damage: { dice: '1d8', type: 'radiant' },
    scaling: { 5: '2d8', 11: '3d8', 17: '4d8' }
  },
  
  'Toll the Dead': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    damage: { dice: '1d8', type: 'necrotic', ifDamaged: '1d12' },
    scaling: { 5: '2d8/2d12', 11: '3d8/3d12', 17: '4d8/4d12' }
  },
  
  'Eldritch Blast': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 120 },
    spellAttack: true,
    damage: { dice: '1d10', type: 'force' },
    special: { multipleBeams: true },
    scaling: { 5: { beams: 2 }, 11: { beams: 3 }, 17: { beams: 4 } }
  },
  
  'Chill Touch': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 120 },
    spellAttack: true,
    damage: { dice: '1d8', type: 'necrotic' },
    special: { noHealing: true, undeadDisadvantage: true },
    scaling: { 5: '2d8', 11: '3d8', 17: '4d8' }
  },
  
  'Ray of Frost': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60 },
    spellAttack: true,
    damage: { dice: '1d8', type: 'cold' },
    effect: { type: 'speedReduction', amount: 10 },
    scaling: { 5: '2d8', 11: '3d8', 17: '4d8' }
  },
  
  'Shocking Grasp': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'touch' },
    spellAttack: true,
    damage: { dice: '1d8', type: 'lightning' },
    special: { advantageVsMetal: true, noReactions: true },
    scaling: { 5: '2d8', 11: '3d8', 17: '4d8' }
  },
  
  // === LEVEL 1 DAMAGE SPELLS ===
  'Guiding Bolt': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 120 },
    spellAttack: true,
    damage: { dice: '4d6', type: 'radiant' },
    effect: { type: 'grantAdvantage', duration: 1 },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Inflict Wounds': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'touch' },
    spellAttack: true,
    damage: { dice: '3d10', type: 'necrotic' },
    upcasting: { dicePerLevel: '1d10' }
  },
  
  'Magic Missile': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'multi', maxTargets: 3, range: 120 },
    autoHit: true,
    damage: { dice: '1d4+1', type: 'force', perDart: true },
    special: { darts: 3 },
    upcasting: { dartsPerLevel: 1 }
  },
  
  'Burning Hands': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cone', size: 15 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '3d6', type: 'fire' },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Thunderwave': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cube', size: 15 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '2d8', type: 'thunder' },
    effect: { type: 'push', distance: 10, onFailedSave: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Chromatic Orb': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 90 },
    spellAttack: true,
    damage: { dice: '3d8', type: 'choice' }, // acid, cold, fire, lightning, poison, thunder
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Witch Bolt': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 30 },
    spellAttack: true,
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '1d12', type: 'lightning' },
    special: { sustainedDamage: '1d12' },
    upcasting: { initialDicePerLevel: '1d12' }
  },
  
  // === LEVEL 2 DAMAGE SPELLS ===
  'Scorching Ray': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'multi', maxTargets: 3, range: 120 },
    spellAttack: true,
    damage: { dice: '2d6', type: 'fire', perRay: true },
    special: { rays: 3 },
    upcasting: { raysPerLevel: 1 }
  },
  
  'Shatter': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 10, range: 60 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '3d8', type: 'thunder' },
    special: { extraDamageInorganic: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Spiritual Weapon': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'point', range: 60 },
    castingTime: 'bonus',
    concentration: false,
    duration: { rounds: 10 },
    summon: { type: 'spectralWeapon', moveSpeed: 20 },
    damage: { dice: '1d8', type: 'force', addModifier: 'spellcasting' },
    upcasting: { dicePerTwoLevels: '1d8' }
  },
  
  // === LEVEL 3 DAMAGE SPELLS ===
  'Fireball': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 150 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '8d6', type: 'fire' },
    special: { igniteObjects: true },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Lightning Bolt': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'line', length: 100, width: 5 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '8d6', type: 'lightning' },
    special: { igniteObjects: true },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Spirit Guardians': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'self', aura: { shape: 'sphere', radius: 15 } },
    savingThrow: { type: 'wis', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 100 },
    damage: { dice: '3d8', type: 'radiant', onEnterOrStart: true },
    effect: { type: 'difficultyTerrain', forEnemies: true, speedHalved: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Call Lightning': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cylinder', radius: 5, height: 100, range: 120 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 100 },
    damage: { dice: '3d10', type: 'lightning' },
    special: { repeatAsAction: true, stormyBonus: '1d10' },
    upcasting: { dicePerLevel: '1d10' }
  },
  
  // === LEVEL 4 SPELLS ===
  'Greater Invisibility': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['invisible'],
    special: { doesNotEndOnAttack: true }
  },
  
  'Banishment': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'cha', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['incapacitated', 'banished'],
    effect: { type: 'banish', extraplanar: 'permanent' },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Death Ward': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', requiresAlly: true },
    concentration: false,
    duration: { hours: 8 },
    effect: { type: 'deathWard', uses: 1 },
    special: { preventDeath: true, setTo1HP: true }
  },
  
  'Ice Storm': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cylinder', radius: 20, height: 40, range: 300 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '2d8', type: 'bludgeoning', plus: { dice: '4d6', type: 'cold' } },
    effect: { type: 'difficultTerrain', duration: 1 },
    upcasting: { bludgeoningPerLevel: '1d8' }
  },
  
  // === LEVEL 5 SPELLS ===
  'Hold Monster': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'single', range: 90 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['paralyzed'],
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Flame Strike': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cylinder', radius: 10, height: 40, range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '4d6', type: 'fire', plus: { dice: '4d6', type: 'radiant' } },
    upcasting: { fireDicePerLevel: '1d6' }
  },
  
  'Cone of Cold': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cone', size: 60 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '8d8', type: 'cold' },
    special: { killsCreateIceSculpture: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Cloudkill': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 120 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 100 },
    damage: { dice: '5d8', type: 'poison', onEnterOrStart: true },
    effect: { type: 'heavilyObscured', moveSpeed: 10, windDirection: 'away' },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  // === LEVEL 6+ SPELLS ===
  'Chain Lightning': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 150, bounces: 3, bounceRange: 30 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '10d8', type: 'lightning' },
    upcasting: { bouncesPerLevel: 1 }
  },
  
  'Disintegrate': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    damage: { dice: '10d6+40', type: 'force' },
    special: { disintegrates: true, minDamageToKill: 0 },
    upcasting: { damagePerLevel: '3d6' }
  },
  
  'Sunbeam': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'line', length: 60, width: 5 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '6d8', type: 'radiant' },
    conditions: ['blinded'],
    effect: { type: 'dispelsDarkness' },
    special: { undeadDisadvantage: true, repeatAsAction: true }
  },
  
  // === HEALING/RESTORATION SPELLS ===
  'Lesser Restoration': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'touch', requiresAlly: true },
    effect: { type: 'removeCondition', conditions: ['blinded', 'deafened', 'paralyzed', 'poisoned'] }
  },
  
  'Greater Restoration': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'touch', requiresAlly: true },
    effect: { 
      type: 'removeCondition', 
      conditions: ['charmed', 'petrified', 'stunned', 'cursed', 'abilityReduction', 'maxHPReduction'],
      exhaustionLevels: 1
    }
  },
  
  'Heal': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'single', range: 60, requiresAlly: true },
    healing: { amount: 70 },
    effect: { type: 'removeCondition', conditions: ['blinded', 'deafened', 'diseased'] },
    upcasting: { healingPerLevel: 10 }
  },
  
  // === CONTROL SPELLS ===
  'Sleep': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 90 },
    effect: { type: 'sleep', hpPool: '5d8' },
    conditions: ['unconscious'],
    special: { lowestHPFirst: true, noSave: true },
    upcasting: { hpPoolPerLevel: '2d8' }
  },
  
  'Entangle': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'square', size: 20, range: 90 },
    savingThrow: { type: 'str', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['restrained'],
    effect: { type: 'difficultTerrain' }
  },
  
  'Web': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cube', size: 20, range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    concentration: true,
    duration: { hours: 1 },
    conditions: ['restrained'],
    effect: { type: 'difficultTerrain', flammable: true }
  },
  
  'Hypnotic Pattern': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cube', size: 30, range: 120 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['charmed', 'incapacitated'],
    special: { speedZero: true, endsOnDamage: true }
  },
  
  'Fear': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cone', size: 30 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['frightened'],
    effect: { type: 'mustDash', awayFromCaster: true }
  },
  
  'Polymorph': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', unwillingOnly: true },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'transform', maxCR: 'targetLevel', beast: true }
  },
  
  'Confusion': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'sphere', radius: 10, range: 90 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'confusion', randomBehavior: true },
    upcasting: { radiusPerLevel: 5 }
  },
  
  'Wall of Force': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'point', range: 120 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'wall', panels: 10, panelSize: '10x10', invulnerable: true, invisible: true }
  },
  
  // === PALADIN SMITE SPELLS ===
  'Divine Favor': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    bonuses: [{ type: BONUS_TYPES.DAMAGE, value: '1d4', damageType: 'radiant', onWeaponHit: true }]
  },
  
  'Thunderous Smite': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextWeaponHit', extraDamage: '2d6', damageType: 'thunder' },
    special: { push: 10, prone: true, strSave: true, audibleRange: 300 }
  },
  
  'Wrathful Smite': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextWeaponHit', extraDamage: '1d6', damageType: 'psychic' },
    special: { frightened: true, wisSave: true, repeatSaveAsAction: true }
  },
  
  'Searing Smite': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextWeaponHit', extraDamage: '1d6', damageType: 'fire' },
    special: { ignite: true, ongoingDamage: '1d6', conSave: true },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Branding Smite': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextWeaponHit', extraDamage: '2d6', damageType: 'radiant' },
    special: { revealInvisible: true, shedLight: 5 },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Blinding Smite': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextWeaponHit', extraDamage: '3d8', damageType: 'radiant' },
    special: { blinded: true, conSave: true, repeatSaveEnd: true }
  },
  
  'Staggering Smite': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextWeaponHit', extraDamage: '4d6', damageType: 'psychic' },
    special: { disadvantageAttacks: true, disadvantageAbilityChecks: true, noReactions: true, wisSave: true }
  },
  
  'Banishing Smite': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextWeaponHit', extraDamage: '5d10', damageType: 'force' },
    special: { banish: true, hpThreshold: 50 }
  },
  
  // === WARLOCK SPELLS ===
  'Armor of Agathys': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    concentration: false,
    duration: { hours: 1 },
    effect: { type: 'tempHP', amount: 5 },
    special: { coldDamageOnHit: 5 },
    upcasting: { tempHPPerLevel: 5, coldDamagePerLevel: 5 }
  },
  
  'Arms of Hadar': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 10, centered: 'self' },
    savingThrow: { type: 'str', onSuccess: 'half' },
    damage: { dice: '2d6', type: 'necrotic' },
    effect: { noReactions: true, onFail: true },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Hellish Rebuke': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60, trigger: 'damaged' },
    castingTime: 'reaction',
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '2d10', type: 'fire' },
    upcasting: { dicePerLevel: '1d10' }
  },
  
  'Darkness': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'point', range: 60 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'darkness', radius: 15, magical: true, blocksDarkvision: true }
  },
  
  'Hunger of Hadar': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 150 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '2d6', type: 'cold', onTurnStart: true },
    effect: { type: 'darkness', difficult: true, blinds: true },
    special: { acidDamageOnEnd: '2d6', dexSaveHalf: true }
  },
  
  'Vampiric Touch': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'touch' },
    spellAttack: true,
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '3d6', type: 'necrotic' },
    special: { healHalf: true, repeatAsAction: true },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Shadow of Moil': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'dimLight', radius: 10, heavilyObscured: true },
    special: { resistRadiant: true, damageOnHit: '2d8', damageType: 'necrotic' }
  },
  
  // === DRUID SPELLS ===
  'Produce Flame': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 30 },
    spellAttack: true,
    damage: { dice: '1d8', type: 'fire' },
    effect: { type: 'light', radius: 10, dimRadius: 20 },
    scaling: { 5: '2d8', 11: '3d8', 17: '4d8' }
  },
  
  'Shillelagh': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', weaponType: ['club', 'quarterstaff'] },
    castingTime: 'bonus',
    duration: { rounds: 10 },
    effect: { type: 'enhanceWeapon', damageDie: '1d8', magicalWeapon: true, useSpellcasting: true }
  },
  
  'Thorn Whip': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 30 },
    spellAttack: true,
    damage: { dice: '1d6', type: 'piercing' },
    effect: { type: 'pull', distance: 10 },
    scaling: { 5: '2d6', 11: '3d6', 17: '4d6' }
  },
  
  'Goodberry': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'self' },
    effect: { type: 'createItems', count: 10, healing: 1, satisfiesHunger: true },
    duration: { hours: 24 }
  },
  
  'Moonbeam': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cylinder', radius: 5, height: 40, range: 120 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '2d10', type: 'radiant', onEnterOrStart: true },
    special: { shapechangerDisadvantage: true, revealsShapechanger: true, moveAsAction: 60 },
    upcasting: { dicePerLevel: '1d10' }
  },
  
  'Spike Growth': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'circle', radius: 20, range: 150 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'difficultTerrain', camouflaged: true },
    special: { piercingDamagePerFoot: 2, maxDamagePerMove: '2d4' }
  },
  
  'Pass Without Trace': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'aoe', shape: 'sphere', radius: 30, centered: 'self' },
    concentration: true,
    duration: { hours: 1 },
    bonuses: [{ type: BONUS_TYPES.ABILITY_CHECK, value: 10, skill: 'stealth' }],
    effect: { type: 'noTracks', cantBeTrackedNonmagically: true }
  },
  
  'Flame Blade': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'createWeapon', light: 10, dimLight: 20 },
    damage: { dice: '3d6', type: 'fire', spellAttack: true },
    upcasting: { dicePerTwoLevels: '1d6' }
  },
  
  'Heat Metal': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60, targetType: 'metalObject' },
    savingThrow: { type: 'con', onSuccess: 'noDropDisadvantage' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '2d8', type: 'fire' },
    special: { dropItem: true, disadvantageIfHeld: true, repeatAsBonusAction: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Flaming Sphere': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'point', range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '2d6', type: 'fire', onEnterOrAdjacent: true },
    effect: { type: 'movingSphere', size: 5, light: 20, dimLight: 40, moveAsBonusAction: 30 },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Call Lightning': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cylinder', radius: 5, height: 100, range: 120 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 100 },
    damage: { dice: '3d10', type: 'lightning' },
    special: { repeatAsAction: true, stormyBonus: '1d10' },
    upcasting: { dicePerLevel: '1d10' }
  },
  
  'Plant Growth': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'circle', radius: 100, range: 150 },
    effect: { type: 'overgrowth', movementCost: 4 },
    special: { alternateMode: { range: 0.5, enrichPlants: true, doubleYield: true } }
  },
  
  'Conjure Woodland Beings': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'point', range: 60 },
    concentration: true,
    duration: { hours: 1 },
    summon: {
      type: 'fey',
      crOptions: [
        { cr: 2, count: 1 },
        { cr: 1, count: 2 },
        { cr: 0.5, count: 4 },
        { cr: 0.25, count: 8 }
      ]
    }
  },
  
  // === CLERIC SPELLS ===
  'Command': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    duration: { rounds: 1 },
    effect: { type: 'command', words: ['approach', 'drop', 'flee', 'grovel', 'halt'] },
    special: { noEffectOnUndead: true },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Sanctuary': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'single', range: 30 },
    castingTime: 'bonus',
    duration: { rounds: 10 },
    effect: { type: 'sanctuary', endsOnHostile: true },
    special: { wisdomSaveToAttack: true }
  },
  
  'Guiding Bolt': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 120 },
    spellAttack: true,
    damage: { dice: '4d6', type: 'radiant' },
    effect: { type: 'grantAdvantage', duration: 1 },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Silence': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 120 },
    concentration: true,
    duration: { rounds: 100 },
    ritual: true,
    effect: { type: 'silence', noVerbalSpells: true, immuneThunder: true, deafened: true }
  },
  
  'Beacon of Hope': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'multi', maxTargets: 'any', range: 30 },
    concentration: true,
    duration: { rounds: 10 },
    effect: { advantageWisSaves: true, advantageDeathSaves: true, maxHealing: true }
  },
  
  'Revivify': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'touch', requiresDead: true, deathLimit: 60 },
    effect: { type: 'resurrection', hp: 1 },
    special: { materialComponent: { diamonds: 300 }, cantRestoreLimbs: true }
  },
  
  'Spirit Guardians': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'self', aura: { shape: 'sphere', radius: 15 } },
    savingThrow: { type: 'wis', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 100 },
    damage: { dice: '3d8', type: 'radiant', onEnterOrStart: true },
    effect: { type: 'difficultyTerrain', forEnemies: true, speedHalved: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Guardian of Faith': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'point', range: 30 },
    duration: { hours: 8 },
    summon: { type: 'spectralGuardian', size: 'large', hp: 60, maxDamageTotal: 60 },
    damage: { dice: '20', type: 'radiant', dexSaveHalf: true, range: 10 }
  },
  
  'Holy Weapon': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', weaponType: 'any' },
    castingTime: 'bonus',
    concentration: true,
    duration: { hours: 1 },
    bonuses: [{ type: BONUS_TYPES.DAMAGE, value: '2d8', damageType: 'radiant' }],
    effect: { type: 'light', radius: 30, dimRadius: 30 },
    special: { dismissForExplosion: true, explosionDamage: '4d8', conSaveHalf: true, blindOnFail: true }
  },
  
  // === ESSENTIAL UTILITY SPELLS ===
  'Counterspell': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'single', range: 60, trigger: 'spellCast' },
    castingTime: 'reaction',
    effect: { type: 'counter', autoSuccess: 3, abilityCheck: 'spellcasting' },
    upcasting: { autoSuccessLevel: true }
  },
  
  'Dispel Magic': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'single', range: 120 },
    effect: { type: 'dispel', autoSuccess: 3, abilityCheck: 'spellcasting' },
    upcasting: { autoSuccessLevel: true }
  },
  
  'Absorb Elements': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self', trigger: 'elementalDamage' },
    castingTime: 'reaction',
    duration: { rounds: 1 },
    effect: { type: 'resistance', damageTypes: ['acid', 'cold', 'fire', 'lightning', 'thunder'] },
    bonuses: [{ type: BONUS_TYPES.DAMAGE, value: '1d6', damageType: 'triggering', nextMeleeHit: true }],
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Feather Fall': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'multi', maxTargets: 5, range: 60, trigger: 'falling' },
    castingTime: 'reaction',
    duration: { rounds: 10 },
    effect: { type: 'slowFall', rate: 60, noDamage: true }
  },
  
  'Fly': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'fly', speed: 60 },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Suggestion': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 30, requiresHearing: true },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    concentration: true,
    duration: { hours: 8 },
    effect: { type: 'charm', reasonableCourse: true }
  },
  
  'Mass Suggestion': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'multi', maxTargets: 12, range: 60, requiresHearing: true },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    duration: { hours: 24 },
    effect: { type: 'charm', reasonableCourse: true },
    upcasting: { duration: { 7: { days: 10 }, 8: { days: 30 }, 9: { permanent: true } } }
  },
  
  // === RANGER SPELLS ===
  'Ensnaring Strike': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextWeaponHit', restrains: true },
    special: { strSave: true, damage: '1d6', damageType: 'piercing', onTurnStart: true },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Hail of Thorns': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextRangedHit', aoe: { shape: 'sphere', radius: 5 } },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '1d10', type: 'piercing' },
    upcasting: { dicePerLevel: '1d10' }
  },
  
  'Zephyr Strike': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'zephyr', noOpportunityAttacks: true },
    special: { oncePerTurn: { extraDamage: '1d8', damageType: 'force', extraSpeed: 30, advantage: true } }
  },
  
  'Lightning Arrow': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    castingTime: 'bonus',
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nextRangedHit', replaceDamage: true },
    damage: { dice: '4d8', type: 'lightning' },
    special: { missHalfDamage: true, aoe: { shape: 'sphere', radius: 10, dexSaveHalf: true, damage: '2d8' } },
    upcasting: { primaryDicePerLevel: '1d8' }
  },
  
  'Swift Quiver': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', targetType: 'quiver' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'bonusActionAttacks', attacks: 2, weaponType: 'ranged' }
  },
  
  // === BATCH 2: WIZARD/SORCERER SPELLS ===
  
  // Level 1 Wizard/Sorcerer
  'Charm Person': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 30, creatureType: 'humanoid' },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', advantage: 'inCombat' },
    duration: { hours: 1 },
    conditions: ['charmed'],
    special: { knowsCharmed: true, endsOnHostile: true },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Color Spray': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cone', size: 15 },
    effect: { type: 'blind', hpPool: '6d10' },
    conditions: ['blinded'],
    duration: { rounds: 1 },
    special: { lowestHPFirst: true, noSave: true },
    upcasting: { hpPoolPerLevel: '2d10' }
  },
  
  'Fog Cloud': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 120 },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'heavilyObscured', blocksVision: true },
    upcasting: { radiusPerLevel: 20 }
  },
  
  'Grease': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'square', size: 10, range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    duration: { rounds: 10 },
    conditions: ['prone'],
    effect: { type: 'difficultTerrain', dexSaveOnEnter: true }
  },
  
  'Ray of Sickness': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60 },
    spellAttack: true,
    savingThrow: { type: 'con', onSuccess: 'noPoison' },
    damage: { dice: '2d8', type: 'poison' },
    conditions: ['poisoned'],
    duration: { rounds: 1, conditionOnly: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'False Life': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    duration: { hours: 1 },
    effect: { type: 'tempHP', amount: '1d4+4' },
    upcasting: { tempHPPerLevel: 5 }
  },
  
  // Level 2 Wizard/Sorcerer
  'Acid Arrow': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 90 },
    spellAttack: true,
    damage: { dice: '4d4', type: 'acid' },
    special: { missHalfDamage: true, ongoingDamage: '2d4', endOfNextTurn: true },
    upcasting: { dicePerLevel: '1d4' }
  },
  
  'Levitate': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'con', onSuccess: 'noEffect', unwillingOnly: true },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'levitate', maxHeight: 20, moveUpDown: 20 }
  },
  
  'Phantasmal Force': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'int', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'illusion', size: 10, damage: '1d6', damageType: 'psychic' },
    special: { targetBelievesReal: true }
  },
  
  'See Invisibility': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    duration: { hours: 1 },
    effect: { type: 'seeInvisible', seeEthereal: true }
  },
  
  'Spider Climb': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'climb', climbSpeed: 'walking', clingToSurfaces: true }
  },
  
  'Enlarge/Reduce': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'single', range: 30 },
    savingThrow: { type: 'con', onSuccess: 'noEffect', unwillingOnly: true },
    concentration: true,
    duration: { rounds: 10 },
    effect: { 
      type: 'sizeChange', 
      enlarge: { sizeIncrease: 1, advantageStr: true, damageBonus: '1d4' },
      reduce: { sizeDecrease: 1, disadvantageStr: true, damagePenalty: '1d4' }
    }
  },
  
  // Level 3 Wizard/Sorcerer
  'Animate Dead': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'single', range: 10, requiresCorpse: true },
    duration: { hours: 24 },
    summon: { 
      type: 'undead', 
      choices: ['skeleton', 'zombie'],
      obeyCommands: true
    },
    upcasting: { undeadPerTwoLevels: 2 }
  },
  
  'Bestow Curse': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'touch' },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { 
      type: 'curse', 
      options: ['disadvantageAbilityChecks', 'disadvantageAttacksVsCaster', 'wisdomSaveToAct', 'extraNecrotic1d8']
    },
    upcasting: { duration: { 4: { rounds: 100 }, 5: { hours: 8 }, 7: { hours: 24 }, 9: { permanent: true } } }
  },
  
  'Gaseous Form': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'transform', mistyCloud: true, flySpeed: 10, canHover: true, fitsThroughCracks: true }
  },
  
  'Sleet Storm': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cylinder', radius: 40, height: 20, range: 150 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['prone'],
    effect: { type: 'difficultTerrain', heavilyObscured: true },
    special: { dexSaveOnEnter: true, concentrationCheck: true }
  },
  
  'Stinking Cloud': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 90 },
    savingThrow: { type: 'con', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nauseating', heavilyObscured: true, wastedAction: true }
  },
  
  'Tongues': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch' },
    duration: { hours: 1 },
    effect: { type: 'language', understandAll: true, speakAll: true }
  },
  
  // Level 4 Wizard/Sorcerer
  'Arcane Eye': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'point', range: 30 },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'sensor', invisible: true, darkvision: 30, moveSpeed: 30 }
  },
  
  'Blight': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 30 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '8d8', type: 'necrotic' },
    special: { plantDisadvantage: true, noEffectOnUndead: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Evard\'s Black Tentacles': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'square', size: 20, range: 90 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '3d6', type: 'bludgeoning', onEnterOrStart: true },
    conditions: ['restrained'],
    effect: { type: 'difficultTerrain' }
  },
  
  'Fire Shield': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    duration: { rounds: 100 },
    effect: { 
      type: 'damageShield',
      warm: { resistance: 'cold', retaliationDamage: '2d8', retaliationType: 'fire' },
      chill: { resistance: 'fire', retaliationDamage: '2d8', retaliationType: 'cold' }
    }
  },
  
  'Otiluke\'s Resilient Sphere': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 30 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect', unwillingOnly: true },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'forceSphere', nothingPasses: true, immuneAllDamage: true }
  },
  
  'Stoneskin': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'resistance', damageTypes: ['bludgeoning', 'piercing', 'slashing'], nonmagicalOnly: true },
    special: { materialComponent: { diamondDust: 100 } }
  },
  
  'Wall of Fire': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'wall', length: 60, height: 20, range: 120 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '5d8', type: 'fire', onEnterOrStart: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  // Level 5 Wizard/Sorcerer
  'Animate Objects': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'multi', maxTargets: 10, range: 120, targetType: 'objects' },
    concentration: true,
    duration: { rounds: 10 },
    summon: { type: 'animatedObjects' },
    upcasting: { objectsPerTwoLevels: 2 }
  },
  
  'Dominate Person': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60, creatureType: 'humanoid' },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatOnDamage: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['charmed'],
    effect: { type: 'telepathicControl' },
    upcasting: { duration: { 6: { rounds: 100 }, 7: { hours: 1 }, 8: { hours: 8 } } }
  },
  
  'Telekinesis': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'str', onSuccess: 'noEffect', unwillingOnly: true },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'move', distance: 30, objectWeight: 1000 },
    special: { repeatAsAction: true }
  },
  
  'Teleportation Circle': {
    effectType: EFFECT_TYPES.MOVEMENT,
    targeting: { type: 'self' },
    castingTime: '1 minute',
    effect: { type: 'portal', destination: 'permanentCircle', duration: 1 }
  },
  
  'Wall of Stone': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'point', range: 120 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'wall', panels: 10, panelSize: '10x10', hp: 180 }
  },
  
  // Level 6 Wizard/Sorcerer
  'Circle of Death': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 60, range: 150 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '8d6', type: 'necrotic' },
    upcasting: { dicePerLevel: '2d6' }
  },
  
  'Eyebite': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { 
      type: 'eyeChoice',
      asleep: { conditions: ['unconscious'], endsOnDamage: true },
      panicked: { conditions: ['frightened'], mustDash: true },
      sickened: { disadvantageAttacks: true, disadvantageAbilityChecks: true }
    },
    special: { repeatAsAction: true }
  },
  
  'Flesh to Stone': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'con', onSuccess: 'noEffect', repeatEnd: true, failuresNeeded: 3 },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['restrained'],
    effect: { type: 'petrify', gradual: true }
  },
  
  'Globe of Invulnerability': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self', aura: { shape: 'sphere', radius: 10 } },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'spellImmunity', level: 5 },
    upcasting: { immunityLevelPerLevel: 1 }
  },
  
  'True Seeing': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch' },
    duration: { hours: 1 },
    effect: { type: 'trueSight', range: 120, seeInvisible: true, seeIllusions: true, seeEthereal: true }
  },
  
  // Level 7 Wizard/Sorcerer
  'Delayed Blast Fireball': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 150 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '12d6', type: 'fire' },
    special: { delayUpTo: 10, bonusDicePerRound: '1d6' },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Finger of Death': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '7d8+30', type: 'necrotic' },
    special: { raisesZombie: true }
  },
  
  'Forcecage': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'point', range: 100 },
    duration: { hours: 1 },
    effect: { type: 'prison', cage: { size: 20 }, box: { size: 10 } },
    special: { noTeleportOut: 'chaSave' }
  },
  
  'Plane Shift': {
    effectType: EFFECT_TYPES.MOVEMENT,
    targeting: { type: 'multi', maxTargets: 8, touchWilling: true },
    savingThrow: { type: 'cha', onSuccess: 'noEffect', unwillingOnly: true },
    effect: { type: 'planarTeleport', anyPlane: true }
  },
  
  'Prismatic Spray': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cone', size: 60 },
    effect: { type: 'randomEffect', colors: 7, damagePerColor: '10d6' }
  },
  
  'Reverse Gravity': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cylinder', radius: 50, height: 100, range: 100 },
    savingThrow: { type: 'dex', onSuccess: 'grabObject' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'reverseGravity', fallUp: true }
  },
  
  'Teleport': {
    effectType: EFFECT_TYPES.MOVEMENT,
    targeting: { type: 'multi', maxTargets: 8, touchWilling: true },
    effect: { type: 'longDistanceTeleport', familiar: 100, associated: 81, viewed: 75, described: 54 }
  },
  
  // Level 8 Wizard/Sorcerer
  'Dominate Monster': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatOnDamage: true },
    concentration: true,
    duration: { hours: 1 },
    conditions: ['charmed'],
    effect: { type: 'telepathicControl', anyCreature: true },
    upcasting: { duration: { 9: { hours: 8 } } }
  },
  
  'Incendiary Cloud': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 150 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '10d8', type: 'fire', onEnterOrStart: true },
    effect: { type: 'heavilyObscured', moveSpeed: 10 }
  },
  
  'Maze': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'banishToDemiplane', escape: 'intCheck', dc: 20 },
    special: { noSave: true }
  },
  
  'Power Word Stun': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60 },
    conditions: ['stunned'],
    effect: { type: 'powerWord', hpThreshold: 150 },
    special: { noSave: true, conSaveEndOfTurn: true }
  },
  
  'Sunburst': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 60, range: 150 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '12d6', type: 'radiant' },
    conditions: ['blinded'],
    effect: { type: 'dispelsDarkness' },
    special: { undeadDisadvantage: true }
  },
  
  // Level 9 Wizard/Sorcerer
  'Meteor Swarm': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'multi', points: 4, range: 5280, aoeEach: { shape: 'sphere', radius: 40 } },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '20d6', type: 'fire', plus: { dice: '20d6', type: 'bludgeoning' } }
  },
  
  'Power Word Kill': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60 },
    effect: { type: 'powerWord', hpThreshold: 100, instantDeath: true },
    special: { noSave: true }
  },
  
  'Time Stop': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    effect: { type: 'extraTurns', turns: '1d4+1' },
    special: { endsIfAffectOther: true }
  },
  
  'True Polymorph': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 30 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', unwillingOnly: true },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'transform', creatureToCreature: true, creatureToObject: true, objectToCreature: true },
    special: { permanentIfConcentratedFull: true }
  },
  
  'Wish': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'varies' },
    effect: { type: 'ultimate', duplicate: { maxLevel: 8 }, createObject: { maxValue: 25000 } },
    special: { stressful: true, mayCantCast: true }
  },
  
  // === BARD SPELLS ===
  'Dissonant Whispers': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60, requiresHearing: true },
    savingThrow: { type: 'wis', onSuccess: 'half' },
    damage: { dice: '3d6', type: 'psychic' },
    effect: { type: 'flee', mustUseReaction: true },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Hideous Laughter': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 30, requiresInt: 5 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatOnDamage: true, repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['prone', 'incapacitated'],
    effect: { type: 'laughing', cantStand: true }
  },
  
  'Vicious Mockery': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60, requiresHearing: true },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    damage: { dice: '1d4', type: 'psychic' },
    effect: { type: 'disadvantageNextAttack' },
    scaling: { 5: '2d4', 11: '3d4', 17: '4d4' }
  },
  
  'Compulsion': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'multi', maxTargets: 'any', range: 30, requiresHearing: true },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'directedMovement', bonusAction: true }
  },
  
  'Otto\'s Irresistible Dance': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 30 },
    savingThrow: { type: 'wis', onSuccess: 'ends', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'dance', disadvantageAttacks: true, disadvantageDexSaves: true, speedZero: true },
    special: { noSaveFirstTurn: true }
  },
  
  // === BATCH 3: ADDITIONAL DRUID & NATURE SPELLS ===
  
  'Druidcraft': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'point', range: 30 },
    effect: { type: 'minorNature', options: ['predict weather', 'flower bloom', 'sensory effect', 'light/extinguish'] }
  },
  
  'Create Bonfire': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'point', range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '1d8', type: 'fire', onEnterOrStart: true },
    effect: { type: 'fire', size: 5, light: 10 },
    scaling: { 5: '2d8', 11: '3d8', 17: '4d8' }
  },
  
  'Primal Savagery': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'touch' },
    spellAttack: true,
    damage: { dice: '1d10', type: 'acid' },
    effect: { type: 'transform', clawsOrFangs: true },
    scaling: { 5: '2d10', 11: '3d10', 17: '4d10' }
  },
  
  'Infestation': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 30 },
    savingThrow: { type: 'con', onSuccess: 'noEffect' },
    damage: { dice: '1d6', type: 'poison' },
    effect: { type: 'randomMovement', distance: 5 },
    scaling: { 5: '2d6', 11: '3d6', 17: '4d6' }
  },
  
  'Absorb Elements': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self', trigger: 'elementalDamage' },
    castingTime: 'reaction',
    duration: { rounds: 1 },
    effect: { type: 'resistance', damageTypes: ['acid', 'cold', 'fire', 'lightning', 'thunder'] },
    bonuses: [{ type: BONUS_TYPES.DAMAGE, value: '1d6', damageType: 'triggering', nextMeleeHit: true }],
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Beast Bond': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', creatureType: 'beast', intMax: 3 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'telepathicLink', advantageAttacksNearYou: true }
  },
  
  'Earth Tremor': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 10, centered: 'self' },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    damage: { dice: '1d6', type: 'bludgeoning' },
    conditions: ['prone'],
    effect: { type: 'difficultTerrain', loose: true },
    upcasting: { dicePerLevel: '1d6' }
  },
  
  'Ice Knife': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60 },
    spellAttack: true,
    damage: { dice: '1d10', type: 'piercing' },
    special: { aoeOnHitOrMiss: { shape: 'sphere', radius: 5, damage: '2d6', type: 'cold', dexSaveHalf: true } },
    upcasting: { coldDicePerLevel: '1d6' }
  },
  
  'Snare': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'point', range: 5 },
    duration: { hours: 8 },
    effect: { type: 'trap', detectionDC: 'spellDC', escapeCheck: 'str/dex' },
    conditions: ['restrained'],
    special: { hoistInAir: 3, lasts8Hours: true }
  },
  
  'Animal Messenger': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'single', range: 30, creatureType: 'tinyBeast' },
    ritual: true,
    duration: { hours: 24 },
    effect: { type: 'messenger', message: 25, travelSpeed: 50, destination: 'known' },
    upcasting: { durationDays: { 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8 } }
  },
  
  'Dust Devil': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'point', range: 60 },
    savingThrow: { type: 'str', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '1d8', type: 'bludgeoning' },
    effect: { type: 'movingArea', size: 5, push: 10, heavilyObscured: true, moveAsBonusAction: 30 },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Earthbind': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'single', range: 300 },
    savingThrow: { type: 'str', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'groundingStrips', flySpeed: 0, fallsSafely: true }
  },
  
  'Gust of Wind': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'line', length: 60, width: 10 },
    savingThrow: { type: 'str', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'push', distance: 15, difficultTerrain: true, dispersesGas: true }
  },
  
  'Skywrite': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    ritual: true,
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'skyMessage', words: 10, visibleMiles: true }
  },
  
  'Warding Wind': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self', aura: { shape: 'sphere', radius: 10 } },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'windShield', deafensInside: true, extinguishesFlames: true, dispersesGas: true, difficultTerrain: true, disadvantageRanged: true }
  },
  
  'Conjure Animals': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'point', range: 60 },
    concentration: true,
    duration: { hours: 1 },
    summon: {
      type: 'beast',
      crOptions: [
        { cr: 2, count: 1 },
        { cr: 1, count: 2 },
        { cr: 0.5, count: 4 },
        { cr: 0.25, count: 8 }
      ]
    }
  },
  
  'Erupting Earth': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cube', size: 20, range: 120 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '3d12', type: 'bludgeoning' },
    effect: { type: 'difficultTerrain', permanent: true },
    upcasting: { dicePerLevel: '1d12' }
  },
  
  'Meld into Stone': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    ritual: true,
    duration: { hours: 8 },
    effect: { type: 'merge', with: 'stone', senses: 30, canExitAsAction: true }
  },
  
  'Tidal Wave': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'line', length: 30, width: 10, height: 10, range: 120 },
    savingThrow: { type: 'dex', onSuccess: 'half' },
    damage: { dice: '4d8', type: 'bludgeoning' },
    conditions: ['prone'],
    special: { extinguishesFlames: true }
  },
  
  'Wall of Water': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'point', range: 60 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'wall', length: 30, height: 10, thickness: 1, difficultTerrain: true, rangedDisadvantage: true, halfFireDamage: true, freezable: true }
  },
  
  'Water Breathing': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'multi', maxTargets: 10, range: 30 },
    ritual: true,
    duration: { hours: 24 },
    effect: { type: 'breathUnderwater' }
  },
  
  'Water Walk': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'multi', maxTargets: 10, range: 30 },
    ritual: true,
    duration: { hours: 1 },
    effect: { type: 'walkOnLiquid', risesIfSubmerged: true }
  },
  
  'Wind Wall': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'wall', length: 50, height: 15, thickness: 1, range: 120 },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '3d8', type: 'bludgeoning', dexSaveHalf: true, smallOrSmallerOnly: true },
    effect: { type: 'windWall', blocksProjectiles: true, dispersesGas: true, smallCreaturesBlocked: true }
  },
  
  'Blight': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 30 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '8d8', type: 'necrotic' },
    special: { plantDisadvantage: true, maxDamageVsPlantCreature: true, noEffectOnUndead: true, noEffectOnConstructs: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Control Water': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cube', size: 100, range: 300 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'waterControl', options: ['flood', 'partWater', 'redirectFlow', 'whirlpool'] }
  },
  
  'Dominate Beast': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 60, creatureType: 'beast' },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatOnDamage: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['charmed'],
    effect: { type: 'telepathicControl' },
    upcasting: { duration: { 5: { rounds: 100 }, 6: { hours: 1 }, 7: { hours: 8 } } }
  },
  
  'Giant Insect': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'multi', maxTargets: 10, range: 30, creatureType: 'insect' },
    concentration: true,
    duration: { rounds: 100 },
    summon: { type: 'giantInsect', choices: ['giantCentipede', 'giantSpider', 'giantWasp', 'giantScorpion'] }
  },
  
  'Grasping Vine': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'point', range: 30 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'vine', pull: 20, repeatAsBonusAction: true }
  },
  
  'Hallucinatory Terrain': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'aoe', shape: 'cube', size: 150, range: 300 },
    duration: { hours: 24 },
    effect: { type: 'illusion', terrain: true, intSaveToDisbelieve: true }
  },
  
  'Locate Creature': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'locate', range: 1000, creature: true, blockedByRunningWater: true, blockedByPolymorph: true }
  },
  
  'Stone Shape': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch', materialType: 'stone' },
    effect: { type: 'reshape', volume: '5ftCube', anyForm: true, crude: true }
  },
  
  'Stoneskin': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'resistance', damageTypes: ['bludgeoning', 'piercing', 'slashing'], nonmagicalOnly: true },
    special: { materialComponent: { diamondDust: 100 } }
  },
  
  'Antilife Shell': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self', aura: { shape: 'sphere', radius: 10 } },
    concentration: true,
    duration: { hours: 1 },
    effect: { type: 'barrier', blocksCreatures: true, cantCrossWillingly: true }
  },
  
  'Awaken': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch', creatureType: ['beast', 'plant'], intMax: 3 },
    castingTime: '8 hours',
    duration: { days: 30 },
    effect: { type: 'awaken', int: 10, speaksLanguage: true, charmedFor30Days: true },
    special: { materialComponent: { agate: 1000 } }
  },
  
  'Commune with Nature': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    ritual: true,
    effect: { type: 'knowledge', radius: 3, radiusUnderground: 300, learns: ['terrain', 'bodies of water', 'plants', 'minerals', 'animals', 'powerful creatures', 'settlements', 'buildings'] }
  },
  
  'Conjure Elemental': {
    effectType: EFFECT_TYPES.SUMMONING,
    targeting: { type: 'point', range: 90 },
    concentration: true,
    duration: { hours: 1 },
    summon: { type: 'elemental', cr: 5, requiresElement: true, hostile: 'ifConcentrationBroken' },
    upcasting: { crPerLevel: 1 }
  },
  
  'Contagion': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'touch' },
    spellAttack: true,
    duration: { days: 7 },
    effect: { type: 'disease', poisoned: true, disadvantageConChecks: true, afterThreeFails: 'disease' },
    special: { diseases: ['blinding sickness', 'filth fever', 'flesh rot', 'mindfire', 'seizure', 'slimy doom'] }
  },
  
  'Greater Restoration': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'touch', requiresAlly: true },
    effect: { 
      type: 'removeCondition', 
      conditions: ['charmed', 'petrified', 'stunned', 'cursed', 'abilityReduction', 'maxHPReduction'],
      exhaustionLevels: 1
    },
    special: { materialComponent: { diamondDust: 100 } }
  },
  
  'Insect Plague': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 300 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 100 },
    damage: { dice: '4d10', type: 'piercing', onEnterOrStart: true },
    effect: { type: 'lightlyObscured', difficultTerrain: true },
    upcasting: { dicePerLevel: '1d10' }
  },
  
  'Maelstrom': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'cylinder', radius: 30, height: 5, range: 120, requiresWater: true },
    savingThrow: { type: 'str', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '6d6', type: 'bludgeoning', onEnterOrStart: true },
    effect: { type: 'pull', distance: 10, difficultTerrain: true }
  },
  
  'Reincarnate': {
    effectType: EFFECT_TYPES.HEALING,
    targeting: { type: 'touch', requiresDead: true, deathLimit: 'tenDays' },
    effect: { type: 'resurrection', newBody: true, randomRace: true, hp: 'full' },
    special: { materialComponent: { oils: 1000 }, soulMustBeWilling: true }
  },
  
  'Tree Stride': {
    effectType: EFFECT_TYPES.MOVEMENT,
    targeting: { type: 'self' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'treeTeleport', range: 500, sameSpecies: true, oncePerRound: true }
  },
  
  'Transmute Rock': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cube', size: 40, range: 120 },
    effect: { type: 'transmute', rockToMud: true, mudToRock: true, difficult: true, sink: true }
  },
  
  'Druid Grove': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'point', range: 30 },
    castingTime: '10 minutes',
    duration: { hours: 24 },
    effect: { type: 'warded', radius: 90, options: ['solidFog', 'graspingUndergrowth', 'grovesGuardians', 'gustOfWind', 'spikeGrowth', 'windWall'] }
  },
  
  'Primordial Ward': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'resistance', damageTypes: ['acid', 'cold', 'fire', 'lightning', 'thunder'] },
    special: { canBecomeImmune: { reaction: true, oneType: true, duration: 1 } }
  },
  
  'Sunburst': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 60, range: 150 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '12d6', type: 'radiant' },
    conditions: ['blinded'],
    effect: { type: 'dispelsDarkness' },
    special: { permanentBlindOnFail: true, undeadDisadvantage: true, oozeDisadvantage: true }
  },
  
  'Tsunami': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'wall', length: 300, height: 300, thickness: 50, range: 'sight' },
    savingThrow: { type: 'str', onSuccess: 'half' },
    concentration: true,
    duration: { rounds: 6 },
    damage: { dice: '6d10', type: 'bludgeoning', decreasesPerRound: '1d10' },
    conditions: ['prone'],
    effect: { type: 'movingWall', speed: 50, carriesCreatures: true }
  },
  
  // === MORE BARD SPELLS ===
  'Blade Ward': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'self' },
    duration: { rounds: 1 },
    effect: { type: 'resistance', damageTypes: ['bludgeoning', 'piercing', 'slashing'], weaponAttacksOnly: true }
  },
  
  'Friends': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'advantage', abilityChecks: 'charisma', oneCreature: true },
    special: { hostileAfter: true }
  },
  
  'Minor Illusion': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'point', range: 30 },
    duration: { rounds: 10 },
    effect: { type: 'illusion', soundOrImage: true, size: 5, intSaveToDisbelieve: true }
  },
  
  'Prestidigitation': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'point', range: 10 },
    effect: { type: 'minorMagic', options: ['sensoryEffect', 'light/extinguish', 'clean/soil', 'warm/chill', 'flavor', 'mark', 'trinket'] }
  },
  
  'Thunderclap': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 5, centered: 'self' },
    savingThrow: { type: 'con', onSuccess: 'noEffect' },
    damage: { dice: '1d6', type: 'thunder' },
    special: { audibleDistance: 100 },
    scaling: { 5: '2d6', 11: '3d6', 17: '4d6' }
  },
  
  'Animal Friendship': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 30, creatureType: 'beast', intMax: 3 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    duration: { hours: 24 },
    conditions: ['charmed'],
    special: { knowsCharmed: true },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Comprehend Languages': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    ritual: true,
    duration: { hours: 1 },
    effect: { type: 'language', understandSpoken: true, understandWritten: true, touchRequired: true }
  },
  
  'Detect Magic': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    concentration: true,
    duration: { rounds: 100 },
    ritual: true,
    effect: { type: 'sense', detectMagic: true, range: 30, seeAura: true, identifySchool: true }
  },
  
  'Disguise Self': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    duration: { hours: 1 },
    effect: { type: 'illusion', appearance: true, height: 1, intSaveToDisbelieve: true }
  },
  
  'Faerie Fire': {
    effectType: EFFECT_TYPES.DEBUFF,
    targeting: { type: 'aoe', shape: 'cube', size: 20, range: 60 },
    savingThrow: { type: 'dex', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'reveal', outline: true, light: 10, advantageToHit: true, noInvisible: true }
  },
  
  'Heroism': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch', requiresAlly: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['immuneFrightened'],
    special: { tempHPPerTurn: 'spellcastingMod' },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Identify': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch', targetType: 'object' },
    ritual: true,
    effect: { type: 'knowledge', itemProperties: true, spellsAffecting: true, createdBy: true }
  },
  
  'Longstrider': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    duration: { hours: 1 },
    bonuses: [{ type: BONUS_TYPES.SPEED, value: 10 }],
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Silent Image': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'point', range: 60 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'illusion', visual: true, size: 15, moveAsAction: true, intSaveToDisbelieve: true }
  },
  
  'Speak with Animals': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    ritual: true,
    duration: { rounds: 100 },
    effect: { type: 'communication', with: 'beasts' }
  },
  
  'Calm Emotions': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 60 },
    savingThrow: { type: 'cha', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'suppressEmotion', options: ['suppressCharmedFrightened', 'makeIndifferent'] }
  },
  
  'Crown of Madness': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 120, creatureType: 'humanoid' },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['charmed'],
    effect: { type: 'forcedAttack', mustAttackAlly: true, beforeTurn: true }
  },
  
  'Detect Thoughts': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'sense', surfaceThoughts: true, range: 30, probeDeeper: 'wisSave' }
  },
  
  'Enhance Ability': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'touch' },
    concentration: true,
    duration: { hours: 1 },
    effect: { 
      type: 'enhanceAbility', 
      options: {
        bearEndurance: { advantage: 'con', tempHP: '2d6' },
        bullStrength: { advantage: 'str', carryDouble: true },
        catGrace: { advantage: 'dex', noFallDamage20ft: true },
        eagleSplendor: { advantage: 'cha' },
        foxCunning: { advantage: 'int' },
        owlWisdom: { advantage: 'wis' }
      }
    },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Enthrall': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'multi', maxTargets: 'any', range: 60, requiresHearing: true },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', advantageIfHostile: true },
    duration: { rounds: 10 },
    effect: { type: 'distraction', disadvantagePerception: true, againstOthers: true }
  },
  
  'Heat Metal': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'single', range: 60, targetType: 'metalObject' },
    savingThrow: { type: 'con', onSuccess: 'noDropDisadvantage' },
    concentration: true,
    duration: { rounds: 10 },
    damage: { dice: '2d8', type: 'fire' },
    special: { dropItem: true, disadvantageIfHeld: true, repeatAsBonusAction: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Knock': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'single', range: 60, targetType: 'object' },
    effect: { type: 'unlock', magicallyLocked: true, jammedUnstuck: true, barsSlideBack: true },
    special: { loudNoise: 300 }
  },
  
  'Locate Object': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'locate', range: 1000, object: true, blockedByLead: true }
  },
  
  'Magic Mouth': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch', targetType: 'object' },
    ritual: true,
    duration: { type: 'untilDispelled' },
    effect: { type: 'message', triggeredBy: 'condition', repeatable: true }
  },
  
  'See Invisibility': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    duration: { hours: 1 },
    effect: { type: 'seeInvisible', seeEthereal: true }
  },
  
  'Shatter': {
    effectType: EFFECT_TYPES.DAMAGE,
    targeting: { type: 'aoe', shape: 'sphere', radius: 10, range: 60 },
    savingThrow: { type: 'con', onSuccess: 'half' },
    damage: { dice: '3d8', type: 'thunder' },
    special: { extraDamageInorganic: true, disadvantageConstructs: true },
    upcasting: { dicePerLevel: '1d8' }
  },
  
  'Zone of Truth': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'sphere', radius: 15, range: 60 },
    savingThrow: { type: 'cha', onSuccess: 'noEffect' },
    duration: { rounds: 100 },
    effect: { type: 'compelTruth', cantLie: true, evasiveAnswersPossible: true, knowsAffected: true }
  },
  
  'Catnap': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'multi', maxTargets: 3, range: 30, requiresWilling: true },
    duration: { rounds: 100 },
    effect: { type: 'shortRest', in10Minutes: true, unconscious: true },
    upcasting: { targetsPerLevel: 1 }
  },
  
  'Enemies Abound': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'single', range: 120 },
    savingThrow: { type: 'int', onSuccess: 'noEffect', repeatOnDamage: true },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'paranoia', allCreaturesEnemies: true, randomTargeting: true }
  },
  
  'Fear': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cone', size: 30 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect', repeatEnd: true },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['frightened'],
    effect: { type: 'mustDash', awayFromCaster: true }
  },
  
  'Hypnotic Pattern': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'cube', size: 30, range: 120 },
    savingThrow: { type: 'wis', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    conditions: ['charmed', 'incapacitated'],
    special: { speedZero: true, endsOnDamage: true, endsOnShaken: true }
  },
  
  'Major Image': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'point', range: 120 },
    concentration: true,
    duration: { rounds: 100 },
    effect: { type: 'illusion', visual: true, sound: true, smell: true, temperature: true, size: 20, moveAsAction: true },
    upcasting: { permanent: 6 }
  },
  
  'Motivational Speech': {
    effectType: EFFECT_TYPES.BUFF,
    targeting: { type: 'multi', maxTargets: 5, range: 60, requiresHearing: true },
    castingTime: '1 minute',
    duration: { hours: 1 },
    effect: { tempHP: 5, advantageWisSaves: true, advantageNextAttack: true }
  },
  
  'Plant Growth': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'circle', radius: 100, range: 150 },
    effect: { type: 'overgrowth', movementCost: 4 },
    special: { alternateMode: { range: 0.5, enrichPlants: true, doubleYield: true } }
  },
  
  'Sending': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'single', range: 'unlimited', requiresFamiliarity: true },
    effect: { type: 'message', words: 25, reply: 25, crossPlanar: true }
  },
  
  'Speak with Dead': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch', requiresCorpse: true, requiresMouth: true },
    duration: { rounds: 100 },
    effect: { type: 'communication', questions: 5, corpseKnowledge: true, deathLimit: 10, cantLie: false }
  },
  
  'Speak with Plants': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'self' },
    duration: { rounds: 100 },
    effect: { type: 'communication', with: 'plants', canMakePassable: true, canAnimate: true }
  },
  
  'Stinking Cloud': {
    effectType: EFFECT_TYPES.CONTROL,
    targeting: { type: 'aoe', shape: 'sphere', radius: 20, range: 90 },
    savingThrow: { type: 'con', onSuccess: 'noEffect' },
    concentration: true,
    duration: { rounds: 10 },
    effect: { type: 'nauseating', heavilyObscured: true, wastedAction: true },
    special: { saveOnTurnStart: true }
  },
  
  'Tongues': {
    effectType: EFFECT_TYPES.UTILITY,
    targeting: { type: 'touch' },
    duration: { hours: 1 },
    effect: { type: 'language', understandAll: true, speakAll: true }
  }
};

/**
 * Get the effect type for a spell by analyzing its properties
 */
export function getSpellEffectType(spell) {
  const spellName = spell.name || spell;
  
  // Check if we have a definition
  if (SPELL_EFFECT_DEFINITIONS[spellName]) {
    return SPELL_EFFECT_DEFINITIONS[spellName].effectType;
  }
  
  // Analyze spell properties to determine type
  if (spell.healing || spell.healInflict) {
    return EFFECT_TYPES.HEALING;
  }
  
  if (spell.conditionInflict && !spell.damageInflict && !spell.damage) {
    // Has conditions but no damage = debuff or control
    const conditions = spell.conditionInflict || [];
    if (conditions.some(c => ['charmed', 'frightened', 'paralyzed', 'stunned', 'restrained'].includes(c))) {
      return EFFECT_TYPES.DEBUFF;
    }
    return EFFECT_TYPES.CONTROL;
  }
  
  if (spell.damageInflict || spell.damage || spell.spellAttack) {
    return EFFECT_TYPES.DAMAGE;
  }
  
  // Check for buff indicators in spell entries
  const entriesText = JSON.stringify(spell.entries || []).toLowerCase();
  if (entriesText.includes('bonus to') || entriesText.includes('gains a bonus') || 
      entriesText.includes('+1d4') || entriesText.includes('ac becomes') ||
      entriesText.includes('advantage on')) {
    // Check if it targets allies
    if (spell.range?.type === 'touch' || entriesText.includes('willing creature') ||
        entriesText.includes('creature you touch')) {
      return EFFECT_TYPES.BUFF;
    }
  }
  
  // Check for movement spells
  if (entriesText.includes('teleport') || entriesText.includes('dimension') ||
      entriesText.includes('transport')) {
    return EFFECT_TYPES.MOVEMENT;
  }
  
  // Check for summoning
  if (spell.miscTags?.includes('SMN') || entriesText.includes('summon') ||
      entriesText.includes('conjure') || entriesText.includes('appears in an unoccupied')) {
    return EFFECT_TYPES.SUMMONING;
  }
  
  // Default to utility for non-damaging spells
  return EFFECT_TYPES.UTILITY;
}

/**
 * Get spell effect definition, creating one from spell data if not predefined
 */
export function getSpellEffectDefinition(spell) {
  const spellName = spell.name || spell;
  
  if (SPELL_EFFECT_DEFINITIONS[spellName]) {
    return SPELL_EFFECT_DEFINITIONS[spellName];
  }
  
  // Generate basic definition from spell data
  return {
    effectType: getSpellEffectType(spell),
    concentration: spell.concentration || spell.duration?.[0]?.concentration || false,
    duration: parseDuration(spell.duration),
    savingThrow: spell.savingThrow ? { type: spell.savingThrow[0]?.toLowerCase() } : null
  };
}

/**
 * Parse spell duration to standardized format
 */
function parseDuration(duration) {
  if (!duration || !duration[0]) return { type: 'instant' };
  
  const d = duration[0];
  if (d.type === 'instant') return { type: 'instant' };
  if (d.type === 'permanent') return { type: 'untilDispelled' };
  
  if (d.duration) {
    const type = d.duration.type;
    const amount = d.duration.amount || 1;
    
    if (type === 'round') return { rounds: amount };
    if (type === 'minute') return { rounds: amount * 10 };
    if (type === 'hour') return { hours: amount };
    if (type === 'day') return { days: amount };
  }
  
  return { type: 'instant' };
}

export const isLastingSpell = (spell = {}) => {
  const duration = spell.duration?.[0];
  return Boolean(duration && duration.type !== 'instant');
};

export const canSpellEndEarly = (spell = {}) => {
  if (spell.concentration || spell.duration?.[0]?.concentration) return true;
  const rulesText = JSON.stringify(spell.entries || spell.description || '').toLowerCase();
  return /(?:dismiss|end) (?:the spell|this effect|it) early|until you dismiss|you can end (?:the spell|this effect|it)/i.test(rulesText);
};

const formatSpellDuration = (spell = {}) => {
  const duration = spell.duration?.[0];
  if (!duration) return null;
  if (duration.type === 'instant') return 'Instantaneous';
  if (duration.type === 'permanent') return 'Until dispelled';
  if (duration.duration) {
    const amount = duration.duration.amount || 1;
    const unit = duration.duration.type || 'round';
    return `${amount} ${unit}${amount === 1 ? '' : 's'}`;
  }
  return duration.type;
};

/**
 * Create an active effect from a spell cast
 */
export function createSpellEffect(spell, caster, targets, spellLevel, currentRound = 1) {
  const definition = getSpellEffectDefinition(spell);
  const spellName = spell.name || spell;
  
  // Calculate duration in rounds
  let durationRounds = 0;
  if (definition.duration?.rounds) {
    durationRounds = definition.duration.rounds;
  } else if (definition.duration?.hours) {
    durationRounds = definition.duration.hours * 600; // 10 rounds per minute, 60 min per hour
  } else if (definition.duration?.minutes) {
    durationRounds = definition.duration.minutes * 10;
  } else if (definition.duration?.days) {
    durationRounds = definition.duration.days * 14400;
  }
  
  // Handle upcasting duration
  if (definition.upcasting?.duration && spellLevel > spell.level) {
    const upcastDuration = definition.upcasting.duration[spellLevel];
    if (upcastDuration?.hours) {
      durationRounds = upcastDuration.hours * 600;
    }
  }
  
  // Calculate max targets with upcasting
  let maxTargets = definition.targeting?.maxTargets || 1;
  if (definition.upcasting?.targetsPerLevel && spellLevel > spell.level) {
    maxTargets += (spellLevel - spell.level) * definition.upcasting.targetsPerLevel;
  }
  
  const effect = {
    id: `${spellName}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    spellName,
    spellLevel,
    casterId: caster.id,
    casterName: caster.name,
    effectType: definition.effectType,
    bonuses: definition.bonuses ? [...definition.bonuses] : [],
    conditions: definition.conditions ? [...definition.conditions] : [],
    concentration: definition.concentration || false,
    cancellable: canSpellEndEarly(spell),
    durationLabel: formatSpellDuration(spell),
    sourceType: 'spell',
    appliedRound: currentRound,
    expiresRound: durationRounds > 0 ? currentRound + durationRounds : null,
    durationRounds,
    special: definition.special || {},
    effect: definition.effect || null,
    maxTargets,
    targetIds: targets.map(t => t.id)
  };
  
  // Handle upcasting bonuses
  if (definition.upcasting?.amountPerLevel && spellLevel > spell.level) {
    const bonusPerLevel = definition.upcasting.amountPerLevel;
    const levelsAbove = spellLevel - spell.level;
    if (effect.effect?.amount) {
      effect.effect.amount += bonusPerLevel * levelsAbove;
    }
  }
  
  return effect;
}

/**
 * Calculate healing amount for a healing spell
 */
export function calculateHealing(spell, caster, spellLevel) {
  const definition = getSpellEffectDefinition(spell);
  if (!definition.healing) return 0;
  
  let healingDice = definition.healing.dice;
  
  // Handle upcasting
  if (definition.upcasting?.dicePerLevel && spellLevel > spell.level) {
    const levelsAbove = spellLevel - spell.level;
    const extraDice = definition.upcasting.dicePerLevel;
    // Parse existing dice and add extra
    const match = healingDice.match(/(\d+)d(\d+)/);
    if (match) {
      const extraMatch = extraDice.match(/(\d+)d(\d+)/);
      if (extraMatch) {
        const totalDice = parseInt(match[1]) + (parseInt(extraMatch[1]) * levelsAbove);
        healingDice = `${totalDice}d${match[2]}`;
      }
    }
  }
  
  // Roll healing
  let total = 0;
  const diceMatch = healingDice.match(/(\d+)d(\d+)/);
  if (diceMatch) {
    const numDice = parseInt(diceMatch[1]);
    const dieSize = parseInt(diceMatch[2]);
    for (let i = 0; i < numDice; i++) {
      total += Math.floor(Math.random() * dieSize) + 1;
    }
  }
  
  // Add spellcasting modifier
  if (definition.healing.addModifier === 'spellcasting') {
    const spellAbility = caster.spellcasting?.ability || 'wisdom';
    const abilityScore = caster.abilityScores?.[spellAbility]?.base || 
                        caster.abilityScores?.[spellAbility] || 10;
    const modifier = Math.floor((abilityScore - 10) / 2);
    total += modifier;
  }
  
  return Math.max(1, total);
}

/**
 * Calculate bonus value (handles both fixed and dice bonuses)
 */
export function calculateBonusValue(bonus) {
  if (typeof bonus.value === 'number') {
    return bonus.value;
  }
  
  // Handle dice notation (e.g., '1d4', '-1d4')
  if (typeof bonus.value === 'string') {
    const isNegative = bonus.value.startsWith('-');
    const diceStr = isNegative ? bonus.value.slice(1) : bonus.value;
    const match = diceStr.match(/(\d+)d(\d+)/);
    if (match) {
      const numDice = parseInt(match[1]);
      const dieSize = parseInt(match[2]);
      let total = 0;
      for (let i = 0; i < numDice; i++) {
        total += Math.floor(Math.random() * dieSize) + 1;
      }
      return isNegative ? -total : total;
    }
  }
  
  return 0;
}

/**
 * Get total bonus for a specific type from active effects
 */
export function getTotalBonus(activeEffects, entityId, bonusType) {
  const effects = activeEffects.get?.(entityId) || activeEffects[entityId] || [];
  let total = 0;
  let rolls = [];
  
  for (const effect of effects) {
    if (!effect.bonuses) continue;
    
    for (const bonus of effect.bonuses) {
      if (bonus.type === bonusType) {
        // Check if this is a limited use bonus
        if (bonus.uses !== undefined && bonus.usesRemaining !== undefined && bonus.usesRemaining <= 0) {
          continue;
        }
        
        const value = calculateBonusValue(bonus);
        total += value;
        rolls.push({ source: effect.spellName, value, dice: bonus.value });
      }
    }
  }
  
  return { total, rolls };
}

/**
 * Check if entity has a specific condition from effects
 */
export function hasEffectCondition(activeEffects, entityId, condition) {
  const effects = activeEffects.get?.(entityId) || activeEffects[entityId] || [];
  
  for (const effect of effects) {
    if (effect.conditions?.includes(condition)) {
      return true;
    }
    // Check for immunity conditions
    if (condition === 'frightened' && effect.conditions?.includes('immuneFrightened')) {
      return 'immune';
    }
  }
  
  return false;
}

/**
 * Get all active effects for an entity
 */
export function getActiveEffects(activeEffects, entityId) {
  return activeEffects.get?.(entityId) || activeEffects[entityId] || [];
}

/**
 * Check if entity is concentrating on a spell
 */
export function getConcentrationSpell(activeEffects, entityId) {
  const effects = activeEffects.get?.(entityId) || activeEffects[entityId] || [];
  
  for (const effect of effects) {
    if (effect.concentration && effect.casterId === entityId) {
      return effect;
    }
  }
  
  return null;
}

/**
 * Process effects at the start of a turn
 */
export function processEffectsOnTurnStart(activeEffects, entityId, currentRound) {
  const effects = activeEffects.get?.(entityId) || activeEffects[entityId] || [];
  const results = [];
  
  for (const effect of effects) {
    // Process special turn-start effects
    if (effect.special?.tempHPPerTurn) {
      results.push({
        type: 'tempHP',
        amount: effect.special.tempHPPerTurn,
        source: effect.spellName
      });
    }
    
    // Check for expired effects
    if (effect.expiresRound && currentRound > effect.expiresRound) {
      results.push({
        type: 'expired',
        effectId: effect.id,
        source: effect.spellName
      });
    }
  }
  
  return results;
}

/**
 * Process effects at the end of a turn
 */
export function processEffectsOnTurnEnd(activeEffects, entityId, currentRound) {
  const effects = activeEffects.get?.(entityId) || activeEffects[entityId] || [];
  const results = [];
  
  for (const effect of effects) {
    // Check for repeat saves at end of turn
    if (effect.savingThrow?.repeatEnd) {
      results.push({
        type: 'repeatSave',
        effectId: effect.id,
        saveType: effect.savingThrow.type,
        source: effect.spellName
      });
    }
  }
  
  return results;
}

export default {
  EFFECT_TYPES,
  BONUS_TYPES,
  SPELL_EFFECT_DEFINITIONS,
  getSpellEffectType,
  getSpellEffectDefinition,
  createSpellEffect,
  calculateHealing,
  calculateBonusValue,
  getTotalBonus,
  hasEffectCondition,
  getActiveEffects,
  getConcentrationSpell,
  processEffectsOnTurnStart,
  processEffectsOnTurnEnd
};
