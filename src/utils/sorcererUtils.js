/**
 * Sorcerer Utilities - XPHB 2024 Rules
 * Handles Sorcery Points, Metamagic, Font of Magic, Innate Sorcery, and Subclass features
 */

import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// ========================================================================
// SORCERY POINTS
// ========================================================================

/**
 * Get Sorcerer level from character
 * @param {Object} character - Character object
 * @returns {number} - Sorcerer level
 */
export function getSorcererLevel(character) {
  if (!character) return 0;
  const className = (character.class || '').toLowerCase();
  if (className === 'sorcerer') {
    return character.level || 1;
  }
  // Multiclass: check classLevels
  return character.classLevels?.sorcerer || 0;
}

/**
 * Get max Sorcery Points by level
 * SP equal to Sorcerer level (starting at 2 from level 2)
 * 
 * @param {number} level - Sorcerer level
 * @returns {number} - Max Sorcery Points
 */
export function getSorceryPoints(level) {
  if (level < 2) return 0;
  return level; // 2 at L2, up to 20 at L20
}

/**
 * Get SP cost to create a spell slot
 * @param {number} slotLevel - Spell slot level (1-5)
 * @returns {number} - SP cost
 */
export function getSpellSlotCost(slotLevel) {
  const costs = {
    1: 2,
    2: 3,
    3: 5,
    4: 6,
    5: 7
  };
  return costs[slotLevel] || 0;
}

/**
 * Get SP gained from converting a spell slot
 * @param {number} slotLevel - Spell slot level
 * @returns {number} - SP gained (equals slot level)
 */
export function getSlotToSpCost(slotLevel) {
  return slotLevel; // 1st = 1 SP, 2nd = 2 SP, etc.
}

// ========================================================================
// METAMAGIC
// ========================================================================

/**
 * Metamagic options with costs and effects
 */
export const METAMAGIC_OPTIONS = {
  'careful': {
    id: 'careful',
    name: 'Careful Spell',
    cost: 1,
    description: 'CHA mod creatures auto-succeed on save',
    icon: '🛡️',
    effect: 'protectAllies'
  },
  'distant': {
    id: 'distant',
    name: 'Distant Spell',
    cost: 1,
    description: 'Double spell range (Touch → 30ft)',
    icon: '📏',
    effect: 'doubleRange'
  },
  'empowered': {
    id: 'empowered',
    name: 'Empowered Spell',
    cost: 1,
    description: 'Reroll CHA mod damage dice',
    icon: '💪',
    effect: 'rerollDamage'
  },
  'extended': {
    id: 'extended',
    name: 'Extended Spell',
    cost: 1,
    description: 'Double duration, Advantage on concentration',
    icon: '⏳',
    effect: 'doubleDuration'
  },
  'heightened': {
    id: 'heightened',
    name: 'Heightened Spell',
    cost: 2,
    description: 'One target has Disadvantage on save',
    icon: '⬆️',
    effect: 'disadvantageSave'
  },
  'quickened': {
    id: 'quickened',
    name: 'Quickened Spell',
    cost: 2,
    description: 'Cast as Bonus Action',
    icon: '⚡',
    effect: 'bonusAction'
  },
  'seeking': {
    id: 'seeking',
    name: 'Seeking Spell',
    cost: 1,
    description: 'Reroll missed spell attack',
    icon: '🎯',
    effect: 'rerollAttack'
  },
  'subtle': {
    id: 'subtle',
    name: 'Subtle Spell',
    cost: 1,
    description: 'No Verbal/Somatic components',
    icon: '🤫',
    effect: 'noComponents'
  },
  'transmuted': {
    id: 'transmuted',
    name: 'Transmuted Spell',
    cost: 1,
    description: 'Change damage type (acid/cold/fire/lightning/poison/thunder)',
    icon: '🔄',
    effect: 'changeDamageType',
    validTypes: ['acid', 'cold', 'fire', 'lightning', 'poison', 'thunder']
  },
  'twinned': {
    id: 'twinned',
    name: 'Twinned Spell',
    cost: 'variable', // 1 + spell level
    description: 'Target second creature (single-target spells only)',
    icon: '👯',
    effect: 'twinTarget'
  }
};

/**
 * Get metamagic cost
 * @param {string} metamagicType - Metamagic ID
 * @param {number} spellLevel - Spell level (for Twinned)
 * @returns {number} - SP cost
 */
