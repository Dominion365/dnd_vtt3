/**
 * DiceRollPopup.jsx
 * Displays dice roll results in a popup panel
 * Shows character token, name, roll type, and result breakdown
 * Remains fully visible for its configurable countdown, then fades out.
 */

import React, { useEffect, useState } from 'react';
import './DiceRollPopup.css';

const DiceRollPopup = ({ 
  result,
  rollerName,
  rollerToken,
  rollLabel,
  modifier = 0,
  position = 'center',
  hudColor, // Use HUD color instead of dice color
  duration = 3000,
  onClose
}) => {
  // Check if position is a top corner (needs 180° rotation)
  const isTopCorner = position === 'topLeft' || position === 'topRight';
  
  const [isVisible, setIsVisible] = useState(true);
  const [isExiting, setIsExiting] = useState(false);

  // Auto-dismiss after duration
  useEffect(() => {
    if (duration > 0) {
      const exitTimer = setTimeout(() => {
        setIsExiting(true);
      }, duration);

      const closeTimer = setTimeout(() => {
        setIsVisible(false);
        if (onClose) onClose();
      }, duration + 300);

      return () => {
        clearTimeout(exitTimer);
        clearTimeout(closeTimer);
      };
    }
  }, [duration, onClose]);

  if (!isVisible || !result) return null;

  // Calculate total and breakdown
  const rawTotal = result.total || 0;
  const rolls = result.rolls || [];
  const diceTotal = rolls.reduce((sum, r) => sum + r, 0);
  const finalTotal = rawTotal + modifier;

  // Build breakdown string
  let breakdownStr = '';
  if (rolls.length > 0) {
    if (rolls.length === 1) {
      breakdownStr = `${rolls[0]}`;
    } else {
      breakdownStr = result.selectionMode
        ? `${result.selectionMode === 'highest' ? 'High' : 'Low'} ${rawTotal} [${rolls.join(', ')}]`
        : `${diceTotal} [${rolls.join(' + ')}]`;
    }
    if (modifier !== 0) {
      breakdownStr += modifier > 0 ? ` + ${modifier}` : ` - ${Math.abs(modifier)}`;
    }
  }

  // Position class
  const positionClass = `dice-popup-${position}`;

  // HUD color and glow - using player's HUD color
  const themeColor = hudColor || '#9b59b6';
  // Generate glow color (same color but with alpha)
  const glowColor = themeColor.startsWith('#') 
    ? `${themeColor}80` // Add 50% alpha
    : themeColor.replace(')', ', 0.5)').replace('rgb', 'rgba');
  
  // Detect critical hits and fumbles (for d20 rolls)
  const isD20Roll = rolls.length === 1 && rollLabel?.toLowerCase().includes('check') || 
                    rollLabel?.toLowerCase().includes('save') ||
                    rollLabel?.toLowerCase().includes('attack');
  const isCrit = isD20Roll && rolls[0] === 20;
  const isFumble = isD20Roll && rolls[0] === 1;

  return (
    <div 
      className={`dice-roll-popup ${positionClass} ${isExiting ? 'exiting' : ''} ${isTopCorner ? 'rotated' : ''}`}
      style={{ 
        '--popup-hud-color': themeColor,
        '--popup-hud-glow': glowColor,
        '--popup-duration': `${duration}ms`
      }}
      onClick={() => {
        setIsExiting(true);
        setTimeout(() => {
          setIsVisible(false);
          if (onClose) onClose();
        }, 300);
      }}
    >
      <div className="dice-popup-content">
        {/* Character Info */}
        <div className="dice-popup-character">
          {rollerToken && (
            <div className="dice-popup-token">
              <img 
                src={rollerToken} 
                alt={rollerName || 'Character'} 
                onError={(e) => {
                  e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                }}
              />
            </div>
          )}
          <div className="dice-popup-name">{rollerName || 'Unknown'}</div>
        </div>

        {/* Roll Result */}
        <div className="dice-popup-result">
          <div className="dice-popup-roll-type">{rollLabel || 'Roll'}</div>
          <div className={`dice-popup-total ${isCrit ? 'crit' : ''} ${isFumble ? 'fumble' : ''}`}>
            {finalTotal}
          </div>
          {breakdownStr && (
            <div className="dice-popup-breakdown">({breakdownStr})</div>
          )}
        </div>

        {/* Dice Icons */}
        <div className="dice-popup-dice">
          {rolls.map((roll, index) => (
            <div 
              key={index} 
              className={`dice-popup-die ${roll === 20 ? 'crit' : ''} ${roll === 1 ? 'fumble' : ''}`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {roll}
            </div>
          ))}
        </div>
        
        {/* Progress bar for auto-close */}
        <div className="dice-popup-progress">
          <div className="dice-popup-progress-bar" />
        </div>
      </div>
    </div>
  );
};

export default DiceRollPopup;
