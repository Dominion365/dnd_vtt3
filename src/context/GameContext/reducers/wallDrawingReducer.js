/**
 * Wall Drawing Reducer
 * Handles state updates for wall drawing mode
 */

import { generateWallId, createWall, createRectangleWalls, createCircleWalls, isValidWall } from '../../../utils/wallDrawing/wallDrawingUtils';
import { wallBlocksSight } from '../../../utils/mapLoader';
import { calculateSightBlockingGrid } from '../../../utils/sightGridUtils';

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
          // Store the previous fog of war state so we can restore it
          previousFogOfWarEnabled: state.settings.fogOfWarEnabled
        },
        // Temporarily disable fog of war so the map is fully visible for drawing
        settings: {
          ...state.settings,
          fogOfWarEnabled: false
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
        },
        // Restore the previous fog of war state
        settings: {
          ...state.settings,
          fogOfWarEnabled: state.wallDrawingMode.previousFogOfWarEnabled ?? state.settings.fogOfWarEnabled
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
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          [...state.customWalls, newWall],
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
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
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          [...state.customWalls, ...rectWalls],
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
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
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          [...state.customWalls, ...circleWalls],
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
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

      const newCustomWallsForChange = state.customWalls.map(w => w._id === action.payload.wallId ? changedWall : w);
      return {
        ...state,
        customWalls: newCustomWallsForChange,
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          newCustomWallsForChange,
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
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

      const newCustomWallsForDelete = state.customWalls.filter(w => w._id !== state.wallDrawingMode.selectedWall);
      return {
        ...state,
        customWalls: newCustomWallsForDelete,
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          newCustomWallsForDelete,
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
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
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          [],
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
        wallDrawingMode: {
          ...state.wallDrawingMode,
          selectedWall: null,
          currentWall: null,
          history: clearHistory,
          historyIndex: clearHistory.length - 1
        }
      };

    case 'UNDO_WALL_ACTION':
      // Check if we should use levels history instead of wall history
      if (state.levelsPanel?.active && state.levelsPanel.historyIndex >= 0) {
        const undoLevelAction = state.levelsPanel.history[state.levelsPanel.historyIndex];
        return {
          ...state,
          levelsPanel: {
            ...state.levelsPanel,
            pendingZones: undoLevelAction.prevState.pendingZones,
            pendingMorphRegion: undoLevelAction.prevState.pendingMorphRegion,
            selectedPendingZoneIndex: undoLevelAction.prevState.selectedPendingZoneIndex,
            historyIndex: state.levelsPanel.historyIndex - 1
          }
        };
      }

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
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          newCustomWalls,
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
        wallDrawingMode: {
          ...state.wallDrawingMode,
          historyIndex: state.wallDrawingMode.historyIndex - 1
        }
      };

    case 'REDO_WALL_ACTION':
      if (state.levelsPanel?.active && state.levelsPanel.historyIndex < state.levelsPanel.history.length - 1) {
        const redoLevelAction = state.levelsPanel.history[state.levelsPanel.historyIndex + 1];
        return {
          ...state,
          levelsPanel: {
            ...state.levelsPanel,
            pendingZones: redoLevelAction.nextState.pendingZones,
            pendingMorphRegion: redoLevelAction.nextState.pendingMorphRegion,
            selectedPendingZoneIndex: redoLevelAction.nextState.selectedPendingZoneIndex,
            historyIndex: state.levelsPanel.historyIndex + 1
          }
        };
      }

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
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          redoCustomWalls,
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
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

      const summarizedCustomWalls = [...state.customWalls, ...acceptedWalls];
      return {
        ...state,
        customWalls: summarizedCustomWalls,
        sightBlockingGrid: calculateSightBlockingGrid(
          state.mapWalls,
          summarizedCustomWalls,
          state.gridConfiguration,
          state.mapDataDimensions,
          wallBlocksSight
        ),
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
        case 'buildingEntry':
          cleanedZones.buildingEntryZones = [];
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
          specialSpawnB: action.payload.specialSpawnB || state.mapZones.specialSpawnB,
          buildingEntryZones: action.payload.buildingEntryZones || state.mapZones.buildingEntryZones
        }
      };

    // ============================================
    // Building Entry / Levels Panel Actions
    // ============================================

    case 'TOGGLE_LEVELS_PANEL':
      console.log('[wallDrawingReducer] Handling TOGGLE_LEVELS_PANEL, current active state:', state.levelsPanel?.active);
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          active: !state.levelsPanel.active,
          drawMode: !state.levelsPanel.active ? null : state.levelsPanel.drawMode,
          currentZone: !state.levelsPanel.active ? null : state.levelsPanel.currentZone,
          currentMorphRegion: !state.levelsPanel.active ? null : state.levelsPanel.currentMorphRegion
        }
      };

    case 'SET_LEVELS_DRAW_MODE':
      // 'zone' | 'morphRegion' | null
      // Only clear the drawing for the mode we're entering, preserve the other
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          drawMode: action.payload,
          // Only clear currentZone if switching TO zone mode (starting a new zone)
          // Preserve if switching to morphRegion mode so the drawn zone remains
          currentZone: action.payload === 'zone' ? null : state.levelsPanel.currentZone,
          // Only clear currentMorphRegion if switching TO morphRegion mode
          // Preserve if switching to zone mode so the drawn region remains
          currentMorphRegion: action.payload === 'morphRegion' ? null : state.levelsPanel.currentMorphRegion
        }
      };

    case 'SET_LEVELS_SHAPE_MODE':
      // 'rectangle' | 'polygon'
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          shapeMode: action.payload
        }
      };

    case 'START_DRAWING_BUILDING_ZONE':
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          currentZone: {
            shape: state.levelsPanel.shapeMode,
            startX: action.payload.x,
            startY: action.payload.y,
            endX: action.payload.x,
            endY: action.payload.y,
            points: [[action.payload.x, action.payload.y]]
          }
        }
      };

    case 'UPDATE_BUILDING_ZONE_PREVIEW':
      if (!state.levelsPanel.currentZone) return state;

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          currentZone: {
            ...state.levelsPanel.currentZone,
            endX: action.payload.x,
            endY: action.payload.y
          }
        }
      };

    case 'START_DRAWING_MORPH_REGION':
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          currentMorphRegion: {
            shape: state.levelsPanel.shapeMode,
            startX: action.payload.x,
            startY: action.payload.y,
            endX: action.payload.x,
            endY: action.payload.y,
            points: [[action.payload.x, action.payload.y]]
          }
        }
      };

    case 'UPDATE_MORPH_REGION_PREVIEW':
      if (!state.levelsPanel.currentMorphRegion) return state;

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          currentMorphRegion: {
            ...state.levelsPanel.currentMorphRegion,
            endX: action.payload.x,
            endY: action.payload.y
          }
        }
      };

    case 'FINALIZE_BUILDING_ENTRY_ZONE':
      // Create a new building entry zone with both trigger zones and morph region
      const { triggerZones, morphRegion, targetMap, targetMapData, name } = action.payload;

      const newBuildingZone = {
        _id: generateZoneId(),
        type: 'buildingEntry',
        name: name || `Building ${Date.now()}`,
        // Multiple Trigger zones (where player enters)
        triggerZones: triggerZones.map(tz => ({
          shape: tz.shape,
          startX: tz.startX,
          startY: tz.startY,
          endX: tz.endX,
          endY: tz.endY,
          points: tz.points || []
        })),
        // Morph region (what area shows roof-off)
        morphRegion: {
          shape: morphRegion.shape,
          startX: morphRegion.startX,
          startY: morphRegion.startY,
          endX: morphRegion.endX,
          endY: morphRegion.endY,
          points: morphRegion.points || []
        },
        // Target map (roof-off version)
        targetMap: targetMap || '',
        // Target map data JSON (wall/door/vision data for roofless version)
        targetMapData: targetMapData || '',
        metadata: action.payload.metadata || {}
      };

      return {
        ...state,
        mapZones: {
          ...state.mapZones,
          buildingEntryZones: [...(state.mapZones.buildingEntryZones || []), newBuildingZone]
        },
        levelsPanel: {
          ...state.levelsPanel,
          currentZone: null,
          currentMorphRegion: null,
          pendingZone: null,
          pendingZones: [],
          pendingMorphRegion: null,
          drawMode: null,
          selectedPendingZoneIndex: -1
        }
      };

    case 'UPDATE_BUILDING_ENTRY_ZONE':
      // Update an existing building entry zone
      const updatedBuildingZones = state.mapZones.buildingEntryZones.map(zone =>
        zone._id === action.payload.zoneId
          ? { ...zone, ...action.payload.updates }
          : zone
      );

      return {
        ...state,
        mapZones: {
          ...state.mapZones,
          buildingEntryZones: updatedBuildingZones
        }
      };

    case 'DELETE_BUILDING_ENTRY_ZONE':
      return {
        ...state,
        mapZones: {
          ...state.mapZones,
          buildingEntryZones: state.mapZones.buildingEntryZones.filter(
            zone => zone._id !== action.payload.zoneId
          )
        },
        levelsPanel: {
          ...state.levelsPanel,
          selectedZoneId: state.levelsPanel.selectedZoneId === action.payload.zoneId
            ? null
            : state.levelsPanel.selectedZoneId
        }
      };

    case 'SELECT_BUILDING_ENTRY_ZONE':
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          selectedZoneId: action.payload.zoneId
        }
      };

    case 'FINALIZE_BUILDING_ZONE_PREVIEW':
      // When user releases mouse after drawing a zone, store it temporarily
      // The LevelsPanel will use this to show the zone until user saves or cancels
      if (!state.levelsPanel.currentZone) return state;

      const newPendingZones = [...(state.levelsPanel.pendingZones || []), { ...state.levelsPanel.currentZone }];

      // Update levels history
      const prevLevelsState = {
        pendingZones: [...(state.levelsPanel.pendingZones || [])],
        pendingMorphRegion: state.levelsPanel.pendingMorphRegion ? { ...state.levelsPanel.pendingMorphRegion } : null,
        selectedPendingZoneIndex: state.levelsPanel.selectedPendingZoneIndex
      };

      const nextLevelsState = {
        pendingZones: newPendingZones,
        pendingMorphRegion: state.levelsPanel.pendingMorphRegion ? { ...state.levelsPanel.pendingMorphRegion } : null,
        selectedPendingZoneIndex: newPendingZones.length - 1
      };

      const newLevelsHistory = state.levelsPanel.history.slice(0, state.levelsPanel.historyIndex + 1);
      newLevelsHistory.push({
        type: 'add_zone',
        prevState: prevLevelsState,
        nextState: nextLevelsState,
        timestamp: Date.now()
      });

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          // Keep drawMode active so user can continue drawing
          // Add to pendingZones array
          pendingZones: newPendingZones,
          currentZone: null, // Clear current so next draw starts fresh
          selectedPendingZoneIndex: newPendingZones.length - 1,
          history: newLevelsHistory,
          historyIndex: newLevelsHistory.length - 1
        }
      };

    case 'FINALIZE_MORPH_REGION_PREVIEW':
      // When user releases mouse after drawing a morph region, store it temporarily
      if (!state.levelsPanel.currentMorphRegion) return state;

      const nextMorphRegion = { ...state.levelsPanel.currentMorphRegion };

      // Update levels history
      const prevLevelsStateMR = {
        pendingZones: [...(state.levelsPanel.pendingZones || [])],
        pendingMorphRegion: state.levelsPanel.pendingMorphRegion ? { ...state.levelsPanel.pendingMorphRegion } : null,
        selectedPendingZoneIndex: state.levelsPanel.selectedPendingZoneIndex
      };

      const nextLevelsStateMR = {
        pendingZones: [...(state.levelsPanel.pendingZones || [])],
        pendingMorphRegion: nextMorphRegion,
        selectedPendingZoneIndex: -2 // Select morph region
      };

      const newLevelsHistoryMR = state.levelsPanel.history.slice(0, state.levelsPanel.historyIndex + 1);
      newLevelsHistoryMR.push({
        type: 'add_morph',
        prevState: prevLevelsStateMR,
        nextState: nextLevelsStateMR,
        timestamp: Date.now()
      });

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          // Keep drawMode active so user can continue drawing
          // Store in pendingMorphRegion for LevelsPanel to use when configuring
          pendingMorphRegion: nextMorphRegion,
          currentMorphRegion: null, // Clear current so next draw starts fresh
          selectedPendingZoneIndex: -2,
          history: newLevelsHistoryMR,
          historyIndex: newLevelsHistoryMR.length - 1
        }
      };

    case 'CANCEL_BUILDING_ZONE_DRAWING':
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          currentZone: null,
          currentMorphRegion: null,
          drawMode: null,
          pendingZone: null,
          pendingZones: [],
          pendingMorphRegion: null,
          selectedPendingZoneIndex: -1
        }
      };

    // ============================================
    // Active Morph Zones (Runtime Zone Activation)
    // ============================================

    case 'UPDATE_ACTIVE_MORPH_ZONES':
      // Update which zones are currently active (have friendly tokens inside)
      // payload: { zoneId, isActive, tokensInZone }
      const { zoneId: activeZoneId, isActive, tokensInZone } = action.payload;

      const currentActiveZones = state.levelsPanel?.activeMorphZones || {};

      if (isActive) {
        // Add or update zone in active zones
        return {
          ...state,
          levelsPanel: {
            ...state.levelsPanel,
            activeMorphZones: {
              ...currentActiveZones,
              [activeZoneId]: {
                isActive: true,
                tokensInZone,
                activatedAt: currentActiveZones[activeZoneId]?.activatedAt || Date.now()
              }
            }
          }
        };
      } else {
        // Remove zone from active zones
        const { [activeZoneId]: removed, ...remainingActiveZones } = currentActiveZones;
        return {
          ...state,
          levelsPanel: {
            ...state.levelsPanel,
            activeMorphZones: remainingActiveZones
          }
        };
      }

    case 'BATCH_UPDATE_ACTIVE_MORPH_ZONES':
      // Update multiple zones at once (for efficiency)
      // payload: { activeZones: { zoneId: { isActive, tokensInZone } } }
      const newActiveMorphZones = { ...(state.levelsPanel?.activeMorphZones || {}) };

      Object.entries(action.payload.activeZones || {}).forEach(([zId, zData]) => {
        if (zData.isActive) {
          newActiveMorphZones[zId] = {
            isActive: true,
            tokensInZone: zData.tokensInZone,
            activatedAt: newActiveMorphZones[zId]?.activatedAt || Date.now()
          };
        } else {
          delete newActiveMorphZones[zId];
        }
      });

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          activeMorphZones: newActiveMorphZones
        }
      };

    case 'CLEAR_ALL_ACTIVE_MORPH_ZONES':
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          activeMorphZones: {}
        }
      };

    case 'SET_MORPH_ZONE_TRANSITION':
      // Track transition state for smooth fade in/out
      // payload: { zoneId, transitionState: 'fadeIn' | 'fadeOut' | 'active' | 'inactive', opacity }
      const currentTransitions = state.levelsPanel?.morphTransitions || {};

      if (action.payload.transitionState === 'inactive') {
        const { [action.payload.zoneId]: removed, ...remaining } = currentTransitions;
        return {
          ...state,
          levelsPanel: {
            ...state.levelsPanel,
            morphTransitions: remaining
          }
        };
      }

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          morphTransitions: {
            ...currentTransitions,
            [action.payload.zoneId]: {
              state: action.payload.transitionState,
              opacity: action.payload.opacity ?? 1
            }
          }
        }
      };

    // ============================================
    // Morph Zone Wall/Door/Vision Data Swapping
    // ============================================

    case 'ACTIVATE_MORPH_ZONE_DATA': {
      // Called when a building entry zone activates (player enters)
      // Swaps wall/door/vision data to the roofless version
      const { zoneId, walls, doors, visionLines, mergeStrategy = 'replace' } = action.payload;

      // Check if we already have original data stored (prevent overwriting on multiple activations)
      const morphData = state.morphZoneData || {};
      const hasOriginalData = morphData.originalWalls !== undefined;

      // If this zone is already active, don't re-store originals
      if (morphData.activeZoneId === zoneId) {
        return state;
      }

      // Helper function to merge walls based on morph region
      const mergeWalls = (baseWalls, morphWalls, morphRegion) => {
        if (!morphWalls || morphWalls.length === 0) return baseWalls;
        if (mergeStrategy === 'replace') return morphWalls;

        // For 'merge' strategy, we would filter out walls in the morph region
        // and add the morph-specific walls. For now, use replace.
        return morphWalls;
      };

      // Store original data if not already stored
      const newMorphZoneData = hasOriginalData
        ? morphData
        : {
          ...morphData,
          originalWalls: state.mapWalls || [],
          originalDoors: state.doors || [],
          originalCustomWalls: state.customWalls || [],
          originalSightBlockingGrid: state.sightBlockingGrid ? new Map(state.sightBlockingGrid) : new Map()
        };

      return {
        ...state,
        // Update walls with morph version
        mapWalls: mergeWalls(state.mapWalls, walls),
        doors: doors || state.doors,
        // Note: customWalls are kept as-is (user-drawn walls persist)
        // Track active morph zone
        morphZoneData: {
          ...newMorphZoneData,
          activeZoneId: zoneId,
          activatedAt: Date.now(),
          mergeStrategy
        }
      };
    }

    case 'DEACTIVATE_MORPH_ZONE_DATA': {
      // Called when a building entry zone deactivates (player leaves)
      // Restores original wall/door/vision data
      const { zoneId } = action.payload;
      const morphData = state.morphZoneData || {};

      // Only deactivate if this zone is currently active
      if (morphData.activeZoneId !== zoneId) {
        return state;
      }

      // Restore original data
      return {
        ...state,
        mapWalls: morphData.originalWalls || state.mapWalls,
        doors: morphData.originalDoors || state.doors,
        sightBlockingGrid: morphData.originalSightBlockingGrid || state.sightBlockingGrid,
        morphZoneData: {
          ...morphData,
          activeZoneId: null,
          deactivatedAt: Date.now()
        }
      };
    }

    case 'CACHE_MORPH_ZONE_DATA': {
      // Cache loaded morph zone data for quick activation
      // payload: { zoneId, walls, doors, visionLines }
      const { zoneId, walls, doors, visionLines } = action.payload;
      const morphData = state.morphZoneData || {};

      return {
        ...state,
        morphZoneData: {
          ...morphData,
          cachedZones: {
            ...(morphData.cachedZones || {}),
            [zoneId]: {
              walls,
              doors,
              visionLines,
              cachedAt: Date.now()
            }
          }
        }
      };
    }

    case 'CLEAR_MORPH_ZONE_CACHE': {
      // Clear cached morph zone data (e.g., when loading a new map)
      return {
        ...state,
        morphZoneData: {
          activeZoneId: null,
          cachedZones: {},
          originalWalls: null,
          originalDoors: null,
          originalCustomWalls: null,
          originalSightBlockingGrid: null
        }
      };
    }

    case 'SELECT_PENDING_LEVELS_ZONE':
      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          selectedPendingZoneIndex: action.payload // index or -1
        }
      };

    case 'DELETE_PENDING_LEVELS_ZONE':
      const indexToDelete = action.payload;

      const prevLevelsStateDelete = {
        pendingZones: [...(state.levelsPanel.pendingZones || [])],
        pendingMorphRegion: state.levelsPanel.pendingMorphRegion ? { ...state.levelsPanel.pendingMorphRegion } : null,
        selectedPendingZoneIndex: state.levelsPanel.selectedPendingZoneIndex
      };

      if (indexToDelete === -2) {
        // Delete morph region
        const nextLevelsStateDeleteMR = {
          pendingZones: [...(state.levelsPanel.pendingZones || [])],
          pendingMorphRegion: null,
          selectedPendingZoneIndex: state.levelsPanel.selectedPendingZoneIndex === -2 ? -1 : state.levelsPanel.selectedPendingZoneIndex
        };

        const newLevelsHistoryDeleteMR = state.levelsPanel.history.slice(0, state.levelsPanel.historyIndex + 1);
        newLevelsHistoryDeleteMR.push({
          type: 'delete_morph',
          prevState: prevLevelsStateDelete,
          nextState: nextLevelsStateDeleteMR,
          timestamp: Date.now()
        });

        return {
          ...state,
          levelsPanel: {
            ...state.levelsPanel,
            pendingMorphRegion: null,
            selectedPendingZoneIndex: nextLevelsStateDeleteMR.selectedPendingZoneIndex,
            history: newLevelsHistoryDeleteMR,
            historyIndex: newLevelsHistoryDeleteMR.length - 1
          }
        };
      }

      const updatedPendingZones = [...(state.levelsPanel.pendingZones || [])];
      updatedPendingZones.splice(indexToDelete, 1);

      const nextLevelsStateDeleteZone = {
        pendingZones: updatedPendingZones,
        pendingMorphRegion: state.levelsPanel.pendingMorphRegion ? { ...state.levelsPanel.pendingMorphRegion } : null,
        selectedPendingZoneIndex: state.levelsPanel.selectedPendingZoneIndex === indexToDelete ? -1 :
          (state.levelsPanel.selectedPendingZoneIndex > indexToDelete ? state.levelsPanel.selectedPendingZoneIndex - 1 : state.levelsPanel.selectedPendingZoneIndex)
      };

      const newLevelsHistoryDeleteZone = state.levelsPanel.history.slice(0, state.levelsPanel.historyIndex + 1);
      newLevelsHistoryDeleteZone.push({
        type: 'delete_zone',
        prevState: prevLevelsStateDelete,
        nextState: nextLevelsStateDeleteZone,
        timestamp: Date.now()
      });

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          pendingZones: updatedPendingZones,
          selectedPendingZoneIndex: nextLevelsStateDeleteZone.selectedPendingZoneIndex,
          history: newLevelsHistoryDeleteZone,
          historyIndex: newLevelsHistoryDeleteZone.length - 1
        }
      };

    case 'MOVE_PENDING_LEVELS_ZONE':
      const { index: moveIndex, dx, dy } = action.payload;

      if (moveIndex === -2) {
        // Move morph region
        if (!state.levelsPanel.pendingMorphRegion) return state;
        const mr = state.levelsPanel.pendingMorphRegion;
        return {
          ...state,
          levelsPanel: {
            ...state.levelsPanel,
            pendingMorphRegion: {
              ...mr,
              startX: mr.startX + dx,
              startY: mr.startY + dy,
              endX: mr.endX + dx,
              endY: mr.endY + dy,
              points: mr.points?.map(p => [p[0] + dx, p[1] + dy])
            }
          }
        };
      }

      const pZonesMove = [...(state.levelsPanel.pendingZones || [])];
      if (!pZonesMove[moveIndex]) return state;

      const zMove = pZonesMove[moveIndex];
      pZonesMove[moveIndex] = {
        ...zMove,
        startX: zMove.startX + dx,
        startY: zMove.startY + dy,
        endX: zMove.endX + dx,
        endY: zMove.endY + dy,
        points: zMove.points?.map(p => [p[0] + dx, p[1] + dy])
      };

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          pendingZones: pZonesMove
        }
      };

    case 'RECORD_LEVELS_MOVE_HISTORY':
      // This is called when a move (drag) is COMPLETED
      // It captures the state for undo purposes
      const prevStateBeforeMove = action.payload.prevState;
      const nextStateAfterMove = {
        pendingZones: [...(state.levelsPanel.pendingZones || [])],
        pendingMorphRegion: state.levelsPanel.pendingMorphRegion ? { ...state.levelsPanel.pendingMorphRegion } : null,
        selectedPendingZoneIndex: state.levelsPanel.selectedPendingZoneIndex
      };

      const newLevelsHistoryMove = state.levelsPanel.history.slice(0, state.levelsPanel.historyIndex + 1);
      newLevelsHistoryMove.push({
        type: 'move',
        prevState: prevStateBeforeMove,
        nextState: nextStateAfterMove,
        timestamp: Date.now()
      });

      return {
        ...state,
        levelsPanel: {
          ...state.levelsPanel,
          history: newLevelsHistoryMove,
          historyIndex: newLevelsHistoryMove.length - 1
        }
      };

    default:
      return null; // Return null to indicate action wasn't handled
  }
};
