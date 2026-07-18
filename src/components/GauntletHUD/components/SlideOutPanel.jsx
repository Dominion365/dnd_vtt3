/**
 * SlideOutPanel.jsx
 * Full-sized HUD panel that slides out next to the main HUD
 * Matches main HUD dimensions and scaling
 * Phase 2: Added swipe-to-close touch gesture support
 * Phase 3: Added draggable/moveable functionality
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useDragScroll } from '../../../hooks/useDragScroll';
import { useGame } from '../../../context/GameContext';

const getPanelFontScale = (settings = {}) => {
  const numericScale = Number(settings.fontScale);
  if (Number.isFinite(numericScale)) return Math.max(0.85, Math.min(1.25, numericScale));
  if (settings.fontSize === 'small') return 0.92;
  if (settings.fontSize === 'large') return 1.12;
  return 1;
};

const SlideOutPanel = ({ title, direction = 'right', corner = 'bottomLeft', ownerCorner = corner, onClose, children, isRotated = false, swipeToClose = true, draggable = true, rightPanelOpen = false, className }) => {
  const { state } = useGame();
  const panelRef = useRef(null);
  const contentRef = useRef(null);
  const headerRef = useRef(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const touchStartRef = useRef(null);
  
  // Draggable state - use translate offset instead of changing position
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef(null);
  const ownerHudSettings = state?.gauntletHudSettings?.[ownerCorner] || {};
  const panelTheme = ownerHudSettings.colorTint || 'purple';
  const panelFontScale = getPanelFontScale(ownerHudSettings);

  // Add touch scrolling to content - disable bounce-back for precise scrolling
  useDragScroll({
    containerRef: contentRef,
    enabled: true,
    direction: 'vertical',
    overscrollBehavior: 'clamp'
  });

  // Draggable functionality - mouse handlers
  const handleDragStart = useCallback((e) => {
    if (!draggable) return;
    
    // Check if the click is on the header (drag handle)
    if (headerRef.current && !headerRef.current.contains(e.target)) return;
    
    e.preventDefault();
    
    // Store starting mouse position and current drag offset
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      dragX: dragOffset.x,
      dragY: dragOffset.y
    };
    
    setIsDragging(true);
  }, [draggable, dragOffset]);

  const handleDragMove = useCallback((e) => {
    if (!isDragging || !dragStartRef.current) return;
    
    const deltaX = e.clientX - dragStartRef.current.mouseX;
    const deltaY = e.clientY - dragStartRef.current.mouseY;
    
    setDragOffset({
      x: dragStartRef.current.dragX + deltaX,
      y: dragStartRef.current.dragY + deltaY
    });
  }, [isDragging]);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
    dragStartRef.current = null;
  }, []);

  // Touch drag handlers
  const handleTouchDragStart = useCallback((e) => {
    if (!draggable) return;
    
    // Check if the touch is on the header (drag handle)
    if (headerRef.current && !headerRef.current.contains(e.target)) return;
    
    const touch = e.touches[0];
    
    // Store starting touch position and current drag offset
    dragStartRef.current = {
      mouseX: touch.clientX,
      mouseY: touch.clientY,
      dragX: dragOffset.x,
      dragY: dragOffset.y
    };
    
    setIsDragging(true);
  }, [draggable, dragOffset]);

  const handleTouchDragMove = useCallback((e) => {
    if (!isDragging || !dragStartRef.current) return;
    
    const touch = e.touches[0];
    const deltaX = touch.clientX - dragStartRef.current.mouseX;
    const deltaY = touch.clientY - dragStartRef.current.mouseY;
    
    setDragOffset({
      x: dragStartRef.current.dragX + deltaX,
      y: dragStartRef.current.dragY + deltaY
    });
  }, [isDragging]);

  const handleTouchDragEnd = useCallback(() => {
    setIsDragging(false);
    dragStartRef.current = null;
  }, []);

  // Global mouse/touch move/up handlers
  useEffect(() => {
    if (!isDragging) return;
    
    const handleMouseMove = (e) => handleDragMove(e);
    const handleMouseUp = () => handleDragEnd();
    const handleTouchMove = (e) => handleTouchDragMove(e);
    const handleTouchEnd = () => handleTouchDragEnd();
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, handleDragMove, handleDragEnd, handleTouchDragMove, handleTouchDragEnd]);

  // Swipe to close gesture handling
  const handleTouchStart = useCallback((e) => {
    if (!swipeToClose) return;
    // Don't trigger swipe if we're dragging
    if (isDragging) return;
    
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  }, [swipeToClose, isDragging]);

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
    direction,
    rightPanelOpen ? 'sidebar-open' : ''
  ].filter(Boolean).join(' ');

  // Get base transform (rotation + scaling) - ALWAYS applied like HudPopup
  const getBaseTransform = () => {
    if (isRotated) {
      return `rotate(180deg) scale(var(--hud-scale, 0.7))`;
    }
    return `scale(var(--hud-scale, 0.7))`;
  };

  // Get movement transform (drag + swipe) - only added when actually moving
  const getMovementTransform = () => {
    const isMoving = (dragOffset.x !== 0 || dragOffset.y !== 0 || swipeOffset !== 0);
    
    if (!isMoving) {
      return 'none';
    }
    
    // Add swipe transform if needed
    let swipeTransform = 'none';
    switch (direction) {
      case 'right':
        swipeTransform = `translateX(${swipeOffset}px)`;
        break;
      case 'left':
        swipeTransform = `translateX(-${swipeOffset}px)`;
        break;
      case 'bottom':
        swipeTransform = `translateY(${swipeOffset}px)`;
        break;
      case 'top':
        swipeTransform = `translateY(-${swipeOffset}px)`;
        break;
    }
    
    // Add drag offset
    const dragTransform = `translate(${dragOffset.x}px, ${dragOffset.y}px)`;
    
    // Combine movement transforms: drag + swipe
    if (swipeTransform !== 'none') {
      return `${dragTransform} ${swipeTransform}`;
    }
    return dragTransform;
  };

  // Build panel style - ALWAYS apply base transform, conditionally add movement transform
  const getPanelStyle = () => {
    const baseTransform = getBaseTransform();
    const movementTransform = getMovementTransform();
    
    const style = {
      opacity: 1 - swipeOffset / 200,
      '--hud-font-scale': panelFontScale,
      // Always apply base transform (rotation + scaling)
      transform: baseTransform,
      // Force hardware acceleration for smooth rotation
      willChange: 'transform',
      backfaceVisibility: 'hidden',
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
      transformStyle: 'preserve-3d'
    };
    
    // Only add movement transform when actually moving
    if (movementTransform !== 'none') {
      style.transform = `${baseTransform} ${movementTransform}`;
    }
    
    return style;
  };

  return (
    <>
      {/* Overlay */}
      <div className="slide-out-overlay" onClick={onClose} />

      {/* Panel - same size and scale as main HUD, draggable */}
      <div
        ref={panelRef}
        className={`${panelClasses} ${className || ''} ${isDragging ? 'dragging' : ''}`}
        style={getPanelStyle()}
        data-theme={panelTheme}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div 
          ref={headerRef}
          className={`slide-out-header ${draggable ? 'draggable' : ''}`}
          onMouseDown={handleDragStart}
          onTouchStart={handleTouchDragStart}
          style={draggable ? { cursor: isDragging ? 'grabbing' : 'grab' } : {}}
        >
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
