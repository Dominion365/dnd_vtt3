/**
 * spellEffects.js
 *
 * Maps spell properties to visual effect configurations.
 * Handles color coding and animation type selection based on spell school, damage type, and specific spell names.
 */

export const SPELL_COLORS = {
  FIRE: { primary: '#ff4500', secondary: '#ffa500' }, // Red-Orange / Orange
  LIGHTNING: { primary: '#ffffff', secondary: '#00bfff' }, // White / Deep Sky Blue
  COLD: { primary: '#ffffff', secondary: '#e0ffff' }, // White / Light Cyan
  POISON: { primary: '#32cd32', secondary: '#006400' }, // Lime Green / Dark Green
  ACID: { primary: '#adff2f', secondary: '#32cd32' }, // Green Yellow / Lime Green
  FORCE: { primary: '#8a2be2', secondary: '#dda0dd' }, // Blue Violet / Plum
  NECROTIC: { primary: '#2f4f4f', secondary: '#000000' }, // Dark Slate Gray / Black
  RADIANT: { primary: '#ffd700', secondary: '#fffacd' }, // Gold / Lemon Chiffon
  THUNDER: { primary: '#d3d3d3', secondary: '#696969' }, // Light Gray / Dim Gray
  PSYCHIC: { primary: '#ff1493', secondary: '#ff69b4' }, // Deep Pink / Hot Pink
  DEFAULT: { primary: '#00ffff', secondary: '#ffffff' } // Cyan / White (Arcane default)
};

export const ANIMATION_TYPES = {
  PROJECTILE: 'projectile',
  BEAM: 'beam',
  EXPLOSION: 'explosion',
  AREA_SPHERE: 'area_sphere',
  AREA_CONE: 'area_cone',
  AREA_LINE: 'area_line',
  MAGIC_MISSILE: 'magic_missile',
  SELF_BUFF: 'self_buff',
  HEAL: 'heal',
  TELEPORT: 'teleport',
  AURA: 'aura',
  GROUND_EFFECT: 'ground_effect',
  CHAIN_BEAM: 'chain_beam',
  DRAIN: 'drain',
  SLEEP_ZZZ: 'sleep_zzz',
  WALL_RISE: 'wall_rise',

  // Spell Charge Effects
  SPELL_CHARGE_AURA: 'spell_charge_aura',
  SPELL_CHARGE_VORTEX: 'spell_charge_vortex',
  SPELL_CHARGE_RUNES: 'spell_charge_runes',
  SPELL_CHARGE_SURGE: 'spell_charge_surge',
  SPELL_CHARGE_SURGE: 'spell_charge_surge',
  SPELL_CHARGE_RADIANCE: 'spell_charge_radiance',

  // New Light Effects
  HOLY_BEAM: 'holy_beam',
  NOVA_BLAST: 'nova_blast',
  FAIRY_LIGHTS: 'fairy_lights',
  ENERGY_BEAM: 'energy_beam',
  HEALING_PARTICLES: 'healing_particles',
  POLYMORPH: 'polymorph',
  WILD_SHAPE: 'wild_shape'
};

/**
 * specific spell overrides for unique animations
 */
