/**
 * ActionConfirmationPopup.jsx
 * Confirmation popup for targeted actions (attacks, spells, etc.)
 * Appears after selecting a target, with 5-second timer
 * Enhanced with Rogue Sneak Attack detection
 */

import React, { useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  canUseSneakAttack, 
  getSneakAttackFormula, 
  isWeaponSneakAttackEligible,
  getAvailableCunningStrikeEffects,
  getCunningStrikeDC
} from '../../../utils/rogueUtils.js';
import './ActionConfirmationPopup.css';

const ACTION_TIMEOUT_MS = 5000; // 5 seconds

const ActionConfirmationPopup = ({
  pendingAction,
  onConfirm,
  onCancel,
  isRotated = false,
  corner = 'bottomLeft',
  uiScale = 1,
  // Rogue-specific props
  attacker = null,
  target = null,
  turnState = {},
  allAllies = [],
  hasAdvantage = false,
  hasDisadvantage = false
}) => {
  const [timeRemaining, setTimeRemaining] = useState(ACTION_TIMEOUT_MS);
  const lastActionIdRef = React.useRef(null);
  const startTimeRef = React.useRef(null);
  const intervalRef = React.useRef(null);
  const onCancelRef = React.useRef(onCancel);
  
  // Keep onCancel ref updated
  onCancelRef.current = onCancel;
  
  // Create a stable identifier for the action (use timestamp if available, otherwise create from key props)
  const actionId = pendingAction 
    ? (pendingAction.timestamp || `${pendingAction.type}-${pendingAction.targetName}-${pendingAction.actionName}`)
    : null;
  
  useEffect(() => {
    // Clean up any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (!pendingAction) {
      setTimeRemaining(ACTION_TIMEOUT_MS);
      lastActionIdRef.current = null;
      return;
    }
    
    // Only reset timer if this is a new action (different identifier)
    const isNewAction = actionId !== lastActionIdRef.current;
    
    if (isNewAction) {
      lastActionIdRef.current = actionId;
      startTimeRef.current = Date.now();
      setTimeRemaining(ACTION_TIMEOUT_MS);
    }
    
    // Always start the interval to keep timer running
    intervalRef.current = setInterval(() => {
      if (!startTimeRef.current) {
        startTimeRef.current = Date.now();
      }
      const elapsed = Date.now() - startTimeRef.current;
      const remaining = Math.max(0, ACTION_TIMEOUT_MS - elapsed);
      setTimeRemaining(remaining);
      
      if (remaining <= 0) {
        // Time's up - cancel the action
        console.log('[Action Timeout] 5 seconds expired, cancelling action');
        onCancelRef.current();
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    }, 100); // Update every 100ms for smooth countdown
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [actionId, pendingAction]);
  
  if (!pendingAction) return null;
  
  const {
    type,
    actionData,
    actorName,
    actorToken,
    targetName,
    targetToken,
    isFriendlyFire,
    actionIcon,
    actionName,
    damage,
    damageType,
    range,
    spellLevel
  } = pendingAction;
  
  // ========== ROGUE SNEAK ATTACK DETECTION ==========
  const sneakAttackInfo = useMemo(() => {
    // Only check for weapon attacks
    if (type !== 'WEAPON_ATTACK') {
      return { eligible: false, reason: null };
    }
    
    // Check if attacker is a Rogue
    const isRogue = attacker?.class === 'Rogue' ||
                    attacker?.characterClass === 'Rogue' ||
                    attacker?.classes?.some(c => c.name === 'Rogue' || c.class === 'Rogue');
    if (!isRogue) {
      return { eligible: false, reason: null };
    }
    
    // Check weapon eligibility (finesse or ranged)
    const weapon = actionData?.weapon || actionData;
    const weaponEligible = weapon ? isWeaponSneakAttackEligible(weapon) : false;
    
    // Check if ally is within 5ft of target (for Sneak Attack without advantage)
    const targetGridX = target?.gridX;
    const targetGridY = target?.gridY;
    let allyNearTarget = false;
    
    if (targetGridX !== undefined && targetGridY !== undefined && allAllies.length > 0) {
      allyNearTarget = allAllies.some(ally => {
        if (ally.id === attacker?.id) return false; // Skip self
        if (ally.gridX === undefined || ally.gridY === undefined) return false;
        const dx = Math.abs(ally.gridX - targetGridX);
        const dy = Math.abs(ally.gridY - targetGridY);
        // Within 5ft = adjacent (including diagonal)
        return Math.max(dx, dy) <= 1;
      });
    }
    
    const sneakAttackCheck = canUseSneakAttack({
      hasAdvantage: hasAdvantage || turnState?.steadyAimActive,
      hasDisadvantage: hasDisadvantage,
      allyNearTarget: allyNearTarget,
      isFinesseOrRanged: weaponEligible,
      usedThisTurn: turnState?.sneakAttackUsed || false
    });
    
    const rogueLevel = attacker?.level || 1;
    const formula = getSneakAttackFormula(rogueLevel);
    const cunningStrikeAvailable = rogueLevel >= 5;
    const cunningStrikeDC = cunningStrikeAvailable ? getCunningStrikeDC(attacker) : 0;
    const cunningStrikeEffects = cunningStrikeAvailable ? getAvailableCunningStrikeEffects(rogueLevel) : [];
    
    return {
      eligible: sneakAttackCheck.canUse,
      reason: sneakAttackCheck.reason,
      formula: formula,
      rogueLevel: rogueLevel,
      hasAdvantage: hasAdvantage || turnState?.steadyAimActive,
      allyNearTarget: allyNearTarget,
      cunningStrikeAvailable,
      cunningStrikeDC,
      cunningStrikeEffects
    };
  }, [attacker, target, actionData, type, turnState, allAllies, hasAdvantage, hasDisadvantage]);
  
  // Get timeout progress percentage (for visual countdown)
  const getTimeoutProgress = () => {
    return (timeRemaining / ACTION_TIMEOUT_MS) * 100;
  };
  
  // Determine position based on corner
  const positionClass = corner.includes('top') ? 'position-bottom' : 'position-top';
  const horizontalClass = corner.includes('Left') ? 'align-left' : 'align-right';
  
  const popupClasses = [
    'action-confirm-popup',
    positionClass,
    horizontalClass,
    isRotated ? 'rotated' : '',
    isFriendlyFire ? 'friendly-fire-warning' : ''
  ].filter(Boolean).join(' ');
  
  // Get action type display
  const getActionTypeLabel = () => {
    switch (type) {
      case 'WEAPON_ATTACK':
      case 'UNARMED_STRIKE':
        return 'Attack';
      case 'CAST_SPELL':
        return spellLevel > 0 ? `Cast (Level ${spellLevel})` : 'Cast';
      case 'CAST_CANTRIP':
        return 'Cast Cantrip';
      case 'GRAPPLE':
        return 'Grapple';
      case 'SHOVE':
        return 'Shove';
      default:
        return 'Use Action';
    }
  };
  
  // Apply UI scale via CSS custom property
  const popupStyle = {
    '--popup-scale': uiScale
  };
  
  return createPortal(
    <div className={popupClasses} style={popupStyle}>
      <div className="action-confirm-content">
        {/* Friendly Fire Warning Banner */}
        {isFriendlyFire && (
          <div className="friendly-fire-banner">
            ⚠️ WARNING: TARGETING ALLY! ⚠️
          </div>
        )}
        
        {/* Header with actor and action */}
        <div className="action-confirm-header">
          {actorToken && (
            <img 
              src={actorToken} 
              alt={actorName}
              className="action-confirm-actor-token"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
          <div className="action-confirm-title">
            <span className="action-confirm-action-type">{getActionTypeLabel()}</span>
            <span className="action-confirm-action-name">
              {actionIcon && <span className="action-icon">{actionIcon}</span>}
              {actionName || actionData?.name || 'Action'}
            </span>
          </div>
        </div>
        
        {/* Target info */}
        <div className={`action-confirm-target ${isFriendlyFire ? 'is-ally' : ''}`}>
          <span className="action-confirm-arrow">→</span>
          {targetToken && (
            <img 
              src={targetToken} 
              alt={targetName}
              className="action-confirm-target-token"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
          <span className="action-confirm-target-name">{targetName || 'Target'}</span>
          {isFriendlyFire && <span className="ally-badge">ALLY</span>}
        </div>
        
        {/* Action details */}
        <div className="action-confirm-details">
          {damage && (
            <span className="action-detail">
              <span className="detail-label">Damage:</span>
              <span className="detail-value">{damage} {damageType}</span>
            </span>
          )}
          {range && (
            <span className="action-detail">
              <span className="detail-label">Range:</span>
              <span className="detail-value">{range}</span>
            </span>
          )}
        </div>
        
        {/* Rogue Sneak Attack Indicator */}
        {sneakAttackInfo.eligible && (
          <div className="sneak-attack-indicator available">
            <div className="sneak-attack-header">
              <span className="sneak-attack-icon">🗡️</span>
              <span className="sneak-attack-label">Sneak Attack!</span>
              <span className="sneak-attack-dice">{sneakAttackInfo.formula}</span>
            </div>
            <div className="sneak-attack-reason">
              {sneakAttackInfo.hasAdvantage ? '✓ Has Advantage' : '✓ Ally within 5ft'}
            </div>
            {sneakAttackInfo.cunningStrikeAvailable && (
              <div className="cunning-strike-hint">
                💡 Cunning Strike available (DC {sneakAttackInfo.cunningStrikeDC})
              </div>
            )}
          </div>
        )}
        
        {/* Sneak Attack not eligible - show reason */}
        {sneakAttackInfo.reason && !sneakAttackInfo.eligible && (attacker?.class === 'Rogue' || attacker?.characterClass === 'Rogue') && (
          <div className="sneak-attack-indicator unavailable">
            <span className="sneak-attack-icon">🗡️</span>
            <span className="sneak-attack-unavailable">{sneakAttackInfo.reason}</span>
          </div>
        )}
        
        {/* Timer display */}
        <div className="action-confirm-timer">
          <span className="timer-value">{Math.ceil(timeRemaining / 1000)}s</span>
        </div>
        
        {/* Timeout Progress Bar */}
        <div className="action-timeout-bar">
          <div 
            className={`action-timeout-fill ${isFriendlyFire ? 'warning' : ''}`}
            style={{ width: `${getTimeoutProgress()}%` }}
          />
        </div>
        
        {/* Buttons */}
        <div className="action-confirm-buttons">
          <button
            className={`action-confirm-btn confirm ${isFriendlyFire ? 'warning' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onConfirm();
            }}
            title="Confirm Action"
          >
            ✓ {isFriendlyFire ? 'Confirm (Ally!)' : 'Confirm'}
          </button>
          <button
            className="action-confirm-btn cancel"
            onClick={(e) => {
              e.stopPropagation();
              onCancel();
            }}
            title="Cancel Action"
          >
            ✕ Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ActionConfirmationPopup;
