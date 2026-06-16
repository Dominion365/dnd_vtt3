/**
 * useTouchGestures Hook
 * Comprehensive touch gesture detection hook
 * Detects: tap, double-tap, long-press, swipe, pinch, pan
 */
import { useCallback, useRef, useEffect } from 'react';
import {
  getTouchPoints,
  calculatePinchData,
  calculatePinchScale,
  calculateSwipeData,
  triggerHaptic,
  getPassiveOptions
} from '../utils/touchNormalization';

/**
 * @param {Object} options - Configuration options
 * @param {React.RefObject} options.containerRef - Reference to the container element
 * @param {Function} options.onTap - Called on single tap
 * @param {Function} options.onDoubleTap - Called on double tap
 * @param {Function} options.onLongPress - Called on long press
 * @param {Function} options.onSwipe - Called on swipe gesture
 * @param {Function} options.onPinch - Called on pinch gesture
 * @param {Function} options.onPan - Called on pan gesture
 * @param {Function} options.onTouchStart - Called when touch starts
 * @param {Function} options.onTouchEnd - Called when touch ends
 * @param {boolean} options.enabled - Whether gesture detection is enabled
 * @param {number} options.longPressDelay - Delay for long press detection (ms)
 * @param {number} options.doubleTapDelay - Max delay between taps for double tap (ms)
 * @param {number} options.swipeThreshold - Minimum distance for swipe detection (px)
 * @param {number} options.tapThreshold - Maximum movement for tap detection (px)
 * @param {boolean} options.hapticFeedback - Whether to trigger haptic feedback
 */
