/**
 * ConcentrationCheckPopup.jsx
 * 
 * Displays when a concentrating character takes damage and needs to make a CON save.
 * Uses 3D dice when diceMode === 'digital' is set in the character's HUD settings.
 */

import React, { useCallback } from 'react';
import { useGame } from '../../../context/GameContext';
import { getSaveModifier } from '../../../systems/ContestSystem';
import './ConcentrationCheckPopup.css';

const ConcentrationCheckPopup = ({ check, onResult }) => {
  const { state, dispatch } = useGame();
  
  // Find the character making the check
  const character = state.characters.find(c => c.id === check.characterId) ||
                    state.turnOrder.find(t => t.id === check.characterId) ||
                    state.enemies.find(e => e.id === check.characterId);
  
  // Find which HUD corner this character belongs to (for dice mode check)
  let hudCorner = null;
  if (state.gauntletHudSettings) {
    for (const [corner, settings] of Object.entries(state.gauntletHudSettings)) {
      if (settings?.assignedCharacterId === check.characterId) {
        hudCorner = corner;
        break;
      }
    }
  }
  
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
  const diceColor = hudThemeColors[hudCorner] || '#3498db';
  
  // Get save modifier
  const conMod = character ? getSaveModifier(character, 'con') : 0;
  
  const performRoll = useCallback(() => {
    if (use3DDice) {
      // Use 3D dice
      dispatch({
        type: 'SHOW_3D_DICE',
        payload: {
          notation: '1d20',
          autoRoll: true,
          position: 'center',
          rollerId: check.characterId,
          rollerName: character?.name || 'Character',
          rollerToken: character?.portraitPath || character?.images?.token,
          rollType: 'save',
          rollLabel: `Concentration (DC ${check.dc})`,
          diceColor: diceColor,
          showPopup: true,
          popupDuration: 3000,
          onComplete: (diceResult) => {
            const d20Roll = diceResult.rolls?.[0] || diceResult.value || Math.floor(Math.random() * 20) + 1;
            const total = d20Roll + conMod;
            const success = d20Roll === 20 || (d20Roll !== 1 && total >= check.dc);
            
            // Resolve the concentration check
            dispatch({
              type: 'RESOLVE_CONCENTRATION_CHECK',
              payload: {
                characterId: check.characterId,
                success,
                roll: d20Roll,
                total,
                dc: check.dc
              }
            });
            
            // Add to chat log
            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: character?.name || 'Character',
                content: success 
                  ? `maintains concentration! (${total} vs DC ${check.dc})`
                  : `loses concentration on ${check.spellName}! (${total} vs DC ${check.dc})`,
                type: 'combat',
                timestamp: Date.now()
              }
            });
            
            if (onResult) onResult({ success, roll: d20Roll, total });
          }
        }
      });
    } else {
      // Use synchronous Math.random() roll
      const d20Roll = Math.floor(Math.random() * 20) + 1;
      const total = d20Roll + conMod;
      const success = d20Roll === 20 || (d20Roll !== 1 && total >= check.dc);
      
      // Resolve the concentration check
      dispatch({
        type: 'RESOLVE_CONCENTRATION_CHECK',
        payload: {
          characterId: check.characterId,
          success,
          roll: d20Roll,
          total,
          dc: check.dc
        }
      });
      
      // Add to chat log
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: character?.name || 'Character',
          content: success 
            ? `maintains concentration! (${total} vs DC ${check.dc})`
            : `loses concentration on ${check.spellName}! (${total} vs DC ${check.dc})`,
          type: 'combat',
          timestamp: Date.now()
        }
      });
      
      if (onResult) onResult({ success, roll: d20Roll, total });
    }
  }, [dispatch, check, character, conMod, use3DDice, diceColor, onResult]);
  
  if (!character) return null;
  
  return (
    <div className="concentration-check-popup-overlay">
      <div className="concentration-check-popup">
        <div className="concentration-check-header">
          <span className="concentration-icon">🎯</span>
          <h3>Concentration Check</h3>
        </div>
        
        <div className="concentration-check-content">
          <div className="character-info">
            {character.portraitPath && (
              <img 
                src={character.portraitPath} 
                alt={character.name} 
                className="character-portrait"
              />
            )}
            <span className="character-name">{character.name || 'Character'}</span>
          </div>
          
          <div className="check-details">
            <p className="spell-name">Concentrating on: <strong>{check.spellName}</strong></p>
            <p className="damage-taken">Damage taken: <strong>{check.damage}</strong></p>
            <p className="dc-info">DC: <strong>{check.dc}</strong> (max of 10 or half damage)</p>
            <p className="modifier-info">CON Save Modifier: <strong>{conMod >= 0 ? '+' : ''}{conMod}</strong></p>
          </div>
        </div>
        
        <div className="concentration-check-actions">
          <button 
            className="roll-button"
            onClick={performRoll}
          >
            {use3DDice ? '🎲 Roll 3D Dice' : '🎲 Roll'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConcentrationCheckPopup;
