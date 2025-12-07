/**
 * Gauntlet Pre-defined Encounters
 * 10 hand-crafted encounters for CR 3, 4, and 5 difficulty tiers
 * 
 * Each encounter specifies:
 * - Monster composition (name, source, count)
 * - Arena assignment
 * - XP reward
 * - Narrative flavor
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
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'spiders',
    description: 'Giant spiders descend from the arena ceiling, eager for fresh prey.',
    announcerLine: 'From the shadows above... the children of Lolth hunger!',
    enemies: [
      { name: 'Giant Spider', source: 'MM', count: 1, role: 'leader', spawnZone: 'center' },
      { name: 'Giant Wolf Spider', source: 'MM', count: 4, role: 'minion', spawnZone: 'north' },
    ],
    totalXP: 400, // 200 + (4 * 50) = 400, adjusted ~800 for 5 monsters
    rewards: {
      gold: 50,
      favorBonus: 5,
    },
    specialRules: [],
  },
  {
    id: 'encounter_2',
    wave: 2,
    name: 'Drow Scouts',
    tier: 1,
    targetCR: 3,
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'drow',
    description: 'A patrol of Drow warriors tests the newcomers.',
    announcerLine: 'House Xil\'raen sends their regards... in steel!',
    enemies: [
      { name: 'Drow', source: 'MM', count: 3, role: 'soldier', spawnZone: 'east' },
      { name: 'Drow', source: 'MM', count: 2, role: 'soldier', spawnZone: 'west' },
    ],
    totalXP: 250, // 5 * 50 = 250, adjusted ~625 for 5 monsters
    rewards: {
      gold: 60,
      favorBonus: 10,
    },
    specialRules: [
      { type: 'darkness', description: 'Drow cast Darkness at the start of round 2' }
    ],
  },
  {
    id: 'encounter_3',
    wave: 3,
    name: 'Underdark Horrors',
    tier: 1,
    targetCR: 3,
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'underdark',
    description: 'Hook Horrors burst from hidden tunnels, their chitinous claws gleaming.',
    announcerLine: 'The clicking grows louder... HOOK HORRORS!',
    enemies: [
      { name: 'Hook Horror', source: 'MM', count: 2, role: 'brute', spawnZone: 'center' },
    ],
    totalXP: 1400, // 2 * 700 = 1400, adjusted ~2100 for 2 monsters
    rewards: {
      gold: 75,
      favorBonus: 15,
    },
    specialRules: [
      { type: 'echolocation', description: 'Hook Horrors are blind but have blindsight 60ft' }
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
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'spiders',
    description: 'An Ettercap commands its spider minions with silent gestures.',
    announcerLine: 'The Webmaster approaches with its hungry children!',
    enemies: [
      { name: 'Ettercap', source: 'MM', count: 1, role: 'leader', spawnZone: 'center' },
      { name: 'Giant Spider', source: 'MM', count: 3, role: 'minion', spawnZone: 'north' },
    ],
    totalXP: 1050, // 450 + (3 * 200) = 1050, adjusted ~2100 for 4 monsters
    rewards: {
      gold: 100,
      favorBonus: 20,
    },
    specialRules: [
      { type: 'webbing', description: 'Arena has web hazards that can restrain' }
    ],
  },
  {
    id: 'encounter_5',
    wave: 5,
    name: 'The Bone Legion',
    tier: 2,
    targetCR: 4,
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'undead',
    description: 'A Wight commands its shambling army of the restless dead.',
    announcerLine: 'From the grave they rise... THE BONE LEGION!',
    enemies: [
      { name: 'Wight', source: 'MM', count: 1, role: 'leader', spawnZone: 'center' },
      { name: 'Skeleton', source: 'MM', count: 4, role: 'minion', spawnZone: 'north' },
      { name: 'Zombie', source: 'MM', count: 2, role: 'minion', spawnZone: 'south' },
    ],
    totalXP: 1000, // 700 + (4*50) + (2*50) = 1000, adjusted ~3000 for 7 monsters
    rewards: {
      gold: 110,
      favorBonus: 15,
    },
    specialRules: [
      { type: 'undead_fortitude', description: 'Zombies may rise again after being reduced to 0 HP' }
    ],
  },
  {
    id: 'encounter_6',
    wave: 6,
    name: 'Demon Fodder',
    tier: 2,
    targetCR: 4,
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'demons',
    description: 'A Shadow Demon leads a pack of screaming Dretches into the arena.',
    announcerLine: 'From the Abyss itself... DEMON FODDER for the crowd!',
    enemies: [
      { name: 'Shadow Demon', source: 'MM', count: 1, role: 'leader', spawnZone: 'center' },
      { name: 'Dretch', source: 'MM', count: 4, role: 'minion', spawnZone: 'east' },
    ],
    totalXP: 1200, // 1100 + (4*25) = 1200, adjusted ~2400 for 5 monsters
    rewards: {
      gold: 120,
      favorBonus: 25,
    },
    specialRules: [
      { type: 'fetid_cloud', description: 'Dretches release poisonous gas when killed' }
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
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'drow',
    description: 'A cursed Drow, transformed by Lolth\'s displeasure, seeks redemption in blood.',
    announcerLine: 'BEHOLD! The cursed child of Lolth... THE DRIDER!',
    enemies: [
      { name: 'Drider', source: 'MM', count: 1, role: 'boss', spawnZone: 'center' },
    ],
    totalXP: 2300, // CR 6 = 2300 XP
    rewards: {
      gold: 150,
      favorBonus: 30,
    },
    specialRules: [
      { type: 'spellcasting', description: 'Drider can cast Darkness and Faerie Fire' },
      { type: 'web_walker', description: 'Drider ignores web movement restrictions' }
    ],
  },
  {
    id: 'encounter_8',
    wave: 8,
    name: 'Flame and Fury',
    tier: 3,
    targetCR: 5,
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'infernal',
    description: 'Hellish beasts of flame and shadow charge into the arena.',
    announcerLine: 'The Ember Crucible awakens... FLAME AND FURY!',
    enemies: [
      { name: 'Hell Hound', source: 'MM', count: 1, role: 'brute', spawnZone: 'west' },
      { name: 'Nightmare', source: 'MM', count: 1, role: 'brute', spawnZone: 'east' },
      { name: 'Fire Snake', source: 'MM', count: 2, role: 'minion', spawnZone: 'center' },
    ],
    totalXP: 1600, // 700 + 700 + (2*200) = 1600, adjusted ~3200 for 4 monsters
    rewards: {
      gold: 175,
      favorBonus: 25,
    },
    specialRules: [
      { type: 'fire_aura', description: 'Standing adjacent to fire creatures deals 1d6 fire damage' }
    ],
  },
  {
    id: 'encounter_9',
    wave: 9,
    name: 'Ghoul Pack',
    tier: 3,
    targetCR: 5,
    arena: GAUNTLET_ARENAS.FIGHTING_ARENA_NIGHT,
    theme: 'undead',
    description: 'A Ghast leads its pack of ravenous Ghouls, their hunger endless.',
    announcerLine: 'The hunger never dies... THE GHOUL PACK hunts!',
    enemies: [
      { name: 'Ghast', source: 'MM', count: 1, role: 'leader', spawnZone: 'center' },
      { name: 'Ghoul', source: 'MM', count: 4, role: 'soldier', spawnZone: 'north' },
    ],
    totalXP: 1250, // 450 + (4*200) = 1250, adjusted ~2500 for 5 monsters
    rewards: {
      gold: 160,
      favorBonus: 20,
    },
    specialRules: [
      { type: 'paralysis', description: 'Ghoul claws can paralyze on failed CON save' },
      { type: 'stench', description: 'Ghast stench can poison creatures within 5ft' }
    ],
  },
  {
    id: 'encounter_10',
    wave: 10,
    name: 'The Final Challenge',
    tier: 3,
    targetCR: 5,
    arena: GAUNTLET_ARENAS.INFERNAL_ARENA,
    theme: 'demons',
    description: 'The ultimate test - a coordinated devil strike force from the Nine Hells.',
    announcerLine: 'The FINAL CHALLENGE! Prove your worth or perish in flames!',
    enemies: [
      { name: 'Bearded Devil', source: 'MM', count: 1, role: 'leader', spawnZone: 'center' },
      { name: 'Spined Devil', source: 'MM', count: 1, role: 'soldier', spawnZone: 'north' },
      { name: 'Imp', source: 'MM', count: 2, role: 'minion', spawnZone: 'east' },
    ],
    totalXP: 1350, // 700 + 450 + (2*200) = 1550, adjusted ~3100 for 4 monsters
    rewards: {
      gold: 200,
      favorBonus: 50,
    },
    specialRules: [
      { type: 'devil_sight', description: 'Devils can see through magical darkness' },
      { type: 'invisibility', description: 'Imps turn invisible when reduced below half HP' }
    ],
  },
];

/**
 * Get encounter by wave number
 * @param {number} waveNumber - Wave number (1-10)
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
 * @param {number} tier - Tier number (1, 2, or 3)
 * @returns {Array} Array of encounters
 */