export const useTouchGestures = ({
  containerRef,
  onTap,
  onDoubleTap,
  onLongPress,
  onSwipe,
  onPinch,
  onPan,
  onTouchStart,
  onTouchEnd,
  enabled = true,
  longPressDelay = 500,
  doubleTapDelay = 300,
  swipeThreshold = 50,
  tapThreshold = 10,
  hapticFeedback = true,
  settings = {}
}) => {
  // Apply sensitivity scaling (higher sensitivity = lower thresholds)
  const sensitivity = settings?.touchSensitivity ?? 1.0;
  const actualTapThreshold = tapThreshold / sensitivity;
  const actualSwipeThreshold = swipeThreshold / sensitivity;
  const actualTapDuration = 300 * sensitivity; // Higher sensitivity allows for slightly longer taps? Or shorter? 
  // Let's stick to distance thresholds mostly.

  const isHapticEnabled = hapticFeedback && (settings?.hapticFeedbackEnabled !== false);
  const globalHapticIntensity = settings?.hapticIntensity ?? 0.5;
  // Refs for tracking touch state
  const touchStateRef = useRef({
    isActive: false,
    startTime: 0,
    startPoint: null,
    currentPoint: null,
    lastTapTime: 0,
    lastTapPoint: null,
    hasMoved: false,
    isPinching: false,
    initialPinchData: null,
    longPressTriggered: false,
    touchHistory: []
  });

  const longPressTimerRef = useRef(null);
  const doubleTapTimerRef = useRef(null);

  // Clear all timers
  const clearTimers = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (doubleTapTimerRef.current) {
      clearTimeout(doubleTapTimerRef.current);
      doubleTapTimerRef.current = null;
    }
  }, []);

  // Reset touch state
  const resetTouchState = useCallback(() => {
    touchStateRef.current = {
      isActive: false,
      startTime: 0,
      startPoint: null,
      currentPoint: null,
      lastTapTime: touchStateRef.current.lastTapTime,
      lastTapPoint: touchStateRef.current.lastTapPoint,
      hasMoved: false,
      isPinching: false,
      initialPinchData: null,
      longPressTriggered: false,
      touchHistory: []
    };
    clearTimers();
  }, [clearTimers]);

  // Handle touch start
  const handleTouchStart = useCallback((e) => {
    if (!enabled) return;

    const touches = getTouchPoints(e);
    if (touches.length === 0) return;

    const primaryTouch = touches[0];
    const now = Date.now();

    touchStateRef.current.isActive = true;
    touchStateRef.current.startTime = now;
    touchStateRef.current.startPoint = {
      x: primaryTouch.x,
      y: primaryTouch.y,
      timestamp: now
    };
    touchStateRef.current.currentPoint = { ...touchStateRef.current.startPoint };
    touchStateRef.current.hasMoved = false;
    touchStateRef.current.longPressTriggered = false;
    touchStateRef.current.touchHistory = [touchStateRef.current.startPoint];

    // Handle pinch start (2+ touches)
    if (touches.length >= 2) {
      touchStateRef.current.isPinching = true;
      touchStateRef.current.initialPinchData = calculatePinchData(touches);
      clearTimers(); // Cancel long press during pinch
    } else {
      touchStateRef.current.isPinching = false;

      // Start long press timer
      longPressTimerRef.current = setTimeout(() => {
        if (touchStateRef.current.isActive && !touchStateRef.current.hasMoved) {
          touchStateRef.current.longPressTriggered = true;
          if (isHapticEnabled && settings?.gestureLongPressEnabled !== false) {
            triggerHaptic('medium');
          }
          if (onLongPress && settings?.gestureLongPressEnabled !== false) {
            onLongPress({
              x: touchStateRef.current.startPoint.x,
              y: touchStateRef.current.startPoint.y,
              target: e.target,
              originalEvent: e
            });
          }
        }
      }, longPressDelay);
    }

    if (onTouchStart) {
      onTouchStart({
        touches,
        primaryTouch,
        originalEvent: e
      });
    }
  }, [enabled, longPressDelay, hapticFeedback, onLongPress, onTouchStart, clearTimers]);

  // Handle touch move
  const handleTouchMove = useCallback((e) => {
    if (!enabled || !touchStateRef.current.isActive) return;

    const touches = getTouchPoints(e);
    if (touches.length === 0) return;

    const primaryTouch = touches[0];
    const state = touchStateRef.current;
    const now = Date.now();

    // Update current point
    state.currentPoint = {
      x: primaryTouch.x,
      y: primaryTouch.y,
      timestamp: now
    };

    // Add to touch history for velocity calculation
    state.touchHistory.push(state.currentPoint);
    if (state.touchHistory.length > 10) {
      state.touchHistory.shift();
    }

    // Check if moved beyond tap threshold
    if (!state.hasMoved && state.startPoint) {
      const deltaX = Math.abs(primaryTouch.x - state.startPoint.x);
      const deltaY = Math.abs(primaryTouch.y - state.startPoint.y);
      if (deltaX > actualTapThreshold || deltaY > actualTapThreshold) {
        state.hasMoved = true;
        clearTimers(); // Cancel long press if moved
      }
    }

    // Handle pinch gesture
    if (touches.length >= 2 && state.initialPinchData && settings?.gesturePinchEnabled !== false) {
      state.isPinching = true;
      const currentPinchData = calculatePinchData(touches);
      const scale = calculatePinchScale(state.initialPinchData, currentPinchData);

      if (onPinch) {
        onPinch({
          scale,
          center: currentPinchData.center,
          initialPinchData: state.initialPinchData,
          currentPinchData,
          originalEvent: e
        });
      }
    } else if (state.hasMoved && onPan) {
      // Handle pan gesture
      const deltaX = primaryTouch.x - state.startPoint.x;
      const deltaY = primaryTouch.y - state.startPoint.y;

      onPan({
        deltaX,
        deltaY,
        x: primaryTouch.x,
        y: primaryTouch.y,
        startX: state.startPoint.x,
        startY: state.startPoint.y,
        originalEvent: e
      });
    }
  }, [enabled, tapThreshold, onPinch, onPan, clearTimers]);

  // Handle touch end
  const handleTouchEnd = useCallback((e) => {
    if (!enabled || !touchStateRef.current.isActive) return;

    const state = touchStateRef.current;
    const now = Date.now();
    const duration = now - state.startTime;

    clearTimers();

    // Get the end point from changedTouches
    let endPoint = state.currentPoint;
    if (e.changedTouches && e.changedTouches.length > 0) {
      const touch = e.changedTouches[0];
      endPoint = {
        x: touch.clientX,
        y: touch.clientY,
        timestamp: now
      };
    }

    // Skip gesture detection if long press was triggered
    if (state.longPressTriggered) {
      resetTouchState();
      if (onTouchEnd) {
        onTouchEnd({ wasLongPress: true, originalEvent: e });
      }
      return;
    }

    // Skip gesture detection if was pinching
    if (state.isPinching) {
      resetTouchState();
      if (onTouchEnd) {
        onTouchEnd({ wasPinch: true, originalEvent: e });
      }
      return;
    }

    // Check for swipe
    if (state.hasMoved && state.startPoint && endPoint) {
      const swipeData = calculateSwipeData(state.startPoint, endPoint, duration);

      if (swipeData.distance >= actualSwipeThreshold && swipeData.velocity > 0.3) {
        if (isHapticEnabled && settings?.gestureSwipeEnabled !== false) {
          triggerHaptic('light');
        }
        if (onSwipe && settings?.gestureSwipeEnabled !== false) {
          onSwipe({
            direction: swipeData.direction,
            distance: swipeData.distance,
            velocity: swipeData.velocity,
            deltaX: swipeData.deltaX,
            deltaY: swipeData.deltaY,
            duration: swipeData.duration,
            originalEvent: e
          });
        }
        resetTouchState();
        if (onTouchEnd) {
          onTouchEnd({ wasSwipe: true, originalEvent: e });
        }
        return;
      }
    }

    // Check for tap
    if (!state.hasMoved && duration < 300) {
      const timeSinceLastTap = now - state.lastTapTime;
      const lastTapPoint = state.lastTapPoint;

      // Check for double tap
      if (lastTapPoint && timeSinceLastTap < doubleTapDelay) {
        const distanceFromLastTap = Math.sqrt(
          Math.pow(endPoint.x - lastTapPoint.x, 2) +
          Math.pow(endPoint.y - lastTapPoint.y, 2)
        );

        if (distanceFromLastTap < 30 && settings?.gestureDoubleTapEnabled !== false) {
          // Double tap detected
          if (isHapticEnabled) {
            triggerHaptic('light');
          }
          if (onDoubleTap) {
            onDoubleTap({
              x: endPoint.x,
              y: endPoint.y,
              target: e.target,
              originalEvent: e
            });
          }
          state.lastTapTime = 0;
          state.lastTapPoint = null;
          resetTouchState();
          if (onTouchEnd) {
            onTouchEnd({ wasDoubleTap: true, originalEvent: e });
          }
          return;
        }
      }

      // Single tap - wait for potential double tap
      state.lastTapTime = now;
      state.lastTapPoint = endPoint;

      if (onDoubleTap) {
        // If double tap handler exists, delay single tap
        doubleTapTimerRef.current = setTimeout(() => {
          if (isHapticEnabled) {
            triggerHaptic('selection');
          }
          if (onTap) {
            onTap({
              x: endPoint.x,
              y: endPoint.y,
              target: e.target,
              originalEvent: e
            });
          }
        }, doubleTapDelay);
      } else {
        // No double tap handler, trigger single tap immediately
        if (isHapticEnabled) {
          triggerHaptic('selection');
        }
        if (onTap) {
          onTap({
            x: endPoint.x,
            y: endPoint.y,
            target: e.target,
            originalEvent: e
          });
        }
      }
    }

    if (onTouchEnd) {
      onTouchEnd({ wasTap: !state.hasMoved, originalEvent: e });
    }

    // Reset state but preserve tap timing for double tap detection
    touchStateRef.current.isActive = false;
    touchStateRef.current.hasMoved = false;
    touchStateRef.current.isPinching = false;
    touchStateRef.current.initialPinchData = null;
    touchStateRef.current.longPressTriggered = false;
  }, [enabled, doubleTapDelay, swipeThreshold, hapticFeedback, onTap, onDoubleTap, onSwipe, onTouchEnd, clearTimers, resetTouchState]);

  // Handle touch cancel
  const handleTouchCancel = useCallback((e) => {
    resetTouchState();
    if (onTouchEnd) {
      onTouchEnd({ wasCancelled: true, originalEvent: e });
    }
  }, [resetTouchState, onTouchEnd]);

  // Attach event listeners
  useEffect(() => {
    const element = containerRef?.current;
    if (!element || !enabled) return;

    const passiveOptions = getPassiveOptions(false);

    element.addEventListener('touchstart', handleTouchStart, passiveOptions);
    element.addEventListener('touchmove', handleTouchMove, passiveOptions);
    element.addEventListener('touchend', handleTouchEnd, passiveOptions);
    element.addEventListener('touchcancel', handleTouchCancel, passiveOptions);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
      element.removeEventListener('touchcancel', handleTouchCancel);
      clearTimers();
    };
  }, [containerRef, enabled, handleTouchStart, handleTouchMove, handleTouchEnd, handleTouchCancel, clearTimers]);

  // Return handlers for manual attachment if needed
  return {
    touchHandlers: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
      onTouchCancel: handleTouchCancel
    },
    resetGestures: resetTouchState
  };
};

