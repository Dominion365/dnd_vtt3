// Debug logging patches for vision system debugging
// This file contains logging code to be inserted into the vision systems

// For FogOfWarManager.js - add to calculateFogOfWar method around line 15
console.log('[DEBUG] FogOfWarManager.calculateFogOfWar called with:', {
  visionSystem,
  fogOfWarEnabled: state.settings.fogOfWarEnabled,
  visionSourcesCount: visionSources.length,
  forceRecalculate
});

// Add after line 47 in FogOfWarManager.js
console.log('[DEBUG] FogOfWarManager result:', {
  visionSystem,
  visibleCellsCount: this.visibleCells.size,
  visionPolygonsCount: this.visionPolygons.length,
  visibleCellsSample: Array.from(this.visibleCells).slice(0, 5),
  visionPolygonsSample: this.visionPolygons.map(p => p ? p.length : 0)
});

// For RealTimeVisionManager.js - add to calculateRealTimeVision method around line 15
console.log('[DEBUG] RealTimeVisionManager.calculateRealTimeVision called with:', {
  fogOfWarEnabled: state.settings.fogOfWarEnabled,
  visionSourcesCount: visionSources.length,
  forceRecalculate
});

// Add after line 38 in RealTimeVisionManager.js
console.log('[DEBUG] RealTimeVisionManager result:', {
  visionPolygonsCount: this.visionPolygons.length,
  visionPolygonsSample: this.visionPolygons.map(p => p ? p.length : 0)
});

// For GameBoard.jsx - add to drawFogOfWar method around line 1434
console.log('[DEBUG] drawFogOfWar called with:', {
  visionSystem: state.visionSystem,
  fogOfWarEnabled: state.settings.fogOfWarEnabled,
  visibleCellsCount: state.visibleCells ? state.visibleCells.size : 'undefined',
  visionPolygonsCount: state.visionPolygons ? state.visionPolygons.length : 'undefined',
  visibleCellsSample: state.visibleCells ? Array.from(state.visibleCells).slice(0, 5) : 'undefined'
});

// For GameBoard.jsx updateFogOfWar effect around line 381
console.log('[DEBUG] Vision calculation effect triggered:', {
  visionSystem: state.visionSystem,
  fogOfWarEnabled: state.settings.fogOfWarEnabled,
  selectedChar: state.selectedChar ? `${state.selectedChar.gridX},${state.selectedChar.gridY}` : 'none'
});

console.log('[DEBUG] Vision data after calculation:', {
  visionSystem: state.visionSystem,
  visionDataType: typeof visionData,
  visionDataKeys: Object.keys(visionData || {}),
  visibleCells: visionData?.visibleCells ? visionData.visibleCells.size : 'undefined',
  visionPolygons: visionData?.visionPolygons ? visionData.visionPolygons.length : 'undefined'
});