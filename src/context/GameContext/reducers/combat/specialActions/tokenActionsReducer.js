/**
 * Token Actions Reducer - Handles token context menu and dominated creature control
 * Part of the specialActionsReducer refactoring
 */

import { getSizeScale, getSizeSpaceOccupation } from '../../../../../config/sizeModifiers';

export const tokenActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // TOKEN CONTEXT MENU ACTIONS
    // ========================================================================

    case 'CHANGE_TOKEN_SIZE': {
      const { entityId, newSize } = action.payload;

      // Get size configuration
      const sizeScale = getSizeScale(newSize) || 1.0;
      const sizeOccupation = getSizeSpaceOccupation(newSize);

      // Update entity size in characters array
      const updatedCharacters = state.characters.map(char => {
        if (char.id === entityId) {
          return {
            ...char,
            size: newSize,
            sizeScale: sizeScale,
            sizeOccupation: sizeOccupation
          };
        }
        return char;
      });

      // Update entity size in enemies array
      const updatedEnemies = state.enemies.map(enemy => {
        if (enemy.id === entityId) {
          return {
            ...enemy,
            size: newSize,
            sizeScale: sizeScale,
            sizeOccupation: sizeOccupation
          };
        }
        return enemy;
      });

      // Update entity size in turnOrder if present
      const updatedTurnOrder = state.turnOrder.map(entity => {
        if (entity.id === entityId) {
          return {
            ...entity,
            size: newSize,
            sizeScale: sizeScale,
            sizeOccupation: sizeOccupation
          };
        }
        return entity;
      });

      return {
        ...state,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: updatedTurnOrder
      };
    }

    case 'ADD_TO_COMBAT': {
      const { entityId } = action.payload;

      // Find the entity in characters or enemies
      const entity = state.characters.find(c => c.id === entityId) ||
                     state.enemies.find(e => e.id === entityId);

      if (!entity) {
        console.warn('[Combat] ADD_TO_COMBAT: Entity not found:', entityId);
        return state;
      }

      // Check if entity is already in combat (check both turnOrder and rightPanel.combatants)
      const alreadyInTurnOrder = state.turnOrder.some(e => e.id === entityId);
      const alreadyInRightPanel = state.rightPanel?.combatants?.some(c => c.id === entityId);
      if (alreadyInTurnOrder && alreadyInRightPanel) {
        return state;
      }

      // Roll initiative for the entity
      const initiativeRoll = Math.floor(Math.random() * 20) + 1;
      // Get DEX modifier from various possible data structures
      const dexMod = entity.stats?.dexterity?.modifier ?? 
                     entity.abilityScores?.dexterity?.modifier ??
                     (entity.abilityScores?.dexterity?.score ? Math.floor((entity.abilityScores.dexterity.score - 10) / 2) : 0) ??
                     (entity.dex ? Math.floor((entity.dex - 10) / 2) : 0) ??
                     0;
      const initiative = initiativeRoll + dexMod;

      // Extract HP from various possible data structures
      // Handle object HP format (5e-tools): {average: 50, formula: "5d10+20"}
      let currentHp;
      if (typeof entity.hp === 'number') {
        currentHp = entity.hp;
      } else if (entity.hp?.current !== undefined) {
        currentHp = entity.hp.current;
      } else if (entity.hp?.average !== undefined) {
        currentHp = entity.hp.average;
      } else if (entity.hitPoints?.current !== undefined) {
        currentHp = entity.hitPoints.current;
      } else if (entity.currentHp !== undefined) {
        currentHp = entity.currentHp;
      } else {
        currentHp = 10;
      }
      
      let maxHp;
      if (typeof entity.maxHp === 'number') {
        maxHp = entity.maxHp;
      } else if (entity.hitPoints?.max !== undefined) {
        maxHp = entity.hitPoints.max;
      } else if (entity.hpMax !== undefined) {
        maxHp = entity.hpMax;
      } else if (entity.hp?.max !== undefined) {
        maxHp = entity.hp.max;
      } else if (entity.hp?.average !== undefined) {
        maxHp = entity.hp.average;
      } else {
        maxHp = currentHp;
      }
      
      // Extract AC from various possible data structures
      let ac = 10;
      if (typeof entity.ac === 'number') {
        ac = entity.ac;
      } else if (Array.isArray(entity.ac) && entity.ac.length > 0) {
        // D&D 5e format: [{ac: 15, from: ["natural armor"]}]
        const acEntry = entity.ac[0];
        ac = typeof acEntry === 'object' ? (acEntry.ac ?? 10) : (acEntry ?? 10);
      } else if (entity.armorClass?.base) {
        ac = entity.armorClass.base + (entity.armorClass.shield ?? 0) + (entity.armorClass.bonus ?? 0);
      }

      // Determine entity type for styling
      let combatantType = 'enemy';
      if (entity.isPlayer || entity.type === 'PC' || state.characters.some(c => c.id === entityId && c.isPlayer)) {
        combatantType = 'player';
      } else if (entity.type === 'npc' || entity.isNPC) {
        combatantType = 'npc';
      }

      // Get portrait from various possible sources
      const portrait = entity.portraitPath ?? entity.portrait ?? entity.token ?? entity.img ?? null;

      // Create combatant object for rightPanel
      const newCombatant = {
        id: entity.id,
        name: entity.name || entity.role || 'Unknown',
        type: combatantType,
        hp: currentHp,
        maxHp: maxHp,
        ac: ac,
        initiative: initiative,
        initiativeRoll: initiativeRoll,
        conditions: entity.conditions || [],
        portrait: portrait,
        // Store original entity reference for additional data access
        entityRef: entityId
      };

      // Add to turn order
      const newTurnOrder = alreadyInTurnOrder ? state.turnOrder : [...state.turnOrder, {
        ...entity,
        initiative: initiative,
        initiativeRoll: initiativeRoll
      }];

      // Sort turn order by initiative (highest first)
      newTurnOrder.sort((a, b) => b.initiative - a.initiative);

      // Update the entity's combat status
      const updatedCharacters = state.characters.map(char => {
        if (char.id === entityId) {
          return { ...char, inCombat: true };
        }
        return char;
      });

      const updatedEnemies = state.enemies.map(enemy => {
        if (enemy.id === entityId) {
          return { ...enemy, inCombat: true };
        }
        return enemy;
      });

      // Add to rightPanel.combatants as well
      const currentCombatants = state.rightPanel?.combatants || [];
      const newRightPanelCombatants = alreadyInRightPanel 
        ? currentCombatants 
        : [...currentCombatants, newCombatant];
      
      // Sort rightPanel combatants by initiative too
      newRightPanelCombatants.sort((a, b) => b.initiative - a.initiative);

      return {
        ...state,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: newTurnOrder,
        combatState: state.combatState === 'inactive' ? 'active' : state.combatState,
        rightPanel: {
          ...state.rightPanel,
          combatants: newRightPanelCombatants,
          combatActive: true
        }
      };
    }

    case 'REMOVE_FROM_COMBAT': {
      const { entityId } = action.payload;

      // Remove from turn order
      const newTurnOrder = state.turnOrder.filter(entity => entity.id !== entityId);

      // Remove from rightPanel.combatants as well
      const newRightPanelCombatants = (state.rightPanel?.combatants || []).filter(c => c.id !== entityId);

      // Update the entity's combat status
      const updatedCharacters = state.characters.map(char => {
        if (char.id === entityId) {
          return { ...char, inCombat: false };
        }
        return char;
      });

      const updatedEnemies = state.enemies.map(enemy => {
        if (enemy.id === entityId) {
          return { ...enemy, inCombat: false };
        }
        return enemy;
      });

      // If combat is now empty, end combat
      const combatStillActive = newTurnOrder.length > 0;
      const newCombatState = combatStillActive ? state.combatState : 'inactive';

      return {
        ...state,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: newTurnOrder,
        combatState: newCombatState,
        currentTurnIndex: newTurnOrder.length > 0 ? Math.min(state.currentTurnIndex, newTurnOrder.length - 1) : -1,
        rightPanel: {
          ...state.rightPanel,
          combatants: newRightPanelCombatants,
          combatActive: newRightPanelCombatants.length > 0
        }
      };
    }

    case 'REMOVE_TOKEN': {
      const { entityId } = action.payload;

      // Remove from characters or enemies array
      const updatedCharacters = state.characters.filter(char => char.id !== entityId);
      const updatedEnemies = state.enemies.filter(enemy => enemy.id !== entityId);

      // Remove from turn order if in combat
      const updatedTurnOrder = state.turnOrder.filter(entity => entity.id !== entityId);

      // Remove from rightPanel.combatants as well
      const updatedRightPanelCombatants = (state.rightPanel?.combatants || []).filter(c => c.id !== entityId);

      // If the removed entity was the current turn, adjust current turn index
      let newCurrentTurnIndex = state.currentTurnIndex;
      if (state.turnOrder[state.currentTurnIndex]?.id === entityId) {
        newCurrentTurnIndex = Math.max(0, state.currentTurnIndex - 1);
        if (newCurrentTurnIndex >= updatedTurnOrder.length) {
          newCurrentTurnIndex = updatedTurnOrder.length - 1;
        }
      }

      // If combat is now empty, end combat
      const combatStillActive = updatedTurnOrder.length > 0;
      const newCombatState = combatStillActive ? state.combatState : 'inactive';

      // If the removed entity was selected, deselect it
      const newSelectedChar = state.selectedChar?.id === entityId ? null : state.selectedChar;

      return {
        ...state,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: updatedTurnOrder,
        currentTurnIndex: newCurrentTurnIndex,
        combatState: newCombatState,
        selectedChar: newSelectedChar,
        rightPanel: {
          ...state.rightPanel,
          combatants: updatedRightPanelCombatants,
          combatActive: updatedRightPanelCombatants.length > 0
        }
      };
    }

    // ========================================================================
    // DOMINATED CREATURE CONTROL ACTIONS (Charm/Dominate System)
    // ========================================================================
    
    case 'DOMINATE_CREATURE': {
      // Add a creature to the dominated creatures list
      const { creatureId, controllerId, controllerName, charmerId, spellName, spellId } = action.payload;
      
      return {
        ...state,
        dominatedCreatures: {
          ...state.dominatedCreatures,
          [creatureId]: {
            controllerId,
            controllerName,
            charmerId: charmerId || controllerId,
            spellName: spellName || 'Dominate',
            spellId: spellId || null,
            startRound: state.rightPanel?.round || 1
          }
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'creature_dominated',
            creatureId,
            controllerId,
            controllerName,
            spellName: spellName || 'Dominate',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RELEASE_DOMINATED_CREATURE': {
      // Remove a creature from the dominated creatures list
      const { creatureId, reason } = action.payload;
      const dominatedCreatures = { ...state.dominatedCreatures };
      const releasedCreature = dominatedCreatures[creatureId];
      delete dominatedCreatures[creatureId];
      
      return {
        ...state,
        dominatedCreatures,
        // Close popup if showing this creature
        dominatedCreatureState: state.dominatedCreatureState.creatureId === creatureId
          ? {
              active: false,
              creatureId: null,
              controllerId: null,
              controllerName: null,
              awaitingPlayerAction: false,
              selectedAction: null,
              selectedTarget: null,
              movementRemaining: 0,
              hasActed: false,
              hasMoved: false
            }
          : state.dominatedCreatureState,
        combatLog: releasedCreature ? [
          ...(state.combatLog || []),
          {
            type: 'creature_released',
            creatureId,
            reason: reason || 'released',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ] : state.combatLog
      };
    }
    
    case 'SHOW_DOMINATED_CREATURE_POPUP': {
      // Show the dominated creature control popup
      const { creatureId, controllerId, controllerName } = action.payload;
      
      // Find the creature to get its movement speed
      const creature = state.enemies?.find(e => e.id === creatureId) ||
                       state.characters?.find(c => c.id === creatureId);
      const speed = creature?.speed;
      const movementSpeed = typeof speed === 'object' ? (speed.walk || 30) : (speed || 30);
      
      return {
        ...state,
        dominatedCreatureState: {
          active: true,
          creatureId,
          controllerId,
          controllerName,
          awaitingPlayerAction: true,
          selectedAction: null,
          selectedTarget: null,
          movementRemaining: movementSpeed,
          hasActed: false,
          hasMoved: false
        }
      };
    }
    
    case 'HIDE_DOMINATED_CREATURE_POPUP': {
      return {
        ...state,
        dominatedCreatureState: {
          ...state.dominatedCreatureState,
          active: false,
          awaitingPlayerAction: false
        }
      };
    }
    
    case 'SET_DOMINATED_CREATURE_ACTION': {
      // Set the selected action for a dominated creature
      return {
        ...state,
        dominatedCreatureState: {
          ...state.dominatedCreatureState,
          selectedAction: action.payload.action,
          selectedTarget: action.payload.target || null
        }
      };
    }
    
    case 'DOMINATED_CREATURE_MOVE': {
      // Handle movement for a dominated creature
      const { creatureId, gridX, gridY, movementUsed } = action.payload;
      
      // Update creature position in enemies array
      const updatedEnemiesMove = state.enemies.map(enemy => {
        if (enemy.id === creatureId) {
          return { ...enemy, gridX, gridY };
        }
        return enemy;
      });
      
      // Also update in characters if needed (for dominated allies)
      const updatedCharactersMove = state.characters.map(char => {
        if (char.id === creatureId) {
          return { ...char, gridX, gridY };
        }
        return char;
      });
      
      // Update turn order positions
      const updatedTurnOrderMove = state.turnOrder.map(entity => {
        if (entity.id === creatureId) {
          return { ...entity, gridX, gridY };
        }
        return entity;
      });
      
      return {
        ...state,
        enemies: updatedEnemiesMove,
        characters: updatedCharactersMove,
        turnOrder: updatedTurnOrderMove,
        dominatedCreatureState: {
          ...state.dominatedCreatureState,
          movementRemaining: Math.max(0, state.dominatedCreatureState.movementRemaining - (movementUsed || 5)),
          hasMoved: true
        }
      };
    }
    
    case 'DOMINATED_CREATURE_ATTACK': {
      // Execute an attack from a dominated creature
      // The actual damage calculation is handled by WeaponSystem, this just updates state
      return {
        ...state,
        dominatedCreatureState: {
          ...state.dominatedCreatureState,
          hasActed: true,
          selectedAction: null,
          selectedTarget: null
        }
      };
    }
    
    case 'END_DOMINATED_CREATURE_TURN': {
      // End the dominated creature's turn and close popup
      return {
        ...state,
        dominatedCreatureState: {
          active: false,
          creatureId: null,
          controllerId: null,
          controllerName: null,
          awaitingPlayerAction: false,
          selectedAction: null,
          selectedTarget: null,
          movementRemaining: 0,
          hasActed: false,
          hasMoved: false
        }
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
