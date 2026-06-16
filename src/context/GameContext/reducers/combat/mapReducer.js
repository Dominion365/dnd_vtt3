/**
 * Map Reducer - Map, grid, and vision actions
 * Handles: map loading, grid configuration, fog of war, doors, explored cells
 */

import { wallBlocksSight } from '../../../../utils/mapLoader';
import { calculateSightBlockingGrid } from '../../../../utils/sightGridUtils';

export const mapReducer = (state, action) => {
  switch (action.type) {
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

      // We should NOT overwrite state.gridSize with gridCellSize, because gridCellSize
      // from GameBoardHooks is scaled to the window size, while state.gridSize is the native map grid size.
      // Overwriting it causes the grid to slowly drift and change dimensions on every reload.
      const updatedGridSize = state.gridSize;

      // Sync root-level grid offsets with gridConfiguration for backwards compatibility
      const updatedGridOffsetX = action.payload.gridOffsetX !== undefined
        ? action.payload.gridOffsetX
        : state.gridOffsetX;
      const updatedGridOffsetY = action.payload.gridOffsetY !== undefined
        ? action.payload.gridOffsetY
        : state.gridOffsetY;

      // Always recalculate sight blocking grid if grid configuration changes
      const gridDimensionsChanged =
        action.payload.gridColumns !== undefined ||
        action.payload.gridRows !== undefined ||
        action.payload.gridOffsetX !== undefined ||
        action.payload.gridOffsetY !== undefined;

      let recalculatedSightBlockingGrid = state.sightBlockingGrid;
      if (gridDimensionsChanged && (state.mapWalls || state.customWalls) && state.mapDataDimensions) {
        recalculatedSightBlockingGrid = calculateSightBlockingGrid(
          state.mapWalls,
          state.customWalls,
          updatedConfig,
          state.mapDataDimensions,
          wallBlocksSight
        );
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
      let customSightBlockingGrid = new Map();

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
          // Free Grid mode: User defines grid size independent of map. We use the viewport to define the grid area.
          calculatedCols = Math.floor(window.innerWidth / gridSize);
          calculatedRows = Math.floor(window.innerHeight / gridSize);
        } else {
          // Calculate grid structure based natively on the map image itself.
          // This ensures that all clients (regardless of window size) have exactly the same number of columns and rows.
          calculatedCols = Math.round(mapPixelWidth / gridSize);
          calculatedRows = Math.round(mapPixelHeight / gridSize);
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
          customSightBlockingGrid = calculateSightBlockingGrid(
            customJsonData.walls,
            state.customWalls,
            customGridConfig,
            customDimensions,
            wallBlocksSight
          );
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
      let sightBlockingGrid = new Map();

      // Calculate grid configuration from map data
      const mapData = action.payload;
      const dimensions = mapData.dimensions;

      // Calculate dynamic grid dimensions based on canvas size, not map data
      let newGridConfig = { ...state.gridConfiguration };
      const isFreeGridOrManual = state.settings?.physicalGridSize === 'freegrid' || state.settings?.physicalGridSize === 'manual';

      if (dimensions) {
        // In freegrid/manual mode, state.gridSize is the user's saved preference
        // In auto mode, state.gridSize could be overridden by dimensions.gridSize
        // Let's ensure state.gridSize takes precedence for restoring user settings.
        const gridSize = (isFreeGridOrManual && state.gridSize) ? state.gridSize : (dimensions.gridSize || state.gridSize || 55);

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
          // The grid structure (columns/rows) is fixed to the map image natively,
          // not relative to the current player's window size.
          // We must use the map's intrinsic pixel dimensions to calculate how many columns it has.
          calculatedCols = Math.round(mapPixelWidth / gridSize);
          calculatedRows = Math.round(mapPixelHeight / gridSize);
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
          sightBlockingGrid = calculateSightBlockingGrid(
            action.payload.walls,
            state.customWalls,
            newGridConfig,
            dimensions,
            wallBlocksSight
          );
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
        // DON'T overwrite the user's manual/freegrid setting with the auto-scaled canvas gridCellSize
        gridSize: isFreeGridOrManual ? state.gridSize : (newGridConfig.gridCellSize || state.gridSize),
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

    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