const SPELL_OVERRIDES = {
  'Magic Missile': { type: ANIMATION_TYPES.MAGIC_MISSILE, color: SPELL_COLORS.FORCE },
  'Fireball': { type: ANIMATION_TYPES.NOVA_BLAST, color: SPELL_COLORS.FIRE, projectile: true }, // Upgraded to Nova Blast
  'Scorching Ray': { type: ANIMATION_TYPES.PROJECTILE, color: SPELL_COLORS.FIRE, count: 3 },
  'Eldritch Blast': { type: ANIMATION_TYPES.ENERGY_BEAM, color: SPELL_COLORS.FORCE },
  'Ray of Frost': { type: ANIMATION_TYPES.ENERGY_BEAM, color: SPELL_COLORS.COLD }, // Upgraded to Energy Beam
  'Lightning Bolt': { type: ANIMATION_TYPES.ENERGY_BEAM, color: SPELL_COLORS.LIGHTNING, width: 8 },
  'Chain Lightning': { type: ANIMATION_TYPES.CHAIN_BEAM, color: SPELL_COLORS.LIGHTNING }, // Keep chain behavior but maybe update chain beam later
  'Burning Hands': { type: ANIMATION_TYPES.AREA_CONE, color: SPELL_COLORS.FIRE },
  'Cone of Cold': { type: ANIMATION_TYPES.AREA_CONE, color: SPELL_COLORS.COLD },
  'Cure Wounds': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: SPELL_COLORS.RADIANT },
  'Healing Word': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: SPELL_COLORS.RADIANT },
  // 'Shield' removed from here to be overridden below with new animation
  'Mage Armor': { type: ANIMATION_TYPES.SELF_BUFF, color: SPELL_COLORS.FORCE },
  'Sleep': { type: ANIMATION_TYPES.SLEEP_ZZZ, color: SPELL_COLORS.ENCHANTMENT },
  'Wall of Fire': { type: ANIMATION_TYPES.WALL_RISE, color: SPELL_COLORS.FIRE },
  'Misty Step': { type: ANIMATION_TYPES.TELEPORT, color: { primary: '#c0c0c0', secondary: '#ffffff' } }, // Silver mist
  'Dimension Door': { type: ANIMATION_TYPES.TELEPORT, color: { primary: '#8a2be2', secondary: '#4b0082' } }, // Purple
  'Teleport': { type: ANIMATION_TYPES.TELEPORT, color: { primary: '#8a2be2', secondary: '#ffffff' } },
  'Polymorph': { type: ANIMATION_TYPES.POLYMORPH, color: { primary: '#da70d6', secondary: '#ffffff' } }, // Orchid
  'Alter Self': { type: ANIMATION_TYPES.POLYMORPH, color: { primary: '#da70d6', secondary: '#ffffff' } },
  'Shapechange': { type: ANIMATION_TYPES.POLYMORPH, color: { primary: '#da70d6', secondary: '#ffffff' } },
  'Animal Shapes': { type: ANIMATION_TYPES.WILD_SHAPE, color: { primary: '#228b22', secondary: '#8b4513' } },
  'Spirit Guardians': { type: ANIMATION_TYPES.AURA, color: SPELL_COLORS.RADIANT, duration: 3000 }, // Sustained loop logic usually handled by effect manager, but init anim here
  'Fire Shield': { type: ANIMATION_TYPES.AURA, color: SPELL_COLORS.FIRE },
  'Grease': { type: ANIMATION_TYPES.GROUND_EFFECT, color: { primary: '#f0e68c', secondary: '#8b4513' } },
  'Web': { type: ANIMATION_TYPES.GROUND_EFFECT, color: { primary: '#d3d3d3', secondary: '#ffffff' } },
  'Entangle': { type: ANIMATION_TYPES.GROUND_EFFECT, color: { primary: '#228b22', secondary: '#006400' } },
  'Vampiric Touch': { type: ANIMATION_TYPES.DRAIN, color: SPELL_COLORS.NECROTIC },
  'Enervation': { type: ANIMATION_TYPES.DRAIN, color: SPELL_COLORS.NECROTIC },
  'Moonbeam': { type: ANIMATION_TYPES.HOLY_BEAM, color: { primary: '#e0e0ff', secondary: '#ffffff' } },
  'Sacred Flame': { type: ANIMATION_TYPES.HOLY_BEAM, color: SPELL_COLORS.RADIANT },
  'Healing Spirit': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: SPELL_COLORS.RADIANT },
  'Mass Cure Wounds': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: SPELL_COLORS.RADIANT },
  'Insect Plague': { type: ANIMATION_TYPES.INSECT_SWARM, color: { primary: '#3d2b1f', secondary: '#000000' } },
  'Thorn Whip': { type: ANIMATION_TYPES.THORN_WHIP, color: { primary: '#2e8b57', secondary: '#006400' } },
  'Spiritual Weapon': { type: ANIMATION_TYPES.SPIRITUAL_WEAPON, color: { primary: '#add8e6', secondary: '#ffffff' } },
  'Sunburst': { type: ANIMATION_TYPES.NOVA_BLAST, color: SPELL_COLORS.RADIANT }, // Upgraded
  'Faerie Fire': { type: ANIMATION_TYPES.FAERIE_LIGHTS, color: { primary: '#ff00ff', secondary: '#ffffff' } },
  'Acid Splash': { type: ANIMATION_TYPES.ACID_SPLATTER, color: SPELL_COLORS.ACID },
  'Ice Storm': { type: ANIMATION_TYPES.ICE_FALL, color: SPELL_COLORS.COLD },
  'Thunderwave': { type: ANIMATION_TYPES.SHOCKWAVE, color: SPELL_COLORS.THUNDER },
  'Flame Strike': { type: ANIMATION_TYPES.HOLY_BEAM, color: SPELL_COLORS.FIRE },
  'Call Lightning': { type: ANIMATION_TYPES.LIGHTNING_STORM, color: SPELL_COLORS.LIGHTNING },
  'Meteor Swarm': { type: ANIMATION_TYPES.METEOR_FALL, color: SPELL_COLORS.FIRE },
  'Darkness': { type: ANIMATION_TYPES.DARKNESS_CLOUD, color: { primary: '#000000', secondary: '#2f4f4f' } },
  'Finger of Death': { type: ANIMATION_TYPES.BONE_SPIRIT, color: SPELL_COLORS.NECROTIC },

  // New Animation Mappings (Cantrips/Level 1)
  'Thunderclap': { type: ANIMATION_TYPES.SONIC_RIPPLE, color: SPELL_COLORS.THUNDER },
  'Vicious Mockery': { type: ANIMATION_TYPES.SONIC_RIPPLE, color: SPELL_COLORS.PSYCHIC },
  'Dissonant Whispers': { type: ANIMATION_TYPES.SONIC_RIPPLE, color: SPELL_COLORS.PSYCHIC },

  'Ice Knife': { type: ANIMATION_TYPES.ICE_SHARD, color: SPELL_COLORS.COLD },
  'Ray of Frost': { type: ANIMATION_TYPES.ICE_SHARD, color: SPELL_COLORS.COLD },
  'Frostbite': { type: ANIMATION_TYPES.ICE_SHARD, color: SPELL_COLORS.COLD },

  'Chromatic Orb': { type: ANIMATION_TYPES.ARCANE_ORB, color: SPELL_COLORS.DEFAULT },
  'Magic Stone': { type: ANIMATION_TYPES.ARCANE_ORB, color: { primary: '#8b4513', secondary: '#d2691e' } },

  'Color Spray': { type: ANIMATION_TYPES.GLITTER_BURST, color: { primary: '#ff00ff', secondary: '#ffff00' } },

  'Grease': { type: ANIMATION_TYPES.GREASE_SLICK, color: { primary: '#1a0d00', secondary: '#554433' } },

  'Chill Touch': { type: ANIMATION_TYPES.SPECTRAL_HAND, color: SPELL_COLORS.NECROTIC },
  'Mage Hand': { type: ANIMATION_TYPES.SPECTRAL_HAND, color: { primary: '#add8e6', secondary: '#ffffff' } },
  'Shocking Grasp': { type: ANIMATION_TYPES.SPECTRAL_HAND, color: SPELL_COLORS.LIGHTNING },
  'Inflict Wounds': { type: ANIMATION_TYPES.SPECTRAL_HAND, color: SPELL_COLORS.NECROTIC },

  'Arms of Hadar': { type: ANIMATION_TYPES.DARK_TENDRILS, color: SPELL_COLORS.NECROTIC },
  'Bane': { type: ANIMATION_TYPES.DARK_TENDRILS, color: SPELL_COLORS.NECROTIC },

  'Shield of Faith': { type: ANIMATION_TYPES.HOLY_BEAM, color: SPELL_COLORS.RADIANT },
  'Sanctuary': { type: ANIMATION_TYPES.SANCTUARY_SHIELD, color: SPELL_COLORS.RADIANT },
  'Shield': { type: ANIMATION_TYPES.SANCTUARY_SHIELD, color: SPELL_COLORS.FORCE },

  // Empowering Effects
  // Empowering Effects
  'Bless': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#ffd700', secondary: '#ffffff' } },
  'Heroism': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#ff4500', secondary: '#ffd700' } },
  'Aid': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#ffffff', secondary: '#87ceeb' } },
  'Guidance': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#d3d3d3', secondary: '#ffffff' } },
  'False Life': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#8b0000', secondary: '#000000' } }
};

