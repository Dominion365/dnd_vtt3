# Flexible Grid Scaling Architecture Specification

## Executive Summary

This document outlines the architectural design for replacing the hardcoded 36x20 grid constraint with a flexible, user-configurable grid system that supports custom dimensions per map while maintaining backward compatibility.

## Current System Problems

### Hardcoded Constraints
- **Fixed 36x20 grid** in multiple components:
  - [`GameBoard.jsx:333-334`](../src/components/GameBoard.jsx:333): Grid columns/rows hardcoded
  - [`mapLoader.js:221-223`](../src/utils/mapLoader.js:221): Canvas grid area calculations
  - [`geometryUtils.js:53-54`](../src/utils/geometryUtils.js:53): Coordinate transformations

### Coordinate System Issues
- All subsystems locked to fixed grid dimensions:
  - Wall coordinates
  - Fog of war calculations
  - Door positions
  - Pathfinding algorithms
  - Token positions

### Map Data Ignored
- Maps contain actual dimensions (e.g., 1920x1080 pixels)
- Maps specify grid sizes (e.g., 55px per cell)
- These values are currently unused for grid calculation

## Architecture Design

### 1. Dynamic Grid State Management

#### Core Grid State Structure
```javascript
// In GameContext state
gridConfiguration: {
  // User-defined grid dimensions (replaces hardcoded 36x20)
  gridColumns: 40,        // User configurable per map
  gridRows: 30,          // User configurable per map
  
  // Calculated values
  gridCellSize: 60,      // Pixels per grid cell on canvas
  gridOffsetX: 0,        // Horizontal centering offset
  gridOffsetY: 0,        // Vertical centering offset
  
  // Map reference dimensions
  mapPixelWidth: 1920,   // Original map width in pixels
  mapPixelHeight: 1080,  // Original map height in pixels
  mapGridSize: 55,       // Original map's grid size in pixels
  
  // Scaling factors for coordinate transformation
  scaleFactorX: 1.0,     // gridColumns * gridCellSize / mapPixelWidth
  scaleFactorY: 1.0,     // gridRows * gridCellSize / mapPixelHeight
  
  // Grid modes
  gridMode: 'custom',    // 'custom' | 'auto' | 'legacy' | 'pixel-accurate'
  wallMode: 'pixel',     // 'pixel' | 'grid-snap'
  
  // Backward compatibility
  legacyMode: false      // When true, forces 36x20 grid
}
```

#### Map Configuration Extension
```javascript
// Enhanced map data structure
mapData: {
  // Existing fields
  dimensions: {
    width: 1920,
    height: 1080,
    gridSize: 55,
    gridDistance: 5
  },
  
  // New grid configuration
  gridConfig: {
    defaultColumns: 35,    // Suggested based on width/gridSize
    defaultRows: 20,       // Suggested based on height/gridSize
    userColumns: 40,       // User override
    userRows: 30,         // User override
    allowCustom: true,     // Whether map supports custom grids
    minColumns: 20,
    maxColumns: 100,
    minRows: 15,
    maxRows: 100
  },
  
  // Wall coordinate system
  wallCoordinateSystem: 'pixel',  // 'pixel' | 'grid'
  walls: [...]
}
```

### 2. Coordinate System Transformation

#### Three-Layer Coordinate System
```
1. Map Pixel Space: Original map coordinates (e.g., wall at [495, 220])
2. Grid Cell Space: Logical grid coordinates (e.g., token at [10, 5])  
3. Canvas Pixel Space: Screen rendering coordinates
```

#### Core Transformation Functions

