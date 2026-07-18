/**
 * HudPopup.jsx - Base draggable popup component for HUD panels
 * 
 * This is the foundation component for all popups that spawn from player HUDs
 * during the rest phase. It supports:
 * - Dragging (mouse and touch)
 * - Rotation for top-corner HUDs (180°)
 * - Dynamic positioning based on corner
 * - Portal rendering for proper z-index handling
 * - Enhanced entrance/exit animations
 * - Sound effect integration
 */

import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../../context/GameContext';
import { enableInvertedTouchScroll } from '../../../utils/invertedTouchScroll';
import './HudPopup.css';
import './utils/RestPhaseAnimations.css';
import restPhaseSFX from './utils/RestPhaseSFX';

/**
 * Calculate default position based on HUD corner
 */
const getDefaultPosition = (corner, width = 350) => {
  const hudWidth = 320;
  const hudHeight = 400;
  const margin = 20;
  
  switch (corner) {
    case 'bottomLeft':
      return { 
        x: hudWidth + margin, 
        y: window.innerHeight - hudHeight - margin 
      };
    case 'bottomRight':
      return { 
        x: window.innerWidth - hudWidth - width - margin, 
        y: window.innerHeight - hudHeight - margin 
      };
    case 'topLeft':
      return { 
        x: hudWidth + margin, 
        y: margin + 100 
      };
    case 'topRight':
      return { 
        x: window.innerWidth - hudWidth - width - margin, 
        y: margin + 100 
      };
    default:
      return { x: 100, y: 100 };
  }
};

const getPopupFontScale = (settings = {}) => {
  const numericScale = Number(settings.fontScale);
  if (Number.isFinite(numericScale)) return Math.max(0.85, Math.min(1.25, numericScale));
  if (settings.fontSize === 'small') return 0.92;
  if (settings.fontSize === 'large') return 1.12;
  return 1;
};

/**
 * HudPopup - Draggable, closable popup window that spawns from player HUDs
 * 
 * @param {string} title - Header title text
 * @param {ReactNode} children - Content to render inside
 * @param {'topLeft'|'topRight'|'bottomLeft'|'bottomRight'} corner - Parent HUD corner
 * @param {Function} onClose - Callback when close button clicked
 * @param {{x: number, y: number}} initialPosition - Optional starting position
 * @param {number} width - Popup width in pixels (default: 350)
 * @param {string|number} height - Popup height (default: 'auto')
 * @param {number} zIndex - Stack order (default: 1000)
 * @param {string} className - Additional CSS classes
 * @param {boolean} enableSounds - Whether to play sound effects (default: true)
 * @param {number} animationDuration - Duration of entrance/exit animations in ms (default: 250)
 * @param {number} uiScale - UI scale multiplier for responsive sizing (default: 1)
 * @param {boolean} followHudScale - Apply the global HUD scale setting (default: true)
 * @param {boolean} followHudTransparency - Apply the global HUD transparency setting (default: true)
 * @param {React.RefObject} anchorRef - Player HUD that this popup should remain beside
 */