/**
 * Get the color configuration for a given damage type or school
 * @param {string} damageType
 * @param {string} school
 * @returns {Object} { primary, secondary } colors
 */
export function getSpellColor(damageType, school) {
  if (damageType) {
    const typeKey = damageType.toUpperCase();
    if (SPELL_COLORS[typeKey]) return SPELL_COLORS[typeKey];
  }

  // Fallback based on school if no damage type
  // (This is a loose mapping for visual flavor)
  switch (school) {
    case 'evocation': return SPELL_COLORS.FIRE; // Often elemental
    case 'necromancy': return SPELL_COLORS.NECROTIC;
    case 'illusion': return { primary: '#da70d6', secondary: '#ee82ee' }; // Orchid / Violet
    case 'enchantment': return { primary: '#ff69b4', secondary: '#ff1493' }; // Pink
    case 'divination': return { primary: '#c0c0c0', secondary: '#ffffff' }; // Silver
    case 'abjuration': return { primary: '#4169e1', secondary: '#87cefa' }; // Royal Blue
    case 'conjuration': return { primary: '#ffd700', secondary: '#daa520' }; // Gold
    case 'transmutation': return { primary: '#32cd32', secondary: '#228b22' }; // Green
    default: return SPELL_COLORS.DEFAULT;
  }
}

