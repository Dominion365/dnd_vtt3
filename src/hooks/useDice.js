import { useState, useCallback } from 'react';
import { useGame } from '../context/GameContext';
import { rollDice, getSkillDiceNotation, formatRollResult, checkSuccess } from '../utils/dice';
import sfxManager from '../utils/sfxManager';
import { useNotifications } from '../context/NotificationContext';

/**
 * Get character-specific dice settings
 */
const getCharacterDiceSettings = (character) => {
  if (!character?.settings?.dice) {
    return {
      autoRoll: false,
      notifications: true,
      advantageToggle: true,
      showResults: true,
      critNotifications: true
    };
  }

  return {
    autoRoll: character.settings.dice.autoRoll || false,
    notifications: character.settings.dice.notifications !== false,
    advantageToggle: character.settings.dice.advantageToggle !== false,
    showResults: character.settings.dice.showResults !== false,
    critNotifications: character.settings.dice.critNotifications !== false
  };
};

/**
 * Hook for managing dice rolls in the game
 * Provides functions for rolling dice, skill checks, and managing results
 * Supports both 2D (static) and 3D (physics-based) dice rolling
 *
 * NOW USES GLOBAL DICE STATE: When 3D dice are enabled, dispatches to global
 * DiceBox in App.jsx instead of creating local instances
 */
