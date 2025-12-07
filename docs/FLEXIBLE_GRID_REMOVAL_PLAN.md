# Flexible Grid System: Hardcoded 36x20 Removal Plan

## Problem Statement

The VTT currently has hardcoded 36x20 grid dimensions that restrict movement area and fog of war to a fixed boundary, even when the grid is displayed at full screen or different aspect ratios. This prevents the system from supporting:
- Different aspect ratios (16:9, 4:3, ultrawide, etc.)
- Variable grid sizes (larger or smaller maps)
- Dynamic map types with custom dimensions
- Proper full-screen grid display

## Current Architecture

### Grid Configuration Flow

```mermaid
graph TD
    A[Map JSON File] -->|loadMapData| B[parseFoundryVTTMap]
    B -->|dimensions| C[LOAD_MAP_DATA Action]
    C -->|Calculate Grid| D[gridConfiguration State]
    D -->|Fallback to 36x20| E[Hardcoded Values]
    E -->|Limits| F[Movement Area]
    E -->|Limits| G[Fog of War]
    E -->|Limits| H[Vision Calculations]
```

### Map Data Structure

Maps contain grid information in their JSON:
```json
{
  "width": 1920,
  "height": 1080,
  "grid": { "size": 55, "distance": 5 },
  "walls": [...],
  "wallExtents": { "minX": 495, "maxX": 2413, "minY": 217, "maxY": 1298 }
}
```

### Grid Configuration State

Located in [`src/context/GameContext.jsx:98-110`](src/context/GameContext.jsx:98):
```javascript
gridConfiguration: {
  gridColumns: 36,           // Dynamic grid columns (replaces hardcoded 36)
  gridRows: 20,              // Dynamic grid rows (replaces hardcoded 20)
  gridCellSize: 60,          // Pixels per grid cell on canvas
  mapPixelWidth: 1920,       // Original map width in pixels
  mapPixelHeight: 1080,      // Original map height in pixels
  mapGridSize: 55,           // Original map's grid size in pixels
  scaleFactorX: 1.0,         // X-axis scale factor
  scaleFactorY: 1.0,         // Y-axis scale factor
}
```

## Hardcoded 36x20 References

### Critical Impact Files (Movement & Fog of War)

#### 1. [`src/utils/pathfinding.js:148-149`](src/utils/pathfinding.js:148)
**CRITICAL - Limits movement area**
```javascript
const canvasGridAreaWidth = 36 * canvasGridSize;
const canvasGridAreaHeight = 20 * canvasGridSize;
```
**Impact**: Restricts pathfinding calculations to 36x20 boundary
**Function**: `mapPixelToCanvas` coordinate transformation

#### 2. [`src/systems/FogOfWarManager.js:54-57`](src/systems/FogOfWarManager.js:54)
**CRITICAL - Limits fog of war**
```javascript
const gridConfig = state.gridConfiguration || {
  gridColumns: 36,
  gridRows: 20,
  gridCellSize: state.gridSize
};
```
**Impact**: Falls back to 36x20 if gridConfiguration missing
**Function**: `collectVisionSources` - vision calculations

#### 3. [`src/utils/geometryUtils.js:40-41, 57-58, 74-75, 91-92, 150-151`](src/utils/geometryUtils.js:40)
**CRITICAL - Multiple coordinate transformations**
```javascript
const gridCols = gridConfig?.gridColumns || 36;
const gridRows = gridConfig?.gridRows || 20;
```
**Impact**: All geometry calculations fall back to 36x20
**Functions**: 
- `mapPixelToGridCell`
- `gridCellToCanvas`
- `canvasToGridCell`
- `canvasToMapPixel`

#### 4. [`src/utils/mapLoader.js:223-224`](src/utils/mapLoader.js:223)
**CRITICAL - Map coordinate transformation**
```javascript
const gridCols = gridConfig?.gridColumns || 36;
const gridRows = gridConfig?.gridRows || 20;
```
**Impact**: Wall and map element positioning
**Function**: `transformMapCoordsToCanvas`

