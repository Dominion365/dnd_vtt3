/**
 * Character Actions Utility
 * Derives available actions from character data for the HUD
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';
import { normalizeDamageType, getWeaponDamageType } from './damageTypeUtils.js';
import { getMartialArtsDie, getMaxFocusPoints, getFocusSaveDC, getFlurryStrikes, getPatientDefenseTempHP } from './monkUtils.js';
import { 
  getMaxSecondWindUses, 
  getSecondWindHealing, 
  getTacticalShiftSpeed,
  getMaxActionSurgeUses, 
  getExtraAttackCount,
  getMaxIndomitableUses,
  getIndomitableBonus,
  getSuperiorityDiceCount,
  getSuperiorityDieType,
  getManeuverSaveDC,
  getPsionicEnergyDiceCount,
  getPsionicEnergyDieType,
  getPsionicSaveDC,
  getChampionCritRange
} from './fighterUtils.js';
import {
  getMaxRageUses,
  getRageDamageBonus,
  getBrutalStrikeDamage,
  getBrutalStrikeEffectCount,
  getAvailableBrutalStrikeEffects,
  getRelentlessRageDC,
  getRelentlessRageHP,
  getInstinctivePounceMovement,
  getBarbarianSaveDC,
  getDivineFuryDamage
} from './barbarianUtils.js';

/**
 * Action type constants
 */
export const ACTION_TYPES = {
  ATTACK: 'attack',
  SPELL: 'spell',
  CANTRIP: 'cantrip',
  FEATURE: 'feature',
  STANDARD: 'standard',
  BONUS: 'bonus',
  REACTION: 'reaction'
};

/**
 * Standard D&D 5e actions available to all characters
 */
export const STANDARD_ACTIONS = [
  { id: 'dash', name: 'Dash', icon: '🏃', type: 'DASH', description: 'Double your movement speed this turn.', actionType: 'action' },
  { id: 'dodge', name: 'Dodge', icon: '🛡️', type: 'DODGE', description: 'Attacks against you have disadvantage until your next turn.', actionType: 'action' },
  { id: 'help', name: 'Help', icon: '🤝', type: 'HELP', description: 'Give an ally advantage on their next attack, or stabilize a dying ally with a DC 10 Medicine check.', actionType: 'action' },
  { id: 'hide', name: 'Hide', icon: '👁️', type: 'HIDE', description: 'Make a Stealth check to become hidden.', actionType: 'action' },
  { id: 'ready', name: 'Ready', icon: '⏸️', type: 'READY', description: 'Prepare an action to trigger on a specific condition.', actionType: 'action' },
  { id: 'grapple', name: 'Grapple', icon: '🤼', type: 'GRAPPLE', description: 'Attempt to grapple a creature (replaces one attack).', actionType: 'attack' },
  { id: 'shove', name: 'Shove', icon: '💪', type: 'SHOVE', description: 'Push a creature 5ft or knock them prone (replaces one attack).', actionType: 'attack' },
  { id: 'disengage', name: 'Disengage', icon: '🚫', type: 'DISENGAGE', description: 'Your movement doesn\'t provoke opportunity attacks.', actionType: 'action' },
  { id: 'use-object', name: 'Use Object', icon: '📦', type: 'USE_OBJECT', description: 'Interact with an object or use an item.', actionType: 'action' }
];

/**
 * Get weapon attack data from equipped weapon
 * @param {Object} character - Character object
 * @param {Object} weapon - Weapon item
 * @param {string} hand - 'mainHand' or 'offHand'
 * @returns {Object} - Attack action data
 */
export function getWeaponAttack(character, weapon, hand = 'mainHand') {
  if (!weapon) return null;
  
  const profBonus = calculateProficiencyBonus(character.level);
  
  // Determine if DEX or STR based weapon
  const isRanged = weapon.weaponType === 'ranged' || weapon.range?.long;
  const isFinesse = weapon.property?.includes('F') || weapon.properties?.includes('finesse');
  
  const strMod = calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength));
  const dexMod = calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity));
  
  let abilityMod = strMod;
  let abilityUsed = 'STR';
  
  if (isRanged) {
    abilityMod = dexMod;
    abilityUsed = 'DEX';
  } else if (isFinesse) {
    // Use higher of STR or DEX
    if (dexMod > strMod) {
      abilityMod = dexMod;
      abilityUsed = 'DEX';
    }
  }
  
  const attackBonus = abilityMod + profBonus;
  const damageBonus = abilityMod;
  
  // Get damage dice
  const damageDice = weapon.dmg1 || weapon.damage || '1d4';
  // Normalize damage type - converts 'P', 'S', 'B' abbreviations to full names
  const damageType = getWeaponDamageType(weapon, 'bludgeoning');
  
  return {
    id: `attack-${hand}-${weapon.name?.toLowerCase().replace(/\s+/g, '-')}`,
    name: weapon.name || 'Weapon',
    icon: isRanged ? '🏹' : '⚔️',
    type: 'WEAPON_ATTACK',
    actionType: 'attack',
    hand,
    weapon,
    attackBonus,
    damageBonus,
    damageDice,
    damageType,
    abilityUsed,
    range: weapon.range || (isRanged ? '80/320' : '5 ft'),
    description: `Attack with ${weapon.name}. +${attackBonus} to hit, ${damageDice}${damageBonus >= 0 ? '+' : ''}${damageBonus} ${damageType} damage.`
  };
}

