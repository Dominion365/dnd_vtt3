/**
 * monsterActionTextGenerator.js
 * Generates flavorful action descriptions for monster turns
 * Used in turn notifications to inform players what monsters are doing
 */

// Template-based action text generation
const ACTION_TEMPLATES = {
  move_toward: [
    "{monster} moves toward {target}",
    "{monster} advances on {target}",
    "{monster} stalks toward {target}",
    "{monster} closes in on {target}",
    "{monster} approaches {target}",
    "{monster} draws closer to {target}"
  ],
  attack: [
    "{monster} uses {attack} on {target}",
    "{monster} strikes at {target} with {attack}",
    "{monster} attacks {target} with {attack}",
    "{monster}'s {attack} targets {target}",
    "{monster} unleashes {attack} against {target}",
    "{monster} launches {attack} at {target}"
  ],
  move_and_attack: [
    "{monster} moves toward {target} to attack",
    "{monster} charges at {target}",
    "{monster} rushes {target}",
    "{monster} advances and attacks {target}",
    "{monster} closes in and strikes at {target}"
  ],
  dash: [
    "{monster} dashes",
    "{monster} sprints across the battlefield",
    "{monster} makes a rapid movement",
    "{monster} rushes forward",
    "{monster} dashes to reposition"
  ],
  retreat: [
    "{monster} retreats",
    "{monster} falls back",
    "{monster} repositions defensively",
    "{monster} backs away cautiously",
    "{monster} withdraws"
  ],
  retreat_and_shoot: [
    "{monster} falls back while attacking {target}",
    "{monster} retreats while loosing {attack} at {target}",
    "{monster} repositions and fires at {target}"
  ],
  healing: [
    "{monster} uses {item} on {target}",
    "{monster} applies {item} to {target}",
    "{monster} heals {target} with {item}",
    "{monster} tends to {target}'s wounds"
  ],
  grapple: [
    "{monster} attempts to grapple {target}",
    "{monster} tries to grab {target}",
    "{monster} reaches out to grapple {target}",
    "{monster} lunges to grapple {target}"
  ],
  shove: [
    "{monster} tries to shove {target}",
    "{monster} attempts to push {target}",
    "{monster} shoves at {target}"
  ],
  special: [
    "{monster} positions for advantage",
    "{monster} prepares a special action",
    "{monster} takes a tactical action"
  ],
  pack_attack: [
    "{monster} coordinates an attack with allies on {target}",
    "{monster} joins the pack assault on {target}",
    "{monster} strikes {target} alongside allies"
  ],
  regroup: [
    "{monster} moves to regroup with allies",
    "{monster} falls back to join the pack",
    "{monster} repositions near allies"
  ],
  berserk_attack: [
    "{monster} goes berserk, attacking {target} wildly!",
    "{monster} flies into a rage against {target}!",
    "{monster} unleashes a frenzied assault on {target}!"
  ],
  flank: [
    "{monster} moves to flank {target}",
    "{monster} repositions for a flanking attack on {target}",
    "{monster} circles around to flank {target}"
  ],
  hold_position: [
    "{monster} holds position",
    "{monster} stands firm",
    "{monster} maintains defensive stance"
  ],
  idle: [
    "{monster} watches and waits",
    "{monster} surveys the battlefield",
    "{monster} hesitates momentarily"
  ],
  move: [
    "{monster} repositions",
    "{monster} moves tactically",
    "{monster} adjusts position"
  ]
};

// Damage result templates
const DAMAGE_TEMPLATES = {
  hit: [
    "{monster}'s {attack} hits {target} for {damage} damage!",
    "{monster} strikes {target} with {attack}, dealing {damage} damage!",
    "{attack} connects with {target} for {damage} damage!"
  ],
  miss: [
    "{monster}'s {attack} misses {target}",
    "{target} dodges {monster}'s {attack}",
    "{attack} fails to hit {target}"
  ],
  crit: [
    "CRITICAL HIT! {monster}'s {attack} devastates {target} for {damage} damage!",
    "{monster} lands a critical blow on {target} with {attack}! {damage} damage!",
    "Critical strike! {attack} tears into {target} for {damage} damage!"
  ]
};

/**
 * Generate action text for a monster's turn
 * @param {Object} monster - The monster taking the action
 * @param {Object} action - The action object from AI { action, target, destination }
 * @param {Object} target - The target entity (if any)
 * @param {string} attackName - Name of the attack being used
 * @returns {string} Flavorful action description
 */
