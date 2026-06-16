/**
 * ActionResultPopup.jsx
 * Corner-aware popup component for displaying action results
 * Positions next to the initiating character's HUD corner
 * For dual-screen play: top HUDs get 180° rotation
 */

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext/index';
import './ActionResultPopup.css';

/**
 * Single popup instance positioned by HUD corner
 */
const PopupInstance = ({ 
  result, 
  hudCorner,
  onClose,
  uiScale = 1
}) => {
  // Determine if this popup should be rotated (for top HUDs)
  const isRotated = hudCorner === 'topLeft' || hudCorner === 'topRight';
  
  const {
    actorName,
    actorToken,
    targetName,
    targetToken,
    actionName,
    actionIcon,
    outcome,
    resultText,
    rolls,
    damage,
    damageType,
    duration = 4000
  } = result;

  // Auto-close timer
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  const outcomeClass = outcome === 'critical' ? 'critical' :
                       outcome === 'success' ? 'success' :
                       outcome === 'failure' ? 'failure' : 'neutral';

  // Build corner-specific class for positioning
  const cornerClass = hudCorner || 'center';

  // Build transform based on corner position and uiScale
  // CSS transforms vary by corner:
  // - bottomLeft/bottomRight: none
  // - topLeft/topRight: rotate(180deg)
  // - bottomCenter: translateX(-50%)
  // - topCenter: translateX(-50%) rotate(180deg)
  const getTransformStyle = () => {
    if (uiScale === 1) return undefined;
    
    const cornerClass = hudCorner || 'center';
    
    switch (cornerClass) {
      case 'bottomLeft':
      case 'bottomRight':
        return { transform: `scale(${uiScale})` };
      case 'topLeft':
      case 'topRight':
        return { transform: `rotate(180deg) scale(${uiScale})` };
      case 'bottomCenter':
        return { transform: `translateX(-50%) scale(${uiScale})` };
      case 'topCenter':
        return { transform: `translateX(-50%) rotate(180deg) scale(${uiScale})` };
      default:
        return { transform: `translateX(-50%) scale(${uiScale})` };
    }
  };

  const transformStyle = getTransformStyle();

  return (
    <div 
      className={`action-result-popup corner-${cornerClass} ${outcomeClass} ${isRotated ? 'rotated' : ''}`}
      onClick={onClose}
      style={transformStyle}
    >
      <div className="action-result-content">
        {/* Header with actor info */}
        <div className="action-result-header">
          <div className="action-actor">
            {actorToken && (
              <img 
                src={actorToken} 
                alt={actorName}
                className="action-actor-token"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            )}
            <span className="action-actor-name">{actorName}</span>
          </div>
          <div className="action-icon-container">
            <span className="action-icon">{actionIcon}</span>
          </div>
          {targetName && (
            <div className="action-target">
              {targetToken && (
                <img 
                  src={targetToken} 
                  alt={targetName}
                  className="action-target-token"
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              )}
              <span className="action-target-name">{targetName}</span>
            </div>
          )}
        </div>

        {/* Action name */}
        <div className="action-name-display">
          {actionName}
        </div>

        {/* Rolls display */}
        {rolls && rolls.length > 0 && (
          <div className="action-rolls">
            {rolls.map((roll, idx) => (
              <div key={idx} className={`action-roll ${roll.isCrit ? 'crit' : ''} ${roll.isFumble ? 'fumble' : ''}`}>
                <span className="roll-type">{formatRollType(roll.type)}</span>
                <span className="roll-dice">
                  [{roll.rolls?.join(', ') || '?'}]
                </span>
                {roll.modifier !== 0 && (
                  <span className="roll-modifier">
                    {roll.modifier > 0 ? '+' : ''}{roll.modifier}
                  </span>
                )}
                <span className="roll-equals">=</span>
                <span className={`roll-total ${roll.isCrit ? 'crit' : ''} ${roll.isFumble ? 'fumble' : ''}`}>
                  {roll.total}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Result text */}
        <div className={`action-result-text ${outcomeClass}`}>
          {resultText}
          {outcome === 'critical' && <span className="crit-indicator">💥</span>}
        </div>

        {/* Damage display */}
        {damage && damage > 0 && (
          <div className="action-damage">
            <span className="damage-value">{damage}</span>
            <span className="damage-type">{damageType || 'damage'}</span>
          </div>
        )}
      </div>

      {/* Progress bar for auto-close */}
      <div className="action-result-timer">
        <div 
          className="action-result-timer-fill"
          style={{ animationDuration: `${duration}ms` }}
        />
      </div>
    </div>
  );
};

/**
 * Format roll type for display
 */
function formatRollType(type) {
  switch (type) {
    case 'skill_check': return 'Check';
    case 'contest_actor': return 'Contest';
    case 'contest_target': return 'Opposed';
    case 'attack': return 'Attack';
    case 'damage': return 'Damage';
    default: return type;
  }
}

/**
 * Main ActionResultPopup component
 * Renders popup positioned next to the initiating HUD corner
 * Falls back to dual-screen (top + bottom) if no hudCorner specified
 */
const ActionResultPopup = ({ result, onClose }) => {
  const { state } = useGame();
  const uiScale = state?.settings?.uiScale ?? 1;

  if (!result) return null;

  // If hudCorner is specified, render a single popup next to that HUD
  if (result.hudCorner) {
    return createPortal(
      <PopupInstance
        result={result}
        hudCorner={result.hudCorner}
        onClose={onClose}
        uiScale={uiScale}
      />,
      document.body
    );
  }

  // Fallback: Dual-screen mode (both top and bottom popups)
  return createPortal(
    <>
      {/* Bottom popup (for active player) */}
      <PopupInstance
        result={result}
        hudCorner="bottomCenter"
        onClose={onClose}
        uiScale={uiScale}
      />
      
      {/* Top popup (180° rotated for opposite viewer) */}
      <PopupInstance
        result={result}
        hudCorner="topCenter"
        onClose={onClose}
        uiScale={uiScale}
      />
    </>,
    document.body
  );
};

export default ActionResultPopup;
