/**
 * spellEffects.js
 *
 * Maps spell properties to visual effect configurations.
 * Handles color coding and animation type selection based on spell school, damage type, and specific spell names.
 */

import { getLowLevelSpellAnimation } from '../data/lowLevelSpellAnimations.js';
import { getMidLevelSpellAnimation } from '../data/midLevelSpellAnimations.js';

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
  BEAM: 'spell_beam',
  EXPLOSION: 'explosion',
  FIREBALL: 'fireball',
  AREA_SPHERE: 'spell_sphere',
  AREA_CONE: 'spell_cone',
  AREA_LINE: 'spell_beam',
  MAGIC_MISSILE: 'magic_missile',
  SELF_BUFF: 'aura_spin',
  HEAL: 'healing_pulse',
  TELEPORT: 'teleport_flash',
  AURA: 'aura_spin',
  GROUND_EFFECT: 'ground_effect',
  CHAIN_BEAM: 'chain_beam',
  DRAIN: 'drain_beam',
  SLEEP_ZZZ: 'sleep_zzz',
  WALL_RISE: 'wall_rise',

  // Spell Charge Effects
  SPELL_CHARGE_AURA: 'spell_charge_aura',
  SPELL_CHARGE_VORTEX: 'spell_charge_vortex',
  SPELL_CHARGE_RUNES: 'spell_charge_runes',
  SPELL_CHARGE_SURGE: 'spell_charge_surge',
  SPELL_CHARGE_RADIANCE: 'spell_charge_radiance',

  // New Light Effects
  HOLY_BEAM: 'holy_beam',
  NOVA_BLAST: 'nova_blast',
  FAIRY_LIGHTS: 'fairy_lights',
  ENERGY_BEAM: 'energy_beam',
  HEALING_PARTICLES: 'healing_particles',
  SLEEP_CLOUD: 'sleep_cloud',
  HYPNOTIC_PATTERN: 'hypnotic_pattern',
  HOLD_PERSON: 'hold_person',
  MIRROR_IMAGE: 'mirror_image',
  BLUR_FIELD: 'blur_field',
  HASTE_SURGE: 'haste_surge',
  SLOW_FIELD: 'slow_field',
  COUNTERSPELL: 'counterspell',
  DISPEL_MAGIC: 'dispel_magic',
  CLOUDKILL: 'cloudkill',
  BANISHMENT: 'banishment',
  FEAR_CONE: 'fear_cone',
  DISINTEGRATE_RAY: 'disintegrate_ray',
  WALL_OF_FORCE: 'wall_of_force',
  PRISMATIC_SPRAY: 'prismatic_spray',
  FORCECAGE: 'forcecage',
  CLOUD_OF_DAGGERS: 'cloud_of_daggers',
  BIGBYS_HAND: 'bigbys_hand',
  RESILIENT_SPHERE: 'resilient_sphere',
  POWER_WORD_KILL: 'power_word_kill',
  TIME_STOP: 'time_stop',
  CONFUSION_FIELD: 'confusion_field',
  SPELL_SIGNATURE: 'spell_signature',
  POLYMORPH: 'polymorph',
  WILD_SHAPE: 'wild_shape',
  LIGHTNING_BOLT: 'lightning_bolt',
  ACID_SPLATTER: 'acid_splatter',
  ICE_FALL: 'ice_fall',
  SHOCKWAVE: 'shockwave',
  SUNBURST: 'sunburst',
  LIGHTNING_STORM: 'lightning_storm',
  METEOR_FALL: 'meteor_fall',
  DARKNESS_CLOUD: 'darkness_cloud',
  BONE_SPIRIT: 'bone_spirit',
  MOONBEAM: 'moonbeam',
  SACRED_FLAME: 'sacred_flame',
  HEALING_PULSE: 'healing_pulse',
  RESTORATIVE_GLOW: 'restorative_glow',
  SPIRIT_GUARDIANS: 'spirit_guardians',
  INSECT_SWARM: 'insect_swarm',
  THORN_WHIP: 'thorn_whip',
  SPIRITUAL_WEAPON: 'spiritual_weapon',
  FAERIE_FIRE: 'faerie_fire',
  VINE_GROWTH: 'vine_growth',
  WEB_TRAP: 'web_trap',
  BLADE_BARRIER: 'blade_barrier',
  SONIC_RIPPLE: 'sonic_ripple',
  ICE_SHARD: 'ice_shard',
  ARCANE_ORB: 'arcane_orb',
  GREASE_SLICK: 'grease_slick',
  SPECTRAL_HAND: 'spectral_hand',
  DARK_TENDRILS: 'dark_tendrils',
  GLITTER_BURST: 'glitter_burst',
  SANCTUARY_SHIELD: 'sanctuary_shield',
  DIVINE_PILLAR: 'divine_pillar'
};

/**
 * specific spell overrides for unique animations
 */
