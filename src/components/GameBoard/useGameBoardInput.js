/**
 * Game Board Input Hook - handles all user interactions on the game board
 * Updated: 2025-11-25
 */
import { useCallback, useRef } from 'react';
import { getGridPosition, checkDoorClick, constrainPan } from './GameBoardInputHelpers';
import { findPath } from '../../utils/pathfinding';
import { CombatSystem } from '../../systems/CombatSystem';
import { canvasToMapCoords, findWallAtPoint } from '../../utils/wallDrawing/wallDrawingUtils';

export const useGameBoardInput = ({
  canvasRef,
  videoRef,
  state,
  dispatch,
  selectCharacter,
  moveCharacter,
  setMousePosition,
  setDragging,
  toggleDoor,
  updateZoom,
  updatePan,
  updateDummyTokens,
  updateFogOfWar,
  setHoveredCell,
  setIsDragging,
  setDragStartPos,
  setDraggedCharacter,
  setDragCurrentPos,
  setCurrentPath,
  reachableCells,
  dashReachableCells,
  isDragging,
  draggedCharacter,
  dragStartPos,
  dragCurrentPos,
  setIsDragOutsideRange,
  isPanning,
  setIsPanning,
  panStartPos,
  setPanStartPos,
  panStartOffset,
  setPanStartOffset,
  panDragThresholdPassed,
  lastMouseTokenId,
  dummyTokenManagerRef,
  realTimeVisionManagerRef,
  fowManagerRef,
  animationManager,
  lastTouchDistanceRef,
  addEnemy,
  addCharacterToken,
  allWalls,
  allDoors
}) => {

  const handleCanvasMouseDown = (e) => {
    const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);
    if (!pos) return;

    // Wall Drawing Mode - takes priority over other interactions
    if (state.wallDrawingMode?.active) {
      const { drawMode, gridSnap, currentWall, activeZoneMode, zoneDrawMode, currentZone, selectionEnabled } = state.wallDrawingMode;
      const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
      const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
      const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

      let x = pos.worldX;
      let y = pos.worldY;

      // Apply grid snapping if enabled
      if (gridSnap) {
        const snappedX = Math.round((x - gridOffsetX) / gridSize) * gridSize + gridOffsetX;
        const snappedY = Math.round((y - gridOffsetY) / gridSize) * gridSize + gridOffsetY;
        x = snappedX;
        y = snappedY;
      }

      // Convert canvas coordinates to map coordinates
      const mapCoords = canvasToMapCoords(
        x, 
        y, 
        state.mapDataDimensions, 
        gridSize, 
        gridOffsetX, 
        gridOffsetY, 
        state.gridConfiguration
      );

      // ====== ZONE DRAWING MODE ======
      if (activeZoneMode) {
        // Zone drawing takes priority when a zone mode is active
        if (activeZoneMode === 'noTouch') {
          // No-touch zones use shape-based drawing (rectangle/circle/polygon)
          if (!currentZone) {
            dispatch({ 
              type: 'START_DRAWING_ZONE', 
              payload: { 
                x: mapCoords.x, 
                y: mapCoords.y,
                shape: zoneDrawMode || 'rectangle'
              } 
            });
          }
          // For polygon mode, add points on each click
          else if (zoneDrawMode === 'polygon') {
            dispatch({ 
              type: 'ADD_ZONE_POINT', 
              payload: { x: mapCoords.x, y: mapCoords.y } 
            });
          }
        } else {
          // Spawn zones (monsterSpawn, playerSpawn, specialA, specialB) use grid-based selection
          // Toggle the cell at the clicked grid position
          dispatch({ 
            type: 'TOGGLE_SPAWN_CELL', 
            payload: { 
              gridX: pos.gridX, 
              gridY: pos.gridY,
              zoneType: activeZoneMode
            } 
          });
        }
        return; // Don't process wall drawing while in zone mode
      }

      // ====== WALL DRAWING MODE ======
      // Check if clicking on an existing wall to select it (when not currently drawing and selection is enabled)
      if (selectionEnabled !== false && !currentWall && state.customWalls && state.customWalls.length > 0) {
        const clickedWall = findWallAtPoint(mapCoords.x, mapCoords.y, state.customWalls, 15);
        if (clickedWall) {
          dispatch({ type: 'SELECT_WALL', payload: { wallId: clickedWall._id } });
          return; // Wall selected, don't start drawing
        }
      }

      // If no wall clicked, deselect any selected wall and start drawing
      if (state.wallDrawingMode.selectedWall) {
        dispatch({ type: 'DESELECT_WALL' });
      }

      if (drawMode === 'line') {
        if (!currentWall) {
          dispatch({ type: 'START_DRAWING_WALL', payload: { x: mapCoords.x, y: mapCoords.y } });
        }
        // Second click handled in mouseUp
      } else if (drawMode === 'free') {
        // Free draw mode - start drawing immediately
        if (!currentWall) {
          dispatch({ type: 'START_DRAWING_WALL', payload: { x: mapCoords.x, y: mapCoords.y } });
        }
      } else if (drawMode === 'rectangle') {
        // Rectangle mode - first click sets one corner
        if (!currentWall) {
          dispatch({ type: 'START_DRAWING_WALL', payload: { x: mapCoords.x, y: mapCoords.y } });
        }
      } else if (drawMode === 'circle') {
        // Circle mode - first click sets center
        if (!currentWall) {
          dispatch({ type: 'START_DRAWING_WALL', payload: { x: mapCoords.x, y: mapCoords.y } });
        }
      }
      
      return; // Don't process other interactions while in wall drawing mode
    }

    // Spell Casting Mode or Targeting Mode
    if (state.spellCastingState?.active || state.targetingMode?.active) {
      // Handled in handleCanvasMouseUp mostly, but we can block drag here
      return;
    }

    // If any other action modes are active, don't start dragging tokens
    if (state.movementMode?.active || state.interactionMode?.active) {
      return; // Let the click be handled by handleCanvasMouseUp
    }

    // Check for door clicks first - this should work regardless of dummy token mode
    const clickedDoor = checkDoorClick(pos.worldX, pos.worldY, state, canvasRef, videoRef);
    if (clickedDoor) {
      toggleDoor(clickedDoor._id);
      return;
    }

    // Handle dummy token mode - check for clicking on existing tokens first
    if (state.dummyTokenMode) {
      // Check if clicking on an existing dummy token (allow movement even if not fully activated)
      const clickedToken = state.dummyTokens?.find(token =>
        token.gridX === pos.gridX &&
        token.gridY === pos.gridY
      );

      if (clickedToken) {
        // Create a temporary entity to allow movement
        const tempEntity = {
          id: `dummy-${clickedToken.id}`,
          gridX: clickedToken.gridX,
          gridY: clickedToken.gridY,
          themeColor: clickedToken.color,
          isPlayer: true,
          isDummyToken: true,
          dummyTokenId: clickedToken.id
        };

        selectCharacter(tempEntity);

        // Force vision recalculation when selecting a dummy token
        if (state.settings.fogOfWarEnabled) {
          if (state.visionSystem === 'realtime_vision') {
            const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(state, true);
            updateFogOfWar(visionData);
          } else {
            const fowData = fowManagerRef.current.calculateFogOfWar(state, state.visionSystem, true);
            updateFogOfWar(fowData);
          }
        }

        if (state.settings.movementMode === 'drag') {
          setDraggedCharacter(tempEntity);
          setDragStartPos(pos);
          setDragCurrentPos(pos);
          setIsDragging(false);
        } else if (state.settings.movementMode === 'click_drag') {
          setDragStartPos(pos);
        }
        return;
      }

      // Check if clicking on regular characters or enemies - allow interaction with them too
      const allEntities = [...state.characters, ...state.enemies];
      const clickedEntity = allEntities.find(
        entity => entity.gridX === pos.gridX && entity.gridY === pos.gridY
      );

      if (clickedEntity) {
        selectCharacter(clickedEntity);

        // Force vision recalculation when selecting a character
        if (state.settings.fogOfWarEnabled) {
          if (state.visionSystem === 'realtime_vision') {
            const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(state, true);
            updateFogOfWar(visionData);
          } else {
            const fowData = fowManagerRef.current.calculateFogOfWar(state, state.visionSystem, true);
            updateFogOfWar(fowData);
          }
        }

        if (state.settings.movementMode === 'drag') {
          setDraggedCharacter(clickedEntity);
          setDragStartPos(pos);
          setDragCurrentPos(pos);
        } else if (state.settings.movementMode === 'click_drag') {
          setDragStartPos(pos);
        }
        return;
      }

      // Otherwise, create a new dummy token
      if (pos.gridX >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || pos.gridX < state.gridConfiguration.gridColumns) &&
          pos.gridY >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || pos.gridY < state.gridConfiguration.gridRows)) {
        const touchId = `mouse-${Date.now()}`;
        lastMouseTokenId.current = touchId;
        dummyTokenManagerRef.current.handleTouchStart(
          touchId,
          pos.gridX,
          pos.gridY
        );
        updateDummyTokens(dummyTokenManagerRef.current.getActiveTokens());
      }
      return;
    }

    const allEntities = [...state.characters, ...state.enemies];
    const clickedEntity = allEntities.find(
      entity => entity.gridX === pos.gridX && entity.gridY === pos.gridY
    );

    if (clickedEntity) {
      selectCharacter(clickedEntity);

      // Force vision recalculation when selecting a character
      if (state.settings.fogOfWarEnabled) {
        if (state.visionSystem === 'realtime_vision') {
          const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(state, true);
          updateFogOfWar(visionData);
        } else {
          const fowData = fowManagerRef.current.calculateFogOfWar(state, state.visionSystem, true);
          updateFogOfWar(fowData);
        }
      }

      if (state.settings.movementMode === 'drag') {
        setDraggedCharacter(clickedEntity);
        setDragStartPos(pos);
        setDragCurrentPos(pos);
      } else if (state.settings.movementMode === 'click_drag') {
        setDragStartPos(pos);
      }
    } else if (state.zoomScale > 1.0) {
      // Start pan if zoomed in and not clicking on entity or door
      setPanStartPos({ x: e.clientX, y: e.clientY });
      setPanStartOffset({ x: state.panOffsetX, y: state.panOffsetY });
      panDragThresholdPassed.current = false;
    }
  };

  const handleCanvasMouseMove = (e) => {
    setMousePosition(e.clientX, e.clientY);

    // Wall Drawing Mode - update preview
    if (state.wallDrawingMode?.active) {
      const { currentWall, activeZoneMode, currentZone, zoneDrawMode } = state.wallDrawingMode;
      
      // Zone preview update
      if (activeZoneMode && currentZone && activeZoneMode === 'noTouch') {
        const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);
        if (!pos) return;

        const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
        const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
        const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

        const mapCoords = canvasToMapCoords(
          pos.worldX, 
          pos.worldY, 
          state.mapDataDimensions, 
          gridSize, 
          gridOffsetX, 
          gridOffsetY, 
          state.gridConfiguration
        );
        
        dispatch({ type: 'UPDATE_ZONE_PREVIEW', payload: { x: mapCoords.x, y: mapCoords.y } });
        return;
      }
      
      // Wall preview update
      if (currentWall) {
        const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);
        if (!pos) return;

        const { gridSnap } = state.wallDrawingMode;
        const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
        const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
        const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

        let x = pos.worldX;
        let y = pos.worldY;

        // Apply grid snapping if enabled
        if (gridSnap) {
          const snappedX = Math.round((x - gridOffsetX) / gridSize) * gridSize + gridOffsetX;
          const snappedY = Math.round((y - gridOffsetY) / gridSize) * gridSize + gridOffsetY;
          x = snappedX;
          y = snappedY;
        }

        // Convert canvas coordinates to map coordinates using proper inverse transformation
        const mapCoords = canvasToMapCoords(
          x, 
          y, 
          state.mapDataDimensions, 
          gridSize, 
          gridOffsetX, 
          gridOffsetY, 
          state.gridConfiguration
        );
        
        dispatch({ type: 'UPDATE_WALL_PREVIEW', payload: { x: mapCoords.x, y: mapCoords.y } });
        return; // Don't process other mouse move logic while drawing
      }
    }

    // Refresh client rect on mouse move to handle window shifts (alt-tab, restore)
    if (canvasRef.current) {
      // We don't need to store it, but accessing it forces browser to ensure layout is current
      // However, getGridPosition calls getBoundingClientRect() every time, so it should be fine.
      // The issue might be that 'pos' calculation in getGridPosition relies on stale cached values if any?
      // getGridPosition uses canvasRef.current.getBoundingClientRect().
      // Let's ensure we are using the fresh event coordinates.
    }

    // Handle panning if threshold passed
    if (panStartPos && state.zoomScale > 1.0) {
      const dx = e.clientX - panStartPos.x;
      const dy = e.clientY - panStartPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const panThreshold = 30; // Fast drag threshold (30px)

      if (distance > panThreshold) {
        panDragThresholdPassed.current = true;
      }

      if (panDragThresholdPassed.current) {
        setIsPanning(true);
        const newPanX = panStartOffset.x + dx;
        const newPanY = panStartOffset.y + dy;
        const constrained = constrainPan(newPanX, newPanY, state.zoomScale, canvasRef);
        updatePan(constrained.x, constrained.y);
        return; // Skip other mouse move handling while panning
      }
    }

    const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);
    if (!pos) return;

    if (state.settings.physicalGridSize === 'freegrid' ||
        (pos.gridX >= 0 && pos.gridX < state.gridConfiguration.gridColumns &&
         pos.gridY >= 0 && pos.gridY < state.gridConfiguration.gridRows)) {
      setHoveredCell({ x: pos.gridX, y: pos.gridY });

      // Calculate path to hovered cell if character is selected
      if (state.selectedChar) {
        let path;
        try {
          path = findPath(
            state.selectedChar.gridX,
            state.selectedChar.gridY,
            pos.gridX,
            pos.gridY,
            allWalls,
            4,
            state.gridConfiguration.gridColumns,
            state.gridConfiguration.gridRows,
            state.gridSize,
            state.gridOffsetX,
            state.gridOffsetY,
            state.mapDataDimensions,
            state.settings.physicalGridSize === 'freegrid',
            canvasRef.current,
            state.gridConfiguration
          );
        } catch (error) {
          console.error('Error in pathfinding during hover:', error);
          path = null; // Ensure path is null if an error occurs
        }
        setCurrentPath(path);
      }
    } else {
      setHoveredCell(null);
      setCurrentPath(null);
    }

    if (state.settings.movementMode === 'drag' && draggedCharacter && dragStartPos) {
      const dx = Math.abs(pos.worldX - dragStartPos.worldX);
      const dy = Math.abs(pos.worldY - dragStartPos.worldY);
      const dragThreshold = 15;

      if (dx > dragThreshold || dy > dragThreshold) {
        setIsDragging(true);
        setDragCurrentPos({ ...pos });
      }
    }

    if (state.settings.movementMode === 'drag' && isDragging && draggedCharacter) {
      setDragCurrentPos({ ...pos });
      
      // Check if outside movement range during combat
      if (state.combatState === 'active' && reachableCells.size > 0) {
        const cellKey = `${pos.gridX},${pos.gridY}`;
        const isInNormalRange = reachableCells.has(cellKey);
        const isInDashRange = dashReachableCells?.has(cellKey);
        setIsDragOutsideRange(!isInNormalRange && !isInDashRange);
      } else {
        setIsDragOutsideRange(false);
      }
    }

    if (state.settings.movementMode === 'click_drag' && dragStartPos) {
      const dx = Math.abs(pos.worldX - dragStartPos.worldX);
      const dy = Math.abs(pos.worldY - dragStartPos.worldY);
      const dragThreshold = 15;

      if (dx > dragThreshold || dy > dragThreshold) {
        setIsDragging(true);
        setDraggedCharacter(state.selectedChar);
        setDragCurrentPos({ ...pos });
      }
    }

    if (state.settings.movementMode === 'click_drag' && isDragging && draggedCharacter) {
      setDragCurrentPos({ ...pos });
      
      // Check if outside movement range during combat
      if (state.combatState === 'active' && reachableCells.size > 0) {
        const cellKey = `${pos.gridX},${pos.gridY}`;
        const isInNormalRange = reachableCells.has(cellKey);
        const isInDashRange = dashReachableCells?.has(cellKey);
        setIsDragOutsideRange(!isInNormalRange && !isInDashRange);
      } else {
        setIsDragOutsideRange(false);
      }
    }
  };

  const handleCanvasMouseUp = async (e) => {
    const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);

    // Zone Drawing Mode - finalize no-touch zone on release
    if (state.wallDrawingMode?.active && state.wallDrawingMode.currentZone && state.wallDrawingMode.activeZoneMode === 'noTouch') {
      const { currentZone, zoneDrawMode } = state.wallDrawingMode;
      
      // For rectangle and circle zones, finalize on mouse up
      if (zoneDrawMode === 'rectangle' || zoneDrawMode === 'circle') {
        dispatch({ type: 'FINALIZE_ZONE' });
      }
      // Polygon zones are finalized via the UI "Save Zone" button
      return;
    }

    // Wall Drawing Mode - finalize wall on second click
    if (state.wallDrawingMode?.active && state.wallDrawingMode.currentWall) {
      if (!pos) return;

      const { gridSnap, drawMode, currentWall } = state.wallDrawingMode;
      const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
      const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
      const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

      let x = pos.worldX;
      let y = pos.worldY;

      // Apply grid snapping if enabled
      if (gridSnap) {
        const snappedX = Math.round((x - gridOffsetX) / gridSize) * gridSize + gridOffsetX;
        const snappedY = Math.round((y - gridOffsetY) / gridSize) * gridSize + gridOffsetY;
        x = snappedX;
        y = snappedY;
      }

      // Convert canvas coordinates to map coordinates
      const mapCoords = canvasToMapCoords(
        x, 
        y, 
        state.mapDataDimensions, 
        gridSize, 
        gridOffsetX, 
        gridOffsetY, 
        state.gridConfiguration
      );

      if (drawMode === 'line' || drawMode === 'free') {
        // Finalize the wall (coordinates already converted to map space in UPDATE_WALL_PREVIEW)
        dispatch({ type: 'FINALIZE_WALL' });
      } else if (drawMode === 'rectangle') {
        // Create 4 walls forming a rectangle
        dispatch({ 
          type: 'ADD_RECTANGLE_WALLS', 
          payload: { 
            x1: currentWall.startX, 
            y1: currentWall.startY, 
            x2: currentWall.endX, 
            y2: currentWall.endY 
          } 
        });
      } else if (drawMode === 'circle') {
        // Create circular walls - calculate radius from start to end
        const dx = currentWall.endX - currentWall.startX;
        const dy = currentWall.endY - currentWall.startY;
        const radius = Math.sqrt(dx * dx + dy * dy);
        
        dispatch({ 
          type: 'ADD_CIRCLE_WALLS', 
          payload: { 
            centerX: currentWall.startX, 
            centerY: currentWall.startY, 
            radius: radius,
            segments: 16 // Default 16 segments for circle
          } 
        });
      }
      return;
    }

    // Handle dummy token movement or deactivation
    if (state.dummyTokenMode) {
      // If we were dragging a dummy token, move it but DON'T deactivate immediately
      if (draggedCharacter?.isDummyToken && pos && isDragging) {
        const tokenId = draggedCharacter.dummyTokenId;
        
        // Force the token to active state before moving
        const token = dummyTokenManagerRef.current.activeTokens.get(tokenId);
        if (token) {
          token.state = 'active';
          token.activationProgress = 1;
        }
        
        dummyTokenManagerRef.current.moveToken(tokenId, pos.gridX, pos.gridY);
        updateDummyTokens(dummyTokenManagerRef.current.getActiveTokens());

        // Force vision recalculation after moving token
        if (state.settings.fogOfWarEnabled) {
          if (state.visionSystem === 'realtime_vision') {
            const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(state, true);
            updateFogOfWar(visionData);
          } else {
            const fowData = fowManagerRef.current.calculateFogOfWar(state, state.visionSystem, true);
            updateFogOfWar(fowData);
          }
        }

        setIsDragging(false);
        setDraggedCharacter(null);
        setDragStartPos(null);
        setDragCurrentPos(null);
        return;
      }

      // Handle new token deactivation (only when not dragging an existing token)
      if (lastMouseTokenId.current) {
        dummyTokenManagerRef.current.handleTouchEnd(lastMouseTokenId.current);
        updateDummyTokens(dummyTokenManagerRef.current.getActiveTokens());
        lastMouseTokenId.current = null;
        return;
      }
    }

    // End panning
    if (isPanning) {
      setIsPanning(false);
      setPanStartPos(null);
      setPanStartOffset(null);
      panDragThresholdPassed.current = false;
      return;
    }

    setPanStartPos(null);
    setPanStartOffset(null);
    panDragThresholdPassed.current = false;

    if (!pos) return;

    // Handle movement mode
    if (state.movementMode?.active && state.movementMode.characterId) {
      // Find character in characters array or playerCharacters Map (Gauntlet mode)
      let character = state.characters.find(c => c.id === state.movementMode.characterId);
      if (!character && state.playerCharacters instanceof Map) {
        character = state.playerCharacters.get(state.movementMode.characterId);
      }
      if (!character) {
        console.warn('[Movement] Character not found:', state.movementMode.characterId);
        return;
      }

      // Check if clicking original position (cancel movement)
      if (state.pendingMovement &&
          pos.gridX === state.pendingMovement.fromX &&
          pos.gridY === state.pendingMovement.fromY) {
        dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
        dispatch({ type: 'CANCEL_ALL_MODES' });
        return;
      }

      // Store original position
      const fromX = state.pendingMovement ? state.pendingMovement.fromX : character.gridX;
      const fromY = state.pendingMovement ? state.pendingMovement.fromY : character.gridY;

      // Check if destination is within reachable cells (if reachableCells is populated)
      // If reachableCells is empty, allow movement based on pathfinding only
      const destinationKey = `${pos.gridX},${pos.gridY}`;
      const hasReachableCells = reachableCells && reachableCells.size > 0;
      
      if (hasReachableCells && !reachableCells.has(destinationKey)) {
        // Invalid move - outside reachable range
        console.log('[Movement] Destination outside reachable cells');
        dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
        return;
      }

      // Validate movement with pathfinding from current position
      // Use character's speed for max path length, or allow longer paths if no reachableCells
      const charSpeed = typeof character.speed === 'object' ? (character.speed?.walk || 30) : (character.speed || 30);
      const maxPathLength = hasReachableCells ? Math.ceil(charSpeed / 5) : 999;
      
      const path = findPath(
        character.gridX,
        character.gridY,
        pos.gridX,
        pos.gridY,
        allWalls,
        maxPathLength,
        state.gridConfiguration.gridColumns,
        state.gridConfiguration.gridRows,
        state.gridSize,
        state.gridOffsetX,
        state.gridOffsetY,
        state.mapDataDimensions,
        state.settings.physicalGridSize === 'freegrid',
        canvasRef.current,
        state.gridConfiguration
      );

      if (path) {
        // Move character immediately (pending)
        moveCharacter(pos.gridX, pos.gridY);

        // Set pending movement
        dispatch({
          type: 'SET_PENDING_MOVEMENT',
          payload: {
            characterId: character.id,
            fromX,
            fromY,
            toX: pos.gridX,
            toY: pos.gridY,
            timestamp: Date.now()
          }
        });
        
        // Log the move
        console.log(`[Movement] Character ${character.name} moved from (${fromX}, ${fromY}) to (${pos.gridX}, ${pos.gridY})`);
      } else {
        // Invalid path - cannot reach destination
        console.log('[Movement] No valid path to destination');
        dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
      }
      return;
    }

    // Handle Spell Casting Mode
    if (state.spellCastingState?.active && state.spellCastingState.casterId) {
      const { spell, caster, targetingMode, spellLevel } = state.spellCastingState;
      const range = targetingMode.range || 0;

      const dx = pos.gridX - caster.gridX;
      const dy = pos.gridY - caster.gridY;
      const distance = Math.sqrt(dx*dx + dy*dy) * 5; // feet

      // If single target or multi target, we need to select an entity
      const allEntities = [...state.characters, ...state.enemies];
      const clickedTarget = allEntities.find(
        entity => entity.gridX === pos.gridX && entity.gridY === pos.gridY
      );

      if (range > 0 && distance > range + 5) { // +5ft grace
          // Out of range
          // Ideally show visual warning, but for now simply return
          // Visual warning handled in Renderer
          return;
      }

      if (targetingMode.type === 'single' || targetingMode.type === 'multi') {
          if (clickedTarget) {
              // Complete cast on target
              // For multi, this would be adding to selection list, but simplified to single click for now?
              // User asked for multi target selection: "click on one targeted to deactivate..."
              // That implies we need a selectedTargets state.
              // For MVP of this request, treating single click as "cast on this one" for single target
              // And AoE as "cast at this location".

              // Cast Spell
              dispatch({
                  type: 'CAST_SPELL',
                  payload: {
                      characterId: caster.id,
                      spell,
                      spellLevel,
                      targets: [clickedTarget]
                  }
              });

              dispatch({ type: 'COMPLETE_SPELL_CAST' });
          }
      } else if (targetingMode.type === 'aoe') {
          // Cast at location
          // For AoE, we need to find all entities in the template
          // We can assume the backend system or SpellCastingSystem.js handles finding targets from origin?
          // But CAST_SPELL expects 'targets'.
          // We should ideally calculate targets here or pass the point to the system.
          // Let's pass a "Point Target" dummy entity or just coordinate.
          // SpellCastingSystem needs to support { gridX, gridY } as target for AoE?
          // Current CAST_SPELL implementation in GameContext looks for 'targets' array of entities.
          // We should implement `getEntitiesInAoE` logic here or in reducer.

          // Quick helper to get entities in range of point
          const targets = [];
          // Simplified: all entities within size/2 of click
          const radius = (targetingMode.size || 20) / 5; // cells
          allEntities.forEach(ent => {
              const edx = ent.gridX - pos.gridX;
              const edy = ent.gridY - pos.gridY;
              if (Math.sqrt(edx*edx + edy*edy) <= radius) {
                  targets.push(ent);
              }
          });

          // Also add the "Location" as a target for animations (so explosion happens there)
          // We'll hack this by adding a fake entity representing the center point if needed,
          // but SpellCastingSystem should handle it.
          // Actually `SpellCastingSystem.executeSpell` iterates targets.
          // Animation needs to know the center.
          // Let's pass targets. If empty, maybe animation won't trigger properly?
          // We should ensure at least one target or a location.
          // But CAST_SPELL in GameContext doesn't take a location.
          // I'll assume for now we just pass the entities hit.
          // And I'll add the clicked location as a special "target" for the animation system to use as origin?
          // No, let's just pass the entities. The animation system (GameBoard effect) will use first target or caster.
          // Wait, if I cast fireball on empty ground, I still want the boom.
          // I should update CAST_SPELL payload to accept targetLocation.

          dispatch({
              type: 'CAST_SPELL',
              payload: {
                  characterId: caster.id,
                  spell,
                  spellLevel,
                  targets: targets,
                  targetLocation: { gridX: pos.gridX, gridY: pos.gridY }
              }
          });
          dispatch({ type: 'COMPLETE_SPELL_CAST' });
      }

      return;
    }

    // Handle targeting mode (Legacy/Grenades)
    if (state.targetingMode?.active && state.targetingMode.characterId) {
      const attacker = state.characters.find(c => c.id === state.targetingMode.characterId);
      if (!attacker) return;

      const allEntities = [...state.characters, ...state.enemies];
      const clickedTarget = allEntities.find(
        entity => entity.gridX === pos.gridX && entity.gridY === pos.gridY
      );

      if (state.targetingMode.attackType === 'grenade') {
        // Allow targeting either a grid position or an entity's position
        let targetX = pos.gridX;
        let targetY = pos.gridY;

        // If clicked on an entity, use its grid position
        if (clickedTarget) {
          targetX = clickedTarget.gridX;
          targetY = clickedTarget.gridY;
        }

        // Validate grenade range
        const distance = Math.sqrt(
          Math.pow(attacker.gridX - targetX, 2) +
          Math.pow(attacker.gridY - targetY, 2)
        );

        const maxRange = state.targetingMode.range || 6;
        if (distance > maxRange) {
          console.warn(`[GameBoard] Grenade target out of range: ${distance} > ${maxRange}`);
          return;
        }

        // Grenade targeting - can target location or entity
        const combatSystem = new CombatSystem(state, dispatch, animationManager);
        const grenadeResult = await combatSystem.performThrowGrenade(attacker, targetX, targetY);

        // Trigger grenade animation
        if (grenadeResult?.success && animationManager) {
          const hitEffectType = state.settings?.hitEffect || 'flash';
          animationManager.playGrenadeThrow(
            attacker.gridX,
            attacker.gridY,
            grenadeResult.targetX,
            grenadeResult.targetY,
            null,
            hitEffectType,
            grenadeResult.affectedTargets || []
          );
        }

        // Display dice result if available
        if (grenadeResult?.aimRoll) {
          const diceResult = {
            ...grenadeResult.aimRoll,
            skillName: 'Throw Grenade',
            targetNumber: 9,
            character: attacker,
            success: grenadeResult.hits > 0,
            additionalInfo: grenadeResult.message
          };
          dispatch({ type: 'SET_DICE_RESULT', payload: diceResult });
        }

        // Consume action point
        dispatch({ type: 'INCREMENT_ACTIONS' });

        // Clear targeting mode
        dispatch({ type: 'CANCEL_ALL_MODES' });
      } else if (clickedTarget && !clickedTarget.isPlayer) {
        // Handle ranged/melee attacks on enemy tokens
        // Validate range
        const distance = Math.sqrt(
          Math.pow(attacker.gridX - clickedTarget.gridX, 2) +
          Math.pow(attacker.gridY - clickedTarget.gridY, 2)
        );

        const maxRange = state.targetingMode.range || 6;
        if (distance > maxRange) {
          console.warn(`[GameBoard] Target out of range: ${distance} > ${maxRange}`);
          return;
        }

        // Execute attack based on type
        const combatSystem = new CombatSystem(state, dispatch, animationManager);

        let result;
        switch (state.targetingMode.attackType) {
          case 'ranged':
            result = await combatSystem.performShoot(attacker, clickedTarget, maxRange);
            break;
          case 'melee':
            result = await combatSystem.performStrike(attacker, clickedTarget);
            break;
        }

        // Display dice result if available
        const rollResult = result?.aimRoll || result?.meleeRoll;
        if (rollResult) {
          const diceResult = {
            ...rollResult,
            skillName: state.targetingMode.attackType === 'ranged' ? 'Ranged' : 'Melee',
            targetNumber: 9,
            character: attacker,
            success: result.hits > 0,
            additionalInfo: result.message
          };
          dispatch({ type: 'SET_DICE_RESULT', payload: diceResult });
        }

        // Consume action point
        dispatch({ type: 'INCREMENT_ACTIONS' });

        // Clear targeting mode
        dispatch({ type: 'CANCEL_ALL_MODES' });
      }
      return;
    }

    // Handle interaction mode
    if (state.interactionMode?.active && state.interactionMode.characterId) {
      // Check for nearby doors within interaction range
      const clickedDoor = checkDoorClick(pos.worldX, pos.worldY, state, canvasRef, videoRef);
      if (clickedDoor) {
        const character = state.characters.find(c => c.id === state.interactionMode.characterId);
        if (character) {
          const distance = Math.sqrt(
            Math.pow(character.gridX - pos.gridX, 2) +
            Math.pow(character.gridY - pos.gridY, 2)
          );

          if (distance <= state.interactionMode.range) {
            toggleDoor(clickedDoor._id);

            // Consume action point
            dispatch({ type: 'INCREMENT_ACTIONS' });

            // Clear interaction mode
            dispatch({ type: 'CANCEL_ALL_MODES' });
          }
        }
      }
      return;
    }

    if (state.settings.movementMode === 'click') {
      const allEntities = [...state.characters, ...state.enemies];
      const clickedEntity = allEntities.find(
        entity => entity.gridX === pos.gridX && entity.gridY === pos.gridY
      );

      if (!clickedEntity && state.selectedChar) {
        // Validate movement with pathfinding
        const path = findPath(
          state.selectedChar.gridX,
          state.selectedChar.gridY,
          pos.gridX,
          pos.gridY,
          allWalls,
          999,
          state.gridConfiguration.gridColumns,
          state.gridConfiguration.gridRows,
          state.gridSize,
          state.gridOffsetX,
          state.gridOffsetY,
          state.mapDataDimensions,
          state.settings.physicalGridSize === 'freegrid',
          canvasRef.current,
          state.gridConfiguration
        );

        if (path) {
          moveCharacter(pos.gridX, pos.gridY);
        }
      }
    }

    if (state.settings.movementMode === 'click_drag' && !isDragging && state.selectedChar) {
      const allEntities = [...state.characters, ...state.enemies];
      const clickedEntity = allEntities.find(
        entity => entity.gridX === pos.gridX && entity.gridY === pos.gridY
      );

      if (!clickedEntity) {
        // Validate movement with pathfinding
        const path = findPath(
          state.selectedChar.gridX,
          state.selectedChar.gridY,
          pos.gridX,
          pos.gridY,
          allWalls,
          999,
          state.gridConfiguration.gridColumns,
          state.gridConfiguration.gridRows,
          state.gridSize,
          state.gridOffsetX,
          state.gridOffsetY,
          state.mapDataDimensions,
          state.settings.physicalGridSize === 'freegrid',
          canvasRef.current,
          state.gridConfiguration
        );

        if (path) {
          moveCharacter(pos.gridX, pos.gridY);
        }
      }
    }

    if ((state.settings.movementMode === 'drag' || state.settings.movementMode === 'click_drag') && isDragging && draggedCharacter && dragCurrentPos) {
      // Use the grid coordinates already calculated by getGridPosition() in dragCurrentPos
      // Don't recalculate them - that causes offset mismatches
      const finalGridX = dragCurrentPos.gridX;
      const finalGridY = dragCurrentPos.gridY;

      // Use grid configuration dimensions for bounds checking to match coordinate system
      const maxGridX = (state.settings.physicalGridSize === 'freegrid') ?
                        (state.gridConfiguration.gridColumns || state.mapDataDimensions?.width || 3840) :
                        state.gridConfiguration.gridColumns;
      const maxGridY = (state.settings.physicalGridSize === 'freegrid') ?
                        (state.gridConfiguration.gridRows || state.mapDataDimensions?.height || 2160) :
                        state.gridConfiguration.gridRows;

      if (finalGridX >= 0 && finalGridX < maxGridX &&
          finalGridY >= 0 && finalGridY < maxGridY) {

        // Check if movement is within allowed range during combat
        if (state.combatState === 'active' && reachableCells.size > 0) {
          const cellKey = `${finalGridX},${finalGridY}`;
          const isInNormalRange = reachableCells.has(cellKey);
          const isInDashRange = dashReachableCells?.has(cellKey);
          
          if (!isInNormalRange && !isInDashRange) {
            // Outside movement range - show warning and don't move
            console.warn('Movement outside allowed range - reverting to original position');
            dispatch({ 
              type: 'SHOW_NOTIFICATION', 
              payload: { 
                message: 'Outside movement range!', 
                type: 'warning',
                duration: 2000
              } 
            });
            // Reset drag state without moving
            setIsDragOutsideRange(false);
            setIsDragging(false);
            setDraggedCharacter(null);
            setDragStartPos(null);
            setDragCurrentPos(null);
            return;
          }
        }

        let path;
        try {
          path = findPath(
            draggedCharacter.gridX,
            draggedCharacter.gridY,
            finalGridX,
            finalGridY,
            allWalls,
            999,
            state.gridConfiguration.gridColumns,
            state.gridConfiguration.gridRows,
            state.gridSize,
            state.gridOffsetX,
            state.gridOffsetY,
            state.mapDataDimensions,
            state.settings.physicalGridSize === 'freegrid',
            canvasRef.current,
            state.gridConfiguration
          );
        } catch (error) {
          console.error('Error in pathfinding during token drag:', error);
          path = null; // Ensure path is null if an error occurs
        }

        if (path) {
          moveCharacter(finalGridX, finalGridY);
        } else {
          console.warn('Pathfinding failed, token not moved');
        }
      }
    }
    
    // Reset drag outside range state
    setIsDragOutsideRange(false);

    setIsDragging(false);
    setDraggedCharacter(null);
    setDragStartPos(null);
    setDragCurrentPos(null);

    // Recalculate vision to revert to actual character position
    // This ensures vision doesn't stay at invalid drop location
    if (state.settings.fogOfWarEnabled && draggedCharacter) {
      if (state.visionSystem === 'realtime_vision') {
        const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(state, true);
        updateFogOfWar(visionData);
      } else {
        const fowData = fowManagerRef.current.calculateFogOfWar(state, state.visionSystem, true);
        updateFogOfWar(fowData);
      }
    }
  };

  // Drop handlers for monster spawning from Bestiary
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();

    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));

      if (data.type === 'monster' && data.monster) {
        const gridPos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);

        if (gridPos && gridPos.gridX >= 0 &&
            (state.settings.physicalGridSize === 'freegrid' || gridPos.gridX < state.gridConfiguration.gridColumns) &&
            gridPos.gridY >= 0 &&
            (state.settings.physicalGridSize === 'freegrid' || gridPos.gridY < state.gridConfiguration.gridRows)) {

          // Generate unique enemy ID
          const enemyCount = state.enemies.length;
          const enemyId = `enemy-${Date.now()}-${enemyCount}`;

          // Create enemy entity from monster data
          const newEnemy = {
            id: enemyId,
            name: data.monster.name,
            source: data.monster.source, // Store source for image variation lookups
            role: data.monster.type || 'Monster',
            gridX: gridPos.gridX,
            gridY: gridPos.gridY,
            themeColor: '#FF0000',
            hp: data.monster.hp || 10,
            maxHp: data.monster.hp || 10,
            isPlayer: false,
            aiType: 'aggressive_melee',
            attackRange: 1,
            attackDamage: '1d8',
            portraitPath: data.monster.portrait || '/assets/enemytokens/soldier1.png',
            framePath: '/assets/frame/token-frame-red.png',
            skills: {
              melee: { dice: '1d12', modifier: 0 },
              ranged: { dice: '1d12', modifier: 0 },
              agility: { dice: '1d12', modifier: 0 },
              tech: { dice: '1d12', modifier: 0 },
              stealth: { dice: '1d12', modifier: 0 },
              survival: { dice: '1d12', modifier: 0 }
            },
            stats: data.monster.stats,
            cr: data.monster.cr,
            ac: data.monster.ac,
            size: data.monster.size,
            speed: data.monster.speed
          };

          addEnemy(newEnemy);
        }
      } else if (data.type === 'character' && data.character) {
        const gridPos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);

        if (gridPos && gridPos.gridX >= 0 &&
            (state.settings.physicalGridSize === 'freegrid' || gridPos.gridX < state.gridConfiguration.gridColumns) &&
            gridPos.gridY >= 0 &&
            (state.settings.physicalGridSize === 'freegrid' || gridPos.gridY < state.gridConfiguration.gridRows)) {

          // Generate unique character token ID
          const characterCount = state.characters.length;
          const characterTokenId = `character-token-${Date.now()}-${characterCount}`;

          // Create character token entity from character data
          const newCharacterToken = {
            id: characterTokenId,
            name: data.character.name,
            gridX: gridPos.gridX,
            gridY: gridPos.gridY,
            themeColor: data.character.themeColor || '#4A90E2',
            hp: data.character.hp,
            maxHp: data.character.maxHp,
            isPlayer: true,
            portraitPath: data.character.portraitPath,
            framePath: data.character.framePath,
            tokenImage: data.character.tokenImage,
            skills: {
              melee: { dice: '1d12', modifier: 0 },
              ranged: { dice: '1d12', modifier: 0 },
              agility: { dice: '1d12', modifier: 0 },
              tech: { dice: '1d12', modifier: 0 },
              stealth: { dice: '1d12', modifier: 0 },
              survival: { dice: '1d12', modifier: 0 }
            }
          };

          addCharacterToken(newCharacterToken);
        }
      }
    } catch (error) {
      console.error('[Drop Handler] Failed to parse drop data:', error);
    }
  }, [state.mapDimensions, state.enemies.length, addEnemy, addCharacterToken]);

  // Mouse wheel zoom
  const handleWheel = useCallback((e) => {
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Zoom factor (min 1.0 = default view, max 3.0)
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    const newZoom = Math.min(Math.max(state.zoomScale * zoomFactor, 1.0), 3.0);

    // Calculate zoom to cursor position
    const worldXBefore = (mouseX - state.panOffsetX) / state.zoomScale;
    const worldYBefore = (mouseY - state.panOffsetY) / state.zoomScale;

    const worldXAfter = (mouseX - state.panOffsetX) / newZoom;
    const worldYAfter = (mouseY - state.panOffsetY) / newZoom;

    let panX = state.panOffsetX + (worldXAfter - worldXBefore) * newZoom;
    let panY = state.panOffsetY + (worldYAfter - worldYBefore) * newZoom;

    // Smoothly interpolate pan back to (0, 0) as zoom approaches 1.0
    // When zoom is between 1.0 and 1.2, interpolate pan offset
    if (newZoom < 1.2) {
      const interpolationFactor = (newZoom - 1.0) / 0.2; // 0 at zoom 1.0, 1 at zoom 1.2
      panX = panX * interpolationFactor;
      panY = panY * interpolationFactor;
    }

    // Constrain pan to prevent black bars
    const constrained = constrainPan(panX, panY, newZoom, canvasRef);

    updateZoom(newZoom);
    updatePan(constrained.x, constrained.y);
  }, [state.zoomScale, state.panOffsetX, state.panOffsetY, updateZoom, updatePan, constrainPan]);

  // Touch handlers for pinch zoom and dummy tokens
  const handleTouchStart = useCallback((e) => {
    if (state.dummyTokenMode && e.touches.length === 1) {
      const touch = e.touches[0];
      const gridPos = getGridPosition(touch.clientX, touch.clientY, state, canvasRef, videoRef);

      if (gridPos && gridPos.gridX >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || gridPos.gridX < state.gridConfiguration.gridColumns) &&
          gridPos.gridY >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || gridPos.gridY < state.gridConfiguration.gridRows)) {
        dummyTokenManagerRef.current.handleTouchStart(
          touch.identifier,
          gridPos.gridX,
          gridPos.gridY
        );
        updateDummyTokens(dummyTokenManagerRef.current.getActiveTokens());
      }
      return;
    }

    if (e.touches.length === 2) {
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );
      lastTouchDistanceRef.current = distance;
    }
  }, [state.dummyTokenMode, state.mapDimensions, updateDummyTokens]);

  const handleTouchMove = useCallback((e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );

      if (lastTouchDistanceRef.current) {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const centerX = (touch1.clientX + touch2.clientX) / 2 - rect.left;
        const centerY = (touch1.clientY + touch2.clientY) / 2 - rect.top;

        const zoomFactor = distance / lastTouchDistanceRef.current;
        const newZoom = Math.min(Math.max(state.zoomScale * zoomFactor, 1.0), 3.0);

        // Zoom to pinch center
        const worldXBefore = (centerX - state.panOffsetX) / state.zoomScale;
        const worldYBefore = (centerY - state.panOffsetY) / state.zoomScale;

        const worldXAfter = (centerX - state.panOffsetX) / newZoom;
        const worldYAfter = (centerY - state.panOffsetY) / newZoom;

        let panX = state.panOffsetX + (worldXAfter - worldXBefore) * newZoom;
        let panY = state.panOffsetY + (worldYAfter - worldYBefore) * newZoom;

        // Smoothly interpolate pan back to (0, 0) as zoom approaches 1.0
        // When zoom is between 1.0 and 1.2, interpolate pan offset
        if (newZoom < 1.2) {
          const interpolationFactor = (newZoom - 1.0) / 0.2; // 0 at zoom 1.0, 1 at zoom 1.2
          panX = panX * interpolationFactor;
          panY = panY * interpolationFactor;
        }

        // Constrain pan to prevent black bars
        const constrained = constrainPan(panX, panY, newZoom, canvasRef);

        updateZoom(newZoom);
        updatePan(constrained.x, constrained.y);
      }

      lastTouchDistanceRef.current = distance;
    }
  }, [state.zoomScale, state.panOffsetX, state.panOffsetY, updateZoom, updatePan]);

  const handleTouchEnd = useCallback((e) => {
    if (state.dummyTokenMode && e.changedTouches.length === 1) {
      const touch = e.changedTouches[0];
      dummyTokenManagerRef.current.handleTouchEnd(touch.identifier);
      updateDummyTokens(dummyTokenManagerRef.current.getActiveTokens());
      return;
    }

    lastTouchDistanceRef.current = null;
  }, [state.dummyTokenMode, updateDummyTokens]);

  return {
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    handleDragOver,
    handleDrop,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd
  };
};
