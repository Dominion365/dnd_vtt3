# Wall Drawing Tool - Implementation Plan

## Overview

A comprehensive wall drawing tool that allows users to create, edit, and manage walls on maps with the same data format as Foundry VTT. The tool will feature multiple drawing modes, undo/redo, save/load functionality, and optional AI-assisted wall detection from map images.

---

## 1. Data Structure

### Wall Data Format (Foundry VTT Compatible)

```javascript
{
  _id: string,           // Unique identifier
  c: [x1, y1, x2, y2],  // Coordinates [startX, startY, endX, endY]
  door: number,          // 0 = wall, 1 = door, 2 = secret door
  ds: number,            // Door state: 0 = closed, 1 = open, 2 = locked
  sight: number,         // 0 = transparent, 20 = blocks sight
  light: number,         // 0 = transparent, 20 = blocks light
  sound: number,         // 0 = transparent, 20 = blocks sound
  move: number,          // 0 = passable, 20 = blocks movement
  dir: number            // Direction restriction (if applicable)
}
```

### Wall Drawing State

```javascript
{
  wallDrawingMode: {
    active: boolean,           // Is wall drawing mode active?
    wallType: string,          // 'movement' | 'sight' | 'door'
    drawMode: string,          // 'free' | 'line' | 'rectangle' | 'circle'
    currentWall: object,       // Wall being drawn
    tempWalls: [],             // Temporary walls before confirmation
    history: [],               // Undo stack
    historyIndex: number,      // Current position in history
    redoStack: []              // Redo stack
  },
  customWalls: [],             // User-drawn walls
  wallDetectionState: {
    active: boolean,
    detectedWalls: [],
    confidence: []
  }
}
```

---

## 2. UI Design

### Wall Drawing Panel (Movable Popup)

**Location**: Floating draggable window that appears when wall drawing mode is activated

**Components**:

```
┌─────────────────────────────────────┐
│  Wall Drawing Tools          [×]    │
├─────────────────────────────────────┤
│ Wall Type:                          │
│  [Movement] [Sight] [Door]          │
├─────────────────────────────────────┤
│ Draw Mode:                          │
│  [Free] [Line] [Rectangle] [Circle] │
├─────────────────────────────────────┤
│ Actions:                            │
│  [Undo] [Redo] [Clear All]          │
│  [Detect Walls] [Toggle Snap]       │
├─────────────────────────────────────┤
│ Export:                             │
│  [Save as JSON] [Copy to Clipboard] │
├─────────────────────────────────────┤
│ Current Walls: 42                   │
│ Grid Snap: On                       │
└─────────────────────────────────────┘
```

### Menu Integration

Add new menu option in `Menu.jsx`:
- "Draw Walls" button in Gameplay section
- Opens wall drawing panel
- Returns to fully visible map
- Disables other game modes while active

---

## 3. Drawing Modes

### 3.1 Free Draw Mode

**Behavior**:
- Click and drag to draw continuous walls
- Each segment creates a new wall entry
- Auto-connects segments when close to existing endpoints
- Snaps to grid if snap is enabled

**Implementation**:
```javascript
// Mouse down: start new wall
// Mouse move: update end point, preview
// Mouse up: finalize wall, add to history
```

### 3.2 Line Mode

**Behavior**:
- Click to set start point
- Move mouse to preview line
- Click again to finalize
- Shift+Click: constrain to 45° angles

**Visual Feedback**:
- Dashed preview line while drawing
- Shows distance in feet/squares
- Highlights snap points

### 3.3 Rectangle Mode

**Behavior**:
- Click to set first corner
- Drag to set opposite corner
- Creates 4 walls forming a rectangle
- Shift+Click: constrain to square

**Visual Feedback**:
- Shows outline preview
- Displays dimensions

### 3.4 Circle Mode

**Behavior**:
- Click to set center
- Drag to set radius
- Creates polygonal approximation (12-24 segments)
- Shift+Click: snap radius to grid increments

**Visual Feedback**:
- Shows circle preview
- Displays radius

---

## 4. Wall Types

### 4.1 Movement Walls (Default)

```javascript
{
  door: 0,
  sight: 0,
  move: 20,  // Blocks movement
  sound: 0,
  light: 0
}
```