const SPELL_OVERRIDES = {
  'Magic Missile': { type: ANIMATION_TYPES.MAGIC_MISSILE, color: SPELL_COLORS.FORCE },
  'Fireball': { type: ANIMATION_TYPES.FIREBALL, color: SPELL_COLORS.FIRE, projectile: true, radius: 4 },
  'Delayed Blast Fireball': { type: ANIMATION_TYPES.FIREBALL, color: SPELL_COLORS.FIRE, projectile: true, radius: 4 },
  'Fire Bolt': { type: ANIMATION_TYPES.PROJECTILE, color: SPELL_COLORS.FIRE, variant: 'fire_bolt' },
  'Scorching Ray': { type: ANIMATION_TYPES.PROJECTILE, color: SPELL_COLORS.FIRE, count: 3, variant: 'scorching_ray' },
  'Guiding Bolt': { type: ANIMATION_TYPES.ENERGY_BEAM, color: SPELL_COLORS.RADIANT },
  'Eldritch Blast': { type: ANIMATION_TYPES.ENERGY_BEAM, color: SPELL_COLORS.FORCE },
  'Witch Bolt': { type: ANIMATION_TYPES.ENERGY_BEAM, color: SPELL_COLORS.LIGHTNING },
  'Lightning Bolt': { type: ANIMATION_TYPES.LIGHTNING_BOLT, color: SPELL_COLORS.LIGHTNING, width: 8, size: 20 },
  'Chain Lightning': { type: ANIMATION_TYPES.CHAIN_BEAM, color: SPELL_COLORS.LIGHTNING }, // Keep chain behavior but maybe update chain beam later
  'Burning Hands': { type: ANIMATION_TYPES.AREA_CONE, color: SPELL_COLORS.FIRE, variant: 'flame', size: 3 },
  'Cone of Cold': { type: ANIMATION_TYPES.AREA_CONE, color: SPELL_COLORS.COLD, variant: 'frost', size: 12 },
  'Cure Wounds': { type: ANIMATION_TYPES.HEALING_PULSE, color: SPELL_COLORS.RADIANT, floatingText: '+HP' },
  'Healing Word': { type: ANIMATION_TYPES.RESTORATIVE_GLOW, color: SPELL_COLORS.RADIANT, floatingText: '+HP' },
  'Mass Healing Word': { type: ANIMATION_TYPES.RESTORATIVE_GLOW, color: SPELL_COLORS.RADIANT, radius: 6, floatingText: '+HP' },
  'Dancing Lights': { type: ANIMATION_TYPES.FAIRY_LIGHTS, color: { primary: '#fef08a', secondary: '#ffffff' } },
  // 'Shield' removed from here to be overridden below with new animation
  'Mage Armor': { type: ANIMATION_TYPES.SELF_BUFF, color: SPELL_COLORS.FORCE },
  'Sleep': { type: ANIMATION_TYPES.SLEEP_CLOUD, color: { primary: '#c084fc', secondary: '#fdf2f8' }, radius: 4 },
  'Wall of Fire': { type: ANIMATION_TYPES.WALL_RISE, color: SPELL_COLORS.FIRE, length: 12 },
  'Wall of Force': { type: ANIMATION_TYPES.WALL_OF_FORCE, color: { primary: '#8b5cf6', secondary: '#e0f2fe' }, length: 10, duration: 1800 },
  'Forcecage': { type: ANIMATION_TYPES.FORCECAGE, color: { primary: '#8b5cf6', secondary: '#ffffff' }, width: 4, height: 4, duration: 1800 },
  "Otiluke's Resilient Sphere": { type: ANIMATION_TYPES.RESILIENT_SPHERE, color: { primary: '#60a5fa', secondary: '#ffffff' }, radius: 1, duration: 1600 },
  'Resilient Sphere': { type: ANIMATION_TYPES.RESILIENT_SPHERE, color: { primary: '#60a5fa', secondary: '#ffffff' }, radius: 1, duration: 1600 },
  'Misty Step': { type: ANIMATION_TYPES.TELEPORT, color: { primary: '#c0c0c0', secondary: '#ffffff' } }, // Silver mist
  'Dimension Door': { type: ANIMATION_TYPES.TELEPORT, color: { primary: '#8a2be2', secondary: '#4b0082' } }, // Purple
  'Teleport': { type: ANIMATION_TYPES.TELEPORT, color: { primary: '#8a2be2', secondary: '#ffffff' } },
  'Polymorph': { type: ANIMATION_TYPES.POLYMORPH, color: { primary: '#da70d6', secondary: '#ffffff' } }, // Orchid
  'Alter Self': { type: ANIMATION_TYPES.POLYMORPH, color: { primary: '#da70d6', secondary: '#ffffff' } },
  'Shapechange': { type: ANIMATION_TYPES.POLYMORPH, color: { primary: '#da70d6', secondary: '#ffffff' } },
  'Animal Shapes': { type: ANIMATION_TYPES.WILD_SHAPE, color: { primary: '#228b22', secondary: '#8b4513' } },
  'Spirit Guardians': { type: ANIMATION_TYPES.SPIRIT_GUARDIANS, color: SPELL_COLORS.RADIANT, radius: 3, duration: 3000 }, // Sustained loop logic usually handled by effect manager, but init anim here
  'Fire Shield': { type: ANIMATION_TYPES.AURA, color: SPELL_COLORS.FIRE },
  'Web': { type: ANIMATION_TYPES.WEB_TRAP, color: { primary: '#d3d3d3', secondary: '#ffffff' }, width: 4, height: 4 },
  'Entangle': { type: ANIMATION_TYPES.VINE_GROWTH, color: { primary: '#228b22', secondary: '#006400' }, width: 4, height: 4 },
  'Vampiric Touch': { type: ANIMATION_TYPES.DRAIN, color: SPELL_COLORS.NECROTIC },
  'Enervation': { type: ANIMATION_TYPES.DRAIN, color: SPELL_COLORS.NECROTIC },
  'Moonbeam': { type: ANIMATION_TYPES.MOONBEAM, color: { primary: '#e0e0ff', secondary: '#ffffff' }, radius: 1 },
  'Sacred Flame': { type: ANIMATION_TYPES.SACRED_FLAME, color: SPELL_COLORS.RADIANT },
  'Healing Spirit': { type: ANIMATION_TYPES.HEALING_PULSE, color: SPELL_COLORS.RADIANT, floatingText: '+HP' },
  'Mass Cure Wounds': { type: ANIMATION_TYPES.HEALING_PULSE, color: SPELL_COLORS.RADIANT, radius: 6, floatingText: '+HP' },
  'Insect Plague': { type: ANIMATION_TYPES.INSECT_SWARM, color: { primary: '#3d2b1f', secondary: '#000000' }, radius: 4 },
  'Thorn Whip': { type: ANIMATION_TYPES.THORN_WHIP, color: { primary: '#2e8b57', secondary: '#006400' } },
  'Spiritual Weapon': { type: ANIMATION_TYPES.SPIRITUAL_WEAPON, color: { primary: '#add8e6', secondary: '#ffffff' }, weaponType: 'mace' },
  'Sunburst': { type: ANIMATION_TYPES.SUNBURST, color: SPELL_COLORS.RADIANT, radius: 12 },
  'Faerie Fire': { type: ANIMATION_TYPES.FAERIE_FIRE, color: { primary: '#ff00ff', secondary: '#ffffff' }, width: 4, height: 4 },
  'Acid Splash': { type: ANIMATION_TYPES.ACID_SPLATTER, color: SPELL_COLORS.ACID },
  "Melf's Acid Arrow": { type: ANIMATION_TYPES.ACID_SPLATTER, color: SPELL_COLORS.ACID },
  'Ice Storm': { type: ANIMATION_TYPES.ICE_FALL, color: SPELL_COLORS.COLD, radius: 4 },
  'Thunderwave': { type: ANIMATION_TYPES.SHOCKWAVE, color: SPELL_COLORS.THUNDER, radius: 1.5 },
  'Shatter': { type: ANIMATION_TYPES.SONIC_RIPPLE, color: SPELL_COLORS.THUNDER, radius: 2 },
  'Flame Strike': { type: ANIMATION_TYPES.DIVINE_PILLAR, color: SPELL_COLORS.FIRE, radius: 2 },
  'Call Lightning': { type: ANIMATION_TYPES.LIGHTNING_STORM, color: SPELL_COLORS.LIGHTNING },
  'Meteor Swarm': { type: ANIMATION_TYPES.METEOR_FALL, color: SPELL_COLORS.FIRE },
  'Darkness': { type: ANIMATION_TYPES.DARKNESS_CLOUD, color: { primary: '#000000', secondary: '#2f4f4f' }, radius: 3 },
  'Finger of Death': { type: ANIMATION_TYPES.BONE_SPIRIT, color: SPELL_COLORS.NECROTIC },
  'Disintegrate': { type: ANIMATION_TYPES.DISINTEGRATE_RAY, color: { primary: '#65a30d', secondary: '#d9f99d' }, duration: 1500 },
  'Banishment': { type: ANIMATION_TYPES.BANISHMENT, color: { primary: '#a78bfa', secondary: '#ffffff' }, duration: 1400 },
  'Fear': { type: ANIMATION_TYPES.FEAR_CONE, color: { primary: '#7c2d92', secondary: '#f0abfc' }, size: 6, duration: 1200 },
  'Prismatic Spray': { type: ANIMATION_TYPES.PRISMATIC_SPRAY, color: { primary: '#ffffff', secondary: '#a855f7' }, size: 12, duration: 1400 },
  "Bigby's Hand": { type: ANIMATION_TYPES.BIGBYS_HAND, color: SPELL_COLORS.FORCE, duration: 1800 },
  'Arcane Hand': { type: ANIMATION_TYPES.BIGBYS_HAND, color: SPELL_COLORS.FORCE, duration: 1800 },
  'Cloud of Daggers': { type: ANIMATION_TYPES.CLOUD_OF_DAGGERS, color: { primary: '#cbd5e1', secondary: '#ffffff' }, width: 1, height: 1, duration: 2200 },
  'Power Word Kill': { type: ANIMATION_TYPES.POWER_WORD_KILL, color: { primary: '#dc2626', secondary: '#fef2f2' }, duration: 1200 },
  'Time Stop': { type: ANIMATION_TYPES.TIME_STOP, color: { primary: '#38bdf8', secondary: '#ffffff' }, radius: 3, duration: 1800 },
  'Confusion': { type: ANIMATION_TYPES.CONFUSION_FIELD, color: { primary: '#f472b6', secondary: '#fef3c7' }, radius: 2, duration: 2200 },
  'Hypnotic Pattern': { type: ANIMATION_TYPES.HYPNOTIC_PATTERN, color: SPELL_COLORS.PSYCHIC, width: 6, height: 6 },
  'Hold Person': { type: ANIMATION_TYPES.HOLD_PERSON, color: { primary: '#facc15', secondary: '#ffffff' } },
  'Hold Monster': { type: ANIMATION_TYPES.HOLD_PERSON, color: { primary: '#c084fc', secondary: '#ffffff' } },
  'Mirror Image': { type: ANIMATION_TYPES.MIRROR_IMAGE, color: { primary: '#93c5fd', secondary: '#ffffff' } },
  'Blur': { type: ANIMATION_TYPES.BLUR_FIELD, color: { primary: '#7dd3fc', secondary: '#ffffff' } },
  'Haste': { type: ANIMATION_TYPES.HASTE_SURGE, color: { primary: '#f59e0b', secondary: '#ffffff' } },
  'Slow': { type: ANIMATION_TYPES.SLOW_FIELD, color: { primary: '#a78bfa', secondary: '#fbbf24' }, radius: 4 },
  'Counterspell': { type: ANIMATION_TYPES.COUNTERSPELL, color: { primary: '#60a5fa', secondary: '#ffffff' } },
  'Dispel Magic': { type: ANIMATION_TYPES.DISPEL_MAGIC, color: { primary: '#38bdf8', secondary: '#ffffff' } },
  'Cloudkill': { type: ANIMATION_TYPES.CLOUDKILL, color: SPELL_COLORS.POISON, radius: 4 },

  // New Animation Mappings (Cantrips/Level 1)
  'Thunderclap': { type: ANIMATION_TYPES.SONIC_RIPPLE, color: SPELL_COLORS.THUNDER },
  'Vicious Mockery': { type: ANIMATION_TYPES.SONIC_RIPPLE, color: SPELL_COLORS.PSYCHIC },
  'Dissonant Whispers': { type: ANIMATION_TYPES.SONIC_RIPPLE, color: SPELL_COLORS.PSYCHIC },

  'Ice Knife': { type: ANIMATION_TYPES.ICE_SHARD, color: SPELL_COLORS.COLD },
  'Ray of Frost': { type: ANIMATION_TYPES.ICE_SHARD, color: SPELL_COLORS.COLD },
  'Frostbite': { type: ANIMATION_TYPES.ICE_SHARD, color: SPELL_COLORS.COLD },

  'Chromatic Orb': { type: ANIMATION_TYPES.ARCANE_ORB, color: SPELL_COLORS.DEFAULT },
  'Magic Stone': { type: ANIMATION_TYPES.ARCANE_ORB, color: { primary: '#8b4513', secondary: '#d2691e' } },

  'Color Spray': { type: ANIMATION_TYPES.GLITTER_BURST, color: { primary: '#ff00ff', secondary: '#ffff00' }, size: 3 },

  'Grease': { type: ANIMATION_TYPES.GREASE_SLICK, color: { primary: '#1a0d00', secondary: '#554433' }, width: 2, height: 2 },

  'Chill Touch': { type: ANIMATION_TYPES.SPECTRAL_HAND, color: SPELL_COLORS.NECROTIC },
  'Mage Hand': { type: ANIMATION_TYPES.SPECTRAL_HAND, color: { primary: '#add8e6', secondary: '#ffffff' } },
  'Shocking Grasp': { type: ANIMATION_TYPES.SPECTRAL_HAND, color: SPELL_COLORS.LIGHTNING },
  'Inflict Wounds': { type: ANIMATION_TYPES.SPECTRAL_HAND, color: SPELL_COLORS.NECROTIC },

  'Arms of Hadar': { type: ANIMATION_TYPES.DARK_TENDRILS, color: SPELL_COLORS.NECROTIC, radius: 2 },
  'Bane': { type: ANIMATION_TYPES.DARK_TENDRILS, color: SPELL_COLORS.NECROTIC },

  'Shield of Faith': { type: ANIMATION_TYPES.HOLY_BEAM, color: SPELL_COLORS.RADIANT },
  'Sanctuary': { type: ANIMATION_TYPES.SANCTUARY_SHIELD, color: SPELL_COLORS.RADIANT },
  'Shield': { type: ANIMATION_TYPES.SANCTUARY_SHIELD, color: SPELL_COLORS.FORCE },

  // Empowering Effects
  // Empowering Effects
  'Bless': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#ffd700', secondary: '#ffffff' } },
  'Heroism': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#ff4500', secondary: '#ffd700' } },
  'Aid': { type: ANIMATION_TYPES.SPELL_SIGNATURE, variant: 'ward', style: 'aid', placement: 'targets', radius: 1, duration: 2200, color: { primary: '#facc15', secondary: '#ffffff' } },
  'Guidance': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#d3d3d3', secondary: '#ffffff' } },
  'False Life': { type: ANIMATION_TYPES.HEALING_PARTICLES, color: { primary: '#8b0000', secondary: '#000000' } }
};