/**
 * Get unarmed strike data
 * Per 5e rules: "On a hit, an unarmed strike deals bludgeoning damage equal to 1 + your Strength modifier."
 * You are proficient with your unarmed strikes.
 * XPHB 2024 Monk: Martial Arts die is 1d6/1d8/1d10/1d12 based on level
 * @param {Object} character - Character object
 * @returns {Object} - Unarmed strike action data
 */
export function getUnarmedStrike(character) {
  const profBonus = calculateProficiencyBonus(character.level);
  const strMod = calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength));
  const dexMod = calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity));
  
  // Check for Monk's Martial Arts
  const isMonk = (character.class || character.characterClass) === 'Monk';
  let damageDice;
  let abilityMod = strMod;
  let abilityUsed = 'STR';
  
  if (isMonk) {
    // Monk uses DEX or STR, whichever is higher (Dexterous Attacks)
    abilityMod = Math.max(strMod, dexMod);
    abilityUsed = dexMod > strMod ? 'DEX' : 'STR';
    
    // XPHB 2024 Martial Arts die progression: 1d6 → 1d8 → 1d10 → 1d12
    damageDice = getMartialArtsDie(character.level);
  } else {
    // Non-monk unarmed strike: 1 + STR modifier (5e PHB p.195)
    // Format as "1d1" so the damage parser can handle it correctly
    // The damage will be: roll 1d1 (always 1) + abilityMod = 1 + STR mod
    damageDice = '1d1';
  }
  
  const attackBonus = abilityMod + profBonus;
  
  // Calculate total damage for description
  const damageDisplay = isMonk 
    ? `${damageDice}${abilityMod >= 0 ? '+' : ''}${abilityMod}`
    : `${1 + abilityMod}`;
  
  return {
    id: 'unarmed-strike',
    name: 'Unarmed Strike',
    icon: '👊',
    type: 'UNARMED_STRIKE',
    actionType: 'attack',
    attackBonus,
    damageBonus: abilityMod,
    damageDice,
    damageType: 'bludgeoning',
    abilityUsed,
    range: '5 ft',
    description: `Unarmed strike. +${attackBonus} to hit, ${damageDisplay} bludgeoning damage.`
  };
}

/**
 * Get spell action data
 * @param {Object} character - Character object
 * @param {Object} spell - Spell object
 * @returns {Object} - Spell action data
 */
export function getSpellAction(character, spell) {
  if (!spell) return null;
  
  const profBonus = calculateProficiencyBonus(character.level);
  const spellAbility = character.spellcasting?.ability || 'intelligence';
  const abilityMod = calculateAbilityModifier(getTotalAbilityScore(character.abilityScores[spellAbility]));
  
  const spellSaveDC = 8 + profBonus + abilityMod;
  const spellAttackBonus = profBonus + abilityMod;
  
  // Determine action type from casting time
  let actionType = 'action';
  if (spell.castingTime?.toLowerCase().includes('bonus')) {
    actionType = 'bonus';
  } else if (spell.castingTime?.toLowerCase().includes('reaction')) {
    actionType = 'reaction';
  }
  
  // Get icon based on spell school
  const schoolIcons = {
    'Abjuration': '🛡️',
    'Conjuration': '✨',
    'Divination': '👁️',
    'Enchantment': '💫',
    'Evocation': '🔥',
    'Illusion': '🌫️',
    'Necromancy': '💀',
    'Transmutation': '🔄'
  };
  
  const icon = schoolIcons[spell.school] || '✨';
  
  return {
    id: `spell-${spell.id || spell.name?.toLowerCase().replace(/\s+/g, '-')}`,
    name: spell.name,
    icon,
    type: spell.level === 0 ? 'CAST_CANTRIP' : 'CAST_SPELL',
    actionType,
    spell,
    spellLevel: spell.level,
    spellSaveDC,
    spellAttackBonus,
    school: spell.school,
    concentration: spell.concentration,
    ritual: spell.ritual,
    range: spell.range || 'Self',
    castingTime: spell.castingTime || '1 action',
    duration: spell.duration || 'Instantaneous',
    description: spell.description || `Cast ${spell.name}.`,
    damage: spell.damage,
    healing: spell.healing,
    _castFromScriptorium: spell._castFromScriptorium,
    _scriptoriumSpellId: spell._scriptoriumSpellId,
    _scriptoriumSourceItemId: spell._scriptoriumSourceItemId,
    _scriptoriumUsesRemaining: spell._scriptoriumUsesRemaining
  };
}

/**
 * Feature effect type constants
 * These define what happens when a feature is activated
 */
export const FEATURE_EFFECT_TYPES = {
  SELF_BUFF: 'self_buff',        // Adds condition/buff to self (Rage, Dodge)
  HEAL_SELF: 'heal_self',        // Heals the user (Second Wind, Lay on Hands on self)
  HEAL_OTHER: 'heal_other',      // Heals another target (requires targeting)
  DAMAGE_TARGET: 'damage_target', // Deals damage to target (requires targeting)
  SAVE_TARGET: 'save_target',     // Forces save on target (requires targeting)
  UTILITY: 'utility',             // General utility (Cunning Action, etc)
  PASSIVE: 'passive',             // Always active, no activation needed
  TOGGLE: 'toggle',               // Toggle on/off (Rage, Wild Shape)
  RESOURCE_POOL: 'resource_pool'  // Pool of points to spend (Ki, Lay on Hands)
};