export const useDice = () => {
  const { state, dispatch } = useGame();
  const notifications = useNotifications();
  const [currentRoll, setCurrentRoll] = useState(null);
  const [rollHistory, setRollHistory] = useState([]);
  const [isRolling, setIsRolling] = useState(false);

  /**
   * Trigger 3D dice roll - NOW USES GLOBAL STATE
   * Dispatches to global DiceBox in App.jsx
   */
  const trigger3DDiceRoll = useCallback((notation, options = {}) => {
    // Support legacy signature (notation, onComplete) if options is a function
    const onComplete = typeof options === 'function' ? options : options.onComplete;
    const { rollLabel, modifier, diceColor, rollType } = typeof options === 'object' ? options : {};

    // Dispatch to global dice state
    dispatch({
      type: 'SHOW_3D_DICE',
      payload: {
        notation,
        autoRoll: true,
        position: 'center',
        showPopup: true,
        rollLabel,
        modifier,
        diceColor,
        rollType,
        onComplete: (result) => {
          // Update local state
          const enrichedResult = { ...result, total: result.total + (modifier || 0) }; // Ensure total includes modifier if needed
          setCurrentRoll(enrichedResult);
          setRollHistory(prev => [...prev, enrichedResult]);
          setIsRolling(false);

          // Call custom callback if provided
          if (onComplete) {
            onComplete(enrichedResult);
          }
        }
      }
    });

    setIsRolling(true);
  }, [dispatch]);

  /**
   * Roll dice with a given notation
   * Automatically uses 3D dice if enabled in settings
   */
  const performRoll = useCallback((notation, diceSettings, options = {}) => {
    // If 3D dice are enabled, route to 3D dice system
    if (state.settings.use3DDice) {
      return new Promise((resolve) => {
        trigger3DDiceRoll(notation, {
          ...options,
          onComplete: resolve
        });
      });
    }

    // Otherwise, use 2D dice (static calculation)
    setIsRolling(true);
    sfxManager.playDice(notation);
    const result = rollDice(notation);

    // Apply dice settings
    const enrichedResult = {
      ...result,
      showResults: diceSettings.showResults,
      critNotifications: diceSettings.critNotifications,
      advantageQuickToggle: diceSettings.advantageToggle
    };

    setCurrentRoll(enrichedResult);
    setRollHistory(prev => [...prev, enrichedResult]);
    setIsRolling(false);

    // Show critical hit/miss notifications if enabled
    if (diceSettings.critNotifications) {
      if (result.naturalRoll === 20) {
        notifications.notify('critical-hit', 'Critical Hit!', { duration: 3000 });
      } else if (result.naturalRoll === 1) {
        notifications.notify('critical-miss', 'Critical Miss!', { duration: 3000 });
      }
    }

    return enrichedResult;
  }, [state.settings.use3DDice, trigger3DDiceRoll, dispatch]);

  /**
   * Roll dice with a given notation
   * Automatically uses 3D dice if enabled in settings
   */
  const roll = useCallback((notation, options = {}) => {
    const character = options.character;
    const advantage = options.advantage || 'normal';
    const characterSettings = getCharacterDiceSettings(character);

    // Modify notation for advantage/disadvantage
    let modifiedNotation = notation;
    if (advantage === 'advantage') {
      modifiedNotation = `2d20kh1${notation.replace('1d20', '')}`;
    } else if (advantage === 'disadvantage') {
      modifiedNotation = `2d20kl1${notation.replace('1d20', '')}`;
    }

    // If auto-roll is disabled and not explicitly requested, show confirmation
    if (!characterSettings.autoRoll && !options.forceRoll) {
      return new Promise((resolve) => {
        dispatch({
          type: 'SHOW_ROLL_CONFIRMATION',
          payload: {
            notation: modifiedNotation,
            onConfirm: () => {
              resolve(performRoll(modifiedNotation, characterSettings, options));
            },
            onCancel: () => {
              resolve(null);
            }
          }
        });
      });
    }

    return performRoll(modifiedNotation, characterSettings, options);
  }, [dispatch, performRoll]);



  /**
   * Perform a skill check for a character
   */
  const skillCheck = useCallback((character, skillName, targetNumber = null, options = {}) => {
    const notation = getSkillDiceNotation(character, skillName);
    const advantage = options.advantage || 'normal';

    // Modify notation for advantage/disadvantage
    let modifiedNotation = notation;
    if (advantage === 'advantage') {
      modifiedNotation = `2d20kh1${notation.replace('1d20', '')}`;
    } else if (advantage === 'disadvantage') {
      modifiedNotation = `2d20kl1${notation.replace('1d20', '')}`;
    }

    const characterSettings = getCharacterDiceSettings(character);

    // Use the roll function with character settings and advantage
    const rollResult = roll(modifiedNotation, { ...options, character, advantage });

    // If roll is async (confirmation dialog), handle result
    if (rollResult && typeof rollResult.then === 'function') {
      return rollResult.then(result => {
        if (!result) return null;

        const enrichedResult = {
          ...result,
          skillName,
          targetNumber,
          success: targetNumber ? checkSuccess(result, targetNumber) : null,
          character: character.role
        };

        setCurrentRoll(enrichedResult);
        setRollHistory(prev => [...prev, enrichedResult]);

        return enrichedResult;
      });
    }

    // Handle synchronous result
    if (rollResult) {
      const enrichedResult = {
        ...rollResult,
        skillName,
        targetNumber,
        success: targetNumber ? checkSuccess(rollResult, targetNumber) : null,
        character: character.role
      };

      setCurrentRoll(enrichedResult);
      setRollHistory(prev => [...prev, enrichedResult]);

      return enrichedResult;
    }

    return null;
  }, [roll]);

  /**
   * Roll for initiative (2d12 + agility modifier)
   */
  const initiativeRoll = useCallback((character) => {
    const agilityNotation = getSkillDiceNotation(character, 'agility');
    sfxManager.playDice(agilityNotation);
    const result = rollDice(agilityNotation);

    return {
      ...result,
      character: character.role,
      characterId: character.id
    };
  }, []);

  /**
   * Clear current roll
   */
  const clearRoll = useCallback(() => {
    setCurrentRoll(null);
  }, []);

  /**
   * Clear roll history
   */
  const clearHistory = useCallback(() => {
    setRollHistory([]);
  }, []);

  /**
   * Get formatted string of last roll
   */
  const getLastRollFormatted = useCallback(() => {
    if (!currentRoll) return '';
    return formatRollResult(currentRoll);
  }, [currentRoll]);


  /**
   * Handle 3D dice roll completion (legacy support)
   */
  const handle3DRollComplete = useCallback((result) => {
    setIsRolling(false);
    setCurrentRoll(result);
    setRollHistory(prev => [...prev, result]);
  }, []);

  /**
   * Close 3D dice display
   */
  const close3DDice = useCallback(() => {
    dispatch({ type: 'HIDE_3D_DICE' });
    setIsRolling(false);
  }, [dispatch]);

  return {
    currentRoll,
    rollHistory,
    isRolling,
    roll,
    skillCheck,
    initiativeRoll,
    clearRoll,
    clearHistory,
    getLastRollFormatted,
    // 3D dice methods - now use global state
    show3DDice: state.diceState.active,
    diceNotation: state.diceState.notation,
    trigger3DDiceRoll,
    handle3DRollComplete,
    close3DDice
  };
};
