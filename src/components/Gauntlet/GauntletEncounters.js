/**
 * Gauntlet Pre-defined Encounters
 * 15 hand-crafted encounters across 4 difficulty tiers
 * 
 * Each encounter specifies:
 * - Monster composition (name, source, count)
 * - Arena assignment
 * - XP reward
 * - Narrative flavor
 * - Difficulty rating & special rules
 */

import { GAUNTLET_ARENAS } from './GauntletArenas';

/**
 * CR Reference:
 * CR 1/4 = 50 XP    CR 1 = 200 XP     CR 3 = 700 XP
 * CR 1/2 = 100 XP   CR 2 = 450 XP     CR 4 = 1100 XP
 *                                      CR 5 = 1800 XP
 *                                      CR 6 = 2300 XP
 * 
 * Party of 4 Level 3 characters:
 * - Medium: 600 XP (adjusted)
 * - Hard: 900 XP (adjusted)
 * - Deadly: 1600 XP (adjusted)
 * 
 * Party of 4 Level 4 characters:
 * - Medium: 1000 XP (adjusted)
 * - Hard: 1500 XP (adjusted)
 * - Deadly: 2000 XP (adjusted)
 * 
 * Difficulty Ratings:
 * - 'easy'    = Below medium threshold, warm-up fight
 * - 'medium'  = Fair challenge, standard fight
 * - 'hard'    = Tough fight, tactical play needed
 * - 'deadly'  = Very dangerous, resource-draining
 * - 'brutal'  = Above deadly, potential TPK territory
 */