export function getMetamagicCost(metamagicType, spellLevel = 0) {
  const metamagic = METAMAGIC_OPTIONS[metamagicType];
  if (!metamagic) return 0;
  
  if (metamagicType === 'twinned') {
    // Twinned: 1 SP for cantrips, 1 + spell level for leveled spells
    return spellLevel === 0 ? 1 : 1 + spellLevel;
  }
  
  return metamagic.cost;
}

/**
 * Get available metamagic options for character
 * @param {Object} character - Character object
 * @returns {Array} - Array of metamagic option objects
 */
export function getMetamagicOptions(character) {
  if (!character) return [];
  
  const selected = character.metamagic || character.classResources?.metamagic || [];
  return selected.map(id => METAMAGIC_OPTIONS[id]).filter(Boolean);
}

/**
 * Get number of metamagic options known by level
 * @param {number} level - Sorcerer level
 * @returns {number} - Number of metamagic options
 */
export function getMetamagicCount(level) {
  if (level < 2) return 0;
  if (level < 10) return 2;
  if (level < 17) return 4;
  return 6; // Level 17+
}

/**
 * Check if a spell can be Twinned
 * @param {Object} spell - Spell object
 * @returns {boolean} - True if valid for Twinned Spell
 */
export function canTwinSpell(spell) {
  if (!spell) return false;
  
  // Must target only one creature
  if (spell.target?.count && spell.target.count > 1) return false;
  
  // Cannot be self-range
  const range = (spell.range || '').toLowerCase();
  if (range === 'self') return false;
  
  // Cannot have multiple attack rolls
  if (spell.multipleAttacks || spell.attackCount > 1) return false;
  
  // Check for explicit "single target" or "one creature"
  const targetText = (spell.target?.type || spell.target || '').toLowerCase();
  if (targetText.includes('area') || targetText.includes('cone') || 
      targetText.includes('line') || targetText.includes('cube') ||
      targetText.includes('sphere') || targetText.includes('cylinder')) {
    return false;
  }
  
  return true;
}

/**
 * Check if character can apply metamagic
 * @param {Object} character - Character object
 * @param {string} metamagicType - Metamagic ID
 * @param {number} spellLevel - Spell level
 * @param {Object} turnState - Current turn state
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canApplyMetamagic(character, metamagicType, spellLevel = 0, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getSorcererLevel(character);
  if (level < 2) return { canUse: false, reason: 'Requires level 2' };
  
  // Check if character knows this metamagic
  const knownMetamagic = character.metamagic || character.classResources?.metamagic || [];
  if (!knownMetamagic.includes(metamagicType)) {
    return { canUse: false, reason: 'Metamagic not known' };
  }
  
  // Check SP cost
  const cost = getMetamagicCost(metamagicType, spellLevel);
  const currentSP = character.sorceryPoints?.current ?? getSorceryPoints(level);
  if (currentSP < cost) {
    return { canUse: false, reason: `Not enough Sorcery Points (need ${cost})` };
  }
  
  // Level 7+: Can use 2 metamagic per turn
  const metamagicUsedThisTurn = turnState.metamagicUsedThisTurn || [];
  const maxPerTurn = level >= 7 ? 2 : 1;
  
  // Check if already used this specific metamagic this turn
  if (metamagicUsedThisTurn.includes(metamagicType)) {
    return { canUse: false, reason: 'Already used this metamagic this turn' };
  }
  
  // Check if exceeded per-turn limit
  if (metamagicUsedThisTurn.length >= maxPerTurn) {
    return { canUse: false, reason: `Already used ${maxPerTurn} metamagic this turn` };
  }
  
  // Empowered can stack with other metamagic (special case)
  // Other metamagic cannot be used together on the same spell (except Empowered)
  
  return { canUse: true, reason: null };
}

// ========================================================================
// INNATE SORCERY
// ========================================================================

/**
 * Get Innate Sorcery bonus (+1 DC when active)
 * @param {Object} character - Character object
 * @returns {number} - DC bonus (0 or 1)
 */
export function getInnateSorceryBonus(character) {
  if (!character) return 0;
  
  const innateSorcery = character.innateSorcery || character.classResources?.innateSorcery;
  if (innateSorcery?.active) {
    return 1;
  }
  return 0;
}

/**
 * Check if Innate Sorcery is available
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null, usesRemaining: number }
 */