**Visual**: Thick white line

### 4.2 Sight Walls

```javascript
{
  door: 0,
  sight: 20, // Blocks sight
  move: 0,
  sound: 0,
  light: 20  // Also blocks light
}
```

**Visual**: Blue semi-transparent line

### 4.3 Door Lines

```javascript
{
  door: 1,   // Door type
  ds: 0,     // Closed by default
  sight: 20,
  move: 20,
  sound: 20,
  light: 20
}
```

**Behavior**:
- Automatically places door icon at midpoint
- Can toggle between closed/open/locked states
- Click on door icon to change state

**Visual**: Yellow line with door icon

---

## 5. Advanced Features

### 5.1 Undo/Redo System

**Implementation**:
```javascript
class WallHistoryManager {
  constructor() {
    this.history = [];
    this.currentIndex = -1;
    this.maxHistory = 50;
  }

  addAction(action) {
    // Remove any redo states
    this.history = this.history.slice(0, this.currentIndex + 1);
    
    // Add new action
    this.history.push({
      type: action.type, // 'add' | 'remove' | 'modify' | 'batch'
      walls: JSON.parse(JSON.stringify(action.walls)),
      timestamp: Date.now()
    });
    
    // Limit history size
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    } else {
      this.currentIndex++;
    }
  }

  undo() {
    if (this.currentIndex >= 0) {
      const action = this.history[this.currentIndex];
      this.currentIndex--;
      return this.reverseAction(action);
    }
    return null;
  }

  redo() {
    if (this.currentIndex < this.history.length - 1) {
      this.currentIndex++;
      const action = this.history[this.currentIndex];
      return action;
    }
    return null;
  }

  reverseAction(action) {
    switch(action.type) {
      case 'add': return { type: 'remove', walls: action.walls };
      case 'remove': return { type: 'add', walls: action.walls };
      case 'modify': return { type: 'modify', walls: action.previousState };
      default: return null;
    }
  }
}
```

**Keyboard Shortcuts**:
- Ctrl+Z: Undo
- Ctrl+Y or Ctrl+Shift+Z: Redo

### 5.2 Grid Snap

**Behavior**:
- Toggle on/off with button or 'G' key
- Snaps wall endpoints to nearest grid intersection
- Visual indicator when snap is active
- Useful for precise alignment

**Implementation**:
```javascript
function snapToGrid(x, y, gridSize, gridOffsetX, gridOffsetY) {
  const snappedX = Math.round((x - gridOffsetX) / gridSize) * gridSize + gridOffsetX;
  const snappedY = Math.round((y - gridOffsetY) / gridSize) * gridSize + gridOffsetY;
  return { x: snappedX, y: snappedY };
}
```

### 5.3 Smart Wall Joining

**Behavior**:
- When endpoint is near existing wall endpoint (< 10px), auto-snap
- Prevents duplicate walls at same location
- Visual highlight when joining will occur

### 5.4 Wall Selection & Editing

**Behavior**:
- Click on wall to select (highlights in different color)
- Delete key to remove selected wall
- Drag endpoints to modify
- Right-click for context menu (Delete, Change Type, etc.)

---

## 6. Wall Detection from Images

### 6.1 Approach: Edge Detection + Hough Transform

**Technology Stack**:
- OpenCV.js (client-side computer vision)
- Canvas API for image processing
- Optional: TensorFlow.js for ML-enhanced detection

**Process**:

1. **Preprocessing**:
   ```javascript
   // Convert map to grayscale
   // Apply Gaussian blur to reduce noise
   // Use Canny edge detection
   // Apply morphological operations (dilate/erode)
   ```

2. **Line Detection**:
   ```javascript
   // Hough Line Transform to detect straight lines
   // Filter by length (ignore small segments)
   // Merge collinear segments
   // Remove duplicate/overlapping lines
   ```

3. **User Refinement**:
   ```javascript
   // Display detected walls as semi-transparent overlay
   // User can click to confirm/reject each wall
   // Adjust detection sensitivity with slider
   // Manual touch-up with drawing tools
   ```

### 6.2 UI for Wall Detection

