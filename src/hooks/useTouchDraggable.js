/**
 * useTouchDraggable Hook
 * Makes any element touch-draggable
 * Used for popup windows, floating panels, HUDs
 */
import { useState, useCallback, useRef, useEffect } from 'react';
import { normalizeTouchEvent, triggerHaptic, getPassiveOptions } from '../utils/touchNormalization';

/**
 * @param {Object} options - Configuration options
 * @param {React.RefObject} options.elementRef - Reference to the draggable element
 * @param {React.RefObject} options.handleRef - Optional: specific drag handle element
 * @param {boolean} options.constrainToViewport - Keep element within viewport bounds
 * @param {boolean} options.snapToEdges - Snap to viewport edges when released
 * @param {number} options.snapThreshold - Distance from edge to trigger snap (px)
 * @param {Object} options.initialPosition - Initial position { x, y }
 * @param {Function} options.onDragStart - Called when drag starts
 * @param {Function} options.onDragMove - Called during drag with position
 * @param {Function} options.onDragEnd - Called when drag ends
 * @param {boolean} options.enabled - Whether dragging is enabled
 * @param {boolean} options.hapticFeedback - Trigger haptic on drag start
 * @param {boolean} options.savePosition - Persist position to localStorage
 * @param {string} options.storageKey - Key for localStorage persistence
 */
