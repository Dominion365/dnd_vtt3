/**
 * GauntletSaveManager.js
 * 
 * Complete save/load system for Gauntlet Mode
 * Handles persistence of all gauntlet-specific data including:
 * - Character stats, equipment, inventory, spells
 * - Gauntlet progression (wave, gold, faction standings)
 * - Combat state (token positions, enemy HP, turn order)
 * - Lifetime statistics (bragging rights)
 * - Event history and mission progress
 */

// ============================================================================
// CONSTANTS
// ============================================================================

export const SAVE_VERSION = '1.0.0';
export const SAVE_FORMAT_VERSION = 1; // For cloud sync compatibility
export const SAVE_DIR = 'saves/gauntlet';
export const MAX_MANUAL_SAVES = 10;

// Save slot identifiers (10 manual + 2 alternating autosaves)
export const SAVE_SLOTS = {
  SLOT_1: 'save_1',
  SLOT_2: 'save_2',
  SLOT_3: 'save_3',
  SLOT_4: 'save_4',
  SLOT_5: 'save_5',
  SLOT_6: 'save_6',
  SLOT_7: 'save_7',
  SLOT_8: 'save_8',
  SLOT_9: 'save_9',
  SLOT_10: 'save_10',
  AUTOSAVE_A: 'autosave_a',  // Alternating autosave slot A
  AUTOSAVE_B: 'autosave_b'   // Alternating autosave slot B
};

// Track which autosave slot to use next (alternates between A and B)
let currentAutosaveSlot = 'A';

// ============================================================================
// DEFAULT LIFETIME STATS TEMPLATE
// ============================================================================

export const createDefaultLifetimeStats = () => ({
  // Damage
  totalDamageDealt: 0,
  biggestSingleHit: 0,
  biggestHitMonsterName: null,
  biggestHitWeapon: null,
  totalDamageTaken: 0,

  // Kills
  totalKills: 0,
  highestCRMonsterKilled: 0,
  highestCRMonsterName: null,
  monstersKilledByType: {},
  monstersKilledByCR: {},

  // Combat
  criticalHits: 0,
  criticalMisses: 0,
  totalAttacks: 0,
  attacksHit: 0,

  // Healing
  totalHealingDone: 0,
  totalHealingReceived: 0,
  alliesRevived: 0,

  // Magic
  spellsCast: 0,
  totalSpellDamage: 0,
  cantripsUsed: 0,

  // Movement & Style
  totalSquaresMoved: 0,
  showboatAttempts: 0,
  showboatSuccesses: 0,
  totalCrowdFavorEarned: 0,
  totalCrowdFavorLost: 0,

  // Special
  timesKnockedDown: 0,
  lastStandMoments: 0,
  friendlyFireIncidents: 0,
  friendlyFireDamage: 0,

  // Progression
  wavesCompleted: 0,
  perfectWaves: 0,
  totalGoldEarned: 0,
  totalGoldSpent: 0,
  itemsBought: 0,
  itemsSold: 0,

  // Missions
  missionsCompleted: 0,
  missionsFailed: 0
});

// ============================================================================
// SAVE DATA EXTRACTION
// ============================================================================

/**
 * Extract character data for saving
 * @param {Object} character - PlayerCharacter object
 * @param {Object} gauntletPlayerData - Per-character gauntlet data from GauntletContext
 * @param {Object} storageData - Character storage slots
 * @param {Object} secretGoal - Character's secret goal
 * @returns {Object} Character save data
 */
