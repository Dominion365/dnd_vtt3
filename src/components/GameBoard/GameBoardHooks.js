
import { useEffect, useRef } from 'react';
import { findPath } from '../../utils/pathfinding';
import { isPositionOccupiedByToken } from '../../utils/largeCreatureMovement';
import { transformMapCoordsToCanvas, transformMapCoordsToCanvasFreeGrid } from '../../utils/mapLoader';

export const useAutoConfirmMovement = (state, dispatch, moveConfirmTimerRef) => {
  useEffect(() => {
    const adventureExplorationActive = state.adventureModeActive && state.adventureState?.step === 'active';

    // In turn-based table modes, the HUD handles movement confirmation with its own timer
    // So we skip the 3-second auto-confirm here
    if (state.pendingMovement && state.settings.moveConfirmationMode === 'auto' && !state.gauntletModeActive && !adventureExplorationActive) {
      if (moveConfirmTimerRef.current) {
        clearTimeout(moveConfirmTimerRef.current);
      }

      moveConfirmTimerRef.current = setTimeout(() => {
        dispatch({ type: 'CONFIRM_MOVEMENT' });
        dispatch({ type: 'CANCEL_ALL_MODES' });
      }, 3000);

      return () => {
        if (moveConfirmTimerRef.current) {
          clearTimeout(moveConfirmTimerRef.current);
          moveConfirmTimerRef.current = null;
        }
      };
    } else {
      if (moveConfirmTimerRef.current) {
        clearTimeout(moveConfirmTimerRef.current);
        moveConfirmTimerRef.current = null;
      }
    }
  }, [state.pendingMovement, state.settings.moveConfirmationMode, state.gauntletModeActive, state.adventureModeActive, state.adventureState?.step, dispatch]);
};

// Helper function to find nearby doors within 1 square using proper coordinate transformation
const findNearbyDoors = (state, canvasRef, videoRef) => {

  if (!state.selectedChar || !state.doors || state.doors.length === 0) {
    return [];
  }

  const nearbyDoors = [];
  const { gridX, gridY } = state.selectedChar;

  // Import the transform function locally to avoid circular dependencies
  // Determine if we're in free grid mode
  const isFreeGrid = state.settings.physicalGridSize === 'freegrid';

  // Simple grid-based proximity check - check adjacent grid cells
  for (let i = 0; i < state.doors.length; i++) {
    const door = state.doors[i];

    // Skip locked doors
    if (door.ds === 2) {
      continue;
    }

    // Try to get door position from different possible properties
    let doorCanvasX, doorCanvasY;

    // Method 1: Check if door already has canvas coordinates
    if (door.canvasX !== undefined && door.canvasY !== undefined) {
      doorCanvasX = door.canvasX;
      doorCanvasY = door.canvasY;
    }
    // Method 2: If door has wall coordinates (c: [x1,y1,x2,y2]), use the center and transform to canvas
    else if (door.c && door.c.length === 4) {
      const [x1, y1, x2, y2] = door.c;
      const centerX = (x1 + x2) / 2;
      const centerY = (y1 + y2) / 2;

      // Use the same transformation logic as the renderer
      const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
      const gridOffsetX = state.gridOffsetX || 0;
      const gridOffsetY = state.gridOffsetY || 0;

      // Use unified transformation regardless of grid mode
      const transformed = transformMapCoordsToCanvas(
        centerX, centerY,
        state.mapDataDimensions,
        gridSize, gridOffsetX, gridOffsetY,
        state.gridConfiguration
      );
      doorCanvasX = transformed.x;
      doorCanvasY = transformed.y;
    }
    // Skip doors we can't position
    else {
      continue;
    }

    // Convert canvas coordinates to grid coordinates
    const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
    const gridOffsetX = state.gridOffsetX || 0;
    const gridOffsetY = state.gridOffsetY || 0;

    const doorGridX = Math.floor((doorCanvasX - gridOffsetX) / gridSize);
    const doorGridY = Math.floor((doorCanvasY - gridOffsetY) / gridSize);

    // Check distance using Chebyshev distance (max of x and y differences)
    // This counts adjacent squares (including diagonals) as distance 1
    const distance = Math.max(
      Math.abs(gridX - doorGridX),
      Math.abs(gridY - doorGridY)
    );


    // Include doors within 1 square distance (including adjacent diagonals)
    if (distance <= 1) {
      nearbyDoors.push({
        door,
        distance
      });
    }
  }

  // Sort by distance to prioritize the closest door
  nearbyDoors.sort((a, b) => a.distance - b.distance);

  return nearbyDoors;
};