export const GAUNTLET_ENCOUNTERS = [
  // ============================================
  // TIER 1: CR 3 ENCOUNTERS (Waves 1-3)
  // Target: ~600-900 adjusted XP
  // ============================================
  {
    id: 'encounter_1',
    wave: 1,
    name: "The Spider's Welcome",
    tier: 1,
    targetCR: 3,
    difficulty: 'medium',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'spiders',
    description: 'Giant spiders descend from the arena ceiling, eager for fresh prey.',
    announcerLine: 'From the shadows above... the children of Lolth hunger!',
    enemies: [
      { name: 'Giant Spider', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'giant_spider_xmm' },
      { name: 'Giant Wolf Spider', source: 'MM', count: 4, role: 'minion', spawnZone: 'north', aiProfile: 'giant_wolf_spider_xmm' },
    ],
    totalXP: 400, // 200 + (4 * 50) = 400, adjusted ~800 for 5 monsters
    rewards: {
      gold: 50,
      favorBonus: 5,
    },
    specialRules: [
      { type: 'web_terrain', description: 'Patches of web on the arena floor act as difficult terrain' },
      { type: 'ambush', description: 'Wolf Spiders have advantage on initiative rolls' },
    ],
  },
  {
    id: 'encounter_2',
    wave: 2,
    name: 'Drow Scouts',
    tier: 1,
    targetCR: 3,
    difficulty: 'medium',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'drow',
    description: 'A patrol of Drow warriors tests the newcomers.',
    announcerLine: 'House Xil\'raen sends their regards... in steel!',
    enemies: [
      { name: 'Drow', source: 'MM', count: 3, role: 'soldier', spawnZone: 'east', aiProfile: 'drow_xmm' },
      { name: 'Drow', source: 'MM', count: 2, role: 'soldier', spawnZone: 'west', aiProfile: 'drow_xmm' },
    ],
    totalXP: 250, // 5 * 50 = 250, adjusted ~625 for 5 monsters
    rewards: {
      gold: 60,
      favorBonus: 10,
    },
    specialRules: [
      { type: 'darkness', description: 'Drow cast Darkness at the start of round 2' },
      { type: 'poisoned_blades', description: 'Drow shortswords are coated in sleep poison (DC 13 CON save)' },
    ],
  },
  {
    id: 'encounter_3',
    wave: 3,
    name: 'Underdark Horrors',
    tier: 1,
    targetCR: 3,
    difficulty: 'hard',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'underdark',
    description: 'Hook Horrors burst from hidden tunnels, their chitinous claws gleaming.',
    announcerLine: 'The clicking grows louder... HOOK HORRORS!',
    enemies: [
      { name: 'Hook Horror', source: 'MM', count: 2, role: 'brute', spawnZone: 'center', aiProfile: 'hook_horror_xmm' },
    ],
    totalXP: 1400, // 2 * 700 = 1400, adjusted ~2100 for 2 monsters
    rewards: {
      gold: 75,
      favorBonus: 15,
    },
    specialRules: [
      { type: 'echolocation', description: 'Hook Horrors are blind but have blindsight 60ft' },
      { type: 'pack_hunters', description: 'Hook Horrors deal extra damage when adjacent to each other' },
    ],
  },

  // ============================================
  // TIER 2: CR 4 ENCOUNTERS (Waves 4-6)
  // Target: ~900-1200 adjusted XP
  // ============================================
  {
    id: 'encounter_4',
    wave: 4,
    name: "Ettercap's Brood",
    tier: 2,
    targetCR: 4,
    difficulty: 'hard',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'spiders',
    description: 'An Ettercap commands its spider minions with silent gestures.',
    announcerLine: 'The Webmaster approaches with its hungry children!',
    enemies: [
      { name: 'Ettercap', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'ettercap_xmm' },
      { name: 'Giant Spider', source: 'MM', count: 3, role: 'minion', spawnZone: 'north', aiProfile: 'giant_spider_xmm' },
    ],
    totalXP: 1050, // 450 + (3 * 200) = 1050, adjusted ~2100 for 4 monsters
    rewards: {
      gold: 100,
      favorBonus: 20,
    },
    specialRules: [
      { type: 'webbing', description: 'Arena has web hazards that can restrain' },
      { type: 'spider_climb', description: 'All spiders can climb walls and ceilings freely' },
      { type: 'web_cocoon', description: 'Ettercap attempts to cocoon a restrained target, dealing ongoing damage' },
    ],
  },
  {
    id: 'encounter_5',
    wave: 5,
    name: 'The Bone Legion',
    tier: 2,
    targetCR: 4,
    difficulty: 'deadly',
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'undead',
    description: 'A Wight commands its shambling army of the restless dead.',
    announcerLine: 'From the grave they rise... THE BONE LEGION!',
    enemies: [
      { name: 'Wight', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'wight_xmm' },
      { name: 'Skeleton', source: 'MM', count: 4, role: 'minion', spawnZone: 'north', aiProfile: 'skeleton_xmm' },
      { name: 'Zombie', source: 'MM', count: 2, role: 'minion', spawnZone: 'south', aiProfile: 'zombie_xmm' },
    ],
    totalXP: 1000, // 700 + (4*50) + (2*50) = 1000, adjusted ~3000 for 7 monsters
    rewards: {
      gold: 110,
      favorBonus: 15,
    },
    specialRules: [
      { type: 'undead_fortitude', description: 'Zombies may rise again after being reduced to 0 HP' },
      { type: 'life_drain', description: 'Wight\'s attacks reduce max HP — kills raise new zombies' },
      { type: 'horde_tactics', description: 'Skeletons gain +1 to attack for each adjacent skeleton' },
    ],
  },
  {
    id: 'encounter_6',
    wave: 6,
    name: 'Demon Fodder',
    tier: 2,
    targetCR: 4,
    difficulty: 'hard',
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'demons',
    description: 'A Shadow Demon leads a pack of screaming Dretches into the arena.',
    announcerLine: 'From the Abyss itself... DEMON FODDER for the crowd!',
    enemies: [
      { name: 'Shadow Demon', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'shadow_demon_xmm' },
      { name: 'Dretch', source: 'MM', count: 4, role: 'minion', spawnZone: 'east', aiProfile: 'dretch_xmm' },
    ],
    totalXP: 1200, // 1100 + (4*25) = 1200, adjusted ~2400 for 5 monsters
    rewards: {
      gold: 120,
      favorBonus: 25,
    },
    specialRules: [
      { type: 'fetid_cloud', description: 'Dretches release poisonous gas when killed' },
      { type: 'shadow_stealth', description: 'Shadow Demon can hide in dim light as a bonus action' },
      { type: 'magic_resistance', description: 'Shadow Demon has advantage on saves vs spells' },
    ],
  },

  // ============================================
  // TIER 3: CR 5 ENCOUNTERS (Waves 7-10)
  // Target: ~1200-1600+ adjusted XP
  // ============================================
  {
    id: 'encounter_7',
    wave: 7,
    name: "The Drider's Lair",
    tier: 3,
    targetCR: 5,
    difficulty: 'deadly',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'drow',
    description: 'A cursed Drow, transformed by Lolth\'s displeasure, seeks redemption in blood.',
    announcerLine: 'BEHOLD! The cursed child of Lolth... THE DRIDER!',
    enemies: [
      { name: 'Drider', source: 'MM', count: 1, role: 'boss', spawnZone: 'center', aiProfile: 'drider_xmm' },
    ],
    totalXP: 2300, // CR 6 = 2300 XP
    rewards: {
      gold: 150,
      favorBonus: 30,
    },
    specialRules: [
      { type: 'spellcasting', description: 'Drider can cast Darkness and Faerie Fire' },
      { type: 'web_walker', description: 'Drider ignores web movement restrictions' },
      { type: 'lolths_curse', description: 'At half HP, the Drider enters a frenzy gaining an extra attack' },
    ],
  },
  {
    id: 'encounter_8',
    wave: 8,
    name: 'Flame and Fury',
    tier: 3,
    targetCR: 5,
    difficulty: 'hard',
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'infernal',
    description: 'Hellish beasts of flame and shadow charge into the arena.',
    announcerLine: 'The Ember Crucible awakens... FLAME AND FURY!',
    enemies: [
      { name: 'Hell Hound', source: 'MM', count: 1, role: 'brute', spawnZone: 'west', aiProfile: 'hell_hound_xmm' },
      { name: 'Nightmare', source: 'MM', count: 1, role: 'brute', spawnZone: 'east', aiProfile: 'nightmare_xmm' },
      { name: 'Fire Snake', source: 'MM', count: 2, role: 'minion', spawnZone: 'center', aiProfile: 'salamander_fire_snake_xmm' },
    ],
    totalXP: 1600, // 700 + 700 + (2*200) = 1600, adjusted ~3200 for 4 monsters
    rewards: {
      gold: 175,
      favorBonus: 25,
    },
    specialRules: [
      { type: 'fire_aura', description: 'Standing adjacent to fire creatures deals 1d6 fire damage' },
      { type: 'heated_arena', description: 'The arena floor glows with heat — ending turn on lava tiles deals 2d6 fire damage' },
      { type: 'fire_resistance_test', description: 'Players with fire resistance gain crowd favor bonus' },
    ],
  },
  {
    id: 'encounter_9',
    wave: 9,
    name: 'Ghoul Pack',
    tier: 3,
    targetCR: 5,
    difficulty: 'deadly',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'undead',
    description: 'A Ghast leads its pack of ravenous Ghouls, their hunger endless.',
    announcerLine: 'The hunger never dies... THE GHOUL PACK hunts!',
    enemies: [
      { name: 'Ghast', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'ghast_xmm' },
      { name: 'Ghoul', source: 'MM', count: 4, role: 'soldier', spawnZone: 'north', aiProfile: 'ghoul_xmm' },
    ],
    totalXP: 1250, // 450 + (4*200) = 1250, adjusted ~2500 for 5 monsters
    rewards: {
      gold: 160,
      favorBonus: 20,
    },
    specialRules: [
      { type: 'paralysis', description: 'Ghoul claws can paralyze on failed CON save' },
      { type: 'stench', description: 'Ghast stench can poison creatures within 5ft' },
      { type: 'feeding_frenzy', description: 'Ghouls gain advantage on attacks against paralyzed or prone targets' },
    ],
  },
  {
    id: 'encounter_10',
    wave: 10,
    name: 'The Final Challenge',
    tier: 3,
    targetCR: 5,
    difficulty: 'brutal',
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'demons',
    description: 'The ultimate test - a coordinated devil strike force from the Nine Hells.',
    announcerLine: 'The FINAL CHALLENGE! Prove your worth or perish in flames!',
    enemies: [
      { name: 'Bearded Devil', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'bearded_devil_xmm' },
      { name: 'Spined Devil', source: 'MM', count: 1, role: 'soldier', spawnZone: 'north', aiProfile: 'spined_devil_xmm' },
      { name: 'Imp', source: 'MM', count: 2, role: 'minion', spawnZone: 'east', aiProfile: 'imp_xmm' },
    ],
    totalXP: 1350, // 700 + 450 + (2*200) = 1550, adjusted ~3100 for 4 monsters
    rewards: {
      gold: 200,
      favorBonus: 50,
    },
    specialRules: [
      { type: 'devil_sight', description: 'Devils can see through magical darkness' },
      { type: 'invisibility', description: 'Imps turn invisible when reduced below half HP' },
      { type: 'infernal_pact', description: 'Bearded Devil regenerates 5 HP/round while any Imp is alive' },
      { type: 'hellish_coordination', description: 'Devils flanking a target deal an extra 1d6 fire damage' },
    ],
  },

  // ============================================
  // TIER 4: CR 6-7 ENCOUNTERS (Waves 11-15)
  // Target: ~1500-2500+ adjusted XP
  // Party should be Level 4 after level-up at wave 5
  // ============================================
  {
    id: 'encounter_11',
    wave: 11,
    name: 'The Myconid Communion',
    tier: 4,
    targetCR: 6,
    difficulty: 'medium',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'underdark',
    description: 'The arena floods with spores as fungal creatures burst from the stone floor, their hivemind hunger reaching for fresh hosts.',
    announcerLine: 'The Deep Bloom sends tribute... THE MYCONID COMMUNION awakens!',
    enemies: [
      { name: 'Myconid Sovereign', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'myconid_sovereign_xmm' },
      { name: 'Quaggoth Spore Servant', source: 'MM', count: 2, role: 'brute', spawnZone: 'north', aiProfile: 'myconid_spore_servant_xmm' },
      { name: 'Violet Fungus', source: 'MM', count: 3, role: 'minion', spawnZone: 'south', aiProfile: 'violet_fungus_xmm' },
    ],
    totalXP: 1000, // 450 + (2*200) + (3*50) = 1000, adjusted ~2500 for 6 monsters
    rewards: {
      gold: 225,
      favorBonus: 30,
    },
    specialRules: [
      { type: 'rapport_spores', description: 'Myconids share telepathy — if the Sovereign is alive, all fungal creatures coordinate attacks' },
      { type: 'spore_cloud', description: 'Violet Fungi release a 10ft poison cloud on death (DC 13 CON save, 2d6 poison)' },
      { type: 'hallucination_spores', description: 'Sovereign can force WIS save or target is incapacitated for 1 round' },
    ],
  },
  {
    id: 'encounter_12',
    wave: 12,
    name: 'Blood and Iron',
    tier: 4,
    targetCR: 6,
    difficulty: 'deadly',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_DAY,
    theme: 'drow',
    description: 'The gate rises to reveal elite Drow warriors — House Zauvirr\'s finest, armed and armored for glory.',
    announcerLine: 'House Zauvirr demands SPECTACLE! Send in the BLOOD AND IRON!',
    enemies: [
      { name: 'Drow Elite Warrior', source: 'MM', count: 2, role: 'soldier', spawnZone: 'east', aiProfile: 'drow_elite_warrior_xmm' },
      { name: 'Drow', source: 'MM', count: 2, role: 'minion', spawnZone: 'west', aiProfile: 'drow_xmm' },
    ],
    totalXP: 3700, // (2 * 1800) + (2 * 50) = 3700, adjusted ~7400 for 4 monsters
    rewards: {
      gold: 250,
      favorBonus: 35,
    },
    specialRules: [
      { type: 'drow_tactics', description: 'Drow Elite Warriors have Multiattack and Parry — they focus fire on isolated targets' },
      { type: 'shield_wall', description: 'When adjacent to each other, Drow Elite Warriors gain +2 AC' },
      { type: 'sacrificial_pawns', description: 'Regular Drow bodyguard their elites, intercepting attacks meant for them' },
    ],
  },
  {
    id: 'encounter_13',
    wave: 13,
    name: 'The Ooze Pit',
    tier: 4,
    targetCR: 6,
    difficulty: 'hard',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'underdark',
    description: 'The floor shimmers with acid as amorphous horrors slide into the arena, dissolving everything in their path.',
    announcerLine: 'BEWARE where you step, champions... THE OOZE PIT opens!',
    enemies: [
      { name: 'Black Pudding', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'black_pudding_xmm' },
      { name: 'Gray Ooze', source: 'MM', count: 2, role: 'soldier', spawnZone: 'east', aiProfile: 'gray_ooze_xmm' },
      { name: 'Ochre Jelly', source: 'MM', count: 1, role: 'brute', spawnZone: 'west', aiProfile: 'ochre_jelly_xmm' },
    ],
    totalXP: 1750, // 1100 + (2*100) + 450 = 1750, adjusted ~3500 for 4 monsters
    rewards: {
      gold: 240,
      favorBonus: 25,
    },
    specialRules: [
      { type: 'ooze_split', description: 'Black Pudding and Ochre Jelly split into two when hit with slashing or lightning damage' },
      { type: 'corrosive_form', description: 'Melee attackers with metal weapons take 2d6 acid damage on hit' },
      { type: 'acid_trail', description: 'Oozes leave acid trails — squares they pass through become hazardous terrain for 1 round' },
    ],
  },
  {
    id: 'encounter_14',
    wave: 14,
    name: "The Mind Flayer's Pawns",
    tier: 4,
    targetCR: 6,
    difficulty: 'deadly',
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_DAY,
    theme: 'underdark',
    description: 'A psychic pulse washes over the arena as thralls march in, their eyes blank, their movements synchronized by an unseen master.',
    announcerLine: 'Something stirs in the deep... THE MIND FLAYER\'S PAWNS obey!',
    enemies: [
      { name: 'Intellect Devourer', source: 'MM', count: 1, role: 'leader', spawnZone: 'center', aiProfile: 'intellect_devourer_xmm' },
      { name: 'Grimlock', source: 'MM', count: 4, role: 'soldier', spawnZone: 'north', aiProfile: 'grimlock_xmm' },
      { name: 'Quaggoth', source: 'MM', count: 2, role: 'brute', spawnZone: 'south', aiProfile: 'quaggoth_xmm' },
    ],
    totalXP: 1550, // 450 + (4*50) + (2*450) = 1550, adjusted ~3875 for 7 monsters
    rewards: {
      gold: 260,
      favorBonus: 35,
    },
    specialRules: [
      { type: 'devour_intellect', description: 'Intellect Devourer can stun on failed INT save — beware low-INT characters' },
      { type: 'psychic_relay', description: 'If the Intellect Devourer dies, all thralls become Frightened for 1 round' },
      { type: 'body_thief', description: 'Intellect Devourer attempts to possess an incapacitated creature (INT contest)' },
      { type: 'thrall_frenzy', description: 'Quaggoths enter a rage when bloodied, gaining resistance to bludgeoning/piercing/slashing' },
    ],
  },
  {
    id: 'encounter_15',
    wave: 15,
    name: 'Wrath of the Underdark',
    tier: 4,
    targetCR: 7,
    difficulty: 'brutal',
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'underdark',
    description: 'The ultimate challenge of the tier — a massive Umber Hulk smashes through the arena wall, flanked by Drow shock troops. The crowd erupts.',
    announcerLine: 'This is it, surfacers! Survive THIS and you earn your legend! THE WRATH OF THE UNDERDARK!',
    enemies: [
      { name: 'Umber Hulk', source: 'MM', count: 1, role: 'boss', spawnZone: 'center', aiProfile: 'umber_hulk_xmm' },
      { name: 'Drow Elite Warrior', source: 'MM', count: 1, role: 'leader', spawnZone: 'east', aiProfile: 'drow_elite_warrior_xmm' },
      { name: 'Drow', source: 'MM', count: 3, role: 'minion', spawnZone: 'west', aiProfile: 'drow_xmm' },
    ],
    totalXP: 3750, // 1800 + 1800 + (3*50) = 3750, adjusted ~7500 for 5 monsters
    rewards: {
      gold: 300,
      favorBonus: 50,
    },
    specialRules: [
      { type: 'confusing_gaze', description: 'Umber Hulk forces CHA saves or targets act randomly (confusion effect)' },
      { type: 'tunnel_ambush', description: 'Umber Hulk burrows underground at end of round 2 and re-emerges at start of round 4' },
      { type: 'tremorsense', description: 'Umber Hulk has tremorsense 60ft — hiding is futile' },
      { type: 'arena_destruction', description: 'Umber Hulk\'s attacks destroy arena terrain, creating difficult terrain rubble' },
    ],
  },
];