export function extractCharacterSaveData(character, gauntletPlayerData = {}, storageData = [], secretGoal = null) {
  if (!character) return null;

  return {
    // Identity
    id: character.id,
    name: character.name,
    race: character.race,
    class: character.class || character.characterClass,
    level: character.level,
    experiencePoints: character.experiencePoints || 0,
    hudCorner: character.hudCorner || null,

    // Core Stats
    abilityScores: { ...character.abilityScores },
    hitPoints: { ...character.hitPoints },
    hitDice: { ...character.hitDice },

    // Defenses
    armorClass: { ...character.armorClass },
    speed: { ...character.speed },

    // Skills & Saves
    skills: { ...character.skills },
    savingThrows: { ...character.savingThrows },
    proficiencies: { ...character.proficiencies },

    // Equipment (all slots)
    equipment: character.equipment ? {
      armor: character.equipment.armor ? { ...character.equipment.armor } : null,
      shield: character.equipment.shield ? { ...character.equipment.shield } : null,
      mainHand: character.equipment.mainHand ? { ...character.equipment.mainHand } : null,
      offHand: character.equipment.offHand ? { ...character.equipment.offHand } : null,
      ring1: character.equipment.ring1 ? { ...character.equipment.ring1 } : null,
      ring2: character.equipment.ring2 ? { ...character.equipment.ring2 } : null,
      necklace: character.equipment.necklace ? { ...character.equipment.necklace } : null,
      cloak: character.equipment.cloak ? { ...character.equipment.cloak } : null,
      boots: character.equipment.boots ? { ...character.equipment.boots } : null,
      gloves: character.equipment.gloves ? { ...character.equipment.gloves } : null,
      belt: character.equipment.belt ? { ...character.equipment.belt } : null,
      headband: character.equipment.headband ? { ...character.equipment.headband } : null,
      wondrous: character.equipment.wondrous ? [...character.equipment.wondrous] : []
    } : {},

    // Inventory
    inventory: {
      items: character.inventory?.items ? [...character.inventory.items] : [],
      cp: character.inventory?.cp || 0,
      sp: character.inventory?.sp || 0,
      gp: character.inventory?.gp || 0,
      ep: character.inventory?.ep || 0,
      pp: character.inventory?.pp || 0
    },

    // Spellcasting
    spellcasting: character.spellcasting ? {
      ability: character.spellcasting.ability,
      spellSaveDC: character.spellcasting.spellSaveDC,
      spellAttackBonus: character.spellcasting.spellAttackBonus,
      knownSpells: character.spellcasting.knownSpells ? [...character.spellcasting.knownSpells] : [],
      preparedSpells: character.spellcasting.preparedSpells ? [...character.spellcasting.preparedSpells] : [],
      cantrips: character.spellcasting.cantrips ? [...character.spellcasting.cantrips] : [],
      spellSlots: character.spellcasting.spellSlots ? { ...character.spellcasting.spellSlots } : {},
      maxPreparedSpells: character.spellcasting.maxPreparedSpells || 0,
      ritualCaster: character.spellcasting.ritualCaster || false,
      spellcastingClass: character.spellcasting.spellcastingClass,
      spellcastingLevel: character.spellcasting.spellcastingLevel || 0
    } : null,

    // Features & Traits
    features: character.features ? [...character.features] : [],

    // Status Effects
    statusEffects: character.statusEffects ? [...character.statusEffects] : [],

    // Gauntlet-Specific Per-Character Data
    gauntletData: {
      // Mission State
      selectedFaction: gauntletPlayerData.selectedFaction || null,
      selectedMission: gauntletPlayerData.selectedMission || null,
      missionStatus: gauntletPlayerData.missionStatus || null,
      completedMissions: gauntletPlayerData.completedMissions || [],
      earnedRewards: gauntletPlayerData.earnedRewards || [],
      combatStats: gauntletPlayerData.combatStats || {},

      // Storage (4 slots max)
      storage: storageData || [],

      // Secret Goals
      secretGoal: secretGoal ? {
        goalId: secretGoal.id || secretGoal.goalId,
        name: secretGoal.name,
        progress: secretGoal.progress || 0,
        completed: secretGoal.completed || false
      } : null,

      // Events History
      eventHistory: gauntletPlayerData.eventHistory || []
    },

    // Lifetime Stats
    lifetimeStats: character.lifetimeStats || createDefaultLifetimeStats(),

    // Images
    images: {
      token: character.images?.token || '/assets/characterportraits/default_character_token.webp',
      portrait: character.images?.portrait || '/assets/characterportraits/default_character_token.webp'
    },

    // Background info
    background: character.background ? { ...character.background } : {}
  };
}

/**
 * Extract combat state for saving (when in combat)
 * @param {Object} gameState - Full game state
 * @param {Object} combatStats - Combat stats tracker data
 * @returns {Object|null} Combat save data or null if not in combat
 */
export function extractCombatSaveData(gameState, combatStats = null) {
  if (!gameState || gameState.combatState === 'inactive') {
    return null;
  }

  // Extract character positions
  const characterPositions = {};
  if (gameState.characters) {
    gameState.characters.forEach(char => {
      if (char.isPlayer) {
        characterPositions[char.id] = {
          gridX: char.gridX,
          gridY: char.gridY
        };
      }
    });
  }

  // Extract enemy data
  const enemies = [];
  const enemyPositions = {};
  if (gameState.enemies) {
    gameState.enemies.forEach(enemy => {
      enemyPositions[enemy.id] = {
        gridX: enemy.gridX,
        gridY: enemy.gridY
      };

      enemies.push({
        id: enemy.id,
        name: enemy.name,
        hp: enemy.hp,
        maxHp: enemy.maxHp,
        ac: enemy.ac,
        cr: enemy.cr,
        statusEffects: enemy.statusEffects ? [...enemy.statusEffects] : [],
        gridX: enemy.gridX,
        gridY: enemy.gridY,
        // Store full monster data for restoration
        monsterData: enemy.monsterData || null,
        tokenImage: enemy.tokenImage || enemy.images?.token
      });
    });
  }

  return {
    // Positions
    characterPositions,
    enemyPositions,

    // Enemies State
    enemies,

    // Turn Order
    turnOrder: gameState.turnOrder ? [...gameState.turnOrder] : [],
    currentTurnIndex: gameState.currentTurnIndex || 0,
    round: gameState.rightPanel?.round || 1,

    // Combat Tracker stats
    combatStats: combatStats || null,

    // Current Turn State
    turnState: gameState.turnState ? {
      characterId: gameState.turnState.characterId,
      actionUsed: gameState.turnState.actionUsed,
      bonusActionUsed: gameState.turnState.bonusActionUsed,
      reactionUsed: gameState.turnState.reactionUsed,
      movementUsed: gameState.turnState.movementUsed,
      movementMax: gameState.turnState.movementMax
    } : null,

    // Map state
    selectedMap: gameState.selectedMap,
    gridSize: gameState.gridSize
  };
}