```javascript
// Transform map pixel coordinates to grid cell coordinates
function mapPixelsToGridCell(mapX, mapY, gridConfig) {
  const { mapPixelWidth, mapPixelHeight, gridColumns, gridRows } = gridConfig;
  
  return {
    gridX: Math.floor((mapX / mapPixelWidth) * gridColumns),
    gridY: Math.floor((mapY / mapPixelHeight) * gridRows)
  };
}

// Transform grid cell coordinates to canvas pixels
function gridCellToCanvas(gridX, gridY, gridConfig) {
  const { gridCellSize, gridOffsetX, gridOffsetY } = gridConfig;
  
  return {
    canvasX: gridOffsetX + (gridX * gridCellSize),
    canvasY: gridOffsetY + (gridY * gridCellSize)
  };
}

// Transform map pixel coordinates directly to canvas pixels
function mapPixelsToCanvas(mapX, mapY, gridConfig) {
  const { scaleFactorX, scaleFactorY, gridOffsetX, gridOffsetY } = gridConfig;
  
  return {
    canvasX: gridOffsetX + (mapX * scaleFactorX),
    canvasY: gridOffsetY + (mapY * scaleFactorY)
  };
}

// Bidirectional transformations
function canvasToGridCell(canvasX, canvasY, gridConfig) {
  const { gridCellSize, gridOffsetX, gridOffsetY } = gridConfig;
  
  return {
    gridX: Math.floor((canvasX - gridOffsetX) / gridCellSize),
    gridY: Math.floor((canvasY - gridOffsetY) / gridCellSize)
  };
}

function gridCellToMapPixels(gridX, gridY, gridConfig) {
  const { gridColumns, gridRows, mapPixelWidth, mapPixelHeight } = gridConfig;
  
  return {
    mapX: (gridX / gridColumns) * mapPixelWidth,
    mapY: (gridY / gridRows) * mapPixelHeight
  };
}
```

### 3. Component Integration Strategy

#### GameBoard.jsx Changes
```javascript
// Replace hardcoded grid dimensions
const resizeCanvas = () => {
  // OLD: const gridCols = 36; const gridRows = 20;
  
  // NEW: Get from grid configuration
  const { gridColumns, gridRows } = state.gridConfiguration;
  
  // Calculate grid cell size to fit canvas
  const canvasWidth = window.innerWidth;
  const canvasHeight = window.innerHeight;
  
  let gridCellSize;
  if (state.settings.physicalGridSize === 'freegrid') {
    gridCellSize = state.gridConfiguration.gridCellSize;
  } else {
    const gridSizeX = canvasWidth / gridColumns;
    const gridSizeY = canvasHeight / gridRows;
    gridCellSize = Math.min(gridSizeX, gridSizeY);
  }
  
  // Calculate grid area and offsets
  const gridAreaWidth = gridColumns * gridCellSize;
  const gridAreaHeight = gridRows * gridCellSize;
  const gridOffsetX = (canvasWidth - gridAreaWidth) / 2;
  const gridOffsetY = (canvasHeight - gridAreaHeight) / 2;
  
  // Update grid configuration
  updateGridConfiguration({
    gridCellSize,
    gridOffsetX,
    gridOffsetY,
    scaleFactorX: gridAreaWidth / state.gridConfiguration.mapPixelWidth,
    scaleFactorY: gridAreaHeight / state.gridConfiguration.mapPixelHeight
  });
};
```

#### mapLoader.js Changes
```javascript
export function transformMapCoordsToCanvas(mapX, mapY, mapDimensions, gridConfig) {
  const { wallMode } = gridConfig;
  
  if (wallMode === 'pixel') {
    // Use pixel-accurate transformation
    return mapPixelsToCanvas(mapX, mapY, gridConfig);
  } else {
    // Snap to grid cells
    const gridCell = mapPixelsToGridCell(mapX, mapY, gridConfig);
    return gridCellToCanvas(gridCell.gridX, gridCell.gridY, gridConfig);
  }
}
```

#### geometryUtils.js Changes
```javascript
export function convertMapToCanvas(mapX, mapY, gridConfig, mapDimensions) {
  // Replace hardcoded 36x20 with dynamic grid configuration
  const { gridColumns, gridRows, gridCellSize, gridOffsetX, gridOffsetY } = gridConfig;
  
  const canvasGridAreaWidth = gridColumns * gridCellSize;
  const canvasGridAreaHeight = gridRows * gridCellSize;
  
  // Rest of transformation logic...
}
```

#### FogOfWarManager.js Changes
```javascript
collectVisionSources(state) {
  const { gridConfiguration } = state;
  const { gridColumns, gridRows } = gridConfiguration;
  
  // Use dynamic grid dimensions instead of hardcoded values
  // Calculate vision ranges based on actual grid dimensions
}
```

