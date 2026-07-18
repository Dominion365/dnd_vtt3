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
import DiceSVG from './DiceSVG';
import { useGame } from '../../../context/GameContext';

const ActionResultPopup = ({
  result,
  onDismiss,
  duration: durationProp = 8000,
  requireConfirmation: requireConfirmationProp = true, // Require manual confirmation to close
  uiScale = 1,
  popupTransparency = 0 // 0 = fully opaque, 1 = fully transparent
}) => {
  const { dispatch } = useGame();

  // For turn announcements (monster action preview), use 3 second timer with confirmation button
  const isTurnAnnouncement = result?.isTurnAnnouncement === true;
  // For AI actions (monster moves, attacks), use longer timer for readability
  const isAIAction = result?.isAIAction === true;
  // Pre-attack announcements are brief (1.5s), attack results need more time (4s)
  const isPreAttackAnnouncement = result?.isPreAttackAnnouncement === true;
  const duration = result?.duration || (isTurnAnnouncement ? 3000 : (isPreAttackAnnouncement ? 1500 : (isAIAction ? 4000 : durationProp)));

  // Support both singular and plural spelling for robustness
  const requireConfirmation = result?.requireConfirmation !== undefined
    ? result.requireConfirmation
    : (result?.requiresConfirmation !== undefined
      ? result.requiresConfirmation
      : (isAIAction ? false : requireConfirmationProp));

  const [isVisible, setIsVisible] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const [dispatchTriggered, setDispatchTriggered] = useState(false); // Safety flag
  const [timeRemaining, setTimeRemaining] = useState(duration);
  const lastTimestampRef = React.useRef(null);
  const startTimeRef = React.useRef(null);
  // Use ref for onDismiss to avoid dependency issues causing timer restarts
  const onDismissRef = React.useRef(onDismiss);
  onDismissRef.current = onDismiss;

  // Use timestamp to detect truly new results (not just re-renders)
  const resultTimestamp = result?.timestamp;

  // Use ref for result to avoid dependency issues causing timer restarts
  const resultRef = React.useRef(result);
  resultRef.current = result;

  // Store intervalId in ref so cleanup doesn't kill it when we bail out early
  const intervalIdRef = React.useRef(null);

  // Track if timer was started for this timestamp
  const timerStartedForTimestampRef = React.useRef(null);

  useEffect(() => {
    if (!resultRef.current) return;

    // Check if we need to start a timer
    const needsNewTimer = resultTimestamp !== lastTimestampRef.current;
    const needsRestartAfterUnmount = resultTimestamp === lastTimestampRef.current &&
      resultTimestamp === timerStartedForTimestampRef.current &&
      intervalIdRef.current === null;

    if (!needsNewTimer && !needsRestartAfterUnmount) return;

    // Clear any existing interval before starting a new one
    if (intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }

    lastTimestampRef.current = resultTimestamp;
    timerStartedForTimestampRef.current = resultTimestamp;
    startTimeRef.current = Date.now();

    // Reset state for new result
    setTimeRemaining(duration);
    setIsExiting(false);
    setIsVisible(true);
    setDispatchTriggered(false);

    // Countdown interval for visual feedback
    intervalIdRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const remaining = Math.max(0, duration - elapsed);
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        setIsExiting(true);
        if (intervalIdRef.current) {
          clearInterval(intervalIdRef.current);
          intervalIdRef.current = null;
        }

        setTimeout(() => {
          const currentResult = resultRef.current;

          // Dispatch action before setting visibility to false
          if (currentResult?.onTimeout) {
            dispatch({ type: currentResult.onTimeout });
          } else {
            if (onDismissRef.current) onDismissRef.current();
          }
          setIsVisible(false);
        }, 500);
      }
    }, 100);

    // Cleanup on unmount
    return () => {
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
    };
  }, [resultTimestamp, duration, dispatch]);

  // Handle manual dismiss
  const handleConfirm = () => {
    if (dispatchTriggered) return;
    setDispatchTriggered(true);

    console.log('[ActionResultPopup] Manual confirmation triggered');
    setIsExiting(true);

    setTimeout(() => {
      setIsVisible(false);
      // Dispatch onConfirm action if specified
      if (result?.onConfirm) {
        console.log('[ActionResultPopup] Dispatching onConfirm:', result.onConfirm);
        dispatch({ type: result.onConfirm });
      } else {
        // No onConfirm action, use standard onDismiss callback
        if (onDismissRef.current) onDismissRef.current();
      }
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
    // Support either name in destructuring as well
    requireConfirmation: requireConfirmationVal,
    requiresConfirmation: requiresConfirmationVal,
    // Actor HUD position for positioning the popup
    actorHudCorner, // 'topLeft', 'topRight', 'bottomLeft', 'bottomRight', or null for both
    displayBothSides = false,
    // Saving throw data
    isSavingThrowSpell,
    saveType,
    saveRoll,
    saveMod,
    saveTotal,
    savePassed,
    saveDC,
    // Advantage/Disadvantage display
    hasAdvantage,
    hasDisadvantage,
    advantageCancelled,
    roll1,
    roll2,
    targetResults = []
  } = result;
  const hasTargetResults = targetResults.length > 0;

  // Determine which popup(s) to show based on actor's HUD corner
  const isTopHud = actorHudCorner === 'topLeft' || actorHudCorner === 'topRight';
  const isBottomHud = actorHudCorner === 'bottomLeft' || actorHudCorner === 'bottomRight';
  const isLeftSide = actorHudCorner === 'topLeft' || actorHudCorner === 'bottomLeft';
  const isRightSide = actorHudCorner === 'topRight' || actorHudCorner === 'bottomRight';
  const showBothSides = displayBothSides || !actorHudCorner;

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
      {targetName && !hasTargetResults && (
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

      {hasTargetResults && (
        <div className="action-result-target-list">
          {targetResults.map((targetResult, index) => {
            const targetSucceeded = targetResult.success !== false;
            const damageRolls = targetResult.damageRolls || [];
            const damageModifier = targetResult.damageModifier || 0;
            return (
              <div
                key={targetResult.targetId || `${targetResult.targetName}-${index}`}
                className={`action-result-target-row ${targetSucceeded ? 'hit' : 'miss'} ${targetResult.isFriendlyFire ? 'friendly-fire' : ''}`}
              >
                <div className="target-result-identity">
                  {targetResult.targetToken && (
                    <img
                      src={targetResult.targetToken}
                      alt=""
                      className="target-result-token"
                      onError={(event) => { event.currentTarget.style.display = 'none'; }}
                    />
                  )}
                  <span className="target-result-name">{targetResult.targetName || 'Target'}</span>
                  {targetResult.isFriendlyFire && <span className="target-result-ally">ALLY</span>}
                </div>

                <div className="target-result-rolls">
                  {targetResult.roll !== undefined ? (
                    <span className="target-result-attack">
                      {targetResult.roll}{targetResult.modifier ? ` ${targetResult.modifier > 0 ? '+' : '-'} ${Math.abs(targetResult.modifier)}` : ''}
                      {targetResult.total !== undefined ? ` = ${targetResult.total}` : ''}
                    </span>
                  ) : (
                    <span className="target-result-outcome">
                      {targetResult.autoHit
                        ? 'AUTO-HIT'
                        : targetResult.savePassed !== undefined
                          ? targetResult.savePassed ? 'SAVED' : 'FAILED SAVE'
                          : targetSucceeded ? 'HIT' : 'MISS'}
                    </span>
                  )}

                  {targetResult.damage !== undefined && (
                    <span className="target-result-damage">
                      {damageRolls.length > 0 && <span className="target-result-faces">[{damageRolls.join(', ')}]</span>}
                      {damageModifier !== 0 && <span>{damageModifier > 0 ? ` + ${damageModifier}` : ` - ${Math.abs(damageModifier)}`}</span>}
                      <strong>= {targetResult.damage}</strong>
                      <span>{targetResult.damageType || 'damage'}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Roll Result (Attack Rolls) */}
      {roll !== undefined && (
        <div className={`action-result-roll ${isCrit ? 'crit' : ''} ${isFumble ? 'fumble' : ''}`}>
          {/* Advantage/Disadvantage indicator - only show if we have actual content */}
          {hasAdvantage === true && (
            <span className="roll-adv-indicator advantage">▲ ADV</span>
          )}
          {hasDisadvantage === true && (
            <span className="roll-adv-indicator disadvantage">▼ DIS</span>
          )}
          {advantageCancelled === true && (
            <span className="roll-adv-indicator cancelled">◆ CANCELLED</span>
          )}

          {/* D20 SVG with gold styling and number overlay */}
          <DiceSVG
            value={roll}
            size={33}
            className={isCrit ? 'crit' : isFumble ? 'fumble' : ''}
          />

          {/* Show both dice when advantage/disadvantage - check for actual numbers */}
          {typeof roll1 === 'number' && typeof roll2 === 'number' && (
            <span className="roll-dual-dice">
              <span className={`roll-die ${roll === roll1 ? 'chosen' : 'discarded'}`}>{roll1}</span>
              <span className="roll-separator">/</span>
              <span className={`roll-die ${roll === roll2 ? 'chosen' : 'discarded'}`}>{roll2}</span>
            </span>
          )}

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
            {/* D20 SVG with gold styling and number overlay for saving throws */}
            <DiceSVG
              value={saveRoll}
              size={29}
              className={savePassed ? 'save-passed' : 'save-failed'}
            />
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
      {damage !== undefined && !hasTargetResults && (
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

      {/* Timer and Confirmation Section - show for all popups */}
      <div className="action-result-confirm-section">
        <div className="action-result-timer">
          <div
            key={resultTimestamp}
            className="action-result-timer-bar"
            style={{ '--timer-duration': `${duration / 1000}s` }}
          />
        </div>
        {requireConfirmation ? (
          <button
            className="action-result-confirm-btn"
            onClick={handleConfirm}
          >
            ✓ OK ({Math.ceil(timeRemaining / 1000)}s)
          </button>
        ) : (
          <div className="action-result-countdown">
            {Math.ceil(timeRemaining / 1000)}s
          </div>
        )}
      </div>
    </div>
  );

  // Apply UI scale and transparency via CSS custom properties
  const popupStyle = {
    '--popup-scale': uiScale,
    opacity: 1 - popupTransparency
  };

  // Determine CSS classes for horizontal positioning
  const getHorizontalClass = () => {
    if (showBothSides) return 'centered';
    if (isLeftSide) return 'left-side';
    if (isRightSide) return 'right-side';
    return 'centered';
  };

  // Render popups based on actor's HUD position
  return createPortal(
    <>
      {/* Bottom Popup (normal orientation) - show if bottom HUD or both */}
      {(showBothSides || isBottomHud) && (
        <div className={`action-result-popup bottom ${getHorizontalClass()} ${isExiting ? 'exiting' : 'entering'}`} style={popupStyle}>
          {renderContent(false)}
        </div>
      )}

      {/* Top Popup (rotated 180°) - show if top HUD or both */}
      {(showBothSides || isTopHud) && (
        <div className={`action-result-popup top ${getHorizontalClass()} ${isExiting ? 'exiting' : 'entering'}`} style={popupStyle}>
          {renderContent(true)}
        </div>
      )}
    </>,
    document.body
  );
};

export default ActionResultPopup;
