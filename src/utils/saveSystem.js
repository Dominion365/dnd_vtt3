import { serializeState, deserializeState } from './stateSerializer';

const SAVE_KEY = 'neonStrikers_saves';
const SAVE_SCHEMA_VERSION = 2;

const MODE_LABELS = {
  normal: 'Normal VTT',
  vtt: 'Virtual Tabletop',
  gauntlet: 'Gauntlet Mode',
  adventure: 'Adventure Mode',
  factionWars: 'Faction Wars'
};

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

const getGameMode = (gameState = {}) => {
  if (gameState.gauntletModeActive) return 'gauntlet';
  if (gameState.adventureModeActive) return 'adventure';
  if (gameState.factionWarsModeActive) return 'factionWars';
  if (gameState.demoModeActive) return 'vtt';
  return 'normal';
};

const getModeLabel = (gameMode) => MODE_LABELS[gameMode] || MODE_LABELS.normal;

const getMapSize = (value) => value instanceof Map ? value.size : 0;

const getMapValues = (value) => {
  if (value instanceof Map) return Array.from(value.values());
  if (Array.isArray(value)) return value.map((entry) => Array.isArray(entry) ? entry[1] : entry);
  return [];
};

const getPartyCharacterNames = (gameState, gauntletContextState) => {
  const partyIds = gauntletContextState?.partyCharacterIds || gameState.gauntletState?.partyCharacterIds || [];
  const playerCharacters = gameState.playerCharacters instanceof Map
    ? gameState.playerCharacters
    : new Map(Array.isArray(gameState.playerCharacters) ? gameState.playerCharacters : []);

  const namedParty = partyIds
    .map((id) => playerCharacters.get(id)?.name)
    .filter(Boolean);

  if (namedParty.length > 0) return namedParty.slice(0, 4);

  return getMapValues(playerCharacters)
    .slice(0, 4)
    .map((char) => char?.name || 'Unknown');
};

const getGauntletInfo = (gameState, gauntletContextState) => {
  const gauntletState = gauntletContextState || gameState.gauntletState || {};
  const wave = gauntletState.wave || 1;
  const step = gauntletState.phase || gauntletState.step || 'hub';
  const combatActive = gameState.combatState === 'active' || gauntletState.combatActive || step === 'combat';
  const fightName = wave === 0 || step === 'tutorial_fight' ? 'Tutorial' : `Fight ${wave}`;

  let phaseDescription = '';
  if (combatActive) {
    phaseDescription = `In Combat - ${fightName}`;
  } else if (step === 'hub' || step === 'rest') {
    phaseDescription = `Rest Phase - Before ${fightName}`;
  } else if (step === 'intro' || step === 'selection' || step === 'character_select') {
    phaseDescription = 'Character Selection';
  } else if (step === 'story_intro') {
    phaseDescription = 'Story Introduction';
  } else {
    phaseDescription = `${step} - ${fightName}`;
  }

  return {
    wave,
    step,
    combatActive,
    fightName,
    phaseDescription,
    partyCharacterNames: getPartyCharacterNames(gameState, gauntletContextState),
    builtBuildingCount: Object.keys(gauntletState.builtBuildings || {}).length
  };
};

const getAdventureInfo = (gameState) => {
  const adventureState = gameState.adventureState || {};
  const step = adventureState.step || 'intro';

  return {
    step,
    phaseDescription: step === 'selection'
      ? 'Character Selection'
      : step === 'active'
        ? 'Adventure Active'
        : 'Adventure Introduction'
  };
};

const sanitizeGauntletContextState = (gauntletContextState) => {
  if (!gauntletContextState) return null;

  return {
    ...gauntletContextState,
    saveState: {
      ...(gauntletContextState.saveState || {}),
      isSaving: false,
      isLoading: false,
      saveError: null,
      loadError: null,
      pendingLoad: null
    }
  };
};

const buildModeData = (options = {}) => {
  const modeData = {};
  const gauntletContextState = sanitizeGauntletContextState(options.gauntletContextState);

  if (gauntletContextState) {
    modeData.gauntletContextState = serializeState(gauntletContextState);
  }

  return modeData;
};

