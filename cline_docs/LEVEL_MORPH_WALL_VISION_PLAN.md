# Level Morph Wall/Door/Vision Data Plan

## Overview

When a building's roof morphs away (player enters a building), the wall, door, and vision data should also swap to the "roofless" version. This allows:
- Different wall layouts for interior vs exterior view
- Different door positions (some doors may be hidden by roof)
- Different vision blocking (interior walls may block vision differently)
- Windows that become transparent when roof is off

## Current State

- Maps have associated JSON files with wall/door/vision data (loaded via `jsonWallLoader.js`)
- Building entry zones store: `zoneData` (trigger zone), `morphRegion` (revealed area), `targetMap` (roofless map path)
- `LevelsZoneManager.js` manages morph activation/deactivation
- `GameBoardRendererMorphing.js` renders the roofless map overlay

## Proposed Architecture

### 1. Data Structure Changes

#### Building Entry Zone Enhancement
```javascript
// In mapZones.buildingEntryZones[]
{
  _id: "zone-123",
  name: "Fortress Entrance",
  zoneData: { ... },          // Trigger zone (doorway)
  morphRegion: { ... },       // Morph region (interior)
  targetMap: "/assets/.../city1-fortress_roofless.webp",
  
  // NEW FIELDS:
  targetWallsData: "/assets/.../city1-fortress_roofless_walls.json",  // Roofless walls
  targetDoorsData: "/assets/.../city1-fortress_roofless_doors.json",  // Roofless doors
  targetVisionData: "/assets/.../city1-fortress_roofless_vision.json", // Roofless vision
  // OR single combined file:
  targetMapData: "/assets/.../city1-fortress_roofless.json"  // Combined walls/doors/vision
}
```

#### State Management
```javascript
// In gameState or wallDrawingReducer
{
  // Current active wall/door/vision data
  walls: [...],
  doors: [...],
  visionLines: [...],
  
  // Original data (for reverting)
  originalWalls: [...],
  originalDoors: [...],
  originalVisionLines: [...],
  
  // Morph-specific data (active when in morph region)
  morphActiveZones: {
    "zone-123": {
      walls: [...],
      doors: [...],
      visionLines: [...]
    }
  }
}
```

### 2. Implementation Components

#### A. LevelsPanel.jsx Enhancement
- Add optional field for "Target Map Data JSON" alongside "Target Map"
- File browser to select the roofless JSON data file
- Validation to ensure JSON exists

#### B. jsonWallLoader.js Enhancement
Add function to load morph zone data:
```javascript
export async function loadMorphZoneData(zone) {
  if (!zone.targetMapData) return null;
  
  try {
    const response = await fetch(zone.targetMapData);
    const data = await response.json();
    return {
      walls: data.walls || [],
      doors: data.doors || [],
      visionLines: data.visionLines || data.vision || []
    };
  } catch (error) {
    console.warn('[jsonWallLoader] Failed to load morph zone data:', error);
    return null;
  }
}
```

#### C. LevelsZoneManager.js Enhancement
Track and dispatch wall/door/vision swaps:
```javascript
// When zone activates:
async activateZone(zone) {
  // Load morph data if not cached
  if (!this.cachedMorphData.has(zone._id)) {
    const data = await loadMorphZoneData(zone);
    this.cachedMorphData.set(zone._id, data);
  }
  
  const morphData = this.cachedMorphData.get(zone._id);
  if (morphData) {
    // Dispatch action to swap wall/door/vision data
    this.dispatch({
      type: 'ACTIVATE_MORPH_ZONE_DATA',
      payload: {
        zoneId: zone._id,
        walls: morphData.walls,
        doors: morphData.doors,
        visionLines: morphData.visionLines
      }
    });
  }
}

// When zone deactivates:
deactivateZone(zoneId) {
  this.dispatch({
    type: 'DEACTIVATE_MORPH_ZONE_DATA',
    payload: { zoneId }
  });
}
```

