/**
 * BattleIntroOverlay.jsx
 * Shows monsters involved in battle at fight start
 * Displays on both sides of screen (both rotated 180° for tabletop play)
 * Disappears after 10 seconds or on tap/click
 */

import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import './BattleIntroOverlay.css';

// Panel content component - defined outside to prevent re-creation on every render
const PanelContent = React.memo(({ title, subtitle, enemyGroups, rotated }) => (
  <div className={`battle-intro-panel ${rotated ? 'rotated' : ''}`}>
    <div className="battle-intro-header">
      <div className="battle-intro-title">{title}</div>
      <div className="battle-intro-subtitle">{subtitle}</div>
    </div>
    
    {/* Only show enemies section if there are enemies */}
    {enemyGroups.length > 0 && (
      <div className="battle-intro-enemies">
        <div className="battle-intro-enemies-label">Enemies</div>
        <div className="battle-intro-enemy-list">
          {enemyGroups.map((group, index) => (
            <div key={`${group.name}-${index}`} className="battle-intro-enemy">
              <div className="battle-intro-enemy-token">
                <img 
                  src={group.portraitPath || '/assets/monsters/images/default.webp'} 
                  alt={group.name}
                  onError={(e) => {
                    e.target.src = '/assets/icons/skull.svg';
                  }}
                />
              </div>
              <div className="battle-intro-enemy-info">
                <div className="battle-intro-enemy-name">
                  {group.name}
                  {group.count > 1 && <span className="battle-intro-enemy-count"> x{group.count}</span>}
                </div>
                {group.cr && (
                  <div className="battle-intro-enemy-cr">CR {group.cr}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
    
    <div className="battle-intro-hint">Tap anywhere to dismiss</div>
  </div>
));

PanelContent.displayName = 'PanelContent';

const BattleIntroOverlay = ({ 
  enemies = [], 
  title = "FIGHT!", 
  subtitle = "Defeat all enemies to survive",
  duration = 10000, 
  onComplete 
}) => {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);
  
  // Use refs to prevent multiple dismiss calls and effect re-runs
  const dismissedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const mountedRef = useRef(true);
  
  // Keep onComplete ref updated
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  
  // Track mount state
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Memoize grouped enemies to prevent recalculation on every render
  const enemyGroups = useMemo(() => {
    const grouped = enemies.reduce((acc, enemy) => {
      const name = enemy.name || 'Unknown';
      if (!acc[name]) {
        acc[name] = {
          name,
          portraitPath: enemy.portraitPath,
          count: 0,
          cr: enemy.cr
        };
      }
      acc[name].count++;
      return acc;
    }, {});
    return Object.values(grouped);
  }, [enemies]);

  // Handle dismiss - stable callback that won't cause effect re-runs
  const handleDismiss = useCallback(() => {
    // Prevent multiple dismiss calls
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    
    setFadeOut(true);
    setTimeout(() => {
      if (mountedRef.current) {
        setVisible(false);
      }
      if (onCompleteRef.current) onCompleteRef.current();
    }, 500); // Fade out animation duration
  }, []); // Empty deps - uses refs for stability

  // Auto-dismiss after duration - runs only once on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      handleDismiss();
    }, duration);
    
    return () => clearTimeout(timer);
  }, []); // Empty deps - only run once on mount

  // Handle click/tap anywhere to dismiss - runs only once on mount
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
    }, 500);

    return () => {
      clearTimeout(addListenerTimer);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('touchstart', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []); // Empty deps - only run once on mount

  if (!visible) return null;

  return (
    <div className={`battle-intro-overlay ${fadeOut ? 'fade-out' : 'fade-in'}`}>
      {/* Top panel (rotated 180° for player at top of table) */}
      <PanelContent 
        title={title} 
        subtitle={subtitle} 
        enemyGroups={enemyGroups} 
        rotated={true} 
      />
      
      {/* Bottom panel (normal orientation for player at bottom) */}
      <PanelContent 
        title={title} 
        subtitle={subtitle} 
        enemyGroups={enemyGroups} 
        rotated={false} 
      />
    </div>
  );
};

export default BattleIntroOverlay;