/**
 * Extract gauntlet state for saving
 * @param {Object} gauntletState - GauntletContext state
 * @param {Object} localGauntletState - Local state from GauntletManager
 * @returns {Object} Gauntlet save data
 */
export function extractGauntletSaveData(gauntletState, localGauntletState = {}) {
  return {
    // Core progression
    phase: gauntletState.phase || 'hub',
    wave: localGauntletState.wave || gauntletState.wave || 1,
    maxWave: gauntletState.maxWave || 10,
    partyGold: gauntletState.partyGold || 0,
    sponsorTokens: gauntletState.sponsorTokens || 0,
    crowdFavor: gauntletState.crowdFavor || 50,

    // Modifiers
    selectedModifiers: localGauntletState.selectedModifiers || gauntletState.selectedModifiers || [],
    rewardMultiplier: gauntletState.rewardMultiplier || 1.0,

    // Faction System
    factionStandings: gauntletState.factionStandings || {},
    groupFactionStandings: gauntletState.groupFactionStandings || gauntletState.factionStandings || {},
    individualFactionStandings: gauntletState.individualFactionStandings || {},
    playerMissions: gauntletState.playerMissions || {},

    // Legacy Sponsor
    activeSponsor: localGauntletState.activeSponsor || gauntletState.activeSponsor || null,
    sponsorBoons: gauntletState.sponsorBoons || [],

    // Secret Goals (all characters)
    secretGoals: gauntletState.secretGoals || {},

    // Merchant State
    merchantInventories: gauntletState.merchantInventories || {},
    merchantPreviousPurchases: gauntletState.merchantPreviousPurchases || [],
    merchantRelations: gauntletState.merchantRelations || {},
    playerMerchantInventories: gauntletState.playerMerchantInventories || {},
    playerHaggleResults: gauntletState.playerHaggleResults || {},

    // Player Storage (all characters)
    playerStorage: gauntletState.playerStorage || {},

    // Stronghold / settlement expansion state
    builtBuildings: gauntletState.builtBuildings || {},
    buildProposals: gauntletState.buildProposals || [],
    activeProposal: gauntletState.activeProposal || null,
    maxBuildings: gauntletState.maxBuildings || 10,
    battlesWonWithoutFleeing: gauntletState.battlesWonWithoutFleeing || 0,
    completedSecretGoals: gauntletState.completedSecretGoals || [],
    completedRestEncounters: gauntletState.completedRestEncounters || {},
    activeBuildingEvents: gauntletState.activeBuildingEvents || [],
    buildingRecords: gauntletState.buildingRecords || {},
    hallOfFamePoints: gauntletState.hallOfFamePoints || {},
    milestonesAwarded: gauntletState.milestonesAwarded || {},
    pendingSkillPoints: gauntletState.pendingSkillPoints || {},
    pendingAbilityPoints: gauntletState.pendingAbilityPoints || {},
    activeSigningCeremony: gauntletState.activeSigningCeremony || null,

    // Rest Activities
    restActivitiesUsed: gauntletState.restActivitiesUsed || {},
    restTime: gauntletState.restTime || {},
    restTimeCarryover: gauntletState.restTimeCarryover || {},
    restRecoveryFlags: gauntletState.restRecoveryFlags || {},
    liarsDiceLobbies: gauntletState.liarsDiceLobbies || {},
    tavernEvents: gauntletState.tavernEvents || [],

    // Current/Next Encounter
    currentEncounterId: localGauntletState.currentEncounter?.id || null,
    currentArenaId: localGauntletState.currentArena?.id || null,
    nextWaveTheme: localGauntletState.nextWaveTheme || gauntletState.nextWaveTheme || null,

    // Combat state
    combatActive: gauntletState.combatActive || false,
    currentEnemies: gauntletState.currentEnemies || [],

    // Shop state
    shopInventory: localGauntletState.shopInventory || gauntletState.shopInventory || [],
    shopRefreshed: gauntletState.shopRefreshed || false,

    // Encounter history
    completedEncounters: gauntletState.completedEncounters || [],

    // Last encounter result
    lastEncounterResult: gauntletState.lastEncounterResult || null,

    // Gauntlet logs
    gauntletLogs: gauntletState.gauntletLogs || [],
    showShop: gauntletState.showShop || false,
    showFactionSelector: gauntletState.showFactionSelector || false,
    selectorCharacterId: gauntletState.selectorCharacterId || null,
    announcerMessage: gauntletState.announcerMessage || null,
    announcerType: gauntletState.announcerType || null,
    factionQuest: gauntletState.factionQuest || null,

    // Party character IDs
    partyCharacterIds: gauntletState.partyCharacterIds || []
  };
}

// ============================================================================
// COMPRESSION UTILITIES
// ============================================================================

