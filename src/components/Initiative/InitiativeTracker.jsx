import React, { useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext/index';
import './InitiativeTracker.css';

const InitiativeTracker = () => {
  const { state, highlightEntity } = useGame();
  const animationTimerRef = useRef(null);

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
    let transform = `rotate(${rotation}deg)`;

    if (position === 'top-center' || position === 'bottom-center') {
       transform = `translateX(-50%) ${transform}`;
    } else if (position === 'left-center' || position === 'right-center') {
       transform = `translateY(-50%) ${transform}`;
    }
    return transform;
  };

  return (
    <div
      className={`initiative-tracker ${getPositionClass()}`}
      style={{
        transform: getTransform()
      }}
    >
      <div className="turn-list">
        {state.turnOrder.map((entity, index) => (
          <div
            key={entity.id}
            className={`turn-item ${index === state.currentTurnIndex ? 'active' : ''} ${state.highlightedEntity === entity.id ? 'highlighted' : ''}`}
            style={{ '--theme-color': entity.themeColor }}
            onClick={() => handleEntityClick(entity)}
            title={`${entity.role || entity.name} - Click to locate`}
          >
            <div className="turn-portrait">
              <img src={entity.portraitPath} alt={entity.role || entity.name} />
            </div>
            <div className="turn-info">
              <div className="turn-name">{entity.role || entity.name}</div>
              <div className="turn-hp">HP: {entity.hp}/{entity.maxHp}</div>
            </div>
            {index === state.currentTurnIndex && (
              <div className="turn-indicator">▶</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default InitiativeTracker;
