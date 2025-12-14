/**
 * Touch Event Normalization Utilities
 * Normalizes touch events across browsers and devices
 * Handles iOS Safari quirks, Android Chrome differences
 */

/**
 * Normalizes a touch event to a consistent format
 * @param {TouchEvent|MouseEvent} event - The touch or mouse event
 * @returns {Object} Normalized event data
 */
export const normalizeTouchEvent = (event) => {
  const isTouchEvent = event.touches !== undefined;
  
  if (isTouchEvent && event.touches.length === 0) {
    // Touch end event - use changedTouches
    const touch = event.changedTouches[0];
    return {
      isTouchEvent: true,
      touchCount: 0,
      clientX: touch?.clientX ?? 0,
      clientY: touch?.clientY ?? 0,
      pageX: touch?.pageX ?? 0,
      pageY: touch?.pageY ?? 0,
      screenX: touch?.screenX ?? 0,
      screenY: touch?.screenY ?? 0,
      identifier: touch?.identifier ?? 0,
      target: touch?.target ?? event.target,
      timestamp: event.timeStamp,
      originalEvent: event
    };
  }
  
  if (isTouchEvent) {
    const touch = event.touches[0];
    return {
      isTouchEvent: true,
      touchCount: event.touches.length,
      clientX: touch.clientX,
      clientY: touch.clientY,
      pageX: touch.pageX,
      pageY: touch.pageY,
      screenX: touch.screenX,
      screenY: touch.screenY,
      identifier: touch.identifier,
      target: touch.target,
      force: touch.force || 0,
      radiusX: touch.radiusX || 0,
      radiusY: touch.radiusY || 0,
      timestamp: event.timeStamp,
      originalEvent: event
    };
  }
  
  // Mouse event
  return {
    isTouchEvent: false,
    touchCount: event.buttons > 0 ? 1 : 0,
    clientX: event.clientX,
    clientY: event.clientY,
    pageX: event.pageX,
    pageY: event.pageY,
    screenX: event.screenX,
    screenY: event.screenY,
    identifier: 0,
    target: event.target,
    force: 0,
    radiusX: 0,
    radiusY: 0,
    timestamp: event.timeStamp,
    originalEvent: event
  };
};

/**
 * Gets all touch points from an event
 * @param {TouchEvent} event - The touch event
 * @returns {Array} Array of normalized touch points
 */
export const getTouchPoints = (event) => {
  if (!event.touches) return [];
  
  return Array.from(event.touches).map((touch) => ({
    id: touch.identifier,
    x: touch.clientX,
    y: touch.clientY,
    pageX: touch.pageX,
    pageY: touch.pageY,
    screenX: touch.screenX,
    screenY: touch.screenY,
    pressure: touch.force || 0,
    radiusX: touch.radiusX || 0,
    radiusY: touch.radiusY || 0,
    target: touch.target,
    timestamp: event.timeStamp
  }));
};

/**
 * Calculates pinch gesture data from two touch points
 * @param {Array} touches - Array of touch points (minimum 2)
 * @returns {Object} Pinch data including center, scale, rotation, distance
 */
export const calculatePinchData = (touches) => {
  if (!touches || touches.length < 2) {
    return { center: null, scale: 1, rotation: 0, distance: 0 };
  }
  
  const touch1 = touches[0];
  const touch2 = touches[1];
  
  // Calculate center point
  const centerX = (touch1.x + touch2.x) / 2;
  const centerY = (touch1.y + touch2.y) / 2;
  
  // Calculate distance between touches
  const deltaX = touch2.x - touch1.x;
  const deltaY = touch2.y - touch1.y;
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  
  // Calculate angle (rotation)
  const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);
  
  return {
    center: { x: centerX, y: centerY },
    distance,
    angle,
    deltaX,
    deltaY,
    touch1: { x: touch1.x, y: touch1.y },
    touch2: { x: touch2.x, y: touch2.y }
  };
};