const SIGNATURE_SPELL_OVERRIDES = {
  'Armor of Agathys': { variant: 'ward', style: 'frost', placement: 'caster', radius: 1, color: SPELL_COLORS.COLD },
  'Fog Cloud': { variant: 'weather', style: 'mist', placement: 'area', radius: 4, duration: 2200, color: { primary: '#94a3b8', secondary: '#f8fafc' } },
  'Hellish Rebuke': { variant: 'burst', style: 'fire', placement: 'target', radius: 1.5, color: SPELL_COLORS.FIRE },
  'Flaming Sphere': { variant: 'orb', style: 'fire', placement: 'area', radius: 0.65, duration: 1800, color: SPELL_COLORS.FIRE },
  'Heat Metal': { variant: 'weapon', style: 'fire', placement: 'target', radius: 1.1, color: SPELL_COLORS.FIRE },
  'Invisibility': { variant: 'illusion', style: 'fade', placement: 'target', radius: 1.15, color: { primary: '#93c5fd', secondary: '#ffffff' } },
  'Greater Invisibility': { variant: 'illusion', style: 'fade', placement: 'target', radius: 1.25, color: { primary: '#818cf8', secondary: '#ffffff' } },
  'Spike Growth': { variant: 'nature', style: 'spikes', placement: 'area', radius: 4, duration: 2200, color: { primary: '#15803d', secondary: '#bef264' } },
  'Hunger of Hadar': { variant: 'cosmic', style: 'void', placement: 'area', radius: 4, duration: 2400, color: { primary: '#312e81', secondary: '#67e8f9' } },
  "Leomund's Tiny Hut": { variant: 'ward', style: 'dome', placement: 'caster', radius: 2, duration: 2200, color: { primary: '#6366f1', secondary: '#e0e7ff' } },
  'Blink': { variant: 'portal', style: 'blink', placement: 'caster', radius: 1.25, color: { primary: '#7c3aed', secondary: '#67e8f9' } },
  'Silence': { variant: 'ward', style: 'silence', placement: 'area', radius: 4, duration: 2400, color: { primary: '#64748b', secondary: '#cbd5e1' } },
  'Detect Magic': { variant: 'divination', style: 'detect', placement: 'caster', radius: 6, duration: 2400, color: { primary: '#38bdf8', secondary: '#f8fafc' } },
  'Pass without Trace': { variant: 'ward', style: 'stealth', placement: 'caster', radius: 6, duration: 2600, color: { primary: '#14532d', secondary: '#94a3b8' } },
  'Glyph of Warding': { variant: 'ward', style: 'glyph', placement: 'area', radius: 1, duration: 2400, color: { primary: '#f59e0b', secondary: '#fef3c7' } },
  'Magic Circle': { variant: 'ward', style: 'circle', placement: 'area', radius: 2, duration: 2400, color: { primary: '#2563eb', secondary: '#f8fafc' } },
  'Rope Trick': { variant: 'portal', style: 'rope', placement: 'area', radius: 0.8, duration: 2400, color: { primary: '#7c3aed', secondary: '#d8b4fe' } },
  "Mordenkainen's Faithful Hound": { variant: 'summon', style: 'hound', placement: 'area', radius: 6, duration: 2600, color: { primary: '#6366f1', secondary: '#e0e7ff' } },
  'Death Ward': { variant: 'ward', style: 'death', placement: 'target', radius: 1, duration: 2200, color: { primary: '#facc15', secondary: '#ffffff' } },
  'Stoneskin': { variant: 'earth', style: 'skin', placement: 'target', radius: 1, duration: 2200, color: { primary: '#78716c', secondary: '#d6d3d1' } },
  'Alarm': { variant: 'ward', style: 'alarm', placement: 'area', width: 4, height: 4, radius: 2, duration: 2400, color: { primary: '#dc2626', secondary: '#fef3c7' } },
  'Arcane Lock': { variant: 'ward', style: 'lock', placement: 'area', radius: 0.75, duration: 2400, color: { primary: '#2563eb', secondary: '#facc15' } },
  'Warding Bond': { variant: 'ward', style: 'bond', placement: 'target', radius: 1, duration: 2400, color: { primary: '#ef4444', secondary: '#facc15' } },
  'Darkvision': { variant: 'divination', style: 'darkvision', placement: 'target', radius: 1, duration: 2400, color: { primary: '#6366f1', secondary: '#c4b5fd' } },
  'Water Breathing': { variant: 'water', style: 'breathing', placement: 'targets', radius: 1, duration: 2400, color: { primary: '#0284c7', secondary: '#bae6fd' } },
  'Beacon of Hope': { variant: 'radiance', style: 'hope', placement: 'targets', radius: 1, duration: 2400, color: { primary: '#facc15', secondary: '#ffffff' } },
  "Crusader's Mantle": { variant: 'radiance', style: 'mantle', placement: 'caster', radius: 6, duration: 2600, color: { primary: '#f59e0b', secondary: '#fff7ed' } },
  'Protection from Evil and Good': { variant: 'ward', style: 'outsiders', placement: 'target', radius: 1, duration: 2400, color: { primary: '#2563eb', secondary: '#f8fafc' } },
  'Freedom of Movement': { variant: 'ward', style: 'freedom', placement: 'target', radius: 1, duration: 2400, color: { primary: '#22c55e', secondary: '#e0f2fe' } },
  'Water Walk': { variant: 'water', style: 'surface', placement: 'targets', radius: 1, duration: 2400, color: { primary: '#0284c7', secondary: '#e0f2fe' } },
  'Locate Object': { variant: 'divination', style: 'compass', placement: 'caster', radius: 1.2, duration: 2400, color: { primary: '#38bdf8', secondary: '#facc15' } },
  'Fly': { variant: 'gravity', style: 'lift', placement: 'target', radius: 1.4, color: { primary: '#38bdf8', secondary: '#f8fafc' } },
  'Arcane Eye': { variant: 'divination', style: 'sensor', placement: 'area', radius: 0.7, duration: 2200, color: { primary: '#38bdf8', secondary: '#e0f2fe' } },
  'Hex': { variant: 'curse', style: 'hex', placement: 'target', radius: 1, duration: 2200, color: { primary: '#6d28d9', secondary: '#f472b6' } },
  "Hunter's Mark": { variant: 'curse', style: 'hunter', placement: 'target', radius: 1, duration: 2200, color: { primary: '#b45309', secondary: '#fef3c7' } },
  'Animate Objects': { variant: 'summon', style: 'objects', placement: 'area', radius: 2, duration: 2400, color: { primary: '#a78bfa', secondary: '#f8fafc' } },
  'Revivify': { variant: 'revival', style: 'revive', placement: 'target', radius: 1.5, duration: 1800, color: { primary: '#facc15', secondary: '#ffffff' } },
  "Evard's Black Tentacles": { variant: 'cosmic', style: 'tendrils', placement: 'area', radius: 4, duration: 2400, color: { primary: '#4c1d95', secondary: '#c084fc' } },
  'Guardian of Faith': { variant: 'summon', style: 'radiant', placement: 'area', radius: 2, duration: 2200, color: SPELL_COLORS.RADIANT },
  'Telekinesis': { variant: 'gravity', style: 'pull', placement: 'target', radius: 1.6, duration: 1800, color: { primary: '#a78bfa', secondary: '#e0f2fe' } },
  'Wall of Stone': { variant: 'wall', style: 'stone', placement: 'line', length: 20, thickness: 0.55, duration: 2200, color: { primary: '#57534e', secondary: '#d6d3d1' } },
  'Blade Barrier': { variant: 'wall', style: 'blades', placement: 'line', length: 20, thickness: 1, duration: 2200, color: { primary: '#cbd5e1', secondary: '#ffffff' } },
  'Wall of Ice': { variant: 'wall', style: 'frost', placement: 'line', length: 20, thickness: 0.4, duration: 2200, color: SPELL_COLORS.COLD },
  'Wall of Thorns': { variant: 'wall', style: 'thorns', placement: 'line', length: 12, thickness: 1, duration: 2200, color: { primary: '#166534', secondary: '#bef264' } },
  'Wind Wall': { variant: 'wall', style: 'wind', placement: 'line', length: 10, thickness: 1, duration: 2000, color: { primary: '#94a3b8', secondary: '#ffffff' } },
  'Globe of Invulnerability': { variant: 'ward', style: 'force', placement: 'caster', radius: 2, duration: 2200, color: { primary: '#8b5cf6', secondary: '#ffffff' } },
  'Sunbeam': { variant: 'radiance', style: 'sun', placement: 'directional', length: 12, radius: 1, duration: 1600, color: SPELL_COLORS.RADIANT },
  'Reverse Gravity': { variant: 'gravity', style: 'lift', placement: 'area', radius: 10, duration: 2400, color: { primary: '#38bdf8', secondary: '#e0f2fe' } },
  'Earthquake': { variant: 'earth', style: 'quake', placement: 'area', radius: 20, duration: 2600, color: { primary: '#57534e', secondary: '#d6d3d1' } },
  'Incendiary Cloud': { variant: 'weather', style: 'fire', placement: 'area', radius: 4, duration: 2400, color: SPELL_COLORS.FIRE },
  'Tsunami': { variant: 'wall', style: 'water', placement: 'line', length: 60, thickness: 10, duration: 2600, color: { primary: '#0284c7', secondary: '#bae6fd' } },
  'Gate': { variant: 'portal', style: 'planar', placement: 'area', radius: 2, duration: 2200, color: { primary: '#7c3aed', secondary: '#67e8f9' } },
  'Prismatic Wall': { variant: 'wall', style: 'prismatic', placement: 'line', length: 18, thickness: 0.45, duration: 2400, color: { primary: '#ffffff', secondary: '#f0abfc' } },
  'Storm of Vengeance': { variant: 'weather', style: 'storm', placement: 'area', radius: 72, duration: 2800, color: { primary: '#1d4ed8', secondary: '#f8fafc' } },
  'Wish': { variant: 'cosmic', style: 'wish', placement: 'caster', radius: 3, duration: 2600, color: { primary: '#a78bfa', secondary: '#ffffff' } },
  'Antimagic Field': { variant: 'ward', style: 'antimagic', placement: 'caster', radius: 2, duration: 2200, color: { primary: '#64748b', secondary: '#e2e8f0' } },
  'Antilife Shell': { variant: 'ward', style: 'necrotic', placement: 'caster', radius: 2, duration: 2200, color: SPELL_COLORS.NECROTIC },
  'Circle of Power': { variant: 'ward', style: 'radiant', placement: 'caster', radius: 6, duration: 2200, color: SPELL_COLORS.RADIANT },
  'Circle of Death': { variant: 'curse', style: 'death', placement: 'area', radius: 12, duration: 2000, color: SPELL_COLORS.NECROTIC },
  'Fire Storm': { variant: 'weather', style: 'fire', placement: 'area', radius: 4, duration: 2200, color: SPELL_COLORS.FIRE },
  'Maze': { variant: 'portal', style: 'void', placement: 'target', radius: 1.4, duration: 1900, color: { primary: '#4338ca', secondary: '#c4b5fd' } },
  'Imprisonment': { variant: 'curse', style: 'seal', placement: 'target', radius: 1.7, duration: 2200, color: { primary: '#7c2d12', secondary: '#fbbf24' } },
  'Weird': { variant: 'cosmic', style: 'nightmare', placement: 'area', radius: 6, duration: 2400, color: { primary: '#581c87', secondary: '#f472b6' } },
  'Power Word Stun': { variant: 'enchantment', style: 'command', placement: 'target', radius: 1.3, duration: 1500, color: SPELL_COLORS.PSYCHIC },
  'Mass Heal': { variant: 'revival', style: 'mass', placement: 'area', radius: 12, duration: 2400, color: SPELL_COLORS.RADIANT },
  'Power Word Heal': { variant: 'revival', style: 'word', placement: 'target', radius: 1.6, duration: 1800, color: SPELL_COLORS.RADIANT },
  'Raise Dead': { variant: 'revival', style: 'revive', placement: 'target', radius: 1.7, duration: 2000, color: SPELL_COLORS.RADIANT },
  'Resurrection': { variant: 'revival', style: 'revive', placement: 'target', radius: 2, duration: 2200, color: SPELL_COLORS.RADIANT },
  'True Resurrection': { variant: 'revival', style: 'true', placement: 'target', radius: 2.5, duration: 2500, color: { primary: '#facc15', secondary: '#ffffff' } }
};