```
┌────────────────────────────────┐
│  Wall Detection                │
├────────────────────────────────┤
│  Sensitivity: [==│====] 60%    │
│  Min Length:  [===│===] 50px   │
│                                │
│  [Start Detection]             │
│                                │
│  Detected: 127 walls           │
│  [Accept All] [Clear All]      │
│  [Manual Review]               │
└────────────────────────────────┘
```

**Manual Review Mode**:
- Detected walls shown in orange
- Click to toggle individual walls
- Green = accepted, Red = rejected, Orange = pending

### 6.3 Implementation Strategy

```javascript
async function detectWallsFromImage(imageElement, options) {
  // Load OpenCV.js
  const cv = await loadOpenCV();
  
  // Convert to CV matrix
  const src = cv.imread(imageElement);
  
  // Preprocessing
  cv.cvtColor(src, src, cv.COLOR_RGBA2GRAY);
  cv.GaussianBlur(src, src, new cv.Size(5, 5), 0);
  cv.Canny(src, src, options.lowThreshold, options.highThreshold);
  
  // Line detection
  const lines = new cv.Mat();
  cv.HoughLinesP(
    src, 
    lines, 
    1, 
    Math.PI / 180, 
    options.minVotes,
    options.minLength, 
    options.maxGap
  );
  
  // Convert to wall format
  const walls = [];
  for (let i = 0; i < lines.rows; i++) {
    const [x1, y1, x2, y2] = lines.data32S.slice(i * 4, i * 4 + 4);
    walls.push({
      _id: generateId(),
      c: [x1, y1, x2, y2],
      door: 0,
      sight: 20,
      move: 20,
      sound: 0,
      light: 0
    });
  }
  
  return walls;
}
```

---

## 7. Save/Load System

### 7.1 Export Formats

**JSON Export (Foundry VTT Compatible)**:
```json
{
  "version": "1.0",
  "name": "Custom Walls - My Map",
  "created": "2025-11-30T10:30:00Z",
  "width": 3840,
  "height": 2160,
  "grid": {
    "size": 55,
    "distance": 5
  },
  "background": {
    "offsetX": 0,
    "offsetY": 0
  },
  "walls": [
    {
      "_id": "wall-001",
      "c": [100, 100, 500, 100],
      "door": 0,
      "ds": 0,
      "sight": 20,
      "move": 20,
      "sound": 0,
      "light": 0
    }
  ]
}
```

### 7.2 Save Functions

```javascript
function exportWallsAsJSON(walls, mapDimensions) {
  const data = {
    version: "1.0",
    name: `Custom Walls - ${new Date().toISOString()}`,
    created: new Date().toISOString(),
    width: mapDimensions.width || 1920,
    height: mapDimensions.height || 1080,
    grid: {
      size: mapDimensions.gridSize || 55,
      distance: 5
    },
    background: {
      offsetX: mapDimensions.background?.offsetX || 0,
      offsetY: mapDimensions.background?.offsetY || 0
    },
    walls: walls
  };
  
  // Create downloadable file
  const blob = new Blob([JSON.stringify(data, null, 2)], { 
    type: 'application/json' 
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `walls-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function copyWallsToClipboard(walls) {
  const json = JSON.stringify(walls, null, 2);
  navigator.clipboard.writeText(json);
  // Show notification: "Walls copied to clipboard!"
}
```

### 7.3 Load/Import

- Use existing `loadJsonWallData()` from `jsonWallLoader.js`
- Add option to merge with existing walls vs replace
- Validate imported data for compatibility

---

## 8. Component Structure

### 8.1 New Components

```
src/components/WallDrawing/
├── WallDrawingPanel.jsx          # Main panel UI
├── WallDrawingPanel.css          # Styling
├── WallDrawingCanvas.jsx         # Drawing overlay
├── WallToolbar.jsx               # Tool selection
├── WallDetectionPanel.jsx        # AI detection UI
├── WallHistoryManager.js         # Undo/redo logic
├── WallExporter.js               # Export functions
└── wallDrawingUtils.js           # Helper functions
```

### 8.2 State Management

**Add to GameContext reducer**:

```javascript
case 'ENTER_WALL_DRAWING_MODE':
  return {
    ...state,
    wallDrawingMode: {
      active: true,
      wallType: 'movement',
      drawMode: 'line',
      currentWall: null,
      tempWalls: [],
      history: [],
      historyIndex: -1,
      redoStack: []
    },
    menuOpen: false, // Close menu
    combatState: 'inactive', // Disable combat
    movementMode: { active: false, characterId: null } // Disable movement
  };

