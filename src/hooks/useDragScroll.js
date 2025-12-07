import { useRef, useEffect, useCallback, useState } from 'react';

/**
 * Custom hook for implementing smooth click-and-drag scrolling functionality
 * Supports both mouse and touch interactions with momentum physics
 * 
 * @param {Object} options - Configuration options
 * @param {HTMLElement} options.containerRef - Reference to the scrollable container
 * @param {boolean} options.enabled - Whether drag scrolling is enabled
 * @param {number} options.friction - Friction coefficient for momentum (0.95-0.99)
 * @param {number} options.threshold - Minimum movement distance to start drag
 * @param {boolean} options.allowClickThrough - Allow clicks to pass through when not dragging
 * @param {Function} options.onDragStart - Callback when drag starts
 * @param {Function} options.onDragEnd - Callback when drag ends
 * @param {Function} options.onScroll - Callback during scroll
 */
export const useDragScroll = ({
  containerRef,
  enabled = true,
  friction = 0.95,
  threshold = 5,
  allowClickThrough = true,
  onDragStart,
  onDragEnd,
  onScroll
} = {}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isMomentumScrolling, setIsMomentumScrolling] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  
  const dragState = useRef({
    isDragging: false,
    hasMoved: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
    velocityX: 0,
    velocityY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    animationId: null,
    clickTarget: null
  });

  const momentumAnimation = useRef({
    velocityX: 0,
    velocityY: 0,
    animationId: null
  });

  // Helper to get the scroll element (support both direct refs and object refs)
  const getScrollElement = useCallback(() => {
    if (!containerRef) return null;
    return containerRef.current || containerRef;
  }, [containerRef]);

  // Helper function to update scroll position and trigger callbacks
  const updateScrollPosition = useCallback((scrollElement, scrollLeft, scrollTop) => {
    // Update the actual scroll position
    scrollElement.scrollLeft = scrollLeft;
    scrollElement.scrollTop = scrollTop;
    
    // Trigger onScroll callback for virtual scrolling systems
    onScroll?.({
      scrollLeft,
      scrollTop
    });
    
    // Create and dispatch a synthetic scroll event for components that listen to native events
    const scrollEvent = new Event('scroll', { bubbles: true });
    scrollElement.dispatchEvent(scrollEvent);
  }, [onScroll]);

  // Apply cursor and user-select styles during drag
  const applyDragStyles = useCallback((element, dragging) => {
    if (!element) return;
    
    if (dragging) {
      element.style.cursor = 'grabbing';
      element.style.userSelect = 'none';
      element.style.scrollBehavior = 'auto'; // Disable smooth scrolling during drag
    } else {
      element.style.cursor = '';
      element.style.userSelect = '';
      element.style.scrollBehavior = ''; // Restore scroll behavior
    }
  }, []);

  // Mouse event handlers
  const handleMouseDown = useCallback((e) => {
    const scrollElement = getScrollElement();
    if (!scrollElement || !enabled) return;

    // Ignore right-click and middle-click
    if (e.button !== 0) return;

    // Ignore if clicking on interactive elements (buttons, links, inputs, etc.)
    const target = e.target;
    const isInteractive = target.closest('button, a, input, textarea, select, [role="button"]');
    // Don't ignore draggable elements - let HTML5 drag-and-drop handle them
    if (isInteractive) {
      return;
    }
    
    // Check if the target or any parent is draggable
    const isDraggable = target.closest('[draggable="true"]');
    if (isDraggable) {
      // Don't interfere with HTML5 drag-and-drop
      return;
    }
    
    const drag = dragState.current;
    drag.isDragging = true;
    drag.hasMoved = false; // Reset movement flag
    drag.startX = e.pageX;
    drag.startY = e.pageY;
    drag.scrollLeft = scrollElement.scrollLeft;
    drag.scrollTop = scrollElement.scrollTop;
    drag.lastX = e.pageX;
    drag.lastY = e.pageY;
    drag.lastTime = Date.now();
    drag.velocityX = 0;
    drag.velocityY = 0;
    drag.clickTarget = e.target;

    setIsDragging(true);
    setHasMoved(false);
    applyDragStyles(scrollElement, true);

    // Prevent text selection during drag
    e.preventDefault();
  }, [enabled, getScrollElement, applyDragStyles]);

  const handleMouseMove = useCallback((e) => {
    const drag = dragState.current;
    if (!drag.isDragging) return;

    const scrollElement = getScrollElement();
    if (!scrollElement) return;

    const deltaX = e.pageX - drag.lastX;
    const deltaY = e.pageY - drag.lastY;
    const totalDeltaX = Math.abs(e.pageX - drag.startX);
    const totalDeltaY = Math.abs(e.pageY - drag.startY);

    // Only start actual scrolling if we've moved beyond the threshold
    if (!drag.hasMoved && (totalDeltaX > threshold || totalDeltaY > threshold)) {
      drag.hasMoved = true;
      setHasMoved(true);
      onDragStart?.();
    }

    if (drag.hasMoved) {
      // Calculate velocity for momentum
      const now = Date.now();
      const timeDelta = now - drag.lastTime;
      if (timeDelta > 0) {
        drag.velocityX = deltaX / timeDelta;
        drag.velocityY = deltaY / timeDelta;
      }

      // Perform the scroll using our helper function
      const newScrollLeft = drag.scrollLeft - (e.pageX - drag.startX);
      const newScrollTop = drag.scrollTop - (e.pageY - drag.startY);
      updateScrollPosition(scrollElement, newScrollLeft, newScrollTop);

      drag.lastX = e.pageX;
      drag.lastY = e.pageY;
      drag.lastTime = now;
    }

    e.preventDefault();
  }, [threshold, getScrollElement, onDragStart, updateScrollPosition]);

  const handleMouseUp = useCallback((e) => {
    const drag = dragState.current;
    if (!drag.isDragging) return;

    drag.isDragging = false;
    setIsDragging(false);

    const scrollElement = getScrollElement();
    if (!scrollElement) {
      setHasMoved(false);
      drag.hasMoved = false;
      return;
    }

    const hadMoved = drag.hasMoved;

    // Only apply momentum if we actually moved
    if (!hadMoved) {
      applyDragStyles(scrollElement, false);
      onDragEnd?.();
      // Immediately reset hasMoved if there was no movement
      setHasMoved(false);
      drag.hasMoved = false;
      return;
    }

    setIsMomentumScrolling(true);

    // Apply momentum physics
    const momentum = momentumAnimation.current;
    momentum.velocityX = drag.velocityX * 100; // Scale velocity
    momentum.velocityY = drag.velocityY * 100;

    const animateMomentum = () => {
      const maxScrollLeft = scrollElement.scrollWidth - scrollElement.clientWidth;
      const maxScrollTop = scrollElement.scrollHeight - scrollElement.clientHeight;
      
      // Apply friction
      momentum.velocityX *= friction;
      momentum.velocityY *= friction;

      // Check if momentum is significant enough to continue
      const minVelocity = 0.1;
      if (Math.abs(momentum.velocityX) < minVelocity && Math.abs(momentum.velocityY) < minVelocity) {
        setIsMomentumScrolling(false);
        applyDragStyles(scrollElement, false);
        onDragEnd?.();
        
        // Delay resetting hasMoved to prevent click-through after momentum ends
        setTimeout(() => {
          setHasMoved(false);
          drag.hasMoved = false;
        }, 100);
        return;
      }

      // Apply momentum to scroll position
      let newScrollLeft = scrollElement.scrollLeft - momentum.velocityX;
      let newScrollTop = scrollElement.scrollTop - momentum.velocityY;

      // Clamp values and bounce at edges
      if (newScrollLeft < 0) {
        newScrollLeft = 0;
        momentum.velocityX *= -0.3; // Bounce effect
      } else if (newScrollLeft > maxScrollLeft) {
        newScrollLeft = maxScrollLeft;
        momentum.velocityX *= -0.3;
      }

      if (newScrollTop < 0) {
        newScrollTop = 0;
        momentum.velocityY *= -0.3;
      } else if (newScrollTop > maxScrollTop) {
        newScrollTop = maxScrollTop;
        momentum.velocityY *= -0.3;
      }

      // Use our helper function to update scroll position
      updateScrollPosition(scrollElement, newScrollLeft, newScrollTop);

      // Continue animation
      momentum.animationId = requestAnimationFrame(animateMomentum);
    };

    // Start momentum animation
    momentum.animationId = requestAnimationFrame(animateMomentum);
  }, [friction, getScrollElement, onDragEnd, updateScrollPosition, applyDragStyles]);

  // Touch event handlers (similar to mouse handlers)
  const handleTouchStart = useCallback((e) => {
    const scrollElement = getScrollElement();
    if (!scrollElement || !enabled) return;

    const touch = e.touches[0];
    if (!touch) return;

    // Ignore if touching interactive elements
    const target = e.target;
    const isInteractive = target.closest('button, a, input, textarea, select, [role="button"], [draggable="true"]');
    if (isInteractive) {
      return;
    }

    const drag = dragState.current;
    drag.isDragging = true;
    drag.hasMoved = false;
    drag.startX = touch.pageX;
    drag.startY = touch.pageY;
    drag.scrollLeft = scrollElement.scrollLeft;
    drag.scrollTop = scrollElement.scrollTop;
    drag.lastX = touch.pageX;
    drag.lastY = touch.pageY;
    drag.lastTime = Date.now();
    drag.velocityX = 0;
    drag.velocityY = 0;

    setIsDragging(true);
    setHasMoved(false);
    applyDragStyles(scrollElement, true);
  }, [enabled, getScrollElement, applyDragStyles]);

  const handleTouchMove = useCallback((e) => {
    const drag = dragState.current;
    if (!drag.isDragging) return;

    const scrollElement = getScrollElement();
    if (!scrollElement) return;

    const touch = e.touches[0];
    if (!touch) return;

    const deltaX = touch.pageX - drag.lastX;
    const deltaY = touch.pageY - drag.lastY;
    const totalDeltaX = Math.abs(touch.pageX - drag.startX);
    const totalDeltaY = Math.abs(touch.pageY - drag.startY);

    if (!drag.hasMoved && (totalDeltaX > threshold || totalDeltaY > threshold)) {
      drag.hasMoved = true;
      setHasMoved(true);
      onDragStart?.();
    }

    if (drag.hasMoved) {
      const now = Date.now();
      const timeDelta = now - drag.lastTime;
      if (timeDelta > 0) {
        drag.velocityX = deltaX / timeDelta;
        drag.velocityY = deltaY / timeDelta;
      }

      // Perform the scroll using our helper function
      const newScrollLeft = drag.scrollLeft - (touch.pageX - drag.startX);
      const newScrollTop = drag.scrollTop - (touch.pageY - drag.startY);
      updateScrollPosition(scrollElement, newScrollLeft, newScrollTop);

      drag.lastX = touch.pageX;
      drag.lastY = touch.pageY;
      drag.lastTime = now;

      e.preventDefault();
    }
  }, [threshold, getScrollElement, onDragStart, updateScrollPosition]);

  const handleTouchEnd = useCallback((e) => {
    const drag = dragState.current;
    if (!drag.isDragging) return;

    drag.isDragging = false;
    setIsDragging(false);

    const scrollElement = getScrollElement();
    if (!scrollElement) {
      setHasMoved(false);
      drag.hasMoved = false;
      return;
    }

    const hadMoved = drag.hasMoved;

    if (!hadMoved) {
      applyDragStyles(scrollElement, false);
      onDragEnd?.();
      setHasMoved(false);
      drag.hasMoved = false;
      return;
    }

    setIsMomentumScrolling(true);

    const momentum = momentumAnimation.current;
    momentum.velocityX = drag.velocityX * 100;
    momentum.velocityY = drag.velocityY * 100;

    const animateMomentum = () => {
      const maxScrollLeft = scrollElement.scrollWidth - scrollElement.clientWidth;
      const maxScrollTop = scrollElement.scrollHeight - scrollElement.clientHeight;
      
      momentum.velocityX *= friction;
      momentum.velocityY *= friction;

      const minVelocity = 0.1;
      if (Math.abs(momentum.velocityX) < minVelocity && Math.abs(momentum.velocityY) < minVelocity) {
        setIsMomentumScrolling(false);
        applyDragStyles(scrollElement, false);
        onDragEnd?.();
        
        setTimeout(() => {
          setHasMoved(false);
          drag.hasMoved = false;
        }, 100);
        return;
      }

      let newScrollLeft = scrollElement.scrollLeft - momentum.velocityX;
      let newScrollTop = scrollElement.scrollTop - momentum.velocityY;

      if (newScrollLeft < 0) {
        newScrollLeft = 0;
        momentum.velocityX *= -0.3;
      } else if (newScrollLeft > maxScrollLeft) {
        newScrollLeft = maxScrollLeft;
        momentum.velocityX *= -0.3;
      }

      if (newScrollTop < 0) {
        newScrollTop = 0;
        momentum.velocityY *= -0.3;
      } else if (newScrollTop > maxScrollTop) {
        newScrollTop = maxScrollTop;
        momentum.velocityY *= -0.3;
      }

      // Use our helper function to update scroll position
      updateScrollPosition(scrollElement, newScrollLeft, newScrollTop);

      momentum.animationId = requestAnimationFrame(animateMomentum);
    };

    momentum.animationId = requestAnimationFrame(animateMomentum);
  }, [friction, getScrollElement, onDragEnd, updateScrollPosition, applyDragStyles]);

  const handleClick = useCallback((e) => {
    const drag = dragState.current;
    // Only prevent click if we actually moved during the drag
    if (drag.hasMoved) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  }, []);

  // Keyboard navigation fallback
  const handleKeyDown = useCallback((e) => {
    const scrollElement = getScrollElement();
    if (!scrollElement || !enabled) return;

    const scrollAmount = 50;
    let handled = false;

    switch (e.key) {
      case 'ArrowUp':
        scrollElement.scrollTop -= scrollAmount;
        handled = true;
        break;
      case 'ArrowDown':
        scrollElement.scrollTop += scrollAmount;
        handled = true;
        break;
      case 'ArrowLeft':
        scrollElement.scrollLeft -= scrollAmount;
        handled = true;
        break;
      case 'ArrowRight':
        scrollElement.scrollLeft += scrollAmount;
        handled = true;
        break;
      case 'PageUp':
        scrollElement.scrollTop -= scrollElement.clientHeight * 0.8;
        handled = true;
        break;
      case 'PageDown':
        scrollElement.scrollTop += scrollElement.clientHeight * 0.8;
        handled = true;
        break;
    }

    if (handled) {
      e.preventDefault();
      // Trigger our scroll update for keyboard navigation too
      updateScrollPosition(scrollElement, scrollElement.scrollLeft, scrollElement.scrollTop);
    }
  }, [enabled, getScrollElement, updateScrollPosition]);

  // Set up event listeners
  useEffect(() => {
    const scrollElement = getScrollElement();
    if (!scrollElement || !enabled) {
      return;
    }

    // Verify scrollElement is a valid DOM element with addEventListener
    if (typeof scrollElement.addEventListener !== 'function') {
      return;
    }

    // Add passive event listeners for better performance
    const mouseMoveOptions = { passive: false, capture: true };
    const mouseUpOptions = { passive: false, capture: true };
    const touchMoveOptions = { passive: false, capture: true };
    const touchEndOptions = { passive: false, capture: true };

    // Mouse events
    scrollElement.addEventListener('mousedown', handleMouseDown, { passive: false });
    document.addEventListener('mousemove', handleMouseMove, mouseMoveOptions);
    document.addEventListener('mouseup', handleMouseUp, mouseUpOptions);
    scrollElement.addEventListener('click', handleClick, { passive: false, capture: true });

    // Touch events
    scrollElement.addEventListener('touchstart', handleTouchStart, { passive: false });
    scrollElement.addEventListener('touchmove', handleTouchMove, touchMoveOptions);
    scrollElement.addEventListener('touchend', handleTouchEnd, touchEndOptions);

    // Keyboard events
    scrollElement.addEventListener('keydown', handleKeyDown);

    // Cleanup
    return () => {
      // Cancel any ongoing animations
      if (momentumAnimation.current.animationId) {
        cancelAnimationFrame(momentumAnimation.current.animationId);
      }

      // Remove event listeners
      scrollElement.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mousemove', handleMouseMove, mouseMoveOptions);
      document.removeEventListener('mouseup', handleMouseUp, mouseUpOptions);
      scrollElement.removeEventListener('click', handleClick);
      scrollElement.removeEventListener('touchstart', handleTouchStart);
      scrollElement.removeEventListener('touchmove', handleTouchMove, touchMoveOptions);
      scrollElement.removeEventListener('touchend', handleTouchEnd);
      scrollElement.removeEventListener('keydown', handleKeyDown);

      // Reset styles
      applyDragStyles(scrollElement, false);
    };
  }, [
    enabled,
    getScrollElement,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleClick,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleKeyDown,
    applyDragStyles
  ]);

  // Expose state and controls
  return {
    isDragging,
    isMomentumScrolling,
    hasMoved, // EXPOSED: Now components can check if a drag-scroll just occurred
    scrollElement: getScrollElement(),
    // Programmatic scroll methods
    scrollTo: useCallback((x, y) => {
      const scrollElement = getScrollElement();
      if (scrollElement) {
        scrollElement.scrollTo(x, y);
        // Also trigger our update function for consistency
        updateScrollPosition(scrollElement, x, y);
      }
    }, [getScrollElement, updateScrollPosition]),
    scrollToTop: useCallback(() => {
      const scrollElement = getScrollElement();
      if (scrollElement) {
        scrollElement.scrollTo({ top: 0, behavior: 'smooth' });
        updateScrollPosition(scrollElement, scrollElement.scrollLeft, 0);
      }
    }, [getScrollElement, updateScrollPosition]),
    scrollToBottom: useCallback(() => {
      const scrollElement = getScrollElement();
      if (scrollElement) {
        const bottom = scrollElement.scrollHeight;
        scrollElement.scrollTo({ top: bottom, behavior: 'smooth' });
        updateScrollPosition(scrollElement, scrollElement.scrollLeft, bottom);
      }
    }, [getScrollElement, updateScrollPosition])
  };
};

export default useDragScroll;