/**
 * Compress a string using LZ-based compression
 * Simple implementation for browser compatibility
 * @param {string} str - String to compress
 * @returns {string} Compressed string (base64 encoded)
 */
export function compressString(str) {
  try {
    // Use built-in compression if available (modern browsers)
    if (typeof CompressionStream !== 'undefined') {
      // For now, use simple base64 encoding as a placeholder
      // Real compression would use CompressionStream API
      return btoa(encodeURIComponent(str));
    }
    // Fallback: just base64 encode
    return btoa(encodeURIComponent(str));
  } catch (error) {
    console.warn('[GauntletSaveManager] Compression failed, using raw string');
    return str;
  }
}

/**
 * Decompress a compressed string
 * @param {string} compressed - Compressed string
 * @returns {string} Decompressed string
 */
export function decompressString(compressed) {
  try {
    // Check if it's base64 encoded
    if (compressed.match(/^[A-Za-z0-9+/=]+$/)) {
      return decodeURIComponent(atob(compressed));
    }
    return compressed;
  } catch (error) {
    console.warn('[GauntletSaveManager] Decompression failed, returning raw string');
    return compressed;
  }
}

// ============================================================================
// UUID GENERATION (for cloud sync)
// ============================================================================

/**
 * Generate a UUID v4
 * @returns {string} UUID string
 */
export function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback UUID generation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// ============================================================================
// THUMBNAIL CAPTURE
// ============================================================================

/**
 * Capture a thumbnail screenshot of the current game state
 * @returns {Promise<string|null>} Base64 encoded thumbnail or null
 */
export async function captureThumbnail() {
  try {
    // Try to find the game canvas
    const canvas = document.querySelector('canvas') || document.querySelector('.game-board canvas');

    if (!canvas) {
      console.log('[GauntletSaveManager] No canvas found for thumbnail');
      return null;
    }

    // Create a smaller thumbnail (200x150 or proportional)
    const maxWidth = 200;
    const maxHeight = 150;

    const scale = Math.min(maxWidth / canvas.width, maxHeight / canvas.height);
    const thumbnailWidth = Math.floor(canvas.width * scale);
    const thumbnailHeight = Math.floor(canvas.height * scale);

    // Create thumbnail canvas
    const thumbnailCanvas = document.createElement('canvas');
    thumbnailCanvas.width = thumbnailWidth;
    thumbnailCanvas.height = thumbnailHeight;

    const ctx = thumbnailCanvas.getContext('2d');
    ctx.drawImage(canvas, 0, 0, thumbnailWidth, thumbnailHeight);

    // Convert to base64 JPEG (smaller than PNG)
    const thumbnail = thumbnailCanvas.toDataURL('image/jpeg', 0.6);

    return thumbnail;
  } catch (error) {
    console.warn('[GauntletSaveManager] Failed to capture thumbnail:', error);
    return null;
  }
}

// ============================================================================
// FULL SAVE DATA CREATION
// ============================================================================

/**
 * Create a complete save data object
 * @param {Object} options - Save options
 * @param {Object} options.gameState - Full game state from GameContext
 * @param {Object} options.gauntletContextState - State from GauntletContext
 * @param {Object} options.localGauntletState - Local state from GauntletManager
 * @param {Object} options.combatStats - Combat stats tracker data
 * @param {string} options.saveName - User-provided save name
 * @param {number} options.playTime - Total play time in seconds
 * @param {string} options.thumbnail - Base64 thumbnail image
 * @returns {Object} Complete save data
 */
export function createSaveData({
  gameState,
  gauntletContextState,
  localGauntletState = {},
  combatStats = null,
  saveName = '',
  playTime = 0,
  thumbnail = null
}) {
  // Extract character data
  const characters = [];
  const partyIds = gauntletContextState?.partyCharacterIds || [];

  partyIds.forEach(charId => {
    const character = gameState?.playerCharacters?.get(charId);
    if (character) {
      const playerMissionData = gauntletContextState?.playerMissions?.[charId] || {};
      const storageData = gauntletContextState?.playerStorage?.[charId] || [];
      const secretGoal = gauntletContextState?.secretGoals?.[charId] || null;

      const charSaveData = extractCharacterSaveData(
        character,
        playerMissionData,
        storageData,
        secretGoal
      );

      if (charSaveData) {
        characters.push(charSaveData);
      }
    }
  });

  // Generate save name if not provided
  const finalSaveName = saveName || generateSaveName(localGauntletState.wave || gauntletContextState?.wave || 1, characters);

  return {
    // Meta Info (cloud-sync friendly)
    id: generateUUID(),          // Unique save ID for cloud sync
    version: SAVE_VERSION,
    formatVersion: SAVE_FORMAT_VERSION,
    timestamp: Date.now(),
    saveName: finalSaveName,
    playTime: playTime,
    thumbnail: thumbnail,        // Base64 thumbnail screenshot

    // Device info for cloud sync conflict resolution
    deviceInfo: {
      platform: typeof navigator !== 'undefined' ? navigator.platform : 'unknown',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.substring(0, 100) : 'unknown',
      savedAt: new Date().toISOString()
    },

    // Gauntlet Progression
    gauntlet: extractGauntletSaveData(gauntletContextState, localGauntletState),

    // Party Characters
    characters,

    // Combat State (if in combat)
    combatState: extractCombatSaveData(gameState, combatStats)
  };
}