export const useTouchDraggable = ({
  elementRef,
  handleRef,
  constrainToViewport = true,
  snapToEdges = false,
  snapThreshold = 20,
  initialPosition = { x: 0, y: 0 },
  onDragStart,
  onDragMove,
  onDragEnd,
  enabled = true,
  hapticFeedback = true,
  savePosition = false,
  storageKey = 'draggable-position'
}) => {
  // Load saved position or use initial
  const getSavedPosition = () => {
    if (savePosition && storageKey) {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          return JSON.parse(saved);
        }
      } catch (e) {
        // Ignore localStorage errors
      }
    }
    return initialPosition;
  };

  const [position, setPosition] = useState(getSavedPosition);
  const [isDragging, setIsDragging] = useState(false);
  
  const dragStateRef = useRef({
    isActive: false,
    startX: 0,
    startY: 0,
    startPosX: 0,
    startPosY: 0,
    currentX: 0,
    currentY: 0,
    elementRect: null,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight
  });

  // Save position to localStorage
  const savePositionToStorage = useCallback((pos) => {
    if (savePosition && storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(pos));
      } catch (e) {
        // Ignore localStorage errors
      }
    }
  }, [savePosition, storageKey]);

  // Constrain position to viewport
  const constrainPosition = useCallback((x, y, rect) => {
    if (!constrainToViewport || !rect) return { x, y };
    
    const state = dragStateRef.current;
    const padding = 10; // Keep some padding from edges
    
    const minX = padding;
    const maxX = state.viewportWidth - rect.width - padding;
    const minY = padding;
    const maxY = state.viewportHeight - rect.height - padding;
    
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y))
    };
  }, [constrainToViewport]);

  // Snap position to edges
  const snapPosition = useCallback((x, y, rect) => {
    if (!snapToEdges || !rect) return { x, y };
    
    const state = dragStateRef.current;
    let snappedX = x;
    let snappedY = y;
    
    // Snap to left edge
    if (x < snapThreshold) {
      snappedX = 0;
    }
    // Snap to right edge
    else if (x > state.viewportWidth - rect.width - snapThreshold) {
      snappedX = state.viewportWidth - rect.width;
    }
    
    // Snap to top edge
    if (y < snapThreshold) {
      snappedY = 0;
    }
    // Snap to bottom edge
    else if (y > state.viewportHeight - rect.height - snapThreshold) {
      snappedY = state.viewportHeight - rect.height;
    }
    
    return { x: snappedX, y: snappedY };
  }, [snapToEdges, snapThreshold]);

  // Handle drag start
  const handleDragStart = useCallback((e) => {
    if (!enabled) return;
    
    // Prevent default to stop scrolling
    if (e.cancelable) {
      e.preventDefault();
    }
    
    const normalized = normalizeTouchEvent(e);
    const element = elementRef?.current;
    
    if (!element) return;
    
    const rect = element.getBoundingClientRect();
    
    dragStateRef.current = {
      isActive: true,
      startX: normalized.clientX,
      startY: normalized.clientY,
      startPosX: position.x,
      startPosY: position.y,
      currentX: position.x,
      currentY: position.y,
      elementRect: rect,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight
    };
    
    setIsDragging(true);
    
    if (hapticFeedback) {
      triggerHaptic('light');
    }
    
    if (onDragStart) {
      onDragStart({ x: position.x, y: position.y, originalEvent: e });
    }
  }, [enabled, elementRef, position, hapticFeedback, onDragStart]);

  // Handle drag move
  const handleDragMove = useCallback((e) => {
    if (!dragStateRef.current.isActive) return;
    
    // Prevent default to stop scrolling
    if (e.cancelable) {
      e.preventDefault();
    }
    
    const normalized = normalizeTouchEvent(e);
    const state = dragStateRef.current;
    
    const deltaX = normalized.clientX - state.startX;
    const deltaY = normalized.clientY - state.startY;
    
    let newX = state.startPosX + deltaX;
    let newY = state.startPosY + deltaY;
    
    // Apply constraints
    const constrained = constrainPosition(newX, newY, state.elementRect);
    newX = constrained.x;
    newY = constrained.y;
    
    state.currentX = newX;
    state.currentY = newY;
    
    setPosition({ x: newX, y: newY });
    
    if (onDragMove) {
      onDragMove({ x: newX, y: newY, deltaX, deltaY, originalEvent: e });
    }
  }, [constrainPosition, onDragMove]);

  // Handle drag end
  const handleDragEnd = useCallback((e) => {
    if (!dragStateRef.current.isActive) return;
    
    const state = dragStateRef.current;
    
    // Apply snapping if enabled
    let finalPos = { x: state.currentX, y: state.currentY };
    if (snapToEdges) {
      finalPos = snapPosition(state.currentX, state.currentY, state.elementRect);
    }
    
    setPosition(finalPos);
    savePositionToStorage(finalPos);
    
    dragStateRef.current.isActive = false;
    setIsDragging(false);
    
    if (onDragEnd) {
      onDragEnd({ x: finalPos.x, y: finalPos.y, originalEvent: e });
    }
  }, [snapToEdges, snapPosition, savePositionToStorage, onDragEnd]);

  // Handle mouse events for desktop support
  const handleMouseDown = useCallback((e) => {
    if (!enabled || e.button !== 0) return; // Only left click
    handleDragStart(e);
  }, [enabled, handleDragStart]);

  const handleMouseMove = useCallback((e) => {
    handleDragMove(e);
  }, [handleDragMove]);

  const handleMouseUp = useCallback((e) => {
    handleDragEnd(e);
  }, [handleDragEnd]);

  // Attach event listeners
  useEffect(() => {
    const handle = handleRef?.current || elementRef?.current;
    if (!handle || !enabled) return;
    
    const passiveOptions = getPassiveOptions(false);
    
    // Touch events on handle
    handle.addEventListener('touchstart', handleDragStart, passiveOptions);
    handle.addEventListener('mousedown', handleMouseDown);
    
    // Move and end events on document (for drag outside element)
    const handleDocumentTouchMove = (e) => {
      if (dragStateRef.current.isActive) {
        handleDragMove(e);
      }
    };
    
    const handleDocumentTouchEnd = (e) => {
      if (dragStateRef.current.isActive) {
        handleDragEnd(e);
      }
    };
    
    const handleDocumentMouseMove = (e) => {
      if (dragStateRef.current.isActive) {
        handleMouseMove(e);
      }
    };
    
    const handleDocumentMouseUp = (e) => {
      if (dragStateRef.current.isActive) {
        handleMouseUp(e);
      }
    };
    
    document.addEventListener('touchmove', handleDocumentTouchMove, passiveOptions);
    document.addEventListener('touchend', handleDocumentTouchEnd, passiveOptions);
    document.addEventListener('touchcancel', handleDocumentTouchEnd, passiveOptions);
    document.addEventListener('mousemove', handleDocumentMouseMove);
    document.addEventListener('mouseup', handleDocumentMouseUp);
    
    // Update viewport dimensions on resize
    const handleResize = () => {
      dragStateRef.current.viewportWidth = window.innerWidth;
      dragStateRef.current.viewportHeight = window.innerHeight;
      
      // Re-constrain position if needed
      if (constrainToViewport && elementRef?.current) {
        const rect = elementRef.current.getBoundingClientRect();
        const constrained = constrainPosition(position.x, position.y, rect);
        if (constrained.x !== position.x || constrained.y !== position.y) {
          setPosition(constrained);
          savePositionToStorage(constrained);
        }
      }
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      handle.removeEventListener('touchstart', handleDragStart);
      handle.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('touchmove', handleDocumentTouchMove);
      document.removeEventListener('touchend', handleDocumentTouchEnd);
      document.removeEventListener('touchcancel', handleDocumentTouchEnd);
      document.removeEventListener('mousemove', handleDocumentMouseMove);
      document.removeEventListener('mouseup', handleDocumentMouseUp);
      window.removeEventListener('resize', handleResize);
    };
  }, [
    elementRef, handleRef, enabled, constrainToViewport, position,
    handleDragStart, handleDragMove, handleDragEnd,
    handleMouseDown, handleMouseMove, handleMouseUp,
    constrainPosition, savePositionToStorage
  ]);

  // Reset position function
  const resetPosition = useCallback((newPosition = initialPosition) => {
    setPosition(newPosition);
    savePositionToStorage(newPosition);
  }, [initialPosition, savePositionToStorage]);

  // Get style object for positioning
  const getPositionStyle = useCallback(() => ({
    transform: `translate(${position.x}px, ${position.y}px)`,
    transition: isDragging ? 'none' : 'transform 0.2s ease-out'
  }), [position, isDragging]);

  return {
    position,
    setPosition,
    isDragging,
    resetPosition,
    getPositionStyle,
    dragHandlers: {
      onTouchStart: handleDragStart,
      onMouseDown: handleMouseDown
    }
  };
};

