import React from 'react';
import { useGame } from '../../context/GameContext/index';
import FantasyCharacterHUD from './FantasyCharacterHUD';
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
  const { state } = useGame();
  const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  // Gauntlet HUD expects different corner format (camelCase)
  const gauntletCorners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
  
  // Check if HUDs should be shown
  if (state.settings.showPlayerHUDs === false) {
    return null;
  }

  // Use Gauntlet HUD in gauntlet mode
  if (state.gauntletModeActive) {
    // Hide HUDs during intro phases (intro, selection, story_intro)
    // Only show after tutorial_fight starts or during hub/active
    const gauntletStep = state.gauntletState?.step || 'intro';
    const introPhases = ['intro', 'selection', 'story_intro'];
    if (introPhases.includes(gauntletStep)) {
      return null;
    }
    
    return (
      <div className="hud-container-wrapper gauntlet-mode">
        {gauntletCorners.map((corner, index) => {
          // Try to get character ID from settings first
          const hudSettings = state.hudSettings?.[corners[index]] || state.gauntletHudSettings?.[corner] || {};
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
  }

  return (
    <div className="hud-container-wrapper">
      {corners.map(corner => {
        const hudSettings = state.hudSettings?.[corner] || {};
        let characterId = hudSettings.assignedCharacterId;
        let character = characterId
          ? state.playerCharacters.get(characterId) || null
          : null;
        
        // If no assigned character, try to find by hudCorner
        if (!character) {
          character = findCharacterByHudCorner(state.playerCharacters, corner);
        }

        return (
          <FantasyCharacterHUD
            key={corner}
            character={character}
            corner={corner}
          />
        );
      })}
    </div>
  );
};

export default HUDContainer;
