/**
 * Combat Reducer - Handles combat, movement, targeting, map, and door actions
 */

import { wallBlocksSight } from '../../../utils/mapLoader';
import { calculatePhysicalGridSize } from '../coordinateUtils';
import { checkGauntletGoal } from '../../../components/Gauntlet/GauntletLogic';
import { initializeCrowdFavor, createFavorHistoryEntry, updateFavorFromCombatEvent } from '../../../utils/crowdFavorCalculation';
import { resolveShowboat, getAvailableShowboatOptions, buildCombatContext } from '../../../systems/ShowboatSystem';
import { 
  attemptGrapple, 
  attemptShove, 
  attemptEscapeGrapple, 
  resolveSavingThrow,
  resolveSkillCheck,
  resolveAbilityCheck,
  resolveContestedCheck,
  CONTEST_TYPES
} from '../../../systems/ContestSystem';
import { updateGridConfiguration } from '../../../utils/coordinateTransform';

/**
 * Combat and map-related action types handled by this reducer:
 * - SELECT_CHARACTER, HIGHLIGHT_ENTITY, MOVE_CHARACTER
 * - START_COMBAT, END_COMBAT, ADVANCE_TURN, INCREMENT_ACTIONS
 * - UPDATE_HEALTH, UPDATE_HP, UPDATE_STAMINA, COMBAT_LOG, ENTITY_DEFEATED
 * - SET_MOVEMENT_MODE, SET_TARGETING_MODE, SET_INTERACTION_MODE
 * - CANCEL_ALL_MODES, SET_PENDING_MOVEMENT, CONFIRM_MOVEMENT, CANCEL_PENDING_MOVEMENT
 * - RELOAD_WEAPON
 * - UPDATE_FOW, SET_VISION_SYSTEM, UPDATE_EXPLORED_CELLS, CLEAR_EXPLORED_CELLS
 * - SET_MAP, UPDATE_GRID_CONFIGURATION, LOAD_MAP_DATA
 * - TOGGLE_DOOR
 */