const HudPopup = memo(({ 
  title,
  children, 
  corner = 'bottomLeft',
  onClose,
  initialPosition,
  width = 350,
  height = 'auto',
  zIndex = 1000,
  className = '',
  enableSounds = false, // Disabled by default - sounds can be distracting during rest mode
  animationDuration = 250,
  uiScale = 1,
  followHudScale = true,
  followHudTransparency = true,
  anchorRef,
  matchAnchorSize = false,
  showCloseButton = true,
  popupId // Unique identifier for position persistence
}) => {
  const { state } = useGame();
  const isRotated = corner === 'topLeft' || corner === 'topRight';
  const popupRef = useRef(null);
  const hudScale = state?.settings?.hudScale ?? 1;
  const hudTransparency = state?.settings?.hudTransparency ?? 0;
  const ownerHudSettings = state?.gauntletHudSettings?.[corner] || {};
  const popupTheme = ownerHudSettings.colorTint || 'purple';
  const popupFontScale = getPopupFontScale(ownerHudSettings);
  const popupScale = uiScale * (followHudScale ? hudScale : 1);
  const popupOpacity = followHudTransparency ? 1 - hudTransparency : 1;

  useEffect(() => {
    if (!isRotated || !popupRef.current) return undefined;
    return enableInvertedTouchScroll(popupRef.current);
  }, [isRotated]);
  
  // Load saved position from localStorage on mount
  const getInitialPosition = useCallback(() => {
    if (popupId) {
      try {
        const savedKey = `hud-popup-position-${popupId}`;
        const savedPosition = localStorage.getItem(savedKey);
        if (savedPosition) {
          const parsed = JSON.parse(savedPosition);
          // Check if saved position is still within viewport bounds
          if (parsed.x >= 0 && parsed.x <= window.innerWidth - width &&
              parsed.y >= 0 && parsed.y <= window.innerHeight - 100) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn('[HudPopup] Failed to load saved position:', e);
      }
    }
    return initialPosition || getDefaultPosition(corner, width);
  }, [popupId, initialPosition, corner, width]);
  
  const [position, setPosition] = useState(getInitialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isClosing, setIsClosing] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [matchedAnchorSize, setMatchedAnchorSize] = useState(null);
  const popupWidth = matchedAnchorSize?.width ?? width;
  const popupHeight = matchedAnchorSize?.height ?? height;

  const alignToAnchor = useCallback(() => {
    const anchor = anchorRef?.current;
    const popup = popupRef.current;
    if (!anchor || !popup) return;

    const anchorRect = anchor.getBoundingClientRect();
    const popupRect = popup.getBoundingClientRect();
    if (!anchorRect.width || !anchorRect.height || !popupRect.width || !popupRect.height) return;

    if (matchAnchorSize) {
      const nextSize = {
        width: Math.round(anchorRect.width),
        height: Math.round(anchorRect.height)
      };
      setMatchedAnchorSize(previous => (
        previous?.width === nextSize.width && previous?.height === nextSize.height
          ? previous
          : nextSize
      ));
    }

    const gap = 10;
    const margin = 8;
    const isLeftHud = corner === 'bottomLeft' || corner === 'topLeft';
    const preferredLeft = isLeftHud
      ? anchorRect.right + gap
      : anchorRect.left - popupRect.width - gap;
    const desiredLeft = Math.max(margin, Math.min(window.innerWidth - popupRect.width - margin, preferredLeft));
    const desiredTop = Math.max(margin, Math.min(window.innerHeight - popupRect.height - margin, anchorRect.top));
    const deltaX = desiredLeft - popupRect.left;
    const deltaY = desiredTop - popupRect.top;

    if (Math.abs(deltaX) < 0.5 && Math.abs(deltaY) < 0.5) return;
    setPosition(current => ({
      x: current.x + deltaX,
      y: current.y + deltaY
    }));
  }, [anchorRef, corner, hudScale, matchAnchorSize]);

  useLayoutEffect(() => {
    if (!anchorRef?.current) return undefined;

    alignToAnchor();
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(alignToAnchor)
      : null;
    const mutationObserver = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(alignToAnchor)
      : null;
    observer?.observe(anchorRef.current);
    mutationObserver?.observe(anchorRef.current, {
      attributes: true,
      attributeFilter: ['class', 'style']
    });
    window.addEventListener('resize', alignToAnchor);

    return () => {
      observer?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('resize', alignToAnchor);
    };
  }, [anchorRef, alignToAnchor, popupHeight, popupScale, popupWidth]);
  
  // Play open sound and trigger entrance animation
  useEffect(() => {
    if (enableSounds) {
      restPhaseSFX.init();
      restPhaseSFX.playOpen();
    }
    // Small delay to ensure smooth entrance animation
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, [enableSounds]);
  
  // Handle close with animation
  const handleClose = useCallback(() => {
    if (isClosing) return;
    
    // Save position to localStorage before closing
    if (popupId) {
      try {
        const saveKey = `hud-popup-position-${popupId}`;
        localStorage.setItem(saveKey, JSON.stringify(position));
      } catch (e) {
        console.warn('[HudPopup] Failed to save position:', e);
      }
    }
    
    setIsClosing(true);
    if (enableSounds) {
      restPhaseSFX.playClose();
    }
    
    // Wait for exit animation before calling onClose
    setTimeout(() => {
      onClose?.();
    }, animationDuration);
  }, [onClose, isClosing, enableSounds, animationDuration, popupId, position]);
  
  // Mouse drag handlers
  const handleMouseDown = useCallback((e) => {
    // Don't start drag if clicking close button
    if (e.target.closest('.hud-popup-close')) return;
    
    e.preventDefault();
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  }, [position]);
  
  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return;
    
    const newX = Math.max(0, Math.min(window.innerWidth - popupWidth, e.clientX - dragOffset.x));
    const newY = Math.max(0, Math.min(window.innerHeight - 100, e.clientY - dragOffset.y));
    
    setPosition({ x: newX, y: newY });
  }, [isDragging, dragOffset, popupWidth]);
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    
    // Save position when drag ends
    if (popupId) {
      try {
        const saveKey = `hud-popup-position-${popupId}`;
        localStorage.setItem(saveKey, JSON.stringify(position));
      } catch (e) {
        console.warn('[HudPopup] Failed to save position:', e);
      }
    }
  }, [popupId, position]);
  
  // Touch drag handlers
  const handleTouchStart = useCallback((e) => {
    if (e.target.closest('.hud-popup-close')) return;
    
    const touch = e.touches[0];
    setIsDragging(true);
    setDragOffset({
      x: touch.clientX - position.x,
      y: touch.clientY - position.y
    });
  }, [position]);
  
  const handleTouchMove = useCallback((e) => {
    if (!isDragging) return;
    
    const touch = e.touches[0];
    const newX = Math.max(0, Math.min(window.innerWidth - popupWidth, touch.clientX - dragOffset.x));
    const newY = Math.max(0, Math.min(window.innerHeight - 100, touch.clientY - dragOffset.y));
    
    setPosition({ x: newX, y: newY });
  }, [isDragging, dragOffset, popupWidth]);
  
  // Set up global mouse/touch listeners when dragging
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
    }
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove]);
  
  // Recalculate position on window resize
  useEffect(() => {
    const handleResize = () => {
      setPosition(prev => ({
        x: Math.min(prev.x, window.innerWidth - popupWidth),
        y: Math.min(prev.y, window.innerHeight - 100)
      }));
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [popupWidth]);
  
  const popupClasses = [
    'hud-popup',
    corner,
    isRotated ? 'rotated' : '',
    isDragging ? 'dragging' : '',
    isVisible && !isClosing ? 'visible' : '',
    isClosing ? 'closing' : '',
    className
  ].filter(Boolean).join(' ');
  
  // Apply scale transform to the popup
  // For rotated popups (top corners), scale is applied after rotation
  // For non-rotated popups (bottom corners), scale is applied normally
  const getTransform = () => {
    if (isRotated) {
      return `rotate(180deg) scale(${popupScale})`;
    }
    return `scale(${popupScale})`;
  };

  const popupStyle = {
    left: position.x,
    top: position.y,
    width: popupWidth,
    height: popupHeight,
    zIndex,
    transform: getTransform(),
    '--animation-duration': `${animationDuration}ms`,
    '--ui-scale': popupScale,
    '--hud-popup-opacity': popupOpacity,
    '--hud-font-scale': popupFontScale,
    // Force hardware acceleration and improve rendering quality for rotated elements
    willChange: 'transform',
    backfaceVisibility: 'hidden',
    WebkitFontSmoothing: 'antialiased',
    MozOsxFontSmoothing: 'grayscale',
    transformStyle: 'preserve-3d'
  };
  
  return createPortal(
    <div 
      ref={popupRef}
      className={popupClasses}
      style={popupStyle}
      data-theme={popupTheme}
    >
      <div 
        className="hud-popup-header"
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      >
        <span className="hud-popup-title">{title}</span>
        {showCloseButton && (
          <button
            className="hud-popup-close touch-target"
            onClick={handleClose}
            aria-label="Close"
          >
            ✕
          </button>
        )}
      </div>
      <div className="hud-popup-content">
        {children}
      </div>
    </div>,
    document.body
  );
});

// Display name for debugging
HudPopup.displayName = 'HudPopup';

export default HudPopup;