/**
 * Simple hook for making an element draggable with touch
 * Returns props to spread on the draggable element
 */
export const useSimpleTouchDrag = ({
  onDrag,
  onDragEnd,
  enabled = true
}) => {
  const isDragging = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  
  const handleTouchStart = useCallback((e) => {
    if (!enabled) return;
    const touch = e.touches[0];
    isDragging.current = true;
    startPos.current = { x: touch.clientX, y: touch.clientY };
  }, [enabled]);
  
  const handleTouchMove = useCallback((e) => {
    if (!isDragging.current) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - startPos.current.x;
    const deltaY = touch.clientY - startPos.current.y;
    
    if (onDrag) {
      onDrag({ deltaX, deltaY, x: touch.clientX, y: touch.clientY });
    }
  }, [onDrag]);
  
  const handleTouchEnd = useCallback((e) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    
    if (onDragEnd) {
      onDragEnd();
    }
  }, [onDragEnd]);
  
  return {
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd
  };
};

/**
 * Hook for dragging items between containers (e.g., inventory)
 */
export const useTouchDragAndDrop = ({
  onDragStart,
  onDragOver,
  onDrop,
  enabled = true,
  hapticFeedback = true
}) => {
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragPosition, setDragPosition] = useState(null);
  const dragStateRef = useRef({
    item: null,
    startX: 0,
    startY: 0
  });
  
  const startDrag = useCallback((item, e) => {
    if (!enabled) return;
    
    const touch = e.touches ? e.touches[0] : e;
    
    dragStateRef.current = {
      item,
      startX: touch.clientX,
      startY: touch.clientY
    };
    
    setDraggedItem(item);
    setDragPosition({ x: touch.clientX, y: touch.clientY });
    
    if (hapticFeedback) {
      triggerHaptic('medium');
    }
    
    if (onDragStart) {
      onDragStart(item, { x: touch.clientX, y: touch.clientY });
    }
  }, [enabled, hapticFeedback, onDragStart]);
  
  const updateDrag = useCallback((e) => {
    if (!draggedItem) return;
    
    const touch = e.touches ? e.touches[0] : e;
    setDragPosition({ x: touch.clientX, y: touch.clientY });
    
    // Find element under touch point
    const elementUnder = document.elementFromPoint(touch.clientX, touch.clientY);
    
    if (onDragOver && elementUnder) {
      onDragOver(draggedItem, elementUnder, { x: touch.clientX, y: touch.clientY });
    }
  }, [draggedItem, onDragOver]);
  
  const endDrag = useCallback((e) => {
    if (!draggedItem) return;
    
    const touch = e.changedTouches ? e.changedTouches[0] : e;
    const elementUnder = document.elementFromPoint(touch.clientX, touch.clientY);
    
    if (onDrop && elementUnder) {
      if (hapticFeedback) {
        triggerHaptic('light');
      }
      onDrop(draggedItem, elementUnder, { x: touch.clientX, y: touch.clientY });
    }
    
    setDraggedItem(null);
    setDragPosition(null);
    dragStateRef.current.item = null;
  }, [draggedItem, hapticFeedback, onDrop]);
  
  const cancelDrag = useCallback(() => {
    setDraggedItem(null);
    setDragPosition(null);
    dragStateRef.current.item = null;
  }, []);
  
  return {
    draggedItem,
    dragPosition,
    isDragging: draggedItem !== null,
    startDrag,
    updateDrag,
    endDrag,
    cancelDrag
  };
};

export default useTouchDraggable;
