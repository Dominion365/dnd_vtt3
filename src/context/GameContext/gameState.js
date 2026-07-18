/**
 * Game State Definitions and Initialization
 * Contains default state, initial state loading from localStorage, and notification helpers
 */

import { initialCharactersData, initialEnemyData } from '../../config/characters';
import { getCoopHeroes } from '../../config/coopHeroes';
import { createSampleFighter, migrateCharacterV1toV2 } from '../../models/PlayerCharacter';
import { deserializeState } from '../../utils/stateSerializer';

export const LIVE_SESSION_SNAPSHOT_KEY = 'frameQuestLiveSessionSnapshot';
export const LIVE_SESSION_SNAPSHOT_VERSION = 1;
const LIVE_SESSION_SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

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
  // Item caches group items at the same grid position
  floorItemCaches: [], // Array of { id, name, gridX, gridY, hidden, skillCheck: { skill, dc } | null, items: [{ id, name, icon, data, weight, hidden, droppedBy, timestamp }], timestamp }
  floorItems: [], // DEPRECATED — kept for migration/backward compat; prefer floorItemCaches
  pendingFloorItemPickup: null, // { cacheId, itemId, characterId, item, gridX, gridY, timestamp } - for confirmation timeout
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
    buildingEntryZones: [], // Building entry zones for map morphing (Levels panel)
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
  // Building entry / Levels system (map morphing)
  levelsPanel: {
    active: false, // Is levels panel open
    drawMode: null, // 'zone' | 'morphRegion' | null
    currentZone: null, // Zone being drawn
    currentMorphRegion: null, // Morph region being drawn
    pendingZones: [], // Multiple trigger zones for a single morph zone
    pendingMorphRegion: null, // The morph region for the current drafting
    selectedPendingZoneIndex: -1, // -1 for none, index for trigger zone, -2 for morph region
    selectedZoneId: null, // Selected zone for editing
    shapeMode: 'rectangle', // 'rectangle' | 'polygon'
    history: [], // Undo stack for pending zones/regions
    historyIndex: -1, // Current position in history
  },
  activeMorphedRegions: {}, // { zoneId: { mapUrl, regionBounds, activeTokenIds: [], opacity: 1.0, isTransitioning: false } }
  mapLayerCache: {}, // { mapUrl: HTMLImageElement } - Cache preloaded map images
  hudPositions: {},
  hudFlipped: {},
  hudSettings: {}, // { 'corner': { assignedCharacterId, color, etc } }
  gauntletHudSettings: {}, // { 'corner': { fontSize, colorTint, diceMode, diceColor, assignedCharacterId } }
  menuOpen: false,
  menuOrientation: 0,
  showMusicWidget: false,
  showImportDialog: false,
  dummyTokenMode: false,
  dummyTokens: [],
  dummyTokenConfig: {
    maxTokens: 6,
    colors: ['#00FFFF', '#FF00FF', '#FFA500', '#00FF00', '#FDF500', '#D1C5C0'],
    priorities: [1, 2, 3, 4, 5, 6],
    enabledColors: [true, true, true, true, false, false],
    visionRadii: [15, 15, 15, 15, 15, 15],              // Per-token vision radius (grid units)
    boundEntities: [null, null, null, null, null, null],  // entityId bound to each slot
    persistOnRelease: true,                               // Don't deactivate on touch/mouse release
    activationDelay: 0,                                   // ms before activation starts (0 = instant)
    deactivationDelay: 1500,                              // ms before deactivation animation begins
    activationDuration: 500,                              // ms for activation animation
    deactivationDuration: 500,                            // ms for deactivation animation
    maxVisionRadius: 15                                   // Global max vision radius
  },
  pendingAIMoves: {}, // { dummyTokenId: { path: [{gridX, gridY}], endX, endY, entityId, confirmed: false, timestamp } }
  sharedImages: [],
  sharedImageHistory: [], // { id, url, timestamp, name? } — in-memory handout log, newest first
  pendingImageDrop: null, // { dataUrl, name, mapPath? } awaiting GM choice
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
    targetingMode: null,
    selectedTargets: []
  },
  lastSpellCast: null,
  spellCharge: null,
  pendingHitEffect: null,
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
    diceRollLocation: 'inward', // 'hud' | 'inward' | 'center'
    rollerId: null,       // Character ID of the roller (null for monsters/NPCs)
    rollerName: null,     // Name of the character rolling
    rollerToken: null,    // Token image path
    rollType: null,       // 'skill' | 'attack' | 'save' | 'damage' | 'initiative' | etc.
    rollLabel: null,      // Human-readable label (e.g., "Acrobatics Check")
      modifier: 0,          // Bonus modifier to add to roll
      diceColor: null,      // Dice color override (hex color)
      diceTextColor: null,  // 3D dice numeral color override (hex color)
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
    popupTransparency: 0.0, // Transparency for action/damage popups (0 = opaque, 1 = invisible)
    movementMode: 'drag',
    fogOfWarEnabled: false,
    diceSoundEnabled: true,
    use3DDice: false, // Enable 3D physics-based dice rolling
      diceScale: 6, // Scale factor for 3D dice (2-35)
    diceTraySize: 400, // Dice tray container size in pixels (200-800)
    enableTouchKeyboard: null, // Enable global touch keyboard for text input (null = Auto)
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
    uiScale: 1,
    doorIconScale: 1,
    showLegalMoves: true,
    suggestMonsterActions: false,
    visionUpdateMode: 'realtime',
    fogExplorationMode: 'dim', // 'visible' = stay visible, 'reset' = return to dark, 'dim' = dimmed
    fogDimmedOpacity: 70, // 10-100, controls dimmed fog opacity
    showPlayerHUDs: true, // Show/hide player character HUDs
    dragRulerEnabled: true,
    dragRulerStyle: 'tint',
    dragRulerDistanceDisplay: 'both',
    dragRulerUnit: 'feet',
    moveConfirmationMode: 'auto',
    initiativeBarOrientation: 'fixed',
    initiativeTrackerPosition: 'right-center',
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
    enableTouchSmoothing: true, // Smooth touch input for better precision
    tokenLongPressMenuEnabled: true, // Enable context menu on token long-press
    tokenLongPressDuration: 2000, // Duration for long-press in ms (1-5s)
    touchKeyboardPositionMode: 'auto', // 'auto', 'top', 'bottom'
    playerDragStyle: 'classic', // 'classic', 'lift', 'spring'
    npcAnimationStyle: 'slide' // 'slide', 'hop', 'teleport', 'stalking'
  },
  // Monster Suggestions GM feature
  monsterSuggestionState: {
    active: false,
    enemyId: null,
    suggestions: [],
    hoveredSuggestionIndex: null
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
  adventureModeActive: false, // General Adventure Mode
  factionWarsModeActive: false, // Calimport Faction Wars Mode
  activeProposal: null, // Active building proposal for Stronghold system
  adventureState: {
    step: 'intro', // intro, selection, active
  },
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
    restEvents: {}, // characterId: [{ type, ... }]
    // Mission system state
    missionState: {
      // Personal missions per character
      personalMissions: {}, // { [characterId]: { selectedMissionId, factionId, status, progress: { current, target }, lockedIn } }
      // Group mission (shared by party)
      groupMission: null, // { selectedMissionId, factionId, status, progress, lockedIn }
      // Pending vote for group mission
      pendingGroupVote: null, // { missionId, factionId, proposerId, proposerName, votes: {}, timestamp, expiresAt }
      // Combat tracking for mission progress
      combatTracking: {
        killsByCharacter: {}, // characterId: number
        damageByCharacter: {}, // characterId: number
        damageTakenByCharacter: {}, // characterId: number
        criticalHitsByCharacter: {}, // characterId: number
        missedAttacksByCharacter: {}, // characterId: number
        spellsCastByCharacter: {}, // characterId: number
        spellKillsByCharacter: {}, // characterId: number
        healingByCharacter: {}, // characterId: number
        conditionsAppliedByCharacter: {}, // characterId: number
        showboatSuccessByCharacter: {}, // characterId: number
        timesHiddenByCharacter: {}, // characterId: number
        hiddenKillsByCharacter: {}, // characterId: number
        itemsLootedByCharacter: {}, // characterId: number
        firstKillerId: null, // characterId of first killer
        partyKills: 0, // total party kills
        roundNumber: 1,
        anyAllyDowned: false, // true if any ally went to 0 HP
        leveledSpellsCast: 0 // for no_leveled_spells mission
      }
    }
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
  // Opportunity Attack queue system (for handling multiple potential attackers)
  opportunityAttackQueue: {
    pendingAttackers: [],      // Array of { attackerId, attackerData }
    currentAttacker: null,     // Current attacker being processed  
    resolvedAttackers: [],     // Attacker IDs that have resolved/declined for this movement
    movingEntityId: null,      // ID of the entity trying to move
    movingEntityData: null,    // Full data of the moving entity
    targetDestination: null,   // { gridX, gridY } where they're trying to go
    originalPath: [],          // Full movement path
    active: false              // Whether OA queue is currently being processed
  },
  // Legacy pendingOpportunityAttack (kept for backward compatibility)
  pendingOpportunityAttack: null,
  // Track reactions used this round per entity (resets at start of each entity's turn)
  reactionsUsedThisRound: {}, // { [entityId]: boolean }
  // Pending action for confirmation (attacks, spells, etc.)
  pendingAction: null, // { type, actionData, actorId, actorName, targetId, targetName, isFriendlyFire, timestamp }
  // Action result popup (shows on both top and bottom of screen)
  actionResultPopup: null, // { actorName, actionName, roll, result, damage, damageType, success, isCrit, isFumble, timestamp }
  // Concentration tracking for spells (Phase 4)
  concentratingCharacters: {}, // { characterId: { spellName, spellId, duration, startedRound, startedTurn } }
  pendingConcentrationCheck: null, // { characterId, spellName, damage, dc, timestamp }
  pendingDeathSave: null, // { characterId, timestamp } - triggers when PC drops to 0 HP
  // Active spell effects (buffs/debuffs) tracking (Phase 7 - Spell Effects)
  activeEffects: {}, // { entityId: [{ id, spellName, casterId, effectType, bonuses, conditions, expiresRound, concentration }] }
  // Dominated creature control state (Charm/Dominate system)
  dominatedCreatureState: {
    active: false,                    // Is the dominated creature popup open?
    creatureId: null,                // ID of the dominated creature
    controllerId: null,               // ID of the player controlling the creature
    controllerName: null,             // Name of the controller for display
    awaitingPlayerAction: false,      // Waiting for player to choose action
    selectedAction: null,             // Selected attack action
    selectedTarget: null,             // Selected target
    movementRemaining: 0,             // Movement remaining this turn
    hasActed: false,                  // Has the creature taken an action this turn
    hasMoved: false                   // Has the creature moved this turn
  },
  // Map of dominated creatures: { creatureId: { controllerId, controllerName, charmerId, spellName, spellId, startRound } }
  dominatedCreatures: {},
  // Shapeshift system state (Wild Shape, Polymorph, etc.)
  shapeshiftStates: {}, // { characterId: { characterId, transformType, originalStats, transformedForm, startTime, duration, concentration, casterId } }
  shapeshiftUIState: {
    active: false,
    characterId: null,
    transformType: null, // 'wildShape', 'polymorph', 'truePolymorph'
    spellLevel: null,
    casterLevel: null,
    druidLevel: null,
    isCircleOfMoon: false
  },
  // Summoned creatures system state
  summonedCreatures: {}, // { summonId: { id, name, isSummon, summonerId, summonerName, controllerColor, spellName, concentration, gridX, gridY, hp, maxHp, ac, ... } }
  summonUIState: {
    active: false,
    spellName: null,
    casterId: null,
    casterLevel: null,
    spellLevel: null,
    step: 'select', // 'select', 'place', 'confirm'
    selectedOption: null,
    selectedCreature: null,
    placementMode: false
  },
  currentDiceRoll: null,
  // Attack animation state (for weapon/melee animations)
  activeAttackAnimation: {
    active: false,
    attackType: null, // 'melee', 'ranged', 'bite', 'claw', etc.
    attacker: null,
    target: null,
    timestamp: null
  },
  // Hit animation state (for damage effects on targets)
  activeHitAnimation: {
    active: false,
    targetId: null,
    targetPosition: null,
    hitType: null, // 'damage', 'heal', 'crit'
    damage: 0,
    damageType: null,
    timestamp: null
  },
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
  mapPixelToCanvasPixel: null,

  // Network state for multiplayer
  networkState: {
    connected: false,
    connecting: false,
    playerId: null,
    role: null, // 'observer', 'player', 'gamemaster'
    roomCode: null,
    roomPassword: null,
    isHost: false,
    players: [], // Array of { id, name, role }
    hostId: null,
    serverUrl: 'ws://localhost:8080',
    connectionError: null,
    lastPing: null,
    serverPlayers: [],
    tunnel: {
      status: 'closed',
      url: null,
      wsUrl: null,
      error: null
    }
  },

  // Role-based permissions (updated when role changes)
    // Remote drag state - tracks tokens being dragged by other players
    remoteDragState: {},
    // Timestamp trigger for fog of war recalculation after remote changes
    fogRecalcTrigger: 0,

    networkPermissions: {
    canViewMap: true,
    canViewTokens: true,
    canViewHealth: true,
    canMoveTokens: true,
    canSpawnMonsters: false,
    canControlCombat: false,
    canSeeExactHP: false,
    canOverrideFog: false
  },

  // Weather effects state - supports multiple simultaneous effects
  weatherEffects: {
    rain: { enabled: false, intensity: 0.5, scale: 1.0, perspective: 'side-view' },
    snow: { enabled: false, intensity: 0.5, scale: 1.0, perspective: 'side-view' },
    dust: { enabled: false, intensity: 0.5, scale: 1.0 },
    clouds: { enabled: false, intensity: 0.7, scale: 1.0 },
    fog: { enabled: false, intensity: 0.4, scale: 1.0 },
    leaves: { enabled: false, intensity: 0.5, scale: 1.0 },
    rain_top: { enabled: false, intensity: 0.5, scale: 1.0 },
    embers: { enabled: false, intensity: 0.5, scale: 1.0 },
    birds: { enabled: false, intensity: 0.5, scale: 1.0 },
    bats: { enabled: false, intensity: 0.5, scale: 1.0 },
    crows: { enabled: false, intensity: 0.5, scale: 1.0 },
    eagles: { enabled: false, intensity: 0.5, scale: 1.0 },
    rats: { enabled: false, intensity: 0.5, scale: 1.0 },
    spiders: { enabled: false, intensity: 0.5, scale: 1.0 }
  },

  // Time of day lighting settings
  timeOfDay: {
    preset: 'day',        // 'dawn', 'morning', 'day', 'afternoon', 'dusk', 'evening', 'night', 'midnight'
    customDarkness: 0,    // 0-1 additional darkness overlay
    enabled: true
  },

  // Legacy single-effect state (for backward compatibility)
  weatherEffect: {
    type: 'none',
    intensity: 0
  },
  showWeatherMenu: false,
  savedScenes: [] // Array of { id, name, description, mapPath, mapDataDimensions, mapWalls, doors, gridConfiguration, mapZones, characters, enemies, timestamp }
};

