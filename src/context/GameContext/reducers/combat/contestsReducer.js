/**
 * Contests Reducer - Contested checks, saving throws, skill checks, and conditions
 * Handles: grapple, shove, saves, ability checks, condition management
 */

import { 
  attemptGrapple, 
  attemptShove, 
  attemptEscapeGrapple, 
  resolveSavingThrow,
  resolveSkillCheck,
  resolveAbilityCheck,
  resolveContestedCheck,
  CONTEST_TYPES
} from '../../../../systems/ContestSystem';

export const contestsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // CONTESTED CHECK ACTIONS (Phase 3)
    // ========================================================================
    
    case 'START_CONTEST':
      // Start a contested check (opens modal/panel for defender choice if needed)
      return {
        ...state,
        contestState: {
          ...state.contestState,
          active: true,
          contestType: action.payload.contestType,
          initiatorId: action.payload.initiatorId,
          defenderId: action.payload.defenderId,
          awaitingDefenderChoice: action.payload.awaitingDefenderChoice || false,
          defenderSkillOptions: action.payload.defenderSkillOptions || [],
          pendingResult: null
        }
      };
    
    case 'SET_DEFENDER_SKILL_CHOICE':
      // Defender selects their skill for the contest (Athletics vs Acrobatics)
      return {
        ...state,
        contestState: {
          ...state.contestState,
          defenderSkillChoice: action.payload.skill,
          awaitingDefenderChoice: false
        }
      };
    
    case 'RESOLVE_CONTEST':
      // Resolve the contested check and apply results
      const { contestType: resolveContestType, initiatorId: contestInitId, defenderId: contestDefId, options: contestOptions } = action.payload;
      
      // Find the characters involved
      const contestInitiator = state.characters.find(c => c.id === contestInitId) ||
                               state.turnOrder.find(t => t.id === contestInitId) ||
                               state.enemies.find(e => e.id === contestInitId);
      const contestDefender = state.characters.find(c => c.id === contestDefId) ||
                              state.turnOrder.find(t => t.id === contestDefId) ||
                              state.enemies.find(e => e.id === contestDefId);
      
      if (!contestInitiator || !contestDefender) {
        return {
          ...state,
          contestState: {
            ...state.contestState,
            active: false,
            error: 'Could not find participants'
          }
        };
      }
      
      // Check if we have prerolled dice values (from 3D dice)
      const prerolledInitiator = action.payload.prerolledInitiator;
      const prerolledDefender = action.payload.prerolledDefender;
      
      // Build options with prerolled values if provided
      const finalContestOptions = {
        ...contestOptions,
        ...(prerolledInitiator !== undefined && { prerolledInitiatorRoll: prerolledInitiator }),
        ...(prerolledDefender !== undefined && { prerolledDefenderRoll: prerolledDefender })
      };
      
      // Execute the appropriate contest
      let contestResult;
      switch (resolveContestType) {
        case CONTEST_TYPES.GRAPPLE:
          contestResult = attemptGrapple(contestInitiator, contestDefender, finalContestOptions);
          break;
        case CONTEST_TYPES.SHOVE:
          contestResult = attemptShove(contestInitiator, contestDefender, contestOptions?.shoveType || 'prone', finalContestOptions);
          break;
        default:
          contestResult = resolveContestedCheck(contestInitiator, contestDefender, resolveContestType, finalContestOptions);
      }
      
      // Apply conditions if successful
      let updatedCharactersContest = state.characters;
      let updatedEnemiesContest = state.enemies;
      
      if (contestResult.success && contestResult.condition) {
        // Add condition to defender
        const addCondition = (entity) => {
          if (entity.id !== contestDefId) return entity;
          const currentConditions = entity.conditions || [];
          if (currentConditions.includes(contestResult.condition)) return entity;
          return {
            ...entity,
            conditions: [...currentConditions, contestResult.condition],
            // Track grappler for grappled condition
            ...(contestResult.condition === 'grappled' ? { grappledBy: contestInitId } : {}),
            // Handle speed reduction for grappled
            ...(contestResult.condition === 'grappled' ? { speedModifier: 0 } : {})
          };
        };
        
        updatedCharactersContest = state.characters.map(addCondition);
        updatedEnemiesContest = state.enemies.map(addCondition);
      }
      
      return {
        ...state,
        characters: updatedCharactersContest,
        enemies: updatedEnemiesContest,
        contestState: {
          ...state.contestState,
          active: false,
          pendingResult: contestResult,
          lastResult: contestResult
        },
        // Add to combat log
        combatLog: [
          ...state.combatLog,
          {
            type: 'contest',
            contestType: resolveContestType,
            initiator: contestInitiator.name || contestInitiator.role,
            defender: contestDefender.name || contestDefender.role,
            result: contestResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'RESOLVE_GRAPPLE_ESCAPE':
      // Handle grapple escape attempts
      const { grappledId, grapplerId, escapeOptions } = action.payload;
      
      const grappledChar = state.characters.find(c => c.id === grappledId) ||
                           state.enemies.find(e => e.id === grappledId);
      const grapplerChar = state.characters.find(c => c.id === grapplerId) ||
                           state.enemies.find(e => e.id === grapplerId);
      
      if (!grappledChar || !grapplerChar) {
        return state;
      }
      
      const escapeResult = attemptEscapeGrapple(grappledChar, grapplerChar, escapeOptions);
      
      // Remove grappled condition if escaped
      let updatedCharsEscape = state.characters;
      let updatedEnemiesEscape = state.enemies;
      
      if (escapeResult.escaped) {
        const removeGrapple = (entity) => {
          if (entity.id !== grappledId) return entity;
          const newConditions = (entity.conditions || []).filter(c => c !== 'grappled');
          return {
            ...entity,
            conditions: newConditions,
            grappledBy: null,
            speedModifier: undefined
          };
        };
        
        updatedCharsEscape = state.characters.map(removeGrapple);
        updatedEnemiesEscape = state.enemies.map(removeGrapple);
      }
      
      return {
        ...state,
        characters: updatedCharsEscape,
        enemies: updatedEnemiesEscape,
        contestState: {
          ...state.contestState,
          lastResult: escapeResult
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'escape_grapple',
            escapee: grappledChar.name || grappledChar.role,
            grappler: grapplerChar.name || grapplerChar.role,
            result: escapeResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'CLEAR_CONTEST_RESULT':
      return {
        ...state,
        contestState: {
          ...state.contestState,
          pendingResult: null,
          lastResult: null
        }
      };
    
    // ========================================================================
    // SAVING THROW ACTIONS (Phase 3)
    // ========================================================================
    
    case 'RESOLVE_SAVING_THROW':
      const { characterId: saveCharId, ability: saveAbility, dc: saveDC, options: saveOptions } = action.payload;
      
      const saveChar = state.characters.find(c => c.id === saveCharId) ||
                       state.turnOrder.find(t => t.id === saveCharId) ||
                       state.enemies.find(e => e.id === saveCharId);
      
      if (!saveChar) {
        return state;
      }
      
      const saveResult = resolveSavingThrow(saveChar, saveAbility, saveDC, saveOptions);
      
      return {
        ...state,
        savingThrowState: {
          lastResult: saveResult,
          characterId: saveCharId,
          ability: saveAbility,
          dc: saveDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'saving_throw',
            character: saveChar.name || saveChar.role,
            ability: saveAbility,
            dc: saveDC,
            result: saveResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'CLEAR_SAVING_THROW_RESULT':
      return {
        ...state,
        savingThrowState: {
          ...state.savingThrowState,
          lastResult: null
        }
      };
    
    // ========================================================================
    // SKILL CHECK ACTIONS (Phase 3)
    // ========================================================================
    
    case 'RESOLVE_SKILL_CHECK':
      const { characterId: skillCharId, skill: skillName, dc: skillDC, options: skillOptions } = action.payload;
      
      const skillChar = state.characters.find(c => c.id === skillCharId) ||
                        state.turnOrder.find(t => t.id === skillCharId) ||
                        state.enemies.find(e => e.id === skillCharId);
      
      if (!skillChar) {
        return state;
      }
      
      const skillResult = resolveSkillCheck(skillChar, skillName, skillDC, skillOptions);
      
      return {
        ...state,
        skillCheckState: {
          lastResult: skillResult,
          characterId: skillCharId,
          skill: skillName,
          dc: skillDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'skill_check',
            character: skillChar.name || skillChar.role,
            skill: skillName,
            dc: skillDC,
            result: skillResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    case 'RESOLVE_ABILITY_CHECK':
      const { characterId: abilityCharId, ability: abilityName, dc: abilityDC, options: abilityOptions } = action.payload;
      
      const abilityChar = state.characters.find(c => c.id === abilityCharId) ||
                          state.turnOrder.find(t => t.id === abilityCharId) ||
                          state.enemies.find(e => e.id === abilityCharId);
      
      if (!abilityChar) {
        return state;
      }
      
      const abilityResult = resolveAbilityCheck(abilityChar, abilityName, abilityDC, abilityOptions);
      
      return {
        ...state,
        abilityCheckState: {
          lastResult: abilityResult,
          characterId: abilityCharId,
          ability: abilityName,
          dc: abilityDC
        },
        combatLog: [
          ...state.combatLog,
          {
            type: 'ability_check',
            character: abilityChar.name || abilityChar.role,
            ability: abilityName,
            dc: abilityDC,
            result: abilityResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    
    // ========================================================================
    // CONDITION MANAGEMENT (Phase 3)
    // ========================================================================
    
    case 'ADD_CONDITION':
      const { 
        entityId: condEntityId, 
        condition: conditionToAdd, 
        source: condSource, 
        duration: condDuration,
        saveDC: condSaveDC,        // DC for end-of-turn saves to end the condition
        saveAbility: condSaveAbility  // Ability for end-of-turn saves (dex, con, wis, etc.)
      } = action.payload;
      
      const addConditionToEntity = (entity) => {
        if (entity.id !== condEntityId) return entity;
        const currentConditions = entity.conditions || [];
        if (currentConditions.includes(conditionToAdd)) return entity;
        return {
          ...entity,
          conditions: [...currentConditions, conditionToAdd],
          conditionSources: {
            ...(entity.conditionSources || {}),
            [conditionToAdd]: { 
              source: condSource, 
              duration: condDuration, 
              appliedRound: state.rightPanel?.round || 1,
              saveDC: condSaveDC,
              saveAbility: condSaveAbility
            }
          }
        };
      };
      
      // Also track in activeConditions for end-of-turn saves
      const currentActiveConditions = state.activeConditions?.[condEntityId] || [];
      const conditionData = {
        condition: conditionToAdd,
        source: condSource,
        duration: condDuration,
        appliedRound: state.rightPanel?.round || 1,
        saveDC: condSaveDC,
        saveAbility: condSaveAbility
      };
      
      // Only add if condition with save info isn't already tracked
      const existingCondIdx = currentActiveConditions.findIndex(c => c.condition === conditionToAdd);
      let updatedActiveConditions = { ...state.activeConditions };
      if (existingCondIdx < 0) {
        updatedActiveConditions[condEntityId] = [...currentActiveConditions, conditionData];
      }
      
      return {
        ...state,
        characters: state.characters.map(addConditionToEntity),
        enemies: state.enemies.map(addConditionToEntity),
        activeConditions: updatedActiveConditions
      };
    
    case 'REMOVE_CONDITION':
      const { entityId: removeCondEntityId, condition: conditionToRemove } = action.payload;
      
      const removeConditionFromEntity = (entity) => {
        if (entity.id !== removeCondEntityId) return entity;
        const newConditions = (entity.conditions || []).filter(c => c !== conditionToRemove);
        const newSources = { ...(entity.conditionSources || {}) };
        delete newSources[conditionToRemove];
        return {
          ...entity,
          conditions: newConditions,
          conditionSources: newSources,
          // Clear grapple-specific state
          ...(conditionToRemove === 'grappled' ? { grappledBy: null, speedModifier: undefined } : {})
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(removeConditionFromEntity),
        enemies: state.enemies.map(removeConditionFromEntity)
      };
    
    case 'CLEAR_ALL_CONDITIONS':
      const { entityId: clearCondEntityId } = action.payload;
      
      const clearConditionsFromEntity = (entity) => {
        if (entity.id !== clearCondEntityId) return entity;
        return {
          ...entity,
          conditions: [],
          conditionSources: {},
          grappledBy: null,
          speedModifier: undefined
        };
      };
      
      return {
        ...state,
        characters: state.characters.map(clearConditionsFromEntity),
        enemies: state.enemies.map(clearConditionsFromEntity)
      };
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