export function canUseInnateSorcery(character) {
  if (!character) return { canUse: false, reason: 'No character', usesRemaining: 0 };
  
  const level = getSorcererLevel(character);
  if (level < 1) return { canUse: false, reason: 'Requires Sorcerer level 1', usesRemaining: 0 };
  
  const innateSorcery = character.innateSorcery || character.classResources?.innateSorcery || {};
  const uses = innateSorcery.uses || { max: 2, current: 2 };
  
  if (innateSorcery.active) {
    return { canUse: false, reason: 'Already active', usesRemaining: uses.current };
  }
  
  if (uses.current <= 0) {
    return { canUse: false, reason: 'No uses remaining (Long Rest)', usesRemaining: 0 };
  }
  
  return { canUse: true, reason: null, usesRemaining: uses.current };
}

// ========================================================================
// SORCEROUS RESTORATION
// ========================================================================

/**
 * Check if Sorcerous Restoration is available (Level 5+)
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null, spToRestore: number }
 */
export function canUseSorcerousRestoration(character) {
  if (!character) return { canUse: false, reason: 'No character', spToRestore: 0 };
  
  const level = getSorcererLevel(character);
  if (level < 5) return { canUse: false, reason: 'Requires level 5', spToRestore: 0 };
  
  const restoration = character.sorcerousRestoration || character.classResources?.sorcerousRestoration;
  if (restoration?.used) {
    return { canUse: false, reason: 'Already used (Long Rest)', spToRestore: 0 };
  }
  
  const spToRestore = Math.floor(level / 2);
  
  return { canUse: true, reason: null, spToRestore };
}

// ========================================================================
// SUBCLASS DETECTION
// ========================================================================

/**
 * Get character's Sorcerous Origin (subclass)
 * @param {Object} character - Character object
 * @returns {string|null} - Subclass ID
 */
export function getSubclass(character) {
  if (!character) return null;
  
  const subclass = (character.subclass || character.sorcerousOrigin || '').toLowerCase();
  
  if (subclass.includes('aberrant') || subclass.includes('psionic')) return 'aberrant';
  if (subclass.includes('clockwork') || subclass.includes('order')) return 'clockwork';
  if (subclass.includes('draconic') || subclass.includes('dragon')) return 'draconic';
  if (subclass.includes('wild') || subclass.includes('chaos')) return 'wildMagic';
  
  return null;
}

// ========================================================================
// SUBCLASS FEATURES
// ========================================================================

/**
 * Sorcerous Origin subclass definitions
 */
