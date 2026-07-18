/**
 * UI Reducer - Handles all UI, settings, panel, and window management actions
 */

import { wallBlocksSight } from '../../../utils/mapLoader';
import { calculatePhysicalGridSize } from '../coordinateUtils';

const HUD_CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];

const DEFAULT_PLAYER_HUD_SETTINGS = Object.freeze({
  diceMode: 'digital',
  diceColor: '#9b59b6',
  diceTextColor: '#ffffff',
  diceScale: 6,
  diceRollLocation: 'inward',
  tokenRingSync: true
});

const withDefaultPlayerHudSettings = (settings = {}) => ({
  ...DEFAULT_PLAYER_HUD_SETTINGS,
  ...settings
});

const normalizeHudCorner = (corner) => ({
  'top-left': 'topLeft',
  'top-right': 'topRight',
  'bottom-left': 'bottomLeft',
  'bottom-right': 'bottomRight'
}[corner] || corner);

const findAssignedHudCorner = (settingsByCorner = {}, characterId, currentCorner, playerCharacters) => {
  if (!characterId) return null;

  const assignedCorner = HUD_CORNERS.find((candidateCorner) =>
    candidateCorner !== currentCorner &&
    settingsByCorner[candidateCorner]?.assignedCharacterId === characterId
  );
  if (assignedCorner) return assignedCorner;

  const character = playerCharacters instanceof Map ? playerCharacters.get(characterId) : null;
  const characterCorner = normalizeHudCorner(character?.hudCorner);
  return characterCorner && characterCorner !== currentCorner ? characterCorner : null;
};

const setHudPositionForCharacter = (positions, characterId, position) => {
  if (!characterId) return;
  if (position) {
    positions[characterId] = position;
  } else {
    delete positions[characterId];
  }
};

const applyHudAssignmentSwap = (state, settingsByCorner = {}, corner, settingsForCorner) => {
  const currentCorner = normalizeHudCorner(corner);
  const previousCharacterId = settingsByCorner[currentCorner]?.assignedCharacterId || '';
  const nextCharacterId = settingsForCorner?.assignedCharacterId || '';
  let nextSettingsByCorner = {
    ...settingsByCorner,
    [currentCorner]: settingsForCorner
  };
  let nextHudPositions = state.hudPositions;
  const hudCornerUpdates = {};

  if (nextCharacterId && nextCharacterId !== previousCharacterId) {
    const otherCorner = findAssignedHudCorner(
      settingsByCorner,
      nextCharacterId,
      currentCorner,
      state.playerCharacters
    );

    hudCornerUpdates[nextCharacterId] = currentCorner;

    if (otherCorner) {
      nextSettingsByCorner = {
        ...nextSettingsByCorner,
        [otherCorner]: {
          ...settingsByCorner[otherCorner],
          assignedCharacterId: previousCharacterId
        }
      };

      if (previousCharacterId) {
        hudCornerUpdates[previousCharacterId] = otherCorner;
      }

      const currentSlotPosition = state.hudPositions?.[previousCharacterId];
      const otherSlotPosition = state.hudPositions?.[nextCharacterId];
      nextHudPositions = { ...(state.hudPositions || {}) };
      setHudPositionForCharacter(nextHudPositions, nextCharacterId, currentSlotPosition);
      setHudPositionForCharacter(nextHudPositions, previousCharacterId, otherSlotPosition);
    }
  }

  const hasHudCornerUpdates = Object.keys(hudCornerUpdates).length > 0;
  const nextPlayerCharacters = hasHudCornerUpdates && state.playerCharacters instanceof Map
    ? new Map(Array.from(state.playerCharacters.entries()).map(([id, character]) => [
        id,
        hudCornerUpdates[id]
          ? { ...character, hudCorner: hudCornerUpdates[id], updatedAt: Date.now() }
          : character
      ]))
    : state.playerCharacters;
  const nextCharacters = hasHudCornerUpdates && Array.isArray(state.characters)
    ? state.characters.map((character) => hudCornerUpdates[character.id]
        ? { ...character, hudCorner: hudCornerUpdates[character.id] }
        : character)
    : state.characters;

  return {
    settingsByCorner: nextSettingsByCorner,
    hudPositions: nextHudPositions,
    playerCharacters: nextPlayerCharacters,
    characters: nextCharacters
  };
};

const repairDuplicateHudAssignments = (state) => {
  const storedSettingsByCorner = state.gauntletHudSettings || {};
  let changed = false;
  const settingsByCorner = HUD_CORNERS.reduce((settings, corner) => {
    const storedCornerSettings = storedSettingsByCorner[corner] || {};
    const repairedCornerSettings = withDefaultPlayerHudSettings(storedCornerSettings);
    if (
      storedCornerSettings.diceMode === undefined ||
      storedCornerSettings.diceColor === undefined ||
      storedCornerSettings.diceTextColor === undefined ||
      storedCornerSettings.diceScale === undefined ||
      storedCornerSettings.diceRollLocation === undefined ||
      storedCornerSettings.tokenRingSync === undefined
    ) {
      changed = true;
    }
    settings[corner] = repairedCornerSettings;
    return settings;
  }, {});
  const playerCharacters = state.playerCharacters instanceof Map
    ? state.playerCharacters
    : new Map();
  const characterCornerById = new Map();
  const characterIdByCorner = new Map();

  playerCharacters.forEach((character, id) => {
    const normalizedCorner = normalizeHudCorner(character?.hudCorner);
    if (HUD_CORNERS.includes(normalizedCorner)) {
      characterCornerById.set(id, normalizedCorner);
      if (!characterIdByCorner.has(normalizedCorner)) {
        characterIdByCorner.set(normalizedCorner, id);
      }
    }
  });

  const assignedCornersByCharacter = new Map();
  HUD_CORNERS.forEach((corner) => {
    const assignedCharacterId = settingsByCorner[corner]?.assignedCharacterId;
    if (!assignedCharacterId) return;
    if (!assignedCornersByCharacter.has(assignedCharacterId)) {
      assignedCornersByCharacter.set(assignedCharacterId, []);
    }
    assignedCornersByCharacter.get(assignedCharacterId).push(corner);
  });

  const keepCornerByDuplicatedCharacter = new Map();
  assignedCornersByCharacter.forEach((corners, characterId) => {
    if (corners.length <= 1) return;
    const preferredCorner = characterCornerById.get(characterId);
    keepCornerByDuplicatedCharacter.set(
      characterId,
      corners.includes(preferredCorner) ? preferredCorner : corners[0]
    );
  });

  const usedCharacterIds = new Set();
  let repairedSettings = settingsByCorner;

  const setCornerAssignment = (corner, characterId) => {
    const currentAssignedCharacterId = settingsByCorner[corner]?.assignedCharacterId || '';
    if (currentAssignedCharacterId === (characterId || '')) return;

    repairedSettings = {
      ...repairedSettings,
      [corner]: {
        ...settingsByCorner[corner],
        assignedCharacterId: characterId || ''
      }
    };
    changed = true;
  };

  HUD_CORNERS.forEach((corner) => {
    let assignedCharacterId = settingsByCorner[corner]?.assignedCharacterId || '';
    const duplicatedKeepCorner = keepCornerByDuplicatedCharacter.get(assignedCharacterId);

    if (duplicatedKeepCorner && duplicatedKeepCorner !== corner) {
      assignedCharacterId = '';
    }

    if (assignedCharacterId && usedCharacterIds.has(assignedCharacterId)) {
      assignedCharacterId = '';
    }

    if (!assignedCharacterId) {
      const fallbackCharacterId = characterIdByCorner.get(corner);
      if (fallbackCharacterId && !usedCharacterIds.has(fallbackCharacterId)) {
        assignedCharacterId = fallbackCharacterId;
      }
    }

    if (assignedCharacterId) {
      usedCharacterIds.add(assignedCharacterId);
    }
    setCornerAssignment(corner, assignedCharacterId);
  });

  return changed
    ? {
        ...state,
        gauntletHudSettings: repairedSettings
      }
    : state;
};

/**
 * UI action types handled by this reducer:
 * - UPDATE_SETTINGS
 * - SET_DRAGGING, SET_MOUSE_POSITION, TOGGLE_MOVEMENT_GRID
 * - UPDATE_ZOOM, RESET_ZOOM, UPDATE_PAN, TOGGLE_BATTLEMAP_ROTATION
 * - UPDATE_HUD_POSITION, TOGGLE_HUD_FLIP, RESET_HUD_POSITIONS, UPDATE_HUD_SETTINGS
 * - UPDATE_GAUNTLET_HUD_SETTINGS
 * - SET_DUMMY_TOKEN_MODE, UPDATE_DUMMY_TOKENS, UPDATE_DUMMY_TOKEN_CONFIG
 * - SET_DICE_RESULT, CLEAR_DICE_RESULT
 * - TOGGLE_MENU, SET_MENU_ORIENTATION
 * - TOGGLE_RIGHT_PANEL, SET_RIGHT_PANEL_SECTION
 * - TOGGLE_MUSIC_WIDGET, UPDATE_MUSIC_PLAYER_STATE
 * - ADD_MESSAGE, ADD_DICE_ROLL, ADD_DICE_ROLL_LOG, ADD_CHAT_MESSAGE
 * - CLEAR_CHAT_LOGS, CLEAR_DICE_LOGS
 * - START_COMBAT_PANEL, END_COMBAT_PANEL, NEXT_TURN_PANEL
 * - ADD_COMBATANT, REMOVE_COMBATANT, UPDATE_COMBATANT_HP
 * - ADD_ENEMY, ADD_CHARACTER_TOKEN, REMOVE_CHARACTER
 * - Character sheet actions: OPEN_CHARACTER_SHEET, CLOSE_CHARACTER_SHEET, etc.
 * - PC sheet actions: OPEN_PC_SHEET, CLOSE_PC_SHEET, etc.
 * - Entity instance actions: ADD_ENTITY_TEMPLATE, ADD_ENTITY_INSTANCE, etc.
 * - SHOW_3D_DICE, HIDE_3D_DICE
 * - TOGGLE_EDIT_MODE
 * - Demo/Gauntlet mode: START_DEMO_MODE, END_DEMO_MODE, START_GAUNTLET_MODE, etc.
 * - RESET_GAME_FOR_DEMO, RESET_GAME_FOR_GAUNTLET, LOAD_SAVED_GAME
 */

