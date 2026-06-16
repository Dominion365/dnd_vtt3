import React, { useState, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import SheetHeader from './SheetHeader';
import CombatPage from './CombatPage';
import LorePage from './LorePage';
import './CharacterSheetWindow.css';

/**
 * CharacterSheetWindow - Main draggable window container for character sheets
 * Supports both legacy simple entities and new 5etools format
 *
 * NOTE: Temporarily using manual dragging instead of react-draggable due to React 19 compatibility
 */
const CharacterSheetWindow = ({ instanceId, templateId, onClose }) => {
  const { state, dispatch } = useGame();
  const [activePage, setActivePage] = useState('combat');
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [tokenDragActive, setTokenDragActive] = useState(false);
  const nodeRef = useRef(null);
  
  // Get sheet window state
  const sheetState = state.characterSheets.get(instanceId);
  
  if (!sheetState) {
    console.error(`[CharacterSheetWindow] No sheetState found for instanceId: ${instanceId}`);
    return null;
  }
  
  // Get entity data
  const template = state.entityTemplates.get(templateId);
  
  const instance = state.entityInstances.get(instanceId);
  
  if (!template || !instance) {
    console.error(`[CharacterSheetWindow] Missing data for sheet: template=${templateId}, instance=${instanceId}`);
    return null;
  }
  
  // Bring window to front on ANY click
  const handleBringToFront = (e) => {
    dispatch({
      type: 'BRING_SHEET_TO_FRONT',
      payload: { instanceId }
    });
 };
  
  // Manual dragging handlers (only for header) - Support both mouse and touch
  const handleMouseDown = (e) => {
    // Don't allow window drag if token is being dragged
    if (tokenDragActive) {
      return;
    }
    
    // Don't drag from token wrapper
    if (e.target.closest('.sheet-token-wrapper')) {
      return;
    }
    
    // Only drag from header
    if (!e.target.classList.contains('character-sheet-header') &&
        !e.target.closest('.character-sheet-header')) {
      return;
    }
    
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - sheetState.position.x,
      y: e.clientY - sheetState.position.y
    });
  };
  
  const handleTouchStart = (e) => {
    // Don't allow window drag if token is being dragged
    if (tokenDragActive) {
      return;
    }
    
    // Don't drag from token wrapper
    if (e.target.closest('.sheet-token-wrapper')) {
      return;
    }
    
    // Only drag from header
    if (!e.target.classList.contains('character-sheet-header') &&
        !e.target.closest('.character-sheet-header')) {
      return;
    }
    
    // Prevent default to avoid scrolling while dragging
    e.preventDefault();
    
    const touch = e.touches[0];
    setIsDragging(true);
    setDragOffset({
      x: touch.clientX - sheetState.position.x,
      y: touch.clientY - sheetState.position.y
    });
  };
  
  const handleMouseMove = (e) => {
    if (!isDragging || !nodeRef.current) return;
    
    let newX = e.clientX - dragOffset.x;
    const newY = e.clientY - dragOffset.y;
    
    // Prevent collision with right sidebar (400px wide)
    const maxX = window.innerWidth - 400 - (isMaximized ? 1000 : 500);
    newX = Math.min(newX, maxX);
    
    // Direct DOM manipulation for smooth dragging
    nodeRef.current.style.left = `${newX}px`;
    nodeRef.current.style.top = `${newY}px`;
  };
  
  const handleTouchMove = (e) => {
    if (!isDragging || !nodeRef.current) return;
    
    // Prevent default to avoid page scrolling
    e.preventDefault();
    
    const touch = e.touches[0];
    let newX = touch.clientX - dragOffset.x;
    const newY = touch.clientY - dragOffset.y;
    
    // Prevent collision with right sidebar (400px wide)
    const maxX = window.innerWidth - 400 - (isMaximized ? 1000 : 500);
    newX = Math.min(newX, maxX);
    
    // Direct DOM manipulation for smooth dragging
    nodeRef.current.style.left = `${newX}px`;
    nodeRef.current.style.top = `${newY}px`;
  };
  
  const handleMouseUp = () => {
    if (isDragging && nodeRef.current) {
      // Save final position to state after dragging ends
      const finalX = parseFloat(nodeRef.current.style.left);
      const finalY = parseFloat(nodeRef.current.style.top);
      
      if (!isNaN(finalX) && !isNaN(finalY)) {
        dispatch({
          type: 'UPDATE_SHEET_POSITION',
          payload: {
            instanceId,
            position: { x: finalX, y: finalY }
          }
        });
      }
    }
    setIsDragging(false);
  };
  
  const handleTouchEnd = () => {
    if (isDragging && nodeRef.current) {
      // Save final position to state after dragging ends
      const finalX = parseFloat(nodeRef.current.style.left);
      const finalY = parseFloat(nodeRef.current.style.top);
      
      if (!isNaN(finalX) && !isNaN(finalY)) {
        dispatch({
          type: 'UPDATE_SHEET_POSITION',
          payload: {
            instanceId,
            position: { x: finalX, y: finalY }
          }
        });
      }
    }
    setIsDragging(false);
  };
  
  // Add/remove global mouse and touch listeners for dragging
  React.useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleTouchEnd);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleTouchEnd);
      };
    }
  }, [isDragging, dragOffset]);
  
  // Handle close
  const handleClose = () => {
    dispatch({
      type: 'CLOSE_CHARACTER_SHEET',
      payload: { instanceId }
    });
    if (onClose) onClose();
  };
  
  // Window control handlers
  const handleMinimize = () => {
    setIsMinimized(!isMinimized);
  };
  
  const handleMaximize = () => {
    setIsMaximized(!isMaximized);
  };
  
  const handlePin = () => {
    setIsPinned(!isPinned);
  };
  
  // Get display name
  const displayName = instance.customName || template.name;
  
  // Sync position with state when not dragging
  React.useEffect(() => {
    if (!isDragging && nodeRef.current && sheetState.position) {
      nodeRef.current.style.left = `${sheetState.position.x}px`;
      nodeRef.current.style.top = `${sheetState.position.y}px`;
    }
  }, [sheetState.position, isDragging]);
  
  return (
    <div
      ref={nodeRef}
      className={`character-sheet-window fablecraft-glass-elevated ${isMaximized ? 'maximized' : ''} ${isMinimized ? 'minimized' : ''} ${isPinned ? 'pinned' : ''} ${isDragging ? 'dragging' : ''}`}
      style={{
        position: 'fixed',
        left: `${sheetState.position.x}px`,
        top: `${sheetState.position.y}px`,
        zIndex: isPinned ? 9999 : (sheetState.zIndex || 1000),
        cursor: isDragging ? 'grabbing' : 'default',
        transform: `scale(${state.settings.uiScale})`,
        transformOrigin: 'top left'
      }}
      onMouseDownCapture={handleBringToFront}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      {/* Header with portrait, name, window controls */}
      <div className="character-sheet-header" style={{ cursor: isDragging ? 'grabbing' : 'grab' }}>
        <SheetHeader
          template={template}
          instance={instance}
          displayName={displayName}
          onClose={handleClose}
          onMinimize={handleMinimize}
          onMaximize={handleMaximize}
          onPin={handlePin}
          isMaximized={isMaximized}
          isPinned={isPinned}
          onTokenDragStart={() => setTokenDragActive(true)}
          onTokenDragEnd={() => setTokenDragActive(false)}
        />
      </div>
      
      {/* Tab navigation */}
      <div className="character-sheet-tabs">
        <button
          className={`sheet-tab ${activePage === 'combat' ? 'active' : ''}`}
          onClick={() => setActivePage('combat')}
          onTouchEnd={(e) => {
            e.preventDefault();
            setActivePage('combat');
          }}
        >
          Combat
        </button>
        <button
          className={`sheet-tab ${activePage === 'lore' ? 'active' : ''}`}
          onClick={() => setActivePage('lore')}
          onTouchEnd={(e) => {
            e.preventDefault();
            setActivePage('lore');
          }}
        >
          Lore
        </button>
      </div>
      
      {/* Page content */}
      <div className="character-sheet-content fablecraft-scrollbar">
        {activePage === 'combat' ? (
          <CombatPage
            template={template}
            instance={instance}
            instanceId={instanceId}
          />
        ) : (
          <LorePage
            template={template}
            instance={instance}
            instanceId={instanceId}
          />
        )}
      </div>
    </div>
  );
};

export default CharacterSheetWindow;
