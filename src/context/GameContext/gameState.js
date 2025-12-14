/**
 * Game State Definitions and Initialization
 * Contains default state, initial state loading from localStorage, and notification helpers
 */

import { initialCharactersData, initialEnemyData } from '../../config/characters';
import { getCoopHeroes } from '../../config/coopHeroes';
import { createSampleFighter, migrateCharacterV1toV2 } from '../../models/PlayerCharacter';

// Notification helpers for bonus application
export const bonusApplied = (source, description) => {
  console.log(`[BONUS] ${source}: ${description}`);
  // In a real implementation, this would show a toast notification
};

export const bonusError = (source, error) => {
  console.error(`[BONUS ERROR] ${source}: ${error}`);
  // In a real implementation, this would show an error toast
};

// Default state definition
export const defaultState = {
  characters: initialCharactersData,
  enemies: initialEnemyData,
  selectedChar: null,
  highlightedEntity: null,
  combatState: 'inactive',
  turnOrder: [],
  currentTurnIndex: -1,
  actionsTakenThisTurn: 0,
  bonusMovementSquares: 0,
  bonusMovementSquaresUsedThisTurn: 0,
  movementMode: { active: false, characterId: null },
  targetingMode: { 
    active: false, 
    attackType: null, 
    characterId: null, 
    range: 0, 
    aoeSize: 0,
    // Enhanced action data for Phase 2
    actionData: null,        // Full action data (weapon, spell, feature info)
    actionType: null,        // 'WEAPON_ATTACK', 'CAST_SPELL', 'GRAPPLE', etc.
    actionName: null,        // Display name of the action
    actionIcon: null,        // Icon for the action
    damageDice: null,        // Damage dice string (e.g., '1d8+3')
    damageType: null,        // Type of damage (slashing, fire, etc.)
    attackBonus: null,       // Attack bonus for display
    spellLevel: null,        // Spell level if casting a spell
    hoveredTargetId: null,   // Currently hovered target for highlighting
    validTargets: []         // Array of valid target IDs within range
  },
  interactionMode: { active: false, characterId: null, range: 0 },
  gridSize: 55,
  gridOffsetX: 0,
  gridOffsetY: 0,
  mapDimensions: { width: null, height: null }, // Will be calculated dynamically based on canvas size
  pendingRaceApplication: null, // For storing race application pending choices
  pendingBackgroundApplication: null, // For storing background application pending choices
  pendingClassApplication: null, // For storing class application pending choices
  pendingFeatApplication: null, // For storing feat application pending choices
  editMode: false, // PC Sheet Edit Mode (Phase 1)
  // Flexible grid configuration - initialized with default canvas-based values
  gridConfiguration: {
    gridColumns: Math.floor(window.innerWidth / 60),  // Default based on canvas size
    gridRows: Math.floor(window.innerHeight / 60),    // Default based on canvas size
    gridCellSize: 60,          // Pixels per grid cell on canvas
    gridOffsetX: 0,            // Horizontal centering offset
    gridOffsetY: 0,            // Vertical centering offset
    mapPixelWidth: null,       // Will be set from map data
    mapPixelHeight: null,      // Will be set from map data
    mapGridSize: 55,           // Original map's grid size in pixels
    scaleFactorX: 1.0,         // X-axis scale factor
    scaleFactorY: 1.0,         // Y-axis scale factor
    gridMode: 'auto',          // 'custom' | 'auto' | 'legacy' | 'pixel-accurate'
    wallMode: 'pixel',         // 'pixel' | 'grid-snap'
    legacyMode: false          // When true, forces 36x20 grid
  },
  visibleCells: new Set(),
  visionPolygons: [],
  visionSystem: 'shadowcast',
  mapWalls: [],
  doors: [],
  mapDataDimensions: null,
  mapDataLoaded: false,
  sightBlockingGrid: new Map(),
  exploredCells: new Set(),
  selectedMap: 'map1_vid',
  customJsonWallData: null,
  customWalls: [], // User-drawn walls for wall drawing mode
  // Floor items - items dropped on the map that can be picked up
  floorItems: [], // Array of { id, name, icon, gridX, gridY, data, droppedBy, timestamp }
  wallDrawingMode: {
    active: false,
    wallType: 'movement', // 'movement' | 'sight' | 'door'
    drawMode: 'line', // 'free' | 'line' | 'rectangle' | 'circle'
    currentWall: null, // Wall being drawn
    tempWalls: [], // Temporary walls before confirmation
    gridSnap: true, // Grid snapping enabled
    selectedWall: null, // Currently selected wall for editing
    history: [], // Undo stack
    historyIndex: -1, // Current position in history
    selectionEnabled: true, // Toggle for wall selection while drawing
    debugModeEnabled: false, // Master toggle for debug/zone features
    activeZoneMode: null, // 'noTouch' | 'monsterSpawn' | 'playerSpawn' | 'specialA' | 'specialB'
    currentZone: null, // Zone being drawn
    zoneDrawMode: 'rectangle', // 'rectangle' | 'circle' | 'polygon'
  },
  // Map zones for spawn areas and no-touch regions
  mapZones: {
    noTouchZones: [], // Zones that block touch input and vision
    monsterSpawnZones: [], // Red zones where monsters can spawn
    playerSpawnZones: [], // Green zones where players can spawn
    specialSpawnA: [], // Orange special spawn zones
    specialSpawnB: [], // Yellow special spawn zones
    selectedZone: null, // Currently selected zone for editing
  },
  wallDetectionState: {
    active: false, // Is wall detection panel active
    detectedWalls: [], // Temporary detected walls (before confirmation)
    wallStatuses: {}, // { wallId: 'pending' | 'accepted' | 'rejected' }
    isProcessing: false, // Detection in progress
    opencvReady: false, // OpenCV.js loaded and ready
    // Detection parameters (user-adjustable via sliders)
    sensitivity: 60, // 0-100, higher = more edges detected
    minLineLength: 50, // Minimum line length in pixels
    lineGap: 15, // Maximum gap between line segments to merge
    contrastBoost: 'medium', // 'low' | 'medium' | 'high'
    // Preview
    edgePreviewUrl: null, // Base64 data URL of edge detection preview
    showEdgePreview: false
  },
  hudPositions: {},
  hudFlipped: {},
  hudSettings: {}, // { 'corner': { assignedCharacterId, color, etc } }
  gauntletHudSettings: {}, // { 'corner': { fontSize, colorTint, diceMode, diceColor, assignedCharacterId } }
  menuOpen: false,
  menuOrientation: 0,
  showMusicWidget: false,
  dummyTokenMode: false,
  dummyTokens: [],
  dummyTokenConfig: {
    maxTokens: 6,
    colors: ['#00FFFF', '#FF00FF', '#FFA500', '#00FF00', '#FDF500', '#D1C5C0'],
    priorities: [1, 2, 3, 4, 5, 6],
    enabledColors: [true, true, true, true, false, false]
  },
  rightPanel: {
    isOpen: false,
    activeSection: null,
    chatLogs: [],
    diceRolls: [],
    combatants: [],
    currentTurn: 0,
    round: 1,
    combatActive: false
  },
  // Character sheet system state
  characterSheets: new Map(), // Map<instanceId, { position: {x, y}, minimized: boolean, zIndex: number }>
  entityTemplates: new Map(), // Map<templateId, EntityTemplate>
  entityInstances: new Map(), // Map<instanceId, EntityInstance>
  // Player Character system state
  playerCharacters: new Map(), // Map<characterId, PlayerCharacter>
  activeCharacterId: null,     // Currently selected PC
  pcSheets: new Map(),         // Map<characterId, { position: {x, y}, minimized: boolean, zIndex: number }>
  maxWindowZIndex: 10000,      // Global maximum z-index for all windows (PC sheets, compendium, etc.)
  // Spell Casting system state (Phase 7)
  spellCastingState: {
    active: false,
    casterId: null,
    caster: null,
    spell: null,
    spellLevel: null,
    casterStats: null,
    targetingMode: null
  },
  // Dice system state (3D physics-based dice rolling)
  diceState: {
    active: false,        // Is the dice box currently visible?
    notation: null,       // Dice notation to roll (e.g., '2d12+3')
    autoRoll: false,      // Auto-roll when shown
    onComplete: null,     // Callback for roll completion
    result: null,         // Last roll result
    rollTrigger: 0,       // Counter to trigger new rolls with same notation
    // Enhanced dice state for Gauntlet mode
    position: 'center',   // 'center' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'
    rollerId: null,       // Character ID of the roller (null for monsters/NPCs)
    rollerName: null,     // Name of the character rolling
    rollerToken: null,    // Token image path
    rollType: null,       // 'skill' | 'attack' | 'save' | 'damage' | 'initiative' | etc.
    rollLabel: null,      // Human-readable label (e.g., "Acrobatics Check")
    modifier: 0,          // Bonus modifier to add to roll
    diceColor: null,      // Dice color override (hex color)
    showPopup: false,     // Show result popup after rolling
    popupDuration: 3000,  // Duration to show popup (ms)
  },
  // Turn notification state (for displaying turn announcements)
  turnNotification: {
    visible: false,       // Is turn notification visible?
    entity: null,         // Current turn entity (player or monster)
    actionText: null,     // Monster action description (for monster turns)
    isPlayerTurn: false,  // Is it a player's turn?
    rollInfo: null,       // Optional roll info { label, rolls, modifier, total, isCrit, isFumble }
    duration: 4000,       // Auto-dismiss duration in ms
  },
  settings: {
    musicVolume: 0.5,
    sfxVolume: 1.0,
    diceVolume: 1.0, // Separate volume control for dice sounds
    gridTransparency: 0.6,
    gridColor: '#000000', // Default black grid
    physicalGridSize: null, // Screen size in inches (null = use default gridSize)
    hudTransparency: 0.0,
    movementMode: 'drag',
    fogOfWarEnabled: false,
    diceSoundEnabled: true,
    use3DDice: false, // Enable 3D physics-based dice rolling
    diceScale: 6, // Scale factor for 3D dice (1-10)
    diceTraySize: 400, // Dice tray container size in pixels (200-800)
    enableTouchKeyboard: false, // Enable global touch keyboard for text input
    enableTouchGestures: true, // Enable advanced touch gestures
    touchSensitivity: 1.0, // Touch sensitivity multiplier (0.5-2.0)
    touchFeedbackEnabled: true, // Enable touch feedback animations
    hapticFeedbackEnabled: false, // Enable haptic feedback (vibration) - DEFAULT: OFF
    hapticIntensity: 0.7, // Haptic feedback intensity (0.1-1.0)
    showFPS: false,
    visionSystem: 'shadowcast',
    showMapWalls: false,
    showGrid: true, // Show/hide grid lines
    hudScale: 1.0,
    uiScale: 1.0,
    doorIconScale: 1.0,
    showLegalMoves: false,
    visionUpdateMode: 'on_drop',
    fogExplorationMode: 'reset', // 'visible' = stay visible, 'reset' = return to dark, 'dim' = dimmed
    fogDimmedOpacity: 70, // 10-100, controls dimmed fog opacity
    showPlayerHUDs: true, // Show/hide player character HUDs
    dragRulerEnabled: true,
    dragRulerStyle: 'tint',
    dragRulerDistanceDisplay: 'both',
    dragRulerUnit: 'feet',
    moveConfirmationMode: 'auto',
    initiativeBarOrientation: 'fixed',
    hitEffect: 'pushback',
    anime4KMode: null,
    // Token ring display settings
    enemyRingDisplay: 'red', // 'red', 'colored', 'none'
    playerRingDisplay: 'colored', // 'colored', 'none'
    linkVision: true, // Link vision between all character tokens and dummy tokens
    // Touch gesture customization
    gestureDoubleTapEnabled: true, // Enable double-tap gestures
    gestureLongPressEnabled: true, // Enable long-press gestures
    gestureSwipeEnabled: true, // Enable swipe gestures
    gesturePinchEnabled: true, // Enable pinch gestures
    gestureRotateEnabled: false, // Enable rotate gestures (experimental)
    // Performance optimization settings
    touchPerformanceMode: 'balanced', // 'performance', 'balanced', 'quality'
    touchDebounceDelay: 16, // ms (16ms = 1 frame at 60fps)
    touchThrottleRate: 60, // max events per second
    enableTouchPrediction: true, // Predict touch end positions for smoother movement
    enableTouchSmoothing: true // Smooth touch input for better precision
  },
  // Shared music player state
  musicPlayerState: {
    currentTrackIndex: 0,
    shuffledTracks: [],
    isPlaying: false,
    currentFolder: 'All',
    audioRef: null
  },
  demoModeActive: false, // Demo Adventure Mode
  gauntletModeActive: false, // Drow Gauntlet Mode
  gauntletState: { // Added for Gauntlet Mode state
      favor: 0,
      goals: {}, // characterId: { goalId, progress, completed }
      activeSponsors: [],
      wave: 1,
      sponsorTokens: 0,
      step: 'intro', // intro, selection, story_intro, tutorial_fight, hub, active
      winStreak: 0,
      lastWaveStats: {}, // characterId: { kills, criticalHits, timesDown }
      factionStandings: {}, // factionId: standing (0-100)
      restEvents: {} // characterId: [{ type, ... }]
  },
  // Per-character crowd favor for Gauntlet Mode
  crowdFavor: {}, // characterId: { current, starting, history: [], combatStats: {} }
  // Action economy per turn
  turnState: {
    characterId: null,
    actionUsed: false,
    bonusActionUsed: false,
    reactionUsed: false,
    movementUsed: 0,
    movementMax: 30,
    freeObjectInteraction: false
  },
  // Showboat system state
  showboatState: {
    panelOpen: false,
    selectedOption: null,
    availableOptions: [],
    lastShowboatRound: -1,
    pendingRoll: null, // { option, characterId }
    lastResult: null // Last showboat result for display
  },
  // Contest system state (Phase 3: Opposing Checks)
  contestState: {
    active: false,
    contestType: null, // 'grapple', 'shove', 'hide_vs_search', etc.
    initiatorId: null,
    defenderId: null,
    awaitingDefenderChoice: false, // True when defender needs to choose skill
    defenderSkillOptions: [], // ['athletics', 'acrobatics']
    defenderSkillChoice: null,
    pendingResult: null,
    lastResult: null,
    error: null
  },
  // Saving throw state (Phase 3)
  savingThrowState: {
    lastResult: null,
    characterId: null,
    ability: null,
    dc: null
  },
  // Skill check state (Phase 3)
  skillCheckState: {
    lastResult: null,
    characterId: null,
    skill: null,
    dc: null
  },
  // Ability check state (Phase 3)
  abilityCheckState: {
    lastResult: null,
    characterId: null,
    ability: null,
    dc: null
  },
  // Combat log for tracking events (used by showboat context)
  combatLog: [],
  pendingMovement: null,
  // Pending action for confirmation (attacks, spells, etc.)
  pendingAction: null, // { type, actionData, actorId, actorName, targetId, targetName, isFriendlyFire, timestamp }
  // Action result popup (shows on both top and bottom of screen)
  actionResultPopup: null, // { actorName, actionName, roll, result, damage, damageType, success, isCrit, isFumble, timestamp }
  // Concentration tracking for spells (Phase 4)
  concentratingCharacters: {}, // { characterId: { spellName, spellId, duration, startedRound, startedTurn } }
  pendingConcentrationCheck: null, // { characterId, spellName, damage, dc, timestamp }
  currentDiceRoll: null,
  battlemapRotation: 0,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  mouseX: 0,
  mouseY: 0,
  showMovementGrid: false,
  zoomScale: 1.0,
  panOffsetX: 0,
  panOffsetY: 0,
  // Coordinate transformation functions (will be set during map loading)
  mapPixelToGridCell: null,
  gridCellToMapPixel: null,
  gridCellToCanvasPixel: null,
  canvasPixelToGridCell: null,
  mapPixelToCanvasPixel: null
};

