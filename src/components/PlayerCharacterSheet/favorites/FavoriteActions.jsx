/**
 * FavoriteActions.jsx
 * Utility functions for executing favorite actions
 */

/**
 * Execute a favorite action
 * @param {Object} favorite - The favorite item
 * @param {Object} character - The player character
 * @param {Function} dispatch - The dispatch function
 * @param {Function} rollDice - The dice rolling function
 */
export const executeFavorite = (favorite, character, dispatch, rollDice) => {
  switch (favorite.type) {
    case 'weapon':
      executeWeaponAttack(favorite, character, dispatch, rollDice);
      break;
    case 'spell':
      executeCastSpell(favorite, character, dispatch, rollDice);
      break;
    case 'feature':
      executeUseFeature(favorite, character, dispatch, rollDice);
      break;
    case 'skill':
      executeSkillCheck(favorite, character, dispatch, rollDice);
      break;
    case 'custom':
      executeCustomAction(favorite, character, dispatch, rollDice);
      break;
    default:
      console.warn('Unknown favorite type:', favorite.type);
  }
};

/**
 * Execute a weapon attack from favorites
 */
const executeWeaponAttack = (favorite, character, dispatch, rollDice) => {
  // Find the weapon in inventory
  const item = character.inventory?.find(item => item.id === favorite.targetId);
  
  if (!item || !item.weapon) {
    console.warn('Weapon not found:', favorite.targetId);
    return;
  }

  const weapon = item.weapon;
  
  // Get attack bonus (use weapon's attack bonus or character's strength/dex modifier)
  const attackBonus = weapon.attackBonus || 0;
  
  // Roll attack (d20 + bonus)
  const attackRoll = rollDice(1, 20);
  const attackTotal = attackRoll.total + attackBonus;
  
  // Roll damage
  const damageDice = weapon.damage || '1d6';
  const damageBonus = weapon.damageBonus || 0;
  const damageRoll = parseDamageRoll(damageDice, damageBonus, rollDice);
  
  // Log to combat log
  const message = `${character.name} attacks with ${item.name}!\nAttack: ${attackRoll.total} + ${attackBonus} = ${attackTotal}\nDamage: ${damageRoll.formula} = ${damageRoll.total}`;
  
  dispatch({
    type: 'ADD_LOG',
    payload: {
      message,
      type: 'attack',
      timestamp: Date.now()
    }
  });
};

/**
 * Execute spell casting from favorites
 */
const executeCastSpell = (favorite, character, dispatch, rollDice) => {
  // Find the spell
  const spell = character.spells?.find(s => s.id === favorite.targetId);
  
  if (!spell) {
    console.warn('Spell not found:', favorite.targetId);
    return;
  }

  // Check if it's a cantrip or has available spell slots
  const spellLevel = spell.level || 0;
  
  if (spellLevel > 0) {
    const maxSlots = character.spellSlots?.[spellLevel] || 0;
    const usedSlots = character.usedSpellSlots?.[spellLevel] || 0;
    
    if (usedSlots >= maxSlots) {
      dispatch({
        type: 'ADD_LOG',
        payload: {
          message: `${character.name} has no level ${spellLevel} spell slots remaining!`,
          type: 'error',
          timestamp: Date.now()
        }
      });
      return;
    }
    
    // Use spell slot
    dispatch({
      type: 'USE_SPELL_SLOT',
      payload: { pcId: character.id, level: spellLevel }
    });
  }

  // Cast the spell
  let message = `${character.name} casts ${spell.name}!`;
  
  // If spell requires attack roll
  if (spell.attackRoll) {
    const spellAttackBonus = character.spellAttackBonus || 0;
    const attackRoll = rollDice(1, 20);
    const attackTotal = attackRoll.total + spellAttackBonus;
    message += `\nSpell Attack: ${attackRoll.total} + ${spellAttackBonus} = ${attackTotal}`;
  }
  
  // If spell has damage
  if (spell.damage) {
    const damageRoll = parseDamageRoll(spell.damage, 0, rollDice);
    message += `\nDamage: ${damageRoll.formula} = ${damageRoll.total}`;
  }
  
  dispatch({
    type: 'ADD_LOG',
    payload: {
      message,
      type: 'spell',
      timestamp: Date.now()
    }
  });
};

/**
 * Execute feature use from favorites
 */
const executeUseFeature = (favorite, character, dispatch, rollDice) => {
  // Find the feature
  const feature = character.features?.find(f => f.id === favorite.targetId);
  
  if (!feature) {
    console.warn('Feature not found:', favorite.targetId);
    return;
  }

  // Check if feature has limited uses
  if (feature.uses && feature.maxUses) {
    if (feature.uses >= feature.maxUses) {
      dispatch({
        type: 'ADD_LOG',
        payload: {
          message: `${character.name} has no uses of ${feature.name} remaining!`,
          type: 'error',
          timestamp: Date.now()
        }
      });
      return;
    }
    
    // Use feature
    dispatch({
      type: 'USE_FEATURE',
      payload: { pcId: character.id, featureId: feature.id }
    });
  }

  // Execute feature effect
  let message = `${character.name} uses ${feature.name}!`;
  
  // If feature has healing
  if (feature.healing) {
    const healRoll = parseDamageRoll(feature.healing, 0, rollDice);
    message += `\nHealing: ${healRoll.formula} = ${healRoll.total}`;
    
    // Apply healing
    dispatch({
      type: 'HEAL_PC',
      payload: { pcId: character.id, amount: healRoll.total }
    });
  }
  
  dispatch({
    type: 'ADD_LOG',
    payload: {
      message,
      type: 'feature',
      timestamp: Date.now()
    }
  });
};