const SCHOOL_SIGNATURE_VARIANTS = {
  A: 'ward', abjuration: 'ward',
  C: 'summon', conjuration: 'summon',
  D: 'divination', divination: 'divination',
  E: 'enchantment', enchantment: 'enchantment',
  I: 'illusion', illusion: 'illusion',
  N: 'curse', necromancy: 'curse',
  T: 'nature', transmutation: 'nature',
  V: 'burst', evocation: 'burst'
};

const inferSignatureStyle = (spell, lowerName) => {
  const damageType = (spell.damageType || spell.damageInflict?.[0] || '').toLowerCase();
  if (damageType) return damageType;
  if (/fire|flame|burn|searing|incend/.test(lowerName)) return 'fire';
  if (/cold|frost|ice|freez|sleet/.test(lowerName)) return 'frost';
  if (/lightning|thunder|storm/.test(lowerName)) return 'storm';
  if (/radiant|holy|divine|sun|light|daylight/.test(lowerName)) return 'radiant';
  if (/necrotic|death|blight|curse|hex|harm/.test(lowerName)) return 'necrotic';
  if (/poison|acid|disease|contagion/.test(lowerName)) return 'poison';
  if (/psychic|mind|thought|dream|weird/.test(lowerName)) return 'psychic';
  return 'arcane';
};