#### 5. [`src/utils/polygonVision.js:18-19`](src/utils/polygonVision.js:18)
**CRITICAL - Vision polygon calculations**
```javascript
const gridCols = options.gridConfig?.gridColumns || mapDimensions.width || 36;
const gridRows = options.gridConfig?.gridRows || mapDimensions.height || 20;
```
**Impact**: Vision range and fog of war boundaries
**Function**: `computeVisionPolygon`

#### 6. [`src/context/GameContext.jsx:96`](src/context/GameContext.jsx:96)
**Default state initialization**
```javascript
mapDimensions: { width: 36, height: 20 }
```
**Impact**: Initial state before map loads

### Non-Critical References (Wall properties, not dimensions)

The following are **NOT** grid dimension hardcodings - they are Foundry VTT wall property values:

- `wall.sight === 20` - Vision blocking property (not grid size)
- `wall.move === 20` - Movement blocking property (not grid size)
- All dice rolls, UI sizing, animation parameters, XP values

## Coordinate Transformation Pipeline

The system uses a complex transformation pipeline:

```mermaid
graph LR
    A[Map Pixel Space] -->|mapPixelToGridCell| B[Grid Cell Space]
    B -->|gridCellToCanvas| C[Canvas Pixel Space]
    C -->|canvasToGridCell| B
    C -->|canvasToMapPixel| A
    A -->|transformMapCoordsToCanvas| C
```

### Key Transformation Points

1. **Map Pixel → Grid Cell** ([`geometryUtils.js:37`](src/utils/geometryUtils.js:37))
   - Uses wall extents and gridColumns/gridRows
   - Fallback: `|| 36` and `|| 20`

2. **Grid Cell → Canvas** ([`geometryUtils.js:73`](src/utils/geometryUtils.js:73))
   - Scales by canvasGridSize
   - Fallback: `|| 36` and `|| 20`

3. **Canvas → Map Pixel** ([`geometryUtils.js:149`](src/utils/geometryUtils.js:149))
   - Inverse transformation
   - Fallback: `|| 36` and `|| 20`

4. **Pathfinding Coordinates** ([`pathfinding.js:148`](src/utils/pathfinding.js:148))
   - Direct multiplication: `36 * canvasGridSize`
   - **No fallback to gridConfig**

## Root Cause Analysis

### Why the 36x20 Boundary Persists

1. **Pathfinding Module** doesn't receive `gridConfig` parameter
   - Function signature: `mapPixelToCanvas(mapX, mapY, mapDimensions, canvasGridSize, gridOffsetX, gridOffsetY)`
   - Missing: `gridConfig` parameter

2. **Fallback Chain** always provides 36x20 as last resort
   - `gridConfig?.gridColumns || mapDimensions.width || 36`
   - Even with proper gridConfig, old code paths use literals

3. **State Initialization** sets 36x20 before map loads
   - Movement/vision calculations may run before map data arrives

4. **FogOfWarManager** creates default gridConfig with 36x20
   - Should trust `state.gridConfiguration` exists

## Removal Plan

### Phase 1: Pathfinding System Update

**File**: [`src/utils/pathfinding.js`](src/utils/pathfinding.js)

**Current**:
```javascript
const canvasGridAreaWidth = 36 * canvasGridSize;
const canvasGridAreaHeight = 20 * canvasGridSize;
```

**Proposed**:
```javascript
// Add gridConfig parameter to function signature
export function mapPixelToCanvas(mapX, mapY, mapDimensions, canvasGridSize, gridOffsetX, gridOffsetY, gridConfig = null) {
  // Use gridConfig if available
  const gridCols = gridConfig?.gridColumns || mapDimensions?.width || 36;
  const gridRows = gridConfig?.gridRows || mapDimensions?.height || 20;
  
  const canvasGridAreaWidth = gridCols * canvasGridSize;
  const canvasGridAreaHeight = gridRows * canvasGridSize;
  
  // Rest of function...
}
```

**Update all call sites** in:
- [`src/utils/pathfinding.js`](src/utils/pathfinding.js) - `findPath`, `getReachableCells`
- [`src/components/GameBoard.jsx`](src/components/GameBoard.jsx) - Movement mode, arrow keys
- Any other modules calling pathfinding functions

