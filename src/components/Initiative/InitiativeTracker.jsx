import React, { useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext/index';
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

  // Hidden position option - don't render at all
  if (state.settings.initiativeTrackerPosition === 'hidden') {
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
        {state.turnOrder.map((entity, index) => {
          const injuryState = getInjuryState(entity.hp, entity.maxHp);
          const hpPercent = Math.max(0, Math.min(100, (entity.hp / entity.maxHp) * 100));
          
          return (
            <div
              key={entity.id}
              className={`turn-item ${index === state.currentTurnIndex ? 'active' : ''} ${state.highlightedEntity === entity.id ? 'highlighted' : ''} ${injuryState.state}`}
              style={{ '--theme-color': entity.themeColor, '--injury-color': injuryState.color }}
              onClick={() => handleEntityClick(entity)}
              title={`${entity.role || entity.name} - ${injuryState.label} (${entity.hp}/${entity.maxHp} HP) - Click to locate`}
            >
              <div className="turn-portrait">
                <img src={entity.portraitPath} alt={entity.role || entity.name} />
                {entity.hp <= 0 && <div className="death-overlay">💀</div>}
              </div>
              <div className="turn-info">
                <div className="turn-name">{entity.role || entity.name}</div>
                <div className="turn-hp-container">
                  <div 
                    className="turn-hp-bar"
                    style={{ 
                      width: `${hpPercent}%`,
                      backgroundColor: injuryState.color
                    }}
                  />
                  <span className="turn-hp-text">{entity.hp}/{entity.maxHp}</span>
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