/**
 * Generate a default save name
 * @param {number} wave - Current wave
 * @param {Array} characters - Character data array
 * @returns {string} Generated save name
 */
function generateSaveName(wave, characters) {
  const charNames = characters.slice(0, 2).map(c => c.name).join(' & ');
  const moreCount = characters.length > 2 ? ` +${characters.length - 2}` : '';
  return `Wave ${wave} - ${charNames}${moreCount}`;
}

// ============================================================================
// SAVE/LOAD OPERATIONS
// ============================================================================

/**
 * Get the save storage key for a slot
 * @param {string} slot - Save slot identifier
 * @returns {string} Storage key
 */
function getSaveKey(slot) {
  return `gauntlet_save_${slot}`;
}

/**
 * Get the metadata storage key
 * @returns {string} Metadata storage key
 */
function getMetadataKey() {
  return 'gauntlet_saves_metadata';
}

/**
 * Save game to a slot with compression
 * @param {string} slot - Save slot (SAVE_SLOTS.SLOT_1, etc.)
 * @param {Object} saveData - Complete save data from createSaveData
 * @param {boolean} compress - Whether to compress the save data
 * @returns {Promise<boolean>} Success status
 */
export async function saveGame(slot, saveData, compress = true) {
  try {
    const saveKey = getSaveKey(slot);
    const saveString = JSON.stringify(saveData);

    // Compress if requested (saves storage space)
    const dataToStore = compress
      ? JSON.stringify({ compressed: true, data: compressString(saveString) })
      : saveString;

    // Save to localStorage (will be migrated to file system for Electron)
    localStorage.setItem(saveKey, dataToStore);

    // Also try to save to file system if Electron is available
    await saveToFileSystem(slot, dataToStore);

    // Update metadata
    await updateSaveMetadata(slot, saveData);

    console.log(`[GauntletSaveManager] Game saved to slot: ${slot} (compressed: ${compress})`);
    return true;
  } catch (error) {
    console.error('[GauntletSaveManager] Save failed:', error);
    return false;
  }
}

/**
 * Save to file system (for Electron app)
 * @param {string} slot - Save slot
 * @param {string} data - Save data string
 */
async function saveToFileSystem(slot, data) {
  try {
    // Check if we're in Electron environment
    if (typeof window !== 'undefined' && window.electronAPI) {
      const savePath = `${SAVE_DIR}/${slot}.json`;
      await window.electronAPI.writeFile(savePath, data);
      console.log(`[GauntletSaveManager] Saved to file: ${savePath}`);
    }
  } catch (error) {
    // File system save is optional, localStorage is the fallback
    console.warn('[GauntletSaveManager] File system save failed, using localStorage:', error);
  }
}

/**
 * Load from file system (for Electron app)
 * @param {string} slot - Save slot
 * @returns {Promise<string|null>} Save data string or null
 */
async function loadFromFileSystem(slot) {
  try {
    if (typeof window !== 'undefined' && window.electronAPI) {
      const savePath = `${SAVE_DIR}/${slot}.json`;
      const data = await window.electronAPI.readFile(savePath);
      return data;
    }
  } catch (error) {
    // File not found or read error
    console.log(`[GauntletSaveManager] File system load failed for ${slot}, trying localStorage`);
  }
  return null;
}

/**
 * Load game from a slot with decompression support
 * @param {string} slot - Save slot identifier
 * @returns {Promise<Object|null>} Save data or null if not found
 */
export async function loadGame(slot) {
  try {
    const saveKey = getSaveKey(slot);

    // Try file system first, then localStorage
    let saveString = await loadFromFileSystem(slot);
    if (!saveString) {
      saveString = localStorage.getItem(saveKey);
    }

    if (!saveString) {
      console.log(`[GauntletSaveManager] No save found in slot: ${slot}`);
      return null;
    }

    // Parse the stored data
    let parsedData = JSON.parse(saveString);

    // Check if data is compressed
    if (parsedData.compressed && parsedData.data) {
      const decompressed = decompressString(parsedData.data);
      parsedData = JSON.parse(decompressed);
    }

    // Migrate if needed
    const migratedData = migrateSaveData(parsedData);

    console.log(`[GauntletSaveManager] Game loaded from slot: ${slot}`);
    return migratedData;
  } catch (error) {
    console.error('[GauntletSaveManager] Load failed:', error);
    return null;
  }
}

/**
 * Delete a save from a slot
 * @param {string} slot - Save slot identifier
 * @returns {Promise<boolean>} Success status
 */
export async function deleteSave(slot) {
  try {
    const saveKey = getSaveKey(slot);
    localStorage.removeItem(saveKey);

    // Update metadata
    const metadata = await getSaveMetadata();
    delete metadata[slot];
    localStorage.setItem(getMetadataKey(), JSON.stringify(metadata));

    console.log(`[GauntletSaveManager] Save deleted from slot: ${slot}`);
    return true;
  } catch (error) {
    console.error('[GauntletSaveManager] Delete failed:', error);
    return false;
  }
}

