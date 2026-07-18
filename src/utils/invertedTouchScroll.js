const SCROLLABLE_OVERFLOW = new Set(['auto', 'scroll', 'overlay']);

const findScrollableAncestor = (target, root) => {
  let element = target instanceof Element ? target : target?.parentElement;

  while (element && root.contains(element)) {
    const style = window.getComputedStyle(element);
    const canScrollVertically = SCROLLABLE_OVERFLOW.has(style.overflowY)
      && element.scrollHeight > element.clientHeight + 1;

    if (canScrollVertically) return element;
    if (element === root) break;
    element = element.parentElement;
  }

  return null;
};

/**
 * Makes vertical touch scrolling follow a player viewing a surface rotated 180°.
 * Mouse-wheel scrolling is intentionally left unchanged.
 */
export const enableInvertedTouchScroll = (root) => {
  if (!root) return () => {};

  let gesture = null;

  const handleTouchStart = (event) => {
    if (event.touches.length !== 1) {
      gesture = null;
      return;
    }

    const scroller = findScrollableAncestor(event.target, root);
    if (!scroller) {
      gesture = null;
      return;
    }

    const touch = event.touches[0];
    gesture = {
      scroller,
      startX: touch.clientX,
      startY: touch.clientY,
      startScrollTop: scroller.scrollTop,
      vertical: null
    };
  };

  const handleTouchMove = (event) => {
    if (!gesture || event.touches.length !== 1) return;

    const touch = event.touches[0];
    const deltaX = touch.clientX - gesture.startX;
    const deltaY = touch.clientY - gesture.startY;

    if (gesture.vertical === null) {
      if (Math.abs(deltaX) < 4 && Math.abs(deltaY) < 4) return;
      gesture.vertical = Math.abs(deltaY) >= Math.abs(deltaX);
    }

    if (!gesture.vertical) return;

    event.preventDefault();
    gesture.scroller.scrollTop = gesture.startScrollTop + deltaY;
  };

  const clearGesture = () => {
    gesture = null;
  };

  root.addEventListener('touchstart', handleTouchStart, { passive: true, capture: true });
  root.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true });
  root.addEventListener('touchend', clearGesture, { passive: true, capture: true });
  root.addEventListener('touchcancel', clearGesture, { passive: true, capture: true });

  return () => {
    root.removeEventListener('touchstart', handleTouchStart, true);
    root.removeEventListener('touchmove', handleTouchMove, true);
    root.removeEventListener('touchend', clearGesture, true);
    root.removeEventListener('touchcancel', clearGesture, true);
  };
};
