/**
 * SlideOutPanel.jsx
 * Full-sized HUD panel that slides out next to the main HUD
 * Matches main HUD dimensions and scaling
 * Phase 2: Added swipe-to-close touch gesture support
 */

import React, { useState, useRef, useCallback } from 'react';
import { useDragScroll } from '../../../hooks/useDragScroll';

const SlideOutPanel = ({ title, direction = 'right', corner = 'bottomLeft', onClose, children, isRotated = false, swipeToClose = true }) => {
  const panelRef = useRef(null);
  const contentRef = useRef(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const touchStartRef = useRef(null);

  // Add touch scrolling to content
  useDragScroll({
    containerRef: contentRef,
    enabled: true,
    direction: 'vertical'
  });

  // Swipe to close gesture handling
  const handleTouchStart = useCallback((e) => {
    if (!swipeToClose) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  }, [swipeToClose]);

  const handleTouchMove = useCallback((e) => {
    if (!swipeToClose || !touchStartRef.current) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;

    let offset = 0;
    let isCorrectDirection = false;

    switch (direction) {
      case 'right':
        offset = Math.max(0, deltaX);
        isCorrectDirection = deltaX > 0;
        break;
      case 'left':
        offset = Math.max(0, -deltaX);
        isCorrectDirection = deltaX < 0;
        break;
      case 'bottom':
        offset = Math.max(0, deltaY);
        isCorrectDirection = deltaY > 0;
        break;
      case 'top':
        offset = Math.max(0, -deltaY);
        isCorrectDirection = deltaY < 0;
        break;
    }

    if (isCorrectDirection) {
      setSwipeOffset(offset);
    }
  }, [swipeToClose, direction]);

  const handleTouchEnd = useCallback(() => {
    if (swipeOffset > 100 && onClose) {
      onClose();
    }
    setSwipeOffset(0);
    touchStartRef.current = null;
  }, [swipeOffset, onClose]);

  // Build panel classes - matches main HUD structure
  const panelClasses = [
    'slide-out-panel',
    corner,
    isRotated ? 'rotated' : '',
    direction
  ].filter(Boolean).join(' ');

  // Calculate transform based on direction and swipe offset
  const getTransform = () => {
    switch (direction) {
      case 'right':
        return `translateX(${swipeOffset}px)`;
      case 'left':
        return `translateX(-${swipeOffset}px)`;
      case 'bottom':
        return `translateY(${swipeOffset}px)`;
      case 'top':
        return `translateY(-${swipeOffset}px)`;
      default:
        return 'none';
    }
  };

  return (
    <>
      {/* Overlay */}
      <div className="slide-out-overlay" onClick={onClose} />

      {/* Panel - same size and scale as main HUD */}
      <div
        ref={panelRef}
        className={panelClasses}
        style={{
          transform: getTransform(),
          opacity: 1 - swipeOffset / 200
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="slide-out-header">
          <span className="slide-out-title">{title}</span>
          <button
            className="slide-out-close"
            onClick={onClose}
            onTouchEnd={(e) => { e.preventDefault(); onClose(); }}
          >
            ✕
          </button>
        </div>
        <div ref={contentRef} className="slide-out-content">
          {children}
        </div>
      </div>
    </>
  );
};

export default SlideOutPanel;
