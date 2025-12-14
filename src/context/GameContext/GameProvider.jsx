/**
 * Game Provider - Main provider that combines all reducers
 * This replaces the monolithic GameContext.jsx with a modular structure
 */

import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react';
import { AnimationManager } from '../../systems/AnimationManager';
import { getAvailableJsonFiles, loadJsonWallData, parseJsonWallData } from '../../utils/jsonWallLoader';
import { rollDice, getSkillDiceNotation } from '../../utils/dice';
import { useNotifications } from '../NotificationContext';

// Import state and reducers
import { createInitialState } from './gameState';
import { combatReducer } from './reducers/combatReducer';
import { playerCharacterReducer } from './reducers/playerCharacterReducer';
import { uiReducer } from './reducers/uiReducer';
import { wallDrawingReducer } from './reducers/wallDrawingReducer';
import { getCoopHeroes } from '../../config/coopHeroes';

// Import coordinate utilities for backward compatibility
import * as coordinateUtils from './coordinateUtils';

const GameContext = createContext();

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    console.error('[useGame] Context is undefined!');
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};

/**
 * Combined reducer that delegates to specific reducers based on action type
 * Each reducer returns null if it doesn't handle the action, allowing fallback to next reducer
 */
const combinedReducer = (state, action) => {
  // Add safety check for state initialization
  if (!state) {
    console.error('[GameContext] combinedReducer called with undefined state');
    return createInitialState();
  }
  
  try {
    // Try combat reducer first (handles combat, movement, map actions)
    const combatResult = combatReducer(state, action);
    if (combatResult !== null) {
      return combatResult;
    }
    
    // Try player character reducer (handles all PC-related actions)
    const pcResult = playerCharacterReducer(state, action);
    if (pcResult !== null) {
      return pcResult;
    }
    
    // Try UI reducer (handles settings, panels, UI state)
    const uiResult = uiReducer(state, action);
    if (uiResult !== null) {
      return uiResult;
    }
    
    // Try wall drawing reducer (handles wall drawing mode and custom walls)
    const wallDrawingResult = wallDrawingReducer(state, action);
    if (wallDrawingResult !== null) {
      return wallDrawingResult;
    }
    
    // If no reducer handled the action, return unchanged state
    console.warn(`[GameContext] Unhandled action type: ${action.type}`);
    return state;
  } catch (error) {
    console.error('[GameContext] Error in combinedReducer:', error, 'Action:', action);
    console.error('State at error:', state);
    // Return current state to prevent app crash
    return state;
  }
};

