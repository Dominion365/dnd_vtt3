import React, { useEffect } from 'react';
import { useGame } from '../../context/GameContext/index';
import GauntletPlayerHUD from '../GauntletHUD/GauntletPlayerHUD';
import './HUDContainer.css';

// Helper to find character by hudCorner property
const findCharacterByHudCorner = (playerCharacters, hudCorner) => {
  if (!playerCharacters) return null;
  
  // Handle Map
  if (playerCharacters instanceof Map) {
    for (const [id, char] of playerCharacters) {
      if (char.hudCorner === hudCorner) {
        return char;
      }
    }
  }
  // Handle Array
  else if (Array.isArray(playerCharacters)) {
    return playerCharacters.find(char => char.hudCorner === hudCorner) || null;
  }
  
  return null;
};

const HUDContainer = () => {
  const { state, dispatch } = useGame();
  const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  // GauntletPlayerHUD expects camelCase corner format
  const hudCorners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];

  useEffect(() => {
    if (!state.gauntletModeActive && !state.adventureModeActive) return;

    dispatch({ type: 'REPAIR_HUD_ASSIGNMENTS' });
  }, [state.gauntletModeActive, state.adventureModeActive, state.gauntletHudSettings, state.playerCharacters, dispatch]);
  
  // Check if HUDs should be shown
  if (state.settings.showPlayerHUDs === false) {
    return null;
  }

  // In gauntlet mode, hide HUDs during intro phases
  if (state.gauntletModeActive) {
    const gauntletStep = state.gauntletState?.step || 'intro';
    const introPhases = ['intro', 'selection', 'story_intro'];
    if (introPhases.includes(gauntletStep)) {
      return null;
    }
  }

  // Always use GauntletPlayerHUD for all modes (default and gauntlet)
  // The HUD adapts its features based on gauntletModeActive state
  return (
    <div className={`hud-container-wrapper ${state.gauntletModeActive ? 'gauntlet-mode' : 'default-mode'}`}>
      {hudCorners.map((corner, index) => {
        // Try to get character ID from settings first (check both gauntlet and default settings)
        const hudSettings = state.gauntletHudSettings?.[corner] || state.hudSettings?.[corners[index]] || {};
        let characterId = hudSettings.assignedCharacterId;
        
        // If no assigned ID, try to find character by their hudCorner property
        if (!characterId) {
          const character = findCharacterByHudCorner(state.playerCharacters, corner);
          characterId = character?.id;
        }

        return (
          <GauntletPlayerHUD
            key={corner}
            corner={corner}
            characterId={characterId}
          />
        );
      })}
    </div>
  );
};

export default HUDContainer;
