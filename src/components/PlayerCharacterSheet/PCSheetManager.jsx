import React from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext/index';
import PCSheetWindow from './PCSheetWindow';

/**
 * PCSheetManager - Manages all open player character sheets
 * Uses React Portal to render sheets directly to document.body
 * This bypasses .app-container overflow:hidden clipping
 */
const PCSheetManager = () => {
  const { state } = useGame();
  
  // Convert pcSheets Map to array and sort by zIndex (lowest first, so highest renders last)
  const openSheets = Array.from(state.pcSheets.entries())
    .sort(([, a], [, b]) => (a.zIndex || 0) - (b.zIndex || 0));
  
  if (openSheets.length === 0) {
    return null;
  }
  
  const sheetsContent = openSheets.map(([characterId, sheetState]) => {
    // Skip invalid character IDs (null, undefined, etc.)
    if (!characterId) {
      return null;
    }
    
    const character = state.playerCharacters.get(characterId);
    
    if (!character) {
      console.error('[PCSheetManager] Character not found:', characterId);
      return null;
    }
    
    return (
      <PCSheetWindow
        key={characterId}
        characterId={characterId}
        sheetState={sheetState}
      />
    );
  });
  
  // Render to document.body using portal to bypass .app-container overflow
  return createPortal(
    <>{sheetsContent}</>,
    document.body
  );
};

export default PCSheetManager;