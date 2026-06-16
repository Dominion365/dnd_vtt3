/**
 * UncannyDodgePopup.jsx
 * Reaction popup for Rogue Uncanny Dodge (Level 5+)
 * Allows Rogue to use reaction to halve damage from an attack they can see
 */

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import './UncannyDodgePopup.css';

const POPUP_TIMEOUT_MS = 5000; // 5 seconds to decide

const UncannyDodgePopup = ({
  character,
  attackerName,
  incomingDamage,
  damageType,
  onUse, // Called when player uses Uncanny Dodge
  onSkip, // Called when player skips
  isRotated = false,
  corner = 'bottomLeft'
}) => {
  const [timeRemaining, setTimeRemaining] = useState(POPUP_TIMEOUT_MS);
  
  // Calculate halved damage
  const halvedDamage = Math.floor(incomingDamage / 2);
  const damageReduction = incomingDamage - halvedDamage;
  
  // Timer effect
  useEffect(() => {
    const startTime = Date.now();
    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, POPUP_TIMEOUT_MS - elapsed);
      setTimeRemaining(remaining);
      
      if (remaining <= 0) {
        // Time's up - auto-skip (take full damage)
        onSkip();
        clearInterval(intervalId);
      }
    }, 100);
    
    return () => clearInterval(intervalId);
  }, [onSkip]);
  
  // Position classes
  const positionClass = corner.includes('top') ? 'position-bottom' : 'position-top';
  const horizontalClass = corner.includes('Left') ? 'align-left' : 'align-right';
  
  const popupClasses = [
    'uncanny-dodge-popup',
    positionClass,
    horizontalClass,
    isRotated ? 'rotated' : ''
  ].filter(Boolean).join(' ');
  
  // Get timeout progress percentage
  const getTimeoutProgress = () => {
    return (timeRemaining / POPUP_TIMEOUT_MS) * 100;
  };
  
  return createPortal(
    <div className={popupClasses}>
      <div className="uncanny-dodge-content">
        {/* Header */}
        <div className="uncanny-dodge-header">
          <span className="uncanny-dodge-icon">⚡</span>
          <span className="uncanny-dodge-title">Uncanny Dodge!</span>
          <span className="reaction-badge">Reaction</span>
        </div>
        
        {/* Attack info */}
        <div className="attack-info">
          <div className="attacker-name">{attackerName} attacks!</div>
          <div className="damage-preview">
            <span className="damage-amount">{incomingDamage}</span>
            <span className="damage-type">{damageType} damage</span>
          </div>
        </div>
        
        {/* Uncanny Dodge effect preview */}
        <div className="effect-preview">
          <div className="effect-label">Use Uncanny Dodge to:</div>
          <div className="effect-result">
            <span className="reduced-damage">Take only {halvedDamage} damage</span>
            <span className="damage-saved">(save {damageReduction})</span>
          </div>
          <div className="effect-cost">Uses your Reaction</div>
        </div>
        
        {/* Timer */}
        <div className="uncanny-dodge-timer">
          <span className="timer-value">{Math.ceil(timeRemaining / 1000)}s</span>
        </div>
        
        {/* Progress bar */}
        <div className="uncanny-dodge-timeout-bar">
          <div 
            className="uncanny-dodge-timeout-fill"
            style={{ width: `${getTimeoutProgress()}%` }}
          />
        </div>
        
        {/* Buttons */}
        <div className="uncanny-dodge-buttons">
          <button
            className="uncanny-dodge-btn use"
            onClick={onUse}
          >
            ⚡ Use Uncanny Dodge
          </button>
          <button
            className="uncanny-dodge-btn skip"
            onClick={onSkip}
          >
            ✕ Take Full Damage
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default UncannyDodgePopup;