/**
 * Known class features configuration
 * Maps feature names to their activation behavior
 */
const KNOWN_FEATURES = {
  // Barbarian (XPHB 2024)
  'rage': { 
    actionType: 'bonus', 
    icon: '😤', 
    effectType: FEATURE_EFFECT_TYPES.TOGGLE,
    condition: 'raging',
    duration: 10, // rounds (1 minute)
    grantsResistance: ['bludgeoning', 'piercing', 'slashing'],
    grantsAdvantage: ['strength_checks', 'strength_saves'],
    grantsBonusDamage: true,  // Uses getRageDamageBonus(level)
    noConcentration: true,
    noSpellcasting: true,
    grantsInstinctivePounce: true  // Level 7+: Move half speed
  },
  'reckless attack': { 
    actionType: 'free', 
    icon: '💥', 
    effectType: FEATURE_EFFECT_TYPES.SELF_BUFF,
    condition: 'reckless',
    duration: 1,
    grantsAdvantage: ['strength_melee_attacks'],
    enemiesGainAdvantage: true
  },
  'danger sense': { actionType: 'passive', icon: '⚠️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'unarmored defense': { actionType: 'passive', icon: '🛡️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'primal knowledge': { actionType: 'passive', icon: '🌲', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'fast movement': { actionType: 'passive', icon: '🏃', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'feral instinct': { actionType: 'passive', icon: '🐺', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'instinctive pounce': { 
    actionType: 'free', 
    icon: '🦁', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    triggeredOnRage: true
  },
  'brutal strike': { 
    actionType: 'free', 
    icon: '💀', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    requiresReckless: true,
    forgoAdvantage: true,
    opensEffectSelector: true
  },
  'relentless rage': { 
    actionType: 'free', 
    icon: '🔥', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    triggeredOnZeroHP: true,
    requiresRaging: true,
    saveDC: 'relentless',  // Starts at 10, +5 per use
    saveAbility: 'constitution'
  },
  'persistent rage': { actionType: 'passive', icon: '♾️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'indomitable might': { actionType: 'passive', icon: '💪', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'primal champion': { actionType: 'passive', icon: '👑', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // Berserker subclass
  'frenzy': { 
    actionType: 'bonus', 
    icon: '⚔️😤', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    requiresRaging: true,
    grantsExtraAttack: true
  },
  'mindless rage': { actionType: 'passive', icon: '🧠', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'retaliation': { 
    actionType: 'reaction', 
    icon: '↩️⚔️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    triggeredOnDamage: true
  },
  'intimidating presence': { 
    actionType: 'bonus', 
    icon: '😨', 
    effectType: FEATURE_EFFECT_TYPES.SAVE_TARGET,
    saveDC: 'barbarian',
    saveAbility: 'wisdom',
    condition: 'frightened',
    duration: 10
  },
  // Wild Heart subclass
  'rage of the wilds': { 
    actionType: 'free', 
    icon: '�', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    requiresRaging: true,
    opensAspectSelector: true,
    choices: ['bear', 'eagle', 'wolf']
  },
  'aspect of the wilds': { actionType: 'passive', icon: '🦉', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'power of the wilds': { 
    actionType: 'free', 
    icon: '🐻💫', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    requiresRaging: true,
    targetsAlly: true
  },
  // World Tree subclass
  'vitality of the tree': { 
    actionType: 'free', 
    icon: '🌳💚', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    triggeredOnRage: true,
    grantsTempHP: true
  },
  'branches of the tree': { 
    actionType: 'bonus', 
    icon: '🌳✨', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    requiresRaging: true,
    teleport: 60
  },
  'battering roots': { 
    actionType: 'free', 
    icon: '🌳💥', 
    effectType: FEATURE_EFFECT_TYPES.SAVE_TARGET,
    requiresRaging: true,
    saveDC: 'barbarian',
    saveAbility: 'strength',
    onFailPush: 10,
    onFailProne: true
  },
  'travel along the tree': { 
    actionType: 'action', 
    icon: '🌳�', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY
  },
  // Zealot subclass
  'divine fury': { 
    actionType: 'free', 
    icon: '⚡', 
    effectType: FEATURE_EFFECT_TYPES.DAMAGE_TARGET,
    requiresRaging: true,
    oncePerTurn: true,
    damageType: ['necrotic', 'radiant']
  },
  'warrior of the gods': { actionType: 'passive', icon: '✝️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'fanatical focus': { 
    actionType: 'free', 
    icon: '🎯', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    requiresRaging: true,
    rerollSave: true,
    oncePerRage: true
  },
  'zealous presence': { 
    actionType: 'bonus', 
    icon: '✨🙏', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    grantsAdvantageToAllies: true,
    range: 60
  },
  'rage of the gods': { 
    actionType: 'free', 
    icon: '⚡💀', 
    effectType: FEATURE_EFFECT_TYPES.DAMAGE_TARGET,
    requiresRaging: true,
    oncePerTurn: true,
    areaEffect: true,
    areaRadius: 10
  },
  
  // Fighter (XPHB 2024)
  'action surge': { 
    actionType: 'free', 
    icon: '⚡', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    grantsExtraAction: true,
    usesPerTurn: 1
  },
  'second wind': { 
    actionType: 'bonus', 
    icon: '💨', 
    effectType: FEATURE_EFFECT_TYPES.HEAL_SELF,
    healing: { dice: '1d10', addLevel: true },
    grantsTacticalShift: true  // Level 5+: Move half speed without OA
  },
  'indomitable': { 
    actionType: 'reaction', 
    icon: '🛡️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    rerollSave: true,
    addLevelBonus: true
  },
  'fighting style': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'extra attack': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'tactical mind': { 
    actionType: 'free', 
    icon: '🧠', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    usesSecondWind: true  // Uses Second Wind instead of healing
  },
  'tactical shift': { actionType: 'passive', icon: '🏃', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'tactical master': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'studied attacks': { actionType: 'passive', icon: '🎯', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'weapon mastery': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // Battle Master
  'combat superiority': { 
    actionType: 'varies', 
    icon: '🎖️', 
    effectType: FEATURE_EFFECT_TYPES.RESOURCE_POOL,
    isSuperiority: true
  },
  'maneuver': { 
    actionType: 'free', 
    icon: '🎖️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costSuperiority: 1
  },
  'know your enemy': { 
    actionType: 'action', 
    icon: '👁️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  'relentless': { actionType: 'passive', icon: '♾️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // Champion
  'improved critical': { actionType: 'passive', icon: '💥', effectType: FEATURE_EFFECT_TYPES.PASSIVE, critRange: 19 },
  'heroic warrior': { actionType: 'passive', icon: '💥', effectType: FEATURE_EFFECT_TYPES.PASSIVE, critRange: 18 },
  'superior critical': { actionType: 'passive', icon: '💥', effectType: FEATURE_EFFECT_TYPES.PASSIVE, critRange: 17 },
  'additional fighting style': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'survivor': { actionType: 'passive', icon: '💚', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // Eldritch Knight
  'war magic': { actionType: 'passive', icon: '⚔️✨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'eldritch strike': { actionType: 'passive', icon: '⚔️💫', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'arcane charge': { actionType: 'passive', icon: '⚡✨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'improved war magic': { actionType: 'passive', icon: '⚔️🔮', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // Psi Warrior
  'psionic power': { 
    actionType: 'varies', 
    icon: '🧠', 
    effectType: FEATURE_EFFECT_TYPES.RESOURCE_POOL,
    isPsionicEnergy: true
  },
  'protective field': { 
    actionType: 'reaction', 
    icon: '🛡️🧠', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costPsionicEnergy: 1
  },
  'psionic strike': { 
    actionType: 'free', 
    icon: '⚔️🧠', 
    effectType: FEATURE_EFFECT_TYPES.DAMAGE_TARGET,
    costPsionicEnergy: 1
  },
  'telekinetic movement': { 
    actionType: 'action', 
    icon: '🖐️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costPsionicEnergy: 1
  },
  'telekinetic adept': { actionType: 'passive', icon: '🧠', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'guarded mind': { actionType: 'passive', icon: '🧠🛡️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'bulwark of force': { 
    actionType: 'reaction', 
    icon: '🛡️✨', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costPsionicEnergy: 1
  },
  'telekinetic master': { 
    actionType: 'action', 
    icon: '🧠💫', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costPsionicEnergy: 2
  },
  
  // Rogue
  'sneak attack': { actionType: 'passive', icon: '🗡️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'cunning action': { 
    actionType: 'bonus', 
    icon: '🏃', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    options: ['Dash', 'Disengage', 'Hide']
  },
  'uncanny dodge': { 
    actionType: 'reaction', 
    icon: '↩️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  'evasion': { actionType: 'passive', icon: '💨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'reliable talent': { actionType: 'passive', icon: '🎯', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'blindsense': { actionType: 'passive', icon: '👁️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'slippery mind': { actionType: 'passive', icon: '🧠', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'elusive': { actionType: 'passive', icon: '🌀', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'stroke of luck': { actionType: 'free', icon: '��', effectType: FEATURE_EFFECT_TYPES.UTILITY },
  
  // Monk (XPHB 2024 - Focus Points instead of Ki)
  'focus points': { 
    actionType: 'varies', 
    icon: '🔮', 
    effectType: FEATURE_EFFECT_TYPES.RESOURCE_POOL 
  },
  'flurry of blows': { 
    actionType: 'bonus', 
    icon: '👊', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costFocusPoints: 1,
    requiresAttack: true
  },
  'patient defense': { 
    actionType: 'bonus', 
    icon: '🛡️', 
    effectType: FEATURE_EFFECT_TYPES.SELF_BUFF,
    costFocusPoints: 1,
    condition: 'dodging',
    grantsDisengage: true,
    duration: 1
  },
  'step of the wind': { 
    actionType: 'bonus', 
    icon: '💨', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costFocusPoints: 1,
    grantsDisengage: true,
    grantsDash: true
  },
  'stunning strike': { 
    actionType: 'free', 
    icon: '✨', 
    effectType: FEATURE_EFFECT_TYPES.SAVE_TARGET,
    costFocusPoints: 1,
    condition: 'stunned',
    saveDC: 'focus',
    saveAbility: 'constitution',
    oncePerTurn: true
  },
  'deflect attacks': { 
    actionType: 'reaction', 
    icon: '🛡️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costFocusPoints: 1,
    costOptional: true  // Only costs FP if redirecting
  },
  'deflect missiles': { 
    actionType: 'reaction', 
    icon: '🎯', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  'slow fall': { 
    actionType: 'reaction', 
    icon: '🍂', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  'uncanny metabolism': {
    actionType: 'free',
    icon: '💫',
    effectType: FEATURE_EFFECT_TYPES.HEAL_SELF,
    triggeredOnInitiative: true
  },
  'martial arts': { actionType: 'passive', icon: '🥋', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'unarmored defense': { actionType: 'passive', icon: '🧘', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'unarmored movement': { actionType: 'passive', icon: '🏃', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'empowered strikes': { actionType: 'passive', icon: '✨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'evasion': { actionType: 'passive', icon: '💨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'acrobatic movement': { actionType: 'passive', icon: '🏃', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'self-restoration': { actionType: 'passive', icon: '🧘', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'disciplined survivor': { actionType: 'passive', icon: '💎', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'perfect focus': { actionType: 'passive', icon: '🔮', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'superior defense': { 
    actionType: 'free', 
    icon: '🛡️', 
    effectType: FEATURE_EFFECT_TYPES.SELF_BUFF,
    costFocusPoints: 3,
    condition: 'superior_defense',
    duration: 10 // 1 minute = 10 rounds
  },
  'body and mind': { actionType: 'passive', icon: '🌟', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // Monk subclass features - Warrior of Mercy
  "physician's touch": { actionType: 'free', icon: '�', effectType: FEATURE_EFFECT_TYPES.UTILITY },
  'flurry of healing and harm': { actionType: 'passive', icon: '⚕️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'hand of ultimate mercy': { 
    actionType: 'action', 
    icon: '🤲', 
    effectType: FEATURE_EFFECT_TYPES.HEAL_OTHER,
    costFocusPoints: 4
  },
  // Monk subclass features - Warrior of Shadow
  'shadow arts': { 
    actionType: 'action', 
    icon: '🌑', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costFocusPoints: 2
  },
  'shadow step': { 
    actionType: 'bonus', 
    icon: '👤', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY
  },
  'cloak of shadows': { 
    actionType: 'bonus', 
    icon: '🌫️', 
    effectType: FEATURE_EFFECT_TYPES.SELF_BUFF,
    condition: 'invisible'
  },
  'opportunist': { actionType: 'reaction', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.UTILITY },
  // Monk subclass features - Warrior of Elements
  'elemental disciplines': { 
    actionType: 'action', 
    icon: '🌀', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costFocusPoints: 'varies'
  },
  'elemental burst': { 
    actionType: 'bonus', 
    icon: '💥', 
    effectType: FEATURE_EFFECT_TYPES.DAMAGE_TARGET,
    costFocusPoints: 2,
    areaEffect: true
  },
  'stride of the elements': { actionType: 'passive', icon: '🌊', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'elemental epitome': { 
    actionType: 'bonus', 
    icon: '🔥', 
    effectType: FEATURE_EFFECT_TYPES.TOGGLE,
    costFocusPoints: 4
  },
  // Monk subclass features - Warrior of Open Hand
  'open hand technique': { actionType: 'free', icon: '🤚', effectType: FEATURE_EFFECT_TYPES.UTILITY },
  'wholeness of body': { 
    actionType: 'bonus', 
    icon: '💚', 
    effectType: FEATURE_EFFECT_TYPES.HEAL_SELF
  },
  'fleet step': { actionType: 'passive', icon: '💨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'quivering palm': { 
    actionType: 'free', 
    icon: '🖐️', 
    effectType: FEATURE_EFFECT_TYPES.SAVE_TARGET,
    costFocusPoints: 4,
    saveDC: 'focus',
    saveAbility: 'constitution'
  },
  // Legacy Ki features (for backwards compatibility)
  'ki': { 
    actionType: 'varies', 
    icon: '🔮', 
    effectType: FEATURE_EFFECT_TYPES.RESOURCE_POOL 
  },
  'stillness of mind': { actionType: 'action', icon: '�🧘', effectType: FEATURE_EFFECT_TYPES.UTILITY },
  'purity of body': { actionType: 'passive', icon: '✨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'tongue of the sun and moon': { actionType: 'passive', icon: '🗣️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'diamond soul': { actionType: 'passive', icon: '💎', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'timeless body': { actionType: 'passive', icon: '⏳', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'empty body': { 
    actionType: 'action', 
    icon: '👻', 
    effectType: FEATURE_EFFECT_TYPES.SELF_BUFF,
    costFocusPoints: 4
  },
  'perfect self': { actionType: 'passive', icon: '🌟', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  
  // Paladin
  'lay on hands': { 
    actionType: 'action', 
    icon: '🤲', 
    effectType: FEATURE_EFFECT_TYPES.RESOURCE_POOL,
    canTargetSelf: true,
    canTargetOther: true
  },
  'divine sense': { 
    actionType: 'action', 
    icon: '✨', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  'divine smite': { 
    actionType: 'free', 
    icon: '⚔️', 
    effectType: FEATURE_EFFECT_TYPES.DAMAGE_TARGET,
    spellSlotCost: true
  },
  'channel divinity': { 
    actionType: 'action', 
    icon: '✝️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    options: ['Sacred Weapon', 'Turn the Unholy', 'Abjure Enemy', 'Vow of Enmity']
  },
  'aura of protection': { actionType: 'passive', icon: '🛡️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'aura of courage': { actionType: 'passive', icon: '❤️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'improved divine smite': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'cleansing touch': { 
    actionType: 'action', 
    icon: '✋', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  
  // Cleric (XPHB 2024)
  'channel divinity': { 
    actionType: 'varies', 
    icon: '✝️', 
    effectType: FEATURE_EFFECT_TYPES.RESOURCE_POOL,
    isChannelDivinity: true
  },
  'divine spark': { 
    actionType: 'action', 
    icon: '✨', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costChannelDivinity: 1,
    requiresChoice: true,
    choices: ['heal', 'damage']
  },
  'turn undead': { 
    actionType: 'action', 
    icon: '☀️', 
    effectType: FEATURE_EFFECT_TYPES.SAVE_TARGET,
    costChannelDivinity: 1,
    areaEffect: true,
    saveDC: 'cleric',
    saveAbility: 'wisdom'
  },
  'sear undead': { actionType: 'passive', icon: '🔥', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'destroy undead': { actionType: 'passive', icon: '💀', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'divine intervention': { 
    actionType: 'action', 
    icon: '🙏', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    opensSpellSelector: true,
    maxSpellLevel: 5
  },
  'greater divine intervention': { 
    actionType: 'action', 
    icon: '🌟', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    opensSpellSelector: true,
    canCastWish: true
  },
  'blessed strikes': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'divine strike': { actionType: 'passive', icon: '⚔️✨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'potent spellcasting': { actionType: 'passive', icon: '📿', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // Life Domain
  'disciple of life': { actionType: 'passive', icon: '💚', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'blessed healer': { actionType: 'passive', icon: '💚', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'supreme healing': { actionType: 'passive', icon: '💚', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // Light Domain
  'warding flare': { 
    actionType: 'reaction', 
    icon: '💡', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    imposesDisadvantage: true
  },
  'improved flare': { actionType: 'passive', icon: '💡', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'corona of light': { 
    actionType: 'action', 
    icon: '☀️', 
    effectType: FEATURE_EFFECT_TYPES.DAMAGE_TARGET,
    costChannelDivinity: 1,
    areaEffect: true
  },
  // Trickery Domain
  'blessing of the trickster': { 
    actionType: 'action', 
    icon: '🎭', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    targetsAlly: true
  },
  'invoke duplicity': { 
    actionType: 'bonus', 
    icon: '👤', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costChannelDivinity: 1
  },
  'improved duplicity': { actionType: 'passive', icon: '👥', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  // War Domain
  'war priest': { 
    actionType: 'bonus', 
    icon: '⚔️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    grantsExtraAttack: true
  },
  "war god's blessing": { 
    actionType: 'reaction', 
    icon: '⚔️✨', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    costChannelDivinity: 1,
    targetsAlly: true,
    attackBonus: 10
  },
  'avatar of battle': { actionType: 'passive', icon: '🛡️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  
  // Wizard
  'arcane recovery': { 
    actionType: 'action', 
    icon: '📚', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    restoresSpellSlots: true
  },
  'spell mastery': { actionType: 'passive', icon: '📖', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'signature spells': { actionType: 'passive', icon: '✒️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  
  // Sorcerer
  'font of magic': { 
    actionType: 'bonus', 
    icon: '💫', 
    effectType: FEATURE_EFFECT_TYPES.RESOURCE_POOL 
  },
  'metamagic': { 
    actionType: 'free', 
    icon: '🔮', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    options: ['Careful Spell', 'Distant Spell', 'Empowered Spell', 'Extended Spell', 
              'Heightened Spell', 'Quickened Spell', 'Subtle Spell', 'Twinned Spell']
  },
  'sorcerous restoration': { actionType: 'passive', icon: '✨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  
  // Warlock
  'eldritch invocations': { actionType: 'passive', icon: '👁️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'pact boon': { actionType: 'passive', icon: '📜', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'mystic arcanum': { actionType: 'passive', icon: '🌙', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'eldritch master': { 
    actionType: 'action', 
    icon: '🌌', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    restoresSpellSlots: true
  },
  
  // Bard
  'bardic inspiration': { 
    actionType: 'bonus', 
    icon: '🎵', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    targetsAlly: true
  },
  'jack of all trades': { actionType: 'passive', icon: '🃏', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'song of rest': { actionType: 'passive', icon: '🎶', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'countercharm': { 
    actionType: 'action', 
    icon: '🎼', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  'magical secrets': { actionType: 'passive', icon: '📖', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'superior inspiration': { actionType: 'passive', icon: '🌟', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  
  // Druid
  'wild shape': { 
    actionType: 'action', 
    icon: '🐺', 
    effectType: FEATURE_EFFECT_TYPES.TOGGLE,
    opensShapeSelector: true
  },
  'wild shape (moon)': { 
    actionType: 'bonus', 
    icon: '🌙', 
    effectType: FEATURE_EFFECT_TYPES.TOGGLE,
    opensShapeSelector: true
  },
  'timeless body (druid)': { actionType: 'passive', icon: '🌿', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'beast spells': { actionType: 'passive', icon: '🐾', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'archdruid': { actionType: 'passive', icon: '🌳', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  
  // Ranger
  'favored enemy': { actionType: 'passive', icon: '🎯', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'natural explorer': { actionType: 'passive', icon: '🌲', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'primeval awareness': { 
    actionType: 'action', 
    icon: '👁️', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY,
    spellSlotCost: true
  },
  'hide in plain sight': { 
    actionType: 'action', 
    icon: '🌿', 
    effectType: FEATURE_EFFECT_TYPES.SELF_BUFF 
  },
  'vanish': { actionType: 'bonus', icon: '👻', effectType: FEATURE_EFFECT_TYPES.UTILITY },
  'feral senses': { actionType: 'passive', icon: '🐺', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'foe slayer': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  
  // Racial features
  'breath weapon': { 
    actionType: 'action', 
    icon: '🐲', 
    effectType: FEATURE_EFFECT_TYPES.DAMAGE_TARGET,
    areaEffect: true,
    saveDC: 'breath'
  },
  'relentless endurance': { 
    actionType: 'reaction', 
    icon: '💪', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  'savage attacks': { actionType: 'passive', icon: '⚔️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'lucky': { 
    actionType: 'free', 
    icon: '🍀', 
    effectType: FEATURE_EFFECT_TYPES.UTILITY 
  },
  'brave': { actionType: 'passive', icon: '❤️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'halfling nimbleness': { actionType: 'passive', icon: '🏃', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'darkvision': { actionType: 'passive', icon: '👁️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'fey ancestry': { actionType: 'passive', icon: '🧝', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'trance': { actionType: 'passive', icon: '💤', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'stonecunning': { actionType: 'passive', icon: '🪨', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'dwarven resilience': { actionType: 'passive', icon: '🛡️', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'gnome cunning': { actionType: 'passive', icon: '🧠', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'hellish rebuke': { 
    actionType: 'reaction', 
    icon: '🔥', 
    effectType: FEATURE_EFFECT_TYPES.DAMAGE_TARGET 
  },
  'infernal legacy': { actionType: 'passive', icon: '😈', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'healing hands': { 
    actionType: 'action', 
    icon: '🤲', 
    effectType: FEATURE_EFFECT_TYPES.HEAL_OTHER 
  },
  'light bearer': { actionType: 'passive', icon: '💡', effectType: FEATURE_EFFECT_TYPES.PASSIVE },
  'celestial resistance': { actionType: 'passive', icon: '✨', effectType: FEATURE_EFFECT_TYPES.PASSIVE }
};

/**
 * Get feature action data
 * @param {Object} character - Character object
 * @param {Object} feature - Feature object
 * @returns {Object|null} - Feature action data or null if not usable
 */
export function getFeatureAction(character, feature) {
  if (!feature) return null;
  
  const featureNameLower = feature.name?.toLowerCase() || '';
  
  // Look up known feature configuration
  const knownConfig = KNOWN_FEATURES[featureNameLower] || 
                      Object.entries(KNOWN_FEATURES).find(([key]) => 
                        featureNameLower.includes(key) || key.includes(featureNameLower)
                      )?.[1];
  
  // Skip passive features - they don't need activation
  if (knownConfig?.effectType === FEATURE_EFFECT_TYPES.PASSIVE) {
    return null;
  }
  
  // Include features that:
  // 1. Have uses defined (resource-limited features)
  // 2. Are in the known features list with non-passive effect type
  // 3. Have an actionType explicitly defined on the feature
  const hasUses = feature.uses && feature.uses.max > 0;
  const isKnownActivatable = knownConfig && knownConfig.effectType !== FEATURE_EFFECT_TYPES.PASSIVE;
  const hasExplicitActionType = feature.actionType && feature.actionType !== 'passive';
  
  if (!hasUses && !isKnownActivatable && !hasExplicitActionType) return null;
  
  // Determine action type from known config or feature data
  let actionType = 'action';
  if (knownConfig?.actionType && knownConfig.actionType !== 'varies') {
    actionType = knownConfig.actionType;
  } else if (feature.actionType) {
    actionType = feature.actionType.toLowerCase();
  } else if (feature.time) {
    // Parse from casting time format
    const timeStr = typeof feature.time === 'string' ? feature.time : feature.time[0]?.unit;
    if (timeStr?.includes('bonus')) actionType = 'bonus';
    else if (timeStr?.includes('reaction')) actionType = 'reaction';
  }
  
  // Get icon from known config or generate based on feature name
  let icon = knownConfig?.icon || '⭐';
  if (!knownConfig) {
    // Fallback icon detection for unknown features
    if (feature.name.match(/attack|strike|smite/i)) icon = '⚔️';
    else if (feature.name.match(/heal|restore|recovery/i)) icon = '💚';
    else if (feature.name.match(/shield|protect|defense/i)) icon = '🛡️';
    else if (feature.name.match(/fire|flame|burn/i)) icon = '🔥';
    else if (feature.name.match(/lightning|thunder|storm/i)) icon = '⚡';
    else if (feature.name.match(/cold|ice|frost/i)) icon = '❄️';
    else if (feature.name.match(/magic|arcane|spell/i)) icon = '✨';
    else if (feature.name.match(/stealth|hide|shadow/i)) icon = '👤';
    else if (feature.name.match(/speed|dash|movement/i)) icon = '🏃';
  }
  
  // Build the feature action data
  const featureAction = {
    id: `feature-${feature.id || feature.name?.toLowerCase().replace(/\s+/g, '-')}`,
    name: feature.name,
    icon,
    type: 'USE_FEATURE',
    actionType,
    feature,
    uses: feature.uses ? { ...feature.uses } : null,
    source: feature.source,
    description: feature.description || feature.entries?.[0] || `Use ${feature.name}.`,
    // Include effect configuration if known
    effectType: knownConfig?.effectType || FEATURE_EFFECT_TYPES.UTILITY,
    effectConfig: knownConfig ? {
      condition: knownConfig.condition,
      duration: knownConfig.duration,
      healing: knownConfig.healing,
      costKi: knownConfig.costKi,
      spellSlotCost: knownConfig.spellSlotCost,
      grantsExtraAction: knownConfig.grantsExtraAction,
      canTargetSelf: knownConfig.canTargetSelf,
      canTargetOther: knownConfig.canTargetOther,
      targetsAlly: knownConfig.targetsAlly,
      areaEffect: knownConfig.areaEffect,
      options: knownConfig.options,
      opensShapeSelector: knownConfig.opensShapeSelector,
      restoresSpellSlots: knownConfig.restoresSpellSlots,
      saveDC: knownConfig.saveDC
    } : null
  };
  
  return featureAction;
}

/**
 * Get all available actions for a character
 * @param {Object} character - Character object
 * @param {Object} options - Options
 * @param {boolean} options.includeStandard - Include standard actions (default true)
 * @param {boolean} options.includeSpells - Include spell actions (default true)
 * @param {boolean} options.includeFeatures - Include feature actions (default true)
 * @returns {Object} - Categorized actions
 */
export function getCharacterActions(character, options = {}) {
  const {
    includeStandard = true,
    includeSpells = true,
    includeFeatures = true
  } = options;
  
  const actions = {
    attacks: [],
    cantrips: [],
    spells: [],
    features: [],
    standard: includeStandard ? [...STANDARD_ACTIONS] : [],
    bonus: [],
    reactions: []
  };
  
  if (!character) return actions;
  
  // Get weapon attacks
  if (character.equipment?.mainHand) {
    const mainAttack = getWeaponAttack(character, character.equipment.mainHand, 'mainHand');
    if (mainAttack) actions.attacks.push(mainAttack);
  }
  
  if (character.equipment?.offHand && character.equipment.offHand.dmg1) {
    const offAttack = getWeaponAttack(character, character.equipment.offHand, 'offHand');
    if (offAttack) {
      offAttack.actionType = 'bonus'; // Off-hand is bonus action
      actions.attacks.push(offAttack);
    }
  }
  
  // Ranged weapon as alternative
  if (character.equipment?.bow || character.equipment?.range) {
    const rangedWeapon = character.equipment.bow || character.equipment.range;
    const rangedAttack = getWeaponAttack(character, rangedWeapon, 'ranged');
    if (rangedAttack) actions.attacks.push(rangedAttack);
  }
  
  // Always add unarmed strike
  actions.attacks.push(getUnarmedStrike(character));
  
  // Get spell actions
  if (includeSpells && character.spellcasting) {
    // Cantrips
    if (character.spellcasting.cantrips) {
      character.spellcasting.cantrips.forEach(spell => {
        const spellAction = getSpellAction(character, spell);
        if (spellAction) actions.cantrips.push(spellAction);
      });
    }
    
    // Prepared/Known spells
    const preparedSpellIds = character.spellcasting.preparedSpells || [];
    const knownSpells = character.spellcasting.knownSpells || [];
    
    knownSpells.forEach(spell => {
      // Only include if prepared (or if character doesn't prepare spells)
      const isPrepared = preparedSpellIds.length === 0 || preparedSpellIds.includes(spell.id);
      if (isPrepared && spell.level > 0) {
        const spellAction = getSpellAction(character, spell);
        if (spellAction) {
          if (spellAction.actionType === 'bonus') {
            actions.bonus.push(spellAction);
          } else if (spellAction.actionType === 'reaction') {
            actions.reactions.push(spellAction);
          } else {
            actions.spells.push(spellAction);
          }
        }
      }
    });
  }
  
  // Get feature actions
  if (includeFeatures && character.features) {
    character.features.forEach(feature => {
      const featureAction = getFeatureAction(character, feature);
      if (featureAction) {
        if (featureAction.actionType === 'bonus') {
          actions.bonus.push(featureAction);
        } else if (featureAction.actionType === 'reaction') {
          actions.reactions.push(featureAction);
        } else {
          actions.features.push(featureAction);
        }
      }
    });
  }
  
  return actions;
}

/**
 * Check if character has enough spell slots to cast a spell
 * @param {Object} character - Character object
 * @param {number} spellLevel - Spell level to cast at
 * @returns {boolean} - True if character can cast
 */
export function canCastSpell(character, spellLevel) {
  if (!character?.spellcasting?.spellSlots) return false;
  if (spellLevel === 0) return true; // Cantrips don't use slots
  
  // Check for slot at spell level or higher
  for (let level = spellLevel; level <= 9; level++) {
    const slot = character.spellcasting.spellSlots[level];
    if (slot && slot.current > 0) return true;
  }
  
  return false;
}

/**
 * Check if a feature can be used
 * @param {Object} feature - Feature object
 * @returns {boolean} - True if feature can be used
 */
export function canUseFeature(feature) {
  if (!feature) return false;
  if (!feature.uses) return true; // No uses = always available
  return feature.uses.current > 0;
}

export default {
  ACTION_TYPES,
  STANDARD_ACTIONS,
  getWeaponAttack,
  getUnarmedStrike,
  getSpellAction,
  getFeatureAction,
  getCharacterActions,
  canCastSpell,
  canUseFeature
};