/**
 * Hook for swipe navigation between items/tabs
 */
export const useSwipeNavigation = ({
  items,
  currentIndex,
  onIndexChange,
  enabled = true,
  threshold = 50,
  hapticFeedback = true
}) => {
  const startX = useRef(null);
  const currentX = useRef(null);

  const onTouchStart = useCallback((e) => {
    if (!enabled) return;
    const touch = e.touches[0];
    startX.current = touch.clientX;
    currentX.current = touch.clientX;
  }, [enabled]);

  const onTouchMove = useCallback((e) => {
    if (!enabled || startX.current === null) return;
    const touch = e.touches[0];
    currentX.current = touch.clientX;
  }, [enabled]);

  const onTouchEnd = useCallback((e) => {
    if (!enabled || startX.current === null) return;

    const deltaX = currentX.current - startX.current;
    const absDelta = Math.abs(deltaX);

    if (absDelta >= threshold) {
      if (deltaX > 0 && currentIndex > 0) {
        // Swipe right - go to previous
        if (hapticFeedback) triggerHaptic('light');
        onIndexChange(currentIndex - 1);
      } else if (deltaX < 0 && currentIndex < items.length - 1) {
        // Swipe left - go to next
        if (hapticFeedback) triggerHaptic('light');
        onIndexChange(currentIndex + 1);
      }
    }

    startX.current = null;
    currentX.current = null;
  }, [enabled, threshold, currentIndex, items.length, hapticFeedback, onIndexChange]);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd
  };
};