export const combatReducer = (state, action) => {
  switch (action.type) {
    case 'SELECT_CHARACTER':
      return { ...state, selectedChar: action.payload };
    
    case 'HIGHLIGHT_ENTITY':
      return { ...state, highlightedEntity: action.payload };
    
    case 'MOVE_CHARACTER':
      // Support both payload.characterId (direct) and selectedChar (fallback)
      const moveTargetId = action.payload.characterId || state.selectedChar?.id;
      
      // Find the character to move from characters, enemies, or selectedChar
      let charToMove = state.characters.find(c => c.id === moveTargetId) ||
                       state.enemies.find(e => e.id === moveTargetId) ||
                       state.selectedChar;
      
      if (!charToMove) {
        console.warn('[Combat] MOVE_CHARACTER: No character found to move');
        return state;
      }
      
      const movedChar = { 
        ...charToMove, 
        gridX: action.payload.gridX, 
        gridY: action.payload.gridY 
      };
      
      // Update the character in whichever array it belongs to (compare by ID)
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === charToMove.id
            ? movedChar
            : char
        ),
        enemies: state.enemies.map(enemy =>
          enemy.id === charToMove.id
            ? movedChar
            : enemy
        ),
        selectedChar: state.selectedChar?.id === charToMove.id ? movedChar : state.selectedChar
      };
    
    case 'START_COMBAT':
      return {
        ...state,
        combatState: 'rolling_initiative',
        turnOrder: action.payload?.turnOrder || [],
        currentTurnIndex: 0
      };
    
    case 'END_COMBAT':
      return {
        ...state,
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1
      };
    
    case 'SET_TURN_ORDER':
      // Set the initiative order from initiative rolls
      return {
        ...state,
        turnOrder: action.payload,
        combatState: 'active'
      };
    
    case 'SET_CURRENT_TURN':
      // Set the current turn to a specific combatant
      const { characterId, turnIndex } = action.payload;
      const targetIndex = turnIndex !== undefined 
        ? turnIndex 
        : state.turnOrder.findIndex(t => t.id === characterId);
      
      // Find and auto-select the character if it's a player
      const targetEntity = state.turnOrder[targetIndex];
      const autoSelectChar = targetEntity?.isPlayer ? targetEntity : state.selectedChar;
      
      return {
        ...state,
        currentTurnIndex: targetIndex >= 0 ? targetIndex : 0,
        actionsTakenThisTurn: 0,
        bonusMovementSquares: 0,
        bonusMovementSquaresUsedThisTurn: 0,
        selectedChar: autoSelectChar
      };
    
    case 'SHOW_TURN_NOTIFICATION':
      // Show a turn notification popup
      return {
        ...state,
        turnNotification: {
          visible: true,
          characterId: action.payload.characterId,
          characterName: action.payload.characterName,
          isPlayer: action.payload.isPlayer,
          timestamp: Date.now()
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

    case 'ADVANCE_TURN':
      const nextIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
      const nextEntity = state.turnOrder[nextIndex];
      
      // Auto-select player characters when their turn starts
      const selectedChar = nextEntity?.isPlayer ? nextEntity : state.selectedChar;
      
      return {
        ...state,
        currentTurnIndex: nextIndex,
        actionsTakenThisTurn: 0,
        bonusMovementSquares: 0,
        bonusMovementSquaresUsedThisTurn: 0,
        selectedChar
      };
    
    case 'END_AI_TURN':
      // Handle end of AI turn - the turn advancement is handled by the calling code
      // This action is dispatched by NewAIController after completing AI actions
      console.log('[Combat] AI turn ended for:', action.payload?.enemyId);
      return {
        ...state,
        // Mark that AI has finished its turn - can be used by TutorialFightManager to trigger ADVANCE_TURN
        lastAITurnEnded: {
          enemyId: action.payload?.enemyId,
          timestamp: Date.now()
        }
      };
    
    case 'INCREMENT_ACTIONS':
      return {
        ...state,
        actionsTakenThisTurn: state.actionsTakenThisTurn + 1
      };
    
    case 'UPDATE_HEALTH':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.charId
            ? { ...char, hp: Math.max(0, Math.min(char.maxHp, action.payload.hp)) }
            : char
        ),
        enemies: state.enemies.map(enemy =>
          enemy.id === action.payload.charId
            ? { ...enemy, hp: Math.max(0, Math.min(enemy.maxHp, action.payload.hp)) }
            : enemy
        )
      };
    
    case 'UPDATE_HP':
      // Goal Check: Damage Ally
      let gauntletStateUpdateHP = state.gauntletState;
      if (state.gauntletModeActive && action.payload.newHp <= 0) {
          const killer = state.turnOrder[state.currentTurnIndex];
          if (killer && killer.isPlayer) {
              const goal = state.gauntletState.goals[killer.id];
              if (goal && !goal.completed) {
                  const check = checkGauntletGoal(goal, { type: 'kill' }, goal.progress);
                  if (check.completed || check.progress !== goal.progress) {
                       gauntletStateUpdateHP = {
                           ...gauntletStateUpdateHP,
                           goals: {
                               ...gauntletStateUpdateHP.goals,
                               [killer.id]: { ...goal, progress: check.progress, completed: check.completed }
                           }
                       };
                  }
              }
          }
      }

      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.entityId
            ? { ...char, hp: Math.max(0, Math.min(char.maxHp, action.payload.newHp)) }
            : char
        ),
        enemies: state.enemies.map(enemy =>
          enemy.id === action.payload.entityId
            ? { ...enemy, hp: Math.max(0, Math.min(enemy.maxHp, action.payload.newHp)) }
            : enemy
        ),
        gauntletState: gauntletStateUpdateHP
      };
    
    case 'COMBAT_LOG':
      return state;
    
    case 'ENTITY_DEFEATED':
      return state;
    
    case 'UPDATE_STAMINA':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.charId
            ? { ...char, sp: Math.max(0, Math.min(char.maxSp, action.payload.sp)) }
            : char
        )
      };
    
    case 'CANCEL_ALL_MODES':
      return {
        ...state,
        movementMode: { active: false, characterId: null },
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
        interactionMode: { active: false, characterId: null, range: 0 },
        pendingMovement: null
      };
    
    case 'SET_PENDING_MOVEMENT':
      return {
        ...state,
        pendingMovement: action.payload
      };
    
    case 'CONFIRM_MOVEMENT':
      return {
        ...state,
        pendingMovement: null,
        movementMode: { active: false, characterId: null },
        actionsTakenThisTurn: state.actionsTakenThisTurn + 1
      };
    
    case 'CANCEL_PENDING_MOVEMENT':
      if (state.pendingMovement) {
        return {
          ...state,
          characters: state.characters.map(char =>
            char.id === state.pendingMovement.characterId
              ? { ...char, gridX: state.pendingMovement.fromX, gridY: state.pendingMovement.fromY }
              : char
          ),
          pendingMovement: null
        };
      }
      return { ...state, pendingMovement: null };
    
    case 'RELOAD_WEAPON':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.characterId
            ? {
                ...char,
                inventory: {
                  ...char.inventory,
                  equipped: {
                    ...char.inventory?.equipped,
                    main_hand: char.inventory?.equipped?.main_hand
                      ? {
                          ...char.inventory.equipped.main_hand,
                          currentAmmo: action.payload.newAmmo
                        }
                      : char.inventory?.equipped?.main_hand
                  }
                }
              }
            : char
        )
      };
    
    case 'SET_MOVEMENT_MODE':
      return {
        ...state,
        movementMode: {
          active: action.payload.active,
          characterId: action.payload.characterId
        }
      };
    
    case 'SET_TARGETING_MODE':
      return {
        ...state,
        targetingMode: {
          active: action.payload.active,
          attackType: action.payload.attackType,
          characterId: action.payload.characterId,
          range: action.payload.range,
          aoeSize: action.payload.aoeSize
        }
      };
    
    case 'SET_INTERACTION_MODE':
      return {
        ...state,
        interactionMode: {
          active: action.payload.active,
          characterId: action.payload.characterId,
          range: action.payload.range
        }
      };
    
    case 'UPDATE_EXPLORED_CELLS':
      return {
        ...state,
        exploredCells: action.payload
      };
    
    case 'CLEAR_EXPLORED_CELLS':
      return {
        ...state,
        exploredCells: new Set()
      };
    
    case 'TOGGLE_DOOR':
      const doorId = action.payload;
      const updatedWalls = state.mapWalls.map(wall => {
        if (wall._id === doorId && (wall.door === 1 || wall.door === 2)) {
          return {
            ...wall,
            ds: wall.ds === 0 ? 1 : 0
          };
        }
        return wall;
      });
      
      const updatedDoors = state.doors.map(door => {
        if (door._id === doorId) {
          return {
            ...door,
            ds: door.ds === 0 ? 1 : 0
          };
        }
        return door;
      });
      
      return {
        ...state,
        mapWalls: updatedWalls,
        doors: updatedDoors
      };
    
    case 'UPDATE_FOW':
      return {
        ...state,
        visibleCells: action.payload.visibleCells,
        visionPolygons: action.payload.visionPolygons
      };
    
    case 'SET_VISION_SYSTEM':
      return {
        ...state,
        visionSystem: action.payload,
        settings: { ...state.settings, visionSystem: action.payload }
      };
    
    case 'SET_MAP':
      // Handle both string mapId and object {mapPath, isVideo, gridSize} payloads
      if (typeof action.payload === 'object' && action.payload.mapPath) {
        // Direct map path mode (used by Gauntlet/Tutorial)
        return { 
          ...state, 
          selectedMap: action.payload.mapPath,
          currentMapConfig: action.payload // Store full config for video maps
        };
      }
      return { ...state, selectedMap: action.payload };
    
    case 'UPDATE_GRID_CONFIGURATION':
      const updatedConfig = {
        ...state.gridConfiguration,
        ...action.payload
      };
      
      // Check if we're in free grid mode - in this mode, state.gridSize is the USER's base input
      // and should NOT be synced with the rendered gridCellSize (which is scaled)
      const isFreeGridMode = state.settings?.physicalGridSize === 'freegrid';
      
      // Sync root-level gridSize with gridConfiguration.gridCellSize for backwards compatibility
      // BUT NOT in free grid mode, where gridSize is the user's base input
      const updatedGridSize = (!isFreeGridMode && action.payload.gridCellSize !== undefined)
        ? action.payload.gridCellSize 
        : state.gridSize;
      
      // Sync root-level grid offsets with gridConfiguration for backwards compatibility
      const updatedGridOffsetX = action.payload.gridOffsetX !== undefined
        ? action.payload.gridOffsetX
        : state.gridOffsetX;
      const updatedGridOffsetY = action.payload.gridOffsetY !== undefined
        ? action.payload.gridOffsetY
        : state.gridOffsetY;
      
      // Always recalculate sight blocking grid if grid configuration changes, even if only offsets change
      let recalculatedSightBlockingGrid = state.sightBlockingGrid;
      const gridDimensionsChanged =
        action.payload.gridColumns !== undefined ||
        action.payload.gridRows !== undefined ||
        action.payload.gridOffsetX !== undefined ||
        action.payload.gridOffsetY !== undefined;
      
      if (gridDimensionsChanged && state.mapWalls && state.mapDataDimensions) {
        console.log('[GridConfig] Recalculating sight blocking grid due to configuration change');
        recalculatedSightBlockingGrid = new Map();
        const gridMaxX = (action.payload.gridColumns || state.gridConfiguration.gridColumns) - 1;
        const gridMaxY = (action.payload.gridRows || state.gridConfiguration.gridRows) - 1;
        
        // Initialize all cells as not blocked
        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            recalculatedSightBlockingGrid.set(`${x},${y}`, false);
          }
        }
        
        // Mark cells occupied by sight-blocking walls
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
            
            // Convert wall coordinates to grid cells
            const adjustedX0 = x0 - paddingOffsetX;
            const adjustedY0 = y0 - paddingOffsetY;
            const adjustedX1 = x1 - paddingOffsetX;
            const adjustedY1 = y1 - paddingOffsetY;
            
            const relativeX0 = adjustedX0 - wallExtents.minX;
            const relativeY0 = adjustedY0 - wallExtents.minY;
            const relativeX1 = adjustedX1 - wallExtents.minX;
            const relativeY1 = adjustedY1 - wallExtents.minY;
            
            const gridX0 = Math.floor((relativeX0 / wallWidth) * updatedConfig.gridColumns);
            const gridY0 = Math.floor((relativeY0 / wallHeight) * updatedConfig.gridRows);
            const gridX1 = Math.floor((relativeX1 / wallWidth) * updatedConfig.gridColumns);
            const gridY1 = Math.floor((relativeY1 / wallHeight) * updatedConfig.gridRows);
            
            // Use Bresenham's line algorithm to mark all cells along the wall
            let x = gridX0;
            let y = gridY0;
            const dx = Math.abs(gridX1 - gridX0);
            const dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1;
            const sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;
            
            while (true) {
              if (x >= 0 && x < updatedConfig.gridColumns && y >= 0 && y < updatedConfig.gridRows) {
                recalculatedSightBlockingGrid.set(`${x},${y}`, true);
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
      
      return {
        ...state,
        gridConfiguration: updatedConfig,
        gridSize: updatedGridSize,
        gridOffsetX: updatedGridOffsetX,
        gridOffsetY: updatedGridOffsetY,
        sightBlockingGrid: recalculatedSightBlockingGrid,
        // Update mapDimensions to match new grid dimensions for pathfinding bounds
        mapDimensions: { 
          width: updatedConfig.gridColumns || state.mapDimensions?.width, 
          height: updatedConfig.gridRows || state.mapDimensions?.height 
        }
      };
    
    case 'LOAD_CUSTOM_JSON_WALLS':
      // Load custom JSON wall data (similar to LOAD_MAP_DATA but for custom JSON files)
      const customJsonData = action.payload;
      const customSightBlockingGrid = new Map();
      
      // Calculate grid configuration from custom JSON data
      const customDimensions = customJsonData.dimensions;
      
      // Use existing grid config or calculate from custom data
      let customGridConfig = { ...state.gridConfiguration };
      if (customDimensions) {
        const gridSize = state.gridSize || customDimensions.gridSize || 55;
        
        let mapPixelWidth = customDimensions.width || 1920;
        let mapPixelHeight = customDimensions.height || 1080;
        
        const isFreeGrid = state.settings.physicalGridSize === 'freegrid';
        let calculatedCols, calculatedRows;
        
        if (isFreeGrid) {
          calculatedCols = Math.floor(window.innerWidth / gridSize);
          calculatedRows = Math.floor(window.innerHeight / gridSize);
        } else {
          const canvasWidth = window.innerWidth;
          const canvasHeight = window.innerHeight;
          const mapAspect = mapPixelWidth / mapPixelHeight;
          const canvasAspect = canvasWidth / canvasHeight;
          
          let renderedMapWidth, renderedMapHeight;
          if (canvasAspect > mapAspect) {
            renderedMapHeight = canvasHeight;
            renderedMapWidth = canvasHeight * mapAspect;
          } else {
            renderedMapWidth = canvasWidth;
            renderedMapHeight = canvasWidth / mapAspect;
          }
          
          calculatedCols = Math.round(renderedMapWidth / gridSize);
          calculatedRows = Math.round(renderedMapHeight / gridSize);
        }
        
        customGridConfig = {
          ...customGridConfig,
          gridColumns: calculatedCols,
          gridRows: calculatedRows,
          mapPixelWidth,
          mapPixelHeight,
          mapGridSize: gridSize,
          gridCellSize: gridSize,
          gridMode: 'auto'
        };
      }
      
      // Calculate sight blocking grid for custom walls
      if (customJsonData.walls && customJsonData.walls.length > 0) {
        const gridMaxX = customGridConfig.gridColumns - 1;
        const gridMaxY = customGridConfig.gridRows - 1;
        
        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            customSightBlockingGrid.set(`${x},${y}`, false);
          }
        }
        
        const sightBlockingWalls = customJsonData.walls.filter(wallBlocksSight);
        
        if (customDimensions && customDimensions.background) {
          const backgroundOffsetX = customDimensions.background.offsetX || 0;
          const backgroundOffsetY = customDimensions.background.offsetY || 0;
          
          sightBlockingWalls.forEach(wall => {
            if (!wall.c || wall.c.length !== 4) return;
            
            const [x0, y0, x1, y1] = wall.c;
            
            // Simple coordinate mapping
            const gridX0 = Math.floor((x0 / customDimensions.width) * customGridConfig.gridColumns);
            const gridY0 = Math.floor((y0 / customDimensions.height) * customGridConfig.gridRows);
            const gridX1 = Math.floor((x1 / customDimensions.width) * customGridConfig.gridColumns);
            const gridY1 = Math.floor((y1 / customDimensions.height) * customGridConfig.gridRows);
            
            // Use Bresenham's line algorithm to mark cells
            let x = gridX0;
            let y = gridY0;
            const dx = Math.abs(gridX1 - gridX0);
            const dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1;
            const sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;
            
            while (true) {
              if (x >= 0 && x < customGridConfig.gridColumns && y >= 0 && y < customGridConfig.gridRows) {
                customSightBlockingGrid.set(`${x},${y}`, true);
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
      
      return {
        ...state,
        mapWalls: customJsonData.walls || [],
        doors: customJsonData.doors || [],
        mapDataDimensions: customDimensions || null,
        sightBlockingGrid: customSightBlockingGrid,
        mapDataLoaded: true,
        gridConfiguration: customGridConfig,
        mapDimensions: { width: customGridConfig.gridColumns, height: customGridConfig.gridRows }
      };
    
    case 'LOAD_MAP_DATA':
      const sightBlockingGrid = new Map();
      
      // Calculate grid configuration from map data
      const mapData = action.payload;
      const dimensions = mapData.dimensions;
      
      // Calculate dynamic grid dimensions based on canvas size, not map data
      let newGridConfig = { ...state.gridConfiguration };
      if (dimensions) {
        // Use the grid size from map data or default
        const gridSize = state.gridSize || dimensions.gridSize || 55;
        
        // Store the original map dimensions for coordinate transformations
        let mapPixelWidth = dimensions.width || 1920;
        let mapPixelHeight = dimensions.height || 1080;
        
        // If walls extend beyond base dimensions, use wall extents for transformations
        if (dimensions.wallExtents) {
          const wallWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
          const wallHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;
          mapPixelWidth = Math.max(mapPixelWidth, wallWidth);
          mapPixelHeight = Math.max(mapPixelHeight, wallHeight);
        }
        
        // Calculate grid dimensions based on mode
        const isFreeGrid = state.settings.physicalGridSize === 'freegrid';
        let calculatedCols, calculatedRows;
        
        if (isFreeGrid) {
          // Free Grid mode: Use canvas/window size
          calculatedCols = Math.floor(window.innerWidth / gridSize);
          calculatedRows = Math.floor(window.innerHeight / gridSize);
        } else {
          // Calculate grid based on how the map will be rendered on canvas
          const canvasWidth = window.innerWidth;
          const canvasHeight = window.innerHeight;
          const mapAspect = mapPixelWidth / mapPixelHeight;
          const canvasAspect = canvasWidth / canvasHeight;
          
          // Calculate the actual rendered size of the map (object-fit: contain behavior)
          let renderedMapWidth, renderedMapHeight;
          if (canvasAspect > mapAspect) {
            renderedMapHeight = canvasHeight;
            renderedMapWidth = canvasHeight * mapAspect;
          } else {
            renderedMapWidth = canvasWidth;
            renderedMapHeight = canvasWidth / mapAspect;
          }
          
          // Calculate grid dimensions based on the rendered map size and grid cell size
          calculatedCols = Math.round(renderedMapWidth / gridSize);
          calculatedRows = Math.round(renderedMapHeight / gridSize);
        }
        
        newGridConfig = {
          ...newGridConfig,
          gridColumns: calculatedCols,
          gridRows: calculatedRows,
          mapPixelWidth,
          mapPixelHeight,
          mapGridSize: gridSize,
          gridCellSize: gridSize,
          gridMode: 'auto'
        };
      }
      
      // Calculate sight blocking grid if we have walls
      if (mapData.walls && mapData.walls.length > 0) {
        const gridMaxX = newGridConfig.gridColumns - 1;
        const gridMaxY = newGridConfig.gridRows - 1;
        
        // Initialize all cells as not blocked
        for (let y = 0; y <= gridMaxY; y++) {
          for (let x = 0; x <= gridMaxX; x++) {
            sightBlockingGrid.set(`${x},${y}`, false);
          }
        }
        
        // Mark cells occupied by sight-blocking walls
        const sightBlockingWalls = action.payload.walls.filter(wallBlocksSight);
        
        if (dimensions && dimensions.wallExtents) {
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
            
            const gridX0 = Math.floor((relativeX0 / wallWidth) * newGridConfig.gridColumns);
            const gridY0 = Math.floor((relativeY0 / wallHeight) * newGridConfig.gridRows);
            const gridX1 = Math.floor((relativeX1 / wallWidth) * newGridConfig.gridColumns);
            const gridY1 = Math.floor((relativeY1 / wallHeight) * newGridConfig.gridRows);
            
            // Use Bresenham's line algorithm to mark all cells along the wall
            let x = gridX0;
            let y = gridY0;
            const dx = Math.abs(gridX1 - gridX0);
            const dy = Math.abs(gridY1 - gridY0);
            const sx = gridX0 < gridX1 ? 1 : -1;
            const sy = gridY0 < gridY1 ? 1 : -1;
            let err = dx - dy;
            
            while (true) {
              if (x >= 0 && x < newGridConfig.gridColumns && y >= 0 && y < newGridConfig.gridRows) {
                sightBlockingGrid.set(`${x},${y}`, true);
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
      
      return {
        ...state,
        mapWalls: mapData.walls || [],
        doors: mapData.doors || [],
        mapDataDimensions: dimensions || null,
        sightBlockingGrid: sightBlockingGrid,
        mapDataLoaded: true,
        gridConfiguration: newGridConfig,
        // Sync root-level properties with gridConfiguration for backwards compatibility
        gridSize: newGridConfig.gridCellSize || state.gridSize,
        gridOffsetX: newGridConfig.gridOffsetX || state.gridOffsetX,
        gridOffsetY: newGridConfig.gridOffsetY || state.gridOffsetY,
        mapDimensions: { width: newGridConfig.gridColumns, height: newGridConfig.gridRows },
        // Add coordinate transformation helper functions to state
        mapPixelToGridCell: (mapX, mapY) => {
          if (!dimensions.wallExtents) {
            return {
              gridX: (mapX / newGridConfig.mapPixelWidth) * newGridConfig.gridColumns,
              gridY: (mapY / newGridConfig.mapPixelHeight) * newGridConfig.gridRows
            };
          }

          const wallWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
          const wallHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;
          const relativeX = mapX - dimensions.wallExtents.minX;
          const relativeY = mapY - dimensions.wallExtents.minY;

          const gridX = (relativeX / wallWidth) * newGridConfig.gridColumns;
          const gridY = (relativeY / wallHeight) * newGridConfig.gridRows;

          return { gridX, gridY };
        },

        gridCellToMapPixel: (gridX, gridY) => {
          if (!dimensions.wallExtents) {
            return {
              mapX: (gridX / newGridConfig.gridColumns) * newGridConfig.mapPixelWidth,
              mapY: (gridY / newGridConfig.gridRows) * newGridConfig.mapPixelHeight
            };
          }

          const wallWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
          const wallHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;

          const relativeX = (gridX / newGridConfig.gridColumns) * wallWidth;
          const relativeY = (gridY / newGridConfig.gridRows) * wallHeight;

          const mapX = relativeX + dimensions.wallExtents.minX;
          const mapY = relativeY + dimensions.wallExtents.minY;

          return { mapX, mapY };
        },

        gridCellToCanvasPixel: (gridX, gridY) => {
          return {
            canvasX: state.gridOffsetX + gridX * state.gridSize,
            canvasY: state.gridOffsetY + gridY * state.gridSize
          };
        },

        canvasPixelToGridCell: (canvasX, canvasY) => {
          return {
            gridX: (canvasX - state.gridOffsetX) / state.gridSize,
            gridY: (canvasY - state.gridOffsetY) / state.gridSize
          };
        },

        mapPixelToCanvasPixel: (mapX, mapY) => {
          const gridSpace = (mapX, mapY) => {
            if (!dimensions.wallExtents) {
              return {
                gridX: (mapX / newGridConfig.mapPixelWidth) * newGridConfig.gridColumns,
                gridY: (mapY / newGridConfig.mapPixelHeight) * newGridConfig.gridRows
              };
            }

            const wallWidth = dimensions.wallExtents.maxX - dimensions.wallExtents.minX;
            const wallHeight = dimensions.wallExtents.maxY - dimensions.wallExtents.minY;

            const relativeX = mapX - dimensions.wallExtents.minX;
            const relativeY = mapY - dimensions.wallExtents.minY;

            const gridX = (relativeX / wallWidth) * newGridConfig.gridColumns;
            const gridY = (relativeY / wallHeight) * newGridConfig.gridRows;

            return { gridX, gridY };
          };
          
          const gridSpaceResult = gridSpace(mapX, mapY);
          return {
            canvasX: state.gridOffsetX + gridSpaceResult.gridX * state.gridSize,
            canvasY: state.gridOffsetY + gridSpaceResult.gridY * state.gridSize
          };
        }
      };
    
    // ========================================================================
    // CROWD FAVOR ACTIONS
    // ========================================================================
    
    case 'INITIALIZE_CROWD_FAVOR':
      // Initialize crowd favor for a character at combat start
      const { characterId: initCharId, character: initChar } = action.payload;
      const initialFavor = initializeCrowdFavor(initChar, state.gauntletState);
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [initCharId]: initialFavor
        }
      };
    
    case 'UPDATE_CROWD_FAVOR':
      // Update crowd favor for a character
      const { characterId: favorCharId, change: favorChange, reason: favorReason, source: favorSource } = action.payload;
      const currentFavorState = state.crowdFavor[favorCharId] || { current: 25, starting: 25, history: [], combatStats: {} };
      const newFavorValue = Math.max(0, Math.min(100, currentFavorState.current + favorChange));
      const currentRound = state.rightPanel?.round || 1;
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [favorCharId]: {
            ...currentFavorState,
            current: newFavorValue,
            history: [
              ...currentFavorState.history,
              createFavorHistoryEntry(currentRound, favorChange, favorReason, favorSource)
            ]
          }
        }
      };
    
    case 'UPDATE_CROWD_FAVOR_COMBAT_STATS':
      // Update combat stats for crowd favor tracking
      const { characterId: statsCharId, stat: statName, value: statValue } = action.payload;
      const charFavorState = state.crowdFavor[statsCharId] || { current: 25, starting: 25, history: [], combatStats: {} };
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [statsCharId]: {
            ...charFavorState,
            combatStats: {
              ...charFavorState.combatStats,
              [statName]: (charFavorState.combatStats[statName] || 0) + (statValue || 1)
            }
          }
        }
      };
    
    case 'PROCESS_COMBAT_EVENT_FAVOR':
      // Process a combat event and update crowd favor accordingly
      const { characterId: eventCharId, eventType, eventData } = action.payload;
      const eventFavorState = state.crowdFavor[eventCharId];
      if (!eventFavorState) return state;
      
      const favorUpdate = updateFavorFromCombatEvent(eventFavorState.current, eventType, eventData);
      const eventRound = state.rightPanel?.round || 1;
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [eventCharId]: {
            ...eventFavorState,
            current: favorUpdate.newFavor,
            history: [
              ...eventFavorState.history,
              createFavorHistoryEntry(eventRound, favorUpdate.change, favorUpdate.description, 'combat_event')
            ]
          }
        }
      };
    
    // ========================================================================
    // COMBAT LOG ACTIONS
    // ========================================================================
    
    case 'ADD_COMBAT_LOG_ENTRY':
      // Add an entry to the combat log (used for showboat context)
      return {
        ...state,
        combatLog: [
          ...state.combatLog,
          {
            ...action.payload,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'CLEAR_COMBAT_LOG':
      return {
        ...state,
        combatLog: []
      };
    
    // ========================================================================
    // TURN STATE ACTIONS
    // ========================================================================
    
    case 'UPDATE_TURN_STATE':
      // Update the action economy for the current turn
      return {
        ...state,
        turnState: {
          ...state.turnState,
          ...action.payload
        }
      };
    
    case 'RESET_TURN_STATE':
      // Reset turn state for a new turn
      const resetCharId = action.payload?.characterId;
      const resetChar = resetCharId 
        ? (state.characters.find(c => c.id === resetCharId) || 
           state.enemies.find(e => e.id === resetCharId) ||
           state.turnOrder.find(t => t.id === resetCharId))
        : null;
      const movementMax = resetChar?.speed || resetChar?.stats?.speed || 30;
      
      return {
        ...state,
        turnState: {
          characterId: resetCharId,
          actionUsed: false,
          bonusActionUsed: false,
          reactionUsed: false,
          movementUsed: 0,
          movementMax: movementMax,
          freeObjectInteraction: false
        }
      };
    
    case 'USE_ACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          actionUsed: true
        }
      };
    
    case 'USE_BONUS_ACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        }
      };
    
    case 'USE_REACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        }
      };
    
    case 'USE_MOVEMENT':
      const movementAmount = action.payload?.amount || 5;
      return {
        ...state,
        turnState: {
          ...state.turnState,
          movementUsed: state.turnState.movementUsed + movementAmount
        }
      };
    
    case 'USE_FREE_OBJECT_INTERACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          freeObjectInteraction: true
        }
      };
    
    // ========================================================================
    // SHOWBOAT ACTIONS
    // ========================================================================
    
    case 'OPEN_SHOWBOAT_PANEL':
      // Open the showboat panel and calculate available options
      const showboatCharId = action.payload?.characterId;
      const showboatChar = showboatCharId 
        ? (state.characters.find(c => c.id === showboatCharId) || 
           state.turnOrder.find(t => t.id === showboatCharId))
        : null;
      
      const combatContext = buildCombatContext(state, showboatCharId);
      const availableOptions = showboatChar 
        ? getAvailableShowboatOptions(showboatChar, combatContext)
        : [];
      
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          panelOpen: true,
          selectedOption: null,
          availableOptions,
          characterId: showboatCharId
        }
      };
    
    case 'CLOSE_SHOWBOAT_PANEL':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          panelOpen: false,
          selectedOption: null,
          pendingRoll: null
        }
      };
    
    case 'SELECT_SHOWBOAT_OPTION':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          selectedOption: action.payload
        }
      };
    
    case 'SET_SHOWBOAT_PENDING_ROLL':
      // Set up a pending showboat roll (before dice are rolled)
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          pendingRoll: {
            option: action.payload.option,
            characterId: action.payload.characterId
          }
        }
      };
    
    case 'RESOLVE_SHOWBOAT':
      // Resolve a showboat attempt after dice roll
      const { rollResult } = action.payload;
      const pendingRoll = state.showboatState.pendingRoll;
      
      if (!pendingRoll) return state;
      
      const { option: showboatOption, characterId: rollCharId } = pendingRoll;
      const rollChar = state.characters.find(c => c.id === rollCharId) || 
                       state.turnOrder.find(t => t.id === rollCharId);
      
      if (!rollChar || !showboatOption) return state;
      
      // Resolve the showboat
      const showboatResult = resolveShowboat(rollChar, showboatOption, rollResult);
      
      // Update crowd favor
      const charFavor = state.crowdFavor[rollCharId] || { current: 25, starting: 25, history: [], combatStats: {} };
      const newFavor = Math.max(0, Math.min(100, charFavor.current + showboatResult.favorChange));
      const resolveRound = state.rightPanel?.round || 1;
      
      // Determine action cost
      const usedBonusAction = showboatOption.actionCost === 'bonus';
      
      return {
        ...state,
        crowdFavor: {
          ...state.crowdFavor,
          [rollCharId]: {
            ...charFavor,
            current: newFavor,
            history: [
              ...charFavor.history,
              createFavorHistoryEntry(
                resolveRound, 
                showboatResult.favorChange, 
                `${showboatOption.name} - ${showboatResult.success ? 'Success' : 'Failure'}`,
                'showboat'
              )
            ],
            combatStats: {
              ...charFavor.combatStats,
              showboatsAttempted: (charFavor.combatStats?.showboatsAttempted || 0) + 1,
              showboatsSucceeded: (charFavor.combatStats?.showboatsSucceeded || 0) + (showboatResult.success ? 1 : 0)
            }
          }
        },
        turnState: {
          ...state.turnState,
          bonusActionUsed: usedBonusAction ? true : state.turnState.bonusActionUsed,
          actionUsed: !usedBonusAction ? true : state.turnState.actionUsed
        },
        showboatState: {
          ...state.showboatState,
          panelOpen: false,
          selectedOption: null,
          pendingRoll: null,
          lastShowboatRound: resolveRound,
          lastResult: showboatResult
        }
      };
    
    case 'CLEAR_SHOWBOAT_RESULT':
      return {
        ...state,
        showboatState: {
          ...state.showboatState,
          lastResult: null
        }
      };
    
    // ========================================================================
    // CROWD FAVOR POPUP ACTIONS
    // ========================================================================
    
    case 'SHOW_CROWD_FAVOR_POPUP':
      // Show a popup for crowd favor change
      return {
        ...state,
        crowdFavorPopup: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'CLEAR_CROWD_FAVOR_POPUP':
      return {
        ...state,
        crowdFavorPopup: null
      };
    
    case 'ADD_TO_FAVOR_POPUP_QUEUE':
      // Add a favor change to the popup queue
      const currentQueue = state.crowdFavorPopupQueue || [];
      return {
        ...state,
        crowdFavorPopupQueue: [
          ...currentQueue,
          {
            ...action.payload,
            timestamp: Date.now()
          }
        ]
      };
    
    case 'CLEAR_FAVOR_POPUP_QUEUE':
      return {
        ...state,
        crowdFavorPopupQueue: []
      };
    
    // ========================================================================
    // CONTESTED CHECK ACTIONS (Phase 3)
    // ========================================================================
    
    case 'START_CONTEST':
      // Start a contested check (opens modal/panel for defender choice if needed)
      return {
        ...state,
        contestState: {
          ...state.contestState,
          active: true,
          contestType: action.payload.contestType,
          initiatorId: action.payload.initiatorId,
          defenderId: action.payload.defenderId,
          awaitingDefenderChoice: action.payload.awaitingDefenderChoice || false,
          defenderSkillOptions: action.payload.defenderSkillOptions || [],
          pendingResult: null
        }
      };
    
    case 'SET_DEFENDER_SKILL_CHOICE':
      // Defender selects their skill for the contest (Athletics vs Acrobatics)
      return {
        ...state,
        contestState: {
          ...state.contestState,
          defenderSkillChoice: action.payload.skill,
          awaitingDefenderChoice: false
        }
      };
    
    case 'RESOLVE_CONTEST':
      // Resolve the contested check and apply results
      const { contestType: resolveContestType, initiatorId: contestInitId, defenderId: contestDefId, options: contestOptions } = action.payload;
      
      // Find the characters involved
      const contestInitiator = state.characters.find(c => c.id === contestInitId) ||
                               state.turnOrder.find(t => t.id === contestInitId) ||
                               state.enemies.find(e => e.id === contestInitId);
      const contestDefender = state.characters.find(c => c.id === contestDefId) ||
                              state.turnOrder.find(t => t.id === contestDefId) ||
                              state.enemies.find(e => e.id === contestDefId);
      
      if (!contestInitiator || !contestDefender) {
        return {
          ...state,
          contestState: {
            ...state.contestState,
            active: false,
            error: 'Could not find participants'
          }
        };
      }
      
      // Execute the appropriate contest
      let contestResult;
      switch (resolveContestType) {
        case CONTEST_TYPES.GRAPPLE:
          contestResult = attemptGrapple(contestInitiator, contestDefender, contestOptions);
          break;
        case CONTEST_TYPES.SHOVE:
          contestResult = attemptShove(contestInitiator, contestDefender, contestOptions?.shoveType || 'prone', contestOptions);
          break;
        default:
          contestResult = resolveContestedCheck(contestInitiator, contestDefender, resolveContestType, contestOptions);
      }
      
      // Apply conditions if successful
      let updatedCharactersContest = state.characters;
      let updatedEnemiesContest = state.enemies;
      
      if (contestResult.success && contestResult.condition) {
        // Add condition to defender
        const addCondition = (entity) => {
          if (entity.id !== contestDefId) return entity;
          const currentConditions = entity.conditions || [];
          if (currentConditions.includes(contestResult.condition)) return entity;
          return {
            ...entity,
            conditions: [...currentConditions, contestResult.condition],
            // Track grappler for grappled condition
            ...(contestResult.condition === 'grappled' ? { grappledBy: contestInitId } : {}),
            // Handle speed reduction for grappled
            ...(contestResult.condition === 'grappled' ? { speedModifier: 0 } : {})
          };
        };
        
        updatedCharactersContest = state.characters.map(addCondition);
        updatedEnemiesContest = state.enemies.map(addCondition);
      }
      
      return {
        ...state,
        characters: updatedCharactersContest,
        enemies: updatedEnemiesContest,
        contestState: {
          ...state.contestState,
          active: false,
          pendingResult: contestResult,
          lastResult: contestResult
        },
        // Add to combat log
        combatLog: [
          ...state.combatLog,
          {
            type: 'contest',
            contestType: resolveContestType,
            initiator: contestInitiator.name || contestInitiator.role,
            defender: contestDefender.name || contestDefender.role,
            result: contestResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'RESOLVE_GRAPPLE_ESCAPE':
      // Handle grapple escape attempts
      const { grappledId, grapplerId, escapeOptions } = action.payload;
      
      const grappledChar = state.characters.find(c => c.id === grappledId) ||
                           state.enemies.find(e => e.id === grappledId);
      const grapplerChar = state.characters.find(c => c.id === grapplerId) ||
                           state.enemies.find(e => e.id === grapplerId);
      
      if (!grappledChar || !grapplerChar) {
        return state;
      }
      
      const escapeResult = attemptEscapeGrapple(grappledChar, grapplerChar, escapeOptions);
      
      // Remove grappled condition if escaped
      let updatedCharsEscape = state.characters;
      let updatedEnemiesEscape = state.enemies;
      
      if (escapeResult.escaped) {
        const removeGrapple = (entity) => {
          if (entity.id !== grappledId) return entity;
          const newConditions = (entity.conditions || []).filter(c => c !== 'grappled');
          return {
            ...entity,
            conditions: newConditions,
            grappledBy: null,
            speedModifier: undefined
          };
        };
        
        updatedCharsEscape = state.characters.map(removeGrapple);
        updatedEnemiesEscape = state.enemies.map(removeGrapple);
      }
      
      return {
        ...state,
        characters: updatedCharsEscape,
        enemies: updatedEnemiesEscape,
        contestState: {
          ...state.contestState,
          lastResult: escapeResult
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'escape_grapple',
            escapee: grappledChar.name || grappledChar.role,
            grappler: grapplerChar.name || grapplerChar.role,
            result: escapeResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'CLEAR_CONTEST_RESULT':
      return {
        ...state,
        contestState: {
          ...state.contestState,
          pendingResult: null,
          lastResult: null
        }
      };
    
    // ========================================================================
    // SAVING THROW ACTIONS (Phase 3)
    // ========================================================================
    
    case 'RESOLVE_SAVING_THROW':
      const { characterId: saveCharId, ability: saveAbility, dc: saveDC, options: saveOptions } = action.payload;
      
      const saveChar = state.characters.find(c => c.id === saveCharId) ||
                       state.turnOrder.find(t => t.id === saveCharId) ||
                       state.enemies.find(e => e.id === saveCharId);
      
      if (!saveChar) {
        return state;
      }
      
      const saveResult = resolveSavingThrow(saveChar, saveAbility, saveDC, saveOptions);
      
      return {
        ...state,
        savingThrowState: {
          lastResult: saveResult,
          characterId: saveCharId,
          ability: saveAbility,
          dc: saveDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'saving_throw',
            character: saveChar.name || saveChar.role,
            ability: saveAbility,
            dc: saveDC,
            result: saveResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'CLEAR_SAVING_THROW_RESULT':
      return {
        ...state,
        savingThrowState: {
          ...state.savingThrowState,
          lastResult: null
        }
      };
    
    // ========================================================================
    // SKILL CHECK ACTIONS (Phase 3)
    // ========================================================================
    
    case 'RESOLVE_SKILL_CHECK':
      const { characterId: skillCharId, skill: skillName, dc: skillDC, options: skillOptions } = action.payload;
      
      const skillChar = state.characters.find(c => c.id === skillCharId) ||
                        state.turnOrder.find(t => t.id === skillCharId) ||
                        state.enemies.find(e => e.id === skillCharId);
      
      if (!skillChar) {
        return state;
      }
      
      const skillResult = resolveSkillCheck(skillChar, skillName, skillDC, skillOptions);
      
      return {
        ...state,
        skillCheckState: {
          lastResult: skillResult,
          characterId: skillCharId,
          skill: skillName,
          dc: skillDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'skill_check',
            character: skillChar.name || skillChar.role,
            skill: skillName,
            dc: skillDC,
            result: skillResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'RESOLVE_ABILITY_CHECK':
      const { characterId: abilityCharId, ability: abilityName, dc: abilityDC, options: abilityOptions } = action.payload;
      
      const abilityChar = state.characters.find(c => c.id === abilityCharId) ||
                          state.turnOrder.find(t => t.id === abilityCharId) ||
                          state.enemies.find(e => e.id === abilityCharId);
      
      if (!abilityChar) {
        return state;
      }
      
      const abilityResult = resolveAbilityCheck(abilityChar, abilityName, abilityDC, abilityOptions);
      
      return {
        ...state,
        abilityCheckState: {
          lastResult: abilityResult,
          characterId: abilityCharId,
          ability: abilityName,
          dc: abilityDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'ability_check',
            character: abilityChar.name || abilityChar.role,
            ability: abilityName,
            dc: abilityDC,
            result: abilityResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    // ========================================================================
    // CONDITION MANAGEMENT (Phase 3)
    // ========================================================================
    
    case 'ADD_CONDITION':
      const { entityId: condEntityId, condition: conditionToAdd, source: condSource, duration: condDuration } = action.payload;
      
      const addConditionToEntity = (entity) => {
        if (entity.id !== condEntityId) return entity;
        const currentConditions = entity.conditions || [];
        if (currentConditions.includes(conditionToAdd)) return entity;
        return {
          ...entity,
          conditions: [...currentConditions, conditionToAdd],
          conditionSources: {
            ...(entity.conditionSources || {}),
            [conditionToAdd]: { source: condSource, duration: condDuration, appliedRound: state.rightPanel?.round || 1 }
          }
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(addConditionToEntity),
        enemies: state.enemies.map(addConditionToEntity)
      };
    
    case 'REMOVE_CONDITION':
      const { entityId: removeCondEntityId, condition: conditionToRemove } = action.payload;
      
      const removeConditionFromEntity = (entity) => {
        if (entity.id !== removeCondEntityId) return entity;
        const newConditions = (entity.conditions || []).filter(c => c !== conditionToRemove);
        const newSources = { ...(entity.conditionSources || {}) };
        delete newSources[conditionToRemove];
        return {
          ...entity,
          conditions: newConditions,
          conditionSources: newSources,
          // Clear grapple-specific state
          ...(conditionToRemove === 'grappled' ? { grappledBy: null, speedModifier: undefined } : {})
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(removeConditionFromEntity),
        enemies: state.enemies.map(removeConditionFromEntity)
      };
    
    case 'CLEAR_ALL_CONDITIONS':
      const { entityId: clearCondEntityId } = action.payload;
      
      const clearConditionsFromEntity = (entity) => {
        if (entity.id !== clearCondEntityId) return entity;
        return {
          ...entity,
          conditions: [],
          conditionSources: {},
          grappledBy: null,
          speedModifier: undefined
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(clearConditionsFromEntity),
        enemies: state.enemies.map(clearConditionsFromEntity)
      };
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