/**
 * Auto-save the game (alternates between two slots)
 * @param {Object} saveData - Complete save data from createSaveData
 * @returns {Promise<boolean>} Success status
 */
export async function autoSave(saveData) {
  // Determine which autosave slot to use (alternates A/B)
  const slot = currentAutosaveSlot === 'A' ? SAVE_SLOTS.AUTOSAVE_A : SAVE_SLOTS.AUTOSAVE_B;

  // Toggle for next autosave
  currentAutosaveSlot = currentAutosaveSlot === 'A' ? 'B' : 'A';

  const result = await saveGame(slot, {
    ...saveData,
    saveName: `Auto-Save ${slot === SAVE_SLOTS.AUTOSAVE_A ? 'A' : 'B'} - ${saveData.saveName}`,
    isAutosave: true,
    autosaveSlot: slot
  });

  return result;
}

/**
 * Get the most recent autosave
 * @returns {Promise<Object|null>} Most recent autosave data or null
 */
export async function getMostRecentAutosave() {
  const autosaveA = await loadGame(SAVE_SLOTS.AUTOSAVE_A);
  const autosaveB = await loadGame(SAVE_SLOTS.AUTOSAVE_B);

  if (!autosaveA && !autosaveB) return null;
  if (!autosaveA) return autosaveB;
  if (!autosaveB) return autosaveA;

  // Return the more recent one
  return autosaveA.timestamp > autosaveB.timestamp ? autosaveA : autosaveB;
}

// ============================================================================
// METADATA MANAGEMENT
// ============================================================================

/**
 * Get all save metadata
 * @returns {Promise<Object>} Metadata for all save slots
 */
export async function getSaveMetadata() {
  try {
    const metadataString = localStorage.getItem(getMetadataKey());
    if (!metadataString) {
      return {};
    }
    return JSON.parse(metadataString);
  } catch (error) {
    console.error('[GauntletSaveManager] Failed to get metadata:', error);
    return {};
  }
}

/**
 * Update metadata for a save slot
 * @param {string} slot - Save slot identifier
 * @param {Object} saveData - Save data to extract metadata from
 */
async function updateSaveMetadata(slot, saveData) {
  try {
    const metadata = await getSaveMetadata();

    metadata[slot] = {
      id: saveData.id,                  // UUID for cloud sync
      saveName: saveData.saveName,
      timestamp: saveData.timestamp,
      wave: saveData.gauntlet?.wave || 1,
      playTime: saveData.playTime || 0,
      partySize: saveData.characters?.length || 0,
      characterNames: saveData.characters?.map(c => c.name) || [],
      characterClasses: saveData.characters?.map(c => c.class) || [],
      characterLevels: saveData.characters?.map(c => c.level) || [],
      partyGold: saveData.gauntlet?.partyGold || 0,
      phase: saveData.gauntlet?.phase || 'hub',
      thumbnail: saveData.thumbnail,    // Include thumbnail in metadata for quick preview
      isAutosave: slot.startsWith('autosave'),
      formatVersion: saveData.formatVersion || 1
    };

    localStorage.setItem(getMetadataKey(), JSON.stringify(metadata));

    // Also save metadata to file system if available
    try {
      if (typeof window !== 'undefined' && window.electronAPI) {
        await window.electronAPI.writeFile(`${SAVE_DIR}/metadata.json`, JSON.stringify(metadata));
      }
    } catch (e) {
      // Metadata file save is optional
    }
  } catch (error) {
    console.error('[GauntletSaveManager] Failed to update metadata:', error);
  }
}

/**
 * Check if a save slot has data
 * @param {string} slot - Save slot identifier
 * @returns {Promise<boolean>} True if save exists
 */
export async function hasSave(slot) {
  const metadata = await getSaveMetadata();
  return !!metadata[slot];
}

/**
 * Get list of all available saves with metadata
 * @returns {Promise<Array>} Array of save info objects
 */
export async function getAllSaves() {
  const metadata = await getSaveMetadata();

  return Object.entries(metadata).map(([slot, data]) => ({
    slot,
    ...data
  })).sort((a, b) => b.timestamp - a.timestamp);
}

// ============================================================================
// SAVE DATA MIGRATION
// ============================================================================

/**
 * Migrate save data to current version
 * @param {Object} saveData - Loaded save data
 * @returns {Object} Migrated save data
 */
function migrateSaveData(saveData) {
  if (!saveData.version) {
    // Pre-versioning save, apply all migrations
    saveData = migratePreV1(saveData);
  }

  // Future migrations would go here
  // if (compareVersions(saveData.version, '1.1.0') < 0) {
  //   saveData = migrateV1ToV1_1(saveData);
  // }

  return saveData;
}

/**
 * Migrate pre-versioned save data to v1.0.0
 * @param {Object} saveData - Old save data
 * @returns {Object} Migrated save data
 */
