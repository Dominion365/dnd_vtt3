/**
 * ActionQuickbar.jsx
 * Floating pop-out quickbar for quick action slots
 * Can be positioned anywhere on screen and persists while navigating tabs
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { getSpellIcon } from '../../../config/spellIconMapping';
import './ActionQuickbar.css';

// Get school icon for fallback
const getSchoolIcon = (school) => {
  const schools = {
    'Abjuration': '🛡️', 'A': '🛡️',
    'Conjuration': '🌀', 'C': '🌀',
    'Divination': '👁️', 'D': '👁️',
    'Enchantment': '💫', 'E': '💫',
    'Evocation': '💥', 'V': '💥',
    'Illusion': '🌫️', 'I': '🌫️',
    'Necromancy': '💀', 'N': '💀',
    'Transmutation': '🔄', 'T': '🔄'
  };
  return schools[school] || '✨';
};


// Action Selection Modal Component - Compact, draggable, no backdrop fade
const ActionSelectionModal = ({ 
  isOpen, 
  onClose, 
  onSelect, 
  actions, 
  slotIndex,
  isRotated,
  currentAction,
  corner,
  popupId // Unique identifier for position persistence
}) => {
  const modalRef = useRef(null);
  const modalWidth = 280;
  const modalHeight = 300;
  
  // Stable popup key that doesn't change when slotIndex changes
  // Use popupId if provided, otherwise fall back to corner-based key
  const storageKey = popupId 
    ? `hud-popup-position-${popupId}`
    : `hud-popup-position-quick-action-${corner}`;

  // Get initial position (same pattern as HudPopup)
  const getInitialPosition = useCallback(() => {
    try {
      const savedPositionStr = localStorage.getItem(storageKey);
      if (savedPositionStr) {
        const parsed = JSON.parse(savedPositionStr);
        // Check if saved position is within viewport bounds
        if (parsed.x >= 0 && parsed.x <= window.innerWidth - modalWidth &&
            parsed.y >= 0 && parsed.y <= window.innerHeight - modalHeight) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('[ActionSelectionModal] Failed to load saved position:', e);
    }
    
    // No saved position or out of bounds, use corner-based default
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    let initialX = viewportWidth / 2 - modalWidth / 2;
    let initialY = viewportHeight / 2 - modalHeight / 2;
    
    // Position next to the HUD based on corner
    switch (corner) {
      case 'bottomLeft':
        initialX = 320; // Right of bottom-left HUD
        initialY = viewportHeight - modalHeight - 100;
        break;
      case 'bottomRight':
        initialX = viewportWidth - 320 - modalWidth; // Left of bottom-right HUD
        initialY = viewportHeight - modalHeight - 100;
        break;
      case 'topLeft':
        initialX = 320; // Right of top-left HUD
        initialY = 100;
        break;
      case 'topRight':
        initialX = viewportWidth - 320 - modalWidth; // Left of top-right HUD
        initialY = 100;
        break;
      default:
        break;
    }
    
    // Keep within viewport bounds
    const finalX = Math.max(10, Math.min(initialX, viewportWidth - modalWidth - 10));
    const finalY = Math.max(10, Math.min(initialY, viewportHeight - modalHeight - 10));
    
    return { x: finalX, y: finalY };
  }, [storageKey, corner]);

  // Initialize position with a proper function that loads saved position
  const [position, setPosition] = useState(() => getInitialPosition());
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  // Load saved position when modal opens
  useEffect(() => {
    if (isOpen) {
      const savedPos = getInitialPosition();
      setPosition(savedPos);
    }
  }, [isOpen, getInitialPosition]);
  
  // Save position to localStorage when modal closes
  useEffect(() => {
    if (!isOpen) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(position));
      } catch (e) {
        console.warn('[ActionSelectionModal] Failed to save position:', e);
      }
    }
  }, [isOpen, position]);

  // Drag handlers
  const handleDragStart = useCallback((e) => {
    if (modalRef.current) {
      const rect = modalRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDragging(true);
    }
  }, []);

  // Mouse drag effect
  useEffect(() => {
    if (!isDragging) return;
    
    const handleMouseMove = (e) => {
      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y
      });
    };
    
    const handleMouseUp = () => {
      setIsDragging(false);
      // Save position when drag ends
      try {
        localStorage.setItem(storageKey, JSON.stringify(position));
      } catch (e) {
        console.warn('[ActionSelectionModal] Failed to save position:', e);
      }
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, position, storageKey]);

  // Touch drag handlers
  const handleTouchStart = useCallback((e) => {
    if (modalRef.current && e.touches.length === 1) {
      const touch = e.touches[0];
      const rect = modalRef.current.getBoundingClientRect();
      setDragOffset({
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      });
      setIsDragging(true);
    }
  }, []);

  // Touch drag effect
  useEffect(() => {
    if (!isDragging) return;
    
    const handleTouchMove = (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        setPosition({
          x: touch.clientX - dragOffset.x,
          y: touch.clientY - dragOffset.y
        });
      }
    };
    
    const handleTouchEnd = () => {
      setIsDragging(false);
      // Save position when drag ends
      try {
        localStorage.setItem(storageKey, JSON.stringify(position));
      } catch (e) {
        console.warn('[ActionSelectionModal] Failed to save position:', e);
      }
    };
    
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);
    
    return () => {
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, dragOffset, position, storageKey]);

  if (!isOpen) return null;

  return createPortal(
    <div className="action-selection-modal-container">
      <div 
        ref={modalRef}
        className={`action-selection-modal compact ${isRotated ? 'rotated' : ''} ${isDragging ? 'dragging' : ''}`}
        style={{ left: position.x, top: position.y }}
        onClick={e => e.stopPropagation()}
      >
        <div 
          className="action-selection-header"
          onMouseDown={handleDragStart}
          onTouchStart={handleTouchStart}
        >
          <span className="action-selection-title">Slot {slotIndex + 1}</span>
          <button className="action-selection-close-btn" onClick={onClose}>✕</button>
        </div>
        
        <div className="action-selection-content">
          {/* Attacks Section */}
          {actions.attacks?.length > 0 && (
            <div className="action-selection-section">
              <div className="action-selection-section-title">⚔️ Attacks</div>
              <div className="action-selection-grid">
                {actions.attacks.map((action, idx) => (
                  <div 
                    key={`attack-${idx}`}
                    className="action-selection-item"
                    onClick={() => onSelect(action)}
                  >
                    <div className="action-selection-item-icon">{action.icon}</div>
                    <span className="action-selection-item-name">{action.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Cantrips Section */}
          {actions.cantrips?.length > 0 && (
            <div className="action-selection-section">
              <div className="action-selection-section-title">✨ Cantrips</div>
              <div className="action-selection-grid">
                {actions.cantrips.map((action, idx) => {
                  const iconPath = action.spell ? getSpellIcon(action.spell) : null;
                  return (
                    <div 
                      key={`cantrip-${idx}`}
                      className="action-selection-item"
                      onClick={() => onSelect(action)}
                    >
                      <div className="action-selection-item-icon">
                        {iconPath ? (
                          <img 
                            src={iconPath} 
                            alt={action.name}
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        ) : action.icon}
                      </div>
                      <span className="action-selection-item-name">{action.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* Spells Section */}
          {actions.spells?.length > 0 && (
            <div className="action-selection-section">
              <div className="action-selection-section-title">📖 Spells</div>
              <div className="action-selection-grid">
                {actions.spells.map((action, idx) => {
                  const iconPath = action.spell ? getSpellIcon(action.spell) : null;
                  return (
                    <div 
                      key={`spell-${idx}`}
                      className="action-selection-item"
                      onClick={() => onSelect(action)}
                    >
                      <div className="action-selection-item-icon">
                        {iconPath ? (
                          <img 
                            src={iconPath} 
                            alt={action.name}
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        ) : action.icon}
                      </div>
                      <span className="action-selection-item-name">{action.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* Features Section */}
          {actions.features?.length > 0 && (
            <div className="action-selection-section">
              <div className="action-selection-section-title">⭐ Features</div>
              <div className="action-selection-grid">
                {actions.features.map((action, idx) => (
                  <div 
                    key={`feature-${idx}`}
                    className="action-selection-item"
                    onClick={() => onSelect(action)}
                  >
                    <div className="action-selection-item-icon">{action.icon}</div>
                    <span className="action-selection-item-name">{action.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Standard Actions Section */}
          {actions.standard?.length > 0 && (
            <div className="action-selection-section">
              <div className="action-selection-section-title">▶️ Standard Actions</div>
              <div className="action-selection-grid">
                {actions.standard.map((action, idx) => (
                  <div 
                    key={`standard-${idx}`}
                    className="action-selection-item"
                    onClick={() => onSelect(action)}
                  >
                    <div className="action-selection-item-icon">{action.icon}</div>
                    <span className="action-selection-item-name">{action.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Clear slot option if slot has action */}
          {currentAction && (
            <button 
              className="action-selection-clear"
              onClick={() => onSelect(null)}
            >
              🗑️ Clear Slot
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

// Quick Action Slot Component
const QuickActionSlot = ({ 
  index, 
  action, 
  onUse, 
  onLongPress,
  isCurrentTurn,
  turnState
}) => {
  const [isLongPressing, setIsLongPressing] = useState(false);
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);
  
  // Check if this action can be used based on action economy
  const canUseAction = () => {
    if (!action || !isCurrentTurn) return false;
    
    const actionType = action.actionType || 'action';
    
    switch (actionType) {
      case 'bonus':
        return !turnState?.bonusActionUsed;
      case 'reaction':
        return !turnState?.reactionUsed;
      case 'free':
        return true; // Free actions are always available
      case 'attack':
      case 'action':
      default:
        return !turnState?.actionUsed;
    }
  };
  
  const isActionAvailable = canUseAction();
  
  const handleMouseDown = (e) => {
    e.preventDefault();
    isLongPressRef.current = false;
    setIsLongPressing(true);
    
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setIsLongPressing(false);
      onLongPress(index);
    }, 500);
  };
  
  const handleMouseUp = (e) => {
    e.preventDefault();
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setIsLongPressing(false);
    
    // If not a long press and there's an action AND action economy allows, use it
    if (!isLongPressRef.current && action && isActionAvailable) {
      onUse(action);
    }
  };
  
  const handleMouseLeave = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setIsLongPressing(false);
  };
  
  // Touch handlers
  const handleTouchStart = (e) => {
    isLongPressRef.current = false;
    setIsLongPressing(true);
    
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setIsLongPressing(false);
      onLongPress(index);
    }, 500);
  };
  
  const handleTouchEnd = (e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setIsLongPressing(false);
    
    if (!isLongPressRef.current && action && isActionAvailable) {
      e.preventDefault();
      onUse(action);
    }
  };
  
  // Get icon for the action
  const getActionIcon = () => {
    if (!action) return '+';
    
    // For spells/cantrips, use spell icon
    if (action.spell) {
      const iconPath = getSpellIcon(action.spell);
      return (
        <img 
          src={iconPath}
          alt={action.name}
          className="quick-action-icon-img"
          onError={(e) => {
            e.target.style.display = 'none';
            if (e.target.nextSibling) {
              e.target.nextSibling.style.display = 'flex';
            }
          }}
        />
      );
    }
    
    return action.icon || '⚡';
  };
  
  const slotClasses = [
    'quick-action-slot',
    action ? 'filled' : 'empty',
    isLongPressing ? 'long-pressing' : '',
    !isCurrentTurn && action ? 'disabled' : '',
    action && !isActionAvailable ? 'action-used' : ''
  ].filter(Boolean).join(' ');
  
  return (
    <div
      className={slotClasses}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      title={action ? `${action.name} (Long-press to change)` : 'Long-press to assign'}
    >
      <span className="quick-action-slot-number">{index + 1}</span>
      <span className="quick-action-icon">{getActionIcon()}</span>
      {action && (
        <span className="quick-action-label">{action.name}</span>
      )}
    </div>
  );
};

// Floating Quickbar Component
const FloatingQuickbar = ({
  isOpen,
  onClose,
  quickSlots,
  onSlotUse,
  onSlotAssign,
  actions,
  isCurrentTurn,
  isRotated,
  corner,
  characterName,
  characterId,
  turnState
}) => {
  const quickbarRef = useRef(null);
  const quickbarWidth = 360;
  const quickbarHeight = 200;
  
  // Storage key for position persistence
  const storageKey = `hud-popup-position-floating-quickbar-${characterId || 'default'}-${corner}`;
  
  // Get initial position (same pattern as HudPopup)
  const getInitialPosition = useCallback(() => {
    try {
      const savedPositionStr = localStorage.getItem(storageKey);
      if (savedPositionStr) {
        const parsed = JSON.parse(savedPositionStr);
        // Check if saved position is within viewport bounds
        if (parsed.x >= 0 && parsed.x <= window.innerWidth - quickbarWidth &&
            parsed.y >= 0 && parsed.y <= window.innerHeight - quickbarHeight) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('[FloatingQuickbar] Failed to load saved position:', e);
    }
    
    // No saved position or out of bounds, use corner-based default
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    let initialX = 100;
    let initialY = 100;
    
    switch (corner) {
      case 'bottomLeft':
        initialX = 20;
        initialY = viewportHeight - 200;
        break;
      case 'bottomRight':
        initialX = viewportWidth - 360;
        initialY = viewportHeight - 200;
        break;
      case 'topLeft':
        initialX = 20;
        initialY = 100;
        break;
      case 'topRight':
        initialX = viewportWidth - 360;
        initialY = 100;
        break;
      default:
        break;
    }
    
    // Keep within viewport bounds
    const finalX = Math.max(10, Math.min(initialX, viewportWidth - quickbarWidth - 10));
    const finalY = Math.max(10, Math.min(initialY, viewportHeight - quickbarHeight - 10));
    
    return { x: finalX, y: finalY };
  }, [storageKey, corner]);
  
  const [position, setPosition] = useState(() => getInitialPosition());
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showSelection, setShowSelection] = useState(null);
  
  // Load saved position when quickbar opens
  useEffect(() => {
    if (isOpen) {
      const savedPos = getInitialPosition();
      setPosition(savedPos);
    }
  }, [isOpen, getInitialPosition]);
  
  // Save position to localStorage when quickbar closes
  useEffect(() => {
    if (!isOpen) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(position));
      } catch (e) {
        console.warn('[FloatingQuickbar] Failed to save position:', e);
      }
    }
  }, [isOpen, position, storageKey]);
  
  // Drag handlers
  const handleDragStart = useCallback((e) => {
    if (quickbarRef.current) {
      const rect = quickbarRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDragging(true);
    }
  }, []);

  // Touch drag handlers
  const handleTouchStart = useCallback((e) => {
    if (quickbarRef.current && e.touches.length === 1) {
      const touch = e.touches[0];
      const rect = quickbarRef.current.getBoundingClientRect();
      setDragOffset({
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      });
      setIsDragging(true);
    }
  }, []);
  
  useEffect(() => {
    if (!isDragging) return;
    
    const handleMouseMove = (e) => {
      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y
      });
    };
    
    const handleMouseUp = () => {
      setIsDragging(false);
      // Save position when drag ends
      try {
        localStorage.setItem(storageKey, JSON.stringify(position));
      } catch (e) {
        console.warn('[FloatingQuickbar] Failed to save position:', e);
      }
    };

    const handleTouchMove = (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        setPosition({
          x: touch.clientX - dragOffset.x,
          y: touch.clientY - dragOffset.y
        });
      }
    };

    const handleTouchEnd = () => {
      setIsDragging(false);
      // Save position when drag ends
      try {
        localStorage.setItem(storageKey, JSON.stringify(position));
      } catch (e) {
        console.warn('[FloatingQuickbar] Failed to save position:', e);
      }
    };
    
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
  }, [isDragging, dragOffset, storageKey]);
  
  // Handle slot long-press to open selection
  const handleSlotLongPress = (index) => {
    setShowSelection(index);
  };
  
  // Handle action selection
  const handleSelectAction = (action) => {
    if (showSelection !== null) {
      onSlotAssign(showSelection, action);
      setShowSelection(null);
    }
  };
  
  if (!isOpen) return null;
  
  return createPortal(
    <div className="floating-quickbar-backdrop">
      <div
        ref={quickbarRef}
        className={`floating-quickbar ${isRotated ? 'rotated' : ''}`}
        style={{ left: position.x, top: position.y }}
      >
        <div 
          className="floating-quickbar-header"
          onMouseDown={handleDragStart}
          onTouchStart={handleTouchStart}
        >
          <span className="floating-quickbar-title">
            ⚡ {characterName || 'Quick Actions'}
          </span>
          <div className="floating-quickbar-controls">
            <button 
              className="floating-quickbar-close-btn"
              onClick={onClose}
            >
              ✕ Close
            </button>
          </div>
        </div>
        
        <div className="floating-quickbar-content">
          <div className="floating-quickbar-slots">
            {quickSlots.map((action, idx) => (
              <QuickActionSlot
                key={idx}
                index={idx}
                action={action}
                onUse={onSlotUse}
                onLongPress={handleSlotLongPress}
                isCurrentTurn={isCurrentTurn}
                turnState={turnState}
              />
            ))}
          </div>
        </div>
      </div>
      
      {/* Action Selection Modal */}
      <ActionSelectionModal
        isOpen={showSelection !== null}
        onClose={() => setShowSelection(null)}
        onSelect={handleSelectAction}
        actions={actions}
        slotIndex={showSelection}
        isRotated={isRotated}
        currentAction={showSelection !== null ? quickSlots[showSelection] : null}
        popupId={`quick-action-${characterId || 'default'}-${corner}`}
      />
    </div>,
    document.body
  );
};

export { FloatingQuickbar, QuickActionSlot, ActionSelectionModal };
export default FloatingQuickbar;