/**
 * Get encounter by wave number
 * @param {number} waveNumber - Wave number (1-15)
 * @returns {Object|null} Encounter configuration
 */
export const getEncounterByWave = (waveNumber) => {
  return GAUNTLET_ENCOUNTERS.find(enc => enc.wave === waveNumber) || null;
};

/**
 * Get encounter by ID
 * @param {string} encounterId - Encounter ID
 * @returns {Object|null} Encounter configuration
 */
export const getEncounterById = (encounterId) => {
  return GAUNTLET_ENCOUNTERS.find(enc => enc.id === encounterId) || null;
};

/**
 * Get all encounters for a specific tier
 * @param {number} tier - Tier number (1, 2, 3, or 4)
 * @returns {Array} Array of encounters
 */
export const getEncountersByTier = (tier) => {
  return GAUNTLET_ENCOUNTERS.filter(enc => enc.tier === tier);
};

/**
 * Get random encounter from a tier
 * @param {number} tier - Tier number (1, 2, 3, or 4)
 * @returns {Object|null} Random encounter from tier
 */
export const getRandomEncounterFromTier = (tier) => {
  const tierEncounters = getEncountersByTier(tier);
  if (tierEncounters.length === 0) return null;
  return tierEncounters[Math.floor(Math.random() * tierEncounters.length)];
};