### Phase 2: Remove Fallback Values

**Files**: All geometry and transformation utilities

**Strategy**: Remove the `|| 36` and `|| 20` fallbacks since gridConfiguration should always exist

**Files to update**:
1. [`src/utils/geometryUtils.js`](src/utils/geometryUtils.js) - Lines 40, 41, 57, 58, 74, 75, 91, 92, 150, 151
2. [`src/utils/mapLoader.js`](src/utils/mapLoader.js) - Lines 223, 224
3. [`src/utils/polygonVision.js`](src/utils/polygonVision.js) - Lines 18, 19

**Before**:
```javascript
const gridCols = gridConfig?.gridColumns || 36;
const gridRows = gridConfig?.gridRows || 20;
```

**After**:
```javascript
const gridCols = gridConfig?.gridColumns || mapDimensions?.width || 36;
const gridRows = gridConfig?.gridRows || mapDimensions?.height || 20;
```

**Rationale**: Keep mapDimensions fallback for backward compatibility, but log warning

### Phase 3: FogOfWarManager Update

**File**: [`src/systems/FogOfWarManager.js:54-57`](src/systems/FogOfWarManager.js:54)

**Current**:
```javascript
const gridConfig = state.gridConfiguration || {
  gridColumns: 36,
  gridRows: 20,
  gridCellSize: state.gridSize
};
```

**Proposed**:
```javascript
const gridConfig = state.gridConfiguration;
if (!gridConfig) {
  console.error('FogOfWarManager: gridConfiguration missing from state');
  return { visibleCells: new Set(), visionPolygons: [] };
}
```

**Rationale**: gridConfiguration should always exist; fail fast if missing

### Phase 4: State Initialization Update

**File**: [`src/context/GameContext.jsx:96`](src/context/GameContext.jsx:96)

**Current**:
```javascript
mapDimensions: { width: 36, height: 20 },
gridConfiguration: {
  gridColumns: 36,
  gridRows: 20,
  // ...
}
```

**Proposed**: Calculate initial grid based on canvas size
```javascript
// Calculate initial grid from window size
const initialGridSize = 60;
const initialCols = Math.floor(window.innerWidth / initialGridSize);
const initialRows = Math.floor(window.innerHeight / initialGridSize);

mapDimensions: { width: initialCols, height: initialRows },
gridConfiguration: {
  gridColumns: initialCols,
  gridRows: initialRows,
  // ...
}
```

### Phase 5: Grid Calculation Enhancement

**File**: [`src/context/GameContext.jsx:407-438`](src/context/GameContext.jsx:407)

**Current**: Already calculates grid dynamically from map data ✓

**Enhancement**: Add support for maps without wall data
```javascript
// If no walls, calculate grid from map dimensions and canvas size
if (!dimensions.wallExtents) {
  const canvasWidth = window.innerWidth;
  const canvasHeight = window.innerHeight;
  const gridSize = dimensions.gridSize || 55;
  
  const calculatedCols = Math.floor(canvasWidth / gridSize);
  const calculatedRows = Math.floor(canvasHeight / gridSize);
  
  newGridConfig = {
    ...newGridConfig,
    gridColumns: calculatedCols,
    gridRows: calculatedRows,
    // ...
  };
}
```

## Implementation Checklist

### Critical Path (Movement & Fog of War)

- [ ] Update [`pathfinding.js:148-149`](src/utils/pathfinding.js:148) - Add gridConfig parameter
- [ ] Update all pathfinding function signatures to accept gridConfig
- [ ] Update all pathfinding call sites to pass gridConfig
- [ ] Update [`FogOfWarManager.js:54-57`](src/systems/FogOfWarManager.js:54) - Remove fallback
- [ ] Update [`geometryUtils.js`](src/utils/geometryUtils.js) - All 5 occurrences
- [ ] Update [`mapLoader.js:223-224`](src/utils/mapLoader.js:223)
- [ ] Update [`polygonVision.js:18-19`](src/utils/polygonVision.js:18)
- [ ] Update [`GameContext.jsx:96`](src/context/GameContext.jsx:96) - Dynamic initialization

