/**
 * Fog of War Manager - handles both shadowcasting and polygon-based vision
 */

import { calculateVisibility } from '../utils/shadowcasting.js';
import { calculateVisionPolygon } from '../utils/polygonVision.js';

export class FogOfWarManager {
  constructor() {
    this.visibleCells = new Set();
    this.visionPolygons = [];
    this.lastVisionSources = [];
  }

  calculateFogOfWar(state, visionSystem = 'shadowcast', forceRecalculate = false) {
    if (!state.settings.fogOfWarEnabled) {
      this.visibleCells.clear();
      this.visionPolygons = [];
      return { visibleCells: this.visibleCells, visionPolygons: this.visionPolygons };
    }

    const visionSources = this.collectVisionSources(state);

    if (visionSources.length === 0) {
      // When no vision sources exist, provide full vision (no fog)
      this.visibleCells = this.createFullVisibleCells(state);
      this.visionPolygons = this.createFullVisionPolygon(state);
      return { visibleCells: this.visibleCells, visionPolygons: this.visionPolygons };
    }

    // Respect visionUpdateMode for all systems
    const updateMode = state.settings.visionUpdateMode || 'on_drop';
    
    if (!forceRecalculate && !this.hasVisionChanged(visionSources, updateMode)) {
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

    return { visibleCells: this.visibleCells, visionPolygons: this.visionPolygons };
  }

  collectVisionSources(state) {
    const sources = [];

    // Use dynamic grid configuration for vision calculations
    // If no grid configuration exists, calculate based on canvas size
    let gridConfig = state.gridConfiguration;
    if (!gridConfig || !gridConfig.gridColumns || !gridConfig.gridRows) {
      const canvasWidth = state.canvas?.width || window.innerWidth;
      const canvasHeight = state.canvas?.height || window.innerHeight;
      const gridSize = state.gridSize || 60;
      
      gridConfig = {
        gridColumns: Math.floor(canvasWidth / gridSize),
        gridRows: Math.floor(canvasHeight / gridSize),
        gridCellSize: gridSize
      };
      
      console.warn('FogOfWarManager: Missing gridConfiguration, using canvas-based fallback:', gridConfig);
    }

    // Calculate correct offsets for free grid mode
    const isFreeGrid = state.settings.physicalGridSize === 'freegrid';
    let effectiveOffsetX = state.gridOffsetX;
    let effectiveOffsetY = state.gridOffsetY;
    
    if (isFreeGrid) {
      // Use same coordinate system as other functions in free grid mode
      const canvasWidth = state.canvas?.width || window.innerWidth;
      const canvasHeight = state.canvas?.height || window.innerHeight;
      // Use actual map pixel dimensions from gridConfiguration
      const mapWidth = gridConfig.mapPixelWidth || state.mapDimensions?.width || gridConfig.gridColumns;
      const mapHeight = gridConfig.mapPixelHeight || state.mapDimensions?.height || gridConfig.gridRows;
      const scaleX = canvasWidth / mapWidth;
      const scaleY = canvasHeight / mapHeight;
      const scale = Math.min(scaleX, scaleY);
      
      const scaledMapWidth = mapWidth * scale;
      const scaledMapHeight = mapHeight * scale;
      effectiveOffsetX = (canvasWidth - scaledMapWidth) / 2;
      effectiveOffsetY = (canvasHeight - scaledMapHeight) / 2;
    }

    // Collect vision from dummy tokens whenever they exist (in addition to regular characters)
    if (state.dummyTokens && state.dummyTokens.length > 0) {
      state.dummyTokens.forEach(token => {
        if ((token.state === 'active' || token.state === 'activating' || token.state === 'deactivating') && token.visionRadius > 0) {
          const visionRangePixels = token.visionRadius * state.gridSize;
          
          sources.push({
            id: `dummy-${token.id}`,
            type: 'dummy_token',
            originGridX: token.gridX,
            originGridY: token.gridY,
            originPixels: {
              x: effectiveOffsetX + token.gridX * (gridConfig.gridCellSize || state.gridSize) + (gridConfig.gridCellSize || state.gridSize) / 2,
              y: effectiveOffsetY + token.gridY * (gridConfig.gridCellSize || state.gridSize) + (gridConfig.gridCellSize || state.gridSize) / 2
            },
            visionRangeGrid: token.visionRadius,
            visionRangePixels: visionRangePixels,
            fovAngle: 360,
            rotation: 0
          });
        }
      });
    }

    // Always include regular character vision (coexisting with dummy tokens)
    if (state.selectedChar && !state.selectedChar.isDummyToken) {
      // Include both player characters and enemies in vision calculations
      const visionRangeGrid = 15;
      const visionRangePixels = visionRangeGrid * state.gridSize;

      sources.push({
        id: state.selectedChar.id,
        type: state.selectedChar.isPlayer ? 'character' : 'enemy',
        originGridX: state.selectedChar.gridX,
        originGridY: state.selectedChar.gridY,
        originPixels: {
          x: effectiveOffsetX + state.selectedChar.gridX * (gridConfig.gridCellSize || state.gridSize) + (gridConfig.gridCellSize || state.gridSize) / 2,
          y: effectiveOffsetY + state.selectedChar.gridY * (gridConfig.gridCellSize || state.gridSize) + (gridConfig.gridCellSize || state.gridSize) / 2
        },
        visionRangeGrid: visionRangeGrid,
        visionRangePixels: visionRangePixels,
        fovAngle: 360,
        rotation: 0
      });
      
      // If Link Vision is enabled, also include all other player characters
      if (state.settings.linkVision !== false && state.characters && state.characters.length > 0) {
        const visionRangeGrid = 15;
        
        // Provide vision for all player characters
        state.characters.forEach(character => {
          if (character.isPlayer && character.id !== state.selectedChar.id) {
            const visionRangePixels = visionRangeGrid * state.gridSize;

            sources.push({
              id: character.id,
              type: 'character',
              originGridX: character.gridX,
              originGridY: character.gridY,
              originPixels: {
                x: effectiveOffsetX + character.gridX * (gridConfig.gridCellSize || state.gridSize) + (gridConfig.gridCellSize || state.gridSize) / 2,
                y: effectiveOffsetY + character.gridY * (gridConfig.gridCellSize || state.gridSize) + (gridConfig.gridCellSize || state.gridSize) / 2
              },
              visionRangeGrid: visionRangeGrid,
              visionRangePixels: visionRangePixels,
              fovAngle: 360,
              rotation: 0
            });
          }
        });
      }
    } else {
      // If no character is selected but characters exist, provide vision for all player characters
      if (state.characters && state.characters.length > 0) {
        const visionRangeGrid = 15;
        
        // Provide vision for all player characters
        state.characters.forEach(character => {
          if (character.isPlayer) {
            const visionRangePixels = visionRangeGrid * state.gridSize;

            sources.push({
              id: character.id,
              type: 'character',
              originGridX: character.gridX,
              originGridY: character.gridY,
              originPixels: {
                x: effectiveOffsetX + character.gridX * (gridConfig.gridCellSize || state.gridSize) + (gridConfig.gridCellSize || state.gridSize) / 2,
                y: effectiveOffsetY + character.gridY * (gridConfig.gridCellSize || state.gridSize) + (gridConfig.gridCellSize || state.gridSize) / 2
              },
              visionRangeGrid: visionRangeGrid,
              visionRangePixels: visionRangePixels,
              fovAngle: 360,
              rotation: 0
            });
          }
        });
      }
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
    const mapDimensions = {
      width: gridConfig.gridColumns,
      height: gridConfig.gridRows
    };

    this.visibleCells = calculateVisibility(visionSources, isBlocked, state.mapWalls || [], mapDimensions, state.gridConfiguration);
    this.visionPolygons = [];
  }

  calculatePolygonVision(visionSources, state) {
    const isFreeGrid = state.settings?.physicalGridSize === 'freegrid';
    const canvas = state.canvas;
    // Get grid configuration from state
    const gridConfig = state.gridConfiguration || null;
    
    this.visionPolygons = visionSources.map(source => {
      if (source.visionRangePixels > 0) {
        return calculateVisionPolygon(
          source.originPixels,
          source.visionRangePixels,
          state.mapWalls || [],
          state.mapDataDimensions || state.gridConfiguration, // Use grid configuration if mapDataDimensions is not available
          state.gridSize,
          state.gridOffsetX,
          state.gridOffsetY,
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