/**
 * Calculates scale change between two pinch states
 * @param {Object} startPinch - Initial pinch data
 * @param {Object} currentPinch - Current pinch data
 * @returns {number} Scale multiplier
 */
export const calculatePinchScale = (startPinch, currentPinch) => {
  if (!startPinch || !currentPinch || startPinch.distance === 0) {
    return 1;
  }
  return currentPinch.distance / startPinch.distance;
};

/**
 * Calculates rotation change between two pinch states
 * @param {Object} startPinch - Initial pinch data
 * @param {Object} currentPinch - Current pinch data
 * @returns {number} Rotation in degrees
 */
export const calculatePinchRotation = (startPinch, currentPinch) => {
  if (!startPinch || !currentPinch) {
    return 0;
  }
  return currentPinch.angle - startPinch.angle;
};

/**
 * Calculates swipe gesture data
 * @param {Object} startPoint - Starting point { x, y, timestamp }
 * @param {Object} endPoint - Ending point { x, y, timestamp }
 * @param {number} duration - Duration in milliseconds (optional, calculated if not provided)
 * @returns {Object} Swipe data including direction, velocity, distance, angle
 */
export const calculateSwipeData = (startPoint, endPoint, duration = null) => {
  const deltaX = endPoint.x - startPoint.x;
  const deltaY = endPoint.y - startPoint.y;
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);
  
  // Calculate duration if not provided
  const swipeDuration = duration ?? (endPoint.timestamp - startPoint.timestamp);
  
  // Calculate velocity (pixels per millisecond)
  const velocity = swipeDuration > 0 ? distance / swipeDuration : 0;
  const velocityX = swipeDuration > 0 ? Math.abs(deltaX) / swipeDuration : 0;
  const velocityY = swipeDuration > 0 ? Math.abs(deltaY) / swipeDuration : 0;
  
  // Determine direction
  let direction = null;
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);
  
  if (distance > 10) { // Minimum distance threshold
    if (absX > absY) {
      direction = deltaX > 0 ? 'right' : 'left';
    } else {
      direction = deltaY > 0 ? 'down' : 'up';
    }
  }
  
  return {
    deltaX,
    deltaY,
    distance,
    angle,
    duration: swipeDuration,
    velocity,
    velocityX,
    velocityY,
    direction,
    isHorizontal: absX > absY,
    isVertical: absY > absX
  };
};

/**
 * Determines if a gesture is a tap (quick touch without movement)
 * @param {Object} startPoint - Starting point
 * @param {Object} endPoint - Ending point
 * @param {number} maxDistance - Maximum allowed distance (default 10px)
 * @param {number} maxDuration - Maximum allowed duration (default 300ms)
 * @returns {boolean} True if gesture is a tap
 */
export const isTap = (startPoint, endPoint, maxDistance = 10, maxDuration = 300) => {
  const deltaX = Math.abs(endPoint.x - startPoint.x);
  const deltaY = Math.abs(endPoint.y - startPoint.y);
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  const duration = endPoint.timestamp - startPoint.timestamp;
  
  return distance <= maxDistance && duration <= maxDuration;
};

/**
 * Determines if a gesture is a long press
 * @param {Object} startPoint - Starting point
 * @param {Object} currentPoint - Current point
 * @param {number} duration - Current duration in ms
 * @param {number} minDuration - Minimum duration for long press (default 500ms)
 * @param {number} maxDistance - Maximum allowed movement (default 10px)
 * @returns {boolean} True if gesture is a long press
 */
export const isLongPress = (startPoint, currentPoint, duration, minDuration = 500, maxDistance = 10) => {
  const deltaX = Math.abs(currentPoint.x - startPoint.x);
  const deltaY = Math.abs(currentPoint.y - startPoint.y);
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  
  return duration >= minDuration && distance <= maxDistance;
};