/**
 * Determines the charge effect type based on spell school and properties
 * @param {Object} spell - The spell data object
 * @returns {string} Charge effect type
 */
export function getSpellChargeEffectType(spell) {
  const lowerName = spell.name.toLowerCase();
  const school = spell.school?.toLowerCase();

  // Specific spell overrides for charge effects
  if (lowerName.includes('fireball') || lowerName.includes('burning') || lowerName.includes('flame')) {
    return ANIMATION_TYPES.SPELL_CHARGE_SURGE;
  }

  if (lowerName.includes('lightning') || lowerName.includes('thunder') || lowerName.includes('storm')) {
    return ANIMATION_TYPES.SPELL_CHARGE_VORTEX;
  }

  if (lowerName.includes('magic missile') || lowerName.includes('eldritch blast') || lowerName.includes('ray')) {
    return ANIMATION_TYPES.SPELL_CHARGE_RUNES;
  }

  if (lowerName.includes('heal') || lowerName.includes('cure') || lowerName.includes('restoration')) {
    return ANIMATION_TYPES.SPELL_CHARGE_RADIANCE;
  }

  if (lowerName.includes('shield') || lowerName.includes('armor') || lowerName.includes('protection')) {
    return ANIMATION_TYPES.SPELL_CHARGE_AURA;
  }

  // School-based defaults
  switch (school) {
    case 'evocation':
      return ANIMATION_TYPES.SPELL_CHARGE_SURGE;
    case 'necromancy':
      return ANIMATION_TYPES.SPELL_CHARGE_VORTEX;
    case 'illusion':
    case 'enchantment':
      return ANIMATION_TYPES.SPELL_CHARGE_RUNES;
    case 'divination':
    case 'abjuration':
      return ANIMATION_TYPES.SPELL_CHARGE_AURA;
    case 'conjuration':
    case 'transmutation':
      return ANIMATION_TYPES.SPELL_CHARGE_RADIANCE;
    default:
      // Default based on spell level - higher level spells get more dramatic effects
      if (spell.level >= 5) {
        return ANIMATION_TYPES.SPELL_CHARGE_RADIANCE;
      } else if (spell.level >= 3) {
        return ANIMATION_TYPES.SPELL_CHARGE_SURGE;
      } else {
        return ANIMATION_TYPES.SPELL_CHARGE_AURA;
      }
  }
}

