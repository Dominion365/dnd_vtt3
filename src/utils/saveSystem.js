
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

    // Create metadata (with null checks for Gauntlet mode compatibility)
    const charactersCount = gameState.characters ? gameState.characters.length : 0;
    const playerCharactersCount = gameState.playerCharacters ? gameState.playerCharacters.size : 0;
    
    // Extract Gauntlet-specific info if in Gauntlet mode
    const isGauntletMode = gameState.gauntletModeActive;
    const gauntletState = gameState.gauntletState || {};
    
    // Get party character names for Gauntlet mode
    let partyCharacterNames = [];
    if (isGauntletMode && gameState.playerCharacters) {
      // Get up to 4 character names from the playerCharacters map
      const characterArray = Array.from(gameState.playerCharacters.values());
      partyCharacterNames = characterArray.slice(0, 4).map(char => char.name || 'Unknown');
    }
    
    // Determine current phase and wave info for Gauntlet
    let gauntletInfo = null;
    if (isGauntletMode) {
      const wave = gauntletState.wave || 1;
      const step = gauntletState.step || 'hub';
      const combatActive = gameState.combatState === 'active';
      
      // Determine fight name
      let fightName = '';
      if (wave === 0 || step === 'tutorial_fight') {
        fightName = 'Tutorial';
      } else {
        fightName = `Fight ${wave}`;
      }
      
      // Determine phase description
      let phaseDescription = '';
      if (combatActive) {
        phaseDescription = `In Combat - ${fightName}`;
      } else if (step === 'hub' || step === 'rest') {
        phaseDescription = `Rest Phase - Before ${fightName}`;
      } else if (step === 'intro' || step === 'selection') {
        phaseDescription = 'Character Selection';
      } else if (step === 'story_intro') {
        phaseDescription = 'Story Introduction';
      } else {
        phaseDescription = `${step} - ${fightName}`;
      }
      
      gauntletInfo = {
        wave,
        step,
        combatActive,
        fightName,
        phaseDescription,
        partyCharacterNames
      };
    }
    
    const metadata = {
      id: generateId(),
      name: name || `Save ${new Date().toLocaleString()}`,
      timestamp: Date.now(),
      dateString: new Date().toLocaleString(),
      screenshot: screenshot, // Base64 Data URL
      characterCount: charactersCount + playerCharactersCount,
      mapName: isGauntletMode ? null : gameState.selectedMap, // Don't show map path for Gauntlet
      playTime: 0, // Placeholder, tracking play time would require a separate timer
      // Gauntlet-specific metadata
      isGauntletMode,
      gauntletInfo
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
    
    // Strip out coordinate transformation functions (these are set during map loading)
    delete sanitizedState.mapPixelToGridCell;
    delete sanitizedState.gridCellToMapPixel;
    delete sanitizedState.gridCellToCanvasPixel;
    delete sanitizedState.canvasPixelToGridCell;
    delete sanitizedState.mapPixelToCanvasPixel;
    
    // Strip out any callback functions that may be in diceState
    if (sanitizedState.diceState) {
        const { onComplete, ...safeDiceState } = sanitizedState.diceState;
        sanitizedState.diceState = safeDiceState;
    }
    
    // Strip out any pending action callbacks
    if (sanitizedState.pendingAction && typeof sanitizedState.pendingAction.onConfirm === 'function') {
        const { onConfirm, onCancel, ...safePendingAction } = sanitizedState.pendingAction;
        sanitizedState.pendingAction = safePendingAction;
    }

    const serializedState = {
      ...sanitizedState,
      // Convert Maps to Arrays for storage (with null checks for Gauntlet mode compatibility)
      playerCharacters: gameState.playerCharacters ? Array.from(gameState.playerCharacters.entries()) : [],
      pcSheets: gameState.pcSheets ? Array.from(gameState.pcSheets.entries()) : [],
      characterSheets: gameState.characterSheets ? Array.from(gameState.characterSheets.entries()) : [],
      entityTemplates: gameState.entityTemplates ? Array.from(gameState.entityTemplates.entries()) : [],
      entityInstances: gameState.entityInstances ? Array.from(gameState.entityInstances.entries()) : [],
      sightBlockingGrid: gameState.sightBlockingGrid ? Array.from(gameState.sightBlockingGrid.entries()) : [],
      visibleCells: gameState.visibleCells ? Array.from(gameState.visibleCells) : [],
      exploredCells: gameState.exploredCells ? Array.from(gameState.exploredCells) : [],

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