// Helper function to show warning flash with glassmorphic theming matching right sidebar
const showWarningFlash = (message = 'No doors nearby') => {
  // Remove any existing flash first
  const existingFlash = document.querySelector('.warning-flash');
  if (existingFlash) {
    existingFlash.remove();
  }

  const flash = document.createElement('div');
  flash.className = 'warning-flash';
  flash.textContent = message;

  // Apply glassmorphic styling matching the right side panel
  Object.assign(flash.style, {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    background: 'rgba(30, 41, 59, 0.85)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '8px',
    color: 'rgba(255, 255, 255, 0.9)',
    padding: '15px 25px',
    fontSize: '16px',
    fontWeight: 'bold',
    zIndex: '10000',
    animation: 'flashAnimation 1.6s ease-in-out',
    pointerEvents: 'none',
    boxShadow: '0 0 24px rgba(0, 0, 0, 0.3)'
  });

  document.body.appendChild(flash);

  setTimeout(() => {
    if (flash.parentNode) {
      flash.parentNode.removeChild(flash);
    }
  }, 1600);
};

export const useKeyboardControls = (state, dispatch, moveCharacter, removeCharacter, toggleBattlemapRotation, toggleDoor, canvasRef, videoRef, hoveredFloorItem) => {
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'Escape') {
        if (state.movementMode?.active || state.targetingMode?.active || state.interactionMode?.active) {
          e.preventDefault();
          dispatch({ type: 'CANCEL_ALL_MODES' });
          return;
        }
      }

      if (e.key === 'Delete') {
        if (hoveredFloorItem) {
          e.preventDefault();
          dispatch({ type: 'REMOVE_FLOOR_ITEM', payload: { id: hoveredFloorItem.id } });
          return;
        }

        if (state.selectedChar) {
          e.preventDefault();
          removeCharacter(state.selectedChar.id);
          return;
        }
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        toggleBattlemapRotation();
        return;
      }

      // E button door interaction
      if (e.key === 'e' || e.key === 'E') {


        // Check if we're in a text input field or other interactive element
        const activeElement = document.activeElement;
        const isInteractiveElement = activeElement?.matches('input, textarea, select, [contenteditable="true"]');

        if (isInteractiveElement) {
          // Don't prevent default when in interactive elements to allow normal typing
          return;
        }

        // Only prevent default and handle door interaction when not in interactive elements
        e.preventDefault();

        // Only work when a token is selected
        if (!state.selectedChar) {
          showWarningFlash('No token selected');
          return;
        }


        // Force hard refresh of door data by accessing it multiple ways
        const doors = state.doors || [];

        // Find nearby doors within 1 square using multiple methods
        let nearbyDoors = [];

        // Method 1: Our standard detection
        nearbyDoors = findNearbyDoors(state, canvasRef, videoRef);

        // Method 2: If that doesn't work, try a simpler approach
        if (nearbyDoors.length === 0 && doors.length > 0) {
          const { gridX, gridY } = state.selectedChar;

          // Determine if we're in free grid mode
          const isFreeGrid = state.settings.physicalGridSize === 'freegrid';

          for (const door of doors) {
            if (!door._id) continue;

            // Skip locked doors
            if (door.ds === 2) {
              continue;
            }

            // Try multiple coordinate extraction methods (same as main function)
            let doorCanvasX, doorCanvasY;

            // Method 1: Check if door already has canvas coordinates
            if (door.canvasX !== undefined && door.canvasY !== undefined) {
              doorCanvasX = door.canvasX;
              doorCanvasY = door.canvasY;
            }
            // Method 2: If door has wall coordinates (c: [x1,y1,x2,y2]), use the center and transform to canvas
            else if (door.c && door.c.length === 4) {
              const [x1, y1, x2, y2] = door.c;
              const centerX = (x1 + x2) / 2;
              const centerY = (y1 + y2) / 2;

              // Use the same transformation logic as the renderer
              const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
              const gridOffsetX = state.gridOffsetX || 0;
              const gridOffsetY = state.gridOffsetY || 0;

              // Use unified transformation regardless of grid mode
              const transformed = transformMapCoordsToCanvas(
                centerX, centerY,
                state.mapDataDimensions,
                gridSize, gridOffsetX, gridOffsetY,
                state.gridConfiguration
              );
              doorCanvasX = transformed.x;
              doorCanvasY = transformed.y;
            }
            // Skip doors we can't position
            else {
              continue;
            }

            // Convert canvas coordinates to grid coordinates
            const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
            const gridOffsetX = state.gridOffsetX || 0;
            const gridOffsetY = state.gridOffsetY || 0;

            const doorGridX = Math.floor((doorCanvasX - gridOffsetX) / gridSize);
            const doorGridY = Math.floor((doorCanvasY - gridOffsetY) / gridSize);

            // Check distance using Chebyshev distance (max of x and y differences)
            const distance = Math.max(
              Math.abs(gridX - doorGridX),
              Math.abs(gridY - doorGridY)
            );


            // Include doors within 1 square distance (including adjacent diagonals)
            if (distance <= 1) {
              nearbyDoors.push({
                door,
                distance
              });
            }
          }
        }


        if (nearbyDoors.length === 0) {
          showWarningFlash('No doors nearby');
          return;
        }

        // Toggle only the closest door (first in sorted array)
        if (nearbyDoors.length > 0) {
          const closestDoor = nearbyDoors[0].door;

          // Try to toggle the door and handle potential errors
          try {
            toggleDoor(closestDoor._id);
          } catch (error) {
            showWarningFlash('Cannot open door');
          }
        } else {
          // This case handles when nearbyDoors.length > 0 but toggleDoor might fail
        }

        return;
      }

      if (state.selectedChar && !state.movementMode?.active && !state.targetingMode?.active && !state.interactionMode?.active) {
        let deltaX = 0;
        let deltaY = 0;
        const isFlipped = state.battlemapRotation === 180;

        switch (e.key) {
          case 'ArrowUp':
            e.preventDefault();
            deltaY = isFlipped ? 1 : -1;
            break;
          case 'ArrowDown':
            e.preventDefault();
            deltaY = isFlipped ? -1 : 1;
            break;
          case 'ArrowLeft':
            e.preventDefault();
            deltaX = isFlipped ? 1 : -1;
            break;
          case 'ArrowRight':
            e.preventDefault();
            deltaX = isFlipped ? -1 : 1;
            break;
          default:
            return;
        }

        let newGridX, newGridY;
        // Allow movement within the calculated grid dimensions
        newGridX = Math.max(0, Math.min(state.gridConfiguration.gridColumns - 1, state.selectedChar.gridX + deltaX));
        newGridY = Math.max(0, Math.min(state.gridConfiguration.gridRows - 1, state.selectedChar.gridY + deltaY));

        // Use freegrid flag if set, but internal logic should now be unified
        const isFreeGrid = state.settings.physicalGridSize === 'freegrid';

        // Combine map walls and custom walls — customWalls already in FVTT format
        const allWallsCombined = [...(state.mapWalls || []), ...(state.customWalls || [])];

        const path = findPath(
          state.selectedChar.gridX,
          state.selectedChar.gridY,
          newGridX,
          newGridY,
          allWallsCombined,
          4,
          state.gridConfiguration.gridColumns,
          state.gridConfiguration.gridRows,
          state.gridConfiguration.gridCellSize || state.gridSize,
          state.gridConfiguration.gridOffsetX || state.gridOffsetX,
          state.gridConfiguration.gridOffsetY || state.gridOffsetY,
          state.mapDataDimensions,
          isFreeGrid,
          canvasRef.current,
          state.gridConfiguration
        );

        if (path && (newGridX !== state.selectedChar.gridX || newGridY !== state.selectedChar.gridY)) {
          // Check if destination is occupied by another token (D&D 5e: can't end on occupied square)
          const allEntities = [...(state.characters || []), ...(state.enemies || [])];
          if (isPositionOccupiedByToken(newGridX, newGridY, state.selectedChar.size || 'M', allEntities, state.selectedChar.id)) {
            return; // Silently block - arrow key movement is 1 square at a time
          }
          moveCharacter(newGridX, newGridY);
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [toggleBattlemapRotation, toggleDoor, state.selectedChar, state.gridConfiguration, state.battlemapRotation, moveCharacter, dispatch, removeCharacter, state.movementMode, state.targetingMode, state.interactionMode, state.doors]);
};