/**
 * Determines the animation configuration for a spell
 * @param {Object} spell - The spell data object
 * @returns {Object} Animation config { type, color, ... }
 */
export function getSpellAnimationConfig(spell) {
  // Check for specific overrides first
  if (SPELL_OVERRIDES[spell.name]) {
    return {
      ...SPELL_OVERRIDES[spell.name],
      name: spell.name
    };
  }

  // Determine color
  const damageType = spell.damageType || (spell.damageInflict && spell.damageInflict[0]);
  const color = getSpellColor(damageType, spell.school);

  // Determine type based on range/area
  let type = ANIMATION_TYPES.PROJECTILE; // Default
  let size = 1; // Default size (grid cells)

  if (spell.range) {
    if (typeof spell.range === 'string') {
      if (spell.range.toLowerCase().includes('self')) {
        if (spell.areaTags?.includes('C') || spell.areaTags?.includes('S')) {
          // Self radius/cube (like Thunderwave)
          type = ANIMATION_TYPES.AREA_SPHERE;
          size = 3; // Default roughly 15ft (3 squares) for self AOE
        } else {
          type = ANIMATION_TYPES.SELF_BUFF;
        }
      } else if (spell.range.toLowerCase().includes('touch')) {
        type = ANIMATION_TYPES.PROJECTILE; // Or a short melee effect?
      }
    } else if (typeof spell.range === 'object') {
      // XPHB / structured format
      if (spell.range.type === 'cone') {
        type = ANIMATION_TYPES.AREA_CONE;
        if (spell.range.distance && spell.range.distance.amount) {
          size = Math.ceil(spell.range.distance.amount / 5);
        }
      } else if (spell.range.type === 'radius' || spell.range.type === 'sphere') {
        type = ANIMATION_TYPES.AREA_SPHERE;
        if (spell.range.distance && spell.range.distance.amount) {
          size = Math.ceil(spell.range.distance.amount / 5);
        }
      } else if (spell.range.type === 'line') {
        type = ANIMATION_TYPES.BEAM;
      } else if (spell.range.type === 'point' && spell.range.distance.type === 'self') {
        type = ANIMATION_TYPES.SELF_BUFF;
      }
    }
  }

  if (spell.aoe) {
    switch (spell.aoe.type) {
      case 'cone':
        type = ANIMATION_TYPES.AREA_CONE;
        size = Math.ceil((spell.aoe.size || 15) / 5);
        break;
      case 'line':
        type = ANIMATION_TYPES.BEAM;
        break; // Line AoE is often a beam
      case 'sphere':
        type = ANIMATION_TYPES.AREA_SPHERE;
        size = Math.ceil((spell.aoe.size || 20) / 5);
        break;
      case 'cube':
        type = ANIMATION_TYPES.AREA_SPHERE;
        size = Math.ceil((spell.aoe.size || 20) / 5);
        break; // Approx
    }
  }

  // Fuzzy matching heuristics
  const lowerName = spell.name.toLowerCase();

  if (lowerName.includes('teleport') || lowerName.includes('step') || lowerName.includes('dimension')) {
    type = ANIMATION_TYPES.TELEPORT;
  }

  if (lowerName.includes('aura') || lowerName.includes('spirit')) {
    type = ANIMATION_TYPES.AURA;
  }

  if (lowerName.includes('ray')) {
    type = ANIMATION_TYPES.BEAM;
  }

  if (lowerName.includes('drain') || lowerName.includes('vampiric')) {
    type = ANIMATION_TYPES.DRAIN;
  }

  return {
    type,
    color,
    size,
    name: spell.name
  };
}