const buildSanitizedState = (gameState, options = {}) => {
  const sanitizedState = { ...gameState };
  const gauntletContextState = sanitizeGauntletContextState(options.gauntletContextState);

  if (gauntletContextState) {
    sanitizedState.gauntletState = {
      ...(sanitizedState.gauntletState || {}),
      ...gauntletContextState,
      step: gauntletContextState.phase || sanitizedState.gauntletState?.step || 'hub',
      phase: gauntletContextState.phase || sanitizedState.gauntletState?.phase || sanitizedState.gauntletState?.step || 'hub',
      favor: gauntletContextState.crowdFavor ?? sanitizedState.gauntletState?.favor ?? 50,
      crowdFavor: gauntletContextState.crowdFavor ?? sanitizedState.gauntletState?.crowdFavor ?? 50,
      goals: gauntletContextState.secretGoals || sanitizedState.gauntletState?.goals || {}
    };
  }

  if (sanitizedState.musicPlayerState) {
    sanitizedState.musicPlayerState = {
      ...sanitizedState.musicPlayerState,
      isPlaying: false,
      audioRef: null
    };
  }

  if (sanitizedState.diceState) {
    sanitizedState.diceState = {
      ...sanitizedState.diceState,
      active: false,
      onComplete: null,
      showPopup: false
    };
  }

  if (sanitizedState.pendingAction) {
    sanitizedState.pendingAction = {
      ...sanitizedState.pendingAction,
      onConfirm: null,
      onCancel: null
    };
  }

  if (sanitizedState.networkState) {
    sanitizedState.networkState = {
      ...sanitizedState.networkState,
      connected: false,
      connecting: false,
      playerId: null,
      roomCode: null,
      roomPassword: null,
      isHost: false,
      players: [],
      hostId: null,
      serverPlayers: [],
      connectionError: null,
      lastPing: null
    };
  }

  return {
    ...sanitizedState,
    schemaVersion: SAVE_SCHEMA_VERSION,
    menuOpen: false,
    selectedChar: null,
    highlightedEntity: null,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    pendingMovement: null,
    pendingAction: null,
    currentDiceRoll: null,
    activeCharacterId: null,
    mapLayerCache: {},
    remoteDragState: {},
    fogRecalcTrigger: 0,
    targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
    movementMode: { active: false, characterId: null },
    interactionMode: { active: false, characterId: null, range: 0 },
    activeAttackAnimation: {
      ...(sanitizedState.activeAttackAnimation || {}),
      active: false
    },
    activeHitAnimation: {
      ...(sanitizedState.activeHitAnimation || {}),
      active: false
    },
    turnNotification: {
      ...(sanitizedState.turnNotification || {}),
      visible: false
    },
    wallDrawingMode: sanitizedState.wallDrawingMode && typeof sanitizedState.wallDrawingMode === 'object'
      ? {
        ...sanitizedState.wallDrawingMode,
        active: false,
        currentWall: null,
        tempWalls: [],
        selectedWall: null,
        currentZone: null
      }
      : sanitizedState.wallDrawingMode,
    pendingRaceApplication: null,
    pendingBackgroundApplication: null,
    pendingClassApplication: null,
    pendingFeatApplication: null,
    mapPixelToGridCell: null,
    gridCellToMapPixel: null,
    gridCellToCanvasPixel: null,
    canvasPixelToGridCell: null,
    mapPixelToCanvasPixel: null
  };
};

const ensureMap = (value) => {
  if (value instanceof Map) return value;
  if (Array.isArray(value)) return new Map(value);
  return new Map();
};

const ensureSet = (value) => {
  if (value instanceof Set) return value;
  if (Array.isArray(value)) return new Set(value);
  return new Set();
};

const normalizeLoadedState = (state) => ({
  ...state,
  playerCharacters: ensureMap(state.playerCharacters),
  pcSheets: ensureMap(state.pcSheets),
  characterSheets: ensureMap(state.characterSheets),
  entityTemplates: ensureMap(state.entityTemplates),
  entityInstances: ensureMap(state.entityInstances),
  sightBlockingGrid: ensureMap(state.sightBlockingGrid),
  visibleCells: ensureSet(state.visibleCells),
  exploredCells: ensureSet(state.exploredCells),
  mapLayerCache: {},
  mapPixelToGridCell: null,
  gridCellToMapPixel: null,
  gridCellToCanvasPixel: null,
  canvasPixelToGridCell: null,
  mapPixelToCanvasPixel: null
});

/**
 * Saves the current game state.
 * @param {string} name - The name of the save file.
 * @param {object} gameState - The current GameContext state.
 * @param {string} screenshot - Data URL of the screenshot.
 * @returns {object} The newly created save object.
 */
export const saveGame = (name, gameState, screenshot, options = {}) => {
  try {
    const saves = getSaves();

    const charactersCount = gameState.characters ? gameState.characters.length : 0;
    const playerCharactersCount = getMapSize(gameState.playerCharacters);
    const gameMode = getGameMode(gameState);
    const gauntletInfo = gameMode === 'gauntlet'
      ? getGauntletInfo(gameState, options.gauntletContextState)
      : null;
    const adventureInfo = gameMode === 'adventure' ? getAdventureInfo(gameState) : null;
    
    const metadata = {
      id: generateId(),
      name: name || `Save ${new Date().toLocaleString()}`,
      schemaVersion: SAVE_SCHEMA_VERSION,
      gameMode,
      gameModeLabel: getModeLabel(gameMode),
      timestamp: Date.now(),
      dateString: new Date().toLocaleString(),
      screenshot: screenshot, // Base64 Data URL
      characterCount: charactersCount + playerCharactersCount,
      mapName: gameMode === 'gauntlet' ? null : gameState.selectedMap,
      playTime: 0, // Placeholder, tracking play time would require a separate timer
      isGauntletMode: gameMode === 'gauntlet',
      isAdventureMode: gameMode === 'adventure',
      isDemoMode: gameMode === 'vtt',
      gauntletInfo,
      adventureInfo
    };

    const serializedState = serializeState(buildSanitizedState(gameState, options));
    const modeData = buildModeData(options);

    const newSave = {
      metadata,
      data: serializedState,
      modeData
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
    const rawState = saveObject.data || {};
    return normalizeLoadedState(deserializeState(rawState));
  } catch (error) {
    console.error('Failed to prepare load state:', error);
    throw error;
  }
};

export const prepareModeLoadData = (saveObject) => {
  try {
    const modeData = saveObject.modeData ? deserializeState(saveObject.modeData) : {};
    return {
      ...modeData,
      metadata: saveObject.metadata || {}
    };
  } catch (error) {
    console.error('Failed to prepare mode load data:', error);
    return { metadata: saveObject.metadata || {} };
  }
};