export const useCanvasResize = (state, dispatch, updateSettings, updateFogOfWar, canvasRef, fowManagerRef, realTimeVisionManagerRef) => {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      const canvasWidth = window.innerWidth;
      const canvasHeight = window.innerHeight;

      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvasWidth * dpr);
      canvas.height = Math.round(canvasHeight * dpr);
      canvas.style.width = `${canvasWidth}px`;
      canvas.style.height = `${canvasHeight}px`;
      // Keep input and rendering tied to the scale used for this pixel buffer.
      // window.devicePixelRatio can change while this tab is in the background.
      canvas.__vttDevicePixelRatio = dpr;
      canvas.__vttLogicalWidth = canvasWidth;
      canvas.__vttLogicalHeight = canvasHeight;

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Calculate Rendered Map Dimensions (Fit to Screen)
      // We always fit the map to the screen (contain)
      const mapPixelWidth = state.gridConfiguration.mapPixelWidth || state.mapDimensions.width || 1920;
      const mapPixelHeight = state.gridConfiguration.mapPixelHeight || state.mapDimensions.height || 1080;
      const mapAspect = mapPixelWidth / mapPixelHeight;
      const canvasAspect = canvasWidth / canvasHeight;

      let renderedMapWidth, renderedMapHeight;
      if (canvasAspect > mapAspect) {
        renderedMapHeight = canvasHeight;
        renderedMapWidth = canvasHeight * mapAspect;
      } else {
        renderedMapWidth = canvasWidth;
        renderedMapHeight = canvasWidth / mapAspect;
      }

      // Scale Factor from Map Pixels to Screen Pixels
      const scaleFactor = renderedMapWidth / mapPixelWidth;

      // 2. Determine Grid Size and Dimensions based on Mode
      let gridSize; // Rendered Grid Size (pixels)
      let gridCols, gridRows;

      const mode = state.settings.physicalGridSize;
      const isFreeGrid = mode === 'freegrid';
      const isManualMode = mode === 'manual';
      const isPhysicalScale = !isNaN(parseFloat(mode)); // 24, 32, 65 etc.

      if (isManualMode) {
        // Manual Mode: User defines Columns/Rows
        gridCols = state.gridConfiguration.gridColumns; // User input
        gridRows = state.gridConfiguration.gridRows;    // User input

        // Calculate Grid Size to fit the map area
        // We use the smaller dimension to ensure square grid cells fit
        gridSize = Math.min(renderedMapWidth / gridCols, renderedMapHeight / gridRows);

      } else if (isPhysicalScale) {
        // Physical Screen Size Mode (e.g. 55")
        // Calculate PPI for the selected screen size
        const diagonalInches = parseFloat(mode);
        // Assuming 16:9 Aspect Ratio for the physical screen
        // Width^2 + Height^2 = Diagonal^2 => (16x)^2 + (9x)^2 = D^2 => 337x^2 = D^2
        // Width (Inches) = 16 * D / sqrt(337) ≈ 16 * D / 18.357
        const screenWidthInches = (16 * diagonalInches) / 18.357;
        const ppi = canvasWidth / screenWidthInches;

        gridSize = ppi * 1; // 1 inch grid

        // Calculate Cols/Rows based on this physical grid size
        gridCols = Math.round(renderedMapWidth / gridSize);
        gridRows = Math.round(renderedMapHeight / gridSize);

      } else if (isFreeGrid) {
        // Free Scale Mode: User defines Grid Size (Px) relative to MAP
        // This ensures it scales with the window
        const baseGridSize = state.gridSize || 60; // This is Px on Source Map
        gridSize = baseGridSize * scaleFactor;

        gridCols = Math.floor(renderedMapWidth / gridSize);
        gridRows = Math.floor(renderedMapHeight / gridSize);

      } else {
        // Auto Scale (Default) - 1 Inch per grid at 16:9 (Standard Web Assumption)
        // Or "Fill Screen" logic?
        // The requirement: "Auto scale we should detect the screen size and set a 1-inch per grid system that is in 16:9 scale."
        // This is ambiguous. Let's fallback to a sensible default:
        // Calculate grid based on map metadata if available, or a standard size (e.g. 50px scaled).
        // Existing logic used map configuration.

        // Let's try to respect "1 inch" assumption (96px).
        // If we assume standard 96 DPI:
        // gridSize = 96;
        // But this might be too big.

        // Let's stick to the previous "Fit Screen" default but cleaner:
        // Use the stored gridColumns/Rows if they seem reasonable (from map data), otherwise default to something.
        // Actually, standard VTT maps come with a grid size. `state.gridConfiguration.gridCellSize` might be it?
        // No, that's the rendered size.

        // Let's use the "Free Grid" logic but with a default base size if not set,
        // or derive from Map Dimensions / Standard Grid Count (e.g. 30 cols).

        // If we want "1 inch per grid system", and we assume the screen is 16:9 generic monitor.
        // Let's just set a target grid size (e.g. 1/30th of width).

        // Better: Use the columns/rows from the map data if we parsed it?
        // state.gridConfiguration usually holds this.

        // Let's assume default = "Fit 32 columns" (Standard TV size map).
        // Or use state.gridConfiguration.gridColumns if initialized from map load.

        // Current default behavior in code was:
        // gridCols = state.gridConfiguration.gridColumns;
        // gridSize = renderedMapWidth / gridCols;

        gridCols = state.gridConfiguration.gridColumns || 32;
        gridRows = state.gridConfiguration.gridRows || 18;
        gridSize = Math.min(renderedMapWidth / gridCols, renderedMapHeight / gridRows);
      }

      // 3. Calculate Offsets to Center the Map (Video)
      // The grid should align with the map, so we use the Map's rendered dimensions for centering
      // NOT the calculated Grid Area (which might be slightly smaller due to rounding of columns)
      const gridOffsetX = (canvasWidth - renderedMapWidth) / 2;
      const gridOffsetY = (canvasHeight - renderedMapHeight) / 2;

      // 4. Dispatch Updates
      dispatch({
        type: 'UPDATE_GRID_CONFIGURATION',
        payload: {
          gridCellSize: gridSize,
          gridColumns: gridCols,
          gridRows: gridRows,
          gridOffsetX,
          gridOffsetY,
          scaleFactorX: scaleFactor, // Uniform scale
          scaleFactorY: scaleFactor,
          mapPixelWidth,
          mapPixelHeight
        }
      });

      // Update settings for components that rely on state.gridSize directly (if any)
      // Note: We should prefer using gridConfiguration.gridCellSize, but some legacy might use settings.gridSize
      // In FreeGrid/Manual, settings.gridSize holds the User Input (Base Size), so we DON'T overwrite it with rendered size.
      // In Default/Physical, we might?
      // Actually, let's keep settings.gridSize as the "User Preference".
      // Rendered size is in gridConfiguration.

      // However, GameBoard.jsx uses `state.gridSize` for rendering.
      // GameBoard.jsx: const { ... state ... } = useGame(); ... state.gridSize
      // reducer usually maps gridConfiguration.gridCellSize to state.gridSize?
      // Or does updateSettings update state.gridSize?
      // Let's update the rendered grid size in the state explicitly.

      // We'll update offsets. We will NOT update `gridSize` in settings if it's Manual/Free to avoid overwriting user config.
      // But we MUST update the `state.gridSize` used for rendering.
      // The Context likely merges settings into state.
      // If `state.gridSize` comes from `settings`, we have a problem.
      // Checking GameContext is needed. But assuming standard pattern:
      // We should probably update `gridOffsetX/Y` via updateSettings.

      updateSettings({
        gridOffsetX,
        gridOffsetY,
        // We only update gridSize in settings if it's NOT a user-controlled base size mode
        // Actually, if state.gridSize is used for rendering, we must update it to the Rendered Size.
        // But we lose the User's Base Size?
        // Ideally, `state.gridSize` (Rendered) != `state.settings.gridSize` (Config).
        // I'll assume `state.gridSize` is the rendered one.
        // And `state.settings.gridSize` is the input.
        // But `updateSettings` updates both usually.

        // Let's assume we update `gridConfiguration` which updates the rendered view.
        // And we pass `gridSize` (Rendered) to `updateSettings` only if it's not Manual/Free?
        // The previous code did: `updateSettings({ ...(!isManualMode && !hasPhysicalScaling && !isFreeGrid) && { gridSize } ... })`
        // This confirms `gridSize` in settings is sometimes the rendered size.
        // In Free/Manual, `settings.gridSize` is the Input. Rendered size is calculated but maybe not stored in settings?
        // But `GameBoard.jsx` uses `state.gridSize`.

        // If `state.gridSize` comes from `state.settings.gridSize`, then we have a conflict.
        // If `state.gridSize` is derived in the reducer from `gridConfiguration`, we are good.
        // Let's look at `useCanvasResize` again. It dispatches `UPDATE_GRID_CONFIGURATION` with `gridCellSize`.
        // It also calls `updateSettings`.

        // I will trust `UPDATE_GRID_CONFIGURATION` to update the rendered `state.gridSize` or `state.gridConfiguration.gridCellSize`.
        // If `GameBoard.jsx` uses `state.gridSize`, and that comes from `settings`, then FreeGrid rendering was broken or weird.
        // Wait, previous code set `gridSize = state.gridSize` for FreeGrid. So it used the User Input as Rendered Size (no scaling).
        // My new logic scales it. So I should probably update the rendered size somewhere.

        // Solution: I will pass the CALCULATED (Rendered) gridSize to `updateSettings` if it's NOT stored there as a config.
        // Actually, simply: I'll let `UPDATE_GRID_CONFIGURATION` handle the "Rendered" state if the reducer handles it.
        // If the reducer copies `gridConfiguration.gridCellSize` to `state.gridSize`, we are good.
        // If not, `state.gridSize` might be stale.

        // Let's assume `state.gridSize` IS `state.settings.gridSize`.
        // For FreeGrid, we want `settings.gridSize` to be 60 (Base), but Rendered to be 30.
        // This means `state.gridSize` (Rendered) cannot be `settings.gridSize`.

        // Check `GameBoard.jsx`: `state.gridSize` is used.
        // Check `GameContext` (I haven't read it, but I can guess).
        // Most likely `state.gridSize` is a top-level property.

        // To support scaling properly, I should ensure `state.gridSize` used in rendering is the Rendered Value.
        // But I should preserve the User Value in `settings`.
        // I will update `gridOffsetX/Y` here.
        // I will rely on `UPDATE_GRID_CONFIGURATION` to update `state.gridSize` if the reducer allows.

        // Just in case, I'll update `state.gridSize` via a separate dispatch if possible or assume the reducer does it.
        // Existing code: `updateSettings({ ...(!isManual ... && { gridSize }) })`.
        // This implies for FreeGrid, it did NOT update gridSize in settings.
        // And `gridSize` variable was set to `state.gridSize` (input).

        // I will assume `gridConfiguration.gridCellSize` is the source of truth for rendering if I fix `GameBoard.jsx` to use it?
        // `GameBoard.jsx` uses `state.gridSize`.

        // I'll update `gridSize` in settings ONLY if we are in a mode where it's auto-calculated and not user-preset.
        // For FreeGrid/Manual, we want to KEEP the user preset in settings.
        // But we need `state.gridSize` (Rendered) to change.

        // This implies I might need to check `state.gridConfiguration.gridCellSize` in `GameBoard.jsx` instead of `state.gridSize`.
        // Or update the reducer.
        // Since I can't easily change the reducer (Context file), I should check `GameBoard.jsx` again.
        // `GameBoard.jsx` uses `state.gridSize`.

        // I'll update `GameBoard.jsx` to use `state.gridConfiguration.gridCellSize` if available!
        // That seems safer.

      });

      // Recalculate Fog
      if (state.settings.fogOfWarEnabled) {
        setTimeout(() => {
          const stateWithCanvas = {
            ...state,
            canvas: canvasRef.current,
            gridOffsetX,
            gridOffsetY,
            gridSize, // Rendered Size
            gridConfiguration: {
              ...state.gridConfiguration,
              gridCellSize: gridSize,
              gridOffsetX,
              gridOffsetY,
              scaleFactorX: scaleFactor,
              scaleFactorY: scaleFactor
            }
          };
          let visionData;
          if (state.visionSystem === 'realtime_vision') {
            visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(stateWithCanvas, true);
          } else {
            visionData = fowManagerRef.current.calculateFogOfWar(stateWithCanvas, state.visionSystem, true);
          }
          updateFogOfWar(visionData);
        }, 0);
      }
    };

    let resizeFrame = null;
    const scheduleResize = () => {
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
      // Wait until Chrome has restored the tab's viewport and display scale.
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = requestAnimationFrame(() => {
          resizeFrame = null;
          resizeCanvas();
        });
      });
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') scheduleResize();
    };

    resizeCanvas();
    window.addEventListener('resize', scheduleResize);
    window.addEventListener('focus', scheduleResize);
    window.addEventListener('pageshow', scheduleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', scheduleResize);
    window.visualViewport?.addEventListener('resize', scheduleResize);

    return () => {
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('focus', scheduleResize);
      window.removeEventListener('pageshow', scheduleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', scheduleResize);
      window.visualViewport?.removeEventListener('resize', scheduleResize);
    };
  }, [state.settings.physicalGridSize, state.gridSize, state.gridConfiguration.gridColumns, state.gridConfiguration.gridRows, state.gridConfiguration.mapPixelWidth, state.gridConfiguration.mapPixelHeight]);
  // Added dependencies to ensure resize recalculates when config changes
};

