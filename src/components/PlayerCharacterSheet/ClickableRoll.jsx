import React, { useState, useCallback } from 'react';
import './ClickableRoll.css';

/**
 * ClickableRoll - Wrapper component that makes a stat clickable for rolling
 * Provides hover effects, dice icon, and respects Edit Mode
 * 
 * @param {string} rollType - Type of roll: 'ability', 'skill', 'save', 'initiative'
 * @param {string} label - Display label for roll (e.g., "Strength Check")
 * @param {number} modifier - The modifier to add to roll
 * @param {function} onRoll - Callback function to handle roll
 * @param {boolean} disabled - Whether clicking is disabled (e.g., in Edit Mode)
 * @param {ReactNode} children - The stat display to wrap
 * @param {object} character - Character object to access settings
 */
export default function ClickableRoll({ 
  rollType, 
  label, 
  modifier, 
  onRoll, 
  disabled = false, 
  children,
  character
}) {
  const [advantage, setAdvantage] = useState('normal');
  
  // Get character dice settings
  const diceSettings = character?.settings?.dice || {};
  const showAdvantageToggle = diceSettings.advantageToggle !== false; // Default to true
  
  // Cycle through advantage states: normal -> advantage -> disadvantage -> normal
  const cycleAdvantage = useCallback(() => {
    setAdvantage(prev => {
      if (prev === 'normal') return 'advantage';
      if (prev === 'advantage') return 'disadvantage';
      return 'normal';
    });
  }, []);
  
  const handleClick = (e) => {
    if (disabled) return;
    e.stopPropagation();
    
    // Execute roll with advantage state
    if (onRoll) {
      onRoll({ rollType, label, modifier, advantage });
    }
  };
  
  const handleRightClick = (e) => {
    if (disabled || !showAdvantageToggle) return;
    e.preventDefault();
    e.stopPropagation();
    cycleAdvantage();
  };

  const getAdvantageIcon = () => {
    if (advantage === 'advantage') return '⬆️';
    if (advantage === 'disadvantage') return '⬇️';
    return '🎲';
  };
  
  const getAdvantageTitle = () => {
    if (advantage === 'advantage') return 'Advantage (right-click to change)';
    if (advantage === 'disadvantage') return 'Disadvantage (right-click to change)';
    return 'Normal (right-click to change)';
  };

  return (
    <div 
      className={`clickable-roll ${disabled ? 'disabled' : ''} ${showAdvantageToggle ? 'with-advantage-toggle' : ''}`}
      onClick={handleClick}
      onContextMenu={handleRightClick}
      title={disabled ? '' : `Click to roll ${label}${showAdvantageToggle ? ` | ${getAdvantageTitle()}` : ''}`}
    >
      {children}
      {!disabled && (
        <div className={`roll-indicator ${advantage}`} title={showAdvantageToggle ? getAdvantageTitle() : 'Click to roll'}>
          {getAdvantageIcon()}
        </div>
      )}
    </div>
  );
}