function migratePreV1(saveData) {
  console.log('[GauntletSaveManager] Migrating pre-v1 save data');

  // Add default lifetime stats if missing
  if (saveData.characters) {
    saveData.characters = saveData.characters.map(char => ({
      ...char,
      lifetimeStats: char.lifetimeStats || createDefaultLifetimeStats(),
      gauntletData: char.gauntletData || {
        selectedFaction: null,
        selectedMission: null,
        missionStatus: null,
        completedMissions: [],
        earnedRewards: [],
        storage: [],
        secretGoal: null,
        eventHistory: []
      }
    }));
  }

  // Add version
  saveData.version = '1.0.0';

  return saveData;
}

// ============================================================================
// STATE RESTORATION
// ============================================================================

/**
 * Restore character from save data
 * @param {Object} charSaveData - Character save data
 * @returns {Object} Restored character object
 */
export function restoreCharacter(charSaveData) {
  return {
    ...charSaveData,
    // Ensure required fields exist
    id: charSaveData.id,
    name: charSaveData.name,
    race: charSaveData.race,
    characterClass: charSaveData.class,
    class: charSaveData.class,
    level: charSaveData.level,
    experiencePoints: charSaveData.experiencePoints || 0,
    hudCorner: charSaveData.hudCorner,

    // Core stats
    abilityScores: charSaveData.abilityScores || {},
    hitPoints: charSaveData.hitPoints || { max: 10, current: 10, temp: 0 },
    hitDice: charSaveData.hitDice || { total: 1, current: 1, die: 'd8' },

    // Equipment and inventory
    equipment: charSaveData.equipment || {},
    inventory: charSaveData.inventory || { items: [], gp: 0 },

    // Spellcasting
    spellcasting: charSaveData.spellcasting,

    // Features
    features: charSaveData.features || [],
    statusEffects: charSaveData.statusEffects || [],

    // Lifetime stats
    lifetimeStats: charSaveData.lifetimeStats || createDefaultLifetimeStats(),

    // Images
    images: charSaveData.images || {
      token: '/assets/characterportraits/default_character_token.webp',
      portrait: '/assets/characterportraits/default_character_token.webp'
    }
  };
}

/**
 * Create dispatch actions to restore full game state from save
 * @param {Object} saveData - Complete save data
 * @returns {Array} Array of dispatch actions to execute
 */
export function createRestoreActions(saveData) {
  const actions = [];

  // 1. Reset game state for gauntlet
  actions.push({ type: 'RESET_GAME_FOR_GAUNTLET' });

  // 2. Restore each character
  if (saveData.characters) {
    saveData.characters.forEach(charData => {
      const restoredChar = restoreCharacter(charData);
      actions.push({
        type: 'ADD_PLAYER_CHARACTER',
        payload: restoredChar
      });
    });
  }

  // 3. If in combat, restore combat state
  if (saveData.combatState) {
    // Restore enemies
    if (saveData.combatState.enemies) {
      saveData.combatState.enemies.forEach(enemy => {
        actions.push({
          type: 'ADD_ENEMY',
          payload: enemy
        });
      });
    }

    // Restore character positions
    if (saveData.combatState.characterPositions) {
      Object.entries(saveData.combatState.characterPositions).forEach(([charId, pos]) => {
        actions.push({
          type: 'UPDATE_CHARACTER_POSITION',
          payload: { characterId: charId, gridX: pos.gridX, gridY: pos.gridY }
        });
      });
    }

    // Restore turn order
    if (saveData.combatState.turnOrder) {
      actions.push({
        type: 'SET_TURN_ORDER',
        payload: saveData.combatState.turnOrder
      });

      actions.push({
        type: 'SET_CURRENT_TURN_INDEX',
        payload: saveData.combatState.currentTurnIndex || 0
      });
    }

    // Restore map
    if (saveData.combatState.selectedMap) {
      actions.push({
        type: 'SET_MAP',
        payload: { mapPath: saveData.combatState.selectedMap }
      });
    }
  }

  return actions;
}

/**
 * Create GauntletContext dispatch actions from save data
 * @param {Object} saveData - Complete save data
 * @returns {Array} Array of gauntlet dispatch actions
 */
