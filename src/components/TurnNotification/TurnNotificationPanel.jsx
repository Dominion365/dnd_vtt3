/**
 * TurnNotificationPanel.jsx
 * Shows turn notifications at top and bottom of screen
 * Top panel is rotated 180° for tabletop play (players on opposite sides)
 * Displays player turn announcements and monster action descriptions
 */

import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import './TurnNotificationPanel.css';

// Panel content component - memoized to prevent re-renders
const TurnNotificationContent = React.memo(({ 
  entity, 
  actionText, 
  isPlayerTurn, 
  rotated, 
  position,
  rollInfo
}) => (
  <div className={`turn-notification-panel ${position} ${rotated ? 'rotated' : ''}`}>
    <div className="turn-notification-token">
      <img 
        src={entity.portraitPath || entity.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'} 
        alt={entity.name}
        onError={(e) => {
          e.target.src = '/assets/icons/skull.svg';
        }}
      />
    </div>
    <div className="turn-notification-info">
      <div className="turn-notification-name">{entity.name}</div>
      <div className="turn-notification-status">
        {isPlayerTurn ? (
          <span className="your-turn">YOUR TURN</span>
        ) : (
          <span className="monster-turn">{actionText || 'Taking action...'}</span>
        )}
      </div>
      {/* Roll information display */}
      {rollInfo && (
        <div className="turn-notification-roll">
          <span className="roll-label">{rollInfo.label}:</span>
          <span className="roll-result">
            [{rollInfo.rolls?.join(', ') || rollInfo.roll}]
            {rollInfo.modifier !== 0 && (
              <span className="roll-modifier">
                {rollInfo.modifier > 0 ? ` + ${rollInfo.modifier}` : ` - ${Math.abs(rollInfo.modifier)}`}
              </span>
            )}
            = <strong className={`roll-total ${rollInfo.isCrit ? 'crit' : ''} ${rollInfo.isFumble ? 'fumble' : ''}`}>
              {rollInfo.total}
            </strong>
          </span>
        </div>
      )}
    </div>
  </div>
));

TurnNotificationContent.displayName = 'TurnNotificationContent';

const TurnNotificationPanel = ({ 
  entity,           // Current turn entity
  actionText,       // Monster action description (null for players)
  isPlayerTurn,     // Boolean
  rollInfo,         // Optional: { label, roll, rolls, modifier, total, isCrit, isFumble }
  duration = 4000,  // Auto-dismiss duration (ms)
  onComplete,       // Callback when notification completes
  onDismiss         // Callback when manually dismissed
}) => {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);
  
  // Refs to prevent multiple dismiss calls
  const dismissedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const onDismissRef = useRef(onDismiss);
  const mountedRef = useRef(true);
  
  // Keep refs updated
  useEffect(() => {
    onCompleteRef.current = onComplete;
    onDismissRef.current = onDismiss;
  }, [onComplete, onDismiss]);
  
  // Track mount state
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Handle dismiss - stable callback
  const handleDismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    
    setFadeOut(true);
    setTimeout(() => {
      if (mountedRef.current) {
        setVisible(false);
      }
      if (onCompleteRef.current) onCompleteRef.current();
      if (onDismissRef.current) onDismissRef.current();
    }, 400); // Fade out animation duration
  }, []);

  // Auto-dismiss after duration
  useEffect(() => {
    const timer = setTimeout(() => {
      handleDismiss();
    }, duration);
    
    return () => clearTimeout(timer);
  }, [duration, handleDismiss]);

  // Handle click/tap anywhere to dismiss
  useEffect(() => {
    const handleClick = () => handleDismiss();
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        handleDismiss();
      }
    };

    // Add listeners after a brief delay to avoid immediate dismissal
    const addListenerTimer = setTimeout(() => {
      document.addEventListener('click', handleClick);
      document.addEventListener('touchstart', handleClick);
      document.addEventListener('keydown', handleKeyDown);
    }, 300);

    return () => {
      clearTimeout(addListenerTimer);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('touchstart', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleDismiss]);

  if (!visible || !entity) return null;

  return (
    <div className={`turn-notification-overlay ${fadeOut ? 'fade-out' : 'fade-in'} ${isPlayerTurn ? 'player-turn' : 'monster-turn'}`}>
      {/* Top panel (rotated 180° for player at top of table) */}
      <TurnNotificationContent 
        entity={entity}
        actionText={actionText}
        isPlayerTurn={isPlayerTurn}
        rotated={true}
        position="top"
        rollInfo={rollInfo}
      />
      
      {/* Bottom panel (normal orientation for player at bottom) */}
      <TurnNotificationContent 
        entity={entity}
        actionText={actionText}
        isPlayerTurn={isPlayerTurn}
        rotated={false}
        position="bottom"
        rollInfo={rollInfo}
      />
    </div>
  );
};

export default TurnNotificationPanel;
