/**
 * useEnhancedTouchInteractions.jsx
 * Enhanced touch interactions for token movement and game board
 */

import { useCallback, useRef } from 'react';
import { useTouchFeedback } from './useTouchFeedback';
import { isTouchDevice } from '../utils/mobileDetection';

export const useEnhancedTouchInteractions = ({
  canvasRef,
  videoRef,
  state,
  dispatch,
  selectCharacter,
  moveCharacter,
  toggleDoor,
  updateDummyTokens,
  updateFogOfWar,
  realTimeVisionManagerRef,
  fowManagerRef,
  dummyTokenManagerRef
}) => {
  const touchFeedback = useTouchFeedback(state.settings);
  const touchState = useRef({
    activeTouches: new Map(),
    selectedTokens: new Set(),
    lastTouchTime: 0,
    touchStartPosition: null
  });

  const sensitivity = state.settings?.touchSensitivity ?? 1.0;
  const TOUCH_THRESHOLDS = {
    TAP: 200,
    LONG_PRESS: 500,
    DRAG_START: 10 / sensitivity,
    DOUBLE_TAP_DELAY: 300,
    TOKEN_TOUCH_RADIUS: 25 * sensitivity
  };

  const isTouchEnabled = () => {
    return isTouchDevice() &&
      (state.settings.enableTouchGestures !== false);
  };

  const getDistance = (x1, y1, x2, y2) => {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
  };

  const getElementAtPosition = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const gridPos = getGridPosition(clientX, clientY, state, canvasRef, videoRef);
    if (!gridPos) return null;

    return { x, y, gridPos, worldX: gridPos.worldX, worldY: gridPos.worldY };
  };

  const findTokenAtPosition = (position) => {
    const { gridX, gridY } = position;

    if (state.dummyTokenMode && state.dummyTokens) {
      const dummyToken = state.dummyTokens.find(token =>
        token.gridX === gridX && token.gridY === gridY
      );
      if (dummyToken) {
        return {
          type: 'dummy',
          entity: {
            id: `dummy-${dummyToken.id}`,
            gridX: dummyToken.gridX,
            gridY: dummyToken.gridY,
            themeColor: dummyToken.color,
            isPlayer: true,
            isDummyToken: true,
            dummyTokenId: dummyToken.id
          }
        };
      }
    }

    const character = state.characters.find(char =>
      char.gridX === gridX && char.gridY === gridY
    );
    if (character) {
      return { type: 'character', entity: character };
    }

    const enemy = state.enemies.find(enemy =>
      enemy.gridX === gridX && enemy.gridY === gridY
    );
    if (enemy) {
      return { type: 'enemy', entity: enemy };
    }

    return null;
  };

  const handleTouchStart = useCallback((e) => {
    if (!isTouchEnabled()) return;

    e.preventDefault();
    const currentTime = Date.now();
    const touches = Array.from(e.touches);

    touches.forEach(touch => {
      const position = getElementAtPosition(touch.clientX, touch.clientY);
      if (!position) return;

      const touchInfo = {
        id: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        currentX: touch.clientX,
        currentY: touch.clientY,
        startTime: currentTime,
        position: position,
        hasMoved: false,
        gesture: null
      };

      touchState.current.activeTouches.set(touch.identifier, touchInfo);

      const tokenResult = findTokenAtPosition(position);
      if (tokenResult) {
        touchInfo.tokenResult = tokenResult;

        if (state.settings.touchFeedbackEnabled !== false) {
          touchFeedback.handleTouchStart(e, {
            x: position.x,
            y: position.y,
            target: canvasRef.current,
            enableRipple: true,
            enableHaptic: true,
            enableTrail: true,
            touchId: touch.identifier
          });
        }
      }
    });
  }, [isTouchEnabled, canvasRef, videoRef, state, touchFeedback]);

  const handleTouchMove = useCallback((e) => {
    if (!isTouchEnabled()) return;

    e.preventDefault();

    // Throttling
    const throttleRate = state.settings?.touchThrottleRate ?? 0;
    const now = Date.now();
    if (throttleRate > 0 && touchState.current.lastMoveTime && now - touchState.current.lastMoveTime < throttleRate) {
      return;
    }
    touchState.current.lastMoveTime = now;

    Array.from(e.changedTouches).forEach(touch => {
      const touchInfo = touchState.current.activeTouches.get(touch.identifier);
      if (!touchInfo) return;

      let targetX = touch.clientX;
      let targetY = touch.clientY;

      // Smoothing logic
      if (state.settings?.enableTouchSmoothing) {
        const smoothingFactor = 0.5; // Fixed smoothing for now
        targetX = touchInfo.currentX + (targetX - touchInfo.currentX) * smoothingFactor;
        targetY = touchInfo.currentY + (targetY - touchInfo.currentY) * smoothingFactor;
      }

      const position = getElementAtPosition(targetX, targetY);
      if (!position) return;

      touchInfo.currentX = targetX;
      touchInfo.currentY = targetY;
      touchInfo.position = position;

      const movement = getDistance(touchInfo.startX, touchInfo.startY, targetX, targetY);

      if (!touchInfo.hasMoved && movement > TOUCH_THRESHOLDS.DRAG_START) {
        touchInfo.hasMoved = true;
        touchInfo.gesture = 'drag';

        if (touchInfo.tokenResult) {
          const tokenEntity = touchInfo.tokenResult.entity;
          selectCharacter(tokenEntity);
        }
      }
    });
  }, [isTouchEnabled, canvasRef, videoRef, state, touchFeedback, selectCharacter]);

  const handleTouchEnd = useCallback((e) => {
    if (!isTouchEnabled()) return;

    e.preventDefault();
    const currentTime = Date.now();

    Array.from(e.changedTouches).forEach(touch => {
      const touchInfo = touchState.current.activeTouches.get(touch.identifier);
      if (!touchInfo) return;

      const duration = currentTime - touchInfo.startTime;
      const position = touchInfo.position;

      let gesture = 'tap';
      if (touchInfo.hasMoved) {
        gesture = 'drag';
      } else if (duration > TOUCH_THRESHOLDS.LONG_PRESS && state.settings?.gestureLongPressEnabled !== false) {
        gesture = 'longPress';
      }

      touchInfo.gesture = gesture;

      switch (gesture) {
        case 'tap':
          handleTapGesture(touchInfo, currentTime);
          break;
        case 'longPress':
          handleLongPressGesture(touchInfo);
          break;
        case 'drag':
          handleDragGesture(touchInfo);
          break;
      }

      touchState.current.activeTouches.delete(touch.identifier);

      if (state.settings.touchFeedbackEnabled !== false) {
        touchFeedback.handleTouchEnd(e, [], {
          x: position?.x,
          y: position?.y,
          target: canvasRef.current
        });
      }
    });
  }, [isTouchEnabled, canvasRef, state, touchFeedback]);

  const handleTapGesture = (touchInfo, currentTime) => {
    const { position, tokenResult } = touchInfo;
    if (!position) return;

    const isDoubleTap = () => {
      const lastTapTime = touchState.current.lastTouchTime;
      const lastTapPosition = touchState.current.touchStartPosition;

      if (lastTapTime && lastTapPosition &&
        currentTime - lastTapTime < TOUCH_THRESHOLDS.DOUBLE_TAP_DELAY) {
        const distance = getDistance(
          lastTapPosition.x, lastTapPosition.y,
          position.x, position.y
        );
        return distance < 30;
      }
      return false;
    };

    const isDouble = isDoubleTap();

    if (tokenResult) {
      const tokenEntity = tokenResult.entity;

      if (isDouble && state.settings?.gestureDoubleTapEnabled !== false) {
        dispatch({
          type: 'SHOW_TOKEN_CONTEXT_MENU',
          payload: {
            tokenId: tokenEntity.id,
            position: { x: position.x, y: position.y }
          }
        });
      } else {
        selectCharacter(tokenEntity);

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

      touchState.current.lastTouchTime = currentTime;
      touchState.current.touchStartPosition = { x: position.x, y: position.y };
    } else {
      dispatch({ type: 'CLEAR_TOKEN_SELECTION' });
    }
  };

  const handleLongPressGesture = (touchInfo) => {
    const { position, tokenResult } = touchInfo;
    if (!position) return;

    if (tokenResult) {
      const tokenEntity = tokenResult.entity;
      const selectedTokens = touchState.current.selectedTokens;

      if (selectedTokens.has(tokenEntity.id)) {
        selectedTokens.delete(tokenEntity.id);
        dispatch({ type: 'DESELECT_TOKEN', payload: { tokenId: tokenEntity.id } });
      } else {
        selectedTokens.add(tokenEntity.id);
        dispatch({ type: 'SELECT_TOKEN', payload: { tokenId: tokenEntity.id } });
      }
    }
  };

  const handleDragGesture = (touchInfo) => {
    const { position, tokenResult } = touchInfo;
    if (!position || !tokenResult) return;

    const tokenEntity = tokenResult.entity;

    if (position.gridX >= 0 && position.gridY >= 0) {
      const isValidMove = validateTokenMovement(tokenEntity, position);

      if (isValidMove) {
        moveCharacter(position.gridX, position.gridY);

        if (state.settings.touchFeedbackEnabled !== false) {
          touchFeedback.validateTouchZone('token-drop', true, {
            x: position.x,
            y: position.y
          });
        }
      } else {
        if (state.settings.touchFeedbackEnabled !== false) {
          touchFeedback.validateTouchZone('token-drop', false, {
            x: position.x,
            y: position.y
          });
        }
      }
    }
  };

  /**
   * Check if an entity is dead (0 HP and no death saves or 3 failures)
   * Enemies at 0 HP are dead immediately
   * Player characters at 0 HP with 3 death save failures are dead
   */
  const isEntityDead = (entity) => {
    const currentHP = entity.hp ?? entity.hitPoints?.current ?? 0;
    if (currentHP > 0) return false;

    // Enemies don't have death saves - they're dead at 0 HP
    if (!entity.isPlayer) return true;

    // Player characters are dead if they have 3 death save failures
    const deathSaves = entity.deathSaves || { successes: 0, failures: 0 };
    return deathSaves.failures >= 3;
  };

  const validateTokenMovement = (tokenEntity, targetPosition) => {
    const occupiedToken = findTokenAtPosition(targetPosition);
    if (occupiedToken && occupiedToken.entity.id !== tokenEntity.id) {
      // Allow walking over dead tokens
      if (isEntityDead(occupiedToken.entity)) {
        return true;
      }
      return false;
    }
    return true;
  };

  const getTouchState = () => {
    return {
      activeTouches: touchState.current.activeTouches.size,
      selectedTokens: touchState.current.selectedTokens.size,
      lastTouchTime: touchState.current.lastTouchTime,
      isTouchEnabled: isTouchEnabled()
    };
  };

  const clearTouchState = useCallback(() => {
    touchState.current.activeTouches.clear();
    touchState.current.selectedTokens.clear();
    touchState.current.lastTouchTime = 0;
    touchState.current.touchStartPosition = null;
    touchFeedback.clearAllFeedback();
  }, [touchFeedback]);

  return {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    getTouchState,
    clearTouchState,
    isTouchEnabled,
    ...touchFeedback
  };
};

const getGridPosition = (clientX, clientY, state, canvasRef, videoRef) => {
  const canvas = canvasRef.current;
  if (!canvas) return null;

  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;

  const gridSize = state.gridSize || 60;
  const gridX = Math.floor(x / gridSize);
  const gridY = Math.floor(y / gridSize);

  const worldX = x + state.panOffsetX;
  const worldY = y + state.panOffsetY;

  return {
    gridX,
    gridY,
    worldX,
    worldY
  };
};

const checkDoorClick = (worldX, worldY, state, canvasRef, videoRef) => {
  return null;
};

export default useEnhancedTouchInteractions;