export const SORCERER_SUBCLASSES = {
  'aberrant': {
    id: 'aberrant',
    name: 'Aberrant Sorcery',
    description: 'Your power derives from psionic abilities.',
    color: '#9932cc', // Deep purple
    features: {
      3: [{
        id: 'psionic-spells',
        name: 'Psionic Spells',
        description: 'Additional spells known based on level.',
        actionType: 'passive'
      }, {
        id: 'telepathic-speech',
        name: 'Telepathic Speech',
        description: 'Speak telepathically to creatures within 30ft.',
        actionType: 'passive'
      }],
      6: [{
        id: 'psionic-sorcery',
        name: 'Psionic Sorcery',
        description: 'Cast Psionic Spells using only SP (no verbal/somatic).',
        actionType: 'passive'
      }],
      14: [{
        id: 'warping-implosion',
        name: 'Warping Implosion',
        description: 'Teleport and deal 3d10 force damage to nearby creatures.',
        actionType: 'action',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }],
      18: [{
        id: 'revelation-in-flesh',
        name: 'Revelation in Flesh',
        description: 'Spend 1+ SP for various transformative abilities.',
        actionType: 'bonus'
      }]
    }
  },
  'clockwork': {
    id: 'clockwork',
    name: 'Clockwork Sorcery',
    description: 'Your power comes from the plane of absolute order.',
    color: '#b8860b', // Bronze/gold
    features: {
      3: [{
        id: 'clockwork-spells',
        name: 'Clockwork Spells',
        description: 'Additional spells known based on level.',
        actionType: 'passive'
      }, {
        id: 'restore-balance',
        name: 'Restore Balance',
        description: 'Cancel advantage/disadvantage on a roll. Prof/LR uses.',
        actionType: 'reaction'
      }],
      6: [{
        id: 'bastion-of-law',
        name: 'Bastion of Law',
        description: 'Spend 1-5 SP to create ward that absorbs damage.',
        actionType: 'action'
      }],
      14: [{
        id: 'trance-of-order',
        name: 'Trance of Order',
        description: 'Treat d20 rolls of 9 or lower as 10. Bonus action, 1/LR or 5 SP.',
        actionType: 'bonus',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }],
      18: [{
        id: 'clockwork-cavalcade',
        name: 'Clockwork Cavalcade',
        description: 'Summon spirits to heal allies and repair objects.',
        actionType: 'action',
        uses: { max: 1, current: 1, resetOn: 'long rest' }
      }]
    }
  },
  'draconic': {
    id: 'draconic',
    name: 'Draconic Sorcery',
    description: 'Your power derives from draconic ancestry.',
    color: '#ff4500', // Varies by element
    dragonTypes: {
      'black': { element: 'acid', color: '#2e2e2e' },
      'blue': { element: 'lightning', color: '#1e90ff' },
      'brass': { element: 'fire', color: '#b8860b' },
      'bronze': { element: 'lightning', color: '#cd7f32' },
      'copper': { element: 'acid', color: '#b87333' },
      'gold': { element: 'fire', color: '#ffd700' },
      'green': { element: 'poison', color: '#228b22' },
      'red': { element: 'fire', color: '#dc143c' },
      'silver': { element: 'cold', color: '#c0c0c0' },
      'white': { element: 'cold', color: '#f0f0f0' }
    },
    features: {
      3: [{
        id: 'draconic-resilience',
        name: 'Draconic Resilience',
        description: '+1 HP per level. AC 13 + DEX when not wearing armor.',
        actionType: 'passive'
      }],
      6: [{
        id: 'elemental-affinity',
        name: 'Elemental Affinity',
        description: 'Add CHA mod to dragon element damage. Spend 1 SP for resistance.',
        actionType: 'passive'
      }],
      14: [{
        id: 'dragon-wings',
        name: 'Dragon Wings',
        description: 'Sprout spectral wings. Flying speed equal to walking speed.',
        actionType: 'bonus'
      }],
      18: [{
        id: 'draconic-presence',
        name: 'Draconic Presence',
        description: 'Spend 5 SP to create aura of awe or fear.',
        actionType: 'action'
      }]
    }
  },
  'wildMagic': {
    id: 'wildMagic',
    name: 'Wild Magic Sorcery',
    description: 'Your power is untamed and chaotic.',
    color: 'linear-gradient(45deg, #ff6b6b, #ffd93d, #6bcb77, #4d96ff, #ff6b6b)', // Rainbow
    features: {
      3: [{
        id: 'wild-magic-surge',
        name: 'Wild Magic Surge',
        description: 'Roll d20 after casting L1+ spell. On 1, roll on surge table.',
        actionType: 'passive'
      }, {
        id: 'tides-of-chaos',
        name: 'Tides of Chaos',
        description: 'Gain advantage on one roll. Regain on surge or Long Rest.',
        actionType: 'bonus'
      }],
      6: [{
        id: 'bend-luck',
        name: 'Bend Luck',
        description: 'Spend 1 SP as reaction to add/subtract 1d4 from any roll.',
        actionType: 'reaction'
      }],
      14: [{
        id: 'controlled-chaos',
        name: 'Controlled Chaos',
        description: 'Roll twice on surge table and choose effect.',
        actionType: 'passive'
      }],
      18: [{
        id: 'spell-bombardment',
        name: 'Spell Bombardment',
        description: 'Max damage die result allows reroll of that die.',
        actionType: 'passive'
      }]
    }
  }
};

/**
 * Get Bend Luck uses (Wild Magic L6+)
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseBendLuck(character, turnState = {}) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getSorcererLevel(character);
  if (level < 6) return { canUse: false, reason: 'Requires level 6' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'wildMagic') return { canUse: false, reason: 'Requires Wild Magic subclass' };
  
  // Costs 1 SP
  const currentSP = character.sorceryPoints?.current ?? getSorceryPoints(level);
  if (currentSP < 1) return { canUse: false, reason: 'Not enough Sorcery Points' };
  
  if (turnState.reactionUsed) return { canUse: false, reason: 'Reaction already used' };
  
  return { canUse: true, reason: null };
}

/**
 * Get Draconic element type
 * @param {Object} character - Character object
 * @returns {Object} - { element: string, color: string }
 */