// Load saved settings and merge with defaults
export const getInitialState = () => {
  const savedSettings = localStorage.getItem('neonStrikersSettings');
  const savedMap = localStorage.getItem('neonStrikersMap');
  const savedVisionSystem = localStorage.getItem('neonStrikersVisionSystem');
  const savedHudPositions = localStorage.getItem('neonStrikersHudPositions');
  const savedHudFlipped = localStorage.getItem('neonStrikersHudFlipped');
  const savedBattlemapRotation = localStorage.getItem('neonStrikersBattlemapRotation');
  const savedDummyTokenConfig = localStorage.getItem('neonStrikersDummyTokenConfig');
  const savedRightPanel = localStorage.getItem('neonStrikersRightPanel');
  const savedPlayerCharacters = localStorage.getItem('dnd5e_player_characters');
  const savedPCSheets = localStorage.getItem('dnd5e_pc_sheets');
  const savedGridSize = localStorage.getItem('neonStrikersGridSize');

  // Load player characters from localStorage or create a sample fighter
  let playerCharacters = new Map();
  
  if (savedPlayerCharacters) {
    try {
      const parsed = JSON.parse(savedPlayerCharacters);
      
      // Migrate characters to V2 format
      const migratedPCs = parsed.map(([id, character]) => {
        const migrated = migrateCharacterV1toV2(character);
        return [id, migrated];
      });
      playerCharacters = new Map(migratedPCs);
    } catch (e) {
      console.error('Failed to parse saved player characters:', e);
    }
  }

  // Check if Co-op Heroes are already loaded
  const hasCoopHeroes = Array.from(playerCharacters.values()).some(pc => pc.folder === 'Co-op Heroes');
  
  // If no PCs exist, or if specifically the Co-op Heroes are missing, flag them for async loading
  // Note: We only auto-add Co-op Heroes if the roster is completely empty to avoid duplicates on every reload
  // But per request "generate some characters", we will treat them as the default starter set now instead of sample fighter
  if (playerCharacters.size === 0) {
    console.log('[DEBUG] No saved characters found, will load Co-op Heroes asynchronously');
    // Mark that we need to load Co-op Heroes (will be handled in provider)
    playerCharacters.set('__NEEDS_COOP_HEROES__', { loading: true });
  } else if (!hasCoopHeroes) {
    // Optional: Force inject them if missing?
    // The user asked "The characters can be stored in the character tab under their own tab".
    // It is safer to add them if they are not there, provided we don't duplicate.
    // However, if the user deleted them, we shouldn't force them back every refresh unless we have a separate flag.
    // For now, we will stick to: Only if roster is empty OR if we assume this is a "first run" with this new feature.

    console.log('[DEBUG] Saved characters exist but no Co-op Heroes found, will load them asynchronously');
    // Mark that we need to load Co-op Heroes (will be handled in provider)
    playerCharacters.set('__NEEDS_COOP_HEROES__', { loading: true });
  }

  return {
    ...defaultState,
    settings: savedSettings ? { ...defaultState.settings, ...JSON.parse(savedSettings) } : defaultState.settings,
    selectedMap: savedMap || defaultState.selectedMap,
    visionSystem: savedVisionSystem || defaultState.visionSystem,
    hudPositions: savedHudPositions ? JSON.parse(savedHudPositions) : defaultState.hudPositions,
    hudFlipped: savedHudFlipped ? JSON.parse(savedHudFlipped) : defaultState.hudFlipped,
    battlemapRotation: savedBattlemapRotation ? parseInt(savedBattlemapRotation) : defaultState.battlemapRotation,
    dummyTokenConfig: savedDummyTokenConfig ? JSON.parse(savedDummyTokenConfig) : defaultState.dummyTokenConfig,
    rightPanel: savedRightPanel ? JSON.parse(savedRightPanel) : defaultState.rightPanel,
    gridSize: savedGridSize ? parseInt(savedGridSize) : defaultState.gridSize,
    playerCharacters: playerCharacters,
    pcSheets: (() => {
      if (!savedPCSheets) return new Map();
      try {
        const parsed = JSON.parse(savedPCSheets);
        // Filter out any invalid entries (null keys, etc.)
        const filtered = parsed.filter(([key]) => key != null);
        return new Map(filtered);
      } catch (e) {
        console.error('Failed to parse saved PC sheets:', e);
        return new Map();
      }
    })()
  };
};

// Create initial state with error handling
export const createInitialState = () => {
  try {
    return getInitialState();
  } catch (error) {
    console.error('Error initializing game state:', error);
    console.error('Stack trace:', error.stack);
    
    // Return a minimal safe state if initialization fails
    return {
      ...defaultState,
      playerCharacters: new Map(),
      pcSheets: new Map(),
      characterSheets: new Map(),
      entityTemplates: new Map(),
      entityInstances: new Map()
    };
  }
};