case 'EXIT_WALL_DRAWING_MODE':
  return {
    ...state,
    wallDrawingMode: { ...defaultState.wallDrawingMode, active: false }
  };

case 'ADD_CUSTOM_WALL':
  const newWall = {
    ...payload.wall,
    _id: payload.wall._id || `wall-${Date.now()}-${Math.random()}`
  };
  return {
    ...state,
    customWalls: [...state.customWalls, newWall],
    wallDrawingMode: {
      ...state.wallDrawingMode,
      history: [...state.wallDrawingMode.history, {
        type: 'add',
        walls: [newWall],
        timestamp: Date.now()
      }],
      historyIndex: state.wallDrawingMode.historyIndex + 1
    }
  };

case 'REMOVE_CUSTOM_WALL':
  return {
    ...state,
    customWalls: state.customWalls.filter(w => w._id !== payload.wallId)
  };

case 'UNDO_WALL_ACTION':
  // Handle undo logic
  break;

case 'REDO_WALL_ACTION':
  // Handle redo logic
  break;

case 'EXPORT_CUSTOM_WALLS':
  exportWallsAsJSON(state.customWalls, state.mapDataDimensions);
  return state;
```

---

## 9. Implementation Phases

### Phase 1: Core Infrastructure (Week 1) ✅ COMPLETE
- [x] Create WallDrawingPanel component with basic UI
- [x] Add ENTER/EXIT_WALL_DRAWING_MODE actions
- [x] Integrate with Menu.jsx (Draw Walls button in Map Tools)
- [x] Create wall drawing state in GameContext (gameState.js, wallDrawingReducer.js)
- [x] Basic rendering of custom walls in GameBoardRenderer (drawCustomWalls function)

### Phase 2: Line Drawing Mode (Week 1) ✅ COMPLETE
- [x] Implement line drawing mode
- [x] Add click-to-place functionality (useGameBoardInput.js)
- [x] Show preview while drawing (UPDATE_WALL_PREVIEW action)
- [x] Add grid snap toggle
- [x] Basic wall type selection (movement/sight/door)

### Phase 3: Additional Drawing Modes (Week 2) ✅ COMPLETE
- [x] Implement free draw mode
- [x] Implement rectangle mode (ADD_RECTANGLE_WALLS action)
- [x] Implement circle mode (ADD_CIRCLE_WALLS action)
- [x] Add keyboard shortcuts (Escape, Delete, G, 1-4 for modes, Ctrl+Z/Y)
- [x] Visual feedback improvements

### Phase 4: Undo/Redo System (Week 2) ✅ COMPLETE
- [x] Implement undo/redo in wallDrawingReducer.js (history array with historyIndex)
- [x] Add undo/redo buttons to UI
- [x] Keyboard shortcuts (Ctrl+Z, Ctrl+Y)
- [x] History limit and memory management

### Phase 5: Save/Load System (Week 3) ✅ COMPLETE
- [x] Implement JSON export (downloadWallsAsJSON in wallDrawingUtils.js)
- [x] Add save button to panel
- [x] Clipboard copy functionality (copyWallsToClipboard)
- [x] Integration with existing JSON loader
- [ ] Validation for imported walls (optional enhancement)

### Phase 6: Wall Editing (Week 3) ✅ MOSTLY COMPLETE
- [x] Wall selection on click (SELECT_WALL action + findWallAtPoint in useGameBoardInput.js)
- [x] Delete selected wall (DELETE_SELECTED_WALL action + keyboard shortcut)
- [x] Change wall type after creation (CHANGE_WALL_TYPE action + UI in WallDrawingPanel)
- [x] Deselect wall (DESELECT_WALL action + Escape key)
- [ ] Drag endpoints to modify (FUTURE ENHANCEMENT)
- [ ] Batch operations - select multiple (FUTURE ENHANCEMENT)

### Phase 7: Wall Detection with OpenCV.js (Week 4) ✅ COMPLETE

**Goal**: Fast wall detection (~1-2 seconds) optimized for dungeon maps and buildings with manual sensitivity controls.

#### 7.1 OpenCV.js Integration ✅
- [x] Load opencv.js via CDN (lazy-loaded on demand)
- [x] Create `src/utils/wallDetection/WallDetector.js` - main detection class
- [x] Create `src/utils/wallDetection/index.js` - Exports
- [x] Add loading indicator while OpenCV initializes

#### 7.2 Detection Pipeline Implementation ✅
- [x] **Preprocessing**: Grayscale → Contrast enhancement → Gaussian blur
- [x] **Edge Detection**: Canny with auto-threshold calculation based on sensitivity
- [x] **Line Detection**: HoughLinesP (probabilistic, faster)
- [x] **Post-processing**: Merge collinear segments, remove duplicates, filter short lines

#### 7.3 Wall Detection Panel UI ✅
- [x] Create `WallDetectionPanel.jsx` component
- [x] Sensitivity slider (affects Canny thresholds) - Range: 20-100%, Default: 60%
- [x] Min Line Length slider - Range: 20-200px, Default: 50px
- [x] Line Gap slider (merge nearby segments) - Range: 5-50px, Default: 15px
- [x] Contrast boost toggle (Low/Medium/High)
- [x] "Detect Walls" button with loading spinner
- [x] Wall count display with status breakdown (pending/accepted/rejected)
- [x] Accept All / Reject All / Clear buttons
- [x] Edge preview modal for debugging

#### 7.4 Review Mode ✅
- [x] Detected walls tracked with status (pending/accepted/rejected)
- [x] Click wall to toggle status cycle
- [x] Accept All / Reject All bulk actions
- [x] Final confirmation adds accepted walls to customWalls

#### 7.5 State Management ✅
- [x] Added wallDetectionState to gameState.js with all required fields
- [x] Added actions to wallDrawingReducer.js:
  - TOGGLE_WALL_DETECTION
  - SET_OPENCV_READY
  - START_WALL_DETECTION
  - WALL_DETECTION_COMPLETE
  - WALL_DETECTION_ERROR
  - SET_DETECTED_WALL_STATUS
  - TOGGLE_DETECTED_WALL_STATUS
  - ACCEPT_ALL_DETECTED_WALLS
  - REJECT_ALL_DETECTED_WALLS
  - CLEAR_DETECTED_WALLS
  - CONFIRM_DETECTED_WALLS
  - SET_DETECTION_SENSITIVITY
  - SET_DETECTION_MIN_LINE_LENGTH
  - SET_DETECTION_LINE_GAP
  - SET_DETECTION_CONTRAST
  - SET_EDGE_PREVIEW
  - TOGGLE_EDGE_PREVIEW

#### 7.6 Integration with Existing Wall System ✅
- [x] "Confirm" action converts accepted detected walls to customWalls format
- [x] Respects current wallType setting (movement/sight/door)
- [x] Supports undo after confirmation (batch add to history)
- [x] Added "Detect Walls" button to WallDrawingPanel.jsx

**Files Created**:
```
src/utils/wallDetection/
├── WallDetector.js       # Main OpenCV detection logic (Canny + HoughLinesP)
└── index.js              # Exports