### 4. Backward Compatibility Strategy

#### Legacy Mode Support
```javascript
// In GameContext initialization
function initializeGridConfiguration(mapData, legacyMode = false) {
  if (legacyMode || !mapData?.gridConfig) {
    // Use legacy 36x20 grid
    return {
      gridColumns: 36,
      gridRows: 20,
      gridMode: 'legacy',
      legacyMode: true,
      // ... other defaults
    };
  }
  
  // Use new flexible grid system
  return {
    gridColumns: mapData.gridConfig.userColumns || mapData.gridConfig.defaultColumns,
    gridRows: mapData.gridConfig.userRows || mapData.gridConfig.defaultRows,
    gridMode: 'custom',
    legacyMode: false,
    // ... calculate other values
  };
}
```

#### Wall Data Migration
```javascript
// Convert legacy wall coordinates to new system
function migrateWallData(walls, fromGrid, toGrid) {
  if (fromGrid.gridColumns === toGrid.gridColumns && 
      fromGrid.gridRows === toGrid.gridRows) {
    return walls; // No migration needed
  }
  
  return walls.map(wall => {
    const [x1, y1, x2, y2] = wall.c;
    
    // Transform from old grid space to map pixel space
    const mapCoords1 = gridCellToMapPixels(
      (x1 / fromGrid.canvasWidth) * fromGrid.gridColumns,
      (y1 / fromGrid.canvasHeight) * fromGrid.gridRows,
      fromGrid
    );
    
    const mapCoords2 = gridCellToMapPixels(
      (x2 / fromGrid.canvasWidth) * fromGrid.gridColumns,
      (y2 / fromGrid.canvasHeight) * fromGrid.gridRows,
      fromGrid
    );
    
    // Store in map pixel space for flexibility
    return {
      ...wall,
      c: [mapCoords1.mapX, mapCoords1.mapY, mapCoords2.mapX, mapCoords2.mapY],
      coordinateSystem: 'pixel'
    };
  });
}
```

### 5. Grid Scaling Modes

#### Mode Definitions

1. **Custom Mode** (`custom`)
   - User defines exact grid dimensions
   - Walls scale/stretch to fit grid
   - Most flexible option

2. **Auto-Calculate Mode** (`auto`)
   - Calculate grid from map dimensions and grid size
   - Example: 1920px / 55px = ~35 columns
   - Maintains map's intended scale

3. **Legacy Mode** (`legacy`)
   - Forces 36x20 grid for backward compatibility
   - Required for old saved games

4. **Pixel-Accurate Mode** (`pixel-accurate`)
   - Grid overlay doesn't affect wall positions
   - Walls remain at exact pixel coordinates
   - Grid is purely visual

5. **Physical Grid Mode** (`physical`)
   - Maintains 5ft squares at correct physical size
   - Based on screen DPI and size
   - For in-person gaming with physical miniatures

#### Mode Implementation
```javascript
function applyGridMode(mode, mapData, settings) {
  switch (mode) {
    case 'custom':
      return {
        gridColumns: settings.customColumns || 40,
        gridRows: settings.customRows || 30,
        wallMode: settings.wallMode || 'pixel'
      };
      
    case 'auto':
      const cols = Math.round(mapData.dimensions.width / mapData.dimensions.gridSize);
      const rows = Math.round(mapData.dimensions.height / mapData.dimensions.gridSize);
      return {
        gridColumns: cols,
        gridRows: rows,
        wallMode: 'pixel'
      };
      
    case 'legacy':
      return {
        gridColumns: 36,
        gridRows: 20,
        wallMode: 'grid-snap'
      };
      
    case 'pixel-accurate':
      return {
        gridColumns: settings.overlayColumns || 36,
        gridRows: settings.overlayRows || 20,
        wallMode: 'pixel'
      };
      
    case 'physical':
      const ppi = calculatePPI(settings.screenSize);
      const cellSize = ppi; // 1 inch = 1 grid cell for 5ft squares
      return {
        gridCellSize: cellSize,
        gridColumns: Math.floor(window.innerWidth / cellSize),
        gridRows: Math.floor(window.innerHeight / cellSize),
        wallMode: 'pixel'
      };
  }
}
```

