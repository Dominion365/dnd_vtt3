/**
 * Turn State Reducer - Turn-based action economy
 * Handles: turn state management, ready actions, help advantage, manual rolls, chat
 */
import { calculateEffectiveSpeed } from '../../../../utils/encumbranceUtils';

export const turnStateReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // TURN STATE ACTIONS
    // ========================================================================
    
    case 'UPDATE_TURN_STATE':
      // Update the action economy for the current turn
      return {
        ...state,
        turnState: {
          ...state.turnState,
          ...action.payload
        }
      };
    
    case 'RESET_TURN_STATE':
      // Reset turn state for a new turn
      const resetCharId = action.payload?.characterId;
      const resetChar = resetCharId 
        ? (state.characters.find(c => c.id === resetCharId) || 
           state.enemies.find(e => e.id === resetCharId) ||
           state.turnOrder.find(t => t.id === resetCharId))
        : null;
      
      // Use effective speed accounting for encumbrance
      const movementMax = calculateEffectiveSpeed(resetChar) || 30;
      
      return {
        ...state,
        turnState: {
          characterId: resetCharId,
          actionUsed: false,
          bonusActionUsed: false,
          reactionUsed: false,
          movementUsed: 0,
          movementMax: movementMax,
          freeObjectInteraction: false
        }
      };
    
    case 'USE_ACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          actionUsed: true
        }
      };
    
    case 'USE_BONUS_ACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        }
      };
    
    case 'USE_REACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        }
      };
    
    case 'USE_MOVEMENT':
      const movementAmount = action.payload?.amount || 5;
      return {
        ...state,
        turnState: {
          ...state.turnState,
          movementUsed: state.turnState.movementUsed + movementAmount
        }
      };
    
    case 'USE_SPELL_SLOT': {
      // Consume a spell slot from the caster's spellcasting
      const { characterId: spellCasterId, slotLevel } = action.payload;
      
      if (!spellCasterId || !slotLevel || slotLevel === 0) {
        // Cantrips don't use slots
        return state;
      }
      
      // Get the character from playerCharacters
      const casterPC = state.playerCharacters?.get(spellCasterId);
      if (!casterPC || !casterPC.spellcasting?.spellSlots) {
        console.warn('[USE_SPELL_SLOT] Character not found or has no spell slots:', spellCasterId);
        return state;
      }
      
      // Get current slot info
      const currentSlot = casterPC.spellcasting.spellSlots[slotLevel];
      if (!currentSlot) {
        console.warn('[USE_SPELL_SLOT] No slot at level:', slotLevel);
        return state;
      }
      
      // Calculate new slot count (handle both {current, max} and simple number format)
      const currentCount = currentSlot.current !== undefined ? currentSlot.current : currentSlot;
      const maxCount = currentSlot.max !== undefined ? currentSlot.max : currentSlot;
      
      if (currentCount <= 0) {
        console.warn('[USE_SPELL_SLOT] No slots remaining at level:', slotLevel);
        return state;
      }
      
      const newCount = currentCount - 1;
      
      // Build updated spellSlots
      const updatedSpellSlots = {
        ...casterPC.spellcasting.spellSlots,
        [slotLevel]: currentSlot.current !== undefined
          ? { ...currentSlot, current: newCount }
          : newCount
      };
      
      // Update the character in playerCharacters Map
      const updatedCaster = {
        ...casterPC,
        spellcasting: {
          ...casterPC.spellcasting,
          spellSlots: updatedSpellSlots
        }
      };
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      updatedPlayerCharacters.set(spellCasterId, updatedCaster);
      
      console.log(`[USE_SPELL_SLOT] ${casterPC.name} used level ${slotLevel} slot. Remaining: ${newCount}/${maxCount}`);
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          // Track that a leveled spell was cast this turn (one spell per turn rule)
          leveledSpellCastThisTurn: true
        }
      };
    }
    
    case 'USE_FREE_OBJECT_INTERACTION':
      return {
        ...state,
        turnState: {
          ...state.turnState,
          freeObjectInteraction: true
        }
      };
    
    // ========================================================================
    // READY ACTION STATE
    // ========================================================================
    
    case 'SET_READY_ACTION':
      // Store a readied action for a character
      const { characterId: readyCharId, readiedAction, trigger: readyTrigger, setAt } = action.payload;
      return {
        ...state,
        readiedActions: {
          ...state.readiedActions,
          [readyCharId]: {
            readiedAction,
            trigger: readyTrigger,
            setAt: setAt || Date.now(),
            // Track if the readied action has been used
            used: false
          }
        }
      };
    
    case 'REQUEST_MANUAL_ROLL':
      // Request manual dice input from a player
      return {
        ...state,
        pendingManualRoll: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'COMPLETE_MANUAL_ROLL':
      // Clear manual roll request after player inputs value
      return {
        ...state,
        pendingManualRoll: null
      };
    
    // NOTE: SHOW_3D_DICE is handled by uiReducer, not combatReducer
    // The uiReducer properly updates diceState with active, notation, rollTrigger, etc.
    
    case 'CLEAR_3D_DICE':
      return {
        ...state,
        pending3DDice: null
      };
    
    case 'ADD_CHAT_MESSAGE':
      // Add a message to the chat log (stored in rightPanel.chatLogs for ChatTab)
      return {
        ...state,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [
            ...(state.rightPanel?.chatLogs || []),
            {
              ...action.payload,
              id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              timestamp: action.payload.timestamp || Date.now()
            }
          ]
        }
      };
    
    case 'MOVE_ENTITY':
      // Move an entity to a new grid position
      const { entityId: moveEntityId, gridX: moveToX, gridY: moveToY, isPlayer: moveIsPlayer } = action.payload;
      
      const moveEntity = (entity) => {
        if (entity.id !== moveEntityId) return entity;
        return { ...entity, gridX: moveToX, gridY: moveToY };
      };
      
      return {
        ...state,
        characters: state.characters.map(moveEntity),
        enemies: state.enemies.map(moveEntity),
        turnOrder: state.turnOrder.map(moveEntity)
      };
    
    case 'TRIGGER_READY_ACTION':
      // Fire a readied action when its trigger condition is met
      const { characterId: triggerCharId } = action.payload;
      const readyActionState = state.readiedActions?.[triggerCharId];
      
      if (!readyActionState || readyActionState.used) {
        return state;
      }
      
      // Mark as used
      return {
        ...state,
        readiedActions: {
          ...state.readiedActions,
          [triggerCharId]: {
            ...readyActionState,
            used: true
          }
        }
      };
    
    case 'CLEAR_READY_ACTION':
      // Clear a readied action (e.g., at start of character's next turn)
      const { characterId: clearReadyCharId } = action.payload;
      const updatedReadiedActions = { ...state.readiedActions };
      delete updatedReadiedActions[clearReadyCharId];
      
      return {
        ...state,
        readiedActions: updatedReadiedActions
      };
    
    case 'CLEAR_ALL_READY_ACTIONS':
      // Clear all readied actions (e.g., at end of combat)
      return {
        ...state,
        readiedActions: {}
      };
    
    // ========================================================================
    // HELP ACTION STATE
    // ========================================================================
    
    case 'APPLY_HELP_ADVANTAGE':
      // Grant advantage to an ally from the Help action
      const { targetId: helpTargetId, helperId, duration: helpDuration } = action.payload;
      return {
        ...state,
        helpAdvantage: {
          ...state.helpAdvantage,
          [helpTargetId]: {
            helperId,
            grantedAt: Date.now(),
            duration: helpDuration || 1, // Lasts until target's next attack or end of helper's next turn
            used: false
          }
        }
      };
    
    case 'CONSUME_HELP_ADVANTAGE':
      // Use up the help advantage (when target makes their attack)
      const { targetId: consumeTargetId } = action.payload;
      const updatedHelpAdvantage = { ...state.helpAdvantage };
      delete updatedHelpAdvantage[consumeTargetId];
      
      return {
        ...state,
        helpAdvantage: updatedHelpAdvantage
      };
    
    case 'CLEAR_EXPIRED_HELP':
      // Clear help advantages that have expired
      const helpCurrentRound = state.rightPanel?.round || 1;
      const filteredHelp = {};
      
      Object.entries(state.helpAdvantage || {}).forEach(([targetId, helpData]) => {
        // Keep if not used and not expired
        if (!helpData.used) {
          filteredHelp[targetId] = helpData;
        }
      });
      
      return {
        ...state,
        helpAdvantage: filteredHelp
      };
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
