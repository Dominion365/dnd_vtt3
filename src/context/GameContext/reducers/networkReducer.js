/**
 * Network Reducer - Handles all network-related actions
 * Connection management, role changes, room management
 */

const hasGameStatePayload = (gameState) => (
  gameState &&
  Object.keys(gameState).some((key) => key !== 'lastFullSyncAt')
);

const applyNetworkGameState = (state, gameState) => {
  const gs = gameState || {};
  const newState = { ...state };

  if (gs.selectedMap) newState.selectedMap = gs.selectedMap;

  if (gs.gridSize !== undefined) newState.gridSize = gs.gridSize;
  if (gs.gridOffsetX !== undefined) newState.gridOffsetX = gs.gridOffsetX;
  if (gs.gridOffsetY !== undefined) newState.gridOffsetY = gs.gridOffsetY;
  if (gs.gridConfiguration) newState.gridConfiguration = { ...newState.gridConfiguration, ...gs.gridConfiguration };

  if (gs.characters) newState.characters = gs.characters;
  if (gs.enemies) newState.enemies = gs.enemies;
  if (gs.floorItems) newState.floorItems = gs.floorItems;
  if (gs.floorItemCaches) newState.floorItemCaches = gs.floorItemCaches;
  if (gs.pendingFloorItemPickup !== undefined) newState.pendingFloorItemPickup = gs.pendingFloorItemPickup;

  if (gs.hostSettings) {
    newState.settings = { ...newState.settings, ...gs.hostSettings };
    newState.networkState = {
      ...newState.networkState,
      hostSettings: gs.hostSettings
    };
  }

  if (gs.visionSystem) newState.visionSystem = gs.visionSystem;
  if (gs.combatState) newState.combatState = gs.combatState;
  if (gs.turnOrder) newState.turnOrder = gs.turnOrder;
  if (gs.currentTurnIndex !== undefined) newState.currentTurnIndex = gs.currentTurnIndex;
  if (gs.rightPanel) newState.rightPanel = { ...newState.rightPanel, ...gs.rightPanel };

  if (gs.mapWalls) newState.mapWalls = gs.mapWalls;
  if (gs.doors) newState.doors = gs.doors;
  if (gs.customWalls) newState.customWalls = gs.customWalls;
  if (gs.mapZones) newState.mapZones = gs.mapZones;

  if (gs.weatherEffects) newState.weatherEffects = gs.weatherEffects;
  if (gs.timeOfDay) newState.timeOfDay = gs.timeOfDay;

  if (gs.demoModeActive !== undefined) newState.demoModeActive = gs.demoModeActive;
  if (gs.gauntletModeActive !== undefined) newState.gauntletModeActive = gs.gauntletModeActive;
  if (gs.adventureModeActive !== undefined) newState.adventureModeActive = gs.adventureModeActive;
  if (gs.factionWarsModeActive !== undefined) newState.factionWarsModeActive = gs.factionWarsModeActive;
  if (gs.gauntletState) newState.gauntletState = { ...newState.gauntletState, ...gs.gauntletState };
  if (gs.adventureState) newState.adventureState = { ...newState.adventureState, ...gs.adventureState };
  if (gs.crowdFavor) newState.crowdFavor = gs.crowdFavor;
  if (gs.turnState) newState.turnState = gs.turnState;
  if (gs.combatLog) newState.combatLog = gs.combatLog;
  if (gs.activeEffects) newState.activeEffects = gs.activeEffects;
  if (gs.concentratingCharacters) newState.concentratingCharacters = gs.concentratingCharacters;

  return newState;
};

