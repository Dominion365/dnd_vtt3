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

// Action Selection Modal Component
const ActionSelectionModal = ({ 
  isOpen, 
  onClose, 
  onSelect, 
  actions, 
  slotIndex,
  isRotated,
  currentAction
}) => {
  if (!isOpen) return null;

  return createPortal(
    <div className="action-selection-modal-backdrop" onClick={onClose}>
      <div 
        className={`action-selection-modal ${isRotated ? 'rotated' : ''}`}
        onClick={e => e.stopPropagation()}
      >
        <div className="action-selection-header">
          <span className="action-selection-title">Assign to Slot {slotIndex + 1}</span>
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
  isCurrentTurn 
}) => {
  const [isLongPressing, setIsLongPressing] = useState(false);
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);
  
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
    
    // If not a long press and there's an action, use it
    if (!isLongPressRef.current && action && isCurrentTurn) {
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
    
    if (!isLongPressRef.current && action && isCurrentTurn) {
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
    !isCurrentTurn && action ? 'disabled' : ''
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
  characterName
}) => {
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showSelection, setShowSelection] = useState(null);
  const quickbarRef = useRef(null);
  
  // Initialize position based on corner
  useEffect(() => {
    if (isOpen) {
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
      
      setPosition({ x: initialX, y: initialY });
    }
  }, [isOpen, corner]);
  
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
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);
  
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
      />
    </div>,
    document.body
  );
};

export { FloatingQuickbar, QuickActionSlot, ActionSelectionModal };
export default FloatingQuickbar;
