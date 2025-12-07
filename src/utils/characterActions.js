/**
 * Character Actions Utility
 * Derives available actions from character data for the HUD
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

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
  { id: 'help', name: 'Help', icon: '🤝', type: 'HELP', description: 'Give an ally advantage on their next attack or ability check.', actionType: 'action' },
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
  const damageType = weapon.dmgType || weapon.damageType || 'bludgeoning';
  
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
 * @param {Object} character - Character object
 * @returns {Object} - Unarmed strike action data
 */
export function getUnarmedStrike(character) {
  const profBonus = calculateProficiencyBonus(character.level);
  const strMod = calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength));
  const dexMod = calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity));
  
  // Check for Monk's Martial Arts
  const isMonk = character.class === 'Monk';
  let damageDice = '1';
  let abilityMod = strMod;
  let abilityUsed = 'STR';
  
  if (isMonk) {
    // Monk uses DEX or STR, whichever is higher
    abilityMod = Math.max(strMod, dexMod);
    abilityUsed = dexMod > strMod ? 'DEX' : 'STR';
    
    // Martial Arts die based on level
    if (character.level >= 17) damageDice = '1d10';
    else if (character.level >= 11) damageDice = '1d8';
    else if (character.level >= 5) damageDice = '1d6';
    else damageDice = '1d4';
  }
  
  const attackBonus = abilityMod + profBonus;
  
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
    description: `Unarmed strike. +${attackBonus} to hit, ${damageDice}${abilityMod >= 0 ? '+' : ''}${abilityMod} bludgeoning damage.`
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
    healing: spell.healing
  };
}

/**
 * Get feature action data
 * @param {Object} character - Character object
 * @param {Object} feature - Feature object
 * @returns {Object|null} - Feature action data or null if not usable
 */
export function getFeatureAction(character, feature) {
  if (!feature) return null;
  
  // Only include features that have uses or are toggle-able
  const hasUses = feature.uses && feature.uses.max > 0;
  const isActivatable = feature.name.match(/Rage|Wild Shape|Action Surge|Second Wind|Ki|Channel Divinity|Breath Weapon|Lay on Hands|Divine Sense/i);
  
  if (!hasUses && !isActivatable) return null;
  
  // Determine action type
  let actionType = 'action';
  if (feature.name.match(/Bonus|Second Wind|Cunning Action|Wild Shape.*Moon/i)) {
    actionType = 'bonus';
  } else if (feature.name.match(/Reaction|Riposte|Uncanny Dodge/i)) {
    actionType = 'reaction';
  }
  
  // Get icon based on feature type
  let icon = '⭐';
  if (feature.name.includes('Rage')) icon = '😤';
  else if (feature.name.includes('Wild Shape')) icon = '🐺';
  else if (feature.name.includes('Action Surge')) icon = '⚡';
  else if (feature.name.includes('Second Wind')) icon = '💨';
  else if (feature.name.includes('Ki')) icon = '🔮';
  else if (feature.name.includes('Sneak Attack')) icon = '🗡️';
  else if (feature.name.includes('Channel Divinity')) icon = '✝️';
  else if (feature.name.includes('Breath Weapon')) icon = '🐲';
  else if (feature.name.includes('Lay on Hands')) icon = '🤲';
  else if (feature.name.includes('Divine')) icon = '✨';
  else if (feature.name.includes('Smite')) icon = '⚔️';
  
  return {
    id: `feature-${feature.id || feature.name?.toLowerCase().replace(/\s+/g, '-')}`,
    name: feature.name,
    icon,
    type: 'USE_FEATURE',
    actionType,
    feature,
    uses: feature.uses ? { ...feature.uses } : null,
    source: feature.source,
    description: feature.description || `Use ${feature.name}.`
  };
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