### 6. User Interface for Grid Configuration

#### Settings Panel Addition
```javascript
// New grid configuration UI component
const GridConfigPanel = ({ mapData, gridConfig, onUpdate }) => {
  return (
    <div className="grid-config-panel">
      <h3>Grid Configuration</h3>
      
      <label>Grid Mode:
        <select value={gridConfig.gridMode} onChange={e => onUpdate({gridMode: e.target.value})}>
          <option value="custom">Custom Dimensions</option>
          <option value="auto">Auto-Calculate from Map</option>
          <option value="legacy">Legacy (36x20)</option>
          <option value="pixel-accurate">Pixel-Accurate Walls</option>
          <option value="physical">Physical Grid</option>
        </select>
      </label>
      
      {gridConfig.gridMode === 'custom' && (
        <>
          <label>Columns:
            <input type="number" 
                   value={gridConfig.gridColumns} 
                   min="20" max="100"
                   onChange={e => onUpdate({gridColumns: parseInt(e.target.value)})} />
          </label>
          
          <label>Rows:
            <input type="number" 
                   value={gridConfig.gridRows}
                   min="15" max="100" 
                   onChange={e => onUpdate({gridRows: parseInt(e.target.value)})} />
          </label>
        </>
      )}
      
      <label>Wall Mode:
        <select value={gridConfig.wallMode} onChange={e => onUpdate({wallMode: e.target.value})}>
          <option value="pixel">Pixel-Accurate</option>
          <option value="grid-snap">Grid-Snapped</option>
        </select>
      </label>
      
      <div className="grid-info">
        <p>Map Resolution: {mapData.dimensions.width} × {mapData.dimensions.height}</p>
        <p>Map Grid Size: {mapData.dimensions.gridSize}px</p>
        <p>Current Grid: {gridConfig.gridColumns} × {gridConfig.gridRows}</p>
        <p>Cell Size: {gridConfig.gridCellSize.toFixed(1)}px</p>
      </div>
    </div>
  );
};
```

## Implementation Plan

### Phase 1: Core Infrastructure (Priority: High)
1. **Update GameContext**
   - Add `gridConfiguration` state
   - Create grid configuration reducer actions
   - Implement initialization logic

2. **Create Coordinate Transformation Module**
   - Implement all transformation functions
   - Create unit tests for transformations
   - Document coordinate spaces

### Phase 2: Component Updates (Priority: High)
1. **Update GameBoard.jsx**
   - Replace hardcoded 36x20 references
   - Use dynamic grid configuration
   - Update canvas sizing logic

2. **Update mapLoader.js**
   - Remove hardcoded grid dimensions
   - Implement new transformation functions
   - Support both pixel and grid-snap modes

3. **Update geometryUtils.js**
   - Replace fixed grid calculations
   - Use grid configuration object

### Phase 3: System Integration (Priority: Medium)
1. **Update FogOfWarManager**
   - Use dynamic grid dimensions
   - Adjust vision calculations

2. **Update Pathfinding**
   - Support variable grid sizes
   - Maintain performance optimization

3. **Update Door System**
   - Transform door coordinates properly
   - Support both coordinate systems

### Phase 4: Backward Compatibility (Priority: Medium)
1. **Implement Legacy Mode**
   - Detect old save files
   - Auto-enable legacy mode
   - Provide migration path

2. **Create Wall Migration Tool**
   - Convert old wall coordinates
   - Store in new format
   - Validate transformed data

### Phase 5: User Interface (Priority: Low)
1. **Add Grid Configuration UI**
   - Create settings panel
   - Add to map selection screen
   - Persist user preferences

2. **Add Visual Feedback**
   - Show grid preview
   - Display coordinate information
   - Indicate active mode

## Testing Strategy