export function createGauntletRestoreActions(saveData) {
  const gauntlet = saveData.gauntlet || {};
  const actions = [];

  // Set party
  if (gauntlet.partyCharacterIds) {
    actions.push({
      type: 'SET_PARTY',
      payload: gauntlet.partyCharacterIds
    });
  }

  // Set faction standings
  if (gauntlet.factionStandings) {
    actions.push({
      type: 'SET_FACTION_STANDINGS',
      payload: gauntlet.factionStandings
    });
  }

  // Restore merchant inventories
  if (gauntlet.merchantInventories) {
    actions.push({
      type: 'SET_MERCHANT_INVENTORIES',
      payload: gauntlet.merchantInventories
    });
  }

  // Restore merchant previous purchases (limited item tracking)
  if (gauntlet.merchantPreviousPurchases && gauntlet.merchantPreviousPurchases.length > 0) {
    actions.push({
      type: 'TRACK_MERCHANT_PURCHASE',
      payload: gauntlet.merchantPreviousPurchases
    });
  }

  // Restore player storage
  if (gauntlet.playerStorage) {
    Object.entries(gauntlet.playerStorage).forEach(([charId, storage]) => {
      storage.forEach(slot => {
        actions.push({
          type: 'ADD_TO_STORAGE',
          payload: {
            characterId: charId,
            item: slot.item,
            merchantId: slot.merchantId,
            price: slot.reservedPrice
          }
        });
      });
    });
  }

  // Restore secret goals
  if (gauntlet.secretGoals) {
    Object.entries(gauntlet.secretGoals).forEach(([charId, goal]) => {
      actions.push({
        type: 'ASSIGN_SECRET_GOAL',
        payload: { characterId: charId, goal }
      });
    });
  }

  // Restore player missions
  if (gauntlet.playerMissions) {
    Object.entries(gauntlet.playerMissions).forEach(([charId, missionData]) => {
      if (missionData.selectedFaction && missionData.selectedMission) {
        actions.push({
          type: 'SELECT_FACTION_MISSION',
          payload: {
            characterId: charId,
            factionId: missionData.selectedFaction,
            missionId: missionData.selectedMission
          }
        });
      }
    });
  }

  return actions;
}

// ============================================================================
// LIFETIME STATS HELPERS
// ============================================================================

/**
 * Merge combat stats into lifetime stats
 * @param {Object} lifetimeStats - Existing lifetime stats
 * @param {Object} combatStats - Combat stats from a single combat
 * @returns {Object} Updated lifetime stats
 */
export function mergeLifetimeStats(lifetimeStats, combatStats) {
  const stats = { ...lifetimeStats };

  if (!combatStats) return stats;

  // Damage
  stats.totalDamageDealt += combatStats.damageDealt || 0;
  stats.totalDamageTaken += combatStats.damageTaken || 0;

  if ((combatStats.biggestHit || 0) > stats.biggestSingleHit) {
    stats.biggestSingleHit = combatStats.biggestHit;
    stats.biggestHitMonsterName = combatStats.biggestHitTarget;
    stats.biggestHitWeapon = combatStats.biggestHitWeapon;
  }

  // Kills
  stats.totalKills += combatStats.kills || 0;

  if ((combatStats.highestCRKill || 0) > stats.highestCRMonsterKilled) {
    stats.highestCRMonsterKilled = combatStats.highestCRKill;
    stats.highestCRMonsterName = combatStats.highestCRKillName;
  }

  // Combat
  stats.criticalHits += combatStats.criticalHits || 0;
  stats.criticalMisses += combatStats.criticalMisses || 0;
  stats.totalAttacks += combatStats.attacksMade || 0;
  stats.attacksHit += combatStats.attacksHit || 0;

  // Healing
  stats.totalHealingDone += combatStats.healingDone || 0;
  stats.totalHealingReceived += combatStats.healingReceived || 0;
  stats.alliesRevived += combatStats.alliesRevived || 0;

  // Magic
  stats.spellsCast += combatStats.spellsCast || 0;
  stats.totalSpellDamage += combatStats.spellDamage || 0;
  stats.cantripsUsed += combatStats.cantripsUsed || 0;

  // Movement & Style
  stats.totalSquaresMoved += combatStats.squaresMoved || 0;
  stats.showboatAttempts += combatStats.showboatAttempts || 0;
  stats.showboatSuccesses += combatStats.showboatSuccesses || 0;
  stats.totalCrowdFavorEarned += combatStats.crowdFavorGained || 0;
  stats.totalCrowdFavorLost += combatStats.crowdFavorLost || 0;

  // Special
  if (combatStats.foughtAtLowHP) {
    stats.lastStandMoments += 1;
  }
  stats.friendlyFireIncidents += combatStats.friendlyFireIncidents || 0;
  stats.friendlyFireDamage += combatStats.friendlyFireDamage || 0;

  return stats;
}

/**
 * Add an event to character's event history
 * @param {Object} gauntletData - Character's gauntlet data
 * @param {Object} event - Event to add
 * @returns {Object} Updated gauntlet data
 */
export function addCharacterEvent(gauntletData, event) {
  return {
    ...gauntletData,
    eventHistory: [
      ...(gauntletData.eventHistory || []),
      {
        ...event,
        timestamp: Date.now()
      }
    ]
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  SAVE_VERSION,
  SAVE_DIR,
  MAX_MANUAL_SAVES,
  SAVE_SLOTS,

  // Save data creation
  createSaveData,
  extractCharacterSaveData,
  extractCombatSaveData,
  extractGauntletSaveData,

  // Save/Load operations
  saveGame,
  loadGame,
  deleteSave,
  autoSave,

  // Metadata
  getSaveMetadata,
  hasSave,
  getAllSaves,

  // State restoration
  restoreCharacter,
  createRestoreActions,
  createGauntletRestoreActions,

  // Lifetime stats
  createDefaultLifetimeStats,
  mergeLifetimeStats,
  addCharacterEvent
};
