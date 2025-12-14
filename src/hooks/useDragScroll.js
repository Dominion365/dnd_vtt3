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
 * @param {string} options.direction - Scroll direction: 'vertical', 'horizontal', or 'both'
 * @param {string} options.overscrollBehavior - Edge behavior: 'bounce', 'clamp', or 'none'
 * @param {boolean} options.scrollIndicator - Show scroll indicators
 * @param {boolean} options.pullToRefresh - Enable pull-to-refresh gesture
 * @param {Function} options.onPullToRefresh - Callback when pull-to-refresh is triggered
 * @param {boolean} options.snapToItems - Enable snap scrolling to items
 * @param {string} options.itemSelector - CSS selector for snap target items
 * @param {boolean} options.hapticFeedback - Enable haptic feedback on gestures
 */
export const useDragScroll = ({
  containerRef,
  enabled = true,
  friction = 0.95,
  threshold = 5,
  allowClickThrough = true,
  onDragStart,
  onDragEnd,
  onScroll,
  direction = 'both',
  overscrollBehavior = 'bounce',
  scrollIndicator = false,
  pullToRefresh = false,
  onPullToRefresh,
  snapToItems = false,
  itemSelector = '.scroll-item',
  hapticFeedback = false
} = {}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isMomentumScrolling, setIsMomentumScrolling] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [isPullingToRefresh, setIsPullingToRefresh] = useState(false);
  const [pullProgress, setPullProgress] = useState(0);
  const [showScrollIndicators, setShowScrollIndicators] = useState(false);
  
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
    clickTarget: null,
    pullDistance: 0,
    isPullRefreshActive: false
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

  // Helper to trigger haptic feedback
  const triggerHaptic = useCallback((type = 'light') => {
    if (!hapticFeedback || !navigator.vibrate) return;
    const patterns = {
      light: 10,
      medium: 20,
      heavy: 30
    };
    navigator.vibrate(patterns[type] || patterns.light);
  }, [hapticFeedback]);

  // Helper function to update scroll position and trigger callbacks
  const updateScrollPosition = useCallback((scrollElement, scrollLeft, scrollTop) => {
    // Apply direction constraints
    let finalScrollLeft = scrollLeft;
    let finalScrollTop = scrollTop;

    if (direction === 'vertical') {
      finalScrollLeft = scrollElement.scrollLeft; // Don't change horizontal
    } else if (direction === 'horizontal') {
      finalScrollTop = scrollElement.scrollTop; // Don't change vertical
    }

    // Handle overscroll behavior based on configuration
    const maxScrollLeft = scrollElement.scrollWidth - scrollElement.clientWidth;
    const maxScrollTop = scrollElement.scrollHeight - scrollElement.clientHeight;

    if (overscrollBehavior === 'bounce') {
      // For bounce behavior, we need to handle the case where content fits within container
      // In this case, we use CSS transforms to simulate overscroll since browsers don't allow negative scroll positions

      // Check if we're trying to scroll beyond boundaries
      const isOverscrollingLeft = finalScrollLeft < 0;
      const isOverscrollingRight = finalScrollLeft > maxScrollLeft;
      const isOverscrollingTop = finalScrollTop < 0;
      const isOverscrollingBottom = finalScrollTop > maxScrollTop;

      // If we're overscrolling, use CSS transforms instead of scroll position
      if (isOverscrollingLeft || isOverscrollingRight || isOverscrollingTop || isOverscrollingBottom) {
        // Calculate the overscroll amount (how far beyond the boundary we're trying to scroll)
        const overscrollLeft = isOverscrollingLeft ? finalScrollLeft : 0;
        const overscrollRight = isOverscrollingRight ? finalScrollLeft - maxScrollLeft : 0;
        const overscrollTop = isOverscrollingTop ? finalScrollTop : 0;
        const overscrollBottom = isOverscrollingBottom ? finalScrollTop - maxScrollTop : 0;

        // Apply damping to the overscroll amount
        const dampedOverscrollLeft = overscrollLeft * 0.3;
        const dampedOverscrollRight = overscrollRight * 0.3;
        const dampedOverscrollTop = overscrollTop * 0.3;
        const dampedOverscrollBottom = overscrollBottom * 0.3;

        // Clamp to reasonable limits
        const clampedOverscrollLeft = Math.max(-100, dampedOverscrollLeft);
        const clampedOverscrollRight = Math.min(100, dampedOverscrollRight);
        const clampedOverscrollTop = Math.max(-100, dampedOverscrollTop);
        const clampedOverscrollBottom = Math.min(100, dampedOverscrollBottom);

        // Apply CSS transform for overscroll effect
        // We need to transform the content, not the container itself
        const transformX = (isOverscrollingLeft || isOverscrollingRight) ? (clampedOverscrollLeft + clampedOverscrollRight) : 0;
        const transformY = (isOverscrollingTop || isOverscrollingBottom) ? (clampedOverscrollTop + clampedOverscrollBottom) : 0;

        // Apply transform to all direct children to simulate content movement
        const children = scrollElement.children;
        for (let i = 0; i < children.length; i++) {
          const child = children[i];
          child.style.transform = `translate(${transformX}px, ${transformY}px)`;
          child.style.transition = 'transform 0.1s ease-out';
        }

        // Set scroll position to boundary values
        finalScrollLeft = isOverscrollingLeft ? 0 : (isOverscrollingRight ? maxScrollLeft : finalScrollLeft);
        finalScrollTop = isOverscrollingTop ? 0 : (isOverscrollingBottom ? maxScrollTop : finalScrollTop);
      } else {
        // Normal scrolling within bounds - remove any transforms from children
        const children = scrollElement.children;
        for (let i = 0; i < children.length; i++) {
          const child = children[i];
          child.style.transform = '';
          child.style.transition = '';
        }
      }
    } else if (overscrollBehavior === 'clamp') {
      // Strict clamping to valid ranges
      finalScrollLeft = Math.max(0, Math.min(maxScrollLeft, finalScrollLeft));
      finalScrollTop = Math.max(0, Math.min(maxScrollTop, finalScrollTop));
    }
    // 'none' - allow free scrolling without constraints

    // Update the actual scroll position
    scrollElement.scrollLeft = finalScrollLeft;
    scrollElement.scrollTop = finalScrollTop;

    // Trigger onScroll callback for virtual scrolling systems
    onScroll?.({
      scrollLeft: finalScrollLeft,
      scrollTop: finalScrollTop
    });

    // Create and dispatch a synthetic scroll event for components that listen to native events
    const scrollEvent = new Event('scroll', { bubbles: true });
    scrollElement.dispatchEvent(scrollEvent);

    // Show scroll indicators
    if (scrollIndicator) {
      setShowScrollIndicators(true);
    }
  }, [onScroll, direction, scrollIndicator, overscrollBehavior]);

  // Helper to find snap target
  const findSnapTarget = useCallback((scrollElement) => {
    if (!snapToItems || !itemSelector) return null;
    
    const items = scrollElement.querySelectorAll(itemSelector);
    if (!items.length) return null;
    
    const containerRect = scrollElement.getBoundingClientRect();
    const containerCenter = {
      x: containerRect.left + containerRect.width / 2,
      y: containerRect.top + containerRect.height / 2
    };
    
    let closestItem = null;
    let closestDistance = Infinity;
    
    items.forEach((item) => {
      const itemRect = item.getBoundingClientRect();
      const itemCenter = {
        x: itemRect.left + itemRect.width / 2,
        y: itemRect.top + itemRect.height / 2
      };
      
      const distance = Math.sqrt(
        Math.pow(itemCenter.x - containerCenter.x, 2) +
        Math.pow(itemCenter.y - containerCenter.y, 2)
      );
      
      if (distance < closestDistance) {
        closestDistance = distance;
        closestItem = item;
      }
    });
    
    return closestItem;
  }, [snapToItems, itemSelector]);

  // Helper to snap to item
  const snapToItem = useCallback((scrollElement, item) => {
    if (!item) return;
    
    const containerRect = scrollElement.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    
    const scrollLeft = scrollElement.scrollLeft + (itemRect.left - containerRect.left);
    const scrollTop = scrollElement.scrollTop + (itemRect.top - containerRect.top);
    
    // Smooth scroll to snap position
    scrollElement.scrollTo({
      left: direction !== 'vertical' ? scrollLeft : scrollElement.scrollLeft,
      top: direction !== 'horizontal' ? scrollTop : scrollElement.scrollTop,
      behavior: 'smooth'
    });
    
    triggerHaptic('light');
  }, [direction, triggerHaptic]);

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

    // Debug: Log scroll element dimensions and properties
    console.log('DragScroll - MouseDown - Scroll Element Info:', {
      element: scrollElement,
      tagName: scrollElement.tagName,
      className: scrollElement.className,
      id: scrollElement.id,
      scrollWidth: scrollElement.scrollWidth,
      scrollHeight: scrollElement.scrollHeight,
      clientWidth: scrollElement.clientWidth,
      clientHeight: scrollElement.clientHeight,
      offsetWidth: scrollElement.offsetWidth,
      offsetHeight: scrollElement.offsetHeight,
      scrollLeft: scrollElement.scrollLeft,
      scrollTop: scrollElement.scrollTop,
      maxScrollLeft: scrollElement.scrollWidth - scrollElement.clientWidth,
      maxScrollTop: scrollElement.scrollHeight - scrollElement.clientHeight,
      computedStyle: window.getComputedStyle(scrollElement),
      parentElement: scrollElement.parentElement,
      parentComputedStyle: scrollElement.parentElement ? window.getComputedStyle(scrollElement.parentElement) : null
    });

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

    console.log('MouseMove:', {
      pageX: e.pageX,
      pageY: e.pageY,
      lastX: drag.lastX,
      lastY: drag.lastY,
      startX: drag.startX,
      startY: drag.startY
    });

    const deltaX = e.pageX - drag.lastX;
    const deltaY = e.pageY - drag.lastY;
    const totalDeltaX = Math.abs(e.pageX - drag.startX);
    const totalDeltaY = Math.abs(e.pageY - drag.startY);

    // Only start actual scrolling if we've moved beyond the threshold
    if (!drag.hasMoved && (totalDeltaX > threshold || totalDeltaY > threshold)) {
      drag.hasMoved = true;
      setHasMoved(true);
      onDragStart?.();
      console.log('Drag started');
    }

    if (drag.hasMoved) {
      // Calculate velocity for momentum
      const now = Date.now();
      const timeDelta = now - drag.lastTime;
      if (timeDelta > 0) {
        drag.velocityX = deltaX / timeDelta;
        drag.velocityY = deltaY / timeDelta;
        console.log('Velocity:', { velocityX: drag.velocityX, velocityY: drag.velocityY });
      }

      // Perform the scroll using our helper function
      const newScrollLeft = drag.scrollLeft - (e.pageX - drag.startX);
      const newScrollTop = drag.scrollTop - (e.pageY - drag.startY);

      console.log('Scroll position update:', {
        newScrollLeft,
        newScrollTop,
        currentScrollLeft: scrollElement.scrollLeft,
        currentScrollTop: scrollElement.scrollTop
      });

      // Let updateScrollPosition handle the clamping and boundary logic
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
    momentum.velocityX = direction !== 'vertical' ? drag.velocityX * 100 : 0; // Scale velocity
    momentum.velocityY = direction !== 'horizontal' ? drag.velocityY * 100 : 0;

  const animateMomentum = () => {
      // Check if scrollElement is still available
      const scrollElement = getScrollElement();
      if (!scrollElement) {
        setIsMomentumScrolling(false);
        setHasMoved(false);
        dragState.current.hasMoved = false;
        return;
      }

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

        // Hide scroll indicators after a delay
        if (scrollIndicator) {
          setTimeout(() => setShowScrollIndicators(false), 1000);
        }

        // Snap to item if enabled
        if (snapToItems) {
          const snapTarget = findSnapTarget(scrollElement);
          if (snapTarget) {
            snapToItem(scrollElement, snapTarget);
          }
        }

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

      // Handle edge behavior based on overscrollBehavior
      if (overscrollBehavior === 'bounce') {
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
      } else if (overscrollBehavior === 'clamp') {
        // Just clamp without bounce
        newScrollLeft = Math.max(0, Math.min(maxScrollLeft, newScrollLeft));
        newScrollTop = Math.max(0, Math.min(maxScrollTop, newScrollTop));

        // Stop momentum at edges
        if (newScrollLeft <= 0 || newScrollLeft >= maxScrollLeft) {
          momentum.velocityX = 0;
        }
        if (newScrollTop <= 0 || newScrollTop >= maxScrollTop) {
          momentum.velocityY = 0;
        }
      }
      // 'none' - allow free scrolling without constraints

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
    drag.pullDistance = 0;
    drag.isPullRefreshActive = false;

    setIsDragging(true);
    setHasMoved(false);
    applyDragStyles(scrollElement, true);
    
    // Show scroll indicators on touch
    if (scrollIndicator) {
      setShowScrollIndicators(true);
    }
  }, [enabled, getScrollElement, applyDragStyles, scrollIndicator]);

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
        drag.velocityX = direction !== 'vertical' ? deltaX / timeDelta : 0;
        drag.velocityY = direction !== 'horizontal' ? deltaY / timeDelta : 0;
      }

      // Check for pull-to-refresh
      if (pullToRefresh && scrollElement.scrollTop <= 0 && deltaY > 0) {
        drag.pullDistance = Math.min(deltaY, 150); // Max pull distance
        drag.isPullRefreshActive = drag.pullDistance > 80; // Threshold to activate
        setIsPullingToRefresh(drag.isPullRefreshActive);
        setPullProgress(drag.pullDistance / 80); // Progress ratio
        
        if (drag.isPullRefreshActive && !drag.hapticTriggered) {
          triggerHaptic('medium');
          drag.hapticTriggered = true;
        }
      } else {
        drag.pullDistance = 0;
        drag.isPullRefreshActive = false;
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
  }, [threshold, getScrollElement, onDragStart, updateScrollPosition, direction, pullToRefresh, triggerHaptic]);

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

    // Handle pull-to-refresh
    if (pullToRefresh && drag.isPullRefreshActive) {
      setIsPullingToRefresh(false);
      setPullProgress(0);
      triggerHaptic('heavy');
      onPullToRefresh?.();
      drag.pullDistance = 0;
      drag.isPullRefreshActive = false;
      drag.hapticTriggered = false;
    }

    const hadMoved = drag.hasMoved;

    if (!hadMoved) {
      applyDragStyles(scrollElement, false);
      onDragEnd?.();
      setHasMoved(false);
      drag.hasMoved = false;
      
      // Hide scroll indicators
      if (scrollIndicator) {
        setTimeout(() => setShowScrollIndicators(false), 1000);
      }
      return;
    }

    setIsMomentumScrolling(true);

    const momentum = momentumAnimation.current;
    momentum.velocityX = direction !== 'vertical' ? drag.velocityX * 100 : 0;
    momentum.velocityY = direction !== 'horizontal' ? drag.velocityY * 100 : 0;

    const animateMomentum = () => {
      // Check if scrollElement is still available
      const scrollElement = getScrollElement();
      if (!scrollElement) {
        setIsMomentumScrolling(false);
        setHasMoved(false);
        drag.hasMoved = false;
        return;
      }

      const maxScrollLeft = scrollElement.scrollWidth - scrollElement.clientWidth;
      const maxScrollTop = scrollElement.scrollHeight - scrollElement.clientHeight;

      momentum.velocityX *= friction;
      momentum.velocityY *= friction;

      const minVelocity = 0.1;
      if (Math.abs(momentum.velocityX) < minVelocity && Math.abs(momentum.velocityY) < minVelocity) {
        setIsMomentumScrolling(false);
        applyDragStyles(scrollElement, false);

        // Hide scroll indicators
        if (scrollIndicator) {
          setTimeout(() => setShowScrollIndicators(false), 1000);
        }

        // Snap to item if enabled
        if (snapToItems) {
          const snapTarget = findSnapTarget(scrollElement);
          if (snapTarget) {
            snapToItem(scrollElement, snapTarget);
          }
        }

        onDragEnd?.();

        setTimeout(() => {
          setHasMoved(false);
          drag.hasMoved = false;
        }, 100);
        return;
      }

      let newScrollLeft = scrollElement.scrollLeft - momentum.velocityX;
      let newScrollTop = scrollElement.scrollTop - momentum.velocityY;

      // Handle edge behavior based on overscrollBehavior
      if (overscrollBehavior === 'bounce') {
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
      } else if (overscrollBehavior === 'clamp') {
        newScrollLeft = Math.max(0, Math.min(maxScrollLeft, newScrollLeft));
        newScrollTop = Math.max(0, Math.min(maxScrollTop, newScrollTop));

        if (newScrollLeft <= 0 || newScrollLeft >= maxScrollLeft) {
          momentum.velocityX = 0;
        }
        if (newScrollTop <= 0 || newScrollTop >= maxScrollTop) {
          momentum.velocityY = 0;
        }
      }

      // Use our helper function to update scroll position
      updateScrollPosition(scrollElement, newScrollLeft, newScrollTop);

      momentum.animationId = requestAnimationFrame(animateMomentum);
    };

    momentum.animationId = requestAnimationFrame(animateMomentum);
  }, [friction, direction, getScrollElement, onDragEnd, updateScrollPosition, applyDragStyles, scrollIndicator, snapToItems, findSnapTarget, snapToItem, overscrollBehavior]);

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
    isPullingToRefresh,
    pullProgress,
    showScrollIndicators,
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
