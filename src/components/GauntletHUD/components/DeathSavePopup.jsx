import React, { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../../context/GameContext';
import { useGauntletOptional } from '../../../context/GauntletContext';
import './DeathSavePopup.css';

const DeathSavePopup = ({ characterId, onResult }) => {
  const { state, dispatch } = useGame();
  const gauntlet = useGauntletOptional();
  const [isRolling, setIsRolling] = useState(false);
  const [animatingPip, setAnimatingPip] = useState(null); // { type: 'success'|'failure', index: number }
  const [isShaking, setIsShaking] = useState(false);
  const [isClosing, setIsClosing] = useState(false); // Keep popup open during final animation

  // Find the character
  const character = state.characters.find(c => c.id === characterId) ||
    state.turnOrder.find(t => t.id === characterId) ||
    (state.playerCharacters?.get?.(characterId));

  // Get current death saves
  const deathSaves = character?.deathSaves || { successes: 0, failures: 0 };

  // Find which HUD corner this character belongs to
  let hudCorner = null;
  if (state.gauntletHudSettings) {
    for (const [corner, settings] of Object.entries(state.gauntletHudSettings)) {
      if (settings?.assignedCharacterId === characterId) {
        hudCorner = corner;
        break;
      }
    }
  }

  // Fallback if not found assigned
  if (!hudCorner && characterId && state.playerCharacters?.get(characterId)?.hudCorner) {
    hudCorner = state.playerCharacters.get(characterId).hudCorner;
  }
  if (!hudCorner) hudCorner = 'bottomLeft'; // Safe default

  // Check if 3D dice should be used
  const hudSettings = hudCorner ? state.gauntletHudSettings?.[hudCorner] : null;
  const use3DDice = hudSettings?.diceMode === 'digital' || state.settings?.use3DDice;

  // Get HUD theme color for dice
  const hudThemeColors = {
    topLeft: '#FF6B6B',
    topRight: '#4ECDC4',
    bottomLeft: '#45B7D1',
    bottomRight: '#96CEB4'
  };
  const diceColor = hudThemeColors[hudCorner] || '#2c3e50';

  // Get death save modifier
  const deathSaveMod = character?.deathSaveModifier || 0;
  const hasStrongholdAdvantage = Boolean(character?.strongholdCombat?.deathSaveAdvantage);

  const processDeathSaveResult = useCallback((d20Roll) => {
    gauntlet?.recordRestRecoveryFlag?.(characterId, 'madeDeathSaves');
    const total = d20Roll + deathSaveMod;
    const isNat20 = d20Roll === 20;
    const isNat1 = d20Roll === 1;
    const success = total >= 10;

    let newSuccesses = deathSaves.successes;
    let newFailures = deathSaves.failures;
    let message = '';
    let newHp = 0;
    let stabilized = false;
    let died = false;

    if (isNat20) {
      // Natural 20: Regain 1 HP
      newHp = 1;
      newSuccesses = 0;
      newFailures = 0;
      message = `rolls a NAT 20 on death save! They regain 1 HP and are conscious!`;

      dispatch({ type: 'UPDATE_HP', payload: { entityId: characterId, newHp: 1 } });
    } else if (isNat1) {
      // Natural 1: 2 failures
      newFailures = Math.min(3, deathSaves.failures + 2);
      message = `rolls a NAT 1 on death save! Two failures!`;
      died = newFailures >= 3;
      if (died) message = `rolls a NAT 1 on death save! They have died.`;
    } else if (success) {
      newSuccesses = deathSaves.successes + 1;
      stabilized = newSuccesses >= 3;
      message = stabilized
        ? `succeeds on death save (${total}) and is now STABILIZED!`
        : `succeeds on death save (${total})! ${3 - newSuccesses} more needed.`;
    } else {
      newFailures = deathSaves.failures + 1;
      died = newFailures >= 3;
      message = died
        ? `fails death save (${total}). They have died.`
        : `fails death save (${total}). ${3 - newFailures} failures until death.`;
    }

    dispatch({
      type: 'UPDATE_PC_DEATH_SAVES',
      payload: { characterId, successes: newSuccesses, failures: newFailures }
    });

    dispatch({
      type: 'UPDATE_DEATH_SAVES',
      payload: { instanceId: characterId, deathSaves: { successes: newSuccesses, failures: newFailures } }
    });

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character?.name || 'Character',
        content: message,
        type: 'combat',
        timestamp: Date.now(),
        rollData: {
          dice: '1d20',
          rolls: [d20Roll],
          modifier: deathSaveMod,
          total,
          isDeathSave: true,
          isNat20,
          isNat1
        }
      }
    });

    if (onResult) {
      onResult({
        roll: d20Roll, total, success, isNat20, isNat1,
        newSuccesses, newFailures, stabilized, died, regainedHp: isNat20
      });
    }

    // Trigger animation for the new pip
    if (success) {
      setAnimatingPip({ type: 'success', index: newSuccesses - 1 });
    } else {
      setAnimatingPip({ type: 'failure', index: newFailures - 1 });
    }
    
    // Trigger popup shake
    setIsShaking(true);
    
    // If this was the final result (stabilized or died), set closing state to keep popup open
    if (stabilized || died || isNat20) {
      setIsClosing(true);
    }
    
    // Clear animation states and close popup after animations complete
    setTimeout(() => {
      setAnimatingPip(null);
      setIsShaking(false);
      // Delay closing the popup until animations finish
      dispatch({ type: 'CLEAR_PENDING_DEATH_SAVE' });
    }, 1200);

    setIsRolling(false);
  }, [dispatch, characterId, character, deathSaves, deathSaveMod, onResult, gauntlet]);

  const performRoll = useCallback(() => {
    if (isRolling) return;
    setIsRolling(true);

    if (use3DDice) {
      dispatch({
        type: 'SHOW_3D_DICE',
        payload: {
          notation: hasStrongholdAdvantage ? '2d20' : '1d20',
          selectionMode: hasStrongholdAdvantage ? 'highest' : null,
          autoRoll: true,
          position: 'center',
          rollerId: characterId,
          rollerName: character?.name || 'Character',
          rollerToken: character?.portraitPath || character?.images?.token,
          rollType: 'save',
          rollLabel: 'Death Save',
          diceColor: diceColor,
          showPopup: true,
          popupDuration: 3000,
          onComplete: (diceResult) => {
            const rolls = diceResult.rolls || [];
            const d20Roll = hasStrongholdAdvantage
              ? Math.max(...(rolls.length ? rolls : [diceResult.value || 0, Math.floor(Math.random() * 20) + 1]))
              : (rolls[0] || diceResult.value || Math.floor(Math.random() * 20) + 1);
            processDeathSaveResult(d20Roll);
          }
        }
      });
    } else {
      const firstRoll = Math.floor(Math.random() * 20) + 1;
      const d20Roll = hasStrongholdAdvantage
        ? Math.max(firstRoll, Math.floor(Math.random() * 20) + 1)
        : firstRoll;
      processDeathSaveResult(d20Roll);
    }
  }, [dispatch, characterId, character, use3DDice, diceColor, isRolling, processDeathSaveResult, hasStrongholdAdvantage]);

  if (!character) return null;
  // Only hide if we're not in the closing animation phase
  if ((deathSaves.successes >= 3 || deathSaves.failures >= 3) && !isClosing) return null;

  // Calculate positioning classes
  const isRotated = hudCorner === 'topLeft' || hudCorner === 'topRight';
  const verticalClass = hudCorner.includes('top') ? 'position-bottom' : 'position-top';
  const horizontalClass = hudCorner.includes('Left') ? 'align-left' : 'align-right';

  const popupClasses = [
    'death-save-popup',
    verticalClass,
    horizontalClass,
    isRotated ? 'rotated' : '',
    isShaking ? 'shake' : ''
  ].filter(Boolean).join(' ');
  
  // Helper to determine if a pip should have the animation class
  const getPipClass = (type, index, isActive) => {
    const classes = ['ds-pip'];
    if (isActive) {
      classes.push('active');
      // Check if this is the pip that was just activated
      if (animatingPip && animatingPip.type === type && animatingPip.index === index) {
        classes.push('just-activated');
      }
    }
    return classes.join(' ');
  };

  return createPortal(
    <div className={popupClasses}>
      <div className="ds-content-wrapper">
        <div className="ds-header">
          <span className="ds-icon">💀</span>
          <div className="ds-title-block">
            <span className="ds-title">Death Save</span>
            <span className="ds-subtitle">{character.name}</span>
          </div>
        </div>

        <div className="ds-tracker-row">
          <div className="ds-track success">
            {Array(3).fill(0).map((_, i) => (
              <div 
                key={`s-${i}`} 
                className={getPipClass('success', i, deathSaves.successes > i)} 
              />
            ))}
          </div>
          <div className="ds-label">vs</div>
          <div className="ds-track failure">
            {Array(3).fill(0).map((_, i) => (
              <div 
                key={`f-${i}`} 
                className={getPipClass('failure', i, deathSaves.failures > i)} 
              />
            ))}
          </div>
        </div>

        <button
          className="ds-roll-btn"
          onClick={performRoll}
          disabled={isRolling}
        >
          {isRolling ? 'Rolling...' : 'Roll Save'}
        </button>
      </div>
    </div>,
    document.body
  );
};

export default DeathSavePopup;
