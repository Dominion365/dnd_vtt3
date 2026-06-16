import React, { useState, useEffect, useCallback, useRef } from 'react';
import Draggable from 'react-draggable';
import { useGame } from '../../context/GameContext';
import { downloadWallsAsJSON, copyWallsToClipboard, downloadWallsAndZonesAsJSON } from '../../utils/wallDrawing/wallDrawingUtils';
import './WallDrawingPanel.css';

const WallDrawingPanel = () => {
  const {
    state,
    dispatch,
    exitWallDrawingMode,
    setWallType,
    setDrawMode,
    toggleGridSnap,
    undoWallAction,
    redoWallAction,
    clearAllWalls,
    deleteSelectedWall,
    deselectWall,
    changeWallType
  } = useGame();

  const { wallDrawingMode, customWalls, mapZones } = state;
  const panelRef = useRef(null);

  if (!wallDrawingMode) {
    console.error('[WallDrawingPanel] wallDrawingMode is missing from state');
    return null;
  }

  // Keyboard shortcuts for wall drawing mode
  const handleKeyDown = useCallback((e) => {
    // Ignore if typing in an input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
      return;
    }

    // Ctrl+Z: Undo
    if (e.ctrlKey && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undoWallAction();
      return;
    }

    // Ctrl+Y or Ctrl+Shift+Z: Redo
    if ((e.ctrlKey && e.key === 'y') || (e.ctrlKey && e.shiftKey && e.key === 'z')) {
      e.preventDefault();
      redoWallAction();
      return;
    }

    // G: Toggle Grid Snap
    if (e.key === 'g' || e.key === 'G') {
      e.preventDefault();
      toggleGridSnap();
      return;
    }

    // Escape: Exit wall drawing mode or deselect wall
    if (e.key === 'Escape') {
      e.preventDefault();
      if (wallDrawingMode.selectedWall) {
        deselectWall();
      } else {
        exitWallDrawingMode();
      }
      return;
    }

    // Delete or Backspace: Delete selected wall
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (wallDrawingMode.selectedWall) {
        e.preventDefault();
        deleteSelectedWall();
        return;
      }
    }

    // Number keys 1-4: Quick draw mode selection
    if (e.key === '1') {
      e.preventDefault();
      setDrawMode('line');
    } else if (e.key === '2') {
      e.preventDefault();
      setDrawMode('free');
    } else if (e.key === '3') {
      e.preventDefault();
      setDrawMode('rectangle');
    } else if (e.key === '4') {
      e.preventDefault();
      setDrawMode('circle');
    }
  }, [undoWallAction, redoWallAction, toggleGridSnap, exitWallDrawingMode, deleteSelectedWall, setDrawMode, wallDrawingMode.selectedWall, deselectWall]);

  // Add keyboard event listener when panel is mounted
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // Calculate undo/redo availability
  const canUndo = state.levelsPanel?.active
    ? (state.levelsPanel.historyIndex >= 0)
    : (wallDrawingMode.historyIndex >= 0 && wallDrawingMode.history?.length > 0);
  const canRedo = state.levelsPanel?.active
    ? (state.levelsPanel.historyIndex < state.levelsPanel.history?.length - 1)
    : (wallDrawingMode.historyIndex < (wallDrawingMode.history?.length || 0) - 1);
  const wallCount = customWalls?.length || 0;

  const handleExportJSON = () => {
    downloadWallsAsJSON(customWalls, state.mapDataDimensions);
  };

  const handleCopyToClipboard = async () => {
    const success = await copyWallsToClipboard(customWalls, state.mapDataDimensions);
    if (success) {
      alert('Wall data copied to clipboard!');
    } else {
      alert('Failed to copy wall data to clipboard.');
    }
  };

  // Get selected wall info for display
  const selectedWallData = wallDrawingMode.selectedWall
    ? customWalls?.find(w => w._id === wallDrawingMode.selectedWall)
    : null;

  // Determine wall type from properties
  const getWallTypeLabel = (wall) => {
    if (!wall) return 'Unknown';
    if (wall.door === 1) return 'Door';
    if (wall.sight === 20) return 'Sight';
    if (wall.move === 20) return 'Movement';
    return 'Unknown';
  };

  return (
    <Draggable nodeRef={panelRef} handle=".panel-header">
      <div
        className="wall-drawing-panel"
        ref={panelRef}
      >
        <div className="panel-header">
          <h3>Wall Drawing Tools</h3>
          <button className="close-button" onClick={exitWallDrawingMode}>×</button>
        </div>

        <div className="panel-content">
          {/* Wall Type Selection */}
          <div className="panel-section">
            <label>Wall Type:</label>
            <div className="button-group">
              <button
                className={`tool-button ${wallDrawingMode.wallType === 'movement' ? 'active' : ''}`}
                onClick={() => setWallType('movement')}
                title="Blocks movement"
              >
                Movement
              </button>
              <button
                className={`tool-button ${wallDrawingMode.wallType === 'sight' ? 'active' : ''}`}
                onClick={() => setWallType('sight')}
                title="Blocks sight and light"
              >
                Sight
              </button>
              <button
                className={`tool-button ${wallDrawingMode.wallType === 'door' ? 'active' : ''}`}
                onClick={() => setWallType('door')}
                title="Door with auto-generated icon"
              >
                Door
              </button>
            </div>
          </div>

          {/* Draw Mode Selection */}
          <div className="panel-section">
            <label>Draw Mode:</label>
            <div className="button-group">
              <button
                className={`tool-button ${wallDrawingMode.drawMode === 'line' ? 'active' : ''}`}
                onClick={() => setDrawMode('line')}
                title="Click to set start and end points"
              >
                Line
              </button>
              <button
                className={`tool-button ${wallDrawingMode.drawMode === 'free' ? 'active' : ''}`}
                onClick={() => setDrawMode('free')}
                title="Click and drag to draw"
              >
                Free
              </button>
              <button
                className={`tool-button ${wallDrawingMode.drawMode === 'rectangle' ? 'active' : ''}`}
                onClick={() => setDrawMode('rectangle')}
                title="Draw rectangular walls"
              >
                Rectangle
              </button>
              <button
                className={`tool-button ${wallDrawingMode.drawMode === 'circle' ? 'active' : ''}`}
                onClick={() => setDrawMode('circle')}
                title="Draw circular walls"
              >
                Circle
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="panel-section">
            <label>Actions:</label>
            <div className="button-group">
              <button
                className="action-button"
                onClick={undoWallAction}
                disabled={!canUndo}
                title="Undo (Ctrl+Z)"
              >
                Undo
              </button>
              <button
                className="action-button"
                onClick={redoWallAction}
                disabled={!canRedo}
                title="Redo (Ctrl+Y)"
              >
                Redo
              </button>
              <button
                className="action-button danger"
                onClick={clearAllWalls}
                title="Clear all custom walls"
              >
                Clear All
              </button>
            </div>
            <div className="button-group" style={{ marginTop: '8px' }}>
              <button
                className={`action-button ${wallDrawingMode.gridSnap ? 'active' : ''}`}
                onClick={toggleGridSnap}
                title="Toggle grid snapping (G)"
              >
                Grid Snap: {wallDrawingMode.gridSnap ? 'On' : 'Off'}
              </button>
              <button
                className={`action-button ${wallDrawingMode.selectionEnabled ? 'active' : ''}`}
                onClick={() => dispatch({ type: 'TOGGLE_WALL_SELECTION' })}
                title="When off, you can draw near existing walls without selecting them"
              >
                Selection: {wallDrawingMode.selectionEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {/* Auto-Detect Section */}
          <div className="panel-section">
            <label>🔍 Auto-Detect:</label>
            <div className="button-group">
              <button
                className={`action-button detect-button ${state.wallDetectionState?.active ? 'active' : ''}`}
                onClick={() => dispatch({ type: 'TOGGLE_WALL_DETECTION' })}
                title="Use OpenCV to auto-detect walls from the map image"
              >
                {state.wallDetectionState?.active ? '✓ Detection Panel Open' : '🔍 Detect Walls'}
              </button>
            </div>
            <div className="help-text-small">
              Uses AI to detect wall outlines from the battlemap
            </div>
          </div>

          {/* Levels Panel Section */}
          <div className="panel-section">
            <label>🏛️ Building Entry:</label>
            <div className="button-group">
              <button
                className={`action-button ${state.levelsPanel?.active ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('[WallDrawingPanel] Dispatching TOGGLE_LEVELS_PANEL');
                  dispatch({ type: 'TOGGLE_LEVELS_PANEL' });
                }}
                title="Open the Levels panel to create building entry zones"
              >
                {state.levelsPanel?.active ? '✓ Levels Panel Open' : '🏛️ Open Levels Panel'}
              </button>
            </div>
            <div className="help-text-small">
              Create building entry zones for map morphing
            </div>
          </div>

          {/* Debug Mode Section */}
          <div className="panel-section debug-section">
            <label>⚙️ Debug Mode:</label>
            <div className="button-group">
              <button
                className={`action-button ${wallDrawingMode.debugModeEnabled ? 'active debug-active' : ''}`}
                onClick={() => dispatch({ type: 'TOGGLE_DEBUG_MODE' })}
                title="Enable debug zone drawing features"
              >
                {wallDrawingMode.debugModeEnabled ? '✓ Debug Mode On' : 'Enable Debug Mode'}
              </button>
            </div>
          </div>

          {/* Debug Zone Drawing - Only visible when debug mode is enabled */}
          {wallDrawingMode.debugModeEnabled && (
            <div className="panel-section zone-section">
              <label>🎯 Zone Drawing:</label>
              <div className="button-group zone-buttons">
                <button
                  className={`tool-button zone-button no-touch ${wallDrawingMode.activeZoneMode === 'noTouch' ? 'active' : ''}`}
                  onClick={() => dispatch({ type: 'SET_ACTIVE_ZONE_MODE', payload: wallDrawingMode.activeZoneMode === 'noTouch' ? null : 'noTouch' })}
                  title="No-Touch Zone: Blocks vision and touch input"
                >
                  🚫 No-Touch
                </button>
                <button
                  className={`tool-button zone-button monster-spawn ${wallDrawingMode.activeZoneMode === 'monsterSpawn' ? 'active' : ''}`}
                  onClick={() => dispatch({ type: 'SET_ACTIVE_ZONE_MODE', payload: wallDrawingMode.activeZoneMode === 'monsterSpawn' ? null : 'monsterSpawn' })}
                  title="Monster Spawn Zone (Red)"
                >
                  👹 Monster
                </button>
                <button
                  className={`tool-button zone-button player-spawn ${wallDrawingMode.activeZoneMode === 'playerSpawn' ? 'active' : ''}`}
                  onClick={() => dispatch({ type: 'SET_ACTIVE_ZONE_MODE', payload: wallDrawingMode.activeZoneMode === 'playerSpawn' ? null : 'playerSpawn' })}
                  title="Player Spawn Zone (Green)"
                >
                  🧙 Player
                </button>
                <button
                  className={`tool-button zone-button special-a ${wallDrawingMode.activeZoneMode === 'specialA' ? 'active' : ''}`}
                  onClick={() => dispatch({ type: 'SET_ACTIVE_ZONE_MODE', payload: wallDrawingMode.activeZoneMode === 'specialA' ? null : 'specialA' })}
                  title="Special Spawn A (Orange)"
                >
                  ⭐ Special A
                </button>
                <button
                  className={`tool-button zone-button special-b ${wallDrawingMode.activeZoneMode === 'specialB' ? 'active' : ''}`}
                  onClick={() => dispatch({ type: 'SET_ACTIVE_ZONE_MODE', payload: wallDrawingMode.activeZoneMode === 'specialB' ? null : 'specialB' })}
                  title="Special Spawn B (Yellow)"
                >
                  🌟 Special B
                </button>
              </div>

              {/* Zone Shape Selection - Only for noTouch zones */}
              {wallDrawingMode.activeZoneMode === 'noTouch' && (
                <div className="zone-shape-section">
                  <label>Shape:</label>
                  <div className="button-group">
                    <button
                      className={`tool-button small ${wallDrawingMode.zoneDrawMode === 'rectangle' ? 'active' : ''}`}
                      onClick={() => dispatch({ type: 'SET_ZONE_DRAW_MODE', payload: 'rectangle' })}
                    >
                      Rectangle
                    </button>
                    <button
                      className={`tool-button small ${wallDrawingMode.zoneDrawMode === 'circle' ? 'active' : ''}`}
                      onClick={() => dispatch({ type: 'SET_ZONE_DRAW_MODE', payload: 'circle' })}
                    >
                      Circle
                    </button>
                    <button
                      className={`tool-button small ${wallDrawingMode.zoneDrawMode === 'polygon' ? 'active' : ''}`}
                      onClick={() => dispatch({ type: 'SET_ZONE_DRAW_MODE', payload: 'polygon' })}
                    >
                      Polygon
                    </button>
                  </div>
                </div>
              )}

              {/* Zone Actions */}
              {wallDrawingMode.activeZoneMode && (
                <div className="zone-actions">
                  {wallDrawingMode.currentZone && (
                    <div className="button-group" style={{ marginTop: '8px' }}>
                      <button
                        className="action-button"
                        onClick={() => dispatch({ type: 'FINALIZE_ZONE' })}
                        title="Confirm and save current zone"
                      >
                        ✓ Save Zone
                      </button>
                      <button
                        className="action-button"
                        onClick={() => dispatch({ type: 'CANCEL_ZONE_DRAWING' })}
                        title="Cancel current zone drawing"
                      >
                        ✕ Cancel
                      </button>
                    </div>
                  )}
                  <div className="button-group" style={{ marginTop: '8px' }}>
                    <button
                      className="action-button danger"
                      onClick={() => dispatch({ type: 'CLEAR_ZONES_BY_TYPE', payload: wallDrawingMode.activeZoneMode })}
                      title={`Clear all ${wallDrawingMode.activeZoneMode} zones`}
                    >
                      🗑️ Clear {wallDrawingMode.activeZoneMode} Zones
                    </button>
                  </div>
                </div>
              )}

              {/* Current Zone Preview Info */}
              {wallDrawingMode.currentZone && wallDrawingMode.activeZoneMode !== 'noTouch' && (
                <div className="current-zone-preview">
                  <div className="status-item highlight">
                    <span className="status-label">📍 Selecting:</span>
                    <span className="status-value current">{wallDrawingMode.currentZone.gridCells?.length || 0} cells</span>
                  </div>
                  <div className="help-text-small">
                    Click cells to add/remove • Click "Save Zone" when done
                  </div>
                </div>
              )}

              {/* Zone Stats */}
              <div className="zone-stats">
                <div className="status-item">
                  <span className="status-label">No-Touch:</span>
                  <span className="status-value">{mapZones?.noTouchZones?.length || 0}</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Monster:</span>
                  <span className="status-value monster">{mapZones?.monsterSpawnZones?.length || 0}</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Player:</span>
                  <span className="status-value player">{mapZones?.playerSpawnZones?.length || 0}</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Special A:</span>
                  <span className="status-value special-a">{mapZones?.specialSpawnA?.length || 0}</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Special B:</span>
                  <span className="status-value special-b">{mapZones?.specialSpawnB?.length || 0}</span>
                </div>
              </div>

              <div className="help-text-small">
                {wallDrawingMode.activeZoneMode === 'noTouch' && 'Draw zones that block vision and touch input'}
                {wallDrawingMode.activeZoneMode === 'monsterSpawn' && 'Click/drag to select monster spawn cells (red)'}
                {wallDrawingMode.activeZoneMode === 'playerSpawn' && 'Click/drag to select player spawn cells (green)'}
                {wallDrawingMode.activeZoneMode === 'specialA' && 'Mark special spawn areas A (orange)'}
                {wallDrawingMode.activeZoneMode === 'specialB' && 'Mark special spawn areas B (yellow)'}
                {!wallDrawingMode.activeZoneMode && 'Select a zone type above to start drawing'}
              </div>
            </div>
          )}

          {/* Selected Wall Editing */}
          {wallDrawingMode.selectedWall && (
            <div className="panel-section selected-wall-section">
              <label>✏️ Selected Wall:</label>
              <div className="selected-wall-info">
                <span className="wall-type-badge">{getWallTypeLabel(selectedWallData)}</span>
              </div>
              <div className="button-group">
                <button
                  className="tool-button small"
                  onClick={() => changeWallType(wallDrawingMode.selectedWall, 'movement')}
                  title="Change to Movement Wall"
                >
                  → Movement
                </button>
                <button
                  className="tool-button small"
                  onClick={() => changeWallType(wallDrawingMode.selectedWall, 'sight')}
                  title="Change to Sight Wall"
                >
                  → Sight
                </button>
                <button
                  className="tool-button small"
                  onClick={() => changeWallType(wallDrawingMode.selectedWall, 'door')}
                  title="Change to Door"
                >
                  → Door
                </button>
              </div>
              <div className="button-group" style={{ marginTop: '8px' }}>
                <button
                  className="action-button danger"
                  onClick={deleteSelectedWall}
                  title="Delete selected wall (Delete key)"
                >
                  🗑️ Delete
                </button>
                <button
                  className="action-button"
                  onClick={deselectWall}
                  title="Deselect wall (Escape)"
                >
                  ✕ Deselect
                </button>
              </div>
            </div>
          )}

          {/* Export */}
          <div className="panel-section">
            <label>Export:</label>
            <div className="button-group">
              <button
                className="action-button"
                onClick={handleExportJSON}
                title="Download as JSON file"
              >
                Save as JSON
              </button>
              <button
                className="action-button"
                onClick={handleCopyToClipboard}
                title="Copy wall data to clipboard"
              >
                Copy to Clipboard
              </button>
            </div>
          </div>

          {/* Status */}
          <div className="panel-section status-section">
            <div className="status-item">
              <span className="status-label">Current Walls:</span>
              <span className="status-value">{wallCount}</span>
            </div>
            <div className="status-item">
              <span className="status-label">Grid Snap:</span>
              <span className="status-value">{wallDrawingMode.gridSnap ? 'On' : 'Off'}</span>
            </div>
            {wallDrawingMode.selectedWall && (
              <div className="status-item">
                <span className="status-label">Selected:</span>
                <span className="status-value selected">Yes</span>
              </div>
            )}
          </div>

          {/* Help Text */}
          <div className="help-text">
            <strong>Keyboard Shortcuts:</strong><br />
            • Ctrl+Z: Undo<br />
            • Ctrl+Y: Redo<br />
            • G: Toggle Grid Snap<br />
            • Delete: Remove selected wall<br />
            • Escape: Deselect / Exit mode<br />
            • Click wall to select
          </div>
        </div>
      </div>
    </Draggable>
  );
};

export default WallDrawingPanel;