/**
 * Execute skill check from favorites
 */
const executeSkillCheck = (favorite, character, dispatch, rollDice) => {
  // Get skill modifier
  const skillName = favorite.targetId;
  const skill = character.skills?.[skillName];
  
  if (!skill) {
    console.warn('Skill not found:', skillName);
    return;
  }
  
  const skillModifier = skill.modifier || 0;
  
  // Roll skill check
  const roll = rollDice(1, 20);
  const total = roll.total + skillModifier;
  
  // Format skill name nicely
  const formattedName = skillName.charAt(0).toUpperCase() + skillName.slice(1);
  
  // Log result
  const message = `${character.name} makes a ${formattedName} check!\nRoll: ${roll.total} + ${skillModifier} = ${total}`;
  
  dispatch({
    type: 'ADD_LOG',
    payload: {
      message,
      type: 'skill',
      timestamp: Date.now()
    }
  });
};

/**
 * Execute custom action from favorites
 */
const executeCustomAction = (favorite, character, dispatch, rollDice) => {
  // Execute custom macro or action
  const message = `${character.name} uses ${favorite.name}!`;
  
  dispatch({
    type: 'ADD_LOG',
    payload: {
      message,
      type: 'custom',
      timestamp: Date.now()
    }
  });
};

/**
 * Parse damage roll formula and execute
 */
const parseDamageRoll = (formula, bonus, rollDice) => {
  // Parse formula like "1d6", "2d8+3", etc.
  const match = formula.match(/(\d+)d(\d+)(?:\+(\d+))?/);
  
  if (!match) {
    return { formula, total: 0, rolls: [] };
  }
  
  const numDice = parseInt(match[1]);
  const diceSize = parseInt(match[2]);
  const baseBonus = match[3] ? parseInt(match[3]) : 0;
  const totalBonus = baseBonus + bonus;
  
  // Roll dice
  const roll = rollDice(numDice, diceSize);
  const total = roll.total + totalBonus;
  
  const formulaStr = totalBonus > 0 
    ? `${numDice}d${diceSize}+${totalBonus}`
    : `${numDice}d${diceSize}`;
  
  return {
    formula: formulaStr,
    total,
    rolls: roll.rolls
  };
};

/**
 * Get available items for favorites
 */
export const getAvailableFavorites = (character, category) => {
  switch (category) {
    case 'weapons':
      return (character.inventory?.items || [])
        .filter(item => item.weapon) // Items with weapon property
        .map(item => ({
          id: item.id,
          name: item.name,
          description: `${item.weapon.damage || '1d6'} damage`,
          icon: getWeaponIcon(item)
        }));
      
    case 'spells':
      return (character.spellcasting?.knownSpells || [])
        .map(spell => ({
          id: spell.id,
          name: spell.name,
          description: spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`,
          icon: getSpellIcon(spell)
        }));
      
    case 'features':
      return (character.features || [])
        .map(feature => ({
          id: feature.id,
          name: feature.name,
          description: feature.source || 'Class Feature',
          icon: '⭐'
        }));
      
    case 'skills':
      return Object.entries(character.skills || {})
        .map(([skillName, skill]) => ({
          id: skillName,
          name: skill.name || (skillName.charAt(0).toUpperCase() + skillName.slice(1)),
          description: `${skill.modifier >= 0 ? '+' : ''}${skill.modifier || 0}`,
          icon: '🎲'
        }));
      
    default:
      return [];
  }
};

/**
 * Get icon for weapon type
 */
const getWeaponIcon = (weapon) => {
  const name = weapon.name.toLowerCase();
  if (name.includes('sword')) return '⚔️';
  if (name.includes('bow')) return '🏹';
  if (name.includes('axe')) return '🪓';
  if (name.includes('hammer')) return '🔨';
  if (name.includes('dagger')) return '🗡️';
  if (name.includes('staff')) return '🪄';
  return '⚔️';
};

/**
 * Get icon for spell school
 */
const getSpellIcon = (spell) => {
  const school = spell.school?.toLowerCase() || '';
  if (school.includes('evocation')) return '🔥';
  if (school.includes('abjuration')) return '🛡️';
  if (school.includes('necromancy')) return '💀';
  if (school.includes('illusion')) return '✨';
  if (school.includes('enchantment')) return '💫';
  if (school.includes('conjuration')) return '🌀';
  if (school.includes('transmutation')) return '🔮';
  if (school.includes('divination')) return '👁️';
  return '✨';
};