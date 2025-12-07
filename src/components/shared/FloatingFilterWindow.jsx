import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext';
import './FloatingFilterWindow.css';

/**
 * FloatingFilterWindow - A unified, draggable, resizable filter popup
 * Features:
 * - Draggable by header
 * - Resizable from edges/corners
 * - Saves/restores position and dimensions
 * - Modal-transparent backdrop
 * - Keyboard navigation (Escape to close, Tab navigation)
 * - Minimize/Maximize functionality
 * - Renders via Portal to escape parent overflow constraints
 */
const FloatingFilterWindow = ({
  title,
  category,
  children,
  filters,
  setFilters,
  onClose,
  onApply,
  onReset,
  isOpen,
  storageKey = 'filterWindow',
  liveCount = null,
  totalCount = null
}) => {
  const { state, dispatch } = useGame();
  // Window state
  const [position, setPosition] = useState({ x: window.innerWidth / 2 - 300, y: 100 });
  const [dimensions, setDimensions] = useState({ width: 600, height: 600 });
  const [isMinimized, setIsMinimized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [currentZIndex, setCurrentZIndex] = useState(Math.max(state.maxWindowZIndex + 1, 10005));
  
  const windowRef = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const resizeStartRef = useRef({ x: 0, y: 0, width: 0, height: 0 });

  // Load saved state from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`${storageKey}_${category}_state`);
      if (saved) {
        const state = JSON.parse(saved);
        if (state.position) setPosition(state.position);
        if (state.dimensions) setDimensions(state.dimensions);
        if (state.isMinimized !== undefined) setIsMinimized(state.isMinimized);
      }
    } catch (error) {
      console.error('Failed to load filter window state:', error);
    }
  }, [storageKey, category]);

  // Save state to localStorage
  useEffect(() => {
    if (isOpen) {
      try {
        const state = { position, dimensions, isMinimized };
        localStorage.setItem(`${storageKey}_${category}_state`, JSON.stringify(state));
      } catch (error) {
        console.error('Failed to save filter window state:', error);
      }
    }
  }, [position, dimensions, isMinimized, storageKey, category, isOpen]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Focus trap for accessibility
  useEffect(() => {
    if (isOpen && windowRef.current) {
      const focusableElements = windowRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusableElements.length > 0) {
        focusableElements[0].focus();
      }
    }
  }, [isOpen]);

  // Dragging handlers
  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('.filter-window-header') && !e.target.closest('button')) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y
      };
    }
  }, [position]);

  // Note: dragStartRef is already defined on line 40, removing duplicate

  const handleMouseMove = useCallback((e) => {
    if (isDragging) {
      const newX = e.clientX - dragStartRef.current.x;
      const newY = e.clientY - dragStartRef.current.y;
      
      // Keep window within viewport
      const maxX = window.innerWidth - 100;
      const maxY = window.innerHeight - 50;
      
      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY))
      });
    } else if (isResizing && resizeHandle) {
      const deltaX = e.clientX - resizeStartRef.current.x;
      const deltaY = e.clientY - resizeStartRef.current.y;
      
      let newWidth = resizeStartRef.current.width;
      let newHeight = resizeStartRef.current.height;
      let newX = position.x;
      let newY = position.y;

      // Handle different resize directions
      if (resizeHandle.includes('e')) newWidth += deltaX;
      if (resizeHandle.includes('w')) {
        newWidth -= deltaX;
        newX += deltaX;
      }
      if (resizeHandle.includes('s')) newHeight += deltaY;
      if (resizeHandle.includes('n')) {
        newHeight -= deltaY;
        newY += deltaY;
      }

      // Apply constraints
      newWidth = Math.max(400, Math.min(newWidth, window.innerWidth - newX));
      newHeight = Math.max(300, Math.min(newHeight, window.innerHeight - newY));

      setDimensions({ width: newWidth, height: newHeight });
      if (resizeHandle.includes('w') || resizeHandle.includes('n')) {
        setPosition({ x: newX, y: newY });
      }
    }
  }, [isDragging, isResizing, resizeHandle, position]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsResizing(false);
    setResizeHandle(null);
  }, []);

  useEffect(() => {
    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp]);

  // Resize handlers
  const startResize = (handle) => (e) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeHandle(handle);
    resizeStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      width: dimensions.width,
      height: dimensions.height
    };
  };

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  // Apply filters handler
  const handleApply = () => {
    onApply(); // Call onApply without parameters - the child component manages its own filters
    onClose();
  };

  // Remove the backdrop click handler since there's no backdrop anymore

  // Bring window to front on ANY click
  const handleBringToFront = (e) => {
    const newZIndex = Math.max(state.maxWindowZIndex + 1, 10005);
    setCurrentZIndex(newZIndex);
    dispatch({ type: 'UPDATE_MAX_WINDOW_ZINDEX', payload: newZIndex });
  };

  // Don't render if not open
 if (!isOpen) {
    return null;
 }

  // Render the filter window using a portal to escape parent overflow constraints
 const content = (
    <div
      ref={windowRef}
      className={`floating-filter-window ${isMinimized ? 'minimized' : ''}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: isMinimized ? 'auto' : `${dimensions.width}px`,
        height: isMinimized ? 'auto' : `${dimensions.height}px`,
        cursor: isDragging ? 'grabbing' : 'default',
        zIndex: currentZIndex
      }}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => {
        handleBringToFront(e);
        handleMouseDown(e);
      }}
    >
      {/* Resize Handles */}
      {!isMinimized && (
        <>
          <div className="resize-handle resize-n" onMouseDown={startResize('n')} />
          <div className="resize-handle resize-s" onMouseDown={startResize('s')} />
          <div className="resize-handle resize-e" onMouseDown={startResize('e')} />
          <div className="resize-handle resize-w" onMouseDown={startResize('w')} />
          <div className="resize-handle resize-ne" onMouseDown={startResize('ne')} />
          <div className="resize-handle resize-nw" onMouseDown={startResize('nw')} />
          <div className="resize-handle resize-se" onMouseDown={startResize('se')} />
          <div className="resize-handle resize-sw" onMouseDown={startResize('sw')} />
        </>
      )}

      {/* Header */}
      <div className="filter-window-header">
        <div className="filter-header-left">
          <div className="filter-window-title" id={`filter-window-title-${category}`}>
            ⚙ {title}
          </div>
          {!isMinimized && liveCount !== null && totalCount !== null && (
            <div className="filter-live-count">
              Showing {liveCount} / {totalCount}
            </div>
          )}
        </div>
        <div className="filter-header-right">
          {!isMinimized && onReset && (
            <button
              className="filter-window-button"
              onClick={onReset}
              title="Reset all filters"
              aria-label="Reset filters"
            >
              Reset
            </button>
          )}
          <button
            className="filter-window-button"
            onClick={toggleMinimize}
            title={isMinimized ? "Maximize" : "Minimize"}
            aria-label={isMinimized ? "Maximize window" : "Minimize window"}
          >
            {isMinimized ? '□' : '_'}
          </button>
          <button
            className="filter-window-button"
            onClick={onClose}
            title="Close"
            aria-label="Close filter window"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <>
          <div className="filter-window-content fablecraft-scrollbar">
            {children}
          </div>

          {/* Footer */}
          <div className="filter-window-footer">
            <button
              className="filter-button filter-button-cancel"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="filter-button filter-button-apply"
              onClick={handleApply}
            >
              Apply Filters
            </button>
          </div>
        </>
      )}
    </div>
  );

  // Use React Portal to render at document body level
  return createPortal(content, document.body);
};

export default FloatingFilterWindow;