export const networkReducer = (state, action) => {
  switch (action.type) {
    case 'NETWORK_CONNECTING':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          connecting: true,
          connectionError: null
        }
      };

    case 'NETWORK_CONNECTED':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          connected: true,
          connecting: false,
          playerId: action.payload.playerId,
          connectionError: null,
          lastPing: Date.now()
        }
      };

    case 'NETWORK_DISCONNECTED':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          connected: false,
          connecting: false,
          connectionError: action.payload?.reason || 'Disconnected',
          serverPlayers: []
        }
      };

    case 'NETWORK_ERROR':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          connecting: false,
          connectionError: action.payload.message
        }
      };

    case 'ROOM_CREATED':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          roomCode: action.payload.roomCode,
          roomPassword: action.payload.password,
          isHost: true,
          role: action.payload.role,
          hostId: action.payload.hostId,
          players: [{ id: action.payload.hostId, name: 'You', role: action.payload.role, latency: null }]
        },
        networkPermissions: action.payload.permissions
      };

    case 'ROOM_JOINED': {
      const joinedState = {
        ...state,
        networkState: {
          ...state.networkState,
          roomCode: action.payload.roomCode,
          role: action.payload.role,
          players: action.payload.roomState.players,
          hostId: action.payload.roomState.hostId,
          isHost: action.payload.roomState.hostId === state.networkState.playerId
        },
        networkPermissions: action.payload.permissions
      };
      const roomGameState = action.payload.roomState?.gameState;
      return hasGameStatePayload(roomGameState)
        ? applyNetworkGameState(joinedState, roomGameState)
        : joinedState;
    }

    case 'PLAYER_JOINED':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          players: [...state.networkState.players, {
            id: action.payload.playerId,
            name: action.payload.name,
            role: action.payload.role,
            latency: null
          }]
        }
      };

    case 'PLAYER_LEFT':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          players: state.networkState.players.filter(p => p.id !== action.payload.playerId)
        }
      };

    case 'HOST_CHANGED':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          hostId: action.payload.newHostId,
          isHost: action.payload.newHostId === state.networkState.playerId
        }
      };

    case 'ROLE_CHANGED':
      // If this is about the current user, update their role and permissions
      if (action.payload.playerId === state.networkState.playerId) {
        return {
          ...state,
          networkState: {
            ...state.networkState,
            role: action.payload.newRole
          },
          networkPermissions: action.payload.permissions
        };
      }

      // Otherwise just update the player list
      return {
        ...state,
        networkState: {
          ...state.networkState,
          players: state.networkState.players.map(p =>
            p.id === action.payload.playerId
              ? { ...p, role: action.payload.newRole }
              : p
          )
        }
      };

    case 'YOUR_ROLE_UPDATED':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          role: action.payload.role
        },
        networkPermissions: action.payload.permissions
      };

    case 'SERVER_PLAYERS':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          serverPlayers: action.payload.players
        }
      };

    case 'PLAYER_NAME_CHANGED':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          players: state.networkState.players.map(p =>
            p.id === action.payload.playerId
              ? { ...p, name: action.payload.name }
              : p
          )
        }
      };

    case 'PLAYER_LATENCY_UPDATE':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          players: state.networkState.players.map(p =>
            p.id === action.payload.playerId
              ? { ...p, latency: action.payload.latency }
              : p
          )
        }
      };

    case 'LEAVE_ROOM':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          roomCode: null,
          roomPassword: null,
          isHost: false,
          role: null,
          players: [],
          hostId: null
        },
        networkPermissions: {
          canViewMap: true,
          canViewTokens: true,
          canViewHealth: true,
          canMoveTokens: true,
          canSpawnMonsters: false,
          canControlCombat: false,
          canSeeExactHP: false,
          canOverrideFog: false
        }
      };

    case 'UPDATE_SERVER_URL':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          serverUrl: action.payload.url
        }
      };

    case 'PING_RECEIVED':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          lastPing: Date.now()
        }
      };

    case 'TUNNEL_STATUS_UPDATE':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          tunnel: {
            status: action.payload.status || 'closed',
            url: action.payload.url || null,
            wsUrl: action.payload.wsUrl || null,
            error: action.payload.error || null
          }
        }
      };

    case 'SYNC_NETWORK_GAME_STATE':
      return applyNetworkGameState(state, action.payload);

    case 'APPLY_HOST_SETTINGS': {
      // Host changed settings that clients must follow
      const hostSettings = action.payload;
      return {
        ...state,
        settings: { ...state.settings, ...hostSettings },
        networkState: {
          ...state.networkState,
          hostSettings: { ...(state.networkState.hostSettings || {}), ...hostSettings }
        }
      };
    }

    case 'REQUEST_GAME_STATE_FOR_SYNC':
      // This is handled in GameProvider via useEffect, not in reducer
      // Just mark that a sync was requested
      return {
        ...state,
        networkState: {
          ...state.networkState,
          pendingGameStateSync: true
        }
      };

    case 'CLEAR_PENDING_GAME_STATE_SYNC':
      return {
        ...state,
        networkState: {
          ...state.networkState,
          pendingGameStateSync: false
        }
      };

    // Game state updates from network
    case 'REMOTE_TOKEN_MOVE':
      // Only apply if we're not the one moving (avoid conflicts)
      if (action.payload.movedBy === state.networkState.playerId) {
        return state;
      }

      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.tokenId
            ? { ...char, gridX: action.payload.gridX, gridY: action.payload.gridY }
            : char
        ),
        enemies: state.enemies.map(enemy =>
          enemy.id === action.payload.tokenId
            ? { ...enemy, gridX: action.payload.gridX, gridY: action.payload.gridY }
            : enemy
        ),
        // Clear any remote drag state for this token
        remoteDragState: state.remoteDragState
          ? Object.fromEntries(
              Object.entries(state.remoteDragState).filter(([key]) => key !== action.payload.tokenId)
            )
          : {},
        // Signal that fog of war needs recalculation after remote move
        fogRecalcTrigger: Date.now()
      };

    case 'REMOTE_TOKEN_DRAGGING':
      // Only apply if we're not the one dragging
      if (action.payload.movedBy === state.networkState.playerId) {
        return state;
      }

      return {
        ...state,
        remoteDragState: {
          ...(state.remoteDragState || {}),
          [action.payload.tokenId]: {
            gridX: action.payload.gridX,
            gridY: action.payload.gridY,
            movedBy: action.payload.movedBy
          }
        },
        // Signal fog recalc for remote drag updates
        fogRecalcTrigger: Date.now()
      };

    case 'REMOTE_TOKEN_DRAG_END':
      // Clear drag state for this token
      if (action.payload.movedBy === state.networkState.playerId) {
        return state;
      }

      return {
        ...state,
        remoteDragState: state.remoteDragState
          ? Object.fromEntries(
              Object.entries(state.remoteDragState).filter(([key]) => key !== action.payload.tokenId)
            )
          : {}
      };

    case 'REMOTE_TOKEN_SPAWN': {
      const { tokenData, gridX, gridY } = action.payload;
      const newToken = { ...tokenData, gridX, gridY };

      if (newToken.isPlayer) {
        // Prevent duplicate player tokens
        if (state.characters.some(c => c.id === newToken.id)) {
          return state;
        }
        return {
          ...state,
          characters: [...state.characters, newToken]
        };
      } else {
        // Prevent duplicate enemy tokens
        if (state.enemies.some(e => e.id === newToken.id)) {
          return state;
        }
        return {
          ...state,
          enemies: [...state.enemies, newToken]
        };
      }
    }

    case 'REMOTE_MONSTER_SPAWN':
      return {
        ...state,
        enemies: [...state.enemies, action.payload]
      };

    case 'REMOTE_HEALTH_UPDATE':
      const updateEntityHealth = (entity) => {
        if (entity.id !== action.payload.entityId) return entity;

        const newHp = action.payload.hp;
        const maxHp = action.payload.maxHp || entity.maxHp || entity.hitPoints?.max;

        // Update both hp and hitPoints formats
        return {
          ...entity,
          hp: newHp,
          hitPoints: entity.hitPoints ? {
            ...entity.hitPoints,
            current: newHp,
            max: maxHp
          } : undefined,
          maxHp: maxHp
        };
      };

      return {
        ...state,
        characters: state.characters.map(updateEntityHealth),
        enemies: state.enemies.map(updateEntityHealth),
        turnOrder: state.turnOrder.map(updateEntityHealth)
      };

    case 'REMOTE_COMBAT_START':
      return {
        ...state,
        combatState: 'active',
        turnOrder: action.payload.turnOrder,
        currentTurnIndex: 0,
        rightPanel: {
          ...state.rightPanel,
          combatActive: true,
          round: 1,
          currentTurn: 0,
          combatants: action.payload.turnOrder
        }
      };

    case 'REMOTE_COMBAT_ENDED':
      return {
        ...state,
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1,
        rightPanel: {
          ...state.rightPanel,
          combatActive: false,
          currentTurn: 0,
          round: 1,
          combatants: []
        }
      };

    case 'REMOTE_COMBATANT_ADDED':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: [...state.rightPanel.combatants, action.payload.combatant]
        }
      };

    case 'REMOTE_COMBATANT_REMOVED':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: state.rightPanel.combatants.filter(c => c.id !== action.payload.id)
        }
      };

    case 'REMOTE_INITIATIVE_UPDATED': {
      const updatedCombatants = state.rightPanel.combatants.map(c =>
        c.id === action.payload.id ? { ...c, initiative: action.payload.initiative } : c
      );
      updatedCombatants.sort((a, b) => b.initiative - a.initiative);
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          combatants: updatedCombatants
        }
      };
    }

    case 'REMOTE_TURN_ADVANCED':
      return {
        ...state,
        currentTurnIndex: action.payload.currentTurn,
        rightPanel: {
          ...state.rightPanel,
          currentTurn: action.payload.currentTurn,
          round: action.payload.round
        }
      };

    case 'REMOTE_DICE_ROLL':
      // Add to right panel logs
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          diceRolls: [...state.rightPanel.diceRolls, {
            id: Date.now(),
            type: 'network',
            sender: action.payload.playerName,
            content: `${action.payload.playerName} rolled ${action.payload.notation}: ${action.payload.result}`,
            rollData: action.payload,
            timestamp: action.payload.timestamp
          }]
        }
      };

    case 'REMOTE_CHAT_MESSAGE':
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [...state.rightPanel.chatLogs, {
            id: Date.now(),
            type: 'chat',
            sender: action.payload.playerName,
            content: action.payload.message,
            timestamp: action.payload.timestamp
          }]
        }
      };

    case 'REMOTE_MAP_REVEAL':
      // Gamemaster can see everything, others get fog updates
      if (state.networkState.role === 'gamemaster' || state.networkState.role === 'observer') {
        return state; // No fog for GM/Observer
      }

      // For players, we would update explored cells here
      // This is a simplified version - full implementation would update fog of war
      return {
        ...state,
        settings: {
          ...state.settings,
          fogOfWarEnabled: true
        }
      };

    default:
      return null; // Return null to indicate action wasn't handled
  }
};
