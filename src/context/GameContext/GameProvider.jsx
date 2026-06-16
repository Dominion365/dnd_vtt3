/**
 * Game Provider - Main provider that combines all reducers
 * This replaces the monolithic GameContext.jsx with a modular structure
 */

import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react';
import { AnimationManager } from '../../systems/AnimationManager';
import { WeatherEffectsManager } from '../../systems/WeatherEffectsManager';
import { TimeOfDayManager } from '../../systems/TimeOfDayManager';
import { getAvailableJsonFiles, loadJsonWallData, parseJsonWallData } from '../../utils/jsonWallLoader';
import { rollDice, getSkillDiceNotation } from '../../utils/dice';
import { useNotifications } from '../NotificationContext';

// Import state and reducers
import { createInitialState } from './gameState';
import { combatReducer } from './reducers/combatReducer';
import { playerCharacterReducer } from './reducers/playerCharacterReducer';
import { uiReducer } from './reducers/uiReducer';
import { wallDrawingReducer } from './reducers/wallDrawingReducer';
import { missionReducer } from './reducers/missionReducer';
import { networkReducer } from './reducers/networkReducer';
import { getCoopHeroes } from '../../config/coopHeroes';
import networkManager from '../../systems/NetworkManager';

// Import coordinate utilities for backward compatibility
import * as coordinateUtils from './coordinateUtils';
import { serializeState, deserializeState } from '../../utils/stateSerializer';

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

  // Handle cross-window state sync for Player Mode
  if (action.type === 'SYNC_FULL_STATE') {
    return action.payload;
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

    // Try mission reducer (handles mission selection, voting, progress tracking)
    const missionResult = missionReducer(state, action);
    if (missionResult !== null) {
      return missionResult;
    }

    // Try network reducer (handles network connection, roles, room management)
    const networkResult = networkReducer(state, action);
    if (networkResult !== null) {
      return networkResult;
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
  const [state, baseDispatch] = useReducer(combinedReducer, createInitialState());
  const stateRef = useRef(state);

  // Keep a ref to the latest state to send on request
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Intercept dispatch to broadcast actions to player windows
  const dispatch = React.useCallback((action) => {
    baseDispatch(action);
    if (!window.isPlayerWindow && window.electronAPI?.sendSyncAction) {
      if (action.type !== 'SYNC_FULL_STATE') {
        window.electronAPI.sendSyncAction({
          type: action.type,
          payload: serializeState(action.payload)
        });
      }
    }
  }, []);

  // Set up IPC Sync listeners early on mount
  useEffect(() => {
    if (!window.electronAPI) return;
    const unsubs = [];

    if (window.isPlayerWindow) {
      // Listen for the complete initial state payload from GM window
      if (window.electronAPI.onSyncInitialState) {
        unsubs.push(window.electronAPI.onSyncInitialState((serializedState) => {
          baseDispatch({ type: 'SYNC_FULL_STATE', payload: deserializeState(serializedState) });
        }));
      }
      // Listen for incoming actions to replay them locally
      if (window.electronAPI.onSyncAction) {
        unsubs.push(window.electronAPI.onSyncAction((serializedAction) => {
          baseDispatch({
            type: serializedAction.type,
            payload: deserializeState(serializedAction.payload)
          });
        }));
      }
      // Trigger request for initial state on load
      if (window.electronAPI.requestInitialState) {
        window.electronAPI.requestInitialState();
      }
    } else {
      // GM Window: Listen for players requesting state
      if (window.electronAPI.onRequestInitialState) {
        unsubs.push(window.electronAPI.onRequestInitialState(() => {
          if (window.electronAPI.sendInitialState) {
            window.electronAPI.sendInitialState(serializeState(stateRef.current));
          }
        }));
      }
    }

    return () => unsubs.forEach(unsub => unsub && unsub());
  }, []);
  const animationManagerRef = useRef(new AnimationManager());
  const weatherManagerRef = useRef(new WeatherEffectsManager());
  const timeOfDayManagerRef = useRef(new TimeOfDayManager());
  const screenshotCallbackRef = useRef(null);
  const coopHeroesLoadingRef = useRef(false);

  // Effects for localStorage persistence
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
    try {
      const safeRightPanel = {
        ...state.rightPanel,
        combatants: state.rightPanel?.combatants?.map(combatant => ({
          id: combatant?.id,
          name: combatant?.name,
          type: combatant?.type,
          hp: combatant?.hp,
          maxHp: combatant?.maxHp,
          initiative: combatant?.initiative,
          ac: combatant?.ac,
          conditions: combatant?.conditions,
          portrait: combatant?.portrait,
        })) || [],
        combatActive: state.rightPanel?.combatActive,
        round: state.rightPanel?.round,
        currentTurn: state.rightPanel?.currentTurn,
        activeTab: state.rightPanel?.activeTab,
      };

      localStorage.setItem('neonStrikersRightPanel', JSON.stringify(safeRightPanel));
    } catch (error) {
      console.error('Error saving rightPanel to localStorage:', error);
    }
  }, [state.rightPanel]);

  useEffect(() => {
    try {
      const pcs = Array.from(state.playerCharacters.entries());
      localStorage.setItem('dnd5e_player_characters', JSON.stringify(pcs));
    } catch (error) {
      console.error('Error saving player characters:', error);
    }
  }, [state.playerCharacters]);

  useEffect(() => {
    try {
      const pcs = Array.from(state.playerCharacters.entries());
      const validPcs = pcs.filter(([id, character]) =>
        id && !id.startsWith('__') && character && character.name
      );
      const characterMetadata = validPcs.map(([id, character]) => ({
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
    } catch (error) {
      console.error('Error syncing character metadata:', error);
    }
  }, [state.playerCharacters]);

  useEffect(() => {
    let saveTimeout;

    const debouncedSave = () => {
      try {
        const pcs = Array.from(state.playerCharacters.entries());
        const saveData = JSON.stringify(pcs);
        localStorage.setItem('dnd5e_player_characters', saveData);
      } catch (error) {
        console.error('Error in debounced save:', error);
      }
    };

    const saveAllCharacters = () => {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
      saveTimeout = setTimeout(debouncedSave, 1000);
    };

    saveAllCharacters();
    const interval = setInterval(debouncedSave, 5000);

    return () => {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
      clearInterval(interval);
    };
  }, [state.playerCharacters]);

  useEffect(() => {
    const showSaveNotification = () => {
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

      setTimeout(() => notification.style.opacity = '1', 10);

      setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => document.body.removeChild(notification), 300);
      }, 2000);
    };

    if (state.playerCharacters.size > 0) {
      showSaveNotification();
    }
  }, [state.playerCharacters]);

  useEffect(() => {
    const sheets = Array.from(state.pcSheets.entries());
    localStorage.setItem('dnd5e_pc_sheets', JSON.stringify(sheets));
  }, [state.pcSheets]);

  useEffect(() => {
    let isCancelled = false;

    const loadMap = async () => {
      try {
        // Load map geometry data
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

        // Automatically try to load corresponding wall data JSON
        if (!isCancelled) {
          try {
            // Try to load wall data for this map
            // Map name format: "cascade-pool-grasslands" -> "fvtt-Scene-cascade-pool-grasslands.json"
            const mapName = state.selectedMap.split('/').pop(); // Get last part of path
            const jsonFilename = `fvtt-Scene-${mapName}.json`;

            const wallData = await loadJsonWallData(jsonFilename);
            if (wallData) {
              const parsedData = parseJsonWallData(wallData);
              if (parsedData) {
                console.log(`[Map Loader] Auto-loaded wall data: ${jsonFilename}`);
                dispatch({ type: 'LOAD_CUSTOM_JSON_WALLS', payload: parsedData });
              } else {
                // No valid wall data, clear custom walls
                dispatch({ type: 'CLEAR_ALL_WALLS' });
              }
            } else {
              // No wall data file found, clear custom walls silently
              dispatch({ type: 'CLEAR_ALL_WALLS' });
            }
          } catch (wallError) {
            // Wall data loading failed, just clear walls silently
            dispatch({ type: 'CLEAR_ALL_WALLS' });
          }
        }
      } catch (error) {
        if (!isCancelled) {
          console.error('Error loading map data:', error);
          dispatch({ type: 'LOAD_MAP_DATA', payload: { walls: [], doors: [], dimensions: null } });
          dispatch({ type: 'CLEAR_ALL_WALLS' });
        }
      }
    };
    loadMap();

    return () => {
      isCancelled = true;
    };
  }, [state.selectedMap]);

  useEffect(() => {
    const loadCoopHeroesAsync = async () => {
      if (state.playerCharacters.has('__NEEDS_COOP_HEROES__') && !coopHeroesLoadingRef.current) {
        coopHeroesLoadingRef.current = true;

        try {
          const coopHeroes = await getCoopHeroes();
          const updatedCharacters = new Map(state.playerCharacters);
          updatedCharacters.delete('__NEEDS_COOP_HEROES__');

          coopHeroes.forEach(hero => {
            updatedCharacters.set(hero.id, hero);
          });

          dispatch({
            type: 'SET_PLAYER_CHARACTERS',
            payload: updatedCharacters
          });
        } catch (error) {
          console.error('Error loading Co-op Heroes:', error);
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

  // Initialize NetworkManager with dispatch
  React.useEffect(() => {
    networkManager.init(dispatch);
  }, [dispatch]);

  // Define host-controlled settings keys
  const HOST_CONTROLLED_SETTINGS = [
    'visionSystem', 'fogExplorationMode', 'fogDimmedOpacity', 'fogOfWarEnabled',
    'gridTransparency', 'gridColor', 'showGrid', 'showMapWalls', 'physicalGridSize'
  ];

  // Handle REQUEST_GAME_STATE_FOR_SYNC - send full state to server for relay
  React.useEffect(() => {
    if (state.networkState.pendingGameStateSync && state.networkState.isHost) {
      // Package key game state for sync
      const hostSettings = {};
      HOST_CONTROLLED_SETTINGS.forEach(key => {
        if (state.settings[key] !== undefined) {
          hostSettings[key] = state.settings[key];
        }
      });

      const gameStatePayload = {
        selectedMap: state.selectedMap,
        gridSize: state.gridSize,
        gridOffsetX: state.gridOffsetX,
        gridOffsetY: state.gridOffsetY,
        gridConfiguration: state.gridConfiguration,
        characters: state.characters,
        enemies: state.enemies,
        visionSystem: state.visionSystem,
        combatState: state.combatState,
        turnOrder: state.turnOrder,
        currentTurnIndex: state.currentTurnIndex,
        rightPanel: {
          combatActive: state.rightPanel?.combatActive,
          combatants: state.rightPanel?.combatants || [],
          currentTurn: state.rightPanel?.currentTurn,
          round: state.rightPanel?.round
        },
        mapWalls: state.mapWalls,
        doors: state.doors,
        customWalls: state.customWalls,
        weatherEffects: state.weatherEffects,
        timeOfDay: state.timeOfDay,
        hostSettings
      };

      networkManager.sendFullGameState(gameStatePayload);

      // Clear the pending flag
      dispatch({ type: 'CLEAR_PENDING_GAME_STATE_SYNC' });
    }
  }, [state.networkState.pendingGameStateSync]);

  // Create action creators
  const actionCreators = {
    // Character actions
    selectCharacter: (char) => dispatch({ type: 'SELECT_CHARACTER', payload: char }),
    highlightEntity: (entityId) => dispatch({ type: 'HIGHLIGHT_ENTITY', payload: entityId }),
    moveCharacter: (gridX, gridY, charId = null) => {
      const targetId = charId || state.selectedChar?.id;
      if (state.networkState.connected && state.networkState.roomCode && targetId) {
        const entity = [...state.characters, ...state.enemies].find(e => e.id === targetId);
        if (entity) {
          networkManager.moveToken(targetId, gridX, gridY);
        }
      }
      return dispatch({ type: 'MOVE_CHARACTER', payload: { gridX, gridY, characterId: targetId } });
    },

    // Network actions
    connectToServer: (serverUrl, playerName) => {
      networkManager.connect(serverUrl, playerName);
    },
    hostRoom: (playerName, password = null) => {
      networkManager.hostRoom(playerName, password);
    },
    joinRoom: (roomCode, playerName, role = 'player', password = null) => {
      networkManager.joinRoom(roomCode, playerName, role, password);
    },
    leaveRoom: () => {
      networkManager.leaveRoom();
      dispatch({ type: 'LEAVE_ROOM' });
    },
    changeRole: (targetPlayerId, newRole) => {
      networkManager.changeRole(targetPlayerId, newRole);
    },
    changeLobbyRole: (targetPlayerId, newRole) => {
      networkManager.changeLobbyRole(targetPlayerId, newRole);
    },
    startGlobalSession: () => {
      networkManager.startGlobalSession();
    },
    openTunnel: () => {
      networkManager.openTunnel();
    },
    closeTunnel: () => {
      networkManager.closeTunnel();
    },
    getTunnelStatus: () => {
      networkManager.getTunnelStatus();
    },
    disconnectFromServer: () => {
      networkManager.disconnect();
    },

    // Network-aware combat actions
    startCombat: () => {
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

      const turnOrder = initiatives
        .sort((a, b) => b.initiative - a.initiative)
        .map(item => ({
          ...item.entity,
          initiative: item.initiative,
          hp: item.entity.hp ?? item.entity.hitPoints?.current ?? 10,
          maxHp: item.entity.maxHp ?? item.entity.hitPoints?.max ?? 10,
          themeColor: item.entity.themeColor || '#4A90E2',
          portraitPath: item.entity.portraitPath || item.entity.portrait
        }));

      if (state.networkState.connected && state.networkState.roomCode) {
        networkManager.startCombat(turnOrder);
      }

      dispatch({ type: 'START_COMBAT', payload: { turnOrder } });
    },

    addEnemy: (enemy) => {
      if (state.networkState.connected &&
        state.networkState.roomCode &&
        state.networkState.role === 'gamemaster') {
        networkManager.spawnToken(enemy, enemy.gridX, enemy.gridY);
      }
      return dispatch({ type: 'ADD_ENEMY', payload: enemy });
    },

    updateHealth: (charId, hp) => {
      if (state.networkState.connected && state.networkState.roomCode) {
        const entity = [...state.characters, ...state.enemies].find(e => e.id === charId);
        if (entity) {
          const maxHp = entity.maxHp || entity.hitPoints?.max || 10;
          networkManager.updateHealth(charId, hp, maxHp);
        }
      }
      return dispatch({ type: 'UPDATE_HEALTH', payload: { charId, hp } });
    },

    rollDice: (notation, result, type) => {
      if (state.networkState.connected && state.networkState.roomCode) {
        networkManager.diceRoll(notation, result, type);
      }
      return dispatch({ type: 'ADD_DICE_ROLL', payload: { notation, result, type } });
    },

    sendChatMessage: (message) => {
      if (state.networkState.connected && state.networkState.roomCode) {
        networkManager.chatMessage(message);
      }
      return dispatch({ type: 'ADD_CHAT_MESSAGE', payload: message });
    },

    revealMap: (area = 'all') => {
      if (state.networkState.connected &&
        state.networkState.roomCode &&
        state.networkState.role === 'gamemaster') {
        networkManager.revealMap(area);
      }
      return dispatch({ type: 'REVEAL_MAP', payload: { area } });
    },

    // Standard actions
    endCombat: () => {
      if (state.networkState.connected && state.networkState.roomCode) {
        networkManager.endCombat();
      }
      return dispatch({ type: 'END_COMBAT' });
    },
    advanceTurn: () => {
      if (state.networkState.connected && state.networkState.roomCode) {
        // Calculate what the next turn will be
        const nextTurn = (state.rightPanel.currentTurn + 1) % state.rightPanel.combatants.length;
        const nextRound = nextTurn === 0 ? state.rightPanel.round + 1 : state.rightPanel.round;
        networkManager.nextTurn(nextTurn, nextRound);
      }
      return dispatch({ type: 'ADVANCE_TURN' });
    },
    incrementActions: () => dispatch({ type: 'INCREMENT_ACTIONS' }),

    updateHudPosition: (charId, x, y) => dispatch({ type: 'UPDATE_HUD_POSITION', payload: { charId, x, y } }),
    toggleHudFlip: (charId) => dispatch({ type: 'TOGGLE_HUD_FLIP', payload: { charId } }),
    resetHudPositions: () => dispatch({ type: 'RESET_HUD_POSITIONS' }),
    updateHudSettings: (corner, settings) => dispatch({ type: 'UPDATE_HUD_SETTINGS', payload: { corner, settings } }),
    updateStamina: (charId, sp) => dispatch({ type: 'UPDATE_STAMINA', payload: { charId, sp } }),
    updateSettings: async (settings) => {
      try {
        if (window.electronAPI) {
          await window.electronAPI.updateSettings(settings);
        }
        dispatch({ type: 'UPDATE_SETTINGS', payload: settings });

        // Broadcast host-controlled settings to clients if we are the host/GM
        if (state.networkState?.connected && state.networkState?.roomCode && state.networkState?.isHost) {
          // Check if any host-controlled settings were changed
          const hostControlledChanges = {};
          let hasHostChanges = false;
          for (const key of HOST_CONTROLLED_SETTINGS) {
            if (key in settings) {
              hostControlledChanges[key] = settings[key];
              hasHostChanges = true;
            }
          }
          if (hasHostChanges) {
            networkManager.sendHostSettings(hostControlledChanges);
          }

          // Also broadcast grid settings (legacy path)
          const gridSettings = {};
          const syncKeys = ['physicalGridSize', 'gridSize', 'gridOffsetX', 'gridOffsetY'];
          let shouldSync = false;
          for (const key of syncKeys) {
            if (key in settings) {
              gridSettings[key] = settings[key];
              shouldSync = true;
            }
          }
          if (shouldSync) {
            networkManager.send({
              type: 'SYNC_GRID_SETTINGS',
              payload: gridSettings
            });
          }
        }
      } catch (error) {
        console.error('Error updating settings via IPC:', error);
        dispatch({ type: 'UPDATE_SETTINGS', payload: settings });
      }
    },
    updateGridConfiguration: (config) => {
      if (state.networkState?.connected && state.networkState?.roomCode && state.networkState?.role === 'gamemaster') {
        networkManager.send({
          type: 'UPDATE_GRID_CONFIG',
          payload: config
        });
      }
      return dispatch({ type: 'UPDATE_GRID_CONFIGURATION', payload: config });
    },

    setDragging: (isDragging, x, y) => dispatch({ type: 'SET_DRAGGING', payload: { isDragging, x, y } }),
    setMousePosition: (x, y) => dispatch({ type: 'SET_MOUSE_POSITION', payload: { x, y } }),
    toggleMovementGrid: (show) => dispatch({ type: 'TOGGLE_MOVEMENT_GRID', payload: show }),
    updateZoom: (scale) => dispatch({ type: 'UPDATE_ZOOM', payload: scale }),
    updatePan: (x, y) => dispatch({ type: 'UPDATE_PAN', payload: { x, y } }),
    resetZoom: () => dispatch({ type: 'RESET_ZOOM' }),

    updateFogOfWar: (fowData) => dispatch({ type: 'UPDATE_FOW', payload: fowData }),
    setVisionSystem: (system) => dispatch({ type: 'SET_VISION_SYSTEM', payload: system }),
    updateExploredCells: (cells) => dispatch({ type: 'UPDATE_EXPLORED_CELLS', payload: cells }),
    clearExploredCells: () => dispatch({ type: 'CLEAR_EXPLORED_CELLS' }),
    setMap: (mapName) => dispatch({ type: 'SET_MAP', payload: mapName }),
    toggleBattlemapRotation: () => dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' }),
    toggleDoor: (doorId) => dispatch({ type: 'TOGGLE_DOOR', payload: doorId }),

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
    addCombatant: (combatant) => {
      if (state.networkState.connected && state.networkState.roomCode) {
        networkManager.addCombatant(combatant);
      }
      return dispatch({ type: 'ADD_COMBATANT', payload: combatant });
    },
    removeCombatant: (id) => {
      if (state.networkState.connected && state.networkState.roomCode) {
        networkManager.removeCombatant(id);
      }
      return dispatch({ type: 'REMOVE_COMBATANT', payload: id });
    },
    updateCombatantHP: (id, hp) => dispatch({ type: 'UPDATE_COMBATANT_HP', payload: { id, hp } }),
    updateCombatantInitiative: (id, initiative) => {
      if (state.networkState.connected && state.networkState.roomCode) {
        networkManager.updateInitiative(id, initiative);
      }
      return dispatch({ type: 'UPDATE_COMBATANT_INITIATIVE', payload: { id, initiative } });
    },
    pinToken: (id) => dispatch({ type: 'PIN_TOKEN', payload: { id } }),
    removeCharacter: (id) => dispatch({ type: 'REMOVE_CHARACTER', payload: id }),
    addCharacterToken: (character) => {
      if (state.networkState.connected && state.networkState.roomCode) {
        networkManager.spawnToken(character, character.gridX, character.gridY);
      }
      return dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: character });
    },

    toggleMenu: (isOpen, orientation) => dispatch({ type: 'TOGGLE_MENU', payload: { isOpen, orientation } }),
    setMenuOrientation: (orientation) => dispatch({ type: 'SET_MENU_ORIENTATION', payload: orientation }),
    toggleMusicWidget: () => dispatch({ type: 'TOGGLE_MUSIC_WIDGET' }),
    updateMusicPlayerState: (updates) => dispatch({ type: 'UPDATE_MUSIC_PLAYER_STATE', payload: updates }),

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

    changeTokenSize: (entityId, newSize) => dispatch({ type: 'CHANGE_TOKEN_SIZE', payload: { entityId, newSize } }),
    addToCombat: (entityId) => dispatch({ type: 'ADD_TO_COMBAT', payload: { entityId } }),
    removeFromCombat: (entityId) => dispatch({ type: 'REMOVE_FROM_COMBAT', payload: { entityId } }),
    removeToken: (entityId) => dispatch({ type: 'REMOVE_TOKEN', payload: { entityId } }),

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

    setDummyTokenMode: (enabled) => dispatch({ type: 'SET_DUMMY_TOKEN_MODE', payload: enabled }),
    updateDummyTokenConfig: (config) => dispatch({ type: 'UPDATE_DUMMY_TOKEN_CONFIG', payload: config }),
    updateDummyTokens: (tokens) => dispatch({ type: 'UPDATE_DUMMY_TOKENS', payload: tokens }),
    clearAllDummyTokens: () => dispatch({ type: 'CLEAR_ALL_DUMMY_TOKENS' }),
    bindDummyTokenEntity: (slotIndex, entityId) => dispatch({ type: 'BIND_DUMMY_TOKEN_ENTITY', payload: { slotIndex, entityId } }),
    setPendingAIMove: (data) => dispatch({ type: 'SET_PENDING_AI_MOVE', payload: data }),
    confirmAIMove: (dummyTokenId) => dispatch({ type: 'CONFIRM_AI_MOVE', payload: { dummyTokenId } }),
    clearPendingAIMove: (dummyTokenId) => dispatch({ type: 'CLEAR_PENDING_AI_MOVE', payload: { dummyTokenId } }),

    startDemoMode: () => dispatch({ type: 'START_DEMO_MODE' }),
    endDemoMode: () => dispatch({ type: 'END_DEMO_MODE' }),
    startGauntletMode: () => dispatch({ type: 'START_GAUNTLET_MODE' }),
    endGauntletMode: () => dispatch({ type: 'END_GAUNTLET_MODE' }),
    startAdventureMode: () => dispatch({ type: 'START_ADVENTURE_MODE' }),
    endAdventureMode: () => dispatch({ type: 'END_ADVENTURE_MODE' }),
    startFactionWars: () => dispatch({ type: 'START_FACTION_WARS' }),
    endFactionWars: () => dispatch({ type: 'STOP_FACTION_WARS' }),
    updateAdventureState: (payload) => dispatch({ type: 'UPDATE_ADVENTURE_STATE', payload }),
    updateGauntletState: (payload) => dispatch({ type: 'UPDATE_GAUNTLET_STATE', payload }),
    addCrowdFavor: (amount) => dispatch({ type: 'ADD_CROWD_FAVOR', payload: amount }),
    assignSecretGoal: (characterId, goal) => dispatch({ type: 'ASSIGN_SECRET_GOAL', payload: { characterId, goal } }),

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

    registerScreenshotCallback: (callback) => { screenshotCallbackRef.current = callback; },
    captureScreenshot: async () => {
      if (screenshotCallbackRef.current) {
        return await screenshotCallbackRef.current();
      }
      return null;
    },

    // Weather effects actions (legacy single-effect)
    setWeatherEffect: (type, intensity) => dispatch({
      type: 'SET_WEATHER_EFFECT',
      payload: { type, intensity }
    }),
    clearWeather: () => {
      weatherManagerRef.current?.clearAllEffects();
      dispatch({ type: 'CLEAR_WEATHER' });
    },
    toggleWeatherMenu: (isOpen) => dispatch({ type: 'TOGGLE_WEATHER_MENU', payload: isOpen }),
    setWeatherPerspective: (perspective) => {
      weatherManagerRef.current?.setPerspectiveMode(perspective);
    },
    getWeatherPerspective: () => {
      return weatherManagerRef.current?.getPerspectiveMode() || 'side-view';
    },

    // Multi-effect weather actions
    toggleWeatherEffect: (effectType, enabled) => {
      if (enabled) {
        const settings = state.weatherEffects?.[effectType] || {};
        weatherManagerRef.current?.enableEffect(effectType, settings);
      } else {
        weatherManagerRef.current?.disableEffect(effectType);
      }
      dispatch({ type: 'TOGGLE_WEATHER_EFFECT', payload: { effectType, enabled } });
    },
    setEffectIntensity: (effectType, intensity) => {
      weatherManagerRef.current?.setEffectIntensity(effectType, intensity);
      dispatch({ type: 'SET_EFFECT_INTENSITY', payload: { effectType, intensity } });
    },
    setEffectScale: (effectType, scale) => {
      weatherManagerRef.current?.setEffectScale(effectType, scale);
      dispatch({ type: 'SET_EFFECT_SCALE', payload: { effectType, scale } });
    },
    setEffectPerspective: (effectType, perspective) => {
      weatherManagerRef.current?.setEffectPerspective(effectType, perspective);
      dispatch({ type: 'SET_EFFECT_PERSPECTIVE', payload: { effectType, perspective } });
    },
    setWeatherEffects: (effects) => {
      weatherManagerRef.current?.setEffects(effects);
      dispatch({ type: 'SET_WEATHER_EFFECTS', payload: effects });
    },

    // Time of Day actions
    setTimeOfDay: (preset) => {
      timeOfDayManagerRef.current?.setPreset(preset);
      dispatch({ type: 'SET_TIME_OF_DAY', payload: { preset } });
    },
    setCustomDarkness: (darkness) => {
      timeOfDayManagerRef.current?.setCustomDarkness(darkness);
      dispatch({ type: 'SET_CUSTOM_DARKNESS', payload: darkness });
    },
    setTimeOfDayEnabled: (enabled) => {
      timeOfDayManagerRef.current?.setEnabled(enabled);
      dispatch({ type: 'SET_TIME_OF_DAY_ENABLED', payload: enabled });
    }
  };

  // Computed properties that merge custom walls with map walls/doors
  // customWalls are already in FVTT format (created by createWall() with .c, .move, .sight, .door)
  const allWalls = React.useMemo(() => {
    const customWalls = state.customWalls || [];
    const mapWalls = state.mapWalls || [];

    // Deduplicate: customWalls may include mapWalls (merged on ENTER_WALL_DRAWING_MODE)
    const customIds = new Set(customWalls.map(w => w._id));
    const uniqueMapWalls = mapWalls.filter(w => !customIds.has(w._id));

    return [...uniqueMapWalls, ...customWalls];
  }, [state.mapWalls, state.customWalls]);

  const allDoors = React.useMemo(() => {
    const doors = state.doors || [];
    const customWalls = state.customWalls || [];

    // customWalls are already in FVTT format, filter for door-type entries
    const customDoors = customWalls.filter(wall => wall.door === 1 || wall.door === 2);

    // Deduplicate
    const customDoorIds = new Set(customDoors.map(d => d._id));
    const uniqueDoors = doors.filter(d => !customDoorIds.has(d._id));

    return [...uniqueDoors, ...customDoors];
  }, [state.doors, state.customWalls]);

  const value = {
    state,
    dispatch,
    animationManager: animationManagerRef.current,
    weatherManager: weatherManagerRef.current,
    timeOfDayManager: timeOfDayManagerRef.current,
    allWalls,
    allDoors,
    ...coordinateUtils,
    ...actionCreators
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};