const normalizeRestoredLiveSession = (restoredState) => {
  // Gauntlet fight setup and initiative overlays are component-local state and
  // cannot be resumed safely from the middle after a page reload. Restoring
  // only the global combat flags made the refreshed table appear to have a
  // fight already running. Return to the rest hub instead, while preserving
  // the party, wave, rewards, and other campaign progress.
  const resetGauntletFight = restoredState.gauntletModeActive && (
    restoredState.gauntletState?.step === 'active' ||
    restoredState.combatState === 'active' ||
    restoredState.combatState === 'rolling_initiative'
  );

  return {
  ...defaultState,
  ...restoredState,
  combatState: resetGauntletFight ? 'inactive' : restoredState.combatState,
  turnOrder: resetGauntletFight ? [] : restoredState.turnOrder,
  currentTurnIndex: resetGauntletFight ? -1 : restoredState.currentTurnIndex,
  turnState: resetGauntletFight ? defaultState.turnState : restoredState.turnState,
  enemies: resetGauntletFight ? [] : restoredState.enemies,
  rightPanel: resetGauntletFight ? {
    ...defaultState.rightPanel,
    ...(restoredState.rightPanel || {}),
    combatActive: false,
    combatants: [],
    currentTurn: 0,
    round: 1
  } : restoredState.rightPanel,
  gauntletState: resetGauntletFight ? {
    ...defaultState.gauntletState,
    ...(restoredState.gauntletState || {}),
    step: 'hub',
    spawnLayoutKey: null,
    deployment: {
      ...(restoredState.gauntletState?.deployment || {}),
      active: false,
      moved: {}
    }
  } : restoredState.gauntletState,
  // Browser refresh recovery should bring the table back, not pretend the old
  // websocket/drag/dice callbacks survived the page reload.
  selectedChar: null,
  highlightedEntity: null,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  movementMode: defaultState.movementMode,
  targetingMode: defaultState.targetingMode,
  interactionMode: defaultState.interactionMode,
  pendingMovement: null,
  pendingAction: null,
  spellCastingState: defaultState.spellCastingState,
  lastSpellCast: null,
  spellCharge: null,
  pendingHitEffect: null,
  actionResultPopup: null,
  currentDiceRoll: null,
  diceState: defaultState.diceState,
  activeAttackAnimation: defaultState.activeAttackAnimation,
  activeHitAnimation: defaultState.activeHitAnimation,
  turnNotification: defaultState.turnNotification,
  remoteDragState: {},
  fogRecalcTrigger: 0,
  mapPixelToGridCell: null,
  gridCellToMapPixel: null,
  gridCellToCanvasPixel: null,
  canvasPixelToGridCell: null,
  mapPixelToCanvasPixel: null,
  networkState: {
    ...defaultState.networkState,
    ...(restoredState.networkState || {}),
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
  },
  networkPermissions: defaultState.networkPermissions,
  musicPlayerState: {
    ...(restoredState.musicPlayerState || defaultState.musicPlayerState),
    isPlaying: false,
    audioRef: null
  }
  };
};

