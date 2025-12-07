# Hardcoded Grid Removal - Implementation Summary

## Overview
This document summarizes all changes made to remove hardcoded 36x20 grid dimensions from the VTT (Virtual Tabletop) application, enabling flexible grid sizes, aspect ratios, and map types.

## Problem Statement
The application had hardcoded 36x20 grid dimensions that restricted:
- Token movement to a fixed boundary even at full screen
- Fog of war calculations to the same restricted area
- Map scaling and display flexibility
- Support for different aspect ratios and map types

## Root Cause
The grid dimensions were being calculated from the map's pixel dimensions (1920x1080) divided by grid size (55px), resulting in approximately 35x20 cells - nearly identical to the hardcoded 36x20 values. The system needed to calculate grid dimensions based on canvas/window size instead.

## Changes Implemented

### Phase 1: Core Grid Calculation Fix
**File: [`src/context/GameContext.jsx`](src/context/GameContext.jsx:407-445)**

#### Key Change: Grid Calculation Based on Canvas Size
```javascript
// BEFORE: Grid calculated from map dimensions
const gridColumns = Math.ceil(mapData.width / mapData.grid);
const gridRows = Math.ceil(mapData.height / mapData.grid);

// AFTER: Grid calculated from canvas/window size
const gridColumns = Math.floor(window.innerWidth / (action.payload.gridSize || 60));
const gridRows = Math.floor(window.innerHeight / (action.payload.gridSize || 60));
```

This fundamental change allows the grid to expand to fill the entire screen, not just a portion matching the map's pixel dimensions.

### Phase 2: Pathfinding System Updates
**File: [`src/utils/pathfinding.js`](src/utils/pathfinding.js)**

#### Changes:
1. **[`transformWallCoords`](src/utils/pathfinding.js:148-150)**: Now accepts `gridConfig` parameter
   - Replaced `36 * canvasGridSize` with `gridConfig.gridColumns * canvasGridSize`
   - Replaced `20 * canvasGridSize` with `gridConfig.gridRows * canvasGridSize`

2. **Updated function signatures** to accept gridConfig:
   - `wallBlocksMovement(wall, gridX, gridY, canvasGridSize, gridOffsetX, gridOffsetY, mapDimensions, gridConfig)`
   - `isMovementBlocked(fromX, fromY, toX, toY, walls, canvasGridSize, gridOffsetX, gridOffsetY, mapDimensions, gridConfig)`
   - `findPath(start, end, walls, characters, enemies, doors, canvasGridSize, gridOffsetX, gridOffsetY, mapDimensions, gridConfig)`
   - `getReachableCells(originX, originY, maxDistance, walls, occupiedPositions, doors, canvasGridSize, gridOffsetX, gridOffsetY, mapDimensions, gridConfig)`

### Phase 3: GameBoard Component Updates
**File: [`src/components/GameBoard.jsx`](src/components/GameBoard.jsx)**

#### Changes:
- All calls to pathfinding functions now pass `state.gridConfiguration`
- Movement boundary checks use `state.gridConfiguration.gridColumns/gridRows`
- Updated [`calculateGridPath`](src/utils/dragRuler.js) calls to include gridConfig

### Phase 4: Geometry Utilities Updates
**File: [`src/utils/geometryUtils.js`](src/utils/geometryUtils.js)**

#### Changes to remove hardcoded fallbacks:
1. **[`mapPixelToGridCell`](src/utils/geometryUtils.js:36-68)**:
   - Removed `|| 36` and `|| 20` fallbacks
   - Added canvas-based dynamic fallback calculation
   - Removed wall extents limitation for full grid area usage
   
2. **[`gridCellToMapPixel`](src/utils/geometryUtils.js:70-102)**:
   - Removed hardcoded fallbacks
   - Added window size-based calculation
   - Removed wall extents limitation for full grid area usage
   
3. **[`transformMapCoordsToCanvasCoords`](src/utils/geometryUtils.js:132-165)**:
   - Dynamic grid configuration required
   - Canvas-based fallback for missing config
   - Removed wall extents limitation for full grid area usage

### Phase 5: System Components Updates

#### FogOfWarManager.js
**File: [`src/systems/FogOfWarManager.js`](src/systems/FogOfWarManager.js:54-67)**
- Removed hardcoded default gridConfiguration with 36x20 values
- Added dynamic calculation based on canvas size when gridConfig missing

#### Initial State Configuration
**File: [`src/context/GameContext.jsx`](src/context/GameContext.jsx:96-112)**
```javascript
// BEFORE
gridConfiguration: {
  gridColumns: 36,
  gridRows: 20,
  mapPixelWidth: 1920,
  mapPixelHeight: 1080
}

// AFTER
gridConfiguration: {
  gridColumns: null,     // Calculated on map load
  gridRows: null,        // Calculated on map load
  mapPixelWidth: null,   // Set from map data
  mapPixelHeight: null   // Set from map data
}
```

### Phase 6: Utility Functions Updates