/**
 * Gets the element under a touch point, handling shadow DOM
 * @param {number} x - Client X coordinate
 * @param {number} y - Client Y coordinate
 * @returns {Element} The element at the coordinates
 */
export const getElementAtTouch = (x, y) => {
  let element = document.elementFromPoint(x, y);
  
  // Handle shadow DOM
  while (element?.shadowRoot) {
    const shadowElement = element.shadowRoot.elementFromPoint(x, y);
    if (!shadowElement || shadowElement === element) break;
    element = shadowElement;
  }
  
  return element;
};

/**
 * Checks if touch events are supported
 * @returns {boolean} True if touch is supported
 */
export const isTouchSupported = () => {
  return 'ontouchstart' in window || 
         navigator.maxTouchPoints > 0 || 
         navigator.msMaxTouchPoints > 0;
};

/**
 * Checks if the device is likely a touch-primary device
 * @returns {boolean} True if touch is the primary input method
 */
export const isTouchPrimaryDevice = () => {
  return window.matchMedia('(pointer: coarse)').matches;
};

/**
 * Prevents default behavior and stops propagation for a touch event
 * @param {Event} event - The event to handle
 * @param {boolean} stopPropagation - Whether to stop propagation (default true)
 */
export const preventTouchDefault = (event, stopPropagation = true) => {
  if (event.cancelable) {
    event.preventDefault();
  }
  if (stopPropagation) {
    event.stopPropagation();
  }
};

/**
 * Creates a passive event listener options object
 * @param {boolean} passive - Whether the listener should be passive
 * @returns {Object} Event listener options
 */
export const getPassiveOptions = (passive = true) => {
  let supportsPassive = false;
  try {
    const opts = Object.defineProperty({}, 'passive', {
      get: function() {
        supportsPassive = true;
        return true;
      }
    });
    window.addEventListener('testPassive', null, opts);
    window.removeEventListener('testPassive', null, opts);
  } catch (e) {
    // Passive not supported
  }
  
  return supportsPassive ? { passive } : false;
};

/**
 * Triggers haptic feedback if available
 * @param {string} type - Type of haptic: 'light', 'medium', 'heavy', 'selection', 'success', 'warning', 'error'
 */
export const triggerHaptic = (type = 'light') => {
  // Check for Vibration API
  if (!navigator.vibrate) return;
  
  const patterns = {
    light: 10,
    medium: 20,
    heavy: 30,
    selection: 5,
    success: [10, 50, 10],
    warning: [20, 50, 20],
    error: [30, 50, 30, 50, 30]
  };
  
  const pattern = patterns[type] || patterns.light;
  navigator.vibrate(pattern);
};

/**
 * Calculates velocity for momentum scrolling
 * @param {Array} points - Array of points with timestamps [{x, y, timestamp}, ...]
 * @param {number} sampleCount - Number of recent points to use (default 5)
 * @returns {Object} Velocity { vx, vy } in pixels per millisecond
 */
export const calculateVelocity = (points, sampleCount = 5) => {
  if (!points || points.length < 2) {
    return { vx: 0, vy: 0 };
  }
  
  const recentPoints = points.slice(-sampleCount);
  if (recentPoints.length < 2) {
    return { vx: 0, vy: 0 };
  }
  
  const first = recentPoints[0];
  const last = recentPoints[recentPoints.length - 1];
  const duration = last.timestamp - first.timestamp;
  
  if (duration === 0) {
    return { vx: 0, vy: 0 };
  }
  
  return {
    vx: (last.x - first.x) / duration,
    vy: (last.y - first.y) / duration
  };
};

export default {
  normalizeTouchEvent,
  getTouchPoints,
  calculatePinchData,
  calculatePinchScale,
  calculatePinchRotation,
  calculateSwipeData,
  isTap,
  isLongPress,
  getElementAtTouch,
  isTouchSupported,
  isTouchPrimaryDevice,
  preventTouchDefault,
  getPassiveOptions,
  triggerHaptic,
  calculateVelocity
};
