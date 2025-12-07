// Special property definitions with display names and descriptions
export const SPECIAL_PROPERTIES = {
  // Weapon Properties
  armor_piercing: {
    name: 'Armor Piercing',
    description: 'Ignores half of target\'s armor value when calculating damage.'
  },
  stun_chance: {
    name: 'Stun Chance',
    description: 'On hit, target must make a Fortitude save or be stunned for 1 turn.'
  },
  smart_targeting: {
    name: 'Smart Targeting',
    description: 'Auto-tracking rounds provide +1 bonus to attack rolls.'
  },
  burst_fire: {
    name: 'Burst Fire',
    description: 'Can fire multiple rounds in a single attack action.'
  },
  burning: {
    name: 'Burning',
    description: 'On hit, target takes 1 damage per turn for 3 turns (Fortitude save ends).'
  },
  full_auto: {
    name: 'Full Auto',
    description: 'Can make multiple attacks against targets in a cone or line.'
  },
  suppression: {
    name: 'Suppression',
    description: 'Targets in area must succeed on Willpower save or take -2 to attacks.'
  },
  heavy_weapon: {
    name: 'Heavy Weapon',
    description: 'Requires setup action before firing. Cannot move and fire same turn.'
  },
  explosive: {
    name: 'Explosive',
    description: 'Deals damage in an area of effect, ignores cover.'
  },
  area_damage: {
    name: 'Area Damage',
    description: 'Affects all targets within blast radius.'
  },
  penetration: {
    name: 'Penetration',
    description: 'Projectile continues through target to hit enemies behind.'
  },
  close_range_bonus: {
    name: 'Close Range',
    description: '+2 damage when attacking targets within 3 tiles.'
  },
  quick_draw: {
    name: 'Quick Draw',
    description: 'Can be drawn and fired as a single action.'
  },
  piercing_shot: {
    name: 'Piercing Shot',
    description: 'On a roll of 12, deal +1 damage.'
  },
  overwhelm: {
    name: 'Overwhelm',
    description: 'If 3+ hits connect, target is suppressed (attack -2 next turn).'
  },
  scope: {
    name: 'Scope',
    description: 'Provides +1 attack bonus at long range (6+ tiles).'
  },
  deadly_strike: {
    name: 'Deadly Strike',
    description: 'Critical hits (12 on attack roll) deal double damage.'
  },
  
  // Armor Properties
  targeting_assist: {
    name: 'Targeting Assist',
    description: 'AR system provides tactical overlay and threat analysis.'
  },
  '+1_ranged': {
    name: '+1 Ranged',
    description: '+1 bonus to all ranged attack rolls.'
  },
  strength_boost: {
    name: 'Strength Boost',
    description: 'Powered exoskeleton enhances physical capabilities.'
  },
  '+1_melee': {
    name: '+1 Melee',
    description: '+1 bonus to melee damage rolls.'
  },
  active_camo: {
    name: 'Active Camo',
    description: 'Adaptive camouflage bends light around wearer.'
  },
  '+2_stealth': {
    name: '+2 Stealth',
    description: '+2 bonus to stealth and infiltration checks.'
  },
  
  // Grenade Properties
  ignores_cover: {
    name: 'Ignores Cover',
    description: 'Area effect bypasses cover bonuses and line of sight.'
  }
};

// Format special property for display
export function formatSpecialProperty(propKey) {
  const prop = SPECIAL_PROPERTIES[propKey];
  return prop ? prop.name : propKey.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// Get description for special property
export function getSpecialPropertyDescription(propKey) {
  const prop = SPECIAL_PROPERTIES[propKey];
  return prop ? prop.description : 'No description available.';
}