export function getDraconicElement(character) {
  if (!character) return { element: 'fire', color: '#dc143c' };
  
  const dragonType = character.dragonType || character.draconic?.ancestorType || 'red';
  const typeData = SORCERER_SUBCLASSES.draconic.dragonTypes[dragonType];
  
  return typeData || { element: 'fire', color: '#dc143c' };
}

/**
 * Check if Dragon Wings are active (Draconic L14+)
 * @param {Object} character - Character object
 * @returns {boolean}
 */
export function hasDragonWings(character) {
  if (!character) return false;
  
  const draconic = character.draconic || character.classResources?.draconic;
  return draconic?.wingsActive || false;
}

/**
 * Check if Trance of Order is available (Clockwork L14+)
 * @param {Object} character - Character object
 * @returns {Object} - { canUse: boolean, reason: string|null }
 */
export function canUseTranceOfOrder(character) {
  if (!character) return { canUse: false, reason: 'No character' };
  
  const level = getSorcererLevel(character);
  if (level < 14) return { canUse: false, reason: 'Requires level 14' };
  
  const subclass = getSubclass(character);
  if (subclass !== 'clockwork') return { canUse: false, reason: 'Requires Clockwork subclass' };
  
  const trance = character.clockwork?.tranceOfOrder || character.classResources?.clockwork?.tranceOfOrder;
  
  // Can use if free use available, or if have 5 SP
  if (!trance?.used) return { canUse: true, reason: null };
  
  const currentSP = character.sorceryPoints?.current ?? getSorceryPoints(level);
  if (currentSP >= 5) return { canUse: true, reason: 'Costs 5 SP' };
  
  return { canUse: false, reason: 'Already used (Long Rest) and not enough SP' };
}

// ========================================================================
// WILD MAGIC SURGE TABLE
// ========================================================================

/**
 * Wild Magic Surge effects (d100 table - simplified for combat)
 */
