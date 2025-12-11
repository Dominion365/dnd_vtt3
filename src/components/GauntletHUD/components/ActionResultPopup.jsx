/**
 * ActionResultPopup.jsx
 * Displays action results on BOTH top and bottom of the screen
 * Top popup is rotated 180° for the opposite player
 * Similar to the "Fight!" popup at combat start
 * Now requires manual confirmation to close
 */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './ActionResultPopup.css';

const ActionResultPopup = ({ 
  result, 
  onDismiss,
  duration = 8000, // Auto-dismiss after 8 seconds if not manually closed
  requireConfirmation = true, // Require manual confirmation to close
  uiScale = 1
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(duration);
  const lastTimestampRef = React.useRef(null);
  const startTimeRef = React.useRef(null);
  
  // Use timestamp to detect truly new results (not just re-renders)
  const resultTimestamp = result?.timestamp;
  
  useEffect(() => {
    if (!result) return;
    
    // Only reset timer if this is a new result (different timestamp)
    if (resultTimestamp === lastTimestampRef.current) {
      return; // Same result, don't restart timer
    }
    
    lastTimestampRef.current = resultTimestamp;
    startTimeRef.current = Date.now();
    
    // Reset state for new result
    setTimeRemaining(duration);
    setIsExiting(false);
    setIsVisible(true);
    
    // If not requiring confirmation, auto-dismiss
    if (!requireConfirmation) {
      const exitTimer = setTimeout(() => {
        setIsExiting(true);
      }, duration - 500);
      
      const dismissTimer = setTimeout(() => {
        setIsVisible(false);
        if (onDismiss) onDismiss();
      }, duration);
      
      return () => {
        clearTimeout(exitTimer);
        clearTimeout(dismissTimer);
      };
    }
    
    // If requiring confirmation, still have a timeout but longer
    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const remaining = Math.max(0, duration - elapsed);
      setTimeRemaining(remaining);
      
      if (remaining <= 0) {
        setIsExiting(true);
        setTimeout(() => {
          setIsVisible(false);
          if (onDismiss) onDismiss();
        }, 500);
        clearInterval(intervalId);
      }
    }, 100);
    
    return () => clearInterval(intervalId);
  }, [resultTimestamp, duration, onDismiss, requireConfirmation]);
  
  // Handle manual dismiss
  const handleConfirm = () => {
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
      if (onDismiss) onDismiss();
    }, 300);
  };
  
  if (!result || !isVisible) return null;
  
  const {
    actorName,
    actorToken,
    actionName,
    actionIcon,
    targetName,
    targetToken,
    roll,
    modifier,
    total,
    damage,
    damageType,
    success,
    isCrit,
    isFumble,
    effectDescription,
    isFriendlyFire,
    // Saving throw data
    isSavingThrowSpell,
    saveType,
    saveRoll,
    saveMod,
    saveTotal,
    savePassed,
    saveDC
  } = result;
  
  // Format save type for display (e.g., "dexterity" -> "DEX")
  const formatSaveType = (type) => {
    if (!type) return '';
    const abbrevMap = {
      'strength': 'STR',
      'dexterity': 'DEX',
      'constitution': 'CON',
      'intelligence': 'INT',
      'wisdom': 'WIS',
      'charisma': 'CHA'
    };
    return abbrevMap[type.toLowerCase()] || type.toUpperCase().slice(0, 3);
  };
  
  // Build the result display
  const renderContent = (isTop) => (
    <div className={`action-result-content ${isTop ? 'rotated' : ''}`}>
      {/* Actor Info */}
      <div className="action-result-actor">
        {actorToken && (
          <img 
            src={actorToken} 
            alt={actorName}
            className="action-result-token"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        )}
        <span className="action-result-actor-name">{actorName}</span>
      </div>
      
      {/* Action Info */}
      <div className="action-result-action">
        <span className="action-result-action-icon">{actionIcon || '⚔️'}</span>
        <span className="action-result-action-name">{actionName}</span>
      </div>
      
      {/* Target Info (if applicable) */}
      {targetName && (
        <div className={`action-result-target ${isFriendlyFire ? 'friendly-fire' : ''}`}>
          <span className="action-result-arrow">→</span>
          {targetToken && (
            <img 
              src={targetToken} 
              alt={targetName}
              className="action-result-token"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
          <span className="action-result-target-name">{targetName}</span>
          {isFriendlyFire && <span className="friendly-fire-warning">⚠️ ALLY</span>}
        </div>
      )}
      
      {/* Roll Result (Attack Rolls) */}
      {roll !== undefined && (
        <div className={`action-result-roll ${isCrit ? 'crit' : ''} ${isFumble ? 'fumble' : ''}`}>
          <span className="roll-dice">🎲</span>
          <span className="roll-value">{roll}</span>
          {modifier !== undefined && modifier !== 0 && (
            <span className="roll-modifier">
              {modifier >= 0 ? '+' : ''}{modifier}
            </span>
          )}
          <span className="roll-equals">=</span>
          <span className="roll-total">{total}</span>
          {isCrit && <span className="roll-crit-badge">CRITICAL!</span>}
          {isFumble && <span className="roll-fumble-badge">FUMBLE!</span>}
        </div>
      )}
      
      {/* Saving Throw Result */}
      {isSavingThrowSpell && saveType && (
        <div className={`action-result-save ${savePassed ? 'passed' : 'failed'}`}>
          <div className="save-header">
            <span className="save-label">🛡️ {formatSaveType(saveType)} Save</span>
            <span className="save-dc">DC {saveDC}</span>
          </div>
          <div className="save-roll-section">
            <span className="roll-dice">🎲</span>
            <span className="roll-value">{saveRoll}</span>
            {saveMod !== 0 && (
              <span className="roll-modifier">
                {saveMod >= 0 ? '+' : ''}{saveMod}
              </span>
            )}
            <span className="roll-equals">=</span>
            <span className={`roll-total ${savePassed ? 'save-passed' : 'save-failed'}`}>
              {saveTotal}
            </span>
          </div>
          <div className={`save-result-badge ${savePassed ? 'passed' : 'failed'}`}>
            {savePassed ? '✓ SAVED!' : '✗ FAILED!'}
          </div>
        </div>
      )}
      
      {/* Damage Result */}
      {damage !== undefined && (
        <div className={`action-result-damage ${success ? 'hit' : 'miss'}`}>
          {success ? (
            <>
              <span className="damage-value">{damage}</span>
              <span className="damage-type">{damageType || 'damage'}</span>
            </>
          ) : (
            <span className="damage-miss">MISS!</span>
          )}
        </div>
      )}
      
      {/* Effect Description */}
      {effectDescription && (
        <div className="action-result-effect">
          {effectDescription}
        </div>
      )}
      
      {/* Confirmation Button */}
      {requireConfirmation && (
        <div className="action-result-confirm-section">
          <div className="action-result-timer">
            <div 
              className="action-result-timer-bar"
              style={{ width: `${(timeRemaining / duration) * 100}%` }}
            />
          </div>
          <button 
            className="action-result-confirm-btn"
            onClick={handleConfirm}
          >
            ✓ OK ({Math.ceil(timeRemaining / 1000)}s)
          </button>
        </div>
      )}
    </div>
  );
  
  // Apply UI scale via CSS custom property
  const popupStyle = {
    '--popup-scale': uiScale
  };
  
  // Render popups on both top and bottom
  return createPortal(
    <>
      {/* Bottom Popup (normal orientation) */}
      <div className={`action-result-popup bottom ${isExiting ? 'exiting' : 'entering'}`} style={popupStyle}>
        {renderContent(false)}
      </div>
      
      {/* Top Popup (rotated 180°) */}
      <div className={`action-result-popup top ${isExiting ? 'exiting' : 'entering'}`} style={popupStyle}>
        {renderContent(true)}
      </div>
    </>,
    document.body
  );
};

export default ActionResultPopup;