### Unit Tests
```javascript
describe('Grid Transformation', () => {
  test('mapPixelsToGridCell conversion', () => {
    const config = {
      mapPixelWidth: 1920,
      mapPixelHeight: 1080,
      gridColumns: 40,
      gridRows: 30
    };
    
    const result = mapPixelsToGridCell(960, 540, config);
    expect(result).toEqual({ gridX: 20, gridY: 15 });
  });
  
  test('backward compatibility with 36x20', () => {
    const legacyConfig = initializeGridConfiguration(null, true);
    expect(legacyConfig.gridColumns).toBe(36);
    expect(legacyConfig.gridRows).toBe(20);
  });
});
```

### Integration Tests
- Load different map types with various grid configurations
- Verify wall rendering at correct positions
- Test fog of war with different grid sizes
- Validate pathfinding across grid boundaries

### Performance Tests
- Measure rendering performance with large grids (100x100)
- Test coordinate transformation speed
- Verify memory usage with multiple grid configurations

## Migration Guide

### For Existing Projects
1. **Backup existing data**
2. **Run migration tool** on wall coordinates
3. **Test in legacy mode** first
4. **Gradually transition** to new grid modes
5. **Update saved games** to new format

### For New Projects
1. **Choose appropriate grid mode** for your use case
2. **Configure grid dimensions** per map
3. **Select wall coordinate system** (pixel vs grid-snap)
4. **Save configuration** with map data

## Performance Considerations

### Optimization Strategies
1. **Cache transformation matrices** for frequently used configurations
2. **Use lookup tables** for grid cell calculations
3. **Batch coordinate transformations** when possible
4. **Implement dirty flag system** to avoid unnecessary recalculations

### Memory Management
```javascript
// Cache frequently used calculations
const transformationCache = new Map();

function getCachedTransform(gridConfig) {
  const key = `${gridConfig.gridColumns}x${gridConfig.gridRows}`;
  
  if (!transformationCache.has(key)) {
    transformationCache.set(key, {
      scaleX: gridConfig.gridColumns / gridConfig.mapPixelWidth,
      scaleY: gridConfig.gridRows / gridConfig.mapPixelHeight,
      // ... other cached values
    });
  }
  
  return transformationCache.get(key);
}
```

## API Documentation

### GridConfiguration Object
```typescript
interface GridConfiguration {
  // Grid dimensions
  gridColumns: number;        // Number of columns in the grid
  gridRows: number;          // Number of rows in the grid
  
  // Display properties
  gridCellSize: number;      // Size of each cell in pixels
  gridOffsetX: number;       // X offset for centering
  gridOffsetY: number;       // Y offset for centering
  
  // Map properties
  mapPixelWidth: number;     // Original map width
  mapPixelHeight: number;    // Original map height
  mapGridSize: number;       // Original map grid size
  
  // Scaling
  scaleFactorX: number;      // X-axis scale factor
  scaleFactorY: number;      // Y-axis scale factor
  
  // Modes
  gridMode: GridMode;        // Current grid mode
  wallMode: WallMode;        // Wall coordinate mode
  legacyMode: boolean;       // Legacy compatibility flag
}

type GridMode = 'custom' | 'auto' | 'legacy' | 'pixel-accurate' | 'physical';
type WallMode = 'pixel' | 'grid-snap';
```

### Transformation Functions
```typescript
// Primary transformation functions
function mapPixelsToGridCell(mapX: number, mapY: number, config: GridConfiguration): GridCoordinate;
function gridCellToCanvas(gridX: number, gridY: number, config: GridConfiguration): CanvasCoordinate;
function mapPixelsToCanvas(mapX: number, mapY: number, config: GridConfiguration): CanvasCoordinate;

// Reverse transformations
function canvasToGridCell(canvasX: number, canvasY: number, config: GridConfiguration): GridCoordinate;
function gridCellToMapPixels(gridX: number, gridY: number, config: GridConfiguration): MapCoordinate;
function canvasToMapPixels(canvasX: number, canvasY: number, config: GridConfiguration): MapCoordinate;
```

## Conclusion

This flexible grid architecture provides:
1. **User control** over grid dimensions per map
2. **Multiple grid modes** for different use cases
3. **Backward compatibility** with existing content
4. **Clean coordinate transformation** system
5. **Performance optimizations** for large grids
6. **Clear migration path** from legacy system

The implementation maintains the existing user experience while adding powerful new capabilities for customizing the grid system to match any map or playstyle.