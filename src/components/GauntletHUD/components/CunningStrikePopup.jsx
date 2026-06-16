/**
 * CunningStrikePopup.jsx
 * Popup for Rogue Cunning Strike selection (Level 5+)
 * Allows spending Sneak Attack dice for special effects
 */

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  getAvailableCunningStrikeEffects, 
  getCunningStrikeDC,
  CUNNING_STRIKE_EFFECTS 
} from '../../../utils/rogueUtils.js';
import './CunningStrikePopup.css';

const POPUP_TIMEOUT_MS = 8000; // 8 seconds to decide

const CunningStrikePopup = ({
  character,
  sneakAttackDice, // Number of d6 available
  onSelect, // Called with selected effects array
  onSkip, // Called when player skips Cunning Strike
  isRotated = false,
  corner = 'bottomLeft'
}) => {
  const [selectedEffects, setSelectedEffects] = useState([]);
  const [timeRemaining, setTimeRemaining] = useState(POPUP_TIMEOUT_MS);
  const [diceRemaining, setDiceRemaining] = useState(sneakAttackDice);
  
  const rogueLevel = character?.level || 1;
  const availableEffects = getAvailableCunningStrikeEffects(rogueLevel);
  const cunningStrikeDC = getCunningStrikeDC(character);
  
  // Timer effect
  useEffect(() => {
    const startTime = Date.now();
    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, POPUP_TIMEOUT_MS - elapsed);
      setTimeRemaining(remaining);
      
      if (remaining <= 0) {
        // Time's up - auto-skip
        onSkip();
        clearInterval(intervalId);
      }
    }, 100);
    
    return () => clearInterval(intervalId);
  }, [onSkip]);
  
  // Toggle effect selection
  const toggleEffect = (effectId) => {
    const effect = CUNNING_STRIKE_EFFECTS[effectId];
    if (!effect) return;
    
    const currentIndex = selectedEffects.findIndex(e => e.id === effectId);
    
    if (currentIndex >= 0) {
      // Remove effect - refund dice
      setSelectedEffects(prev => prev.filter(e => e.id !== effectId));
      setDiceRemaining(prev => prev + effect.diceCost);
    } else {
      // Add effect - check if enough dice
      if (diceRemaining >= effect.diceCost) {
        setSelectedEffects(prev => [...prev, { id: effectId, ...effect }]);
        setDiceRemaining(prev => prev - effect.diceCost);
      }
    }
  };
  
  // Check if effect is available
  const isEffectAvailable = (effectId) => {
    const effect = CUNNING_STRIKE_EFFECTS[effectId];
    if (!effect) return false;
    
    // Check level requirement
    if (rogueLevel < effect.requiredLevel) return false;
    
    // Check if already selected
    if (selectedEffects.some(e => e.id === effectId)) return true;
    
    // Check dice cost
    return diceRemaining >= effect.diceCost;
  };
  
  // Check if effect is selected
  const isEffectSelected = (effectId) => {
    return selectedEffects.some(e => e.id === effectId);
  };
  
  // Confirm selection
  const handleConfirm = () => {
    onSelect(selectedEffects, diceRemaining);
  };
  
  // Calculate damage reduction from spent dice
  const diceSpent = sneakAttackDice - diceRemaining;
  const damageReduction = diceSpent > 0 ? `${diceSpent}d6` : null;
  
  // Position classes
  const positionClass = corner.includes('top') ? 'position-bottom' : 'position-top';
  const horizontalClass = corner.includes('Left') ? 'align-left' : 'align-right';
  
  const popupClasses = [
    'cunning-strike-popup',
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
      <div className="cunning-strike-content">
        {/* Header */}
        <div className="cunning-strike-header">
          <span className="cunning-strike-icon">🗡️</span>
          <span className="cunning-strike-title">Cunning Strike!</span>
          <span className="cunning-strike-dc">DC {cunningStrikeDC}</span>
        </div>
        
        {/* Dice tracker */}
        <div className="dice-tracker">
          <div className="dice-info">
            <span className="dice-label">Sneak Attack Dice:</span>
            <span className="dice-available">{diceRemaining}d6</span>
            <span className="dice-separator">/</span>
            <span className="dice-total">{sneakAttackDice}d6</span>
          </div>
          {damageReduction && (
            <div className="damage-warning">
              ⚠️ -{damageReduction} damage
            </div>
          )}
        </div>
        
        {/* Effect selection */}
        <div className="effect-list">
          {availableEffects.map(effectId => {
            const effect = CUNNING_STRIKE_EFFECTS[effectId];
            if (!effect) return null;
            
            const available = isEffectAvailable(effectId);
            const selected = isEffectSelected(effectId);
            
            return (
              <button
                key={effectId}
                className={`effect-option ${selected ? 'selected' : ''} ${!available && !selected ? 'disabled' : ''}`}
                onClick={() => available || selected ? toggleEffect(effectId) : null}
                disabled={!available && !selected}
              >
                <div className="effect-header">
                  <span className="effect-icon">{effect.icon}</span>
                  <span className="effect-name">{effect.name}</span>
                  <span className="effect-cost">{effect.diceCost}d6</span>
                </div>
                <div className="effect-description">{effect.description}</div>
                {effect.savingThrow && (
                  <div className="effect-save">{effect.savingThrow} save</div>
                )}
              </button>
            );
          })}
        </div>
        
        {/* Timer */}
        <div className="cunning-strike-timer">
          <span className="timer-value">{Math.ceil(timeRemaining / 1000)}s</span>
        </div>
        
        {/* Progress bar */}
        <div className="cunning-strike-timeout-bar">
          <div 
            className="cunning-strike-timeout-fill"
            style={{ width: `${getTimeoutProgress()}%` }}
          />
        </div>
        
        {/* Buttons */}
        <div className="cunning-strike-buttons">
          <button
            className="cunning-strike-btn confirm"
            onClick={handleConfirm}
          >
            {selectedEffects.length > 0 ? (
              <>✓ Apply ({selectedEffects.length} effect{selectedEffects.length > 1 ? 's' : ''})</>
            ) : (
              <>✓ Full Damage ({sneakAttackDice}d6)</>
            )}
          </button>
          <button
            className="cunning-strike-btn skip"
            onClick={onSkip}
          >
            ✕ Skip
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CunningStrikePopup;