#### D. wallDrawingReducer.js Enhancement
Handle morph zone data swapping:
```javascript
case 'ACTIVATE_MORPH_ZONE_DATA': {
  const { walls, doors, visionLines } = action.payload;
  
  // Store original if not already stored
  if (!state.originalWalls) {
    return {
      ...state,
      originalWalls: state.walls,
      originalDoors: state.doors,
      originalVisionLines: state.visionLines,
      // Merge morph data with base data (or replace?)
      walls: mergeOrReplaceWalls(state.walls, walls),
      doors: mergeOrReplaceDoors(state.doors, doors),
      visionLines: mergeOrReplaceVision(state.visionLines, visionLines),
      morphZoneActive: true
    };
  }
  return state;
}

case 'DEACTIVATE_MORPH_ZONE_DATA': {
  // Restore original data
  return {
    ...state,
    walls: state.originalWalls || state.walls,
    doors: state.originalDoors || state.doors,
    visionLines: state.originalVisionLines || state.visionLines,
    originalWalls: null,
    originalDoors: null,
    originalVisionLines: null,
    morphZoneActive: false
  };
}
```

### 3. Data Merge Strategy

Two approaches for combining base map data with morph zone data:

#### Option A: Replace (Simpler)
- Completely replace walls/doors/vision with morph version
- Works if roofless JSON contains ALL data for the map
- Simpler to implement

#### Option B: Merge (More Flexible)
- Keep base map walls, add/remove morph-specific walls
- Allows partial wall changes (e.g., just remove roof-walls)
- More complex but more flexible

```javascript
function mergeWalls(baseWalls, morphWalls, morphRegion) {
  // Remove walls that are inside the morph region
  const filteredBaseWalls = baseWalls.filter(wall => 
    !isWallInRegion(wall, morphRegion)
  );
  
  // Add morph-specific walls
  return [...filteredBaseWalls, ...morphWalls];
}
```

### 4. File Naming Convention

Suggested convention for map data files:
```
/assets/campaign/demo_village/village/
  ├── city1-fortress.webp          # Map with roof
  ├── city1-fortress.json          # Wall/door/vision data (with roof)
  ├── city1-fortress_roofless.webp # Map without roof
  └── city1-fortress_roofless.json # Wall/door/vision data (without roof)
```

### 5. Implementation Steps

1. **Phase 1: Data Structure**
   - [ ] Update LevelsPanel to allow specifying target map data JSON
   - [ ] Update building entry zone save/load to include targetMapData field
   - [ ] Add validation for JSON file existence

2. **Phase 2: Loading Mechanism**
   - [ ] Add `loadMorphZoneData()` to jsonWallLoader.js
   - [ ] Add caching in LevelsZoneManager for loaded morph data
   - [ ] Preload morph data when map loads (optional optimization)

3. **Phase 3: State Management**
   - [ ] Add ACTIVATE_MORPH_ZONE_DATA action
   - [ ] Add DEACTIVATE_MORPH_ZONE_DATA action
   - [ ] Handle original data backup/restore in reducer
   - [ ] Implement merge or replace strategy

4. **Phase 4: Vision System Integration**
   - [ ] Update vision calculation to use morph-aware wall data
   - [ ] Test vision blocking with morphed walls
   - [ ] Handle edge cases (multiple morph zones, overlapping zones)

5. **Phase 5: Testing**
   - [ ] Create test map with roof/roofless versions
   - [ ] Create corresponding JSON data files
   - [ ] Test wall collision in morphed state
   - [ ] Test vision blocking in morphed state
   - [ ] Test door interaction in morphed state

### 6. Edge Cases to Handle

- Multiple tokens in different morph zones
- Overlapping morph regions
- Token moving between connected morph zones
- Rapid enter/exit of trigger zones
- Missing or invalid morph data JSON
- Performance with large wall datasets

### 7. Future Enhancements

- **Animated Transitions**: Smooth fade/slide when walls appear/disappear
- **Partial Morphing**: Only swap walls within the morph region
- **Sound Effects**: Play door/floorboard sounds when entering
- **Lighting Changes**: Different ambient light inside buildings