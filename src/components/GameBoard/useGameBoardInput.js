/**
 * Game Board Input Hook - handles all user interactions on the game board
 * Updated: 2025-11-25
 */
import { useCallback, useRef, useState, useEffect } from 'react';
import { getGridPosition, checkDoorClick, constrainPan, isClickWithinLargeCreature, isClickWithinTokenBounds, isClickWithinFloorItemBounds } from './GameBoardInputHelpers';
import { findPath, isMovementBlocked, isStraightLineBlocked } from '../../utils/pathfinding';
import { canLargeCreatureOccupyPosition, isPositionOccupiedByToken } from '../../utils/largeCreatureMovement';
import { CombatSystem } from '../../systems/CombatSystem';
import { canvasToMapCoords, findWallAtPoint } from '../../utils/wallDrawing/wallDrawingUtils';
import { OpportunityAttackManager } from '../../systems/OpportunityAttackManager';
import { canPerformAction, ROLES } from '../../utils/networkPrivileges';
import { useNotifications } from '../../context/NotificationContext';
import { getSizeSpaceOccupation } from '../../config/sizeModifiers';
import { transformCompendiumItem } from '../../utils/compendiumTransformers';
import { normalizePathForRenderer } from '../../utils/pathUtils';
import networkManager from '../../systems/NetworkManager';
import { getSuggestedTargets, isFriendlyFireSpellTarget, isValidSpellTarget } from '../../utils/targetSelection';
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
  allDoors,
  setHoveredFloorItem
}) => {
  const notifications = useNotifications();

  const longPressTimeoutRef = useRef(null);
  const longPressStartPosRef = useRef(null);
  const floorItemLongPressRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  // Touch long press timeout - declared at top so setContextMenu wrapper can access it
  const touchLongPressTimeoutRef = useRef(null);
  const [contextMenu, setContextMenuInternal] = useState(null);

  // Wrapper to clear all long-press timeouts when context menu closes
  // This prevents the menu from reopening after actions like "Clear Item"
  const setContextMenu = useCallback((value) => {
    // When closing the menu (setting to null), clear all pending long-press timeouts
    if (value === null) {
      if (longPressTimeoutRef.current) {
        clearTimeout(longPressTimeoutRef.current);
        longPressTimeoutRef.current = null;
      }
      if (floorItemLongPressRef.current) {
        clearTimeout(floorItemLongPressRef.current);
        floorItemLongPressRef.current = null;
      }
      if (touchLongPressTimeoutRef.current) {
        clearTimeout(touchLongPressTimeoutRef.current);
        touchLongPressTimeoutRef.current = null;
      }
    }
    setContextMenuInternal(value);
  }, []);

  /**
   * Automatic proximity-based pickup for floor items
   * Checks a path or adjacent squares around a character's position
   */
  const handleProximityPickup = useCallback((characterId, gridX, gridY, path = null) => {
    if (!state.floorItemCaches || state.floorItemCaches.length === 0) return;

    // Automatic pickup is disabled - HUD will now handle manual pickup options
    // when character stops at a position with items.
  }, [state.floorItemCaches]);

  const getMenuPosition = (entity) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
    const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
    const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

    const occupation = getSizeSpaceOccupation(entity.size);
    const occupationWidth = occupation.width || 1;
    const occupationHeight = occupation.height || 1;

    let x = gridOffsetX + entity.gridX * gridSize + (occupationWidth * gridSize) / 2;
    let y = gridOffsetY + entity.gridY * gridSize + (occupationHeight * gridSize) / 2;

    if (state.battlemapRotation === 180) {
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      x = centerX - (x - centerX);
      y = centerY - (y - centerY);
    }

    let screenX = (x * state.zoomScale) + state.panOffsetX;
    let screenY = (y * state.zoomScale) + state.panOffsetY;

    const tokenRadius = (occupationWidth * gridSize * state.zoomScale) / 2;
    const menuWidth = 200; // Estimated width
    const menuPadding = 15;

    // Target X position (default to right side)
    let targetX = screenX + tokenRadius + (menuWidth / 2) + menuPadding;

    // If off-screen right, move to left side
    if (targetX + (menuWidth / 2) > rect.width) {
      targetX = screenX - tokenRadius - (menuWidth / 2) - menuPadding;
    }

    // Keep within horizontal bounds
    targetX = Math.max(menuWidth / 2, Math.min(rect.width - menuWidth / 2, targetX));

    // Keep within vertical bounds (ensure it doesn't go off top/bottom)
    const estimatedHeight = 350; // Max height estimate
    let targetY = Math.max(estimatedHeight / 2, Math.min(rect.height - estimatedHeight / 2, screenY));

    return { x: targetX, y: targetY };
  };

  const isAdventureExplorationActive = Boolean(
    state.adventureModeActive &&
    state.adventureState?.step === 'active' &&
    state.combatState !== 'active' &&
    state.combatState !== 'rolling_initiative'
  );
  const activeAdventureCharacterId = state.adventureState?.exploration?.currentCharacterId;
  const usesTurnMovementLimits = state.gauntletModeActive || isAdventureExplorationActive;
  const normalizeHudCorner = (corner) => ({
    'top-left': 'topLeft',
    'top-right': 'topRight',
    'bottom-left': 'bottomLeft',
    'bottom-right': 'bottomRight'
  }[corner] || corner);
  const getHudSettingsForEntity = (entity) => {
    if (!entity?.id) return null;

    const corner = normalizeHudCorner(entity.hudCorner);
    return state.gauntletHudSettings?.[corner] ||
      Object.values(state.gauntletHudSettings || {}).find(settings => settings?.assignedCharacterId === entity.id) ||
      null;
  };
  const shouldRequireMoveConfirmation = (entity) => {
    if (!usesTurnMovementLimits || !entity?.isPlayer) return false;
    const hudSettings = getHudSettingsForEntity(entity);
    return hudSettings?.requireMoveConfirmation !== false;
  };
  const commitMovementWithoutConfirmation = (entity, fromX, fromY, toX, toY) => {
    if (!usesTurnMovementLimits || !entity?.isPlayer) return;

    const movementDistance = Math.max(
      Math.abs(toX - fromX),
      Math.abs(toY - fromY)
    ) * 5;
    if (movementDistance <= 0) return;

    const deployment = state.gauntletState?.deployment;
    if (deployment?.active) {
      dispatch({
        type: 'UPDATE_GAUNTLET_STATE',
        payload: {
          deployment: {
            ...deployment,
            moved: {
              ...(deployment.moved || {}),
              [entity.id]: true
            }
          }
        }
      });
      return;
    }

    dispatch({
      type: 'USE_MOVEMENT',
      payload: { amount: movementDistance }
    });
    dispatch({
      type: 'RECORD_COMBAT_MOVEMENT',
      payload: {
        characterId: entity.id,
        distance: movementDistance
      }
    });
    dispatch({
      type: 'PROCESS_PERSONAL_MISSION_EVENT',
      payload: {
        characterId: entity.id,
        event: {
          type: 'MOVEMENT',
          distance: movementDistance
        }
      }
    });
  };
  const getMovementBudget = (entity) => {
    const deployment = state.gauntletState?.deployment;
    if (deployment?.active && entity?.isPlayer) {
      const movementMax = deployment.maxFeet || 30;
      const movementUsed = deployment.moved?.[entity.id] ? movementMax : 0;
      return {
        charSpeed: movementMax,
        movementMax,
        movementUsed,
        movementRemaining: movementMax - movementUsed,
        remainingSquares: Math.floor((movementMax - movementUsed) / 5)
      };
    }

    const charSpeed = typeof entity?.speed === 'object' ? (entity.speed?.walk || 30) : (entity?.speed || 30);
    const movementMax = state.turnState?.movementMax ?? charSpeed;
    const movementUsed = state.turnState?.movementUsed || 0;
    const movementRemaining = Math.max(0, movementMax - movementUsed);

    return {
      charSpeed,
      movementMax,
      movementUsed,
      movementRemaining,
      remainingSquares: Math.floor(movementRemaining / 5)
    };
  };

  const blockIfNoTurnMovementRemaining = (entity) => {
    if (!usesTurnMovementLimits || !entity?.isPlayer) return false;

    const { movementMax, movementUsed, movementRemaining } = getMovementBudget(entity);
    if (movementRemaining > 0) return false;

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `${entity.name || 'Character'} has used all their movement (${movementUsed}/${movementMax} ft)! Use Dash for extra movement.`,
        type: 'system',
        timestamp: Date.now()
      }
    });
    return true;
  };

  const getTurnMovementPathLimit = (entity, fallbackSquares = 999) => {
    if (!usesTurnMovementLimits || !entity?.isPlayer) return fallbackSquares;
    return getMovementBudget(entity).remainingSquares;
  };

  const blockAdventureTokenControl = (entity) => {
    if (!isAdventureExplorationActive) return false;

    const name = entity?.name || 'This token';
    let content = null;

    if (!entity?.isPlayer) {
      content = `${name} is part of the story until combat starts.`;
    } else if (activeAdventureCharacterId && activeAdventureCharacterId !== entity.id) {
      content = `${name} is waiting. Use that player's Take Turn button when the table chooses them.`;
    }

    if (!content) return false;

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content,
        type: 'system',
        timestamp: Date.now()
      }
    });
    return true;
  };

  // DM Kill Switch - track if 'K' key is held down
  const isKillKeyHeldRef = useRef(false);

  // Refs to track zoom/pan values for stable access in event handlers
  // This prevents stale closure issues when state changes (e.g., when tokens are added)
  const zoomScaleRef = useRef(state.zoomScale);
  const panOffsetXRef = useRef(state.panOffsetX);
  const panOffsetYRef = useRef(state.panOffsetY);

  // Keep refs in sync with state
  useEffect(() => {
    zoomScaleRef.current = state.zoomScale;
    panOffsetXRef.current = state.panOffsetX;
    panOffsetYRef.current = state.panOffsetY;
  }, [state.zoomScale, state.panOffsetX, state.panOffsetY]);

  // Set up keyboard listeners for DM kill switch (K key)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'k' || e.key === 'K') {
        isKillKeyHeldRef.current = true;
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === 'k' || e.key === 'K') {
        isKillKeyHeldRef.current = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handleCanvasMouseDown = (e) => {
    const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);
    if (!pos) return;

    // Get current network role from state
    const currentRole = state.network?.currentRole || ROLES.GAMEMASTER; // Default to GM if not connected

    // ====== DM KILL SWITCH ======
    // If K key is held, clicking on any token will instantly kill it (set HP to 0)
    // Only Gamemasters can use this feature
    if (isKillKeyHeldRef.current) {
      if (!canPerformAction(currentRole, 'control_combat')) {
        console.log('[DM Kill Switch] Permission denied for role:', currentRole);
        return;
      }

      const allEntities = [...new Map([
        ...(state.playerCharacters?.values ? [...state.playerCharacters.values()] : []),
        ...(state.characters || []),
        ...(state.enemies || []),
        ...(state.turnOrder || [])
      ].filter(entity => entity?.id != null).map(entity => [String(entity.id), entity])).values()];
      const clickedEntity = allEntities.find(
        entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
      );

      if (clickedEntity) {
        console.log('[DM Kill Switch] K+Click detected on:', clickedEntity.name || clickedEntity.id);
        dispatch({
          type: 'DM_KILL',
          payload: { entityId: clickedEntity.id }
        });

        // Show a chat message about the kill
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'DM',
            content: `💀 ${clickedEntity.name || 'Entity'} has been slain by DM fiat!`,
            type: 'system',
            timestamp: Date.now()
          }
        });

        return; // Don't process other interactions
      }
    }

    // Clear any pending long press timeout
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    longPressStartPosRef.current = { x: e.clientX, y: e.clientY };

    // Clear floor item long press timeout
    if (floorItemLongPressRef.current) {
      clearTimeout(floorItemLongPressRef.current);
      floorItemLongPressRef.current = null;
    }

    // Check for Floor Item Caches First
    const allCaches = state.floorItemCaches || [];
    if (allCaches.length > 0) {
      const clickedCache = allCaches.find(cache =>
        isClickWithinFloorItemBounds(pos.worldX, pos.worldY, cache, state)
      );

      if (clickedCache) {
        // Clear hover state on down (if any)
        setHoveredFloorItem(null);

        // Initiate long press for floor items to show context menu
        // Use the same configurable duration as tokens
        floorItemLongPressRef.current = setTimeout(() => {
          setContextMenu({
            position: { x: e.clientX, y: e.clientY },
            item: clickedCache,
            type: 'floorItem'
          });
        }, state.settings.tokenLongPressDuration || 2000);
        return;
      }
    }

    // Levels Panel Drawing Mode - takes priority over wall drawing
    // When Levels Panel is open with a draw mode, skip wall drawing
    if (state.levelsPanel?.active && state.levelsPanel?.drawMode) {
      const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);
      if (!pos) return;

      const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
      const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
      const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

      // Convert world coordinates to map-data coordinates (resolution-independent)
      const mapCoords = canvasToMapCoords(
        pos.worldX, pos.worldY,
        state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY,
        state.gridConfiguration
      );

      if (state.levelsPanel.drawMode === 'zone') {
        dispatch({
          type: 'START_DRAWING_BUILDING_ZONE',
          payload: { x: mapCoords.x, y: mapCoords.y }
        });
      } else if (state.levelsPanel.drawMode === 'morphRegion') {
        dispatch({
          type: 'START_DRAWING_MORPH_REGION',
          payload: { x: mapCoords.x, y: mapCoords.y }
        });
      }
      return;
    }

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
    if (state.interactionMode?.active) {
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
      // First check if click is within any token's visual bounds
      const clickedEntity = allEntities.find(
        entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
      );

      if (clickedEntity) {
        // GAUNTLET MODE RESTRICTIONS
        if (state.gauntletModeActive) {
          // Cannot select/move monsters in gauntlet mode - AI controls them
          if (!clickedEntity.isPlayer) {
            console.log('[Gauntlet] Cannot select monsters - AI controlled');
            return;
          }

          // Cannot select/move player characters out of their turn
          const currentTurnEntity = state.turnOrder?.[state.currentTurnIndex];
          if (currentTurnEntity && currentTurnEntity.id !== clickedEntity.id) {
            console.log('[Gauntlet] Cannot select character out of turn:', clickedEntity.name);
            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: 'System',
                content: `It's not ${clickedEntity.name}'s turn!`,
                type: 'system',
                timestamp: Date.now()
              }
            });
            return;
          }
        }

        if (blockAdventureTokenControl(clickedEntity)) {
          return;
        }

        // Check if this is a long press (context menu trigger)
        if (!usesTurnMovementLimits && state.settings.tokenLongPressMenuEnabled !== false && state.settings.gestureLongPressEnabled !== false && !state.wallDrawingMode?.active) { // Only allow context menu in normal mode
          longPressStartPosRef.current = { x: e.clientX, y: e.clientY };
          longPressTimeoutRef.current = setTimeout(() => {
            // Calculate menu position near the token
            const canvas = canvasRef.current;
            if (canvas) {
              const rect = canvas.getBoundingClientRect();
              const menuX = e.clientX - rect.left;
              const menuY = e.clientY - rect.top;

              // Set context menu state
              setContextMenu({
                position: getMenuPosition(clickedEntity),
                entity: clickedEntity
              });

              // Cancel any drag operation since we're showing context menu
              setDraggedCharacter(null);
              setDragStartPos(null);
              setDragCurrentPos(null);
              setIsDragging(false);
            }
          }, state.settings.tokenLongPressDuration || 2000); // Configurable duration (default 2s)
        }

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

        // Check if character is dying/unconscious - don't allow dragging
        const entityHp = typeof clickedEntity.hp === 'number' ? clickedEntity.hp : (clickedEntity.hitPoints?.current ?? 0);
        if (entityHp <= 0) {
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `${clickedEntity.name || 'This character'} is dying and cannot move!`,
              type: 'system',
              timestamp: Date.now()
            }
          });
          return; // Don't start dragging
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
    // First check if click is within any token's visual bounds
    const clickedEntity = allEntities.find(
      entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
    );

    if (clickedEntity) {
      // GAUNTLET MODE RESTRICTIONS (non-dummy token mode)
      if (state.gauntletModeActive) {
        // Cannot select/move monsters in gauntlet mode - AI controls them
        if (!clickedEntity.isPlayer) {
          console.log('[Gauntlet] Cannot select monsters - AI controlled');
          return;
        }

        // Cannot select/move player characters out of their turn
        const currentTurnEntity = state.turnOrder?.[state.currentTurnIndex];
        if (currentTurnEntity && currentTurnEntity.id !== clickedEntity.id) {
          console.log('[Gauntlet] Cannot select character out of turn:', clickedEntity.name);
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `It's not ${clickedEntity.name}'s turn!`,
              type: 'system',
              timestamp: Date.now()
            }
          });
          return;
        }
      }

      if (blockAdventureTokenControl(clickedEntity)) {
        return;
      }

      selectCharacter(clickedEntity);

      // Check if this is a long press (context menu trigger)
      if (!usesTurnMovementLimits && state.settings.tokenLongPressMenuEnabled !== false && state.settings.gestureLongPressEnabled !== false && !state.wallDrawingMode?.active && !state.dummyTokenMode) { // Only allow context menu in normal mode
        longPressStartPosRef.current = { x: e.clientX, y: e.clientY };
        longPressTimeoutRef.current = setTimeout(() => {
          // Calculate menu position near the token
          const canvas = canvasRef.current;
          if (canvas) {
            const rect = canvas.getBoundingClientRect();
            const menuX = e.clientX - rect.left;
            const menuY = e.clientY - rect.top;

            // Set context menu state
            setContextMenu({
              position: getMenuPosition(clickedEntity),
              entity: clickedEntity
            });

            // Cancel any drag operation since we're showing context menu
            setDraggedCharacter(null);
            setDragStartPos(null);
            setDragCurrentPos(null);
            setIsDragging(false);
          }
        }, state.settings.tokenLongPressDuration || 2000); // Configurable duration (default 2s)
      }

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

    // Cancel long press if mouse moves significantly
    if (longPressTimeoutRef.current) {
      const startPos = longPressStartPosRef.current || panStartPos;
      if (startPos) {
        const dx = Math.abs(e.clientX - startPos.x);
        const dy = Math.abs(e.clientY - startPos.y);
        const tolerance = 10; // 10px tolerance for long press
        if (dx > tolerance || dy > tolerance) {
          clearTimeout(longPressTimeoutRef.current);
          longPressTimeoutRef.current = null;
          longPressStartPosRef.current = null;
        }
      } else {
        // Fallback: clear if significant move detected even without ref
        // (but we should always have one of the above)
      }
    }

    // Safety check: if in drag mode but no buttons are pressed, we shouldn't be dragging
    // This handles cases where mouseup happened outside the window or was missed
    if (state.settings.movementMode === 'drag' && e.buttons === 0 && isDragging) {
      setIsDragging(false);
      setDraggedCharacter(null);
      setDragStartPos(null);
      setDragCurrentPos(null);
      return;
    }

    // Do not process dragging logic if a movement is pending confirmation
    if (state.pendingMovement) {
      if (isDragging) setIsDragging(false);
      return;
    }

    // Levels Panel Drawing Mode - update preview during drag
    if (state.levelsPanel?.active && state.levelsPanel?.drawMode) {
      const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);
      if (!pos) return;

      const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize;
      const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX;
      const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY;

      // Convert world coordinates to map-data coordinates (resolution-independent)
      const mapCoords = canvasToMapCoords(
        pos.worldX, pos.worldY,
        state.mapDataDimensions, gridSize, gridOffsetX, gridOffsetY,
        state.gridConfiguration
      );

      if (state.levelsPanel.drawMode === 'zone' && state.levelsPanel.currentZone) {
        dispatch({
          type: 'UPDATE_BUILDING_ZONE_PREVIEW',
          payload: { x: mapCoords.x, y: mapCoords.y }
        });
        return;
      } else if (state.levelsPanel.drawMode === 'morphRegion' && state.levelsPanel.currentMorphRegion) {
        dispatch({
          type: 'UPDATE_MORPH_REGION_PREVIEW',
          payload: { x: mapCoords.x, y: mapCoords.y }
        });
        return;
      }
    }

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

      const sensitivity = state.settings?.touchSensitivity ?? 1.0;
      const panThreshold = 30 / sensitivity; // Scaling pan threshold by sensitivity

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

    // Check for floor item cache hover FIRST (should work regardless of other state)
    const hoverCaches = state.floorItemCaches || [];
    if (hoverCaches.length > 0 && setHoveredFloorItem) {
      const hoveredCache = hoverCaches.find(cache =>
        cache.gridX === pos.gridX && cache.gridY === pos.gridY
      );
      setHoveredFloorItem(hoveredCache || null);
    }

    if (state.settings.physicalGridSize === 'freegrid' ||
      (pos.gridX >= 0 && pos.gridX < state.gridConfiguration.gridColumns &&
        pos.gridY >= 0 && pos.gridY < state.gridConfiguration.gridRows)) {
      setHoveredCell({ x: pos.gridX, y: pos.gridY });

      // Calculate path to hovered cell if character is selected
      if (state.selectedChar) {
        let path;
        try {
          // LAYER 1 OPTIMIZATION: Quick check if straight-line path is blocked
          // If blocked, skip expensive A* pathfinding entirely for hover preview
          const isDirectPathBlocked = isStraightLineBlocked(
            state.selectedChar.gridX,
            state.selectedChar.gridY,
            pos.gridX,
            pos.gridY,
            allWalls,
            state.gridConfiguration.gridCellSize || state.gridSize,
            state.gridConfiguration.gridOffsetX || state.gridOffsetX,
            state.gridConfiguration.gridOffsetY || state.gridOffsetY,
            state.mapDataDimensions,
            state.settings.physicalGridSize === 'freegrid',
            canvasRef.current,
            state.gridConfiguration
          );

          // If direct path is blocked, skip A* - just show no path
          if (isDirectPathBlocked) {
            path = null;
          } else {
            // Calculate straight-line distance to set a reasonable pathfinding limit
            const straightLineDistance = Math.max(
              Math.abs(pos.gridX - state.selectedChar.gridX),
              Math.abs(pos.gridY - state.selectedChar.gridY)
            );
            // Allow pathfinding to search up to 2x the straight-line distance, capped at 15 for hover preview
            const maxHoverPathDistance = Math.min(Math.max(straightLineDistance * 2, 6), 15);

            path = findPath(
              state.selectedChar.gridX,
              state.selectedChar.gridY,
              pos.gridX,
              pos.gridY,
              allWalls,
              maxHoverPathDistance,
              state.gridConfiguration.gridColumns,
              state.gridConfiguration.gridRows,
              state.gridConfiguration.gridCellSize || state.gridSize,
              state.gridConfiguration.gridOffsetX || state.gridOffsetX,
              state.gridConfiguration.gridOffsetY || state.gridOffsetY,
              state.mapDataDimensions,
              state.settings.physicalGridSize === 'freegrid',
              canvasRef.current,
              state.gridConfiguration
            );
          }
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

      // Broadcast drag position to other network players
      if (state.networkState?.connected && state.networkState?.roomCode && draggedCharacter.id) {
        networkManager.dragToken(draggedCharacter.id, pos.gridX, pos.gridY);
      }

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

      // Broadcast drag position to other network players
      if (state.networkState?.connected && state.networkState?.roomCode && draggedCharacter.id) {
        networkManager.dragToken(draggedCharacter.id, pos.gridX, pos.gridY);
      }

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

    // Levels Panel Drawing Mode - finalize zone/morph region on release
    if (state.levelsPanel?.active && state.levelsPanel?.drawMode) {
      if (state.levelsPanel.drawMode === 'zone' && state.levelsPanel.currentZone) {
        // Finalize the trigger zone - it will be stored until user saves or cancels
        dispatch({ type: 'FINALIZE_BUILDING_ZONE_PREVIEW' });
        return;
      } else if (state.levelsPanel.drawMode === 'morphRegion' && state.levelsPanel.currentMorphRegion) {
        // Finalize the morph region - it will be stored until user saves or cancels
        dispatch({ type: 'FINALIZE_MORPH_REGION_PREVIEW' });
        return;
      }
    }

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


    // Handle movement mode
    if (state.movementMode?.active && state.movementMode.characterId) {
      // Get current network role from state
      const currentRole = state.network?.currentRole || ROLES.GAMEMASTER; // Default to GM if not connected

      // Find character to check permissions
      let characterForPermission = state.characters.find(c => c.id === state.movementMode.characterId);
      if (!characterForPermission && state.playerCharacters instanceof Map) {
        characterForPermission = state.playerCharacters.get(state.movementMode.characterId);
      }

      // Check if user has permission to move this character
      if (!canPerformAction(currentRole, 'move_token', characterForPermission)) {
        console.log('[Movement] Permission denied for role:', currentRole, 'character:', characterForPermission?.name);
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `Permission denied: ${currentRole}s cannot move ${characterForPermission?.name || 'this character'}.`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        dispatch({ type: 'CANCEL_ALL_MODES' });
        return;
      }

      // In turn-based modes, allow split movement until the remaining feet are gone.
      const movingCharForBudget = state.characters.find(c => c.id === state.movementMode.characterId) ||
        (state.playerCharacters instanceof Map ? state.playerCharacters.get(state.movementMode.characterId) : null);
      if (blockIfNoTurnMovementRemaining(movingCharForBudget || characterForPermission)) {
        dispatch({ type: 'CANCEL_ALL_MODES' });
        return;
      }

      // Find character in characters array or playerCharacters Map (Gauntlet mode)
      // In Gauntlet mode, we need to merge data from state.characters (has gridX/gridY)
      // with playerCharacters (has full character sheet data)
      let character = state.characters.find(c => c.id === state.movementMode.characterId);

      if (!character && state.playerCharacters instanceof Map) {
        const pcChar = state.playerCharacters.get(state.movementMode.characterId);
        if (pcChar) {
          // Merge with token data from state.characters if available (for gridX/gridY)
          const tokenData = state.characters?.find(c => c.id === state.movementMode.characterId);
          character = tokenData ? { ...pcChar, ...tokenData } : pcChar;
        }
      }

      // If still no character and selectedChar matches, use that (has position data from SELECT_CHARACTER)
      if (!character && state.selectedChar?.id === state.movementMode.characterId) {
        character = state.selectedChar;
      }

      if (!character) {
        console.warn('[Movement] Character not found for movement mode:', state.movementMode.characterId);
        return;
      }

      if (blockAdventureTokenControl(character)) {
        dispatch({ type: 'CANCEL_ALL_MODES' });
        return;
      }

      // Use movement mode's stored grid position as fallback (set by HUD when initiating movement)
      if (character.gridX === undefined || character.gridY === undefined) {
        if (state.movementMode.characterGridX !== undefined && state.movementMode.characterGridY !== undefined) {
          console.log('[Movement] Using characterGridX/Y from movement mode payload');
          character = { ...character, gridX: state.movementMode.characterGridX, gridY: state.movementMode.characterGridY };
        }
      }

      // Ensure character has position data
      if (character.gridX === undefined || character.gridY === undefined) {
        console.warn('[Movement] Character missing gridX/gridY:', character.id, character);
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
        dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
        return;
      }

      // Validate movement with pathfinding from current position
      // Use character's speed for max path length, or allow longer paths if no reachableCells
      const maxPathLength = hasReachableCells
        ? getTurnMovementPathLimit(character, 999)
        : getTurnMovementPathLimit(character, 999);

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
        // ========== OPPORTUNITY ATTACK CHECK ==========
        const allEntities = [...state.characters, ...state.enemies];
        const oaResult = OpportunityAttackManager.checkForOpportunityAttacks(character, path, allEntities, state.usedReactionsThisRound);

        if (oaResult) {
          console.warn('[Opportunity Attack] DETECTED!', oaResult);
          // TODO: Dispatch INTERRUPT instead of move
          // For now, allow move but log it
        }

        console.log('[Movement Input] Path found, dispatching SET_PENDING_MOVEMENT:', {
          characterId: character.id,
          characterName: character.name,
          from: { x: fromX, y: fromY },
          to: { x: pos.gridX, y: pos.gridY },
          characterGridPos: { x: character.gridX, y: character.gridY }
        });

        moveCharacter(pos.gridX, pos.gridY);

        if (shouldRequireMoveConfirmation(character)) {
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
        } else {
          commitMovementWithoutConfirmation(character, fromX, fromY, pos.gridX, pos.gridY);
          dispatch({ type: 'CANCEL_ALL_MODES' });
        }

      } else {
        console.log('[Movement Input] No valid path found, cancelling movement');
        // Invalid path - cannot reach destination
        dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
      }
      return;
    }

    // Handle Spell Casting Mode
    if (state.spellCastingState?.active && state.spellCastingState.casterId) {
      const { spell, caster, targetingMode, spellLevel } = state.spellCastingState;
      const range = targetingMode.range || 0;

      // Find caster's grid position from multiple sources if not on caster object
      let casterGridX = caster?.gridX;
      let casterGridY = caster?.gridY;

      if (casterGridX === undefined || casterGridY === undefined) {
        // Try to find caster position from state.characters by ID
        const charFromState = state.characters.find(c => c.id === state.spellCastingState.casterId);
        if (charFromState && charFromState.gridX !== undefined) {
          casterGridX = charFromState.gridX;
          casterGridY = charFromState.gridY;
        }

        // Try turnOrder as fallback
        if (casterGridX === undefined || casterGridY === undefined) {
          const turnOrderEntity = state.turnOrder.find(t => t.id === state.spellCastingState.casterId);
          if (turnOrderEntity && turnOrderEntity.gridX !== undefined) {
            casterGridX = turnOrderEntity.gridX;
            casterGridY = turnOrderEntity.gridY;
          }
        }

        // Try finding by caster name as last resort
        if ((casterGridX === undefined || casterGridY === undefined) && caster?.name) {
          const charByName = state.characters.find(c => c.name === caster.name);
          if (charByName && charByName.gridX !== undefined) {
            casterGridX = charByName.gridX;
            casterGridY = charByName.gridY;
          }
        }
      }

      // If still no position, log warning and skip range check
      if (casterGridX === undefined || casterGridY === undefined) {
        console.warn('[Spell Cast] Caster has no grid position, skipping range validation');
      }

      const dx = pos.gridX - (casterGridX ?? pos.gridX);
      const dy = pos.gridY - (casterGridY ?? pos.gridY);
      const distance = Math.max(Math.abs(dx), Math.abs(dy)) * 5;

      // If single target or multi target, we need to select an entity
      const entitySources = [
        ...(Array.isArray(state.characters) ? state.characters : []),
        ...(Array.isArray(state.enemies) ? state.enemies : []),
        ...Array.from(state.playerCharacters?.values() || []),
        ...Array.from(state.entityInstances?.values() || [])
      ];
      const allEntities = [...new Map(entitySources
        .filter(entity => entity?.id != null)
        .map(entity => [String(entity.id), entity])).values()];
      const clickedTarget = allEntities.find(
        entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
      );

      if (range > 0 && distance > range + 5) { // +5ft grace
        // Out of range
        // Ideally show visual warning, but for now simply return
        // Visual warning handled in Renderer
        return;
      }

      if (targetingMode.type === 'self') {
        if (!clickedTarget || String(clickedTarget.id) !== String(caster.id)) return;

        dispatch({
          type: 'SET_PENDING_ACTION',
          payload: {
            type: spellLevel === 0 ? 'CAST_CANTRIP' : 'CAST_SPELL',
            actorId: caster.id,
            actorName: caster.name || caster.role,
            actorToken: caster.portraitPath || caster.images?.token,
            targetId: caster.id,
            targetName: caster.name || caster.role,
            targetToken: caster.portraitPath || caster.images?.token,
            actionName: spell.name,
            actionIcon: 'Spell',
            actionData: spell,
            spellLevel,
            range: 'Self'
          }
        });
        return;
      }

      if (targetingMode.type === 'single' || targetingMode.type === 'multi') {
        if (clickedTarget) {
          if (!isValidSpellTarget(targetingMode, caster, clickedTarget)) return;
          const validTargetIds = new Set(
            getSuggestedTargets(spell, caster, state).map(target => String(target.id))
          );
          if (!validTargetIds.has(String(clickedTarget.id))) return;

          if (targetingMode.type === 'multi') {
            const selectedTargets = state.spellCastingState.selectedTargets || [];
            const selectedIds = selectedTargets.map(target => typeof target === 'string' ? target : target.id);
            const alreadySelected = selectedIds.some(id => String(id) === String(clickedTarget.id));
            const nextTargets = alreadySelected
              ? selectedTargets.filter(target => String(typeof target === 'string' ? target : target.id) !== String(clickedTarget.id))
              : selectedTargets.length < (targetingMode.maxTargets || 1)
                ? [...selectedTargets, clickedTarget]
                : selectedTargets;
            dispatch({ type: 'UPDATE_SPELL_SELECTED_TARGETS', payload: { selectedTargets: nextTargets } });
            return;
          }

          const isFriendlyFire = isFriendlyFireSpellTarget(targetingMode, caster, clickedTarget);

          // Get damage info from spell
          const damageType = spell.damageInflict?.[0] || spell.damage?.type || 'force';
          const damageDice = spell.damage?.dice || (spell.entries ? 'See description' : null);

          // Use SET_PENDING_ACTION to show confirmation popup with roll details
          dispatch({
            type: 'SET_PENDING_ACTION',
            payload: {
              type: spellLevel === 0 ? 'CAST_CANTRIP' : 'CAST_SPELL',
              actorId: caster.id,
              actorName: caster.name || caster.role,
              actorToken: caster.portraitPath || caster.images?.token,
              targetId: clickedTarget.id,
              targetName: clickedTarget.name || clickedTarget.role,
              targetToken: clickedTarget.portraitPath || clickedTarget.images?.token,
              actionName: spell.name,
              actionIcon: '✨',
              actionData: spell,
              spellLevel: spellLevel,
              damage: damageDice,
              damageType: damageType,
              isFriendlyFire: isFriendlyFire,
              range: `${Math.round(distance)} ft`
            }
          });
          return;
        }
      } else if (targetingMode.type === 'aoe') {
        // Cast at location - find all entities in the AoE template
        const targets = [];
        const aoeShape = targetingMode.shape || 'circle';
        const aoeSize = targetingMode.size || 20; // in feet
        const aoeWidth = targetingMode.width || 5; // for lines, in feet
        const radiusInCells = aoeSize / 5; // Convert feet to cells (5ft per cell)
        const widthInCells = aoeWidth / 5;

        // Get caster position for cone/line calculations
        const originGridX = casterGridX ?? caster?.gridX;
        const originGridY = casterGridY ?? caster?.gridY;
        const placementGridX = targetingMode.centeredOnCaster ? originGridX : pos.gridX;
        const placementGridY = targetingMode.centeredOnCaster ? originGridY : pos.gridY;

        // Find targets based on AoE shape
        allEntities.forEach(ent => {
          const entX = ent.gridX;
          const entY = ent.gridY;
          let isInAoE = false;

          switch (aoeShape) {
            case 'circle':
            case 'sphere': {
              // Simple circle check centered on click position
              const dx = entX - placementGridX;
              const dy = entY - placementGridY;
              const distance = Math.sqrt(dx * dx + dy * dy);
              isInAoE = distance <= radiusInCells;
              break;
            }

            case 'cone': {
              // Cone originates from caster, pointing toward click
              // D&D 5e cone: 53 degree angle (approximately)
              const coneAngle = Math.PI / 6; // 30 degrees each side = 60 degree total cone

              // Calculate angle from caster to click point
              const targetAngle = Math.atan2(pos.gridY - originGridY, pos.gridX - originGridX);

              // Calculate angle and distance from caster to entity
              const dx = entX - originGridX;
              const dy = entY - originGridY;
              const distanceToEnt = Math.sqrt(dx * dx + dy * dy);
              const angleToEnt = Math.atan2(dy, dx);

              // Calculate angle difference (handle wraparound)
              let angleDiff = Math.abs(angleToEnt - targetAngle);
              if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;

              // Entity is in cone if within angle and distance
              isInAoE = distanceToEnt <= radiusInCells && angleDiff <= coneAngle;
              break;
            }

            case 'wall':
            case 'line': {
              // Line from caster toward click point with width
              const dx = pos.gridX - originGridX;
              const dy = pos.gridY - originGridY;
              const lineLength = Math.sqrt(dx * dx + dy * dy);

              if (lineLength === 0) break;

              // Normalize direction
              const dirX = dx / lineLength;
              const dirY = dy / lineLength;

              // Vector from caster to entity
              const toEntX = entX - originGridX;
              const toEntY = entY - originGridY;

              // Project entity onto line direction
              const projection = toEntX * dirX + toEntY * dirY;

              // Check if within line length
              if (projection >= 0 && projection <= radiusInCells) {
                // Calculate perpendicular distance from line
                const perpX = toEntX - projection * dirX;
                const perpY = toEntY - projection * dirY;
                const perpDist = Math.sqrt(perpX * perpX + perpY * perpY);

                isInAoE = perpDist <= widthInCells / 2;
              }
              break;
            }

            case 'cube': {
              // Cube centered on click position
              const halfSize = radiusInCells;
              const dx = Math.abs(entX - placementGridX);
              const dy = Math.abs(entY - placementGridY);
              isInAoE = dx <= halfSize && dy <= halfSize;
              break;
            }

            case 'cylinder':
            case 'hemisphere':
            case 'square': {
              const areaDx = entX - placementGridX;
              const areaDy = entY - placementGridY;
              isInAoE = aoeShape === 'square'
                ? Math.abs(areaDx) <= radiusInCells && Math.abs(areaDy) <= radiusInCells
                : Math.sqrt(areaDx * areaDx + areaDy * areaDy) <= radiusInCells;
              break;
            }

            default:
              // Default to circle
              const defaultDx = entX - placementGridX;
              const defaultDy = entY - placementGridY;
              isInAoE = Math.sqrt(defaultDx * defaultDx + defaultDy * defaultDy) <= radiusInCells;
          }

          if (isInAoE) {
            targets.push(ent);
          }
        });

        const confirmedAreaTargets = targetingMode.selectiveArea
          ? targets
            .filter(target => isValidSpellTarget(targetingMode, caster, target))
            .slice(0, targetingMode.maxTargets || targets.length)
          : targets;

        dispatch({
          type: 'SET_PENDING_ACTION',
          payload: {
            type: 'CAST_SPELL_MULTI',
            actorId: caster.id,
            actorName: caster.name || caster.role,
            actorToken: caster.portraitPath || caster.images?.token,
            targets: confirmedAreaTargets.map(target => ({
              id: target.id,
              name: target.name || target.role,
              token: target.portraitPath || target.images?.token,
              isFriendlyFire: target.isPlayer === (caster.isPlayer !== false)
            })),
            targetName: `${aoeShape} at ${Math.round(placementGridX)}, ${Math.round(placementGridY)}`,
            actionName: spell.name,
            actionIcon: 'Area',
            actionData: spell,
            spellLevel,
            targetLocation: { gridX: placementGridX, gridY: placementGridY },
            aoeShape,
            aoeSize,
            casterPosition: { gridX: originGridX, gridY: originGridY }
          }
        });
      }

      return;
    }

    // Handle targeting mode (Enhanced Phase 2 + Legacy/Grenades)
    if (state.targetingMode?.active && state.targetingMode.characterId) {
      // Find attacker from multiple sources - PRIORITY: turnOrder first (most reliable in combat)
      let attacker = null;

      // PRIORITY 1: turnOrder - most reliable source during combat (has both character data AND grid position)
      const turnOrderEntity = state.turnOrder?.find(t => t.id === state.targetingMode.characterId);
      if (turnOrderEntity && turnOrderEntity.gridX !== undefined) {
        attacker = turnOrderEntity;
        console.log('[Targeting] Found attacker in turnOrder with position:', turnOrderEntity.gridX, turnOrderEntity.gridY);
      }

      // PRIORITY 2: characters array (tokens on map)
      if (!attacker) {
        attacker = state.characters.find(c => c.id === state.targetingMode.characterId);
      }

      // PRIORITY 3: playerCharacters Map merged with token data
      if (!attacker && state.playerCharacters instanceof Map) {
        const pcChar = state.playerCharacters.get(state.targetingMode.characterId);
        if (pcChar) {
          // Merge with token data from state.characters if available (for gridX/gridY)
          const tokenData = state.characters?.find(c => c.id === state.targetingMode.characterId);
          attacker = tokenData ? { ...pcChar, ...tokenData } : pcChar;
        }
      }

      // PRIORITY 4: Try turnOrder for grid position if attacker found but missing position
      if (attacker && (attacker.gridX === undefined || attacker.gridY === undefined)) {
        if (turnOrderEntity && turnOrderEntity.gridX !== undefined) {
          attacker = { ...attacker, gridX: turnOrderEntity.gridX, gridY: turnOrderEntity.gridY };
        }
      }

      // Final check - selectedChar might have position
      if (attacker && (attacker.gridX === undefined || attacker.gridY === undefined)) {
        if (state.selectedChar?.id === state.targetingMode.characterId && state.selectedChar.gridX !== undefined) {
          attacker = { ...attacker, gridX: state.selectedChar.gridX, gridY: state.selectedChar.gridY };
        }
      }

      // Use targeting mode's stored grid position as fallback (set by HUD when initiating targeting)
      if (attacker && (attacker.gridX === undefined || attacker.gridY === undefined)) {
        if (state.targetingMode.characterGridX !== undefined && state.targetingMode.characterGridY !== undefined) {
          console.log('[Targeting] Using characterGridX/Y from targeting mode payload');
          attacker = { ...attacker, gridX: state.targetingMode.characterGridX, gridY: state.targetingMode.characterGridY };
        }
      }

      if (!attacker) {
        console.warn('[Targeting] Attacker not found:', state.targetingMode.characterId);
        return;
      }

      // Verify attacker has grid position
      if (attacker.gridX === undefined || attacker.gridY === undefined) {
        console.warn('[Targeting] Attacker missing gridX/gridY:', attacker.id, attacker);

        // Try to find by NAME in state.characters (token might have different ID than playerCharacter)
        if (attacker.name) {
          const charByName = state.characters.find(c => c.name === attacker.name);
          if (charByName && charByName.gridX !== undefined) {
            console.log('[Targeting] Found attacker by name:', attacker.name, charByName.gridX, charByName.gridY);
            attacker = { ...attacker, gridX: charByName.gridX, gridY: charByName.gridY };
          }
        }
      }

      // Still no position? Try enemies array as last resort
      if (attacker.gridX === undefined || attacker.gridY === undefined) {
        const enemyData = state.enemies?.find(e => e.id === state.targetingMode.characterId);
        if (enemyData && enemyData.gridX !== undefined) {
          attacker = { ...attacker, gridX: enemyData.gridX, gridY: enemyData.gridY };
        }
      }

      // Final check - if still no position, abort
      if (attacker.gridX === undefined || attacker.gridY === undefined) {
        console.error('[Targeting] Cannot find grid position for attacker after all fallbacks - aborting');
        dispatch({ type: 'CANCEL_ALL_MODES' });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: 'Error: Character position not found. Please select the character token on the map first.',
            type: 'system',
            timestamp: Date.now()
          }
        });
        return;
      }

      const allEntities = [...state.characters, ...state.enemies];
      const clickedTarget = allEntities.find(
        entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
      );

      // Calculate distance to target using Chebyshev distance for grid-based range
      // In D&D 5e, diagonal adjacent squares are still 5ft away (1 square)
      // For Large+ creatures, calculate distance to the NEAREST occupied cell, not just gridX/gridY
      const targetX = clickedTarget ? clickedTarget.gridX : pos.gridX;
      const targetY = clickedTarget ? clickedTarget.gridY : pos.gridY;

      // Get creature sizes for both attacker and target
      const attackerSize = attacker.size?.toUpperCase?.() || attacker.size || 'M';
      const targetSize = clickedTarget?.size?.toUpperCase?.() || clickedTarget?.size || 'M';

      // Calculate size in grid squares (Medium=1, Large=2, Huge=3, Gargantuan=4)
      const getSizeInSquares = (size) => {
        const sizeMap = { 'T': 0.5, 'S': 1, 'M': 1, 'L': 2, 'H': 3, 'G': 4 };
        return sizeMap[size] || 1;
      };

      const attackerSizeSquares = getSizeInSquares(attackerSize);
      const targetSizeSquares = getSizeInSquares(targetSize);

      // For range calculation, find the minimum distance between any occupied cells
      // Attacker occupies cells from (gridX, gridY) to (gridX + size - 1, gridY + size - 1)
      // Same for target
      let minDistance = Infinity;

      for (let ax = 0; ax < attackerSizeSquares; ax++) {
        for (let ay = 0; ay < attackerSizeSquares; ay++) {
          for (let tx = 0; tx < targetSizeSquares; tx++) {
            for (let ty = 0; ty < targetSizeSquares; ty++) {
              const attackerCellX = attacker.gridX + ax;
              const attackerCellY = attacker.gridY + ay;
              const targetCellX = targetX + tx;
              const targetCellY = targetY + ty;

              const dx = Math.abs(attackerCellX - targetCellX);
              const dy = Math.abs(attackerCellY - targetCellY);
              // Chebyshev distance: diagonals count as 1 square (5ft)
              const cellDistance = Math.max(dx, dy);

              if (cellDistance < minDistance) {
                minDistance = cellDistance;
              }
            }
          }
        }
      }

      const distance = minDistance;
      const maxRange = state.targetingMode.range || 6;

      // Range validation
      if (distance > maxRange) {
        console.warn(`[GameBoard] Target out of range: ${distance} > ${maxRange}`);
        return;
      }

      // ========== HELP ACTION (Phase 5) ==========
      // Help action can either:
      // 1. Grant advantage to an ally's next attack (or disadvantage to attacks against an enemy)
      // 2. Stabilize a dying ally (0 HP or below) with a DC 10 Medicine check
      if (state.targetingMode.attackType === 'help') {
        if (!clickedTarget) {
          console.log('[Help] No target clicked');
          return;
        }

        // Help action grants advantage - can target allies (for their attack) or enemies (to help allies attack them)
        const isFriendly = clickedTarget.isPlayer === attacker.isPlayer;

        // Check if target is dying (0 HP or below) - can attempt to stabilize
        const targetCurrentHP = clickedTarget.hp ?? clickedTarget.hitPoints?.current ?? 0;
        const isDying = targetCurrentHP <= 0 && isFriendly;

        if (isDying) {
          // STABILIZE A DYING ALLY - DC 10 Medicine check
          // Calculate Medicine modifier for the helper
          const wisMod = Math.floor(((attacker.abilityScores?.wisdom?.base || attacker.abilityScores?.wisdom || 10) - 10) / 2);
          const profBonus = attacker.proficiencyBonus || Math.ceil(1 + (attacker.level || 1) / 4);
          const hasMedicineProficiency = attacker.skills?.medicine?.proficient || false;
          const medicineBonus = wisMod + (hasMedicineProficiency ? profBonus : 0);

          // Roll the Medicine check
          const medicineRoll = Math.floor(Math.random() * 20) + 1;
          const medicineTotal = medicineRoll + medicineBonus;
          const isCrit = medicineRoll === 20;
          const isFumble = medicineRoll === 1;
          const DC = 10;
          const success = isCrit || (!isFumble && medicineTotal >= DC);

          if (success) {
            // Stabilize the target - remove dying condition, set to stable
            dispatch({
              type: 'ADD_CONDITION',
              payload: {
                entityId: clickedTarget.id,
                condition: 'stable',
                duration: -1, // Until healed or takes damage
                source: 'Stabilized by Help Action'
              }
            });

            // Remove unconscious/dying if present (they're stable now but still at 0 HP)
            dispatch({
              type: 'REMOVE_CONDITION',
              payload: {
                entityId: clickedTarget.id,
                condition: 'dying'
              }
            });
          }

          // Use the action
          dispatch({ type: 'USE_ACTION' });

          // Show result popup
          dispatch({
            type: 'SHOW_ACTION_RESULT_POPUP',
            payload: {
              actorName: attacker.name || attacker.role,
              actionName: 'Stabilize',
              actionIcon: '🩹',
              targetName: clickedTarget.name || clickedTarget.role,
              result: isCrit ? 'CRITICAL SUCCESS!' : isFumble ? 'CRITICAL FAILURE!' :
                success ? `Stabilized! (${medicineTotal} vs DC ${DC})` : `Failed! (${medicineTotal} vs DC ${DC})`,
              isSuccess: success,
              rollDetails: {
                roll: medicineRoll,
                modifier: medicineBonus,
                total: medicineTotal,
                dc: DC
              }
            }
          });

          // Log to chat with roll data
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: attacker.name || 'Character',
              content: success
                ? `stabilizes ${clickedTarget.name || 'the dying ally'}!`
                : `fails to stabilize ${clickedTarget.name || 'the dying ally'}...`,
              type: 'combat',
              timestamp: Date.now(),
              rollData: {
                dice: '1d20',
                rolls: [medicineRoll],
                modifier: medicineBonus,
                total: medicineTotal,
                isCrit,
                isFumble,
                dc: DC,
                success
              }
            }
          });

          // Clear targeting mode
          dispatch({ type: 'CANCEL_ALL_MODES' });
          return;
        }

        // STANDARD HELP - Grant advantage
        // Apply the help advantage
        dispatch({
          type: 'APPLY_HELP_ADVANTAGE',
          payload: {
            targetId: clickedTarget.id,
            helperId: attacker.id,
            duration: 1 // Until target's next attack or end of helper's next turn
          }
        });

        // Use the action
        dispatch({ type: 'USE_ACTION' });

        // Show result popup
        dispatch({
          type: 'SHOW_ACTION_RESULT_POPUP',
          payload: {
            actorName: attacker.name || attacker.role,
            actionName: 'Help',
            actionIcon: '🤝',
            targetName: clickedTarget.name || clickedTarget.role,
            result: isFriendly
              ? `${clickedTarget.name || 'Ally'} has advantage on their next attack!`
              : `Allies have advantage attacking ${clickedTarget.name || 'Target'}!`,
            isSuccess: true
          }
        });

        // Log to chat
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: attacker.name || 'Character',
            content: isFriendly
              ? `helps ${clickedTarget.name || 'an ally'}! They have advantage on their next attack.`
              : `distracts ${clickedTarget.name || 'the enemy'}! Allies have advantage attacking them.`,
            type: 'combat',
            timestamp: Date.now()
          }
        });

        // Clear targeting mode
        dispatch({ type: 'CANCEL_ALL_MODES' });
        return;
      }

      // ========== ENHANCED TARGETING (Phase 2) ==========
      // If targeting mode has enhanced action data, use pending action confirmation system
      if (state.targetingMode.actionData || state.targetingMode.actionType) {
        // Must click on a valid target (entity)
        if (!clickedTarget) {
          console.log('[Targeting] No target entity clicked');
          return;
        }

        // Hide the "Select a target" popup when target is clicked
        dispatch({ type: 'HIDE_ACTION_RESULT_POPUP' });

        // Determine if this is friendly fire
        const isFriendlyFire = clickedTarget.isPlayer === attacker.isPlayer;

        // Create pending action for confirmation popup
        const pendingAction = {
          type: state.targetingMode.actionType || state.targetingMode.attackType?.toUpperCase() || 'WEAPON_ATTACK',
          actionData: state.targetingMode.actionData,
          actorId: attacker.id,
          actorName: attacker.name || attacker.role,
          actorToken: attacker.portraitPath,
          targetId: clickedTarget.id,
          targetName: clickedTarget.name || clickedTarget.role,
          targetToken: clickedTarget.portraitPath,
          isFriendlyFire,
          actionIcon: state.targetingMode.actionIcon,
          actionName: state.targetingMode.actionName || state.targetingMode.actionData?.name,
          damage: state.targetingMode.damageDice,
          damageType: state.targetingMode.damageType,
          range: `${Math.round(distance * 5)} ft`,
          spellLevel: state.targetingMode.spellLevel,
          attackBonus: state.targetingMode.attackBonus,
          // Include HUD corner for proper popup positioning
          hudCorner: state.targetingMode.hudCorner
        };

        console.log('[Targeting] Setting pending action:', pendingAction);

        // Dispatch pending action - confirmation popup will appear
        dispatch({
          type: 'SET_PENDING_ACTION',
          payload: pendingAction
        });

        return;
      }

      // ========== LEGACY TARGETING (Grenades, etc.) ==========
      if (state.targetingMode.attackType === 'grenade') {
        // Allow targeting either a grid position or an entity's position
        let grenadeTargetX = pos.gridX;
        let grenadeTargetY = pos.gridY;

        // If clicked on an entity, use its grid position
        if (clickedTarget) {
          grenadeTargetX = clickedTarget.gridX;
          grenadeTargetY = clickedTarget.gridY;
        }

        // Grenade targeting - can target location or entity
        const combatSystem = new CombatSystem(state, dispatch, animationManager);
        const grenadeResult = await combatSystem.performThrowGrenade(attacker, grenadeTargetX, grenadeTargetY);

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
        // Legacy ranged/melee attacks on enemy tokens (without enhanced action data)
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
      // Use isClickWithinTokenBounds for consistency with mouseDown detection
      const clickedEntity = allEntities.find(
        entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
      );

      // Check if there's a floor item cache at the destination - don't auto-move there
      // This allows users to interact with floor items (long press for tooltip)
      const floorItemAtDestination = (state.floorItemCaches || []).find(
        cache => cache.gridX === pos.gridX && cache.gridY === pos.gridY
      );

      // Check if clicking on a door - don't move tokens when interacting with doors
      const clickedDoor = checkDoorClick(pos.worldX, pos.worldY, state, canvasRef, videoRef);

      if (!clickedEntity && !floorItemAtDestination && !clickedDoor && state.selectedChar) {
        if (blockAdventureTokenControl(state.selectedChar)) {
          return;
        }

        if (blockIfNoTurnMovementRemaining(state.selectedChar)) {
          return;
        }

        // Check if character is dying/unconscious
        const currentHp = typeof state.selectedChar.hp === 'number' ? state.selectedChar.hp : (state.selectedChar.hitPoints?.current ?? 0);
        if (currentHp <= 0) {
          console.warn('Cannot move unconscious character');
          notifications.error(`${state.selectedChar.name} is unconscious!`, { duration: 2000 });
          return;
        }

        // Validate movement with pathfinding
        const path = findPath(
          state.selectedChar.gridX,
          state.selectedChar.gridY,
          pos.gridX,
          pos.gridY,
          allWalls,
          getTurnMovementPathLimit(state.selectedChar, 999),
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
          // ========== OPPORTUNITY ATTACK CHECK ==========
          const allEntities = [...state.characters, ...state.enemies];
          const oaResult = OpportunityAttackManager.checkForOpportunityAttacks(state.selectedChar, path, allEntities, state.usedReactionsThisRound);

          if (oaResult) {
            console.warn('[Opportunity Attack] DETECTED in CLICK mode!', oaResult);

            // Dispatch the interrupt
            dispatch({
              type: 'TRIGGER_OPPORTUNITY_ATTACK',
              payload: oaResult
            });

            // Allow movement to continue physically for now if valid?
            // Actually, we should STOP movement until resolved.
            // But if we return here, the character stays in place.
            return;
          }

          // Check if target position is occupied by another token (D&D 5e: can't end move on occupied square)
          const creatureSize = state.selectedChar.size;
          const isLargeCreature = creatureSize && ['L', 'H', 'G'].includes((typeof creatureSize === 'string' ? creatureSize : 'M').toUpperCase());
          const allEntitiesForOverlap = [...state.characters, ...state.enemies];

          if (isLargeCreature) {
            // Validate that the large creature can occupy the target position (walls + token overlap)
            const canOccupy = canLargeCreatureOccupyPosition(
              pos.gridX, pos.gridY, creatureSize,
              allWalls, state.gridSize, state.gridOffsetX, state.gridOffsetY,
              state.mapDataDimensions, state.settings.physicalGridSize === 'freegrid',
              canvasRef.current, state.gridConfiguration,
              allEntitiesForOverlap, state.selectedChar.id
            );

            if (!canOccupy) {
              console.warn('Large creature cannot occupy target position - blocked by walls or other tokens');
              notifications.warning('Cannot move there - target area is blocked!', { duration: 3000 });
              return;
            }
          } else {
            // For medium/small/tiny creatures, check token overlap at destination
            if (isPositionOccupiedByToken(pos.gridX, pos.gridY, creatureSize || 'M', allEntitiesForOverlap, state.selectedChar.id)) {
              console.warn('Cannot end movement on occupied square');
              notifications.warning('Cannot move there - space is occupied!', { duration: 3000 });
              return;
            }
          }

          const fromX = state.selectedChar.gridX;
          const fromY = state.selectedChar.gridY;

          moveCharacter(pos.gridX, pos.gridY);

          if (shouldRequireMoveConfirmation(state.selectedChar)) {
            dispatch({
              type: 'SET_PENDING_MOVEMENT',
              payload: {
                characterId: state.selectedChar.id,
                fromX,
                fromY,
                toX: pos.gridX,
                toY: pos.gridY,
                timestamp: Date.now()
              }
            });
          } else {
            commitMovementWithoutConfirmation(state.selectedChar, fromX, fromY, pos.gridX, pos.gridY);
            // handleProximityPickup(state.selectedChar.id, pos.gridX, pos.gridY, path); // Removed
          }
        }
      }
    }

    if (state.settings.movementMode === 'click_drag' && !isDragging && state.selectedChar) {
      const allEntities = [...state.characters, ...state.enemies];
      // Use isClickWithinTokenBounds for consistency with mouseDown detection
      const clickedEntity = allEntities.find(
        entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
      );

      // Check if there's a floor item cache at the destination - don't auto-move there
      // This allows users to interact with floor items (long press for tooltip)
      const floorItemAtDestination = (state.floorItemCaches || []).find(
        cache => cache.gridX === pos.gridX && cache.gridY === pos.gridY
      );

      // Check if clicking on a door - don't move tokens when interacting with doors
      const clickedDoor = checkDoorClick(pos.worldX, pos.worldY, state, canvasRef, videoRef);

      if (!clickedEntity && !floorItemAtDestination && !clickedDoor) {
        if (blockAdventureTokenControl(state.selectedChar)) {
          return;
        }

        if (blockIfNoTurnMovementRemaining(state.selectedChar)) {
          return;
        }

        // Validate movement with pathfinding
        const path = findPath(
          state.selectedChar.gridX,
          state.selectedChar.gridY,
          pos.gridX,
          pos.gridY,
          allWalls,
          getTurnMovementPathLimit(state.selectedChar, 999),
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
          const fromX = state.selectedChar.gridX;
          const fromY = state.selectedChar.gridY;

          moveCharacter(pos.gridX, pos.gridY);

          if (shouldRequireMoveConfirmation(state.selectedChar)) {
            dispatch({
              type: 'SET_PENDING_MOVEMENT',
              payload: {
                characterId: state.selectedChar.id,
                fromX,
                fromY,
                toX: pos.gridX,
                toY: pos.gridY,
                timestamp: Date.now()
              }
            });
          } else {
            commitMovementWithoutConfirmation(state.selectedChar, fromX, fromY, pos.gridX, pos.gridY);
            // handleProximityPickup(state.selectedChar.id, pos.gridX, pos.gridY, path); // Removed
          }
        }
      }
    }

    if ((state.settings.movementMode === 'drag' || state.settings.movementMode === 'click_drag') && isDragging && draggedCharacter && dragCurrentPos) {
      // Get current network role from state
      const currentRole = state.network?.currentRole || ROLES.GAMEMASTER; // Default to GM if not connected

      // Check if user has permission to move this character
      if (!canPerformAction(currentRole, 'move_token', draggedCharacter)) {
        console.log('[Drag Movement] Permission denied for role:', currentRole, 'character:', draggedCharacter?.name);
        // Reset drag state immediately
        setIsDragOutsideRange(false);
        setIsDragging(false);
        setDraggedCharacter(null);
        setDragStartPos(null);
        setDragCurrentPos(null);
        return;
      }

      // Check if character is dying/unconscious - cancel drag and show message
      const currentHp = typeof draggedCharacter.hp === 'number' ? draggedCharacter.hp : (draggedCharacter.hitPoints?.current ?? 0);
      if (currentHp <= 0) {
        // Cancel the drag immediately
        setIsDragOutsideRange(false);
        setIsDragging(false);
        setDraggedCharacter(null);
        setDragStartPos(null);
        setDragCurrentPos(null);

        // Show message that dying characters can't move
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `${draggedCharacter.name || 'This character'} is dying and cannot move!`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        return;
      }

      if (blockAdventureTokenControl(draggedCharacter)) {
        setIsDragOutsideRange(false);
        setIsDragging(false);
        setDraggedCharacter(null);
        setDragStartPos(null);
        setDragCurrentPos(null);
        return;
      }

      if (blockIfNoTurnMovementRemaining(draggedCharacter)) {
        setIsDragOutsideRange(false);
        setIsDragging(false);
        setDraggedCharacter(null);
        setDragStartPos(null);
        setDragCurrentPos(null);
        return;
      }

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
            notifications.warning('Outside movement range!', { duration: 2000 });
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
            getTurnMovementPathLimit(draggedCharacter, 999),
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
          // ========== OPPORTUNITY ATTACK CHECK ==========
          const allEntities = [...state.characters, ...state.enemies];
          const oaResult = OpportunityAttackManager.checkForOpportunityAttacks(draggedCharacter, path, allEntities, state.usedReactionsThisRound);

          if (oaResult) {
            console.warn('[Opportunity Attack] DETECTED in DRAG mode!', oaResult);

            // Dispatch the interrupt
            dispatch({
              type: 'TRIGGER_OPPORTUNITY_ATTACK',
              payload: oaResult
            });

            // Reset drag state to prevent accidental drop
            setIsDragging(false);
            setDraggedCharacter(null);
            setDragStartPos(null);
            setDragCurrentPos(null);

            return;
          }

          // Check if target position is occupied by another token (D&D 5e: can't end move on occupied square)
          const creatureSize = draggedCharacter.size;
          const isLargeCreature = creatureSize && ['L', 'H', 'G'].includes((typeof creatureSize === 'string' ? creatureSize : 'M').toUpperCase());
          const allEntitiesForOverlap = [...state.characters, ...state.enemies];

          if (isLargeCreature) {
            // Validate that the large creature can occupy the target position (walls + token overlap)
            const canOccupy = canLargeCreatureOccupyPosition(
              finalGridX, finalGridY, creatureSize,
              allWalls, state.gridSize, state.gridOffsetX, state.gridOffsetY,
              state.mapDataDimensions, state.settings.physicalGridSize === 'freegrid',
              canvasRef.current, state.gridConfiguration,
              allEntitiesForOverlap, draggedCharacter.id
            );

            if (!canOccupy) {
              console.warn('Large creature cannot occupy target position - blocked by walls or other tokens');
              notifications.warning('Cannot move there - target area is blocked!', { duration: 3000 });

              // Reset drag state since we are returning early
              setIsDragOutsideRange(false);
              setIsDragging(false);
              setDraggedCharacter(null);
              setDragStartPos(null);
              setDragCurrentPos(null);
              return;
            }
          } else {
            // For medium/small/tiny creatures, check token overlap at destination
            if (isPositionOccupiedByToken(finalGridX, finalGridY, creatureSize || 'M', allEntitiesForOverlap, draggedCharacter.id)) {
              console.warn('Cannot end movement on occupied square');
              notifications.warning('Cannot move there - space is occupied!', { duration: 3000 });

              // Reset drag state since we are returning early
              setIsDragOutsideRange(false);
              setIsDragging(false);
              setDraggedCharacter(null);
              setDragStartPos(null);
              setDragCurrentPos(null);
              return;
            }
          }

          const fromX = draggedCharacter.gridX;
          const fromY = draggedCharacter.gridY;

          moveCharacter(finalGridX, finalGridY);

          if (shouldRequireMoveConfirmation(draggedCharacter)) {
            dispatch({
              type: 'SET_PENDING_MOVEMENT',
              payload: {
                characterId: draggedCharacter.id,
                fromX,
                fromY,
                toX: finalGridX,
                toY: finalGridY,
                timestamp: Date.now()
              }
            });
          } else {
            commitMovementWithoutConfirmation(draggedCharacter, fromX, fromY, finalGridX, finalGridY);
            // handleProximityPickup(draggedCharacter.id, finalGridX, finalGridY, path); // Removed
          }
        } else {
          console.warn('Pathfinding failed, token not moved');
        }
      }
    }

    // Reset drag state (always run on release to ensure UI consistency)
    setIsDragOutsideRange(false);
    setIsDragging(false);
    setDraggedCharacter(null);
    setDragStartPos(null);
    setDragCurrentPos(null);
  };

  /**
   * Process an item drop at specific screen coordinates
   * Supports monsters, characters, and compendium items
   */
  const processDropAtPosition = useCallback((data, clientX, clientY) => {
    // Get current network role from state
    const currentRole = state.network?.currentRole || ROLES.GAMEMASTER;

    try {
      // Normalize data structure - handle both raw and wrapped payloads
      const actualData = data.data || data;
      const itemType = data.type || actualData.type || data.compendiumType || data.itemType;

      console.log('[Drop Handler] Processing drop:', { itemType, name: actualData.name || actualData.monster?.name });

      // 1. Handle Monster Drops
      if ((itemType === 'monster' || itemType === 'COMPENDIUM_MONSTER') && (actualData.monster || actualData)) {
        const monsterData = actualData.monster || actualData;

        // Check permissions for spawning monsters
        if (!canPerformAction(currentRole, 'spawn_monster')) {
          console.log('[Drop Handler] Permission denied for spawning monsters. Role:', currentRole);
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `Permission denied: ${currentRole}s cannot spawn monsters.`,
              type: 'system',
              timestamp: Date.now()
            }
          });
          notifications.error('Permission denied to spawn monsters.');
          return;
        }

        const gridPos = getGridPosition(clientX, clientY, state, canvasRef, videoRef);

        if (gridPos && gridPos.gridX >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || gridPos.gridX < state.gridConfiguration.gridColumns) &&
          gridPos.gridY >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || gridPos.gridY < state.gridConfiguration.gridRows)) {

          // Get monster size for collision checking
          const sizeMap = { 'T': 1, 'S': 1, 'M': 1, 'L': 2, 'H': 3, 'G': 4 };
          const monsterSize = monsterData.size || 'M';
          const tokenWidth = sizeMap[monsterSize] || 1;
          const tokenHeight = sizeMap[monsterSize] || 1;

          // Build set of all occupied cells
          const occupiedCells = new Set();
          [...state.characters, ...state.enemies].forEach(entity => {
            if (entity.gridX === undefined || entity.gridY === undefined) return;
            const entitySize = sizeMap[entity.size] || 1;
            for (let dx = 0; dx < entitySize; dx++) {
              for (let dy = 0; dy < entitySize; dy++) {
                occupiedCells.add(`${entity.gridX + dx},${entity.gridY + dy}`);
              }
            }
          });

          // Check for overlaps
          const wouldOverlap = (x, y) => {
            for (let dx = 0; dx < tokenWidth; dx++) {
              for (let dy = 0; dy < tokenHeight; dy++) {
                if (occupiedCells.has(`${x + dx},${y + dy}`)) {
                  return true;
                }
              }
            }
            return false;
          };

          let finalX = gridPos.gridX;
          let finalY = gridPos.gridY;

          if (wouldOverlap(finalX, finalY)) {
            // Spiral search for nearest free cell
            let found = false;
            for (let radius = 1; radius <= 10 && !found; radius++) {
              for (let dx = -radius; dx <= radius && !found; dx++) {
                for (let dy = -radius; dy <= radius && !found; dy++) {
                  if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
                  const testX = gridPos.gridX + dx;
                  const testY = gridPos.gridY + dy;
                  if (testX < 0 || testY < 0) continue;
                  if (testX + tokenWidth > state.gridConfiguration.gridColumns) continue;
                  if (testY + tokenHeight > state.gridConfiguration.gridRows) continue;
                  if (!wouldOverlap(testX, testY)) {
                    finalX = testX;
                    finalY = testY;
                    found = true;
                  }
                }
              }
            }
            if (!found) {
              notifications.warning(`No space found to place ${monsterData.name}.`);
              return;
            }
          }

          const enemyId = `enemy-${Date.now()}-${state.enemies.length}`;
          const newEnemy = {
            id: enemyId,
            name: monsterData.name,
            source: monsterData.source,
            role: monsterData.type || 'Monster',
            gridX: finalX,
            gridY: finalY,
            themeColor: '#FF0000',
            hp: monsterData.hp || 10,
            maxHp: monsterData.hp || 10,
            isPlayer: false,
            aiType: 'aggressive_melee',
            attackRange: 1,
            attackDamage: '1d8',
            portraitPath: monsterData.portrait || '/assets/enemytokens/soldier1.png',
            framePath: '/assets/frame/token-frame-red.png',
            skills: {
              melee: { dice: '1d12', modifier: 0 },
              ranged: { dice: '1d12', modifier: 0 },
              agility: { dice: '1d12', modifier: 0 },
              tech: { dice: '1d12', modifier: 0 },
              stealth: { dice: '1d12', modifier: 0 },
              survival: { dice: '1d12', modifier: 0 }
            },
            stats: monsterData.stats,
            cr: monsterData.cr,
            ac: monsterData.ac,
            size: monsterData.size,
            speed: monsterData.speed,
            actions: monsterData.actions || monsterData.action || [],
            traits: monsterData.traits || monsterData.trait || [],
            bonusActions: monsterData.bonusActions || monsterData.bonus || [],
            reactions: monsterData.reactions || monsterData.reaction || [],
            legendaryActions: monsterData.legendaryActions || monsterData.legendary || [],
            spellcasting: monsterData.spellcasting || [],
            abilityScores: monsterData.abilityScores || monsterData.abilities,
            senses: monsterData.senses
          };
          addEnemy(newEnemy);
          notifications.success(`Spawned ${monsterData.name}.`);
        }
      }
      // 2. Handle Character Drops
      else if (itemType === 'character' && (actualData.character || actualData)) {
        const charData = actualData.character || actualData;
        const gridPos = getGridPosition(clientX, clientY, state, canvasRef, videoRef);

        if (gridPos && gridPos.gridX >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || gridPos.gridX < state.gridConfiguration.gridColumns) &&
          gridPos.gridY >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || gridPos.gridY < state.gridConfiguration.gridRows)) {

          const characterTokenId = charData.id || `character-token-${Date.now()}-${state.characters.length}`;
          const existingToken = state.characters.find(c => c.id === characterTokenId);

          if (existingToken) {
            notifications.warning(`${charData.name} is already on the board.`);
            return;
          }

          const newCharacterToken = {
            id: characterTokenId,
            name: charData.name,
            gridX: gridPos.gridX,
            gridY: gridPos.gridY,
            themeColor: charData.themeColor || '#4A90E2',
            hp: charData.hp,
            hitPoints: { current: charData.hp, max: charData.maxHp },
            maxHp: charData.maxHp,
            ac: (typeof charData.ac === 'number') ? charData.ac : (charData.ac?.total || charData.ac?.value || 10),
            armorClass: charData.ac,
            stats: charData.stats,
            level: charData.level,
            race: charData.race,
            class: charData.class,
            isPlayer: true,
            portraitPath: charData.portraitPath,
            framePath: charData.framePath,
            tokenImage: charData.tokenImage,
            skills: {
              melee: { dice: '1d20', modifier: Math.floor(((charData.stats?.strength?.base || 10) - 10) / 2) },
              ranged: { dice: '1d20', modifier: Math.floor(((charData.stats?.dexterity?.base || 10) - 10) / 2) },
              agility: { dice: '1d20', modifier: Math.floor(((charData.stats?.dexterity?.base || 10) - 10) / 2) },
              tech: { dice: '1d20', modifier: Math.floor(((charData.stats?.intelligence?.base || 10) - 10) / 2) },
              stealth: { dice: '1d20', modifier: Math.floor(((charData.stats?.dexterity?.base || 10) - 10) / 2) },
              survival: { dice: '1d20', modifier: Math.floor(((charData.stats?.wisdom?.base || 10) - 10) / 2) }
            }
          };
          addCharacterToken(newCharacterToken);
          notifications.success(`Added ${charData.name} to the board.`);
        }
      }
      // 3. Handle Compendium Item Drops (as floor items)
      else if ([
        'COMPENDIUM_ITEM', 'item', 'weapon', 'armor',
        'COMPENDIUM_SPELL', 'spell',
        'COMPENDIUM_FEAT', 'feat',
        'COMPENDIUM_RACE', 'race',
        'COMPENDIUM_CLASS', 'class',
        'COMPENDIUM_BACKGROUND', 'background'
      ].includes(itemType)) {
        const gridPos = getGridPosition(clientX, clientY, state, canvasRef, videoRef);
        if (gridPos && gridPos.gridX >= 0 && gridPos.gridY >= 0) {
          // Check if this is a spell — convert to Spell Scroll
          const isSpell = ['COMPENDIUM_SPELL', 'spell'].includes(itemType);

          let finalItem;
          if (isSpell) {
            // Convert spell to a Spell Scroll item
            const spellName = actualData.name || 'Unknown Spell';
            const spellLevel = actualData.level ?? 0;
            const levelLabel = spellLevel === 0 ? 'Cantrip' : `Level ${spellLevel}`;
            finalItem = {
              name: `Spell Scroll: ${spellName}`,
              type: 'Scroll',
              subtype: 'Spell Scroll',
              icon: '📜',
              rarity: spellLevel <= 1 ? 'common' : spellLevel <= 3 ? 'uncommon' : spellLevel <= 5 ? 'rare' : spellLevel <= 7 ? 'very rare' : 'legendary',
              weight: 0,
              description: `A spell scroll containing ${spellName} (${levelLabel}). A creature that can read the scroll can use an action to cast the spell.`,
              spellData: actualData,
              _isSpellScroll: true,
              _compendiumSource: { type: 'spell', original: actualData }
            };
          } else {
            // Normalize regular items
            const normalizedItem = transformCompendiumItem(actualData);
            finalItem = normalizedItem || actualData;
          }

          dispatch({
            type: 'DROP_FLOOR_ITEM',
            payload: {
              item: finalItem,
              gridX: gridPos.gridX,
              gridY: gridPos.gridY,
              droppedBy: 'Compendium'
            }
          });
          notifications.success(`Dropped ${finalItem.name || 'item'} on the floor.`);
        }
      } else {
        console.warn('[Drop Handler] Unrecognized drop type:', itemType, actualData);
      }
    } catch (err) {
      console.error('[Drop Handler] Error processing drop:', err);
    }
  }, [state, canvasRef, videoRef, addEnemy, addCharacterToken, dispatch, notifications]);

  const handleDragEnter = useCallback((e) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files') || e.dataTransfer.types.includes('application/json')) {
      setIsDragOver(true);
    }
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files') || e.dataTransfer.types.includes('application/json')) {
      setIsDragOver(true);
    }
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    try {
      // 1. Process internal application drags (e.g., from the Compendium) first
      const draggedData = e.dataTransfer.getData('application/json');
      if (draggedData) {
        const data = JSON.parse(draggedData);

        // Handle map drops from the adventure compilation tab
        if (data.type === 'map' && data.data?.mapPath) {
          if (window.confirm("Load this map? Unsaved changes will be lost.")) {
            dispatch({ type: 'SET_MAP', payload: data.data.mapPath });
          }
          return;
        }

        processDropAtPosition(data, e.clientX, e.clientY);
        return; // Successfully handled internal drop, exit early
      }

      // 2. Check for OS-level file drops (map images/videos and JSON walls)
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        let mapFile = null;
        let videoFile = null;
        let imageFile = null;
        let jsonFile = null;
        Array.from(e.dataTransfer.files).forEach(f => {
          if (f.type.startsWith('video/')) videoFile = f;
          else if (f.type.startsWith('image/')) imageFile = f;
          else if (f.name.endsWith('.json')) jsonFile = f;
        });
        // Videos go straight to the map path (no "show to players" option).
        if (videoFile) mapFile = videoFile;

        if (imageFile) {
          const reader = new FileReader();
          reader.onload = () => {
            dispatch({
              type: 'SET_PENDING_IMAGE_DROP',
              payload: {
                dataUrl: reader.result,
                name: imageFile.name,
                mapPath: imageFile.path ? normalizePathForRenderer(imageFile.path) : null
              }
            });
          };
          reader.onerror = () => {
            console.error('[Drop Handler] Failed to read image file');
          };
          reader.readAsDataURL(imageFile);
        }

        if ((mapFile || jsonFile) && !imageFile) {
          if (window.confirm("Are you sure you want to load this map? Unsaved changes will be lost.")) {
            if (mapFile) {
              const finalMapPath = normalizePathForRenderer(mapFile.path);
              dispatch({ type: 'SET_MAP', payload: finalMapPath });
            }
            if (jsonFile) {
              jsonFile.text().then(text => {
                try {
                  const rawData = JSON.parse(text);
                  import('../../utils/jsonWallLoader').then(({ parseJsonWallData }) => {
                    const parsed = parseJsonWallData(rawData);
                    if (parsed) {
                      dispatch({ type: 'LOAD_CUSTOM_JSON_WALLS', payload: parsed });
                    }
                  });
                } catch (err) {
                  console.error('[Drop Handler] Failed to parse JSON walls:', err);
                }
              });
            }
          }
        }
      }
    } catch (error) {
      console.error('[Drop Handler] Failed to parse drop data:', error);
    }
  }, [processDropAtPosition]);

  // Mouse wheel zoom
  // Uses refs for zoom/pan values to avoid stale closure issues when state changes frequently
  const handleWheel = useCallback((e) => {
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Read current values from refs (always up-to-date)
    const currentZoom = zoomScaleRef.current;
    const currentPanX = panOffsetXRef.current;
    const currentPanY = panOffsetYRef.current;

    // Debug: Check for invalid zoom values
    if (typeof currentZoom !== 'number' || isNaN(currentZoom) || currentZoom <= 0) {
      console.error('[handleWheel] Invalid currentZoom:', currentZoom, 'Resetting to 1.0');
      zoomScaleRef.current = 1.0;
      return;
    }

    // Zoom factor (min 1.0 = default view, max 3.0)
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    const newZoom = Math.min(Math.max(currentZoom * zoomFactor, 1.0), 3.0);

    // Calculate zoom to cursor position
    const worldXBefore = (mouseX - currentPanX) / currentZoom;
    const worldYBefore = (mouseY - currentPanY) / currentZoom;

    const worldXAfter = (mouseX - currentPanX) / newZoom;
    const worldYAfter = (mouseY - currentPanY) / newZoom;

    let panX = currentPanX + (worldXAfter - worldXBefore) * newZoom;
    let panY = currentPanY + (worldYAfter - worldYBefore) * newZoom;

    // Smoothly interpolate pan back to (0, 0) as zoom approaches 1.0
    // When zoom is between 1.0 and 1.2, interpolate pan offset
    if (newZoom < 1.2) {
      const interpolationFactor = (newZoom - 1.0) / 0.2; // 0 at zoom 1.0, 1 at zoom 1.2
      panX = panX * interpolationFactor;
      panY = panY * interpolationFactor;
    }

    // Constrain pan to prevent black bars
    const constrained = constrainPan(panX, panY, newZoom, canvasRef);

    // CRITICAL: Update refs immediately BEFORE the state update
    // This ensures the next wheel event (which can fire before useEffect runs) has the correct values
    zoomScaleRef.current = newZoom;
    panOffsetXRef.current = constrained.x;
    panOffsetYRef.current = constrained.y;

    updateZoom(newZoom);
    updatePan(constrained.x, constrained.y);
  }, [updateZoom, updatePan]);

  // Track touch identifier for dragging
  const touchDragIdRef = useRef(null);

  // Touch long press start position
  const touchLongPressStartPos = useRef(null);

  // Touch handlers for pinch zoom, dummy tokens, AND token dragging
  const handleTouchStart = useCallback((e) => {
    // Two-finger pinch zoom
    if (e.touches.length === 2) {
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );
      lastTouchDistanceRef.current = distance;
      return;
    }

    // Single touch
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const pos = getGridPosition(touch.clientX, touch.clientY, state, canvasRef, videoRef);
      if (!pos) return;

      // Get current network role from state
      const currentRole = state.network?.currentRole || ROLES.GAMEMASTER; // Default to GM if not connected

      // Clear any existing touch long press timeout
      if (touchLongPressTimeoutRef.current) {
        clearTimeout(touchLongPressTimeoutRef.current);
        touchLongPressTimeoutRef.current = null;
      }

      // Store touch start position for long press detection
      touchLongPressStartPos.current = { x: touch.clientX, y: touch.clientY };

      // Check for Floor Item Caches First (before dummy tokens and regular tokens)
      const touchCaches = state.floorItemCaches || [];
      if (touchCaches.length > 0) {
        const touchedCache = touchCaches.find(cache =>
          isClickWithinFloorItemBounds(pos.worldX, pos.worldY, cache, state)
        );

        if (touchedCache) {
          // Clear hover state on touch (if any)
          if (setHoveredFloorItem) {
            setHoveredFloorItem(null);
          }

          // Initiate long press for floor items to show context menu
          // Use the same configurable duration as tokens
          touchLongPressTimeoutRef.current = setTimeout(() => {
            setContextMenu({
              position: { x: touch.clientX, y: touch.clientY },
              item: touchedCache,
              type: 'floorItem'
            });
            touchLongPressTimeoutRef.current = null;
          }, state.settings.tokenLongPressDuration || 2000);
          return;
        }
      }

      // Dummy token mode - create new tokens
      if (state.dummyTokenMode) {
        // Check if touching an existing dummy token first
        const clickedDummyToken = state.dummyTokens?.find(token =>
          token.gridX === pos.gridX && token.gridY === pos.gridY
        );

        if (clickedDummyToken) {
          // Start dragging dummy token
          const tempEntity = {
            id: `dummy-${clickedDummyToken.id}`,
            gridX: clickedDummyToken.gridX,
            gridY: clickedDummyToken.gridY,
            themeColor: clickedDummyToken.color,
            isPlayer: true,
            isDummyToken: true,
            dummyTokenId: clickedDummyToken.id
          };

          selectCharacter(tempEntity);
          setDraggedCharacter(tempEntity);
          setDragStartPos(pos);
          setDragCurrentPos(pos);
          touchDragIdRef.current = touch.identifier;
          e.preventDefault();
          return;
        }

        // Create new dummy token
        if (pos.gridX >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || pos.gridX < state.gridConfiguration.gridColumns) &&
          pos.gridY >= 0 &&
          (state.settings.physicalGridSize === 'freegrid' || pos.gridY < state.gridConfiguration.gridRows)) {
          dummyTokenManagerRef.current.handleTouchStart(
            touch.identifier,
            pos.gridX,
            pos.gridY
          );
          updateDummyTokens(dummyTokenManagerRef.current.getActiveTokens());
        }
        return;
      }

      // Check if touching a character or enemy token
      const allEntities = [...state.characters, ...state.enemies];
      const clickedEntity = allEntities.find(
        entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
      );

      if (clickedEntity) {
        // GAUNTLET MODE RESTRICTIONS
        if (state.gauntletModeActive) {
          // Cannot select/move monsters in gauntlet mode - AI controls them
          if (!clickedEntity.isPlayer) {
            console.log('[Gauntlet Touch] Cannot select monsters - AI controlled');
            return;
          }

          // Cannot select/move player characters out of their turn
          const currentTurnEntity = state.turnOrder?.[state.currentTurnIndex];
          if (currentTurnEntity && currentTurnEntity.id !== clickedEntity.id) {
            console.log('[Gauntlet Touch] Cannot select character out of turn:', clickedEntity.name);
            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: 'System',
                content: `It's not ${clickedEntity.name}'s turn!`,
                type: 'system',
                timestamp: Date.now()
              }
            });
            return;
          }
        }

        if (blockAdventureTokenControl(clickedEntity)) {
          return;
        }

        // Check permissions for selecting/moving this character
        if (!canPerformAction(currentRole, 'move_token', clickedEntity)) {
          console.log('[Touch] Permission denied for role:', currentRole, 'character:', clickedEntity?.name);
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `Permission denied: ${currentRole}s cannot select ${clickedEntity.name || 'this character'}.`,
              type: 'system',
              timestamp: Date.now()
            }
          });
          return;
        }

        // Check if character is dying/unconscious - don't allow dragging
        const entityHp = typeof clickedEntity.hp === 'number' ? clickedEntity.hp : (clickedEntity.hitPoints?.current ?? 0);
        if (entityHp <= 0) {
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `${clickedEntity.name || 'This character'} is dying and cannot move!`,
              type: 'system',
              timestamp: Date.now()
            }
          });
          return;
        }

        // Start long press timer for context menu (touch equivalent of right-click)
        // Only in non-gauntlet mode to match mouse behavior
        if (!usesTurnMovementLimits && state.settings.tokenLongPressMenuEnabled !== false && !state.wallDrawingMode?.active && !state.dummyTokenMode) {
          touchLongPressTimeoutRef.current = setTimeout(() => {
            // Calculate menu position
            const canvas = canvasRef.current;
            if (canvas) {
              const rect = canvas.getBoundingClientRect();
              const menuX = touch.clientX - rect.left;
              const menuY = touch.clientY - rect.top;

              // Set context menu state
              setContextMenu({
                position: getMenuPosition(clickedEntity),
                entity: clickedEntity
              });

              // Cancel any drag operation since we're showing context menu
              setDraggedCharacter(null);
              setDragStartPos(null);
              setDragCurrentPos(null);
              touchDragIdRef.current = null;
            }
            touchLongPressTimeoutRef.current = null;
          }, state.settings.tokenLongPressDuration || 2000); // Configurable duration (default 2s)
        }

        // Select and start dragging the token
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

        // Start drag state
        setDraggedCharacter(clickedEntity);
        setDragStartPos(pos);
        setDragCurrentPos(pos);
        touchDragIdRef.current = touch.identifier;
        e.preventDefault(); // Prevent scrolling while dragging token
      } else if (state.zoomScale > 1.0) {
        // Start panning if zoomed in and not touching a token
        setPanStartPos({ x: touch.clientX, y: touch.clientY });
        setPanStartOffset({ x: state.panOffsetX, y: state.panOffsetY });
        panDragThresholdPassed.current = false;
        touchDragIdRef.current = touch.identifier;
        e.preventDefault();
      }
    }
  }, [state.dummyTokenMode, state.mapDimensions, updateDummyTokens, state.characters, state.enemies, state.gauntletModeActive, state.turnOrder, state.currentTurnIndex, selectCharacter, state.settings.fogOfWarEnabled, state.visionSystem, dispatch, state.network?.currentRole, blockAdventureTokenControl, usesTurnMovementLimits]);

  const handleTouchMove = useCallback((e) => {
    // Two-finger pinch zoom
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

        // Read current values from refs (always up-to-date)
        const currentZoom = zoomScaleRef.current;
        const currentPanX = panOffsetXRef.current;
        const currentPanY = panOffsetYRef.current;

        const zoomFactor = distance / lastTouchDistanceRef.current;
        const newZoom = Math.min(Math.max(currentZoom * zoomFactor, 1.0), 3.0);

        // Zoom to pinch center
        const worldXBefore = (centerX - currentPanX) / currentZoom;
        const worldYBefore = (centerY - currentPanY) / currentZoom;

        const worldXAfter = (centerX - currentPanX) / newZoom;
        const worldYAfter = (centerY - currentPanY) / newZoom;

        let panX = currentPanX + (worldXAfter - worldXBefore) * newZoom;
        let panY = currentPanY + (worldYAfter - worldYBefore) * newZoom;

        // Smoothly interpolate pan back to (0, 0) as zoom approaches 1.0
        // When zoom is between 1.0 and 1.2, interpolate pan offset
        if (newZoom < 1.2) {
          const interpolationFactor = (newZoom - 1.0) / 0.2; // 0 at zoom 1.0, 1 at zoom 1.2
          panX = panX * interpolationFactor;
          panY = panY * interpolationFactor;
        }

        // Constrain pan to prevent black bars
        const constrained = constrainPan(panX, panY, newZoom, canvasRef);

        // CRITICAL: Update refs immediately BEFORE the state update
        // This ensures the next touch event has the correct values
        zoomScaleRef.current = newZoom;
        panOffsetXRef.current = constrained.x;
        panOffsetYRef.current = constrained.y;

        updateZoom(newZoom);
        updatePan(constrained.x, constrained.y);
      }

      lastTouchDistanceRef.current = distance;
      return;
    }

    // Single touch - handle token dragging or panning
    if (e.touches.length === 1 && touchDragIdRef.current !== null) {
      // Do not process dragging logic if a movement is pending confirmation
      if (state.pendingMovement) {
        if (isDragging) setIsDragging(false);
        return;
      }

      const touch = Array.from(e.touches).find(t => t.identifier === touchDragIdRef.current);
      if (!touch) return;

      const pos = getGridPosition(touch.clientX, touch.clientY, state, canvasRef, videoRef);
      if (!pos) return;

      // Handle panning when zoomed in
      if (panStartPos && state.zoomScale > 1.0 && !draggedCharacter) {
        const dx = touch.clientX - panStartPos.x;
        const dy = touch.clientY - panStartPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const panThreshold = 30;

        if (distance > panThreshold) {
          panDragThresholdPassed.current = true;
        }

        if (panDragThresholdPassed.current) {
          setIsPanning(true);
          const newPanX = panStartOffset.x + dx;
          const newPanY = panStartOffset.y + dy;
          const constrained = constrainPan(newPanX, newPanY, zoomScaleRef.current, canvasRef);
          updatePan(constrained.x, constrained.y);
          e.preventDefault();
        }
        return;
      }

      // Handle token dragging
      if (draggedCharacter && dragStartPos) {
        e.preventDefault(); // Prevent scrolling while dragging

        const dx = Math.abs(pos.worldX - dragStartPos.worldX);
        const dy = Math.abs(pos.worldY - dragStartPos.worldY);
        const dragThreshold = 15;

        if (dx > dragThreshold || dy > dragThreshold) {
          setIsDragging(true);

          // Cancel long press if we've started dragging
          if (touchLongPressTimeoutRef.current) {
            clearTimeout(touchLongPressTimeoutRef.current);
            touchLongPressTimeoutRef.current = null;
          }
        }

        if (isDragging || dx > dragThreshold || dy > dragThreshold) {
          setDragCurrentPos({ ...pos });

          // Broadcast drag position to other network players
          if (state.networkState?.connected && state.networkState?.roomCode && draggedCharacter.id) {
            networkManager.dragToken(draggedCharacter.id, pos.gridX, pos.gridY);
          }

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
      }
    }
  }, [updateZoom, updatePan, draggedCharacter, dragStartPos, isDragging, reachableCells, dashReachableCells, panStartPos, panStartOffset, state.combatState, state.networkState?.connected, state.networkState?.roomCode]);

  const handleTouchEnd = useCallback((e) => {
    // Handle dummy token deactivation
    if (state.dummyTokenMode && e.changedTouches.length === 1) {
      const touch = e.changedTouches[0];

      // If we were dragging a dummy token, handle the move
      if (draggedCharacter?.isDummyToken && touchDragIdRef.current === touch.identifier) {
        const pos = getGridPosition(touch.clientX, touch.clientY, state, canvasRef, videoRef);

        if (pos && isDragging) {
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
        }

        // Reset drag state
        setIsDragging(false);
        setDraggedCharacter(null);
        setDragStartPos(null);
        setDragCurrentPos(null);
        touchDragIdRef.current = null;
        return;
      }

      // Otherwise handle normal dummy token creation
      dummyTokenManagerRef.current.handleTouchEnd(touch.identifier);
      updateDummyTokens(dummyTokenManagerRef.current.getActiveTokens());
      touchDragIdRef.current = null;
      lastTouchDistanceRef.current = null;
      return;
    }

    // Handle end of token drag or panning
    if (e.changedTouches.length === 1) {
      const touch = e.changedTouches[0];

      // Clear any pending long press timeout
      if (touchLongPressTimeoutRef.current) {
        clearTimeout(touchLongPressTimeoutRef.current);
        touchLongPressTimeoutRef.current = null;
      }

      if (touchDragIdRef.current !== touch.identifier) {
        lastTouchDistanceRef.current = null;
        return;
      }

      // End panning
      if (isPanning) {
        setIsPanning(false);
        setPanStartPos(null);
        setPanStartOffset(null);
        panDragThresholdPassed.current = false;
        touchDragIdRef.current = null;
        return;
      }

      // Handle token movement on touch end
      if (isDragging && draggedCharacter && dragCurrentPos) {
        // Get current network role from state
        const currentRole = state.network?.currentRole || ROLES.GAMEMASTER; // Default to GM if not connected

        // Check if user has permission to move this character
        if (!canPerformAction(currentRole, 'move_token', draggedCharacter)) {
          console.log('[Touch Movement] Permission denied for role:', currentRole, 'character:', draggedCharacter?.name);
          // Reset drag state immediately
          setIsDragOutsideRange(false);
          setIsDragging(false);
          setDraggedCharacter(null);
          setDragStartPos(null);
          setDragCurrentPos(null);
          touchDragIdRef.current = null;
          return;
        }

        const pos = getGridPosition(touch.clientX, touch.clientY, state, canvasRef, videoRef);

        if (pos) {
          // Check if character is dying/unconscious
          const currentHp = typeof draggedCharacter.hp === 'number' ? draggedCharacter.hp : (draggedCharacter.hitPoints?.current ?? 0);
          if (currentHp <= 0) {
            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: 'System',
                content: `${draggedCharacter.name || 'This character'} is dying and cannot move!`,
                type: 'system',
                timestamp: Date.now()
              }
            });
            // Reset drag state
            setIsDragOutsideRange(false);
            setIsDragging(false);
            setDraggedCharacter(null);
            setDragStartPos(null);
            setDragCurrentPos(null);
            touchDragIdRef.current = null;
            return;
          }

          if (blockAdventureTokenControl(draggedCharacter)) {
            setIsDragOutsideRange(false);
            setIsDragging(false);
            setDraggedCharacter(null);
            setDragStartPos(null);
            setDragCurrentPos(null);
            touchDragIdRef.current = null;
            return;
          }

          if (blockIfNoTurnMovementRemaining(draggedCharacter)) {
            setIsDragOutsideRange(false);
            setIsDragging(false);
            setDraggedCharacter(null);
            setDragStartPos(null);
            setDragCurrentPos(null);
            touchDragIdRef.current = null;
            return;
          }

          const finalGridX = pos.gridX;
          const finalGridY = pos.gridY;

          // Validate within bounds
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
                console.warn('[Touch] Movement outside allowed range');
                notifications.warning('Outside movement range!', { duration: 2000 });
                // Reset without moving
                setIsDragOutsideRange(false);
                setIsDragging(false);
                setDraggedCharacter(null);
                setDragStartPos(null);
                setDragCurrentPos(null);
                touchDragIdRef.current = null;
                return;
              }
            }

            // Find valid path
            const path = findPath(
              draggedCharacter.gridX,
              draggedCharacter.gridY,
              finalGridX,
              finalGridY,
              allWalls,
              getTurnMovementPathLimit(draggedCharacter, 999),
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
              // Check for opportunity attacks
              const allEntities = [...state.characters, ...state.enemies];
              const oaResult = OpportunityAttackManager.checkForOpportunityAttacks(draggedCharacter, path, allEntities, state.usedReactionsThisRound);

              if (oaResult) {
                console.warn('[Touch] Opportunity Attack detected!', oaResult);
                dispatch({
                  type: 'TRIGGER_OPPORTUNITY_ATTACK',
                  payload: oaResult
                });
                // Reset drag state
                setIsDragging(false);
                setDraggedCharacter(null);
                setDragStartPos(null);
                setDragCurrentPos(null);
                touchDragIdRef.current = null;
                return;
              }

              // Check if target position is occupied by another token (D&D 5e: can't end on occupied square)
              const allEntitiesForOverlapTouch = [...state.characters, ...state.enemies];
              const touchCreatureSize = draggedCharacter.size || 'M';
              if (isPositionOccupiedByToken(finalGridX, finalGridY, touchCreatureSize, allEntitiesForOverlapTouch, draggedCharacter.id)) {
                console.warn('Cannot end movement on occupied square (touch)');
                notifications.warning('Cannot move there - space is occupied!', { duration: 3000 });
                setIsDragging(false);
                setDraggedCharacter(null);
                setDragStartPos(null);
                setDragCurrentPos(null);
                touchDragIdRef.current = null;
                return;
              }

              const fromX = draggedCharacter.gridX;
              const fromY = draggedCharacter.gridY;

              moveCharacter(finalGridX, finalGridY);

              if (shouldRequireMoveConfirmation(draggedCharacter)) {
                dispatch({
                  type: 'SET_PENDING_MOVEMENT',
                  payload: {
                    characterId: draggedCharacter.id,
                    fromX,
                    fromY,
                    toX: finalGridX,
                    toY: finalGridY,
                    timestamp: Date.now()
                  }
                });
              } else {
                commitMovementWithoutConfirmation(draggedCharacter, fromX, fromY, finalGridX, finalGridY);
              }
            } else {
              console.warn('[Touch] Pathfinding failed, token not moved');
            }
          }
        }
      }

      // Reset all drag state
      setIsDragOutsideRange(false);
      setIsDragging(false);
      setDraggedCharacter(null);
      setDragStartPos(null);
      setDragCurrentPos(null);
      setPanStartPos(null);
      setPanStartOffset(null);
      panDragThresholdPassed.current = false;
      touchDragIdRef.current = null;

      // Recalculate vision after drag ends
      if (state.settings.fogOfWarEnabled && draggedCharacter) {
        if (state.visionSystem === 'realtime_vision') {
          const visionData = realTimeVisionManagerRef.current.calculateRealTimeVision(state, true);
          updateFogOfWar(visionData);
        } else {
          const fowData = fowManagerRef.current.calculateFogOfWar(state, state.visionSystem, true);
          updateFogOfWar(fowData);
        }
      }
    }

    lastTouchDistanceRef.current = null;
  }, [state.dummyTokenMode, updateDummyTokens, isDragging, draggedCharacter, dragCurrentPos, isPanning, reachableCells, dashReachableCells, state.combatState, state.gauntletModeActive, state.turnState, state.gauntletHudSettings, moveCharacter, dispatch, allWalls, state.settings.fogOfWarEnabled, state.visionSystem, updateFogOfWar, blockAdventureTokenControl, usesTurnMovementLimits]);

  // Global touch drop handler (similar to DropZone.jsx)
  // This enables touch dragging from Compendium (which uses DraggableItem/globalDragData)
  useEffect(() => {
    const handleGlobalTouchEnd = (e) => {
      // Always clear touch drag state
      if (lastTouchDistanceRef) lastTouchDistanceRef.current = null;

      // Get the touch point
      const touch = e.changedTouches[0];
      if (!touch) return;

      // Check if touch ended over the game canvas
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      if (touch.clientX >= rect.left && touch.clientX <= rect.right &&
        touch.clientY >= rect.top && touch.clientY <= rect.bottom) {

        // Try to get drag data from global storage (set by DraggableItem for touch drags)
        const dragData = window.globalDragData;
        if (dragData) {
          try {
            console.log('[useGameBoardInput] Detected global touch drop on canvas');
            const parsedData = JSON.parse(dragData);
            processDropAtPosition(parsedData, touch.clientX, touch.clientY);

            // Clear global drag data after processing
            window.globalDragData = null;
          } catch (err) {
            console.error('[Touch Drop] Failed to parse global drag data:', err);
          }
        }
      }
    };

    // Listen for custom touch drop event from BestiaryPanel/CharacterListItem
    const handleCustomTouchDrop = (e) => {
      console.log('[useGameBoardInput] Received custom touch drop event:', e.type);
      const { data, clientX, clientY } = e.detail;
      processDropAtPosition(data, clientX, clientY);
    };

    const canvas = canvasRef.current;
    document.addEventListener('touchend', handleGlobalTouchEnd);
    document.addEventListener('touchDropOnCanvas', handleCustomTouchDrop);
    document.addEventListener('character-drop', handleCustomTouchDrop);

    return () => {
      document.removeEventListener('touchend', handleGlobalTouchEnd);
      document.removeEventListener('touchDropOnCanvas', handleCustomTouchDrop);
      document.removeEventListener('character-drop', handleCustomTouchDrop);
    };
  }, [processDropAtPosition, canvasRef, lastTouchDistanceRef]);

  // Right-click context menu handler
  const handleContextMenu = useCallback((e) => {
    e.preventDefault();

    const pos = getGridPosition(e.clientX, e.clientY, state, canvasRef, videoRef);
    if (!pos) return;

    // 1. Check for Floor Item Caches FIRST (allowing context menu in gauntlet mode for items)
    const ctxCaches = state.floorItemCaches || [];
    if (ctxCaches.length > 0) {
      const clickedCache = ctxCaches.find(cache =>
        isClickWithinFloorItemBounds(pos.worldX, pos.worldY, cache, state)
      );

      if (clickedCache) {
        setContextMenu({
          position: { x: e.clientX, y: e.clientY },
          item: clickedCache,
          type: 'floorItem'
        });
        return;
      }
    }

    // Don't show token context menu in turn-based table modes
    if (state.gauntletModeActive || isAdventureExplorationActive) return;

    // Don't show context menu in wall drawing mode
    if (state.wallDrawingMode?.active) return;

    // In dummy token mode, check for right-clicking a dummy token with a bound entity
    if (state.dummyTokenMode && state.dummyTokens?.length > 0) {
      const clickedDummyToken = state.dummyTokens.find(token =>
        Math.abs(token.gridX - pos.gridX) <= 0.5 && Math.abs(token.gridY - pos.gridY) <= 0.5
      );

      if (clickedDummyToken && clickedDummyToken.boundEntityId) {
        // Find the bound entity
        const allEntitiesForDummy = [...state.characters, ...state.enemies];
        const boundEntity = allEntitiesForDummy.find(e => e.id === clickedDummyToken.boundEntityId);

        if (boundEntity) {
          setContextMenu({
            position: { x: e.clientX, y: e.clientY },
            entity: boundEntity,
            type: 'token'
          });
          return;
        }
      }
      // If clicked dummy token has no binding, or didn't click a dummy token, fall through to normal entity check
    }

    // Check if clicking on an entity
    const allEntities = [...state.characters, ...state.enemies];
    const clickedEntity = allEntities.find(
      entity => isClickWithinTokenBounds(pos.worldX, pos.worldY, entity, state)
    );

    if (clickedEntity) {
      // Calculate menu position
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();

        // Set context menu state
        setContextMenu({
          position: getMenuPosition(clickedEntity),
          entity: clickedEntity,
          type: 'token'
        });
      }
    }
  }, [state, canvasRef, videoRef, getMenuPosition]);

  return {
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    handleContextMenu,
    handleDragEnter,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    isDragOver,
    handleTouchEnd,
    contextMenu,
    setContextMenu
  };
};