/**
 * Get tier for a given wave number
 * @param {number} waveNumber - Wave number
 * @returns {number} Tier (1, 2, 3, or 4)
 */
export const getTierForWave = (waveNumber) => {
  if (waveNumber <= 3) return 1;
  if (waveNumber <= 6) return 2;
  if (waveNumber <= 10) return 3;
  return 4;
};

/**
 * Get the next encounter based on current wave
 * For waves beyond 15, cycles through tier 4 encounters
 * @param {number} waveNumber - Current wave number
 * @returns {Object} Encounter configuration
 */
export const getNextEncounter = (waveNumber) => {
  // Direct lookup for waves 1-15
  if (waveNumber <= 15) {
    return getEncounterByWave(waveNumber);
  }

  // For waves beyond 15, cycle through tier 4 encounters with scaling
  const tier4Encounters = getEncountersByTier(4);
  const cycleIndex = (waveNumber - 11) % tier4Encounters.length;
  const baseEncounter = tier4Encounters[cycleIndex];

  // Scale rewards for higher waves
  const waveMultiplier = 1 + ((waveNumber - 15) * 0.2);

  return {
    ...baseEncounter,
    wave: waveNumber,
    rewards: {
      gold: Math.floor(baseEncounter.rewards.gold * waveMultiplier),
      favorBonus: Math.floor(baseEncounter.rewards.favorBonus * waveMultiplier),
    },
    scaled: true,
    scaleFactor: waveMultiplier,
  };
};

