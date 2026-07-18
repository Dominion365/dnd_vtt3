/**
 * Targeting Reducer - Targeting modes and action confirmations
 * Handles: movement/targeting/interaction modes, pending actions, action result popups
 */

export const targetingReducer = (state, action) => {
  switch (action.type) {
    case 'CANCEL_ALL_MODES':
      return {
        ...state,
        movementMode: { active: false, characterId: null },
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
        interactionMode: { active: false, characterId: null, range: 0 },
        pendingMovement: null
      };
    
    case 'SET_PENDING_MOVEMENT':
      return {
        ...state,
        pendingMovement: action.payload
      };
    
    case 'CONFIRM_MOVEMENT': {
      const pendingMovement = state.pendingMovement;
      const fallbackMovementDistance = pendingMovement
        ? Math.max(
            Math.abs(pendingMovement.toX - pendingMovement.fromX),
            Math.abs(pendingMovement.toY - pendingMovement.fromY)
          ) * 5
        : 0;
      const movementDistance = Number.isFinite(action.payload?.movementDistance)
        ? action.payload.movementDistance
        : fallbackMovementDistance;
      const adventureExplorationActive = state.adventureModeActive &&
        state.adventureState?.step === 'active' &&
        state.combatState !== 'active' &&
        state.combatState !== 'rolling_initiative';
      const shouldTrackMovement = pendingMovement &&
        movementDistance > 0 &&
        state.turnState?.characterId === pendingMovement.characterId &&
        (state.gauntletModeActive || adventureExplorationActive || state.combatState === 'active');
      const nextTurnState = shouldTrackMovement
        ? {
            ...state.turnState,
            movementUsed: Math.min(
              state.turnState.movementMax ?? Number.POSITIVE_INFINITY,
              (state.turnState.movementUsed || 0) + movementDistance
            )
          }
        : state.turnState;

      return {
        ...state,
        turnState: nextTurnState,
        pendingMovement: null,
        movementMode: { active: false, characterId: null },
        actionsTakenThisTurn: (state.actionsTakenThisTurn || 0) + 1
      };
    }
    
    case 'CANCEL_PENDING_MOVEMENT':
      if (state.pendingMovement) {
        return {
          ...state,
          characters: state.characters.map(char =>
            char.id === state.pendingMovement.characterId
              ? { ...char, gridX: state.pendingMovement.fromX, gridY: state.pendingMovement.fromY }
              : char
          ),
          pendingMovement: null
        };
      }
      return { ...state, pendingMovement: null };
    
    // ========================================================================
    // PENDING ACTION SYSTEM (for attack/spell confirmation)
    // ========================================================================
    
    case 'SET_PENDING_ACTION':
      // Set a pending action that needs confirmation
      return {
        ...state,
        pendingAction: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'CONFIRM_PENDING_ACTION':
      // Confirm and clear the pending action (execution happens in component)
      return {
        ...state,
        pendingAction: null
      };
    
    case 'CANCEL_PENDING_ACTION':
      // Cancel the pending action without executing
      return {
        ...state,
        pendingAction: null,
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 }
      };
    
    case 'SHOW_ACTION_RESULT_POPUP':
      // Show the action result popup (on both top and bottom of screen)
      return {
        ...state,
        actionResultPopup: {
          visible: true,
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'HIDE_ACTION_RESULT_POPUP':
      return {
        ...state,
        actionResultPopup: null
      };
    
    case 'SHOW_AI_ACTION':
      // Show AI action notification (what the monster is doing)
      return {
        ...state,
        aiActionNotification: {
          ...action.payload,
          timestamp: Date.now()
        }
      };
    
    case 'HIDE_AI_ACTION':
      return {
        ...state,
        aiActionNotification: null
      };
    
    case 'RELOAD_WEAPON':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.characterId
            ? {
                ...char,
                inventory: {
                  ...char.inventory,
                  equipped: {
                    ...char.inventory?.equipped,
                    main_hand: char.inventory?.equipped?.main_hand
                      ? {
                          ...char.inventory.equipped.main_hand,
                          currentAmmo: action.payload.newAmmo
                        }
                      : char.inventory?.equipped?.main_hand
                  }
                }
              }
            : char
        )
      };
    
    case 'SET_MOVEMENT_MODE':
      return {
        ...state,
        movementMode: {
          ...action.payload
        }
      };
    
    case 'SET_TARGETING_MODE':
      // Enhanced targeting mode with full action data for Phase 2
      return {
        ...state,
        targetingMode: {
          active: action.payload.active,
          attackType: action.payload.attackType,
          characterId: action.payload.characterId,
          range: action.payload.range || 0,
          aoeSize: action.payload.aoeSize || 0,
          // Enhanced action data
          actionData: action.payload.actionData || action.payload.attackData || null,
          actionType: action.payload.actionType || action.payload.type || null,
          actionName: action.payload.actionName || action.payload.actionData?.name || null,
          actionIcon: action.payload.actionIcon || action.payload.actionData?.icon || null,
          damageDice: action.payload.damageDice || action.payload.actionData?.damageDice || null,
          damageType: action.payload.damageType || action.payload.actionData?.damageType || null,
          attackBonus: action.payload.attackBonus || action.payload.actionData?.attackBonus || null,
          spellLevel: action.payload.spellLevel || null,
          hoveredTargetId: null,
          validTargets: action.payload.validTargets || [],
          // HUD corner for proper popup positioning
          hudCorner: action.payload.hudCorner || null,
          // Character grid position for targeting calculations
          characterGridX: action.payload.characterGridX,
          characterGridY: action.payload.characterGridY
        }
      };
    
    case 'SET_HOVERED_TARGET':
      // Update the currently hovered target for visual highlighting
      return {
        ...state,
        targetingMode: {
          ...state.targetingMode,
          hoveredTargetId: action.payload
        }
      };
    
    case 'UPDATE_VALID_TARGETS':
      // Update the list of valid targets within range
      return {
        ...state,
        targetingMode: {
          ...state.targetingMode,
          validTargets: action.payload || []
        }
      };
    
    case 'SET_INTERACTION_MODE':
      return {
        ...state,
        interactionMode: {
          active: action.payload.active,
          characterId: action.payload.characterId,
          range: action.payload.range
        }
      };
    
    case 'TRIGGER_HIT_EFFECT':
      // Store hit effect data for GameBoard/AnimationManager to consume
      return {
        ...state,
        pendingHitEffect: {
          targetX: action.payload.targetX,
          targetY: action.payload.targetY,
          attackerX: action.payload.attackerX,
          attackerY: action.payload.attackerY,
          hitEffect: action.payload.hitEffect || 'pushback',
          timestamp: Date.now()
        }
      };
    
    case 'CLEAR_HIT_EFFECT':
      return {
        ...state,
        pendingHitEffect: null
      };
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