#### mapLoader.js
**File: [`src/utils/mapLoader.js`](src/utils/mapLoader.js:221-237)**
- Removed `|| 36` and `|| 20` fallbacks
- Added canvas-based dynamic calculation
- Removed wall extents limitation for full grid area usage
- Fixed RealTimeVisionManager to pass gridConfiguration to coordinate transformations
- Fixed infinite loop in GameBoard.jsx resizeCanvas useEffect by removing gridSize from dependency array

#### polygonVision.js
**File: [`src/utils/polygonVision.js`](src/utils/polygonVision.js:15-35)**
- Removed hardcoded fallbacks
- Added window size-based calculation for missing gridConfig

## Key Technical Improvements

### 1. Dynamic Grid Sizing
- Grid dimensions now calculated from `window.innerWidth` and `window.innerHeight`
- Supports any screen size and aspect ratio
- No longer restricted to map pixel dimensions

### 2. Proper Coordinate Transformation
- Map Pixel Space → Grid Cell Space → Canvas Pixel Space pipeline maintained
- All transformations use dynamic grid configuration
- Fallbacks use canvas dimensions, not hardcoded values

### 3. Consistent Configuration Flow
```
Map Load → Calculate Grid from Canvas → Store in gridConfiguration → Pass to all functions
```

### 4. Backward Compatibility
- Systems gracefully fall back to canvas-based calculations
- Warning messages logged when configuration missing
- No breaking changes for existing functionality

## Testing Recommendations

1. **Movement Testing**:
   - Verify tokens can move across entire visible grid
   - Test at different window sizes and aspect ratios
   - Confirm movement bounds match visible grid

2. **Fog of War Testing**:
   - Verify fog covers entire grid area
   - Test vision calculations at grid boundaries
   - Confirm explored areas persist correctly

3. **Map Loading**:
   - Test various map sizes (not just 1920x1080)
   - Verify grid scales properly to window
   - Test window resizing behavior

4. **Performance Testing**:
   - Monitor performance with large grids
   - Test pathfinding with expanded grid sizes
   - Verify vision calculations remain efficient

## Benefits Achieved

1. **Flexible Grid Sizes**: Support for any grid dimensions based on display size
2. **Full Screen Utilization**: Tokens can move across entire visible area
3. **Aspect Ratio Independence**: Works with any screen aspect ratio
4. **Map Type Flexibility**: Supports various map dimensions and formats
5. **Future-Proof Architecture**: Easy to add additional grid modes or configurations

## Potential Future Enhancements

1. **Grid Resize Handling**: Add window resize event listener to recalculate grid
2. **Grid Presets**: Allow users to select preset grid sizes
3. **Custom Grid Configuration**: UI for manually setting grid dimensions
4. **Grid Scaling Options**: Different scaling modes (fit, fill, stretch)
5. **Performance Optimization**: Lazy calculation of grid-dependent values

## Files Modified Summary

| File | Changes | Impact |
|------|---------|--------|
| [`src/context/GameContext.jsx`](src/context/GameContext.jsx) | Grid calculation from canvas size, removed hardcoded initial values | Core grid sizing logic |
| [`src/utils/pathfinding.js`](src/utils/pathfinding.js) | Added gridConfig parameter to all functions, fixed boundary checks | Movement and pathfinding |
| [`src/components/GameBoard.jsx`](src/components/GameBoard.jsx) | Pass gridConfiguration to pathfinding | Token movement |
| [`src/utils/geometryUtils.js`](src/utils/geometryUtils.js) | Removed hardcoded fallbacks | Coordinate transformations |
| [`src/systems/FogOfWarManager.js`](src/systems/FogOfWarManager.js) | Dynamic grid configuration | Fog of war calculations |
| [`src/utils/mapLoader.js`](src/utils/mapLoader.js) | Canvas-based fallbacks | Wall transformations |
| [`src/utils/polygonVision.js`](src/utils/polygonVision.js) | Dynamic grid sizing | Vision polygon calculations |
| [`src/utils/dragRuler.js`](src/utils/dragRuler.js) | Added gridConfig parameter | Movement path display |
| [`src/systems/EnemyAI.js`](src/systems/EnemyAI.js) | Updated constructor and pathfinding calls to use gridConfiguration | Enemy movement and pathfinding |
| [`src/systems/AIController.js`](src/systems/AIController.js) | Pass gameState to EnemyAI for grid configuration | Enemy AI integration |
| [`src/utils/shadowcasting.js`](src/utils/shadowcasting.js) | Added gridConfiguration parameter for boundary checks | Field of view calculations |
| [`src/systems/FogOfWarManager.js`](src/systems/FogOfWarManager.js) | Pass gridConfiguration to calculateVisibility | Fog of war boundary calculations |

## Conclusion

The hardcoded 36x20 grid limitation has been successfully removed from the VTT application. The system now dynamically calculates grid dimensions based on the actual canvas/window size, allowing for flexible grid sizes, full-screen token movement, and proper fog of war coverage across the entire visible area.

The changes maintain backward compatibility while providing a solid foundation for future enhancements to the grid system.