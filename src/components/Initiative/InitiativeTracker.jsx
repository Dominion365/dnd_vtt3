import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../../context/GameContext/index';
import { useDragScroll } from '../../hooks/useDragScroll';
import './InitiativeTracker.css';

/**
 * Get the injury state based on HP percentage
 * @param {number} currentHp - Current HP
 * @param {number} maxHp - Maximum HP
 * @returns {Object} - { state: string, label: string, color: string }
 */
const getInjuryState = (currentHp, maxHp) => {
  if (!maxHp || maxHp <= 0) return { state: 'unknown', label: 'Unknown', color: '#888' };

  const hpPercent = (currentHp / maxHp) * 100;

  if (currentHp <= 0) {
    return { state: 'dead', label: 'Dead', color: '#2a2a2a' };
  } else if (hpPercent <= 10) {
    return { state: 'critical', label: 'Critical', color: '#ff0000' };
  } else if (hpPercent <= 25) {
    return { state: 'dying', label: 'Near Death', color: '#ff4400' };
  } else if (hpPercent <= 50) {
    return { state: 'bloodied', label: 'Bloodied', color: '#ff8800' };
  } else if (hpPercent <= 75) {
    return { state: 'injured', label: 'Injured', color: '#ffcc00' };
  } else {
    return { state: 'healthy', label: 'Healthy', color: '#00cc00' };
  }
};