const inferSignatureVariant = (spell, lowerName) => {
  if (/heal|cure|restoration|reviv|resurrect|raise dead|spare the dying/.test(lowerName)) return 'revival';
  if (/wall/.test(lowerName) || spell.areaTags?.includes('W')) return 'wall';
  if (/gate|plane shift|demiplane|arcane gate|teleportation circle|dimension door|transport via plants|word of recall/.test(lowerName)) return 'portal';
  if (/fog|cloud|storm|wind|weather|sleet/.test(lowerName)) return 'weather';
  if (/plant|thorn|vine|bark|berry|wood|insect|shillelagh|spike growth/.test(lowerName)) return 'nature';
  if (/smite|weapon|arrow|quiver|barrage|volley|strike|hunter's mark|ensnaring/.test(lowerName)) return 'weapon';
  if (/curse|hex|blight|contagion|harm|feeblemind|eyebite|death|poison|sickness/.test(lowerName)) return 'curse';
  if (/invisib|disguise|image|illusion|seeming|mislead|dream|blur/.test(lowerName)) return 'illusion';
  if (/charm|command|suggestion|dominate|geas|friends|compulsion|calm emotions|enthrall|laughter/.test(lowerName)) return 'enchantment';
  if (/detect|identify|augury|divination|scry|clairvoyance|locate|true seeing|foresight|comprehend/.test(lowerName)) return 'divination';
  if (/ward|protection|armor|resistance|antimagic|globe|circle|shell|sanctum|nondetection/.test(lowerName)) return 'ward';
  if (/fly|levitate|reverse gravity|telekinesis|wind walk|feather fall|jump/.test(lowerName)) return 'gravity';
  if (/earth|stone|meld|passwall|fabricate/.test(lowerName)) return 'earth';
  if (/water|tsunami|ice|frost|freez/.test(lowerName)) return 'water';
  if (/light|sun|radiant|holy|divine|beacon/.test(lowerName)) return 'radiance';
  if (/conjure|summon|find familiar|find steed|animate|servant|guardian|planar ally|create undead/.test(lowerName)) return 'summon';
  return SCHOOL_SIGNATURE_VARIANTS[spell.school] || SCHOOL_SIGNATURE_VARIANTS[spell.school?.toLowerCase()] || 'burst';
};

const inferSignaturePlacement = (spell, variant) => {
  const range = spell.range;
  const rangeString = typeof range === 'string' ? range.toLowerCase() : '';
  const selfRange = rangeString.includes('self') || range?.distance?.type === 'self';
  if (variant === 'wall') return 'line';
  if (range?.type === 'line' && variant === 'radiance') return 'directional';
  if (selfRange) return 'caster';
  if (spell.areaTags?.length || spell.aoe) return 'area';
  return 'target';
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
  switch (String(school || '').toLowerCase()) {
    case 'v':
    case 'evocation': return SPELL_COLORS.FIRE; // Often elemental
    case 'n':
    case 'necromancy': return SPELL_COLORS.NECROTIC;
    case 'i':
    case 'illusion': return { primary: '#da70d6', secondary: '#ee82ee' }; // Orchid / Violet
    case 'e':
    case 'enchantment': return { primary: '#ff69b4', secondary: '#ff1493' }; // Pink
    case 'd':
    case 'divination': return { primary: '#c0c0c0', secondary: '#ffffff' }; // Silver
    case 'a':
    case 'abjuration': return { primary: '#4169e1', secondary: '#87cefa' }; // Royal Blue
    case 'c':
    case 'conjuration': return { primary: '#ffd700', secondary: '#daa520' }; // Gold
    case 't':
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
    case 'v':
    case 'evocation':
      return ANIMATION_TYPES.SPELL_CHARGE_SURGE;
    case 'n':
    case 'necromancy':
      return ANIMATION_TYPES.SPELL_CHARGE_VORTEX;
    case 'i':
    case 'illusion':
    case 'e':
    case 'enchantment':
      return ANIMATION_TYPES.SPELL_CHARGE_RUNES;
    case 'd':
    case 'divination':
    case 'a':
    case 'abjuration':
      return ANIMATION_TYPES.SPELL_CHARGE_AURA;
    case 'c':
    case 'conjuration':
    case 't':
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

  if (SIGNATURE_SPELL_OVERRIDES[spell.name]) {
    return {
      type: ANIMATION_TYPES.SPELL_SIGNATURE,
      ...SIGNATURE_SPELL_OVERRIDES[spell.name],
      name: spell.name
    };
  }

  const catalogAnimation = getLowLevelSpellAnimation(spell.name) || getMidLevelSpellAnimation(spell.name);
  if (catalogAnimation) {
    return {
      type: ANIMATION_TYPES.SPELL_SIGNATURE,
      ...catalogAnimation,
      variant: catalogAnimation.motif,
      color: {
        primary: catalogAnimation.primary,
        secondary: catalogAnimation.secondary
      },
      name: spell.name
    };
  }

  // Determine color
  const damageType = spell.damageType || (spell.damageInflict && spell.damageInflict[0]);
  const color = getSpellColor(damageType, spell.school);

  // Preserve the measured footprint even when the visual motif comes from the spell signature.
  let size = 1; // Default size (grid cells)

  if (spell.range) {
    if (typeof spell.range === 'string') {
      if (spell.range.toLowerCase().includes('self')) {
        if (spell.areaTags?.includes('C') || spell.areaTags?.includes('S')) {
          // Self radius/cube (like Thunderwave)
          size = 3; // Default roughly 15ft (3 squares) for self AOE
        }
      }
    } else if (typeof spell.range === 'object') {
      // XPHB / structured format
      if (spell.range.type === 'cone') {
        if (spell.range.distance && spell.range.distance.amount) {
          size = Math.ceil(spell.range.distance.amount / 5);
        }
      } else if (spell.range.type === 'radius' || spell.range.type === 'sphere') {
        if (spell.range.distance && spell.range.distance.amount) {
          size = Math.ceil(spell.range.distance.amount / 5);
        }
      } else if (spell.range.type === 'line') {
        if (spell.range.distance?.amount) {
          size = Math.ceil(spell.range.distance.amount / 5);
        }
      } else if (spell.range.type === 'hemisphere') {
        if (spell.range.distance?.amount) {
          size = Math.ceil(spell.range.distance.amount / 5);
        }
      }
    }
  }

  if (spell.aoe) {
    switch (spell.aoe.type) {
      case 'cone':
        size = Math.ceil((spell.aoe.size || 15) / 5);
        break;
      case 'line':
        break;
      case 'sphere':
        size = Math.ceil((spell.aoe.size || 20) / 5);
        break;
      case 'cube':
        size = Math.ceil((spell.aoe.size || 20) / 5);
        break;
    }
  }

  const lowerName = spell.name.toLowerCase();
  const variant = inferSignatureVariant(spell, lowerName);
  const placement = inferSignaturePlacement(spell, variant);
  const style = inferSignatureStyle(spell, lowerName);
  const areaRadius = (spell.areaTags?.length || spell.aoe) && size <= 1 ? 3 : size;
  const lineLength = spell.range?.type === 'line' && spell.range.distance?.amount
    ? Math.ceil(spell.range.distance.amount / 5)
    : undefined;

  return {
    type: ANIMATION_TYPES.SPELL_SIGNATURE,
    color,
    size: areaRadius,
    radius: areaRadius,
    length: lineLength,
    variant,
    style,
    placement,
    duration: Math.min(2100, 1250 + (Number(spell.level) || 0) * 90),
    name: spell.name
  };
}