export const GameProvider = ({ children }) => {
  const [state, dispatch] = useReducer(combinedReducer, createInitialState());
  const animationManagerRef = useRef(new AnimationManager());
  const screenshotCallbackRef = useRef(null);

  // Add error boundary to catch any initialization errors
  const [hasError, setHasError] = React.useState(false);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    const handleError = (event) => {
      console.error('GameProvider error:', event.error);
      setError(event.error);
      setHasError(true);
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (hasError) {
    console.error('GameProvider encountered an error:', error);
    return (
      <div style={{ padding: '20px', backgroundColor: '#ffebee', color: '#c62828' }}>
        <h2>Game Provider Error</h2>
        <p>An error occurred while initializing the game context:</p>
        <pre style={{ backgroundColor: '#f5f5f5', padding: '10px', overflow: 'auto' }}>
          {error?.toString() || 'Unknown error'}
        </pre>
        <button onClick={() => window.location.reload()}>
          Reload Application
        </button>
      </div>
    );
  }

  // Effects for localStorage persistence (moved from original GameContext)
  useEffect(() => {
    localStorage.setItem('neonStrikersSettings', JSON.stringify(state.settings));
  }, [state.settings]);

  useEffect(() => {
    localStorage.setItem('neonStrikersMap', state.selectedMap);
  }, [state.selectedMap]);

  useEffect(() => {
    localStorage.setItem('neonStrikersVisionSystem', state.visionSystem);
  }, [state.visionSystem]);

  useEffect(() => {
    localStorage.setItem('neonStrikersHudPositions', JSON.stringify(state.hudPositions));
  }, [state.hudPositions]);

  useEffect(() => {
    localStorage.setItem('neonStrikersHudFlipped', JSON.stringify(state.hudFlipped));
  }, [state.hudFlipped]);

  useEffect(() => {
    localStorage.setItem('neonStrikersBattlemapRotation', state.battlemapRotation.toString());
  }, [state.battlemapRotation]);

  useEffect(() => {
    localStorage.setItem('neonStrikersDummyTokenConfig', JSON.stringify(state.dummyTokenConfig));
  }, [state.dummyTokenConfig]);

  useEffect(() => {
    localStorage.setItem('neonStrikersRightPanel', JSON.stringify(state.rightPanel));
  }, [state.rightPanel]);

  // Save player characters to localStorage
  useEffect(() => {
    try {
      console.log('[DEBUG] Simple save effect triggered, characters count:', state.playerCharacters.size);
      const pcs = Array.from(state.playerCharacters.entries());
      localStorage.setItem('dnd5e_player_characters', JSON.stringify(pcs));
      console.log('[DEBUG] Simple save completed');
    } catch (error) {
      console.error('[DEBUG] Error in simple save effect:', error);
    }
  }, [state.playerCharacters]);

  // Sync character metadata to characterStorage system
  useEffect(() => {
    try {
      const pcs = Array.from(state.playerCharacters.entries());
      const characterMetadata = pcs.map(([id, character]) => ({
        id: character.id,
        name: character.name,
        type: character.type || 'PC',
        folder: character.folder || (character.type === 'PC' ? 'Player Characters' : 'NPCs'),
        level: character.level,
        race: character.race,
        class: character.class,
        background: character.background,
        portrait: character.portrait,
        token: character.token,
        hitPoints: character.hitPoints || {
          current: character.currentHp || character.hp || 10,
          max: character.maxHp || character.hpMax || 10,
          temp: 0
        },
        armorClass: character.armorClass || {
          base: character.ac || 10,
          shield: 0,
          bonus: 0
        },
        abilityScores: character.abilityScores,
        createdAt: character.createdAt,
        updatedAt: character.updatedAt
      }));
      
      localStorage.setItem('vtt_character_list', JSON.stringify(characterMetadata));
      console.log('[DEBUG] Character metadata synced to characterStorage system');
    } catch (error) {
      console.error('[DEBUG] Error syncing character metadata:', error);
    }
  }, [state.playerCharacters]);

  // Force save all character data to localStorage whenever any character is updated
  useEffect(() => {
    let saveTimeout;
    
    const debouncedSave = () => {
      try {
        const pcs = Array.from(state.playerCharacters.entries());
        const saveData = JSON.stringify(pcs);
        localStorage.setItem('dnd5e_player_characters', saveData);
      } catch (error) {
        console.error('[DEBUG] Error in debounced save:', error);
      }
    };
    
    const saveAllCharacters = () => {
      // Clear any existing timeout
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
      
      // Set a new timeout to save after 1 second of inactivity
      saveTimeout = setTimeout(debouncedSave, 1000);
    };
    
    // Save immediately when characters change
    saveAllCharacters();
    
    // Also set up a periodic save as backup
    const interval = setInterval(debouncedSave, 5000); // Save every 5 seconds
    
    return () => {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
      clearInterval(interval);
    };
  }, [state.playerCharacters]);

  // Add a save notification system
  useEffect(() => {
    // Show save notification when data is saved
    const showSaveNotification = () => {
      // Create a subtle save indicator
      const notification = document.createElement('div');
      notification.textContent = 'Character data saved';
      notification.style.cssText = `
        position: fixed;
        bottom: 10px;
        right: 10px;
        background: #4CAF50;
        color: white;
        padding: 8px 12px;
        border-radius: 4px;
        font-size: 12px;
        z-index: 10000;
        opacity: 0;
        transition: opacity 0.3s ease;
      `;
      document.body.appendChild(notification);
      
      // Fade in
      setTimeout(() => notification.style.opacity = '1', 10);
      
      // Fade out and remove
      setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => document.body.removeChild(notification), 300);
      }, 2000);
    };
    
    // Show notification when characters change
    if (state.playerCharacters.size > 0) {
      showSaveNotification();
    }
  }, [state.playerCharacters]);

  // Save PC sheet states to localStorage
  useEffect(() => {
    const sheets = Array.from(state.pcSheets.entries());
    localStorage.setItem('dnd5e_pc_sheets', JSON.stringify(sheets));
  }, [state.pcSheets]);

  // Map loading effect
  useEffect(() => {
    let isCancelled = false; // Track if component is still mounted
    
    const loadMap = async () => {
      try {
        // Use IPC to load map data from main process
        if (window.electronAPI) {
          const mapData = await window.electronAPI.loadMapData(state.selectedMap);
          if (!isCancelled) {
            if (mapData) {
              dispatch({ type: 'LOAD_MAP_DATA', payload: mapData });
            } else {
              dispatch({ type: 'LOAD_MAP_DATA', payload: { walls: [], doors: [], dimensions: null } });
            }
          }
        } else {
          // Fallback to direct loading if IPC not available
          const { loadMapData: localLoadMapData } = await import('../../utils/mapLoader.js');
          const mapData = await localLoadMapData(state.selectedMap);
          if (!isCancelled) {
            if (mapData) {
              dispatch({ type: 'LOAD_MAP_DATA', payload: mapData });
            } else {
              dispatch({ type: 'LOAD_MAP_DATA', payload: { walls: [], doors: [], dimensions: null } });
            }
          }
        }
      } catch (error) {
        if (!isCancelled) {
          console.error('Error loading map data:', error);
          dispatch({ type: 'LOAD_MAP_DATA', payload: { walls: [], doors: [], dimensions: null } });
        }
      }
    };
    loadMap();
    
    // Cleanup function to prevent state updates on unmounted component
    return () => {
      isCancelled = true;
    };
  }, [state.selectedMap]);

  // Async Co-op Heroes loading effect
  useEffect(() => {
    const loadCoopHeroesAsync = async () => {
      // Check if we have the marker for needing Co-op Heroes
      if (state.playerCharacters.has('__NEEDS_COOP_HEROES__')) {
        console.log('[DEBUG] Loading Co-op Heroes asynchronously...');
        
        try {
          const coopHeroes = await getCoopHeroes();
          
          // Remove the marker and add the actual characters
          const updatedCharacters = new Map(state.playerCharacters);
          updatedCharacters.delete('__NEEDS_COOP_HEROES__');
          
          // Add each Co-op Hero
          coopHeroes.forEach(hero => {
            updatedCharacters.set(hero.id, hero);
          });
          
          // Dispatch update to replace the characters
          dispatch({
            type: 'SET_PLAYER_CHARACTERS',
            payload: updatedCharacters
          });
          
          console.log(`[DEBUG] Successfully loaded ${coopHeroes.length} Co-op Heroes`);
        } catch (error) {
          console.error('[DEBUG] Error loading Co-op Heroes:', error);
          // Remove the marker even if loading fails
          const updatedCharacters = new Map(state.playerCharacters);
          updatedCharacters.delete('__NEEDS_COOP_HEROES__');
          dispatch({
            type: 'SET_PLAYER_CHARACTERS',
            payload: updatedCharacters
          });
        }
      }
    };
    
    loadCoopHeroesAsync();
  }, [state.playerCharacters]);

  // Create action creators that were in the original GameContext
  const actionCreators = {
    // Character actions
    selectCharacter: (char) => dispatch({ type: 'SELECT_CHARACTER', payload: char }),
    highlightEntity: (entityId) => dispatch({ type: 'HIGHLIGHT_ENTITY', payload: entityId }),
    moveCharacter: (gridX, gridY) => dispatch({ type: 'MOVE_CHARACTER', payload: { gridX, gridY } }),
    
    // Combat actions
    startCombat: () => {
      // Roll initiative for all characters and enemies
      const allCombatants = [...state.characters, ...state.enemies];
      const initiatives = allCombatants.map(entity => {
        const notation = getSkillDiceNotation(entity, 'agility');
        const result = rollDice(notation);
        return {
          entity,
          initiative: result.total,
          roll: result
        };
      });
      
      // Sort by initiative (highest first)
      const turnOrder = initiatives
        .sort((a, b) => b.initiative - a.initiative)
        .map(item => item.entity);
      
      dispatch({ type: 'START_COMBAT', payload: { turnOrder } });
    },
    endCombat: () => dispatch({ type: 'END_COMBAT' }),
    advanceTurn: () => dispatch({ type: 'ADVANCE_TURN' }),
    incrementActions: () => dispatch({ type: 'INCREMENT_ACTIONS' }),
    updateHealth: (charId, hp) => dispatch({ type: 'UPDATE_HEALTH', payload: { charId, hp } }),
    
    // UI actions
    updateHudPosition: (charId, x, y) => dispatch({ type: 'UPDATE_HUD_POSITION', payload: { charId, x, y } }),
    toggleHudFlip: (charId) => dispatch({ type: 'TOGGLE_HUD_FLIP', payload: { charId } }),
    resetHudPositions: () => dispatch({ type: 'RESET_HUD_POSITIONS' }),
    updateHudSettings: (corner, settings) => dispatch({ type: 'UPDATE_HUD_SETTINGS', payload: { corner, settings } }),
    updateStamina: (charId, sp) => dispatch({ type: 'UPDATE_STAMINA', payload: { charId, sp } }),
    updateSettings: async (settings) => {
      try {
        // Use IPC to update settings in main process
        if (window.electronAPI) {
          await window.electronAPI.updateSettings(settings);
        }
        dispatch({ type: 'UPDATE_SETTINGS', payload: settings });
      } catch (error) {
        console.error('Error updating settings via IPC:', error);
        // Fallback to local dispatch if IPC fails
        dispatch({ type: 'UPDATE_SETTINGS', payload: settings });
      }
    },
    
    // Drag and mouse actions
    setDragging: (isDragging, x, y) => dispatch({ type: 'SET_DRAGGING', payload: { isDragging, x, y } }),
    setMousePosition: (x, y) => dispatch({ type: 'SET_MOUSE_POSITION', payload: { x, y } }),
    toggleMovementGrid: (show) => dispatch({ type: 'TOGGLE_MOVEMENT_GRID', payload: show }),
    updateZoom: (scale) => dispatch({ type: 'UPDATE_ZOOM', payload: scale }),
    updatePan: (x, y) => dispatch({ type: 'UPDATE_PAN', payload: { x, y } }),
    resetZoom: () => dispatch({ type: 'RESET_ZOOM' }),
    
    // Vision and map actions
    updateFogOfWar: (fowData) => dispatch({ type: 'UPDATE_FOW', payload: fowData }),
    setVisionSystem: (system) => dispatch({ type: 'SET_VISION_SYSTEM', payload: system }),
    updateExploredCells: (cells) => dispatch({ type: 'UPDATE_EXPLORED_CELLS', payload: cells }),
    clearExploredCells: () => dispatch({ type: 'CLEAR_EXPLORED_CELLS' }),
    setMap: (mapName) => dispatch({ type: 'SET_MAP', payload: mapName }),
    toggleBattlemapRotation: () => dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' }),
    toggleDoor: (doorId) => dispatch({ type: 'TOGGLE_DOOR', payload: doorId }),
    
    // Right panel actions
    toggleRightPanel: () => dispatch({ type: 'TOGGLE_RIGHT_PANEL' }),
    setRightPanelSection: (section) => dispatch({ type: 'SET_RIGHT_PANEL_SECTION', payload: section }),
    addMessage: (message) => dispatch({ type: 'ADD_MESSAGE', payload: message }),
    addDiceRoll: (roll) => dispatch({ type: 'ADD_DICE_ROLL', payload: roll }),
    addDiceRollLog: (roll) => dispatch({ type: 'ADD_DICE_ROLL_LOG', payload: roll }),
    addChatMessage: (message) => dispatch({ type: 'ADD_CHAT_MESSAGE', payload: message }),
    clearChatLogs: () => dispatch({ type: 'CLEAR_CHAT_LOGS' }),
    clearDiceLogs: () => dispatch({ type: 'CLEAR_DICE_LOGS' }),
    startCombatPanel: () => dispatch({ type: 'START_COMBAT_PANEL' }),
    endCombatPanel: () => dispatch({ type: 'END_COMBAT_PANEL' }),
    nextTurnPanel: () => dispatch({ type: 'NEXT_TURN_PANEL' }),
    addCombatant: (combatant) => dispatch({ type: 'ADD_COMBATANT', payload: combatant }),
    removeCombatant: (id) => dispatch({ type: 'REMOVE_COMBATANT', payload: id }),
    updateCombatantHP: (id, hp) => dispatch({ type: 'UPDATE_COMBATANT_HP', payload: { id, hp } }),
    addEnemy: (enemy) => dispatch({ type: 'ADD_ENEMY', payload: enemy }),
    removeCharacter: (id) => dispatch({ type: 'REMOVE_CHARACTER', payload: id }),
    addCharacterToken: (character) => dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: character }),
    
    // Menu and music widget actions
    toggleMenu: (isOpen, orientation) => dispatch({ type: 'TOGGLE_MENU', payload: { isOpen, orientation } }),
    setMenuOrientation: (orientation) => dispatch({ type: 'SET_MENU_ORIENTATION', payload: orientation }),
    toggleMusicWidget: () => dispatch({ type: 'TOGGLE_MUSIC_WIDGET' }),
    updateMusicPlayerState: (updates) => dispatch({ type: 'UPDATE_MUSIC_PLAYER_STATE', payload: updates }),
    
    // Character sheet actions
    openCharacterSheet: (instanceId, templateId, position) => dispatch({ 
      type: 'OPEN_CHARACTER_SHEET', 
      payload: { instanceId, templateId, position } 
    }),
    closeCharacterSheet: (instanceId) => dispatch({ type: 'CLOSE_CHARACTER_SHEET', payload: { instanceId } }),
    updateSheetPosition: (instanceId, position) => dispatch({ 
      type: 'UPDATE_SHEET_POSITION', 
      payload: { instanceId, position } 
    }),
    minimizeSheet: (instanceId) => dispatch({ type: 'MINIMIZE_SHEET', payload: { instanceId } }),
    minimizePCSheet: (characterId) => dispatch({ type: 'MINIMIZE_PC_SHEET', payload: characterId }),
    restorePCSheet: (characterId) => dispatch({ type: 'RESTORE_PC_SHEET', payload: characterId }),
    bringSheetToFront: (instanceId) => dispatch({ type: 'BRING_SHEET_TO_FRONT', payload: { instanceId } }),
    openPCSheet: (characterId, initialTab) => dispatch({ 
      type: 'OPEN_PC_SHEET', 
      payload: { characterId, initialTab } 
    }),
    closePCSheet: (characterId) => dispatch({ type: 'CLOSE_PC_SHEET', payload: characterId }),
    updatePCSheetPosition: (characterId, position) => dispatch({ 
      type: 'UPDATE_PC_SHEET_POSITION', 
      payload: { characterId, position } 
    }),
    bringPCSheetToFront: (characterId) => dispatch({ type: 'BRING_PC_SHEET_TO_FRONT', payload: characterId }),
    updateMaxWindowZIndex: (zIndex) => dispatch({ type: 'UPDATE_MAX_WINDOW_ZINDEX', payload: zIndex }),
    
    // Entity actions
    addEntityTemplate: (id, template) => dispatch({ type: 'ADD_ENTITY_TEMPLATE', payload: { id, template } }),
    addEntityInstance: (id, instance) => dispatch({ type: 'ADD_ENTITY_INSTANCE', payload: { id, instance } }),
    updateInstanceHP: (instanceId, currentHP) => dispatch({ 
      type: 'UPDATE_INSTANCE_HP', 
      payload: { instanceId, currentHP } 
    }),
    toggleCondition: (instanceId, condition) => dispatch({ 
      type: 'TOGGLE_CONDITION', 
      payload: { instanceId, condition } 
    }),
    updateTempHP: (instanceId, tempHP) => dispatch({ type: 'UPDATE_TEMP_HP', payload: { instanceId, tempHP } }),
    updateDeathSaves: (instanceId, deathSaves) => dispatch({ 
      type: 'UPDATE_DEATH_SAVES', 
      payload: { instanceId, deathSaves } 
    }),
    updateExhaustion: (instanceId, exhaustionLevel) => dispatch({ 
      type: 'UPDATE_EXHAUSTION', 
      payload: { instanceId, exhaustionLevel } 
    }),

    // Token context menu actions
    changeTokenSize: (entityId, newSize) => dispatch({ type: 'CHANGE_TOKEN_SIZE', payload: { entityId, newSize } }),
    addToCombat: (entityId) => dispatch({ type: 'ADD_TO_COMBAT', payload: { entityId } }),
    removeFromCombat: (entityId) => dispatch({ type: 'REMOVE_FROM_COMBAT', payload: { entityId } }),
    removeToken: (entityId) => dispatch({ type: 'REMOVE_TOKEN', payload: { entityId } }),
    
    // Status effect actions
    addStatusEffect: (characterId, effect) => dispatch({ 
      type: 'ADD_STATUS_EFFECT', 
      payload: { characterId, effect } 
    }),
    removeStatusEffect: (characterId, effectId) => dispatch({ 
      type: 'REMOVE_STATUS_EFFECT', 
      payload: { characterId, effectId } 
    }),
    updateEffectDuration: (characterId, effectId, duration) => dispatch({ 
      type: 'UPDATE_EFFECT_DURATION', 
      payload: { characterId, effectId, duration } 
    }),
    clearStatusEffects: (characterId) => dispatch({ 
      type: 'CLEAR_STATUS_EFFECTS', 
      payload: { characterId } 
    }),
    
    // Spell casting actions
    castSpell: (characterId, spell, spellLevel, targets) => dispatch({ 
      type: 'CAST_SPELL', 
      payload: { characterId, spell, spellLevel, targets } 
    }),
    initiateSpellCast: (casterId, caster, spell, spellLevel, casterStats, targetingMode) => dispatch({ 
      type: 'INITIATE_SPELL_CAST', 
      payload: { casterId, caster, spell, spellLevel, casterStats, targetingMode } 
    }),
    completeSpellCast: () => dispatch({ type: 'COMPLETE_SPELL_CAST' }),
    cancelSpellCast: () => dispatch({ type: 'CANCEL_SPELL_CAST' }),
    
    // Dummy token mode actions
    setDummyTokenMode: (enabled) => dispatch({ type: 'SET_DUMMY_TOKEN_MODE', payload: enabled }),
    updateDummyTokenConfig: (config) => dispatch({ type: 'UPDATE_DUMMY_TOKEN_CONFIG', payload: config }),
    updateDummyTokens: (tokens) => dispatch({ type: 'UPDATE_DUMMY_TOKENS', payload: tokens }),
    
    // Demo and Gauntlet mode actions
    startDemoMode: () => dispatch({ type: 'START_DEMO_MODE' }),
    endDemoMode: () => dispatch({ type: 'END_DEMO_MODE' }),
    startGauntletMode: () => dispatch({ type: 'START_GAUNTLET_MODE' }),
    endGauntletMode: () => dispatch({ type: 'END_GAUNTLET_MODE' }),
    updateGauntletState: (payload) => dispatch({ type: 'UPDATE_GAUNTLET_STATE', payload }),
    addCrowdFavor: (amount) => dispatch({ type: 'ADD_CROWD_FAVOR', payload: amount }),
    assignSecretGoal: (characterId, goal) => dispatch({ type: 'ASSIGN_SECRET_GOAL', payload: { characterId, goal } }),
    
    // Wall drawing mode actions
    enterWallDrawingMode: (options) => dispatch({ type: 'ENTER_WALL_DRAWING_MODE', payload: options }),
    exitWallDrawingMode: () => dispatch({ type: 'EXIT_WALL_DRAWING_MODE' }),
    setWallType: (wallType) => dispatch({ type: 'SET_WALL_TYPE', payload: wallType }),
    setDrawMode: (drawMode) => dispatch({ type: 'SET_DRAW_MODE', payload: drawMode }),
    toggleGridSnap: () => dispatch({ type: 'TOGGLE_GRID_SNAP' }),
    startDrawingWall: (x, y) => dispatch({ type: 'START_DRAWING_WALL', payload: { x, y } }),
    updateWallPreview: (x, y) => dispatch({ type: 'UPDATE_WALL_PREVIEW', payload: { x, y } }),
    finalizeWall: () => dispatch({ type: 'FINALIZE_WALL' }),
    addRectangleWalls: (x1, y1, x2, y2) => dispatch({ type: 'ADD_RECTANGLE_WALLS', payload: { x1, y1, x2, y2 } }),
    addCircleWalls: (centerX, centerY, radius, segments) => dispatch({ type: 'ADD_CIRCLE_WALLS', payload: { centerX, centerY, radius, segments } }),
    selectWall: (wallId) => dispatch({ type: 'SELECT_WALL', payload: { wallId } }),
    deselectWall: () => dispatch({ type: 'DESELECT_WALL' }),
    changeWallType: (wallId, wallType) => dispatch({ type: 'CHANGE_WALL_TYPE', payload: { wallId, wallType } }),
    deleteSelectedWall: () => dispatch({ type: 'DELETE_SELECTED_WALL' }),
    clearAllWalls: () => dispatch({ type: 'CLEAR_ALL_WALLS' }),
    undoWallAction: () => dispatch({ type: 'UNDO_WALL_ACTION' }),
    redoWallAction: () => dispatch({ type: 'REDO_WALL_ACTION' }),
    
    // Save system helpers
    registerScreenshotCallback: (callback) => { screenshotCallbackRef.current = callback; },
    captureScreenshot: async () => {
      if (screenshotCallbackRef.current) {
        return await screenshotCallbackRef.current();
      }
      return null;
    }
  };

  // Computed properties that merge custom walls with map walls/doors
  // This makes custom walls functional in pathfinding, vision, and door interactions
  const allWalls = React.useMemo(() => {
    const customWalls = state.customWalls || [];
    const mapWalls = state.mapWalls || [];
    
    // Convert custom walls to Foundry VTT format before merging
    const convertedCustomWalls = customWalls.map(wall => ({
      _id: wall.id,
      c: [wall.x1, wall.y1, wall.x2, wall.y2],
      move: wall.type === 'movement' || wall.type === 'door' ? 20 : 0,
      sight: wall.type === 'sight' || wall.type === 'door' ? 20 : 0,
      door: wall.type === 'door' ? 1 : 0,
      ds: 0 // Door state: 0 = closed
    }));
    
    // Merge map walls with converted custom walls
    return [...mapWalls, ...convertedCustomWalls];
  }, [state.mapWalls, state.customWalls]);

  const allDoors = React.useMemo(() => {
    const doors = state.doors || [];
    const customWalls = state.customWalls || [];
    
    // Convert custom door walls to Foundry VTT format
    const customDoors = customWalls
      .filter(wall => wall.type === 'door')
      .map(door => ({
        _id: door.id,
        c: [door.x1, door.y1, door.x2, door.y2],
        move: 20,
        sight: 20,
        door: 1,
        ds: 0
      }));
    
    return [...doors, ...customDoors];
  }, [state.doors, state.customWalls]);

  const value = {
    state,
    dispatch,
    animationManager: animationManagerRef.current,
    // Computed merged arrays for functional custom walls
    allWalls,
    allDoors,
    // Export coordinate utils for backward compatibility
    ...coordinateUtils,
    // Export all action creators
    ...actionCreators
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};