/**
 * Hook for swipe-to-close gesture
 */
export const useSwipeToClose = ({
  direction = 'down', // 'up', 'down', 'left', 'right'
  threshold = 100,
  onClose,
  onSwipeProgress,
  enabled = true,
  hapticFeedback = true
}) => {
  const startPoint = useRef(null);
  const currentOffset = useRef(0);

  const getRelevantCoord = useCallback((touch, dir) => {
    return (dir === 'up' || dir === 'down') ? touch.clientY : touch.clientX;
  }, []);

  const onTouchStart = useCallback((e) => {
    if (!enabled) return;
    const touch = e.touches[0];
    startPoint.current = {
      x: touch.clientX,
      y: touch.clientY
    };
    currentOffset.current = 0;
  }, [enabled]);

  const onTouchMove = useCallback((e) => {
    if (!enabled || !startPoint.current) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - startPoint.current.x;
    const deltaY = touch.clientY - startPoint.current.y;

    let offset = 0;
    let isCorrectDirection = false;

    switch (direction) {
      case 'down':
        offset = Math.max(0, deltaY);
        isCorrectDirection = deltaY > 0;
        break;
      case 'up':
        offset = Math.max(0, -deltaY);
        isCorrectDirection = deltaY < 0;
        break;
      case 'right':
        offset = Math.max(0, deltaX);
        isCorrectDirection = deltaX > 0;
        break;
      case 'left':
        offset = Math.max(0, -deltaX);
        isCorrectDirection = deltaX < 0;
        break;
    }

    if (isCorrectDirection) {
      currentOffset.current = offset;
      if (onSwipeProgress) {
        onSwipeProgress(offset, offset / threshold);
      }
    }
  }, [enabled, direction, threshold, onSwipeProgress]);

  const onTouchEnd = useCallback((e) => {
    if (!enabled || !startPoint.current) return;

    if (currentOffset.current >= threshold) {
      if (hapticFeedback) triggerHaptic('light');
      if (onClose) onClose();
    } else if (onSwipeProgress) {
      // Reset progress
      onSwipeProgress(0, 0);
    }

    startPoint.current = null;
    currentOffset.current = 0;
  }, [enabled, threshold, hapticFeedback, onClose, onSwipeProgress]);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    swipeHandlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd
    }
  };
};

export default useTouchGestures;