src/components/WallDrawing/
├── WallDetectionPanel.jsx   # Detection controls UI
├── WallDetectionPanel.css   # Styling
└── index.js                 # Updated exports
```

**Technical Implementation**:
- OpenCV.js loaded from CDN (https://docs.opencv.org/4.8.0/opencv.js)
- Detection runs in main thread (fast enough for most maps)
- Auto-threshold calculation based on image histogram median
- Collinear line merging for cleaner wall output
- Edge preview feature for debugging detection parameters

### Phase 8: Polish & Testing (Week 4) ⬜ NOT STARTED
- [ ] Comprehensive testing
- [ ] Bug fixes
- [ ] Performance optimization
- [ ] User documentation
- [ ] Tutorial/help system

---

## 10. Technical Considerations

### 10.1 Coordinate System

**Challenge**: Map coordinates vs canvas coordinates vs grid coordinates

**Solution**:
- Use existing `transformMapCoordsToCanvas()` for rendering
- Store walls in map pixel coordinates (matches Foundry VTT format)
- Convert on-the-fly for display and interaction
- Account for different grid modes (auto, manual, free grid)

### 10.2 Performance

**Optimizations**:
- Limit max walls (e.g., 500-1000)
- Use canvas layering (separate layer for walls being drawn)
- Throttle mouse move events during drawing
- Spatial indexing for wall selection

### 10.3 Compatibility

**Ensure compatibility with**:
- Different grid sizes
- Physical grid scaling modes
- Free grid mode
- Zoom and pan
- Map rotation
- Different screen sizes

### 10.4 User Experience

**Key UX Principles**:
- Non-modal: Panel doesn't block map view
- Draggable: User can reposition panel
- Keyboard shortcuts for power users
- Clear visual feedback for all actions
- Undo/redo for mistake recovery
- Auto-save to prevent data loss

---

## 11. File Structure

```
src/
├── components/
│   ├── WallDrawing/
│   │   ├── WallDrawingPanel.jsx
│   │   ├── WallDrawingPanel.css
│   │   ├── WallDrawingCanvas.jsx
│   │   ├── WallToolbar.jsx
│   │   ├── WallDetectionPanel.jsx
│   │   └── index.js
│   ├── GameBoard/
│   │   └── GameBoardRenderer.js (modify)
│   └── Menu/
│       └── Menu.jsx (modify)
├── context/
│   └── GameContext/
│       ├── reducers/
│       │   └── wallDrawingReducer.js (new)
│       └── gameState.js (modify)
├── utils/
│   ├── wallDrawing/
│   │   ├── WallHistoryManager.js
│   │   ├── WallExporter.js
│   │   ├── WallDetection.js
│   │   └── wallDrawingUtils.js
│   ├── jsonWallLoader.js (use existing)
│   └── mapLoader.js (reference existing)
└── public/
    └── assets/
        └── maps/
            └── WEBM/
                └── JSON/
                    └── (custom wall files saved here)