export const WILD_MAGIC_SURGE_TABLE = [
  { range: [1, 2], effect: 'Roll on this table at the start of each turn for 1 minute.', combat: true },
  { range: [3, 4], effect: 'You can see invisible creatures for 1 minute.', combat: false },
  { range: [5, 6], effect: 'A modron appears within 5 feet (disappears after 1 minute).', combat: true },
  { range: [7, 8], effect: 'You cast Fireball (3rd level) centered on yourself.', combat: true, spell: 'fireball', selfCenter: true },
  { range: [9, 10], effect: 'You cast Magic Missile as a 5th-level spell.', combat: true, spell: 'magic missile', level: 5 },
  { range: [11, 12], effect: 'Roll a d10. Your height changes by that many inches (shrink/grow).', combat: false },
  { range: [13, 14], effect: 'You cast Confusion centered on yourself.', combat: true, spell: 'confusion', selfCenter: true },
  { range: [15, 16], effect: 'Regain 5 HP at start of each turn for 1 minute.', combat: true, healing: 5 },
  { range: [17, 18], effect: 'You grow a long beard of feathers (until you sneeze).', combat: false },
  { range: [19, 20], effect: 'You cast Grease centered on yourself.', combat: true, spell: 'grease', selfCenter: true },
  { range: [21, 22], effect: 'Creatures have disadvantage on saves vs your spells for 1 minute.', combat: true, boost: true },
  { range: [23, 24], effect: 'Your skin turns blue for 24 hours.', combat: false },
  { range: [25, 26], effect: 'Third eye appears, granting +10 to Perception for 1 minute.', combat: false },
  { range: [27, 28], effect: 'For 1 minute, spells with casting time of 1 action have 1 bonus action.', combat: true, quickcast: true },
  { range: [29, 30], effect: 'You teleport up to 60 feet to unoccupied space you can see.', combat: true, teleport: 60 },
  { range: [31, 32], effect: 'Transported to Astral Plane until end of next turn (then return).', combat: true },
  { range: [33, 34], effect: 'Maximize the damage of the next damaging spell you cast within 1 minute.', combat: true, maximize: true },
  { range: [35, 36], effect: 'Roll a d10. Your age changes by that many years.', combat: false },
  { range: [37, 38], effect: '1d6 flumphs appear within 60 feet (frightened of you, vanish 1 minute).', combat: false },
  { range: [39, 40], effect: 'Regain 2d10 HP.', combat: true, healing: '2d10' },
  { range: [41, 42], effect: 'Turn into potted plant until start of next turn (0 speed, incapacitated).', combat: true, debuff: true },
  { range: [43, 44], effect: 'For 1 minute, can teleport up to 20 feet as bonus action.', combat: true, teleport: 20, bonus: true },
  { range: [45, 46], effect: 'You cast Levitate on yourself.', combat: true, spell: 'levitate' },
  { range: [47, 48], effect: 'Unicorn appears within 5 feet (disappears 1 minute, can ride).', combat: true },
  { range: [49, 50], effect: 'Cannot speak for 1 minute. Pink bubbles float out when you try.', combat: true, debuff: true },
  { range: [51, 52], effect: 'Spectral shield appears (+2 AC, no Magic Missile damage for 1 minute).', combat: true, ac: 2 },
  { range: [53, 54], effect: 'Immune to being intoxicated by alcohol for 5d6 days.', combat: false },
  { range: [55, 56], effect: 'Your hair falls out but grows back within 24 hours.', combat: false },
  { range: [57, 58], effect: 'For 1 minute, flammable objects ignite when you touch them.', combat: true },
  { range: [59, 60], effect: 'Regain your lowest-expended spell slot.', combat: true, regainSlot: true },
  { range: [61, 62], effect: 'For 1 minute, must shout when speaking.', combat: false },
  { range: [63, 64], effect: 'You cast Fog Cloud centered on yourself.', combat: true, spell: 'fog cloud', selfCenter: true },
  { range: [65, 66], effect: 'Up to 3 creatures within 30 feet take 4d10 lightning damage.', combat: true, damage: '4d10', type: 'lightning' },
  { range: [67, 68], effect: 'You are frightened by the nearest creature until end of next turn.', combat: true, debuff: true },
  { range: [69, 70], effect: 'Each creature within 30 feet becomes invisible for 1 minute.', combat: true },
  { range: [71, 72], effect: 'Gain resistance to all damage for 1 minute.', combat: true, resistance: true },
  { range: [73, 74], effect: 'Random creature within 60 feet becomes poisoned for 1d4 hours.', combat: true },
  { range: [75, 76], effect: 'Glow with bright light 30 feet for 1 minute.', combat: false },
  { range: [77, 78], effect: 'You cast Polymorph on yourself. On fail, become sheep.', combat: true, spell: 'polymorph' },
  { range: [79, 80], effect: 'Illusory butterflies flutter within 10 feet for 1 minute.', combat: false },
  { range: [81, 82], effect: 'Can take one additional action immediately.', combat: true, extraAction: true },
  { range: [83, 84], effect: 'Each creature within 30 feet takes 1d10 necrotic. You regain equal HP.', combat: true, damage: '1d10', type: 'necrotic', vampiric: true },
  { range: [85, 86], effect: 'You cast Mirror Image.', combat: true, spell: 'mirror image' },
  { range: [87, 88], effect: 'You cast Fly on random creature within 60 feet.', combat: true, spell: 'fly' },
  { range: [89, 90], effect: 'You become invisible for 1 minute. Ends if you attack or cast spell.', combat: true },
  { range: [91, 92], effect: 'If you die within 1 minute, immediately come back (as Reincarnate).', combat: true },
  { range: [93, 94], effect: 'Size increases by one category for 1 minute.', combat: true, grow: true },
  { range: [95, 96], effect: 'You and creatures within 30 feet gain vulnerability to piercing for 1 minute.', combat: true, vulnerability: true },
  { range: [97, 98], effect: 'Surrounded by faint ethereal music for 1 minute.', combat: false },
  { range: [99, 100], effect: 'Regain all expended Sorcery Points.', combat: true, regainSP: true }
];

/**
 * Roll on Wild Magic Surge table
 * @returns {Object} - { roll: number, effect: Object }
 */
export function rollWildMagicSurge() {
  const roll = Math.floor(Math.random() * 100) + 1;
  const effect = WILD_MAGIC_SURGE_TABLE.find(e => roll >= e.range[0] && roll <= e.range[1]);
  return { roll, effect };
}

// ========================================================================
// RESOURCE INITIALIZATION & RESET
// ========================================================================

/**
 * Initialize Sorcerer resources for a character
 * @param {Object} character - Character object
 * @returns {Object} - Sorcerer-specific resources
 */
