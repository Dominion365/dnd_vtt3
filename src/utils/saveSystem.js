
const SAVE_KEY = 'neonStrikers_saves';

/**
 * Generates a unique ID for the save file.
 */
const generateId = () => {
  return `save_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Retrieves all saved games from localStorage.
 * @returns {Array} Array of save objects.
 */
export const getSaves = () => {
  try {
    const saves = localStorage.getItem(SAVE_KEY);
    return saves ? JSON.parse(saves) : [];
  } catch (error) {
    console.error('Failed to load saves:', error);
    return [];
  }
};

/**
 * Saves the current game state.
 * @param {string} name - The name of the save file.
 * @param {object} gameState - The current GameContext state.
 * @param {string} screenshot - Data URL of the screenshot.
 * @returns {object} The newly created save object.
 */
export const saveGame = (name, gameState, screenshot) => {
  try {
    const saves = getSaves();

    // Create metadata
    const metadata = {
      id: generateId(),
      name: name || `Save ${new Date().toLocaleString()}`,
      timestamp: Date.now(),
      dateString: new Date().toLocaleString(),
      screenshot: screenshot, // Base64 Data URL
      characterCount: gameState.characters.length + gameState.playerCharacters.size,
      mapName: gameState.selectedMap,
      playTime: 0 // Placeholder, tracking play time would require a separate timer
    };

    // Serialize state
    // We need to be careful about what we save.
    // We should probably strip out transient state like `isDragging`, `mousePosition`, etc.
    // But for a full state restore, saving everything is easiest.
    // However, Maps (playerCharacters, etc.) need to be converted to Arrays for JSON stringify.

    // Create a deep copy or sanitized version of state to avoid circular references (like DOM elements)
    const sanitizedState = { ...gameState };

    // Strip out musicPlayerState audioRef (DOM element)
    if (sanitizedState.musicPlayerState) {
        const { audioRef, ...safeMusicState } = sanitizedState.musicPlayerState;
        sanitizedState.musicPlayerState = safeMusicState;
    }

    // Strip out any other potential non-serializable fields
    // AnimationManager is a class, but it is NOT in state (it's a ref in provider), so we are good there.
    // DOM refs are usually not in state, but let's be safe.

    const serializedState = {
      ...sanitizedState,
      // Convert Maps to Arrays for storage
      playerCharacters: Array.from(gameState.playerCharacters.entries()),
      pcSheets: Array.from(gameState.pcSheets.entries()),
      characterSheets: Array.from(gameState.characterSheets.entries()),
      entityTemplates: Array.from(gameState.entityTemplates.entries()),
      entityInstances: Array.from(gameState.entityInstances.entries()),
      sightBlockingGrid: Array.from(gameState.sightBlockingGrid.entries()),
      visibleCells: Array.from(gameState.visibleCells),
      exploredCells: Array.from(gameState.exploredCells),

      // Reset transient UI state
      menuOpen: false,
      isDragging: false,
      pendingMovement: null,
      targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
      movementMode: { active: false, characterId: null },
      activeCharacterId: null,

      // Clear transient large objects if any
      lastSpellCast: null,
      pendingRaceApplication: null,
      pendingClassApplication: null
    };

    const newSave = {
      metadata,
      data: serializedState
    };

    saves.unshift(newSave); // Add to top

    // Limit saves if needed (e.g. max 10)
    // if (saves.length > 20) saves.pop();

    localStorage.setItem(SAVE_KEY, JSON.stringify(saves));
    return newSave;
  } catch (error) {
    console.error('Failed to save game:', error);
    throw error;
  }
};

/**
 * Deletes a save file by ID.
 * @param {string} saveId
 */
export const deleteSave = (saveId) => {
  try {
    const saves = getSaves();
    const updatedSaves = saves.filter(s => s.metadata.id !== saveId);
    localStorage.setItem(SAVE_KEY, JSON.stringify(updatedSaves));
  } catch (error) {
    console.error('Failed to delete save:', error);
  }
};

/**
 * Prepares a save file for loading.
 * Rehydrates Maps and Sets from the JSON array format.
 * @param {object} saveObject
 * @returns {object} The hydrated state ready for dispatch.
 */
export const prepareLoadState = (saveObject) => {
  try {
    const rawState = saveObject.data;

    // Rehydrate Maps and Sets
    const hydratedState = {
      ...rawState,
      playerCharacters: new Map(rawState.playerCharacters),
      pcSheets: new Map(rawState.pcSheets),
      characterSheets: new Map(rawState.characterSheets),
      entityTemplates: new Map(rawState.entityTemplates),
      entityInstances: new Map(rawState.entityInstances),
      sightBlockingGrid: new Map(rawState.sightBlockingGrid),
      visibleCells: new Set(rawState.visibleCells),
      exploredCells: new Set(rawState.exploredCells),

      // Ensure specific fields that might be missing in older saves (if schema changes) are present
      // For now, rawState should be enough as it's a snapshot
    };

    return hydratedState;
  } catch (error) {
    console.error('Failed to prepare load state:', error);
    throw error;
  }
};
