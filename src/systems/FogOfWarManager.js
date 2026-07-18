/**
 * Fog of War Manager - handles both shadowcasting and polygon-based vision
 */

import { calculateVisibility } from '../utils/shadowcasting.js';
import { calculateVisionPolygon } from '../utils/polygonVision.js';
import { gridToCanvas } from '../utils/coordinateTransform.js';
import { getVisionRangeGrid } from '../utils/visionUtils.js';

export class FogOfWarManager {
  constructor() {
    this.visibleCells = new Set();
    this.visionPolygons = [];
    this.lastVisionSources = [];
    this.lastVisionSystem = null;
    this.lastWallCount = -1; // Track wall count to detect changes
    this.lastCustomWallCount = -1;
  }

  calculateFogOfWar(state, visionSystem = 'shadowcast', forceRecalculate = false) {
    if (!state.settings.fogOfWarEnabled) {
      this.visibleCells.clear();
      this.visionPolygons = [];
      this.lastVisionSystem = null;
      this.lastWallCount = -1;
      this.lastCustomWallCount = -1;
      return { visibleCells: this.visibleCells, visionPolygons: this.visionPolygons };
    }

    const visionSources = this.collectVisionSources(state);
    const visionSystemChanged = visionSystem !== this.lastVisionSystem;

    if (visionSources.length === 0) {
      // Fog should conceal the map until a player token provides vision.
      this.visibleCells = new Set();
      this.visionPolygons = [];
      this.lastVisionSources = [];
      this.lastVisionSystem = visionSystem;
      return { visibleCells: this.visibleCells, visionPolygons: this.visionPolygons };
    }

    // Respect visionUpdateMode for all systems
    const updateMode = state.settings.visionUpdateMode || 'on_drop';

    // Check if walls have changed (added/removed)
    const currentWallCount = (state.mapWalls?.length || 0) + (state.customWalls?.length || 0);
    const wallsChanged = currentWallCount !== this.lastWallCount ||
      (state.customWalls?.length || 0) !== this.lastCustomWallCount;
    this.lastWallCount = currentWallCount;
    this.lastCustomWallCount = state.customWalls?.length || 0;

    if (!forceRecalculate && !visionSystemChanged && !wallsChanged && !this.hasVisionChanged(visionSources, updateMode)) {
      return { visibleCells: this.visibleCells, visionPolygons: this.visionPolygons };
    }

    if (visionSystem === 'polygon') {
      this.calculatePolygonVision(visionSources, state);
    } else {
      this.calculateShadowcastVision(visionSources, state);
    }

    this.lastVisionSources = visionSources.map(s => ({
      id: s.id,
      gridX: s.originGridX,
      gridY: s.originGridY,
      range: s.visionRangeGrid
    }));
    this.lastVisionSystem = visionSystem;

    return { visibleCells: this.visibleCells, visionPolygons: this.visionPolygons };
  }