const loadLiveSessionSnapshot = () => {
  const savedSnapshot = localStorage.getItem(LIVE_SESSION_SNAPSHOT_KEY);
  if (!savedSnapshot) return null;

  try {
    const parsed = JSON.parse(savedSnapshot);
    const isCurrentVersion = parsed?.version === LIVE_SESSION_SNAPSHOT_VERSION;
    const isFresh = parsed?.savedAt && Date.now() - parsed.savedAt < LIVE_SESSION_SNAPSHOT_MAX_AGE_MS;
    if (!isCurrentVersion || !isFresh || !parsed?.state) return null;

    return normalizeRestoredLiveSession(deserializeState(parsed.state));
  } catch (error) {
    console.error('Failed to restore live session snapshot:', error);
    try {
      localStorage.removeItem(LIVE_SESSION_SNAPSHOT_KEY);
    } catch (removeError) {
      // Ignore localStorage cleanup errors.
    }
    return null;
  }
};

// Load saved settings and merge with defaults
export const getInitialState = () => {
  const liveSessionState = loadLiveSessionSnapshot();
  if (liveSessionState) {
    return liveSessionState;
  }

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
  const savedGridOffsetX = localStorage.getItem('neonStrikersGridOffsetX');
  const savedGridOffsetY = localStorage.getItem('neonStrikersGridOffsetY');
  const savedScenes = localStorage.getItem('neonStrikersSavedScenes');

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

  // Check if Co-op Heroes are already loaded - count them to verify all 11 are present
  const coopHeroCount = Array.from(playerCharacters.values()).filter(pc => pc.folder === 'Co-op Heroes').length;
  const EXPECTED_COOP_HERO_COUNT = 11; // We have 11 co-op hero templates

  // If no PCs exist, or if we don't have all 11 Co-op Heroes, flag them for async loading
  // Only do this once - check if we already have the marker set
  if (playerCharacters.size === 0) {
    // Mark that we need to load Co-op Heroes (will be handled in provider)
    playerCharacters.set('__NEEDS_COOP_HEROES__', { loading: true });
  } else if (coopHeroCount < EXPECTED_COOP_HERO_COUNT && !playerCharacters.has('__NEEDS_COOP_HEROES__')) {
    // Some or all Co-op Heroes are missing - reload them all
    // Only set the marker if it doesn't already exist to prevent infinite loops

    // Remove any existing co-op heroes to avoid duplicates
    const existingCoopHeroIds = [];
    playerCharacters.forEach((pc, id) => {
      if (pc.folder === 'Co-op Heroes') {
        existingCoopHeroIds.push(id);
      }
    });
    existingCoopHeroIds.forEach(id => playerCharacters.delete(id));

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
    rightPanel: savedRightPanel ? {
      ...JSON.parse(savedRightPanel),
      // Clear combatants on reload - they reference tokens that may no longer exist
      combatants: [],
      combatActive: false,
      currentTurn: 0,
      round: 1
    } : defaultState.rightPanel,
    gridSize: savedGridSize ? parseInt(savedGridSize) : defaultState.gridSize,
    gridOffsetX: savedGridOffsetX ? parseFloat(savedGridOffsetX) : defaultState.gridOffsetX,
    gridOffsetY: savedGridOffsetY ? parseFloat(savedGridOffsetY) : defaultState.gridOffsetY,
    gridConfiguration: {
      ...defaultState.gridConfiguration,
      gridCellSize: savedGridSize ? parseInt(savedGridSize) : defaultState.gridConfiguration.gridCellSize,
      gridOffsetX: savedGridOffsetX ? parseFloat(savedGridOffsetX) : defaultState.gridConfiguration.gridOffsetX,
      gridOffsetY: savedGridOffsetY ? parseFloat(savedGridOffsetY) : defaultState.gridConfiguration.gridOffsetY
    },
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
    })(),
    savedScenes: savedScenes ? JSON.parse(savedScenes) : defaultState.savedScenes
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