const InitiativeTracker = () => {
  const { state, highlightEntity, dispatch } = useGame();
  const animationTimerRef = useRef(null);
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const turnListRef = useRef(null);

  // Add touch scrolling to initiative list
  useDragScroll({
    containerRef: turnListRef,
    enabled: true,
    direction: 'vertical'
  });

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (animationTimerRef.current) {
        clearTimeout(animationTimerRef.current);
      }
    };
  }, []);

  if (state.combatState === 'inactive') {
    return null;
  }

  // Hidden position option - don't render at all
  if (state.settings.initiativeTrackerPosition === 'hidden') {
    return null;
  }

  /**
   * Handle touch drag start for reordering
   */
  const handleDragStart = (index, e) => {
    e.preventDefault();
    setDraggedItem(state.turnOrder[index]);
    setDragOverIndex(index);
  };

  /**
   * Handle touch drag over for reordering
   */
  const handleDragOver = (index, e) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  /**
   * Handle touch drag end for reordering
   */
  const handleDragEnd = (index, e) => {
    e.preventDefault();
    if (draggedItem && dragOverIndex !== null && dragOverIndex !== index) {
      // Create new turn order with reordered items
      const newTurnOrder = [...state.turnOrder];
      newTurnOrder.splice(index, 1); // Remove from original position
      newTurnOrder.splice(dragOverIndex, 0, draggedItem); // Insert at new position

      // Update current turn index if needed
      let newCurrentTurnIndex = state.currentTurnIndex;
      if (state.currentTurnIndex === index) {
        newCurrentTurnIndex = dragOverIndex;
      } else if (index < dragOverIndex && state.currentTurnIndex > index && state.currentTurnIndex <= dragOverIndex) {
        newCurrentTurnIndex = state.currentTurnIndex - 1;
      } else if (index > dragOverIndex && state.currentTurnIndex >= dragOverIndex && state.currentTurnIndex < index) {
        newCurrentTurnIndex = state.currentTurnIndex + 1;
      }

      // Dispatch reorder action
      dispatch({
        type: 'REORDER_TURN_ORDER',
        payload: {
          newTurnOrder,
          newCurrentTurnIndex
        }
      });
    }

    // Reset drag state
    setDraggedItem(null);
    setDragOverIndex(null);
  };

  const handleEntityClick = (entity) => {
    // Clear any existing animation timer
    if (animationTimerRef.current) {
      clearTimeout(animationTimerRef.current);
      animationTimerRef.current = null;
    }

    // Clear any existing highlight first to ensure animation restarts
    highlightEntity(null);

    // Use a small delay to force animation restart
    setTimeout(() => {
      highlightEntity(entity.id);

      // Remove highlight after full animation (0.5s per pulse * 3 pulses = 1.5s)
      animationTimerRef.current = setTimeout(() => {
        highlightEntity(null);
        animationTimerRef.current = null;
      }, 1600);
    }, 10);
  };

  const getInitiativeRotation = () => {
    const orientation = state.settings.initiativeBarOrientation;

    if (orientation === 'fixed') {
      return 0;
    } else if (orientation === 'flip_with_screen') {
      return state.battlemapRotation;
    } else if (orientation === 'flip_with_turn') {
      // Flip based on current turn player's corner
      const currentEntity = state.turnOrder[state.currentTurnIndex];
      if (currentEntity?.hudCorner?.includes('top')) {
        return 180;
      }
      return 0;
    }
    return 0;
  };

  const getPositionClass = () => {
    return state.settings.initiativeTrackerPosition || 'right-center';
  };

  const getTransform = () => {
    const rotation = getInitiativeRotation();
    const position = getPositionClass();
    const uiScale = state.settings?.uiScale || 1;
    let transform = `rotate(${rotation}deg) scale(${uiScale})`;

    if (position === 'top-center' || position === 'bottom-center') {
      transform = `translateX(-50%) ${transform}`;
    } else if (position === 'left-center' || position === 'right-center') {
      transform = `translateY(-50%) ${transform}`;
    }
    return transform;
  };

  // Get popup transparency setting
  const popupTransparency = state.settings?.popupTransparency || 0;

  return (
    <div
      className={`initiative-tracker ${getPositionClass()}`}
      style={{
        transform: getTransform(),
        opacity: 1 - popupTransparency
      }}
    >
      <div ref={turnListRef} className="turn-list">
        {state.turnOrder.map((entity, index) => {
          // Get the most up-to-date entity data from characters/enemies arrays
          const liveEntity = entity.isPlayer
            ? (state.characters?.find(c => c.id === entity.id) || entity)
            : (state.enemies?.find(e => e.id === entity.id) || entity);

          // Use live HP data, with fallbacks
          const currentHp = liveEntity.hp ?? liveEntity.hitPoints?.current ?? entity.hp ?? 0;
          const maxHp = liveEntity.maxHp ?? liveEntity.hitPoints?.max ?? entity.maxHp ?? 1;

          const injuryState = getInjuryState(currentHp, maxHp);
          const hpPercent = Math.max(0, Math.min(100, (currentHp / maxHp) * 100));

          // For enemies: always show full bar, but color reflects damage state
          // For players: show actual HP percentage
          const displayPercent = entity.isPlayer ? hpPercent : 100;

          const isDragging = draggedItem && draggedItem.id === entity.id;
          const isDragOver = dragOverIndex === index;

          return (
            <div
              key={entity.id}
              className={`turn-item ${index === state.currentTurnIndex ? 'active' : ''} ${state.highlightedEntity === entity.id ? 'highlighted' : ''} ${injuryState.state} ${isDragging ? 'dragging' : ''} ${isDragOver ? 'drag-over' : ''}`}
              style={{ '--theme-color': entity.themeColor, '--injury-color': injuryState.color }}
              onClick={() => handleEntityClick(entity)}
              onTouchStart={(e) => handleDragStart(index, e)}
              onTouchMove={(e) => handleDragOver(index, e)}
              onTouchEnd={(e) => handleDragEnd(index, e)}
              title={`${entity.name || entity.role} - ${injuryState.label} (${currentHp}/${maxHp} HP) - Click to locate, Long press to reorder`}
            >
              <div className="turn-drag-handle" />
              <div className="turn-portrait">
                <img
                  src={entity.tokenPath || entity.portraitPath || entity.image || '/tokens/default.png'}
                  alt={entity.name || entity.role}
                  onError={(e) => { e.target.src = '/tokens/default.png'; }}
                />
                {currentHp <= 0 && <div className="death-overlay">💀</div>}
              </div>
              <div className="turn-info">
                <div className="turn-name-row">
                  <span className="turn-name">{entity.name || entity.role}</span>
                  {entity.initiative !== undefined && (
                    <span className="turn-initiative" title="Initiative">
                      ⚡{entity.initiative}
                    </span>
                  )}
                </div>
                <div className="turn-hp-container">
                  <div
                    className="turn-hp-bar"
                    style={{
                      width: `${displayPercent}%`,
                      backgroundColor: injuryState.color
                    }}
                  />
                  {/* Show HP numbers for players, just injury state for enemies */}
                  {entity.isPlayer ? (
                    <span className="turn-hp-text">{currentHp}/{maxHp}</span>
                  ) : (
                    <span className="turn-hp-text turn-hp-hidden">{injuryState.label}</span>
                  )}
                </div>
                <div className={`turn-injury-state ${injuryState.state}`}>
                  {injuryState.label}
                </div>
              </div>
              {index === state.currentTurnIndex && (
                <div className="turn-indicator">▶</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InitiativeTracker;