### Verification Steps

- [ ] Test movement on full-screen grid (should fill entire screen)
- [ ] Test fog of war on full-screen grid (should cover entire screen)
- [ ] Test with 16:9 aspect ratio map
- [ ] Test with 4:3 aspect ratio map  
- [ ] Test with ultrawide aspect ratio
- [ ] Test with maps that have no wall data
- [ ] Test with maps that have different grid sizes (30, 55, 70, 100)
- [ ] Verify token placement at all grid positions
- [ ] Verify vision calculations at grid edges
- [ ] Test coordinate transformations at boundaries

### Edge Cases to Handle

1. **Missing gridConfiguration**: Should never happen, but add error handling
2. **Map loads before canvas ready**: Initialize grid based on window size
3. **Aspect ratio changes**: Re-calculate grid on window resize
4. **Free grid mode**: Already handled with different coordinate system
5. **Legacy maps**: Maintain backward compatibility with mapDimensions fallback

## Expected Outcomes

After implementation:

1. ✅ Movement area expands to fill configured grid size
2. ✅ Fog of war covers entire configured grid
3. ✅ Vision calculations work at any grid dimension
4. ✅ Support for any aspect ratio (16:9, 4:3, 21:9, custom)
5. ✅ Support for variable grid sizes (20x15, 40x30, 50x28, etc.)
6. ✅ Full-screen grids work correctly
7. ✅ Dynamic map loading calculates correct grid dimensions

## Testing Strategy

### Unit Tests

1. **Coordinate Transformations**
   - Test mapPixelToGridCell with various grid sizes
   - Test gridCellToCanvas with various dimensions
   - Verify inverse transformations are accurate

2. **Pathfinding**
   - Test with 20x15 grid
   - Test with 40x30 grid
   - Test with 100x60 grid
   - Verify movement boundaries match grid edges

3. **Fog of War**
   - Test vision calculations on non-36x20 grids
   - Verify visible cells cover entire grid
   - Test at grid boundaries

### Integration Tests

1. Load Dragon's Pride map (1920x1080, grid size 55)
2. Verify calculated grid matches wall extents
3. Test token movement to all four corners
4. Verify fog of war reveals entire playable area
5. Test with different window sizes/aspect ratios

## Rollback Plan

If issues arise:

1. **Git**: Changes are isolated to specific functions - easy to revert
2. **Feature Flag**: Could add `settings.useDynamicGrid` to toggle behavior
3. **Fallback**: Keep 36x20 as emergency fallback in geometry utils

## Migration Path

Since gridConfiguration already exists in state and is calculated on map load:

1. **Phase 1**: Update pathfinding (isolated change)
2. **Phase 2**: Remove hardcoded fallbacks (low risk - gridConfig always exists)
3. **Phase 3**: Update FogOfWarManager (medium risk - test thoroughly)
4. **Phase 4**: Enhance state initialization (quality of life improvement)

Each phase can be tested independently before proceeding to the next.

## Conclusion

The 36x20 hardcoding is primarily in **6 locations**:

1. ❌ `pathfinding.js:148-149` - **CRITICAL** (no gridConfig parameter)
2. ⚠️ `FogOfWarManager.js:54-57` - **CRITICAL** (unnecessary fallback)
3. ⚠️ `geometryUtils.js` (5 functions) - **CRITICAL** (fallback values)
4. ⚠️ `mapLoader.js:223-224` - **IMPORTANT** (fallback values)
5. ⚠️ `polygonVision.js:18-19` - **IMPORTANT** (fallback values)
6. ℹ️ `GameContext.jsx:96` - **INITIALIZATION** (default state)

The gridConfiguration system is already in place and calculates correct values from map data. The issue is that **fallback code paths** still reference the hardcoded 36x20 values, and **pathfinding doesn't accept gridConfig**.

Removing these hardcodings will enable:
- ✅ Full-screen grids of any size
- ✅ Custom aspect ratios
- ✅ Variable grid dimensions per map
- ✅ Proper movement and fog of war boundaries