```

---

## 12. Testing Plan

### 12.1 Unit Tests
- Wall creation/deletion
- Undo/redo functionality
- Coordinate transformations
- Export/import validation

### 12.2 Integration Tests
- Wall rendering with different maps
- Compatibility with grid modes
- Save/load with game state
- Menu integration

### 12.3 User Acceptance Tests
- Draw 50+ walls on a map
- Export and re-import
- Use all drawing modes
- Test on different screen sizes
- Performance under load

---

## 13. Future Enhancements

### Post-MVP Features
- [ ] Wall layering (multiple wall layers)
- [ ] Terrain walls (one-way, height variations)
- [ ] Copy/paste walls between maps
- [ ] Templates library (common room shapes)
- [ ] Collaborative editing (multiple users)
- [ ] AI-suggested wall improvements
- [ ] Integration with map tile sets
- [ ] Automatic room detection
- [ ] Export to other VTT formats (Roll20, Owlbear Rodeo)

---

## 14. Risk Mitigation

### Potential Risks

1. **Performance**: Too many walls slow down rendering
   - **Mitigation**: Implement wall limit, spatial indexing, optimize rendering

2. **Complexity**: Wall detection AI too complex
   - **Mitigation**: Start with simple edge detection, add ML later

3. **User Confusion**: Too many options overwhelm users
   - **Mitigation**: Progressive disclosure, good defaults, tutorial

4. **Data Loss**: Users lose work
   - **Mitigation**: Auto-save, undo/redo, export warnings

5. **Compatibility**: Breaks existing maps
   - **Mitigation**: Separate custom walls from map walls, thorough testing

---

## 15. Success Metrics

- [ ] Users can draw walls in under 30 seconds (first wall)
- [ ] Export/import works 100% of the time
- [ ] Wall detection accuracy > 70% for simple maps
- [ ] Undo/redo works reliably
- [ ] No performance impact on maps with < 200 walls
- [ ] Compatible with all grid modes
- [ ] Zero data loss incidents

---

## Conclusion

This wall drawing tool will provide a powerful, intuitive way for users to create custom wall data for their maps, with full compatibility with Foundry VTT format. The phased implementation approach ensures core functionality is delivered first, with advanced features like AI detection added later.

**Estimated Timeline**: 4 weeks for full implementation
**Priority**: High - fills critical gap in VTT functionality
**Complexity**: Medium-High (coordinate systems, AI detection)