export function initializeSorcererResources(character) {
  const level = getSorcererLevel(character);
  const subclass = getSubclass(character);
  const chaScore = getTotalAbilityScore(character?.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  const resources = {
    sorceryPoints: {
      max: getSorceryPoints(level),
      current: getSorceryPoints(level),
      reset: 'longRest'
    },
    innateSorcery: {
      uses: { max: 2, current: 2, reset: 'longRest' },
      active: false,
      endRound: null
    },
    metamagic: character.metamagic || [],
    metamagicUsedThisTurn: []
  };
  
  // Level 5+: Sorcerous Restoration
  if (level >= 5) {
    resources.sorcerousRestoration = {
      used: false,
      reset: 'longRest'
    };
  }
  
  // Subclass-specific resources
  if (subclass === 'wildMagic') {
    resources.wildMagic = {
      surgeActive: false,
      lastSurgeRoll: null,
      tidesOfChaos: { used: false, reset: 'surge' }
    };
  }
  
  if (subclass === 'draconic') {
    resources.draconic = {
      ancestorType: character.dragonType || 'red',
      elementType: getDraconicElement(character).element,
      wingsActive: false
    };
  }
  
  if (subclass === 'clockwork') {
    resources.clockwork = {
      restoreBalance: {
        uses: { max: Math.max(1, chaMod), current: Math.max(1, chaMod) },
        reset: 'longRest'
      }
    };
    if (level >= 14) {
      resources.clockwork.tranceOfOrder = { used: false, reset: 'longRest', active: false };
    }
  }
  
  if (subclass === 'aberrant') {
    resources.aberrant = {
      psionicSorceryUsed: false
    };
    if (level >= 14) {
      resources.aberrant.warpingImplosion = { used: false, reset: 'longRest' };
    }
  }
  
  return resources;
}

/**
 * Reset Sorcerer resources on short rest
 * @param {Object} character - Character object
 * @returns {Object} - Updated resources
 */
export function resetSorcererResourcesOnShortRest(character) {
  const level = getSorcererLevel(character);
  const updates = {};
  
  // Sorcerous Restoration (L5+): Regain half level SP once per long rest
  // But can be triggered during short rest if not used
  // (Actually this is already 1/LR, so nothing resets on short rest by default)
  
  // Reset turn-based tracking
  updates.metamagicUsedThisTurn = [];
  
  return updates;
}

/**
 * Reset Sorcerer resources on long rest
 * @param {Object} character - Character object
 * @returns {Object} - Updated resources
 */
export function resetSorcererResourcesOnLongRest(character) {
  const level = getSorcererLevel(character);
  const subclass = getSubclass(character);
  const chaScore = getTotalAbilityScore(character?.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  // Include short rest resets
  const updates = resetSorcererResourcesOnShortRest(character);
  
  // Full SP restore
  updates.sorceryPoints = {
    max: getSorceryPoints(level),
    current: getSorceryPoints(level),
    reset: 'longRest'
  };
  
  // Innate Sorcery
  updates.innateSorcery = {
    uses: { max: 2, current: 2, reset: 'longRest' },
    active: false,
    endRound: null
  };
  
  // Sorcerous Restoration
  if (level >= 5) {
    updates.sorcerousRestoration = { used: false, reset: 'longRest' };
  }
  
  // Subclass resets
  if (subclass === 'wildMagic') {
    updates.wildMagic = {
      surgeActive: false,
      lastSurgeRoll: null,
      tidesOfChaos: { used: false, reset: 'surge' }
    };
  }
  
  if (subclass === 'clockwork') {
    updates.clockwork = {
      restoreBalance: {
        uses: { max: Math.max(1, chaMod), current: Math.max(1, chaMod) },
        reset: 'longRest'
      }
    };
    if (level >= 14) {
      updates.clockwork.tranceOfOrder = { used: false, reset: 'longRest', active: false };
    }
  }
  
  if (subclass === 'aberrant') {
    updates.aberrant = {
      psionicSorceryUsed: false
    };
    if (level >= 14) {
      updates.aberrant.warpingImplosion = { used: false, reset: 'longRest' };
    }
  }
  
  return updates;
}

// ========================================================================
// SPELL DC & ATTACK BONUS
// ========================================================================

/**
 * Calculate Sorcerer spell save DC
 * DC = 8 + Proficiency + CHA modifier + Innate Sorcery bonus
 * 
 * @param {Object} character - Character object
 * @returns {number} - Spell save DC
 */
export function getSorcererSpellDC(character) {
  if (!character) return 8;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  const innateSorceryBonus = getInnateSorceryBonus(character);
  
  return 8 + profBonus + chaMod + innateSorceryBonus;
}

/**
 * Calculate Sorcerer spell attack bonus
 * Bonus = Proficiency + CHA modifier
 * 
 * @param {Object} character - Character object
 * @returns {number} - Spell attack bonus
 */
export function getSorcererSpellAttackBonus(character) {
  if (!character) return 0;
  
  const profBonus = calculateProficiencyBonus(character.level || 1);
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  return profBonus + chaMod;
}

// ========================================================================
// FEATURE GENERATION
// ========================================================================

/**
 * Get all Sorcerer features for a given level
 * @param {number} level - Sorcerer level
 * @param {string} subclass - Subclass ID
 * @returns {Array} - Array of feature objects
 */
export function getSorcererFeaturesForLevel(level, subclass = null) {
  const features = [];
  
  // Level 1: Innate Sorcery
  if (level >= 1) {
    features.push({
      id: 'innate-sorcery',
      name: 'Innate Sorcery',
      description: 'Bonus action: +1 to spell save DCs, Advantage on spell attacks for 1 minute. 2/Long Rest.',
      level: 1,
      actionType: 'bonus',
      uses: { max: 2, current: 2, resetOn: 'long rest' }
    });
  }
  
  // Level 2: Font of Magic
  if (level >= 2) {
    features.push({
      id: 'font-of-magic',
      name: 'Font of Magic',
      description: `Sorcery Points: ${getSorceryPoints(level)}. Convert slots ↔ SP.`,
      level: 2,
      actionType: 'special'
    });
    features.push({
      id: 'metamagic',
      name: 'Metamagic',
      description: `${getMetamagicCount(level)} Metamagic options known.`,
      level: 2,
      actionType: 'special'
    });
  }
  
  // Level 5: Sorcerous Restoration
  if (level >= 5) {
    features.push({
      id: 'sorcerous-restoration',
      name: 'Sorcerous Restoration',
      description: `Bonus action: Regain ${Math.floor(level / 2)} SP. 1/Long Rest.`,
      level: 5,
      actionType: 'bonus',
      uses: { max: 1, current: 1, resetOn: 'long rest' }
    });
  }
  
  // Level 7: Sorcery Incarnate
  if (level >= 7) {
    features.push({
      id: 'sorcery-incarnate',
      name: 'Sorcery Incarnate',
      description: 'While Innate Sorcery is active, can use 2 Metamagic options on one spell.',
      level: 7,
      actionType: 'passive'
    });
  }
  
  // Level 20: Arcane Apotheosis
  if (level >= 20) {
    features.push({
      id: 'arcane-apotheosis',
      name: 'Arcane Apotheosis',
      description: 'While Innate Sorcery is active, Empowered Spell costs 0 SP.',
      level: 20,
      actionType: 'passive'
    });
  }
  
  // Add subclass features
  if (subclass && SORCERER_SUBCLASSES[subclass]) {
    const subclassData = SORCERER_SUBCLASSES[subclass];
    Object.entries(subclassData.features).forEach(([featureLevel, featureList]) => {
      if (level >= parseInt(featureLevel)) {
        features.push(...featureList);
      }
    });
  }
  
  return features;
}

// ========================================================================
// DEFAULT EXPORT
// ========================================================================

export default {
  // Level & SP
  getSorcererLevel,
  getSorceryPoints,
  getSpellSlotCost,
  getSlotToSpCost,
  // Metamagic
  METAMAGIC_OPTIONS,
  getMetamagicCost,
  getMetamagicOptions,
  getMetamagicCount,
  canTwinSpell,
  canApplyMetamagic,
  // Innate Sorcery
  getInnateSorceryBonus,
  canUseInnateSorcery,
  // Sorcerous Restoration
  canUseSorcerousRestoration,
  // Subclass
  getSubclass,
  SORCERER_SUBCLASSES,
  canUseBendLuck,
  getDraconicElement,
  hasDragonWings,
  canUseTranceOfOrder,
  // Wild Magic
  WILD_MAGIC_SURGE_TABLE,
  rollWildMagicSurge,
  // Resource Management
  initializeSorcererResources,
  resetSorcererResourcesOnShortRest,
  resetSorcererResourcesOnLongRest,
  // Spell DC
  getSorcererSpellDC,
  getSorcererSpellAttackBonus,
  // Features
  getSorcererFeaturesForLevel
};