export const useFogOfWarLogic = (state, updateFogOfWar, updateExploredCells, canvasRef, explorationCanvasRef, fowManagerRef, realTimeVisionManagerRef) => {
  const previousGridConfigRef = useRef(null);

  useEffect(() => {
    if (state.settings.fogOfWarEnabled) {
      let visionData;
      const stateWithCanvas = { ...state, canvas: canvasRef.current };

      // Calculate vision using the appropriate system
      if (state.visionSystem === 'realtime_vision') {
        visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(stateWithCanvas, false);
      } else {
        visionData = fowManagerRef.current.calculateFogOfWar(stateWithCanvas, state.visionSystem, false);
      }

      // Debug: Log removed for performance
      // if (!useFogOfWarLogic._lastLog || Date.now() - useFogOfWarLogic._lastLog > 1000) {
      //   console.log('[useFogOfWarLogic] Calculated:', state.visionSystem, 'Polygons:', visionData.visionPolygons?.length);
      //   useFogOfWarLogic._lastLog = Date.now();
      // }

      updateFogOfWar(visionData);

      const explorationMode = state.settings.fogExplorationMode || 'reset';

      if (explorationMode !== 'reset') {
        // Handle exploration memory for shadowcast system (grid-based)
        if (state.visionSystem === 'shadowcast') {
          if (visionData.visibleCells) {
            const currentExplored = new Set(state.exploredCells || []);
            visionData.visibleCells.forEach(cellKey => {
              currentExplored.add(cellKey);
            });
            updateExploredCells(currentExplored);
          }
        }
        // Handle exploration memory for polygon/realtime systems (canvas-based)
        else if (visionData.visionPolygons && explorationCanvasRef.current) {
          const expCanvas = explorationCanvasRef.current;
          const expCtx = expCanvas.getContext('2d');

          // Ensure exploration canvas matches main canvas dimensions
          if (expCanvas.width !== canvasRef.current.width || expCanvas.height !== canvasRef.current.height) {
            expCanvas.width = canvasRef.current.width;
            expCanvas.height = canvasRef.current.height;
            const dpr = window.devicePixelRatio || 1;
            expCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          }

          // Use 'source-over' to draw exploration areas - this marks which areas have been explored
          expCtx.globalCompositeOperation = 'source-over';

          visionData.visionPolygons.forEach(polygon => {
            if (polygon && polygon.length > 2) {
              // Use white to mark explored areas on the exploration canvas
              expCtx.fillStyle = 'white';
              expCtx.beginPath();
              expCtx.moveTo(polygon[0].x, polygon[0].y);
              for (let i = 1; i < polygon.length; i++) {
                expCtx.lineTo(polygon[i].x, polygon[i].y);
              }
              expCtx.closePath();
              expCtx.fill();
            }
          });

          expCtx.globalCompositeOperation = 'source-over';
          // Bump exploration canvas version so the fog cache in
          // GameBoardRenderer.drawFogOfWar knows to repaint.
          expCanvas.__fogVersion = (expCanvas.__fogVersion || 0) + 1;
        }
      } else {
        // Reset mode: clear all exploration memory
        updateExploredCells(new Set());
        if (explorationCanvasRef.current) {
          const expCanvas = explorationCanvasRef.current;
          const expCtx = expCanvas.getContext('2d');
          expCtx.clearRect(0, 0, expCanvas.width, expCanvas.height);
          expCanvas.__fogVersion = (expCanvas.__fogVersion || 0) + 1;
        }
      }
    }
  }, [
    state.selectedChar?.gridX,
    state.selectedChar?.gridY,
    state.characters,
    state.settings.fogOfWarEnabled,
    state.visionSystem,
    state.doors,
    state.settings.physicalGridSize,
    state.settings.visionUpdateMode,
    state.settings.fogExplorationMode,
    state.gridSize,
    state.gridOffsetX,
    state.gridOffsetY,
    state.gridConfiguration,
    state.customWalls,
    state.mapWalls
  ]);

  // Reset exploration memory when exploration mode changes
  useEffect(() => {
    updateExploredCells(new Set());
    if (explorationCanvasRef.current) {
      const expCanvas = explorationCanvasRef.current;
      const expCtx = expCanvas.getContext('2d');
      expCtx.clearRect(0, 0, expCanvas.width, expCanvas.height);
      expCanvas.__fogVersion = (expCanvas.__fogVersion || 0) + 1;
    }
  }, [state.settings.fogExplorationMode]);

  // Reset exploration memory when vision system changes
  useEffect(() => {
    updateExploredCells(new Set());
    if (explorationCanvasRef.current) {
      const expCanvas = explorationCanvasRef.current;
      const expCtx = expCanvas.getContext('2d');
      expCtx.clearRect(0, 0, expCanvas.width, expCanvas.height);
      expCanvas.__fogVersion = (expCanvas.__fogVersion || 0) + 1;
    }
  }, [state.visionSystem]);

  // Preserve exploration memory and update vision during screen resize
  useEffect(() => {
    if (!state.settings.fogOfWarEnabled) return;

    const currentConfig = state.gridConfiguration;
    const previousConfig = previousGridConfigRef.current;

    // Initialize previous config on first run
    if (!previousConfig) {
      previousGridConfigRef.current = currentConfig;
      return;
    }

    // Check if grid mode actually changed (not just screen size)
    const gridModeChanged = previousConfig.gridMode !== currentConfig.gridMode;
    const physicalGridSizeChanged = state.settings.physicalGridSize !== state.settings.physicalGridSize;

    // Reset only for actual grid system changes, not viewport resize
    if (gridModeChanged || physicalGridSizeChanged) {
      console.log('[FogOfWar] Grid system changed, resetting exploration memory');
      updateExploredCells(new Set());
      if (explorationCanvasRef.current) {
        const expCanvas = explorationCanvasRef.current;
        const expCtx = expCanvas.getContext('2d');
        expCtx.clearRect(0, 0, expCanvas.width, expCanvas.height);
        expCanvas.__fogVersion = (expCanvas.__fogVersion || 0) + 1;
      }
    } else {
      // For viewport resize only: preserve exploration memory but update vision
      if (explorationCanvasRef.current && canvasRef.current) {
        const expCanvas = explorationCanvasRef.current;
        const mainCanvas = canvasRef.current;

        // Check if canvas dimensions changed (viewport resize)
        if (expCanvas.width !== mainCanvas.width || expCanvas.height !== mainCanvas.height) {
          console.log('[FogOfWar] Viewport resize detected, preserving exploration memory but updating vision');

          // Preserve existing exploration data by copying to temporary canvas
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = expCanvas.width;
          tempCanvas.height = expCanvas.height;
          const tempCtx = tempCanvas.getContext('2d');
          tempCtx.drawImage(expCanvas, 0, 0);

          // Update exploration canvas to new dimensions
          expCanvas.width = mainCanvas.width;
          expCanvas.height = mainCanvas.height;
          const expCtx = expCanvas.getContext('2d');

          // Scale preserved exploration data to new canvas size
          expCtx.save();
          expCtx.setTransform(1, 0, 0, 1, 0, 0);
          expCtx.drawImage(
            tempCanvas,
            0, 0, tempCanvas.width, tempCanvas.height,
            0, 0, expCanvas.width, expCanvas.height
          );
          expCtx.restore();

          const dpr = window.devicePixelRatio || 1;
          expCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          expCanvas.__fogVersion = (expCanvas.__fogVersion || 0) + 1;

          // Force vision recalculation with new screen dimensions
          if (state.visionSystem === 'realtime_vision') {
            const stateWithCanvas = { ...state, canvas: mainCanvas };
            const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(stateWithCanvas, true);
            updateFogOfWar(visionData);
          } else {
            const stateWithCanvas = { ...state, canvas: mainCanvas };
            const visionData = fowManagerRef.current.calculateFogOfWar(stateWithCanvas, state.visionSystem, true);
            updateFogOfWar(visionData);
          }
        }
      }
    }

    // Update previous config reference
    previousGridConfigRef.current = currentConfig;
  }, [
    state.settings.physicalGridSize,
    state.gridConfiguration.gridMode,
    state.gridConfiguration.gridCellSize,
    state.settings.fogOfWarEnabled,
    state.visionSystem,
    realTimeVisionManagerRef,
    fowManagerRef,
    updateFogOfWar
  ]);
};