export const generateMonsterActionText = (monster, action, target, attackName = null) => {
  // Handle both action object format and simple string format
  const actionType = typeof action === 'string' ? action : (action?.action || 'idle');
  
  const templates = ACTION_TEMPLATES[actionType] || ACTION_TEMPLATES.attack;
  const template = templates[Math.floor(Math.random() * templates.length)];
  
  // Get attack name if not provided
  const resolvedAttackName = attackName || getMonsterAttackName(monster);
  
  return template
    .replace('{monster}', monster?.name || 'Enemy')
    .replace('{target}', target?.name || 'an enemy')
    .replace('{attack}', resolvedAttackName)
    .replace('{item}', action?.item?.name || 'an item');
};

/**
 * Generate damage result text
 * @param {Object} monster - The attacking monster
 * @param {Object} target - The target
 * @param {string} attackName - Name of the attack
 * @param {number} damage - Damage dealt (0 for miss)
 * @param {boolean} isCrit - Whether it was a critical hit
 * @param {boolean} isHit - Whether the attack hit
 * @returns {string} Damage result description
 */
export const generateDamageText = (monster, target, attackName, damage, isCrit = false, isHit = true) => {
  let templates;
  if (!isHit) {
    templates = DAMAGE_TEMPLATES.miss;
  } else if (isCrit) {
    templates = DAMAGE_TEMPLATES.crit;
  } else {
    templates = DAMAGE_TEMPLATES.hit;
  }
  
  const template = templates[Math.floor(Math.random() * templates.length)];
  
  return template
    .replace('{monster}', monster?.name || 'Enemy')
    .replace('{target}', target?.name || 'target')
    .replace('{attack}', attackName || 'attack')
    .replace('{damage}', damage.toString());
};

/**
 * Get a default attack name for a monster based on its data
 * @param {Object} monster - Monster data object
 * @returns {string} Attack name
 */
export const getMonsterAttackName = (monster) => {
  // Check monster's actions array (5e-tools format)
  if (monster?.action && Array.isArray(monster.action)) {
    // Find melee or ranged attacks
    const attack = monster.action.find(a => {
      const name = a.name?.toLowerCase() || '';
      return name.includes('attack') || name.includes('bite') || 
             name.includes('claw') || name.includes('slam') ||
             name.includes('gore') || name.includes('fist') ||
             name.includes('tentacle') || name.includes('sting');
    });
    if (attack?.name) return attack.name;
  }
  
  // Check actions property (alternate format)
  if (monster?.actions && Array.isArray(monster.actions)) {
    const attack = monster.actions.find(a => {
      const name = a.name?.toLowerCase() || '';
      return name.includes('attack') || name.includes('bite') || 
             name.includes('claw') || name.includes('slam');
    });
    if (attack?.name) return attack.name;
  }
  
  // Check equipped weapons
  if (monster?.equipment?.main_hand?.name) {
    return monster.equipment.main_hand.name;
  }
  
  // Default attack names by creature type
  const defaultAttacks = {
    beast: 'Bite',
    humanoid: 'Weapon Attack',
    undead: 'Claw',
    dragon: 'Bite',
    construct: 'Slam',
    elemental: 'Slam',
    fiend: 'Claw',
    aberration: 'Tentacle',
    monstrosity: 'Bite',
    giant: 'Greatclub',
    ooze: 'Pseudopod',
    plant: 'Vine',
    fey: 'Shortsword',
    celestial: 'Mace'
  };
  
  // Try to match creature type
  const creatureType = monster?.type?.toLowerCase() || '';
  for (const [type, attack] of Object.entries(defaultAttacks)) {
    if (creatureType.includes(type)) {
      return attack;
    }
  }
  
  return 'Attack';
};

/**
 * Generate a sequence of action texts for a monster's full turn
 * @param {Object} monster - The monster
 * @param {Array} actions - Array of actions taken this turn
 * @param {Object} target - Primary target
 * @returns {string[]} Array of action text strings
 */
export const generateTurnActionSequence = (monster, actions, target) => {
  return actions.map(action => generateMonsterActionText(monster, action, target));
};

/**
 * Generate combined action + result text
 * @param {Object} params - Parameters for generation
 * @returns {string} Combined action and result text
 */
export const generateCombatNarration = ({ monster, action, target, attackName, roll, damage, isCrit, isHit }) => {
  const actionText = generateMonsterActionText(monster, action, target, attackName);
  
  if (roll !== undefined) {
    const resultText = generateDamageText(monster, target, attackName, damage || 0, isCrit, isHit);
    return `${actionText}... ${resultText}`;
  }
  
  return actionText;
};

export default {
  generateMonsterActionText,
  generateDamageText,
  getMonsterAttackName,
  generateTurnActionSequence,
  generateCombatNarration
};