  collectVisionSources(state) {
    const sources = [];

    // Use dynamic grid configuration for vision calculations
    const gridConfig = state.gridConfiguration;
    if (!gridConfig || !gridConfig.gridColumns || !gridConfig.gridRows) {
      return sources;
    }

    const effectiveGridSize = gridConfig.gridCellSize || state.gridSize || 60;

    // Collect vision from dummy tokens
    if (state.dummyTokens && state.dummyTokens.length > 0) {
      state.dummyTokens.forEach(token => {
        if ((token.state === 'active' || token.state === 'activating' || token.state === 'deactivating') && token.visionRadius > 0) {
          const visionRangePixels = token.visionRadius * effectiveGridSize;
          const canvasPos = gridToCanvas(token.gridX, token.gridY, gridConfig, effectiveGridSize);

          sources.push({
            id: `dummy-${token.id}`,
            type: 'dummy_token',
            originGridX: token.gridX,
            originGridY: token.gridY,
            originPixels: {
              x: canvasPos.canvasX,
              y: canvasPos.canvasY
            },
            visionRangeGrid: token.visionRadius,
            visionRangePixels: visionRangePixels,
            fovAngle: 360,
            rotation: 0
          });
        }
      });
    }

    const isGm = state.networkState?.role === 'gamemaster' || !state.networkState?.connected;

    // Always include regular character vision (but restrict enemies for players)
    const useSelectedCharVision = state.selectedChar && !state.selectedChar.isDummyToken && (isGm || state.selectedChar.isPlayer);

    if (useSelectedCharVision) {
      const visionRangeGrid = getVisionRangeGrid(state.selectedChar);
      const visionRangePixels = visionRangeGrid * effectiveGridSize;
      const canvasPos = gridToCanvas(state.selectedChar.gridX, state.selectedChar.gridY, gridConfig, effectiveGridSize);

      sources.push({
        id: state.selectedChar.id,
        type: state.selectedChar.isPlayer ? 'character' : 'enemy',
        originGridX: state.selectedChar.gridX,
        originGridY: state.selectedChar.gridY,
        originPixels: {
          x: canvasPos.canvasX,
          y: canvasPos.canvasY
        },
        visionRangeGrid: visionRangeGrid,
        visionRangePixels: visionRangePixels,
        fovAngle: 360,
        rotation: 0
      });

      // If Link Vision is enabled, also include all other player characters
      if (state.settings.linkVision !== false && state.characters && state.characters.length > 0) {
        state.characters.forEach(character => {
          if (character.isPlayer && character.id !== state.selectedChar.id) {
            const characterVisionRangeGrid = getVisionRangeGrid(character);
            const canvasPosOther = gridToCanvas(character.gridX, character.gridY, gridConfig, effectiveGridSize);

            sources.push({
              id: character.id,
              type: 'character',
              originGridX: character.gridX,
              originGridY: character.gridY,
              originPixels: {
                x: canvasPosOther.canvasX,
                y: canvasPosOther.canvasY
              },
              visionRangeGrid: characterVisionRangeGrid,
              visionRangePixels: characterVisionRangeGrid * effectiveGridSize,
              fovAngle: 360,
              rotation: 0
            });
          }
        });
      }
    } else if (state.characters && state.characters.length > 0) {
      // If no character is selected, provide vision for all player characters
      state.characters.forEach(character => {
        if (character.isPlayer) {
          const visionRangeGrid = getVisionRangeGrid(character);
          const canvasPosOther = gridToCanvas(character.gridX, character.gridY, gridConfig, effectiveGridSize);

          sources.push({
            id: character.id,
            type: 'character',
            originGridX: character.gridX,
            originGridY: character.gridY,
            originPixels: {
              x: canvasPosOther.canvasX,
              y: canvasPosOther.canvasY
            },
            visionRangeGrid: visionRangeGrid,
            visionRangePixels: visionRangeGrid * effectiveGridSize,
            fovAngle: 360,
            rotation: 0
          });
        }
      });
    }

    return sources;
  }

  calculateShadowcastVision(visionSources, state) {
    const isBlocked = (gridX, gridY) => {
      const anySourceOccupies = visionSources.some(source =>
        source.originGridX === gridX && source.originGridY === gridY
      );

      const cellKey = `${gridX},${gridY}`;
      const isWallBlocked = state.sightBlockingGrid ?
        (state.sightBlockingGrid.get(cellKey) || false) : false;

      return !anySourceOccupies && isWallBlocked;
    };

    // Use grid configuration dimensions instead of state.mapDimensions for proper dynamic grid support
    const gridConfig = state.gridConfiguration || {};
    const gridSize = gridConfig.gridCellSize || state.gridSize || 60;

    // Calculate virtual boundaries based on the actual map image dimensions.
    // This allows shadowcasting to reveal map areas that fall outside the defined grid.
    const mapDimensions = {
      width: gridConfig.gridColumns,
      height: gridConfig.gridRows
    };

    if (gridConfig.mapPixelWidth && gridConfig.gridColumns) {
      // The image-relative coordinates need to be mapped to grid units.
      // In our current system, gridOffsetX/Y is where the image (and grid 0,0) starts on the canvas.
      // However, we need to know if the grid has internally-defined padding relative to the image.
      const dim = state.mapDataDimensions;
      const padding = dim?.padding || 0;
      const mMinX = dim?.wallExtents?.minX || 0;
      const mMinY = dim?.wallExtents?.minY || 0;
      const mWidth = dim?.wallExtents ? (dim.wallExtents.maxX - dim.wallExtents.minX) : (gridConfig.mapPixelWidth || 1920);
      const mHeight = dim?.wallExtents ? (dim.wallExtents.maxY - dim.wallExtents.minY) : (gridConfig.mapPixelHeight || 1080);

      const paddingX = (dim?.width || 0) * padding;
      const paddingY = (dim?.height || 0) * padding;

      const startX = paddingX + mMinX;
      const startY = paddingY + mMinY;
      const mpw = gridConfig.mapPixelWidth;
      const mph = gridConfig.mapPixelHeight;
      const pixelGridSize = (mWidth / gridConfig.gridColumns) || (gridConfig.mapPixelWidth / gridConfig.gridColumns);

      if (pixelGridSize > 0) {
        // Image boundaries in grid units relative to (0,0)
        mapDimensions.minX = Math.floor(-startX / pixelGridSize);
        mapDimensions.maxX = Math.ceil((mpw - startX) / pixelGridSize);
        mapDimensions.minY = Math.floor(-startY / pixelGridSize);
        mapDimensions.maxY = Math.ceil((mph - startY) / pixelGridSize);
      }
    }

    // Merge customWalls (from draw tool) — already in FVTT format, no conversion needed
    const allWalls = [...(state.mapWalls || []), ...(state.customWalls || [])];
    this.visibleCells = calculateVisibility(visionSources, isBlocked, allWalls, mapDimensions, state.gridConfiguration);
    this.visionPolygons = [];
  }

