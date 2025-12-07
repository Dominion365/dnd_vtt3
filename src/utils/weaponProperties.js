/**
 * Weapon Properties and Mastery Definitions
 * Descriptions from D&D 2024 Player's Handbook
 */

export const WEAPON_PROPERTIES = {
  // XPHB Properties
  'A|XPHB': {
    name: 'Ammunition',
    description: 'You can use a weapon that has the Ammunition property to make a ranged attack only if you have ammunition to fire from the weapon. Each time you attack with the weapon, you expend one piece of ammunition. Drawing the ammunition from a quiver, case, or other container is part of the attack (you need a free hand to load a one-handed weapon).'
  },
  'F|XPHB': {
    name: 'Finesse',
    description: 'When making an attack with a Finesse weapon, you use your choice of your Strength or Dexterity modifier for the attack and damage rolls. You must use the same modifier for both rolls.'
  },
  'H|XPHB': {
    name: 'Heavy',
    description: 'You have Disadvantage on attack rolls with a Heavy weapon if it\'s a Melee weapon and your Strength score isn\'t at least 13 or if it\'s a Ranged weapon and your Dexterity score isn\'t at least 13.'
  },
  'L|XPHB': {
    name: 'Light',
    description: 'When you take the Attack action on your turn and attack with a Light weapon, you can make one extra attack as a Bonus Action later on the same turn. That extra attack must be made with a different Light weapon, and you don\'t add your ability modifier to the extra attack\'s damage unless that modifier is negative.'
  },
  'LD|XPHB': {
    name: 'Loading',
    description: 'You can fire only one piece of ammunition from a Loading weapon when you use an action, a Bonus Action, or a Reaction to fire it, regardless of the number of attacks you can normally make.'
  },
  'R|XPHB': {
    name: 'Range',
    description: 'A weapon that has the Range property can be used to make a ranged attack. The range lists two numbers. The first is the weapon\'s normal range in feet, and the second is the weapon\'s long range. When attacking a target beyond normal range, you have Disadvantage on the attack roll. You can\'t attack a target beyond the weapon\'s long range.'
  },
  'RE|XPHB': {
    name: 'Reach',
    description: 'A Reach weapon adds 5 feet to your reach when you attack with it, as well as when determining your reach for Opportunity Attacks with it.'
  },
  'T|XPHB': {
    name: 'Thrown',
    description: 'If a weapon has the Thrown property, you can throw the weapon to make a ranged attack, using the same ability modifier you would use for a melee attack with that weapon.'
  },
  '2H|XPHB': {
    name: 'Two-Handed',
    description: 'A Two-Handed weapon requires two hands to use.'
  },
  'V|XPHB': {
    name: 'Versatile',
    description: 'A Versatile weapon can be used with one or two hands. A damage value in parentheses appears with the property—the damage dealt when the weapon is used with two hands.'
  },
  // PHB (Classic) Properties
  'A': {
    name: 'Ammunition',
    description: 'You can use a weapon that has the ammunition property to make a ranged attack only if you have ammunition to fire from the weapon.'
  },
  'F': {
    name: 'Finesse',
    description: 'When making an attack with a finesse weapon, you use your choice of your Strength or Dexterity modifier for the attack and damage rolls.'
  },
  'H': {
    name: 'Heavy',
    description: 'Small creatures have disadvantage on attack rolls with heavy weapons.'
  },
  'L': {
    name: 'Light',
    description: 'A light weapon is small and easy to handle, making it ideal for use when fighting with two weapons.'
  },
  'LD': {
    name: 'Loading',
    description: 'Because of the time required to load this weapon, you can fire only one piece of ammunition from it when you use an action, bonus action, or reaction to fire it, regardless of the number of attacks you can normally make.'
  },
  'R': {
    name: 'Range',
    description: 'A weapon that can be used to make a ranged attack has a range shown in parentheses after the ammunition or thrown property.'
  },
  'RE': {
    name: 'Reach',
    description: 'This weapon adds 5 feet to your reach when you attack with it.'
  },
  'T': {
    name: 'Thrown',
    description: 'If a weapon has the thrown property, you can throw the weapon to make a ranged attack.'
  },
  '2H': {
    name: 'Two-Handed',
    description: 'This weapon requires two hands to use.'
  },
  'V': {
    name: 'Versatile',
    description: 'This weapon can be used with one or two hands. A damage value in parentheses appears with the property—the damage when the weapon is used with two hands to make a melee attack.'
  }
};

export const WEAPON_MASTERY = {
  'Cleave|XPHB': {
    name: 'Cleave',
    description: 'If you hit a creature with a melee attack using this weapon, you can make an attack roll with the weapon against a second creature within 5 feet of the first that is also within your reach. On a hit, the second creature takes the weapon\'s damage, but don\'t add your ability modifier to that damage unless that modifier is negative. You can make this extra attack only once per turn.'
  },
  'Graze|XPHB': {
    name: 'Graze',
    description: 'If your attack roll with this weapon misses a creature, you can deal damage to that creature equal to the ability modifier you used to make the attack roll. This damage is the same type dealt by the weapon, and the damage can be increased only by increasing the ability modifier.'
  },
  'Nick|XPHB': {
    name: 'Nick',
    description: 'When you make the extra attack of the Light property, you can make it as part of the Attack action instead of as a Bonus Action. You can make this extra attack only once per turn.'
  },
  'Push|XPHB': {
    name: 'Push',
    description: 'If you hit a creature with this weapon, you can push the creature up to 10 feet straight away from yourself if it is Large or smaller.'
  },
  'Sap|XPHB': {
    name: 'Sap',
    description: 'If you hit a creature with this weapon, that creature has Disadvantage on its next attack roll before the start of your next turn.'
  },
  'Slow|XPHB': {
    name: 'Slow',
    description: 'If you hit a creature with this weapon and deal damage to it, you can reduce its Speed by 10 feet until the start of your next turn. If the creature is hit more than once by weapons that have this property, the Speed reduction doesn\'t exceed 10 feet.'
  },
  'Topple|XPHB': {
    name: 'Topple',
    description: 'If you hit a creature with this weapon, you can force the creature to make a Constitution saving throw (DC 8 plus the ability modifier used to make the attack roll and your Proficiency Bonus). On a failed save, the creature has the Prone condition.'
  },
  'Vex|XPHB': {
    name: 'Vex',
    description: 'If you hit a creature with this weapon and deal damage to it, you have Advantage on your next attack roll against that creature before the end of your next turn.'
  }
};

/**
 * Get property definition
 */
export const getPropertyDefinition = (propertyCode) => {
  return WEAPON_PROPERTIES[propertyCode] || null;
};

/**
 * Get mastery definition
 */
export const getMasteryDefinition = (masteryCode) => {
  return WEAPON_MASTERY[masteryCode] || null;
};

/**
 * Parse property codes from item
 */
export const parseProperties = (item) => {
  if (!item.property) return [];
  
  return item.property.map(prop => {
    const def = getPropertyDefinition(prop);
    return def ? { code: prop, ...def } : null;
  }).filter(Boolean);
};

/**
 * Parse mastery codes from item
 */
export const parseMastery = (item) => {
  if (!item.mastery) return [];
  
  return item.mastery.map(mastery => {
    // Handle both string and object formats
    const masteryCode = typeof mastery === 'string' ? mastery : mastery.uid || mastery;
    const def = getMasteryDefinition(masteryCode);
    return def ? { code: masteryCode, ...def } : null;
  }).filter(Boolean);
};