export const uiReducer = (state, action) => {
  switch (action.type) {
    case 'UPDATE_SETTINGS':
      const { gridSize, gridOffsetX, gridOffsetY, ...settingsPayload } = action.payload;

      // Calculate physical grid size if enabled and not manual
      const physicalGridSize = settingsPayload.physicalGridSize && settingsPayload.physicalGridSize !== 'manual' && settingsPayload.physicalGridSize !== 'freegrid'
        ? calculatePhysicalGridSize(settingsPayload.physicalGridSize)
        : null;

      const newSettings = {
        ...state.settings,
        ...settingsPayload
      };
      // Save settings to localStorage
      localStorage.setItem('neonStrikersSettings', JSON.stringify(newSettings));

      // Update grid configuration if grid size changes
      let updatedGridConfig = state.gridConfiguration;
      let effectiveGridSize = physicalGridSize || gridSize || state.gridSize;
      let needsWallRecalculation = false;

      if (gridSize !== undefined || physicalGridSize || settingsPayload.physicalGridSize) {

        // Recalculate grid dimensions based on mode
        const isFreeGrid = newSettings.physicalGridSize === 'freegrid';
        const isManualMode = newSettings.physicalGridSize === 'manual';
        let newGridColumns = state.gridConfiguration.gridColumns;
        let newGridRows = state.gridConfiguration.gridRows;

        if (isFreeGrid) {
          newGridColumns = Math.floor(window.innerWidth / effectiveGridSize);
          newGridRows = Math.floor(window.innerHeight / effectiveGridSize);
        } else if (isManualMode) {
          // Manual mode: Keep existing rows/cols
        } else if (settingsPayload.physicalGridSize && settingsPayload.physicalGridSize !== 'manual' && settingsPayload.physicalGridSize !== 'freegrid') {
          // User is ACTIVELY changing physicalGridSize: Calculate based on screen size, ignore map dimensions
          const canvasWidth = window.innerWidth;
          const canvasHeight = window.innerHeight;
          newGridColumns = Math.floor(canvasWidth / effectiveGridSize);
          newGridRows = Math.floor(canvasHeight / effectiveGridSize);
        } else if (state.gridConfiguration.mapPixelWidth && state.gridConfiguration.mapPixelHeight) {
          // Default: Use map dimensions for calculation (preserves JSON loading)
          const canvasWidth = window.innerWidth;
          const canvasHeight = window.innerHeight;
          const mapAspect = state.gridConfiguration.mapPixelWidth / state.gridConfiguration.mapPixelHeight;
          const canvasAspect = canvasWidth / canvasHeight;

          let renderedMapWidth, renderedMapHeight;
          if (canvasAspect > mapAspect) {
            renderedMapHeight = canvasHeight;
            renderedMapWidth = canvasHeight * mapAspect;
          } else {
            renderedMapWidth = canvasWidth;
            renderedMapHeight = canvasWidth / mapAspect;
          }

          newGridColumns = Math.round(renderedMapWidth / effectiveGridSize);
          newGridRows = Math.round(renderedMapHeight / effectiveGridSize);
        }

        updatedGridConfig = {
          ...state.gridConfiguration,
          gridCellSize: effectiveGridSize,
          gridColumns: newGridColumns,
          gridRows: newGridRows
        };

        needsWallRecalculation = true;
      }
      if (gridOffsetX !== undefined || gridOffsetY !== undefined) {
        updatedGridConfig = {
          ...updatedGridConfig,
          gridOffsetX: gridOffsetX !== undefined ? gridOffsetX : state.gridConfiguration.gridOffsetX,
          gridOffsetY: gridOffsetY !== undefined ? gridOffsetY : state.gridConfiguration.gridOffsetY
        };
      }

      // Recalculate sight blocking grid if grid configuration changed
      let updatedSightBlockingGrid = state.sightBlockingGrid;
      if (needsWallRecalculation && state.mapWalls && state.mapDataDimensions) {
        updatedSightBlockingGrid = new Map();
        const gridMaxX = updatedGridConfig.gridColumns - 1;
        const gridMaxY = updatedGridConfig.gridRows - 1;

        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            updatedSightBlockingGrid.set(`${x},${y}`, false);
          }
        }

        const sightBlockingWalls = state.mapWalls.filter(wallBlocksSight);
        const dimensions = state.mapDataDimensions;

        if (dimensions.wallExtents) {
          const padding = dimensions.padding || 0;
          const paddingOffsetX = (dimensions.width || 0) * padding;
          const paddingOffsetY = (dimensions.height || 0) * padding;
          const wallExtents = dimensions.wallExtents;
          const wallWidth = wallExtents.maxX - wallExtents.minX;
          const wallHeight = wallExtents.maxY - wallExtents.minY;

          sightBlockingWalls.forEach(wall => {
            if (!wall.c || wall.c.length !== 4) return;

            const [x0, y0, x1, y1] = wall.c;

            const adjustedX0 = x0 - paddingOffsetX;
            const adjustedY0 = y0 - paddingOffsetY;
            const adjustedX1 = x1 - paddingOffsetX;
            const adjustedY1 = y1 - paddingOffsetY;

            const relativeX0 = adjustedX0 - wallExtents.minX;
            const relativeY0 = adjustedY0 - wallExtents.minY;
            const relativeX1 = adjustedX1 - wallExtents.minX;
            const relativeY1 = adjustedY1 - wallExtents.minY;

            const gridX0 = Math.floor((relativeX0 / wallWidth) * updatedGridConfig.gridColumns);
            const gridY0 = Math.floor((relativeY0 / wallHeight) * updatedGridConfig.gridRows);
            const gridX1 = Math.floor((relativeX1 / wallWidth) * updatedGridConfig.gridColumns);
            const gridY1 = Math.floor((relativeY1 / wallHeight) * updatedGridConfig.gridRows);

            let x = gridX0;
            let y = gridY0;
            const dx = Math.abs(gridX1 - gridX0);
            const dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1;
            const sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;

            while (true) {
              if (x >= 0 && x < updatedGridConfig.gridColumns && y >= 0 && y < updatedGridConfig.gridRows) {
                updatedSightBlockingGrid.set(`${x},${y}`, true);
              }

              if (x === gridX1 && y === gridY1) break;

              const e2 = 2 * err;
              if (e2 > -dy) {
                err -= dy;
                x += sx;
              }
              if (e2 < dx) {
                err += dx;
                y += sy;
              }
            }
          });
        }
      }

      const updatedMapDimensions = (gridSize !== undefined || physicalGridSize)
        ? { width: updatedGridConfig.gridColumns, height: updatedGridConfig.gridRows }
        : state.mapDimensions;

      // Save gridSize to localStorage when it changes
      if (gridSize !== undefined) {
        localStorage.setItem('neonStrikersGridSize', gridSize.toString());
      } else if (physicalGridSize) {
        localStorage.setItem('neonStrikersGridSize', physicalGridSize.toString());
      } else if (settingsPayload.physicalGridSize === 'freegrid' || settingsPayload.physicalGridSize === 'manual') {
        // If switching to freegrid/manual, ensure we save the active grid size
        localStorage.setItem('neonStrikersGridSize', state.gridSize.toString());
      }

      if (gridOffsetX !== undefined) {
        localStorage.setItem('neonStrikersGridOffsetX', gridOffsetX.toString());
      }
      if (gridOffsetY !== undefined) {
        localStorage.setItem('neonStrikersGridOffsetY', gridOffsetY.toString());
      }

      // Clear legacy dice result when toggling 3D dice setting to prevent stale results showing
      const clearDiceOnToggle = settingsPayload.use3DDice !== undefined && settingsPayload.use3DDice !== state.settings.use3DDice;

      return {
        ...state,
        ...(gridSize !== undefined && { gridSize }),
        ...(gridOffsetX !== undefined && { gridOffsetX }),
        ...(gridOffsetY !== undefined && { gridOffsetY }),
        ...(physicalGridSize && { gridSize: physicalGridSize }),
        settings: newSettings,
        gridConfiguration: updatedGridConfig,
        mapDimensions: updatedMapDimensions,
        sightBlockingGrid: updatedSightBlockingGrid,
        // Clear stale dice results when toggling 3D dice mode
        ...(clearDiceOnToggle && { currentDiceRoll: null })
      };

    case 'SET_DRAGGING':
      return {
        ...state,
        isDragging: action.payload.isDragging,
        dragStartX: action.payload.x || state.dragStartX,
        dragStartY: action.payload.y || state.dragStartY
      };

    case 'SET_MOUSE_POSITION':
      return {
        ...state,
        mouseX: action.payload.x,
        mouseY: action.payload.y
      };

    case 'TOGGLE_MOVEMENT_GRID':
      return {
        ...state,
        showMovementGrid: action.payload
      };

    case 'UPDATE_ZOOM':
      // Validate and bound zoom scale to prevent extreme values
      const newZoomScale = Math.max(0.1, Math.min(5.0, action.payload));
      return {
        ...state,
        zoomScale: newZoomScale
      };

    case 'RESET_ZOOM':
      return {
        ...state,
        zoomScale: 1.0,
        panOffsetX: 0,
        panOffsetY: 0
      };

    case 'UPDATE_PAN':
      return {
        ...state,
        panOffsetX: action.payload.x,
        panOffsetY: action.payload.y
      };

    case 'TOGGLE_BATTLEMAP_ROTATION':
      return {
        ...state,
        battlemapRotation: (state.battlemapRotation + 180) % 360
      };

    case 'UPDATE_HUD_POSITION':
      const hudPositionCharacterId = action.payload.charId || action.payload.characterId;
      if (!hudPositionCharacterId) return state;

      return {
        ...state,
        hudPositions: {
          ...state.hudPositions,
          [hudPositionCharacterId]: {
            x: action.payload.x,
            y: action.payload.y
          }
        }
      };

    case 'TOGGLE_HUD_FLIP':
      return {
        ...state,
        hudFlipped: {
          ...state.hudFlipped,
          [action.payload.charId]: !state.hudFlipped[action.payload.charId]
        }
      };

    case 'RESET_HUD_POSITIONS':
      return {
        ...state,
        hudPositions: {},
        hudFlipped: {}
      };

    case 'UPDATE_HUD_SETTINGS': {
      const currentCorner = normalizeHudCorner(action.payload.corner);
      const nextCornerSettings = {
        ...DEFAULT_PLAYER_HUD_SETTINGS,
        ...state.hudSettings[currentCorner],
        ...action.payload.settings,
      };
      const hudAssignment = applyHudAssignmentSwap(
        state,
        state.hudSettings,
        currentCorner,
        nextCornerSettings
      );

      return {
        ...state,
        hudSettings: hudAssignment.settingsByCorner,
        hudPositions: hudAssignment.hudPositions,
        playerCharacters: hudAssignment.playerCharacters,
        characters: hudAssignment.characters,
      };
    }

    case 'UPDATE_GAUNTLET_HUD_SETTINGS': {
      const currentCorner = normalizeHudCorner(action.payload.corner);
      const nextCornerSettings = {
        ...DEFAULT_PLAYER_HUD_SETTINGS,
        ...state.gauntletHudSettings[currentCorner],
        ...action.payload.settings,
      };
      const hudAssignment = applyHudAssignmentSwap(
        state,
        state.gauntletHudSettings,
        currentCorner,
        nextCornerSettings
      );
      const newSettings = hudAssignment.settingsByCorner;
      let updatedPlayerCharacters = hudAssignment.playerCharacters;

      // Check if this is gauntlet/adventure mode and a character is being assigned
      const assignedCharacterId = action.payload.settings.assignedCharacterId;

      // Only initialize 50 gold during character selection phase
      const gauntletStep = state.gauntletState?.step || 'intro';
      const adventureStep = state.adventureState?.step || 'intro';
      const isBeforeCombat = (state.gauntletModeActive && ['intro', 'selection', 'story_intro'].includes(gauntletStep)) ||
        (state.adventureModeActive && ['intro', 'selection'].includes(adventureStep));

      if ((state.gauntletModeActive || state.adventureModeActive) && assignedCharacterId && isBeforeCombat) {
        // Get the character from playerCharacters
        const character = updatedPlayerCharacters?.get(assignedCharacterId);
        if (character) {
          // Check if character needs gold initialization (no gold or undefined)
          const currentGold = character.inventory?.gold || character.inventory?.gp || character.gold || 0;
          if (currentGold === 0) {
            // Initialize with 50 gold
            const updatedCharacter = {
              ...character,
              inventory: {
                ...character.inventory,
                gold: 50,
                gp: 50
              },
              gold: 50,
              updatedAt: Date.now()
            };

            // Update the character in playerCharacters Map
            updatedPlayerCharacters = new Map(updatedPlayerCharacters);
            updatedPlayerCharacters.set(assignedCharacterId, updatedCharacter);

            console.log(`[UPDATE_GAUNTLET_HUD_SETTINGS] Initialized 50 gold for ${character.name} in ${state.adventureModeActive ? 'adventure' : 'gauntlet'} mode`);

            return {
              ...state,
              gauntletHudSettings: newSettings,
              hudPositions: hudAssignment.hudPositions,
              characters: hudAssignment.characters,
              playerCharacters: updatedPlayerCharacters
            };
          }
        }
      }

      return {
        ...state,
        gauntletHudSettings: newSettings,
        hudPositions: hudAssignment.hudPositions,
        playerCharacters: updatedPlayerCharacters,
        characters: hudAssignment.characters,
      };
    }

    case 'REPAIR_HUD_ASSIGNMENTS':
      return repairDuplicateHudAssignments(state);

    case 'START_ADVENTURE_MODE':
      return {
        ...state,
        adventureModeActive: true,
        gauntletModeActive: false,
        demoModeActive: false
      };

    case 'END_ADVENTURE_MODE':
      return {
        ...state,
        adventureModeActive: false
      };

    case 'START_FACTION_WARS':
      return {
        ...state,
        factionWarsModeActive: true,
        gauntletModeActive: false,
        demoModeActive: false,
      };

    case 'STOP_FACTION_WARS':
      return {
        ...state,
        factionWarsModeActive: false
      };

    case 'UPDATE_ADVENTURE_STATE':
      return {
        ...state,
        adventureState: {
          ...state.adventureState,
          ...action.payload
        }
      };

    case 'RESET_GAME_FOR_ADVENTURE':
      return {
        ...state,
        characters: [],
        playerCharacters: new Map(),
        enemies: [],
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1,
        activeCharacterId: null,
        pcSheets: new Map(),
        characterSheets: new Map(),
        currentDiceRoll: null,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [],
          diceRolls: [],
          combatants: [],
          combatActive: false,
          currentTurn: 0,
          round: 1
        }
      };

    case 'SET_DUMMY_TOKEN_MODE':
      return {
        ...state,
        dummyTokenMode: action.payload
      };

    case 'UPDATE_DUMMY_TOKENS':
      return {
        ...state,
        dummyTokens: action.payload
      };

    case 'UPDATE_DUMMY_TOKEN_CONFIG':
      return {
        ...state,
        dummyTokenConfig: { ...state.dummyTokenConfig, ...action.payload }
      };

    case 'CLEAR_ALL_DUMMY_TOKENS':
      return {
        ...state,
        dummyTokens: [],
        pendingAIMoves: {}
      };

    case 'BIND_DUMMY_TOKEN_ENTITY': {
      const { slotIndex, entityId } = action.payload;
      const newBoundEntities = [...(state.dummyTokenConfig.boundEntities || [null, null, null, null, null, null])];
      newBoundEntities[slotIndex] = entityId;
      return {
        ...state,
        dummyTokenConfig: {
          ...state.dummyTokenConfig,
          boundEntities: newBoundEntities
        }
      };
    }

    case 'SET_PENDING_AI_MOVE':
      return {
        ...state,
        pendingAIMoves: {
          ...state.pendingAIMoves,
          [action.payload.dummyTokenId]: {
            path: action.payload.path,
            endX: action.payload.endX,
            endY: action.payload.endY,
            entityId: action.payload.entityId,
            confirmed: false,
            timestamp: Date.now()
          }
        }
      };

    case 'CONFIRM_AI_MOVE': {
      const { dummyTokenId } = action.payload;
      const pendingMove = state.pendingAIMoves[dummyTokenId];
      if (!pendingMove) return state;

      // Move the bound entity to the endpoint
      const moveEntityId = pendingMove.entityId;
      const newPendingMoves = { ...state.pendingAIMoves };
      delete newPendingMoves[dummyTokenId];

      // Update the entity position in characters/enemies
      return {
        ...state,
        characters: state.characters.map(c =>
          c.id === moveEntityId ? { ...c, gridX: pendingMove.endX, gridY: pendingMove.endY } : c
        ),
        enemies: state.enemies.map(e =>
          e.id === moveEntityId ? { ...e, gridX: pendingMove.endX, gridY: pendingMove.endY } : e
        ),
        // Also update the dummy token position
        dummyTokens: state.dummyTokens.map(t =>
          t.id === dummyTokenId ? { ...t, gridX: pendingMove.endX, gridY: pendingMove.endY } : t
        ),
        pendingAIMoves: newPendingMoves
      };
    }

    case 'CLEAR_PENDING_AI_MOVE': {
      const newPending = { ...state.pendingAIMoves };
      delete newPending[action.payload.dummyTokenId];
      return {
        ...state,
        pendingAIMoves: newPending
      };
    }

    case 'SET_DICE_RESULT':
      return {
        ...state,
        currentDiceRoll: action.payload
      };

    case 'CLEAR_DICE_RESULT':
      return {
        ...state,
        currentDiceRoll: null
      };

    case 'TOGGLE_MENU':
      return {
        ...state,
        menuOpen: action.payload.isOpen !== undefined ? action.payload.isOpen : !state.menuOpen,
        menuOrientation: action.payload.orientation !== undefined ? action.payload.orientation : state.menuOrientation
      };

    case 'SET_MENU_ORIENTATION':
      return {
        ...state,
        menuOrientation: action.payload
      };

    case 'TOGGLE_IMPORT_DIALOG':
      return {
        ...state,
        showImportDialog: action.payload !== undefined ? action.payload : !state.showImportDialog
      };

    case 'SHOW_SHARED_IMAGE': {
      // Payload can be a URL string (legacy) or { url, id?, fullscreen?, shared?, name?, fromHistory? }
      const payload = typeof action.payload === 'string'
        ? { url: action.payload }
        : (action.payload || {});
      if (!payload.url) return state;

      const newImageId = payload.id || `shared-img-${Date.now()}`;
      // If an image with the same id already exists, don't duplicate.
      if ((state.sharedImages || []).some(img => img.id === newImageId)) {
        return state;
      }

      const offset = (state.sharedImages?.length || 0) * 30;
      const newImage = {
        id: newImageId,
        url: payload.url,
        fullscreen: !!payload.fullscreen,
        shared: !!payload.shared,
        position: {
          x: Math.max(20, window.innerWidth / 2 - 250 + offset),
          y: Math.max(20, 100 + offset)
        },
        minimized: false
      };

      // Append to handout history unless this is a re-open from the handouts tab.
      // Cap at 50 most-recent entries.
      const existingHistory = state.sharedImageHistory || [];
      let nextHistory = existingHistory;
      if (!payload.fromHistory && !existingHistory.some(h => h.id === newImageId)) {
        const entry = {
          id: newImageId,
          url: payload.url,
          name: payload.name || null,
          timestamp: Date.now()
        };
        nextHistory = [entry, ...existingHistory].slice(0, 50);
      }

      return {
        ...state,
        sharedImages: [...(state.sharedImages || []), newImage],
        sharedImageHistory: nextHistory
      };
    }

    case 'REMOVE_HANDOUT_FROM_HISTORY':
      return {
        ...state,
        sharedImageHistory: (state.sharedImageHistory || []).filter(h => h.id !== action.payload)
      };

    case 'CLEAR_HANDOUT_HISTORY':
      return { ...state, sharedImageHistory: [] };

    case 'HIDE_SHARED_IMAGE':
      return {
        ...state,
        sharedImages: (state.sharedImages || []).filter(img => img.id !== action.payload)
      };

    case 'SET_PENDING_IMAGE_DROP':
      return { ...state, pendingImageDrop: action.payload };

    case 'CLEAR_PENDING_IMAGE_DROP':
      return { ...state, pendingImageDrop: null };

    case 'HIDE_SHARED_IMAGE_BY_GM': {
      const targetId = action.payload?.imageId || null;
      return {
        ...state,
        sharedImages: (state.sharedImages || []).filter(img => {
          if (!img.shared) return true;
          if (targetId) return img.id !== targetId;
          return false;
        })
      };
    }

    case 'UPDATE_SHARED_IMAGE': {
      const { id, ...updates } = action.payload;
      return {
        ...state,
        sharedImages: (state.sharedImages || []).map(img =>
          img.id === id ? { ...img, ...updates } : img
        )
      };
    }

    case 'TOGGLE_RIGHT_PANEL':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          isOpen: !state.rightPanel.isOpen
        }
      };

    case 'TOGGLE_MUSIC_WIDGET':
      return {
        ...state,
        showMusicWidget: !state.showMusicWidget
      };

    case 'UPDATE_MUSIC_PLAYER_STATE':
      return {
        ...state,
        musicPlayerState: {
          ...state.musicPlayerState,
          ...action.payload
        }
      };

    case 'SET_RIGHT_PANEL_SECTION':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          activeSection: action.payload
        }
      };

    case 'ADD_MESSAGE':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [...state.rightPanel.chatLogs, action.payload]
        }
      };

    case 'ADD_DICE_ROLL':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          diceRolls: [...state.rightPanel.diceRolls, action.payload]
        }
      };

    case 'ADD_DICE_ROLL_LOG':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          diceRolls: [...state.rightPanel.diceRolls, action.payload]
        }
      };

    case 'ADD_CHAT_MESSAGE': {
      const message = action.payload || {};
      const normalizedText = String(message.text ?? message.content ?? message.message ?? '');
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [
            ...(state.rightPanel?.chatLogs || []),
            {
              ...message,
              text: normalizedText,
              content: message.content ?? normalizedText
            }
          ]
        }
      };
    }

    case 'CLEAR_CHAT_LOGS':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: []
        }
      };

    case 'CLEAR_DICE_LOGS':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          diceRolls: []
        }
      };

    case 'CLEAR_HUD_LOGS': {
      // Clear logs based on type: 'chat', 'dice', or 'combat'
      const { logType } = action.payload;

      // Define message type categories (must match ChatTab.jsx)
      const COMBAT_MESSAGE_TYPES = ['combat', 'system', 'narrative', 'warning', 'damage', 'effect_expired', 'condition_save', 'regeneration', 'feature_use', 'network'];
      const DICE_MESSAGE_TYPES = ['roll', 'dice'];

      if (logType === 'chat') {
        // Clear only player chat messages (type 'chat' or untyped without rollData)
        return {
          ...state,
          rightPanel: {
            ...state.rightPanel,
            chatLogs: state.rightPanel.chatLogs.filter(msg =>
              msg.type !== 'chat' && (msg.type || msg.rollData)
            )
          }
        };
      } else if (logType === 'dice') {
        // Clear dice rolls and roll-type messages (including those with rollData)
        return {
          ...state,
          rightPanel: {
            ...state.rightPanel,
            chatLogs: state.rightPanel.chatLogs.filter(msg =>
              !DICE_MESSAGE_TYPES.includes(msg.type) && !msg.rollData
            ),
            diceRolls: []
          }
        };
      } else if (logType === 'combat') {
        // Clear all combat-related messages (combat, system, narrative, warning, damage, etc.)
        return {
          ...state,
          rightPanel: {
            ...state.rightPanel,
            chatLogs: state.rightPanel.chatLogs.filter(msg =>
              !COMBAT_MESSAGE_TYPES.includes(msg.type)
            )
          }
        };
      }

      return state;
    }

    case 'START_COMBAT_PANEL':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatActive: true,
          round: 1,
          currentTurn: 0
        }
      };

    case 'END_COMBAT_PANEL':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatActive: false,
          combatants: [],
          currentTurn: 0,
          round: 1
        }
      };

    case 'NEXT_TURN_PANEL':
      const nextTurn = (state.rightPanel.currentTurn + 1) % state.rightPanel.combatants.length;
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          currentTurn: nextTurn,
          round: nextTurn === 0 ? state.rightPanel.round + 1 : state.rightPanel.round
        }
      };

    case 'ADD_COMBATANT':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: [...state.rightPanel.combatants, action.payload]
        }
      };

    case 'REMOVE_COMBATANT':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: state.rightPanel.combatants.filter(c => c.id !== action.payload)
        }
      };

    case 'UPDATE_COMBATANT_HP':
      // Helper to update HP on entity (handles both hp and hitPoints formats)
      const updateCombatantEntityHp = (entity, newHp) => {
        if (entity.id !== action.payload.id) return entity;
        const maxHp = entity.maxHp ?? entity.hitPoints?.max ?? 100;
        const clampedHp = Math.max(0, Math.min(maxHp, newHp));
        return {
          ...entity,
          hp: clampedHp,
          hitPoints: entity.hitPoints ? {
            ...entity.hitPoints,
            current: clampedHp
          } : undefined
        };
      };

      return {
        ...state,
        // Update the actual token HP in characters and enemies arrays
        characters: state.characters.map(char => updateCombatantEntityHp(char, action.payload.hp)),
        enemies: state.enemies.map(enemy => updateCombatantEntityHp(enemy, action.payload.hp)),
        // Also update turnOrder if entity is there
        turnOrder: state.turnOrder.map(entity => updateCombatantEntityHp(entity, action.payload.hp)),
        rightPanel: {
          ...state.rightPanel,
          combatants: state.rightPanel.combatants.map(c =>
            c.id === action.payload.id ? { ...c, hp: action.payload.hp } : c
          )
        }
      };

    case 'UPDATE_COMBATANT_INITIATIVE':
      // Update initiative and re-sort combatants
      const updatedCombatants = state.rightPanel.combatants.map(c =>
        c.id === action.payload.id ? { ...c, initiative: action.payload.initiative } : c
      );
      // Sort by initiative (highest first)
      updatedCombatants.sort((a, b) => b.initiative - a.initiative);
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: updatedCombatants
        }
      };

    case 'PIN_TOKEN': {
      // Find the token to pan to
      const tokenToPan = state.characters.find(c => c.id === action.payload.id) ||
        state.enemies.find(e => e.id === action.payload.id);

      if (!tokenToPan) {
        return state;
      }

      // Calculate pan offset to center the token on screen
      const pinGridSize = state.gridSize || 50;
      const pinGridOffsetX = state.gridOffsetX || 0;
      const pinGridOffsetY = state.gridOffsetY || 0;

      // Token canvas position
      const tokenCanvasX = pinGridOffsetX + tokenToPan.gridX * pinGridSize + pinGridSize / 2;
      const tokenCanvasY = pinGridOffsetY + tokenToPan.gridY * pinGridSize + pinGridSize / 2;

      // Calculate pan to center the token
      const pinCanvasWidth = window.innerWidth;
      const pinCanvasHeight = window.innerHeight;
      const pinZoomScale = state.zoomScale || 1;

      const newPanX = pinCanvasWidth / 2 - tokenCanvasX * pinZoomScale;
      const newPanY = pinCanvasHeight / 2 - tokenCanvasY * pinZoomScale;

      return {
        ...state,
        panOffsetX: newPanX,
        panOffsetY: newPanY,
        // Optionally highlight the token
        highlightedEntity: action.payload.id
      };
    }

    case 'FOCUS_CAMERA_ON_POSITION': {
      // Focus camera on a specific grid position
      const { gridX, gridY, entityId, animate } = action.payload;

      if (gridX === undefined || gridY === undefined) {
        console.warn('[uiReducer] FOCUS_CAMERA_ON_POSITION: Missing grid coordinates');
        return state;
      }

      // Calculate pan offset to center the position on screen
      const focusGridSize = state.gridSize || 50;
      const focusGridOffsetX = state.gridOffsetX || 0;
      const focusGridOffsetY = state.gridOffsetY || 0;

      // Target canvas position (center of the grid cell)
      const targetCanvasX = focusGridOffsetX + gridX * focusGridSize + focusGridSize / 2;
      const targetCanvasY = focusGridOffsetY + gridY * focusGridSize + focusGridSize / 2;

      // Calculate pan to center the position
      const focusCanvasWidth = window.innerWidth;
      const focusCanvasHeight = window.innerHeight;
      const focusZoomScale = state.zoomScale || 1;

      const focusPanX = focusCanvasWidth / 2 - targetCanvasX * focusZoomScale;
      const focusPanY = focusCanvasHeight / 2 - targetCanvasY * focusZoomScale;

      return {
        ...state,
        panOffsetX: focusPanX,
        panOffsetY: focusPanY,
        // Highlight the entity if provided
        highlightedEntity: entityId || state.highlightedEntity
      };
    }

    case 'OPEN_BESTIARY_SHEET': {
      // Open a bestiary/monster sheet
      const { monsterId, monsterData, source } = action.payload;

      // For now, we'll use the existing character sheet system
      // with special handling for monsters
      const bestiarySheets = new Map(state.characterSheets);
      const bestiaryMaxZ = Math.max(...Array.from(bestiarySheets.values()).map(s => s.zIndex || 0), 0) + 1;

      // Check if already open
      if (bestiarySheets.has(monsterId)) {
        const existingSheet = bestiarySheets.get(monsterId);
        bestiarySheets.set(monsterId, {
          ...existingSheet,
          minimized: false,
          zIndex: bestiaryMaxZ
        });
      } else {
        bestiarySheets.set(monsterId, {
          position: { x: 150, y: 150 },
          minimized: false,
          zIndex: bestiaryMaxZ,
          isMonster: true,
          monsterData: monsterData
        });
      }

      return {
        ...state,
        characterSheets: bestiarySheets,
        maxWindowZIndex: bestiaryMaxZ
      };
    }

    case 'ADD_ENEMY':
      // Prevent duplicate enemies
      if (state.enemies.some(e => e.id === action.payload.id)) {
        console.warn(`[uiReducer] Blocked duplicate enemy spawn: ${action.payload.id}`);
        return state;
      }
      return {
        ...state,
        enemies: [...state.enemies, action.payload]
      };

    case 'ADD_CHARACTER_TOKEN':
      // A Gauntlet encounter can be restarted without remounting the app. Keep
      // the board to one token per character when its setup runs again.
      if (state.characters.some(character => character.id === action.payload.id)) {
        return {
          ...state,
          characters: state.characters.map(character =>
            character.id === action.payload.id ? { ...character, ...action.payload } : character
          )
        };
      }
      return {
        ...state,
        characters: [...state.characters, action.payload]
      };

    case 'CLEAR_GAUNTLET_ENCOUNTER':
      // Starting a new Gauntlet fight must not inherit tokens, combat order,
      // or battlefield loot from the previous live-session snapshot.
      return {
        ...state,
        characters: [],
        enemies: [],
        turnOrder: [],
        currentTurnIndex: 0,
        selectedChar: null,
        combatState: 'inactive',
        floorItems: [],
        floorItemCaches: [],
        pendingFloorItemPickup: null,
        activeAttackAnimation: { ...state.activeAttackAnimation, active: false },
        activeHitAnimation: { ...state.activeHitAnimation, active: false }
      };

    case 'REMOVE_CHARACTER':
      return {
        ...state,
        characters: state.characters.filter(char => char.id !== action.payload),
        enemies: state.enemies.filter(enemy => enemy.id !== action.payload),
        selectedChar: state.selectedChar?.id === action.payload ? null : state.selectedChar
      };

    // Character sheet actions
    case 'OPEN_CHARACTER_SHEET':
      const newSheets = new Map(state.characterSheets);
      const { instanceId, templateId, position } = action.payload;

      if (newSheets.has(instanceId)) {
        const existingSheet = newSheets.get(instanceId);
        const maxZ = Math.max(...Array.from(newSheets.values()).map(s => s.zIndex || 0), 0);
        newSheets.set(instanceId, {
          ...existingSheet,
          minimized: false,
          zIndex: maxZ + 1
        });
      } else if (templateId) {
        let existingInstanceId = null;
        for (const [id, sheetData] of newSheets.entries()) {
          const instance = state.entityInstances.get(id);
          if (instance && instance.templateId === templateId) {
            existingInstanceId = id;
            break;
          }
        }

        if (existingInstanceId) {
          const existingSheet = newSheets.get(existingInstanceId);
          const maxZ = Math.max(...Array.from(newSheets.values()).map(s => s.zIndex || 0), 0);
          newSheets.set(existingInstanceId, {
            ...existingSheet,
            minimized: false,
            zIndex: maxZ + 1
          });
        } else {
          newSheets.set(instanceId, {
            position: position || { x: 100, y: 100 },
            minimized: false,
            zIndex: Math.max(...Array.from(newSheets.values()).map(s => s.zIndex || 0), 0) + 1
          });
        }
      } else {
        newSheets.set(instanceId, {
          position: position || { x: 100, y: 100 },
          minimized: false,
          zIndex: Math.max(...Array.from(newSheets.values()).map(s => s.zIndex || 0), 0) + 1
        });
      }

      return {
        ...state,
        characterSheets: newSheets
      };

    case 'CLOSE_CHARACTER_SHEET':
      const sheetsAfterClose = new Map(state.characterSheets);
      sheetsAfterClose.delete(action.payload.instanceId);
      return {
        ...state,
        characterSheets: sheetsAfterClose
      };

    case 'UPDATE_SHEET_POSITION':
      const sheetsAfterMove = new Map(state.characterSheets);
      const sheet = sheetsAfterMove.get(action.payload.instanceId);
      if (sheet) {
        sheetsAfterMove.set(action.payload.instanceId, {
          ...sheet,
          position: action.payload.position
        });
      }
      return {
        ...state,
        characterSheets: sheetsAfterMove
      };

    case 'MINIMIZE_SHEET':
      const sheetsAfterMinimize = new Map(state.characterSheets);
      const sheetToMinimize = sheetsAfterMinimize.get(action.payload.instanceId);
      if (sheetToMinimize) {
        sheetsAfterMinimize.set(action.payload.instanceId, {
          ...sheetToMinimize,
          minimized: true
        });
      }
      return {
        ...state,
        characterSheets: sheetsAfterMinimize
      };

    case 'MINIMIZE_PC_SHEET':
      const pcSheetsAfterMinimize = new Map(state.pcSheets);
      const pcSheetToMinimize = pcSheetsAfterMinimize.get(action.payload);
      if (pcSheetToMinimize) {
        pcSheetsAfterMinimize.set(action.payload, {
          ...pcSheetToMinimize,
          minimized: true
        });
      }
      return {
        ...state,
        pcSheets: pcSheetsAfterMinimize
      };

    case 'RESTORE_PC_SHEET':
      const pcSheetsAfterRestore = new Map(state.pcSheets);
      const pcSheetToRestore = pcSheetsAfterRestore.get(action.payload);
      if (pcSheetToRestore) {
        pcSheetsAfterRestore.set(action.payload, {
          ...pcSheetToRestore,
          minimized: false
        });
      }

      return {
        ...state,
        pcSheets: pcSheetsAfterRestore
      };

    case 'BRING_SHEET_TO_FRONT':
      const sheetsAfterFront = new Map(state.characterSheets);
      const newMaxZIndex = state.maxWindowZIndex + 1;
      const sheetToFront = sheetsAfterFront.get(action.payload.instanceId);

      if (sheetToFront) {
        sheetsAfterFront.set(action.payload.instanceId, {
          ...sheetToFront,
          zIndex: newMaxZIndex
        });
      }
      return {
        ...state,
        characterSheets: sheetsAfterFront,
        maxWindowZIndex: newMaxZIndex
      };

    case 'ADD_ENTITY_TEMPLATE':
      const newTemplates = new Map(state.entityTemplates);
      newTemplates.set(action.payload.id, action.payload.template);
      return {
        ...state,
        entityTemplates: newTemplates
      };

    case 'ADD_ENTITY_INSTANCE':
      const newInstances = new Map(state.entityInstances);
      newInstances.set(action.payload.id, action.payload.instance);
      return {
        ...state,
        entityInstances: newInstances
      };

    case 'UPDATE_INSTANCE_HP':
      const instancesAfterHP = new Map(state.entityInstances);
      const instance = instancesAfterHP.get(action.payload.instanceId);
      if (instance) {
        instancesAfterHP.set(action.payload.instanceId, {
          ...instance,
          currentHP: Math.max(0, Math.min(instance.maxHP, action.payload.currentHP)),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterHP
      };

    case 'TOGGLE_CONDITION':
      const instancesAfterCondition = new Map(state.entityInstances);
      const instanceWithCondition = instancesAfterCondition.get(action.payload.instanceId);
      if (instanceWithCondition) {
        const conditions = [...instanceWithCondition.conditions];
        const idx = conditions.indexOf(action.payload.condition);
        if (idx >= 0) {
          conditions.splice(idx, 1);
        } else {
          conditions.push(action.payload.condition);
        }
        instancesAfterCondition.set(action.payload.instanceId, {
          ...instanceWithCondition,
          conditions,
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterCondition
      };

    case 'UPDATE_TEMP_HP':
      const instancesAfterTempHP = new Map(state.entityInstances);
      const instanceWithTempHP = instancesAfterTempHP.get(action.payload.instanceId);
      if (instanceWithTempHP) {
        instancesAfterTempHP.set(action.payload.instanceId, {
          ...instanceWithTempHP,
          tempHP: Math.max(0, action.payload.tempHP),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterTempHP
      };

    case 'UPDATE_DEATH_SAVES':
      const instancesAfterDeathSaves = new Map(state.entityInstances);
      const instanceWithDeathSaves = instancesAfterDeathSaves.get(action.payload.instanceId);
      if (instanceWithDeathSaves) {
        instancesAfterDeathSaves.set(action.payload.instanceId, {
          ...instanceWithDeathSaves,
          deathSaves: action.payload.deathSaves,
          updatedAt: Date.now()
        });
      }

      // Also update characters array so DeathSavePopup can see the changes
      const charactersAfterDeathSaves = (state.characters || []).map(char => {
        if (char.id === action.payload.instanceId) {
          return {
            ...char,
            deathSaves: action.payload.deathSaves,
            updatedAt: Date.now()
          };
        }
        return char;
      });

      // Also update turnOrder array so DeathSavePopup can see the changes
      const turnOrderAfterDeathSaves = (state.turnOrder || []).map(entity => {
        if (entity.id === action.payload.instanceId) {
          return {
            ...entity,
            deathSaves: action.payload.deathSaves,
            updatedAt: Date.now()
          };
        }
        return entity;
      });

      return {
        ...state,
        entityInstances: instancesAfterDeathSaves,
        characters: charactersAfterDeathSaves,
        turnOrder: turnOrderAfterDeathSaves
      };

    case 'UPDATE_EXHAUSTION':
      const instancesAfterExhaustion = new Map(state.entityInstances);
      const instanceWithExhaustion = instancesAfterExhaustion.get(action.payload.instanceId);
      if (instanceWithExhaustion) {
        instancesAfterExhaustion.set(action.payload.instanceId, {
          ...instanceWithExhaustion,
          exhaustionLevel: Math.max(0, Math.min(6, action.payload.exhaustionLevel)),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        entityInstances: instancesAfterExhaustion
      };

    case 'OPEN_PC_SHEET':
      const newPCSheets = new Map(state.pcSheets);
      const { characterId, initialTab } = action.payload;

      const newPCMaxZ = state.maxWindowZIndex + 1;

      if (newPCSheets.has(characterId)) {
        const existingSheet = newPCSheets.get(characterId);
        newPCSheets.set(characterId, {
          ...existingSheet,
          minimized: false,
          zIndex: newPCMaxZ
        });
      } else {
        newPCSheets.set(characterId, {
          position: { x: 100, y: 100 },
          minimized: false,
          zIndex: newPCMaxZ,
          activeTab: initialTab || 'details'
        });
      }

      return {
        ...state,
        pcSheets: newPCSheets,
        activeCharacterId: characterId,
        maxWindowZIndex: newPCMaxZ
      };

    case 'CLOSE_PC_SHEET':
      const pcSheetsAfterClose = new Map(state.pcSheets);
      pcSheetsAfterClose.delete(action.payload);
      return {
        ...state,
        pcSheets: pcSheetsAfterClose
      };

    case 'UPDATE_PC_SHEET_POSITION':
      const pcSheetsAfterMove = new Map(state.pcSheets);
      const pcSheet = pcSheetsAfterMove.get(action.payload.characterId);
      if (pcSheet) {
        pcSheetsAfterMove.set(action.payload.characterId, {
          ...pcSheet,
          position: action.payload.position
        });
      }
      return {
        ...state,
        pcSheets: pcSheetsAfterMove
      };

    case 'BRING_PC_SHEET_TO_FRONT':
      const pcSheetsAfterFront = new Map(state.pcSheets);
      const newPCMaxZIndex = state.maxWindowZIndex + 1;
      const pcSheetToFront = pcSheetsAfterFront.get(action.payload);

      if (pcSheetToFront) {
        pcSheetsAfterFront.set(action.payload, {
          ...pcSheetToFront,
          zIndex: newPCMaxZIndex
        });
      }
      return {
        ...state,
        pcSheets: pcSheetsAfterFront,
        maxWindowZIndex: newPCMaxZIndex
      };

    case 'UPDATE_MAX_WINDOW_ZINDEX':
      return {
        ...state,
        maxWindowZIndex: Math.max(state.maxWindowZIndex, action.payload)
      };

    // Dice system actions
    case 'SHOW_3D_DICE': {
      const rollerHudSettings = state.gauntletHudSettings?.[action.payload.position]
        || Object.values(state.gauntletHudSettings || {}).find(
          (hudSettings) => hudSettings?.assignedCharacterId === action.payload.rollerId
        );
      return {
        ...state,
        diceState: {
          active: true,
          notation: action.payload.notation,
          autoRoll: action.payload.autoRoll ?? true,
          onComplete: action.payload.onComplete || null,
          result: null,
          rollTrigger: state.diceState.rollTrigger + 1,
          // Enhanced properties for Gauntlet mode
          position: action.payload.position || 'center',
          diceRollLocation: action.payload.diceRollLocation || rollerHudSettings?.diceRollLocation || 'inward',
          rollerId: action.payload.rollerId || null,
          rollerName: action.payload.rollerName || null,
          rollerToken: action.payload.rollerToken || null,
          rollType: action.payload.rollType || null,
          rollLabel: action.payload.rollLabel || null,
          modifier: action.payload.modifier || 0,
          diceColor: action.payload.diceColor || null,
          diceTextColor: action.payload.diceTextColor || rollerHudSettings?.diceTextColor || null,
          diceScale: action.payload.diceScale || null, // Individual player dice scale
          showPopup: action.payload.showPopup ?? true,
          popupDuration: action.payload.popupDuration || 3000,
          selectionMode: action.payload.selectionMode || null,
        }
      };
    }

    case 'HIDE_3D_DICE':
      return {
        ...state,
        diceState: {
          ...state.diceState,
          active: false,
          showPopup: false
        }
      };

    case 'SET_DICE_POPUP':
      return {
        ...state,
        diceState: {
          ...state.diceState,
          showPopup: action.payload.show,
          result: action.payload.result || state.diceState.result
        }
      };

    case 'CLEAR_DICE_POPUP':
      return {
        ...state,
        diceState: {
          ...state.diceState,
          showPopup: false
        }
      };

    // Action result popup actions
    case 'SHOW_ACTION_RESULT_POPUP':
      return {
        ...state,
        actionResultPopup: {
          visible: true,
          ...action.payload,
          timestamp: Date.now()
        }
      };

    case 'HIDE_ACTION_RESULT_POPUP':
      return {
        ...state,
        actionResultPopup: {
          ...state.actionResultPopup,
          visible: false
        }
      };

    // Attack animation actions
    case 'PLAY_ATTACK_ANIMATION':
      return {
        ...state,
        activeAttackAnimation: {
          active: true,
          attackType: action.payload.attackType, // 'melee', 'ranged', 'bite', 'claw', etc.
          attacker: action.payload.attacker,
          target: action.payload.target,
          options: action.payload.options || {},
          timestamp: Date.now()
        }
      };

    case 'CLEAR_ATTACK_ANIMATION':
      return {
        ...state,
        activeAttackAnimation: {
          active: false,
          attackType: null,
          attacker: null,
          target: null,
          options: {},
          timestamp: null
        }
      };

    // Hit/damage animation actions
    case 'PLAY_HIT_ANIMATION':
      return {
        ...state,
        activeHitAnimation: {
          active: true,
          targetId: action.payload.targetId,
          targetPosition: action.payload.targetPosition,
          hitType: action.payload.hitType || 'damage', // 'damage', 'heal', 'crit'
          damage: action.payload.damage || 0,
          damageType: action.payload.damageType || 'physical',
          timestamp: Date.now()
        }
      };

    case 'CLEAR_HIT_ANIMATION':
      return {
        ...state,
        activeHitAnimation: {
          active: false,
          targetId: null,
          targetPosition: null,
          hitType: null,
          damage: 0,
          damageType: null,
          timestamp: null
        }
      };

    // Turn notification actions
    case 'SHOW_TURN_NOTIFICATION':
      return {
        ...state,
        turnNotification: {
          visible: true,
          entity: action.payload.entity,
          actionText: action.payload.actionText || null,
          isPlayerTurn: action.payload.isPlayerTurn ?? false,
          rollInfo: action.payload.rollInfo || null,
          duration: action.payload.duration || 4000
        }
      };

    case 'HIDE_TURN_NOTIFICATION':
      return {
        ...state,
        turnNotification: {
          ...state.turnNotification,
          visible: false
        }
      };

    case 'UPDATE_TURN_NOTIFICATION':
      return {
        ...state,
        turnNotification: {
          ...state.turnNotification,
          ...action.payload
        }
      };

    // Combat message for dice roll logging (attacks, damage, etc.)
    case 'ADD_COMBAT_MESSAGE':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          diceRolls: [
            ...state.rightPanel.diceRolls,
            {
              id: Date.now(),
              type: 'combat',
              sender: action.payload.sender,
              content: action.payload.content,
              rollData: action.payload.rollData || null,
              timestamp: Date.now()
            }
          ]
        }
      };

    case 'TOGGLE_EDIT_MODE':
      return { ...state, editMode: !state.editMode };

    case 'ENTER_VIRTUAL_TABLETOP':
      return {
        ...state,
        // Normal tabletop does not run the guided demo flow or any campaign
        // overlay. Keep the existing board state intact for free play.
        demoModeActive: false,
        gauntletModeActive: false,
        adventureModeActive: false
      };

    case 'START_DEMO_MODE':
      return {
        ...state,
        demoModeActive: true,
        gauntletModeActive: false,
        adventureModeActive: false
      };

    case 'END_DEMO_MODE':
      return {
        ...state,
        demoModeActive: false
      };

    case 'START_GAUNTLET_MODE':
      return {
        ...state,
        gauntletModeActive: true
      };

    case 'END_GAUNTLET_MODE':
      return {
        ...state,
        gauntletModeActive: false,
        gauntletState: { favor: 0, goals: {}, activeSponsors: [], wave: 1, sponsorTokens: 0 }
      };

    case 'UPDATE_GAUNTLET_STATE':
      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          ...action.payload
        }
      };

    case 'SET_ACTIVE_PROPOSAL':
      return {
        ...state,
        activeProposal: action.payload
      };

    case 'CLEAR_ACTIVE_PROPOSAL':
      return {
        ...state,
        activeProposal: null
      };

    case 'ADD_CROWD_FAVOR':
      const oldFavor = state.gauntletState.favor;
      const newFavor = Math.min(100, Math.max(0, oldFavor + action.payload));

      const thresholds = [20, 40, 60, 80, 100];
      let chatMsg = null;
      let rewardAction = null;

      thresholds.forEach(t => {
        if (oldFavor < t && newFavor >= t) {
          chatMsg = `Crowd Favor reached ${t}! Reward unlocked!`;
          rewardAction = 'HEAL_ALL';
        }
      });

      let rewardCharacters = state.characters;
      if (rewardAction === 'HEAL_ALL') {
        rewardCharacters = state.characters.map(c =>
          c.isPlayer ? { ...c, hp: Math.min(c.maxHp, c.hp + 5) } : c
        );
      }

      let newRightPanel = state.rightPanel;
      if (chatMsg) {
        newRightPanel = {
          ...state.rightPanel,
          chatLogs: [...state.rightPanel.chatLogs, {
            sender: 'Announcer',
            text: chatMsg,
            type: 'system',
            timestamp: Date.now()
          }]
        };
      }

      return {
        ...state,
        characters: rewardCharacters,
        rightPanel: newRightPanel,
        gauntletState: {
          ...state.gauntletState,
          favor: newFavor
        }
      };

    case 'ASSIGN_SECRET_GOAL':
      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          goals: {
            ...state.gauntletState.goals,
            [action.payload.characterId]: {
              ...action.payload.goal,
              progress: 0,
              completed: false
            }
          }
        }
      };

    case 'UPDATE_GOAL_PROGRESS': {
      const currentGoal = state.gauntletState.goals[action.payload.characterId];
      if (!currentGoal) return state;

      const wasCompleted = currentGoal.completed;
      const isNowCompleted = action.payload.completed;
      const justCompleted = !wasCompleted && isNowCompleted;

      let newTokens = state.gauntletState.sponsorTokens || 0;
      if (justCompleted) {
        newTokens += 1;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          sponsorTokens: newTokens,
          goals: {
            ...state.gauntletState.goals,
            [action.payload.characterId]: {
              ...currentGoal,
              progress: action.payload.progress,
              completed: action.payload.completed
            }
          }
        }
      };
    }

    // Storage system for merchant layaway
    case 'ADD_TO_STORAGE': {
      const { characterId, item, merchantId, price, depositPaid = 0, depositRate = 0, depositBreakdown = [], reservationTotal } = action.payload;
      const currentStorage = state.gauntletState?.playerStorage?.[characterId] || [];

      // Max 4 slots per player
      if (currentStorage.length >= 4) {
        console.log('[uiReducer] Storage full for character:', characterId);
        return state;
      }

      if (currentStorage.some(slot => slot.item?.id === item?.id && slot.merchantId === merchantId)) {
        return state;
      }

      const reservedQuantity = Math.max(1, Math.floor(Number(item?.quantity) || 1));

      console.log('[uiReducer] Adding item to storage:', {
        characterId,
        itemName: item?.name,
        merchantId,
        price
      });

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          playerStorage: {
            ...state.gauntletState?.playerStorage,
            [characterId]: [...currentStorage, {
              item: { ...item, quantity: reservedQuantity },
              merchantId,
              reservedPrice: price,
              reservedQuantity,
              depositPaid,
              depositRate,
              depositBreakdown,
              reservationTotal: reservationTotal ?? price * reservedQuantity
            }]
          }
        }
      };
    }

    case 'UPDATE_STORAGE_QUANTITY': {
      const { characterId, slotIndex, quantity, depositPaid } = action.payload;
      const currentStorage = state.gauntletState?.playerStorage?.[characterId] || [];
      const remainingQuantity = Math.max(0, Math.floor(Number(quantity) || 0));

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          playerStorage: {
            ...state.gauntletState?.playerStorage,
            [characterId]: remainingQuantity === 0
              ? currentStorage.filter((_, index) => index !== slotIndex)
              : currentStorage.map((slot, index) => index === slotIndex
                ? {
                    ...slot,
                    reservedQuantity: remainingQuantity,
                    ...(depositPaid !== undefined && { depositPaid }),
                    item: { ...slot.item, quantity: remainingQuantity }
                  }
                : slot)
          }
        }
      };
    }

    case 'REMOVE_FROM_STORAGE': {
      const { characterId, slotIndex } = action.payload;
      const currentStorage = state.gauntletState?.playerStorage?.[characterId] || [];

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          playerStorage: {
            ...state.gauntletState?.playerStorage,
            [characterId]: currentStorage.filter((_, i) => i !== slotIndex)
          }
        }
      };
    }

    case 'RESET_GAME_FOR_DEMO':
      return {
        ...state,
        characters: [],
        playerCharacters: new Map(),
        enemies: [],
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1,
        activeCharacterId: null,
        pcSheets: new Map(),
        characterSheets: new Map(),
        // Clear any stale dice results
        currentDiceRoll: null,
        // Clear combat panel state - combatants reference tokens that no longer exist
        rightPanel: {
          ...state.rightPanel,
          combatants: [],
          combatActive: false,
          currentTurn: 0,
          round: 1
        }
      };

    case 'RESET_GAME_FOR_GAUNTLET':
      return {
        ...state,
        characters: [],
        playerCharacters: new Map(),
        enemies: [],
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1,
        activeCharacterId: null,
        pcSheets: new Map(),
        characterSheets: new Map(),
        // Clear any stale dice results
        currentDiceRoll: null,
        // Clear all HUD chat/dice/combat logs and combat panel state for the new Gauntlet run
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [],
          diceRolls: [],
          combatants: [],
          combatActive: false,
          currentTurn: 0,
          round: 1
        }
      };

    case 'LOAD_SAVED_GAME':
      // Complete state reset when loading a saved game
      // This ensures no leftover UI state, popups, or windows from the current game
      return {
        ...state,
        ...action.payload,
        // Close menu
        menuOpen: false,

        // Reset all transient UI state
        isDragging: false,
        selectedChar: null,
        highlightedEntity: null,
        activeCharacterId: null,

        // Clear targeting and movement modes
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
        movementMode: { active: false, characterId: null },
        pendingMovement: null,
        showMovementGrid: false,

        // Clear pending actions and prompts
        pendingAction: null,
        lastSpellCast: null,
        pendingRaceApplication: null,
        pendingClassApplication: null,

        // Clear any stale dice results from saved games
        currentDiceRoll: null,
        diceState: {
          active: false,
          notation: null,
          autoRoll: true,
          onComplete: null,
          result: null,
          rollTrigger: 0,
          position: 'center',
          diceRollLocation: 'inward',
          rollerId: null,
          rollerName: null,
          rollerToken: null,
          rollType: null,
          rollLabel: null,
          modifier: 0,
          diceColor: null,
          diceTextColor: null,
          diceScale: null,
          showPopup: false,
          popupDuration: 3000
        },

        // Clear action result popup
        actionResultPopup: {
          visible: false,
          actionType: null,
          attacker: null,
          target: null,
          result: null,
          damage: null,
          rollData: null,
          timestamp: null
        },

        // Clear turn notification
        turnNotification: {
          visible: false,
          entity: null,
          actionText: null,
          isPlayerTurn: false,
          rollInfo: null,
          duration: 4000
        },

        // Close all character sheets (they should be recreated from saved data)
        pcSheets: action.payload.pcSheets || new Map(),
        characterSheets: action.payload.characterSheets || new Map(),

        // Reset zoom and pan to loaded state or defaults
        zoomScale: action.payload.zoomScale || 1.0,
        panOffsetX: action.payload.panOffsetX || 0,
        panOffsetY: action.payload.panOffsetY || 0,

        // Close spell casting overlay
        spellCastingState: null,

        // Reset edit mode
        editMode: false,

        // Reset wall drawing mode
        wallDrawingMode: false,
        wallDrawingState: null
      };

    case 'SET_WEATHER_EFFECT':
      return {
        ...state,
        weatherEffect: {
          type: action.payload.type,
          intensity: action.payload.intensity
        }
      };

    case 'CLEAR_WEATHER':
      return {
        ...state,
        weatherEffect: {
          type: 'none',
          intensity: 0
        },
        // Also clear all multi-effect states
        weatherEffects: {
          rain: { enabled: false, intensity: 0.5, scale: 1.0, perspective: 'side-view' },
          snow: { enabled: false, intensity: 0.5, scale: 1.0, perspective: 'side-view' },
          dust: { enabled: false, intensity: 0.5, scale: 1.0 },
          clouds: { enabled: false, intensity: 0.7, scale: 1.0 },
          fog: { enabled: false, intensity: 0.4, scale: 1.0 },
          leaves: { enabled: false, intensity: 0.5, scale: 1.0 }
        }
      };

    case 'TOGGLE_WEATHER_MENU':
      return {
        ...state,
        showWeatherMenu: action.payload !== undefined ? action.payload : !state.showWeatherMenu
      };

    // New multi-effect weather actions
    case 'TOGGLE_WEATHER_EFFECT': {
      const { effectType, enabled } = action.payload;
      return {
        ...state,
        weatherEffects: {
          ...state.weatherEffects,
          [effectType]: {
            ...state.weatherEffects[effectType],
            enabled: enabled !== undefined ? enabled : !state.weatherEffects[effectType]?.enabled
          }
        }
      };
    }

    case 'SET_EFFECT_INTENSITY': {
      const { effectType, intensity } = action.payload;
      return {
        ...state,
        weatherEffects: {
          ...state.weatherEffects,
          [effectType]: {
            ...state.weatherEffects[effectType],
            intensity: Math.max(0, Math.min(1, intensity))
          }
        }
      };
    }

    case 'SET_EFFECT_SCALE': {
      const { effectType, scale } = action.payload;
      return {
        ...state,
        weatherEffects: {
          ...state.weatherEffects,
          [effectType]: {
            ...state.weatherEffects[effectType],
            scale: Math.max(0.1, Math.min(2.0, scale))
          }
        }
      };
    }

    case 'SET_EFFECT_PERSPECTIVE': {
      const { effectType, perspective } = action.payload;
      return {
        ...state,
        weatherEffects: {
          ...state.weatherEffects,
          [effectType]: {
            ...state.weatherEffects[effectType],
            perspective
          }
        }
      };
    }

    case 'SET_WEATHER_EFFECTS':
      return {
        ...state,
        weatherEffects: {
          ...state.weatherEffects,
          ...action.payload
        }
      };

    // Time of Day actions
    case 'SET_TIME_OF_DAY':
      return {
        ...state,
        timeOfDay: {
          ...state.timeOfDay,
          preset: action.payload.preset
        }
      };

    case 'SET_CUSTOM_DARKNESS':
      return {
        ...state,
        timeOfDay: {
          ...state.timeOfDay,
          customDarkness: Math.max(0, Math.min(1, action.payload))
        }
      };

    case 'SET_TIME_OF_DAY_ENABLED':
      return {
        ...state,
        timeOfDay: {
          ...state.timeOfDay,
          enabled: action.payload
        }
      };

    case 'SHOW_MONSTER_SUGGESTION':
      return {
        ...state,
        monsterSuggestionState: {
          active: true,
          enemyId: action.payload.enemyId,
          suggestions: action.payload.suggestions || [],
          hoveredSuggestionIndex: null
        }
      };

    case 'HIDE_MONSTER_SUGGESTION':
      return {
        ...state,
        monsterSuggestionState: {
          active: false,
          enemyId: null,
          suggestions: [],
          hoveredSuggestionIndex: null
        },
        pendingMonsterAction: null,
        resumeAITurnFlag: null
      };

    case 'SET_HOVERED_MONSTER_SUGGESTION':
      return {
        ...state,
        monsterSuggestionState: {
          ...state.monsterSuggestionState,
          hoveredSuggestionIndex: action.payload
        }
      };

    case 'EXECUTE_SUGGESTED_ACTION':
      return {
        ...state,
        pendingMonsterAction: {
          enemyId: action.payload.enemyId,
          suggestion: action.payload.suggestion,
          timestamp: Date.now()
        }
      };

    case 'RESUME_AI_TURN':
      return {
        ...state,
        resumeAITurnFlag: {
          enemyId: action.payload.enemyId,
          timestamp: Date.now()
        }
      };

    case 'CLEAR_PENDING_MONSTER_ACTION':
      return {
        ...state,
        pendingMonsterAction: null,
        resumeAITurnFlag: null
      };

    case 'LOAD_SCENE':
    case 'REMOTE_SCENE_ACTIVATED': {
      const scene = action.type === 'REMOTE_SCENE_ACTIVATED' ? action.payload.scene : action.payload;

      // Close menu so GM can see the change
      const newMenuState = false;

      // Rebuild sight blocking grid based on the newly loaded walls and grid
      let updatedSightBlockingGrid = new Map();
      const loadedGridConfig = scene.gridConfiguration || state.gridConfiguration;

      if (scene.mapWalls && scene.mapDataDimensions) {
        const gridMaxX = loadedGridConfig.gridColumns - 1;
        const gridMaxY = loadedGridConfig.gridRows - 1;

        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            updatedSightBlockingGrid.set(`${x},${y}`, false);
          }
        }

        const sightBlockingWalls = scene.mapWalls.filter(w => w.sight || w.sense === 1 || w.sense === 2);
        const dimensions = scene.mapDataDimensions;

        if (dimensions.wallExtents) {
          const padding = dimensions.padding || 0;
          const paddingOffsetX = (dimensions.width || 0) * padding;
          const paddingOffsetY = (dimensions.height || 0) * padding;
          const wallExtents = dimensions.wallExtents;
          const wallWidth = wallExtents.maxX - wallExtents.minX;
          const wallHeight = wallExtents.maxY - wallExtents.minY;

          sightBlockingWalls.forEach(wall => {
            if (!wall.c || wall.c.length !== 4) return;
            const [x0, y0, x1, y1] = wall.c;

            const adjustedX0 = x0 - paddingOffsetX;
            const adjustedY0 = y0 - paddingOffsetY;
            const adjustedX1 = x1 - paddingOffsetX;
            const adjustedY1 = y1 - paddingOffsetY;

            const relativeX0 = adjustedX0 - wallExtents.minX;
            const relativeY0 = adjustedY0 - wallExtents.minY;
            const relativeX1 = adjustedX1 - wallExtents.minX;
            const relativeY1 = adjustedY1 - wallExtents.minY;

            const gridX0 = Math.floor((relativeX0 / wallWidth) * loadedGridConfig.gridColumns);
            const gridY0 = Math.floor((relativeY0 / wallHeight) * loadedGridConfig.gridRows);
            const gridX1 = Math.floor((relativeX1 / wallWidth) * loadedGridConfig.gridColumns);
            const gridY1 = Math.floor((relativeY1 / wallHeight) * loadedGridConfig.gridRows);

            let x = gridX0, y = gridY0;
            const dx = Math.abs(gridX1 - gridX0), dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1, sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;

            while (true) {
              if (x >= 0 && x < loadedGridConfig.gridColumns && y >= 0 && y < loadedGridConfig.gridRows) {
                updatedSightBlockingGrid.set(`${x},${y}`, true);
              }
              if (x === gridX1 && y === gridY1) break;
              const e2 = 2 * err;
              if (e2 > -dy) { err -= dy; x += sx; }
              if (e2 < dx) { err += dx; y += sy; }
            }
          });
        }
      }

      return {
        ...state,
        selectedMap: scene.mapPath !== undefined ? scene.mapPath : state.selectedMap,
        mapDataDimensions: scene.mapDataDimensions !== undefined ? scene.mapDataDimensions : state.mapDataDimensions,
        mapWalls: scene.mapWalls !== undefined ? scene.mapWalls : state.mapWalls,
        doors: scene.doors !== undefined ? scene.doors : state.doors,
        gridConfiguration: scene.gridConfiguration !== undefined ? scene.gridConfiguration : state.gridConfiguration,
        mapDimensions: scene.gridConfiguration ? { width: scene.gridConfiguration.gridColumns, height: scene.gridConfiguration.gridRows } : state.mapDimensions,
        mapZones: scene.mapZones !== undefined ? scene.mapZones : state.mapZones,
        characters: scene.characters !== undefined ? scene.characters : state.characters,
        enemies: scene.enemies !== undefined ? scene.enemies : state.enemies,
        floorItems: scene.floorItems !== undefined ? scene.floorItems : state.floorItems,
        floorItemCaches: scene.floorItemCaches !== undefined ? scene.floorItemCaches : (state.floorItemCaches || []),
        weatherEffects: scene.weatherEffects !== undefined ? scene.weatherEffects : state.weatherEffects,
        timeOfDay: scene.timeOfDay !== undefined ? scene.timeOfDay : state.timeOfDay,
        sightBlockingGrid: updatedSightBlockingGrid,

        // Reset volatile state that would carry over weirdly
        menuOpen: newMenuState,
        activeCharacterId: null,
        selectedChar: null,
        targetingMode: { active: false },
        movementMode: { active: false },
        pendingAction: null,
        visibleCells: new Set(),
        exploredCells: new Set(),
        visionPolygons: []
      };
    }

    case 'SAVE_SCENE': {
      const newScene = {
        id: `scene_${Date.now()}`,
        timestamp: Date.now(),
        ...action.payload
      };
      const updatedScenes = [...(state.savedScenes || []), newScene];
      localStorage.setItem('neonStrikersSavedScenes', JSON.stringify(updatedScenes));
      return {
        ...state,
        savedScenes: updatedScenes
      };
    }

    case 'UPDATE_SCENE': {
      const updatedScenes = (state.savedScenes || []).map(scene =>
        scene.id === action.payload.sceneId ? { ...scene, ...action.payload.updates } : scene
      );
      localStorage.setItem('neonStrikersSavedScenes', JSON.stringify(updatedScenes));
      return {
        ...state,
        savedScenes: updatedScenes
      };
    }

    case 'DELETE_SCENE': {
      const updatedScenes = (state.savedScenes || []).filter(scene => scene.id !== action.payload.sceneId);
      localStorage.setItem('neonStrikersSavedScenes', JSON.stringify(updatedScenes));
      return {
        ...state,
        savedScenes: updatedScenes
      };
    }

    // ═══════════════════════════════════════════════════════════════════
    // MERCHANT BARTER SESSION (default-mode, non-Gauntlet)
    // ═══════════════════════════════════════════════════════════════════
    case 'OPEN_BARTER_SESSION':
      return {
        ...state,
        activeBarter: {
          merchantEntityId: action.payload.merchantEntityId,
          playerCharacterId: action.payload.playerCharacterId,
          position: action.payload.position || null, // { x, y } or null for auto
        }
      };

    case 'CLOSE_BARTER_SESSION':
      return {
        ...state,
        activeBarter: null,
      };

    case 'SET_BARTER_POSITION':
      return {
        ...state,
        activeBarter: state.activeBarter ? {
          ...state.activeBarter,
          position: action.payload, // { x, y }
        } : null,
      };

    case 'OPEN_MERCHANT_CONFIG':
      return {
        ...state,
        merchantConfigTarget: action.payload.entityId || null,
      };

    case 'CLOSE_MERCHANT_CONFIG':
      return {
        ...state,
        merchantConfigTarget: null,
      };

    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
