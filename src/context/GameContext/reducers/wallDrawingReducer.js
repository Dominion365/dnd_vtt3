/**
 * Wall Drawing Reducer
 * Handles state updates for wall drawing mode
 */

import { generateWallId, createWall, createRectangleWalls, createCircleWalls, isValidWall } from '../../../utils/wallDrawing/wallDrawingUtils';

// Helper function to generate zone IDs
const generateZoneId = () => `zone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const wallDrawingReducer = (state, action) => {
  switch (action.type) {
    case 'ENTER_WALL_DRAWING_MODE':
      // When entering wall drawing mode, auto-merge map walls into customWalls if they exist
      let mergedWalls = [...state.customWalls];
      const mapWallIds = new Set(state.customWalls.map(w => w._id));
      
      // Add map walls that aren't already in customWalls
      if (state.mapWalls && state.mapWalls.length > 0) {
        state.mapWalls.forEach(wall => {
          if (!mapWallIds.has(wall._id)) {
            mergedWalls.push({ ...wall, fromMapData: true });
          }
        });
      }
      
      return {
        ...state,
        customWalls: mergedWalls,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          active: true,
          wallType: action.payload?.wallType || 'movement',
          drawMode: action.payload?.drawMode || 'line',
          gridSnap: action.payload?.gridSnap !== undefined ? action.payload.gridSnap : true,
          currentWall: null,
          tempWalls: [],
          selectedWall: null,
          selectionEnabled: state.wallDrawingMode.selectionEnabled !== undefined ? state.wallDrawingMode.selectionEnabled : true,
          debugModeEnabled: state.wallDrawingMode.debugModeEnabled || false,
          activeZoneMode: null,
          currentZone: null,
        },
        menuOpen: false,
        combatState: 'inactive',
        movementMode: { active: false, characterId: null },
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
        interactionMode: { active: false, characterId: null, range: 0 }
      };

    case 'EXIT_WALL_DRAWING_MODE':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          active: false,
          currentWall: null,
          tempWalls: [],
          selectedWall: null
        }
      };

    case 'SET_WALL_TYPE':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          wallType: action.payload
        }
      };

    case 'SET_DRAW_MODE':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          drawMode: action.payload,
          currentWall: null // Reset current wall when changing mode
        }
      };

    case 'TOGGLE_GRID_SNAP':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          gridSnap: !state.wallDrawingMode.gridSnap
        }
      };

    case 'START_DRAWING_WALL':
      // Start drawing a new wall (first click in line mode, or mouse down in free mode)
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentWall: {
            startX: action.payload.x,
            startY: action.payload.y,
            endX: action.payload.x,
            endY: action.payload.y
          }
        }
      };

    case 'UPDATE_WALL_PREVIEW':
      // Update the preview of the wall being drawn
      if (!state.wallDrawingMode.currentWall) return state;
      
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentWall: {
            ...state.wallDrawingMode.currentWall,
            endX: action.payload.x,
            endY: action.payload.y
          }
        }
      };

    case 'FINALIZE_WALL':
      // Complete the wall and add it to customWalls
      if (!state.wallDrawingMode.currentWall) return state;

      const { startX, startY, endX, endY } = state.wallDrawingMode.currentWall;
      const newWall = createWall(startX, startY, endX, endY, state.wallDrawingMode.wallType);

      if (!isValidWall(newWall)) {
        // Invalid wall (zero length), just reset
        return {
          ...state,
          wallDrawingMode: {
            ...state.wallDrawingMode,
            currentWall: null
          }
        };
      }

      // Add to history for undo
      const newHistory = state.wallDrawingMode.history.slice(0, state.wallDrawingMode.historyIndex + 1);
      newHistory.push({
        type: 'add',
        walls: [newWall],
        timestamp: Date.now()
      });

      return {
        ...state,
        customWalls: [...state.customWalls, newWall],
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentWall: null,
          history: newHistory,
          historyIndex: newHistory.length - 1
        }
      };

    case 'ADD_RECTANGLE_WALLS':
      // Add rectangular walls
      const rectWalls = createRectangleWalls(
        action.payload.x1,
        action.payload.y1,
        action.payload.x2,
        action.payload.y2,
        state.wallDrawingMode.wallType
      );

      const rectHistory = state.wallDrawingMode.history.slice(0, state.wallDrawingMode.historyIndex + 1);
      rectHistory.push({
        type: 'add',
        walls: rectWalls,
        timestamp: Date.now()
      });

      return {
        ...state,
        customWalls: [...state.customWalls, ...rectWalls],
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentWall: null,
          history: rectHistory,
          historyIndex: rectHistory.length - 1
        }
      };

    case 'ADD_CIRCLE_WALLS':
      // Add circular walls
      const circleWalls = createCircleWalls(
        action.payload.centerX,
        action.payload.centerY,
        action.payload.radius,
        state.wallDrawingMode.wallType,
        action.payload.segments || 16
      );

      const circleHistory = state.wallDrawingMode.history.slice(0, state.wallDrawingMode.historyIndex + 1);
      circleHistory.push({
        type: 'add',
        walls: circleWalls,
        timestamp: Date.now()
      });

      return {
        ...state,
        customWalls: [...state.customWalls, ...circleWalls],
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentWall: null,
          history: circleHistory,
          historyIndex: circleHistory.length - 1
        }
      };

    case 'SELECT_WALL':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          selectedWall: action.payload.wallId,
          currentWall: null // Clear any in-progress drawing
        }
      };

    case 'DESELECT_WALL':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          selectedWall: null
        }
      };

    case 'CHANGE_WALL_TYPE':
      // Change the type of the selected wall
      if (!action.payload.wallId) return state;
      
      const wallToChange = state.customWalls.find(w => w._id === action.payload.wallId);
      if (!wallToChange) return state;

      // Create a new wall object with updated properties
      const changedWall = { ...wallToChange };
      const newType = action.payload.wallType;
      
      // Reset all properties first
      changedWall.door = 0;
      changedWall.ds = 0;
      changedWall.sight = 0;
      changedWall.light = 0;
      changedWall.sound = 0;
      changedWall.move = 0;
      changedWall.type = newType;
      
      // Set properties based on new type
      switch (newType) {
        case 'movement':
          changedWall.move = 20;
          break;
        case 'sight':
          changedWall.sight = 20;
          changedWall.light = 20;
          break;
        case 'door':
          changedWall.door = 1;
          changedWall.ds = 0;
          changedWall.sight = 20;
          changedWall.move = 20;
          changedWall.sound = 20;
          changedWall.light = 20;
          break;
      }

      // Add to history
      const changeHistory = state.wallDrawingMode.history.slice(0, state.wallDrawingMode.historyIndex + 1);
      changeHistory.push({
        type: 'modify',
        walls: [wallToChange],
        newWalls: [changedWall],
        timestamp: Date.now()
      });

      return {
        ...state,
        customWalls: state.customWalls.map(w => w._id === action.payload.wallId ? changedWall : w),
        wallDrawingMode: {
          ...state.wallDrawingMode,
          history: changeHistory,
          historyIndex: changeHistory.length - 1
        }
      };

    case 'DELETE_SELECTED_WALL':
      if (!state.wallDrawingMode.selectedWall) return state;

      const wallToDelete = state.customWalls.find(w => w._id === state.wallDrawingMode.selectedWall);
      if (!wallToDelete) return state;

      const deleteHistory = state.wallDrawingMode.history.slice(0, state.wallDrawingMode.historyIndex + 1);
      deleteHistory.push({
        type: 'remove',
        walls: [wallToDelete],
        timestamp: Date.now()
      });

      return {
        ...state,
        customWalls: state.customWalls.filter(w => w._id !== state.wallDrawingMode.selectedWall),
        wallDrawingMode: {
          ...state.wallDrawingMode,
          selectedWall: null,
          history: deleteHistory,
          historyIndex: deleteHistory.length - 1
        }
      };

    case 'CLEAR_ALL_WALLS':
      if (state.customWalls.length === 0) return state;

      const clearHistory = state.wallDrawingMode.history.slice(0, state.wallDrawingMode.historyIndex + 1);
      clearHistory.push({
        type: 'clear',
        walls: [...state.customWalls],
        timestamp: Date.now()
      });

      return {
        ...state,
        customWalls: [],
        wallDrawingMode: {
          ...state.wallDrawingMode,
          selectedWall: null,
          currentWall: null,
          history: clearHistory,
          historyIndex: clearHistory.length - 1
        }
      };

    case 'UNDO_WALL_ACTION':
      if (state.wallDrawingMode.historyIndex < 0) return state;

      const undoAction = state.wallDrawingMode.history[state.wallDrawingMode.historyIndex];
      let newCustomWalls = [...state.customWalls];

      switch (undoAction.type) {
        case 'add':
          // Remove the added walls
          const wallIds = undoAction.walls.map(w => w._id);
          newCustomWalls = newCustomWalls.filter(w => !wallIds.includes(w._id));
          break;
        case 'remove':
          // Re-add the removed walls
          newCustomWalls = [...newCustomWalls, ...undoAction.walls];
          break;
        case 'clear':
          // Restore all cleared walls
          newCustomWalls = [...undoAction.walls];
          break;
      }

      return {
        ...state,
        customWalls: newCustomWalls,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          historyIndex: state.wallDrawingMode.historyIndex - 1
        }
      };

    case 'REDO_WALL_ACTION':
      if (state.wallDrawingMode.historyIndex >= state.wallDrawingMode.history.length - 1) return state;

      const redoAction = state.wallDrawingMode.history[state.wallDrawingMode.historyIndex + 1];
      let redoCustomWalls = [...state.customWalls];

      switch (redoAction.type) {
        case 'add':
          // Re-add the walls
          redoCustomWalls = [...redoCustomWalls, ...redoAction.walls];
          break;
        case 'remove':
          // Re-remove the walls
          const removeIds = redoAction.walls.map(w => w._id);
          redoCustomWalls = redoCustomWalls.filter(w => !removeIds.includes(w._id));
          break;
        case 'clear':
          // Re-clear all walls
          redoCustomWalls = [];
          break;
      }

      return {
        ...state,
        customWalls: redoCustomWalls,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          historyIndex: state.wallDrawingMode.historyIndex + 1
        }
      };

    // ============================================
    // Wall Detection Actions (Phase 7)
    // ============================================

    case 'TOGGLE_WALL_DETECTION':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          active: !state.wallDetectionState.active
        }
      };

    case 'SET_OPENCV_READY':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          opencvReady: action.payload
        }
      };

    case 'START_WALL_DETECTION':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          isProcessing: true,
          detectedWalls: [],
          wallStatuses: {}
        }
      };

    case 'WALL_DETECTION_COMPLETE':
      // Initialize all walls as 'pending'
      const initialStatuses = {};
      action.payload.walls.forEach(wall => {
        initialStatuses[wall._id] = 'pending';
      });

      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          isProcessing: false,
          detectedWalls: action.payload.walls,
          wallStatuses: initialStatuses
        }
      };

    case 'WALL_DETECTION_ERROR':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          isProcessing: false,
          error: action.payload.error
        }
      };

    case 'SET_DETECTED_WALL_STATUS':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          wallStatuses: {
            ...state.wallDetectionState.wallStatuses,
            [action.payload.wallId]: action.payload.status
          }
        }
      };

    case 'TOGGLE_DETECTED_WALL_STATUS':
      // Cycle: pending -> accepted -> rejected -> pending
      const currentStatus = state.wallDetectionState.wallStatuses[action.payload.wallId] || 'pending';
      const statusCycle = { pending: 'accepted', accepted: 'rejected', rejected: 'pending' };
      
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          wallStatuses: {
            ...state.wallDetectionState.wallStatuses,
            [action.payload.wallId]: statusCycle[currentStatus]
          }
        }
      };

    case 'ACCEPT_ALL_DETECTED_WALLS':
      const allAcceptedStatuses = {};
      state.wallDetectionState.detectedWalls.forEach(wall => {
        allAcceptedStatuses[wall._id] = 'accepted';
      });

      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          wallStatuses: allAcceptedStatuses
        }
      };

    case 'REJECT_ALL_DETECTED_WALLS':
      const allRejectedStatuses = {};
      state.wallDetectionState.detectedWalls.forEach(wall => {
        allRejectedStatuses[wall._id] = 'rejected';
      });

      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          wallStatuses: allRejectedStatuses
        }
      };

    case 'CLEAR_DETECTED_WALLS':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          detectedWalls: [],
          wallStatuses: {},
          edgePreviewUrl: null
        }
      };

    case 'CONFIRM_DETECTED_WALLS':
      // Move accepted walls to customWalls
      const acceptedWalls = state.wallDetectionState.detectedWalls.filter(
        wall => state.wallDetectionState.wallStatuses[wall._id] === 'accepted'
      );

      if (acceptedWalls.length === 0) return state;

      // Add to history for undo
      const confirmHistory = state.wallDrawingMode.history.slice(0, state.wallDrawingMode.historyIndex + 1);
      confirmHistory.push({
        type: 'add',
        walls: acceptedWalls,
        timestamp: Date.now()
      });

      return {
        ...state,
        customWalls: [...state.customWalls, ...acceptedWalls],
        wallDrawingMode: {
          ...state.wallDrawingMode,
          history: confirmHistory,
          historyIndex: confirmHistory.length - 1
        },
        wallDetectionState: {
          ...state.wallDetectionState,
          detectedWalls: [],
          wallStatuses: {},
          active: false // Close detection panel after confirming
        }
      };

    case 'SET_DETECTION_SENSITIVITY':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          sensitivity: action.payload
        }
      };

    case 'SET_DETECTION_MIN_LINE_LENGTH':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          minLineLength: action.payload
        }
      };

    case 'SET_DETECTION_LINE_GAP':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          lineGap: action.payload
        }
      };

    case 'SET_DETECTION_CONTRAST':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          contrastBoost: action.payload
        }
      };

    case 'SET_EDGE_PREVIEW':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          edgePreviewUrl: action.payload.url,
          showEdgePreview: action.payload.show !== undefined ? action.payload.show : state.wallDetectionState.showEdgePreview
        }
      };

    case 'TOGGLE_EDGE_PREVIEW':
      return {
        ...state,
        wallDetectionState: {
          ...state.wallDetectionState,
          showEdgePreview: !state.wallDetectionState.showEdgePreview
        }
      };

    // ============================================
    // Wall Selection Toggle
    // ============================================

    case 'TOGGLE_WALL_SELECTION':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          selectionEnabled: !state.wallDrawingMode.selectionEnabled
        }
      };

    // ============================================
    // Debug Mode & Zone Drawing Actions
    // ============================================

    case 'TOGGLE_DEBUG_MODE':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          debugModeEnabled: !state.wallDrawingMode.debugModeEnabled,
          activeZoneMode: !state.wallDrawingMode.debugModeEnabled ? null : state.wallDrawingMode.activeZoneMode
        }
      };

    case 'SET_ACTIVE_ZONE_MODE':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          activeZoneMode: action.payload, // 'noTouch' | 'monsterSpawn' | 'playerSpawn' | 'specialA' | 'specialB' | null
          currentZone: null
        }
      };

    case 'SET_ZONE_DRAW_MODE':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          zoneDrawMode: action.payload // 'rectangle' | 'circle' | 'polygon'
        }
      };

    case 'START_DRAWING_ZONE':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentZone: {
            type: state.wallDrawingMode.activeZoneMode,
            shape: state.wallDrawingMode.zoneDrawMode,
            startX: action.payload.x,
            startY: action.payload.y,
            endX: action.payload.x,
            endY: action.payload.y,
            gridCells: action.payload.gridCells || [],
            points: action.payload.points || [[action.payload.x, action.payload.y]]
          }
        }
      };

    case 'UPDATE_ZONE_PREVIEW':
      if (!state.wallDrawingMode.currentZone) return state;
      
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentZone: {
            ...state.wallDrawingMode.currentZone,
            endX: action.payload.x,
            endY: action.payload.y,
            gridCells: action.payload.gridCells || state.wallDrawingMode.currentZone.gridCells,
            points: action.payload.points || state.wallDrawingMode.currentZone.points
          }
        }
      };

    case 'ADD_ZONE_POINT':
      if (!state.wallDrawingMode.currentZone) return state;
      
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentZone: {
            ...state.wallDrawingMode.currentZone,
            points: [...state.wallDrawingMode.currentZone.points, [action.payload.x, action.payload.y]]
          }
        }
      };

    case 'FINALIZE_ZONE':
      if (!state.wallDrawingMode.currentZone) return state;
      
      const zoneType = state.wallDrawingMode.currentZone.type;
      const newZone = {
        _id: generateZoneId(),
        type: zoneType,
        shape: state.wallDrawingMode.currentZone.shape,
        // For rectangle/circle zones
        startX: state.wallDrawingMode.currentZone.startX,
        startY: state.wallDrawingMode.currentZone.startY,
        endX: state.wallDrawingMode.currentZone.endX,
        endY: state.wallDrawingMode.currentZone.endY,
        // For polygon zones
        points: state.wallDrawingMode.currentZone.points,
        // For grid-based spawn zones
        gridCells: state.wallDrawingMode.currentZone.gridCells,
        // Metadata
        name: action.payload?.name || `Zone ${Date.now()}`,
        blocksVision: zoneType === 'noTouch',
        blocksTouch: zoneType === 'noTouch',
        metadata: action.payload?.metadata || {}
      };

      // Add zone to appropriate array
      let updatedZones = { ...state.mapZones };
      switch (zoneType) {
        case 'noTouch':
          updatedZones.noTouchZones = [...updatedZones.noTouchZones, newZone];
          break;
        case 'monsterSpawn':
          updatedZones.monsterSpawnZones = [...updatedZones.monsterSpawnZones, newZone];
          break;
        case 'playerSpawn':
          updatedZones.playerSpawnZones = [...updatedZones.playerSpawnZones, newZone];
          break;
        case 'specialA':
          updatedZones.specialSpawnA = [...updatedZones.specialSpawnA, newZone];
          break;
        case 'specialB':
          updatedZones.specialSpawnB = [...updatedZones.specialSpawnB, newZone];
          break;
      }

      return {
        ...state,
        mapZones: updatedZones,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentZone: null
        }
      };

    case 'CANCEL_ZONE_DRAWING':
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentZone: null
        }
      };

    case 'TOGGLE_SPAWN_CELL':
      // Toggle a single grid cell in the current spawn zone selection
      if (!state.wallDrawingMode.currentZone) {
        // Start a new zone with this cell
        return {
          ...state,
          wallDrawingMode: {
            ...state.wallDrawingMode,
            currentZone: {
              type: state.wallDrawingMode.activeZoneMode,
              shape: 'cells',
              gridCells: [[action.payload.gridX, action.payload.gridY]]
            }
          }
        };
      }
      
      const cellKey = `${action.payload.gridX},${action.payload.gridY}`;
      const existingCells = state.wallDrawingMode.currentZone.gridCells || [];
      const cellExists = existingCells.some(c => c[0] === action.payload.gridX && c[1] === action.payload.gridY);
      
      return {
        ...state,
        wallDrawingMode: {
          ...state.wallDrawingMode,
          currentZone: {
            ...state.wallDrawingMode.currentZone,
            gridCells: cellExists 
              ? existingCells.filter(c => !(c[0] === action.payload.gridX && c[1] === action.payload.gridY))
              : [...existingCells, [action.payload.gridX, action.payload.gridY]]
          }
        }
      };

    case 'SELECT_ZONE':
      return {
        ...state,
        mapZones: {
          ...state.mapZones,
          selectedZone: action.payload.zoneId
        }
      };

    case 'DESELECT_ZONE':
      return {
        ...state,
        mapZones: {
          ...state.mapZones,
          selectedZone: null
        }
      };

    case 'DELETE_SELECTED_ZONE':
      if (!state.mapZones.selectedZone) return state;
      
      const zoneId = state.mapZones.selectedZone;
      return {
        ...state,
        mapZones: {
          ...state.mapZones,
          noTouchZones: state.mapZones.noTouchZones.filter(z => z._id !== zoneId),
          monsterSpawnZones: state.mapZones.monsterSpawnZones.filter(z => z._id !== zoneId),
          playerSpawnZones: state.mapZones.playerSpawnZones.filter(z => z._id !== zoneId),
          specialSpawnA: state.mapZones.specialSpawnA.filter(z => z._id !== zoneId),
          specialSpawnB: state.mapZones.specialSpawnB.filter(z => z._id !== zoneId),
          selectedZone: null
        }
      };

    case 'CLEAR_ALL_ZONES':
      return {
        ...state,
        mapZones: {
          noTouchZones: [],
          monsterSpawnZones: [],
          playerSpawnZones: [],
          specialSpawnA: [],
          specialSpawnB: [],
          selectedZone: null
        }
      };

    case 'CLEAR_ZONES_BY_TYPE':
      const typeToClean = action.payload;
      let cleanedZones = { ...state.mapZones };
      switch (typeToClean) {
        case 'noTouch':
          cleanedZones.noTouchZones = [];
          break;
        case 'monsterSpawn':
          cleanedZones.monsterSpawnZones = [];
          break;
        case 'playerSpawn':
          cleanedZones.playerSpawnZones = [];
          break;
        case 'specialA':
          cleanedZones.specialSpawnA = [];
          break;
        case 'specialB':
          cleanedZones.specialSpawnB = [];
          break;
      }
      return {
        ...state,
        mapZones: cleanedZones
      };

    case 'LOAD_ZONES_FROM_JSON':
      return {
        ...state,
        mapZones: {
          ...state.mapZones,
          noTouchZones: action.payload.noTouchZones || state.mapZones.noTouchZones,
          monsterSpawnZones: action.payload.monsterSpawnZones || state.mapZones.monsterSpawnZones,
          playerSpawnZones: action.payload.playerSpawnZones || state.mapZones.playerSpawnZones,
          specialSpawnA: action.payload.specialSpawnA || state.mapZones.specialSpawnA,
          specialSpawnB: action.payload.specialSpawnB || state.mapZones.specialSpawnB
        }
      };

    default:
      return state;
  }
};