  calculatePolygonVision(visionSources, state) {
    const isFreeGrid = state.settings?.physicalGridSize === 'freegrid';
    const canvas = state.canvas;
    // Get grid configuration from state
    const gridConfig = state.gridConfiguration || null;

    this.visionPolygons = visionSources.map(source => {
      if (source.visionRangePixels > 0) {
        // Merge customWalls (from draw tool) — already in FVTT format, no conversion needed
        const allWalls = [...(state.mapWalls || []), ...(state.customWalls || [])];
        return calculateVisionPolygon(
          source.originPixels,
          source.visionRangePixels,
          allWalls,
          state.mapDataDimensions || state.gridConfiguration, // Use grid configuration if mapDataDimensions is not available
          gridConfig?.gridCellSize || state.gridSize,
          gridConfig?.gridOffsetX || state.gridOffsetX,
          gridConfig?.gridOffsetY || state.gridOffsetY,
          {
            angle: source.fovAngle,
            rotation: source.rotation,
            rays: 72,
            isFreeGrid: isFreeGrid,
            canvas: canvas,
            gridConfig: gridConfig  // Pass grid configuration
          }
        );
      }
      return null;
    }).filter(polygon => polygon && polygon.length > 0);

    this.visibleCells.clear();
  }

  hasVisionChanged(visionSources, updateMode = 'on_drop') {
    if (visionSources.length !== this.lastVisionSources.length) {
      return true;
    }

    for (let i = 0; i < visionSources.length; i++) {
      const current = visionSources[i];
      const last = this.lastVisionSources[i];

      if (!last) return true;

      if (updateMode === 'realtime') {
        // For realtime mode, detect any movement (including fractional)
        const dx = Math.abs(current.originGridX - last.gridX);
        const dy = Math.abs(current.originGridY - last.gridY);
        if (dx > 0.01 || dy > 0.01 || current.visionRangeGrid !== last.range) {
          return true;
        }
      } else if (updateMode === 'per_square') {
        // For per_square mode, detect grid cell changes
        const currentGridX = Math.round(current.originGridX);
        const currentGridY = Math.round(current.originGridY);
        if (currentGridX !== last.gridX ||
          currentGridY !== last.gridY ||
          current.visionRangeGrid !== last.range) {
          return true;
        }
      } else {
        // For on_drop mode, detect significant position changes
        if (current.originGridX !== last.gridX ||
          current.originGridY !== last.gridY ||
          current.visionRangeGrid !== last.range) {
          return true;
        }
      }
    }

    return false;
  }

  createFullVisibleCells(state) {
    const fullVisibleCells = new Set();

    // Use grid configuration if available, otherwise use canvas dimensions
    const gridConfig = state.gridConfiguration || {};
    let gridColumns, gridRows;

    if (gridConfig.gridColumns && gridConfig.gridRows) {
      gridColumns = gridConfig.gridColumns;
      gridRows = gridConfig.gridRows;
    } else {
      // Fallback to canvas-based calculation
      const canvasWidth = state.canvas?.width || window.innerWidth;
      const canvasHeight = state.canvas?.height || window.innerHeight;
      const gridSize = state.gridSize || 60;
      gridColumns = Math.floor(canvasWidth / gridSize);
      gridRows = Math.floor(canvasHeight / gridSize);
    }

    // Add all grid cells to visible set for full vision
    for (let x = 0; x < gridColumns; x++) {
      for (let y = 0; y < gridRows; y++) {
        fullVisibleCells.add(`${x},${y}`);
      }
    }

    return fullVisibleCells;
  }

  createFullVisionPolygon(state) {
    const canvas = state.canvas;
    if (!canvas) {
      return [];
    }

    // Return a polygon that covers the entire canvas for full vision
    return [
      { x: 0, y: 0 },
      { x: canvas.width, y: 0 },
      { x: canvas.width, y: canvas.height },
      { x: 0, y: canvas.height }
    ];
  }

  isPointInPolygon(x, y, polygon) {
    if (!polygon || polygon.length < 3) return false;

    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x, yi = polygon[i].y;
      const xj = polygon[j].x, yj = polygon[j].y;

      const intersect = ((yi > y) !== (yj > y)) &&
        (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }
}