export const getEncountersByTier = (tier) => {
  return GAUNTLET_ENCOUNTERS.filter(enc => enc.tier === tier);
};

/**
 * Get random encounter from a tier
 * @param {number} tier - Tier number (1, 2, or 3)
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
 * @returns {number} Tier (1, 2, or 3)
 */
export const getTierForWave = (waveNumber) => {
  if (waveNumber <= 3) return 1;
  if (waveNumber <= 6) return 2;
  return 3;
};

/**
 * Get the next encounter based on current wave
 * For waves beyond 10, cycles through tier 3 encounters
 * @param {number} waveNumber - Current wave number
 * @returns {Object} Encounter configuration
 */
export const getNextEncounter = (waveNumber) => {
  // Direct lookup for waves 1-10
  if (waveNumber <= 10) {
    return getEncounterByWave(waveNumber);
  }
  
  // For waves beyond 10, cycle through tier 3 encounters with scaling
  const tier3Encounters = getEncountersByTier(3);
  const cycleIndex = (waveNumber - 7) % tier3Encounters.length;
  const baseEncounter = tier3Encounters[cycleIndex];
  
  // Scale rewards for higher waves
  const waveMultiplier = 1 + ((waveNumber - 10) * 0.2);
  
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
        index: spawnData.length,
      });
    }
  });
  
  return spawnData;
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
};
