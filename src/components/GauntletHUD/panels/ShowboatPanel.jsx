/**
 * ShowboatPanel.jsx
 * Showboat selection popup for Gauntlet Mode
 * Allows players to choose a performance to engage the crowd
 * 
 * Supports 3D dice rolling when diceMode is 'digital' in HUD settings
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useGame } from '../../../context/GameContext';
import {
  getAvailableShowboatOptions,
  buildCombatContext,
  getCrowdFavorDescriptor,
  CROWD_FAVOR_THRESHOLDS,
  getModifierForCheck,
  resolveShowboat
} from '../../../systems/ShowboatSystem';
import './ShowboatPanel.css';

// Risk level colors and labels
const RISK_CONFIG = {
  low: { color: '#4ade80', label: 'Low Risk', icon: '🟢' },
  medium: { color: '#fbbf24', label: 'Medium Risk', icon: '🟡' },
  high: { color: '#ef4444', label: 'High Risk', icon: '🔴' }
};

const ShowboatPanel = ({
  character,
  onClose,
  onShowboat,
  hudSettings,
  corner
}) => {
  const { state, dispatch } = useGame();
  const [selectedOption, setSelectedOption] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [rollResult, setRollResult] = useState(null);
  const [pending3DDiceRoll, setPending3DDiceRoll] = useState(null);

  // Get HUD settings from props or state
  const effectiveHudSettings = hudSettings || state.gauntletHudSettings?.[corner] || { diceMode: 'auto' };
  const use3DDice = effectiveHudSettings.diceMode === 'digital';

  // Get current crowd favor
  const crowdFavorState = state.crowdFavor?.[character?.id];
  const currentFavor = crowdFavorState?.current || 25;
  const favorDescriptor = getCrowdFavorDescriptor(currentFavor);

  // Build combat context for contextual options
  const combatContext = buildCombatContext(state, character?.id);

  // Get available showboat options
  const availableOptions = character
    ? getAvailableShowboatOptions(character, combatContext)
    : [];

  // Separate options by type
  const universalOptions = availableOptions.filter(opt => !opt.isContextual && !opt.isClassSpecific);
  const contextualOptions = availableOptions.filter(opt => opt.isContextual);
  const classOptions = availableOptions.filter(opt => opt.isClassSpecific);

  // Check if bonus action is available
  const bonusActionUsed = state.turnState?.bonusActionUsed || false;
  const canShowboat = !bonusActionUsed;

  // Handle option selection
  const handleSelectOption = (option) => {
    if (!canShowboat) return;
    setSelectedOption(option);
  };

  // Handle 3D dice roll completion callback
  const handleDiceRollComplete = useCallback((result) => {
    if (!pending3DDiceRoll) return;

    const { option } = pending3DDiceRoll;
    const roll = result.total; // The raw d20 roll

    // Calculate the showboat result locally to know success/failure immediately
    const showboatResult = resolveShowboat(character, option, roll);
    const { success, favorChange } = showboatResult;

    // Resolve the showboat with the actual roll
    dispatch({
      type: 'RESOLVE_SHOWBOAT',
      payload: { rollResult: roll }
    });

    if (success) {
      dispatch({
        type: 'PROCESS_PERSONAL_MISSION_EVENT',
        payload: {
          characterId: character.id,
          event: { type: 'CROWD_PLEASE' }
        }
      });
    }

    setIsRolling(false);
    setPending3DDiceRoll(null);

    setRollResult({
      roll,
      success,
      favorChange
    });

    // Call callback if provided
    if (onShowboat) {
      onShowboat(option, roll);
    }

    // Close panel after showing result
    setTimeout(() => {
      onClose?.();
    }, 2000);
  }, [pending3DDiceRoll, dispatch, onShowboat, onClose, character]);

  // Handle showboat attempt
  const handleShowboat = () => {
    if (!selectedOption || !character || !canShowboat) return;

    setIsRolling(true);

    // Set up pending roll in state
    dispatch({
      type: 'SET_SHOWBOAT_PENDING_ROLL',
      payload: {
        option: selectedOption,
        characterId: character.id
      }
    });

    // Check if 3D dice is enabled
    if (use3DDice) {
      // Store pending roll info for when 3D dice completes
      setPending3DDiceRoll({
        option: selectedOption,
        characterId: character.id
      });

      // Get showboat modifier for display purposes
      const modifier = selectedOption.hiddenCheck ? getModifierForCheck(character, selectedOption.hiddenCheck) : 0;

      // Trigger 3D dice roll
      dispatch({
        type: 'SHOW_3D_DICE',
        payload: {
          notation: '1d20',
          autoRoll: true,
          position: corner || 'center',
          rollerId: character?.id || null,
          rollerName: character?.name || 'Unknown',
          rollerToken: character?.images?.token || character?.tokenPath || null,
          rollType: 'showboat',
          rollLabel: `Showboat: ${selectedOption.name}`,
          modifier: modifier,
          diceColor: effectiveHudSettings.diceColor || '#9b59b6',
          diceScale: effectiveHudSettings.diceScale || 6,
          showPopup: true,
          popupDuration: 3000,
          onComplete: handleDiceRollComplete
        }
      });
    } else {
      // Auto roll mode or manual - use instant Math.random()
      setTimeout(() => {
        const roll = Math.floor(Math.random() * 20) + 1;

        const showboatResult = resolveShowboat(character, selectedOption, roll);
        const { success, favorChange } = showboatResult;

        // Resolve the showboat
        dispatch({
          type: 'RESOLVE_SHOWBOAT',
          payload: { rollResult: roll }
        });

        if (success) {
          dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: character.id,
              event: { type: 'CROWD_PLEASE' }
            }
          });
        }

        setIsRolling(false);

        // Show result briefly then close
        setRollResult({
          roll,
          success,
          favorChange
        });

        // Call callback if provided
        if (onShowboat) {
          onShowboat(selectedOption, roll);
        }

        // Close panel after showing result
        setTimeout(() => {
          onClose?.();
        }, 2000);
      }, 500); // Shorter delay for auto mode
    }
  };

  // Get potential favor range display
  const getFavorRange = (option) => {
    const min = option.failFavor;
    const max = Math.ceil(option.successFavor * 1.2);

    if (min >= 0) {
      return `+${min} to +${max}`;
    } else {
      return `${min} to +${max}`;
    }
  };

  // Render option card
  const renderOptionCard = (option, index) => {
    const isSelected = selectedOption?.id === option.id;
    const riskConfig = RISK_CONFIG[option.risk] || RISK_CONFIG.medium;

    return (
      <div
        key={option.id || index}
        className={`showboat-option ${isSelected ? 'selected' : ''} ${!canShowboat ? 'disabled' : ''}`}
        onClick={() => handleSelectOption(option)}
      >
        <div className="showboat-option-header">
          <span className="showboat-option-icon">{option.icon}</span>
          <span className="showboat-option-name">{option.name}</span>
          {option.isContextual && <span className="showboat-badge contextual">✨ Special</span>}
          {option.isClassSpecific && <span className="showboat-badge class-specific">⭐ Class</span>}
        </div>

        <div className="showboat-option-description">{option.description}</div>

        <div className="showboat-option-flavor">{option.flavorText}</div>

        <div className="showboat-option-footer">
          <div className="showboat-risk" style={{ color: riskConfig.color }}>
            {riskConfig.icon} {riskConfig.label}
          </div>
          <div className="showboat-favor-range">
            Favor: {getFavorRange(option)}
          </div>
        </div>

        {isSelected && (
          <div className="showboat-selected-indicator">✓ Selected</div>
        )}
      </div>
    );
  };

  return (
    <div className="showboat-panel">
      {/* Header with Crowd Favor Display */}
      <div className="showboat-panel-header">
        <div className="showboat-title">
          <span className="showboat-title-icon">🎭</span>
          <span>Showboat for the Crowd</span>
        </div>

        <div className="crowd-favor-display">
          <div className="crowd-favor-bar">
            <div
              className="crowd-favor-fill"
              style={{
                width: `${currentFavor}%`,
                backgroundColor: favorDescriptor.color
              }}
            />
          </div>
          <div className="crowd-favor-info">
            <span className="crowd-favor-emoji">{favorDescriptor.emoji}</span>
            <span className="crowd-favor-label">{favorDescriptor.label}</span>
            <span className="crowd-favor-value">{currentFavor}/100</span>
          </div>
        </div>
      </div>

      {/* Bonus Action Status */}
      {!canShowboat && (
        <div className="showboat-warning">
          ⚠️ Bonus Action already used this turn!
        </div>
      )}

      {/* Rolling State */}
      {isRolling && (
        <div className="showboat-rolling">
          <div className="showboat-rolling-dice">🎲</div>
          <div className="showboat-rolling-text">Rolling for {selectedOption?.name}...</div>
        </div>
      )}

      {/* Result Display */}
      {rollResult && !isRolling && (
        <div className={`showboat-result ${rollResult.success ? 'success' : 'failure'}`}>
          <div className="showboat-result-roll">🎲 Rolled: {rollResult.roll}</div>
          <div className="showboat-result-outcome">
            {rollResult.success ? '✓ Success!' : '✗ Failed!'}
          </div>
          <div className="showboat-result-favor">
            Favor: {rollResult.favorChange > 0 ? '+' : ''}{rollResult.favorChange}
          </div>
        </div>
      )}

      {/* Options List */}
      {!isRolling && !rollResult && (
        <div className="showboat-options-container">
          {/* Contextual Options (highlighted) */}
          {contextualOptions.length > 0 && (
            <div className="showboat-section contextual">
              <div className="showboat-section-title">
                <span>✨ Special Opportunities</span>
                <span className="showboat-section-hint">Based on recent combat</span>
              </div>
              <div className="showboat-options-list">
                {contextualOptions.map((opt, i) => renderOptionCard(opt, `ctx-${i}`))}
              </div>
            </div>
          )}

          {/* Class-Specific Option */}
          {classOptions.length > 0 && (
            <div className="showboat-section class-specific">
              <div className="showboat-section-title">
                <span>⭐ {character?.class || 'Class'} Signature</span>
              </div>
              <div className="showboat-options-list">
                {classOptions.map((opt, i) => renderOptionCard(opt, `class-${i}`))}
              </div>
            </div>
          )}

          {/* Universal Options */}
          <div className="showboat-section universal">
            <div className="showboat-section-title">
              <span>🎭 Performance Options</span>
            </div>
            <div className="showboat-options-grid">
              {universalOptions.map((opt, i) => renderOptionCard(opt, `uni-${i}`))}
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="showboat-actions">
        <button
          className="showboat-cancel-btn"
          onClick={onClose}
        >
          Cancel
        </button>

        <button
          className={`showboat-confirm-btn ${!selectedOption || !canShowboat ? 'disabled' : ''}`}
          onClick={handleShowboat}
          disabled={!selectedOption || !canShowboat || isRolling}
        >
          {isRolling ? 'Rolling...' : '🎲 Perform!'}
        </button>
      </div>

      {/* Info Footer */}
      <div className="showboat-info-footer">
        <div className="showboat-info-note">
          💡 The skill check used is hidden until after you roll!
        </div>
        <div className="showboat-cost">
          Cost: <span className="cost-badge">Bonus Action</span>
        </div>
      </div>
    </div>
  );
};

export default ShowboatPanel;