/**
 * Convert encounter enemy data to spawn-ready format
 * @param {Object} encounter - Encounter configuration
 * @returns {Array} Array of enemy spawn data
 */
export const getEnemySpawnData = (encounter) => {
  const spawnData = [];

  encounter.enemies.forEach((enemyGroup) => {
    for (let i = 0; i < enemyGroup.count; i++) {
      spawnData.push({
        name: enemyGroup.name,
        source: enemyGroup.source,
        role: enemyGroup.role,
        spawnZone: enemyGroup.spawnZone,
        aiProfile: enemyGroup.aiProfile || null,
        index: spawnData.length,
      });
    }
  });

  return spawnData;
};

/**
 * Get encounters filtered by difficulty
 * @param {string} difficulty - 'easy', 'medium', 'hard', 'deadly', or 'brutal'
 * @returns {Array} Array of encounters matching the difficulty
 */
export const getEncountersByDifficulty = (difficulty) => {
  return GAUNTLET_ENCOUNTERS.filter(enc => enc.difficulty === difficulty);
};

export default {
  GAUNTLET_ENCOUNTERS,
  getEncounterByWave,
  getEncounterById,
  getEncountersByTier,
  getRandomEncounterFromTier,
  getTierForWave,
  getNextEncounter,
  getEnemySpawnData,
  getEncountersByDifficulty,
};
