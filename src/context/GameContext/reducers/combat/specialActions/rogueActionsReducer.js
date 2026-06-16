/**
 * Rogue Actions Reducer - Handles Rogue combat abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

import { 
  getSneakAttackDice, 
  getSneakAttackFormula,
  getCunningStrikeDC,
  CUNNING_STRIKE_EFFECTS 
} from '../../../../../utils/rogueUtils.js';

export const rogueActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // CUNNING ACTION (Level 2+)
    // ========================================================================
    
    case 'CUNNING_ACTION': {
      // Rogue uses Cunning Action (Bonus Action)
      const { characterId, actionType } = action.payload;
      
      const updatedPlayerCharactersCA = new Map(state.playerCharacters);
      const rogueChar = updatedPlayerCharactersCA.get(characterId);
      
      if (!rogueChar) return state;
      
      // Check level requirement
      const level = rogueChar.level || 1;
      if (level < 2) return state;
      
      let resultMessage = '';
      let updatedConditions = [...(rogueChar.conditions || [])];
      let movementUpdate = {};
      
      switch (actionType) {
        case 'dash':
          // Double movement for this turn
          const baseSpeed = typeof rogueChar.speed === 'object' 
            ? (rogueChar.speed.walk || 30) 
            : (rogueChar.speed || 30);
          movementUpdate = { 
            movementMax: (state.turnState?.movementMax || baseSpeed) + baseSpeed 
          };
          resultMessage = 'Dashed! Movement doubled this turn.';
          break;
          
        case 'disengage':
          // No opportunity attacks this turn
          updatedConditions = [...new Set([...updatedConditions, 'disengaged'])];
          resultMessage = 'Disengaged! Movement won\'t provoke opportunity attacks.';
          break;
          
        case 'hide':
          // Make a Stealth check (the actual roll happens elsewhere)
          updatedConditions = [...new Set([...updatedConditions, 'hiding'])];
          resultMessage = 'Attempting to Hide...';
          break;
          
        default:
          return state;
      }
      
      updatedPlayerCharactersCA.set(characterId, {
        ...rogueChar,
        conditions: updatedConditions,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersCA,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          ...movementUpdate
        },
        actionResultPopup: {
          actorName: rogueChar.name || 'Rogue',
          actionName: `Cunning Action: ${actionType.charAt(0).toUpperCase() + actionType.slice(1)}`,
          actionIcon: actionType === 'dash' ? '🏃' : actionType === 'disengage' ? '🚫' : '👁️',
          result: resultMessage,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'cunning_action',
            characterId,
            characterName: rogueChar.name,
            actionType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // STEADY AIM (Level 3+)
    // ========================================================================
    
    case 'STEADY_AIM': {
      // Rogue uses Steady Aim (Bonus Action, no movement)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersSA = new Map(state.playerCharacters);
      const rogueChar = updatedPlayerCharactersSA.get(characterId);
      
      if (!rogueChar) return state;
      
      // Check level requirement
      const level = rogueChar.level || 1;
      if (level < 3) return state;
      
      // Check if movement was used
      if ((state.turnState?.movementUsed || 0) > 0) {
        return state; // Can't use after moving
      }
      
      // Add steady aim condition
      const updatedConditions = [...new Set([...(rogueChar.conditions || []), 'steady-aim'])];
      
      updatedPlayerCharactersSA.set(characterId, {
        ...rogueChar,
        conditions: updatedConditions,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersSA,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          steadyAimActive: true,
          movementMax: 0 // Speed becomes 0
        },
        actionResultPopup: {
          actorName: rogueChar.name || 'Rogue',
          actionName: 'Steady Aim',
          actionIcon: '🎯',
          result: 'Taking careful aim... Advantage on next attack!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'steady_aim',
            characterId,
            characterName: rogueChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SNEAK ATTACK (Applied on hit)
    // ========================================================================
    
    case 'APPLY_SNEAK_ATTACK': {
      // Mark Sneak Attack as used this turn and apply damage
      const { characterId, targetId, damage, diceRolled } = action.payload;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          sneakAttackUsed: true
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'sneak_attack',
            characterId,
            targetId,
            damage,
            diceRolled,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CUNNING STRIKE (Level 5+)
    // ========================================================================
    
    case 'CUNNING_STRIKE': {
      // Apply Cunning Strike effect on Sneak Attack hit
      const { characterId, targetId, effectId, diceForfeited } = action.payload;
      
      const effect = CUNNING_STRIKE_EFFECTS[effectId];
      if (!effect) return state;
      
      const updatedMonsters = [...(state.monsters || [])];
      const targetIndex = updatedMonsters.findIndex(m => m.id === targetId);
      
      // Get caster for save DC
      const rogueChar = state.playerCharacters?.get(characterId);
      const saveDC = getCunningStrikeDC(rogueChar);
      
      let resultMessage = '';
      let saveResult = null;
      
      if (effect.saveType && targetIndex >= 0) {
        // Target needs to make a save
        const target = updatedMonsters[targetIndex];
        const saveMod = target.savingThrows?.[effect.saveType] || 0;
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + saveMod;
        const saveSuccess = saveTotal >= saveDC;
        
        saveResult = {
          roll: saveRoll,
          modifier: saveMod,
          total: saveTotal,
          dc: saveDC,
          success: saveSuccess
        };
        
        if (!saveSuccess && effect.condition) {
          // Apply condition
          const currentConditions = target.conditions || [];
          updatedMonsters[targetIndex] = {
            ...target,
            conditions: [...new Set([...currentConditions, effect.condition])],
            conditionSources: {
              ...(target.conditionSources || {}),
              [effect.condition]: {
                source: `Cunning Strike (${effect.name})`,
                duration: effect.duration,
                appliedRound: state.rightPanel?.round || 1,
                saveDC
              }
            }
          };
          resultMessage = `${target.name} failed ${effect.saveType.toUpperCase()} save (${saveTotal} vs DC ${saveDC})! ${effect.condition} applied!`;
        } else if (saveSuccess) {
          resultMessage = `${target.name} succeeded ${effect.saveType.toUpperCase()} save (${saveTotal} vs DC ${saveDC})!`;
        }
      } else if (effectId === 'withdraw') {
        // Withdraw doesn't require a save
        const rogueCharWD = state.playerCharacters?.get(characterId);
        if (rogueCharWD) {
          const baseSpeed = typeof rogueCharWD.speed === 'object' 
            ? (rogueCharWD.speed.walk || 30) 
            : (rogueCharWD.speed || 30);
          const withdrawMovement = Math.floor(baseSpeed / 2);
          
          resultMessage = `Can move ${withdrawMovement}ft without provoking opportunity attacks!`;
          
          // Add temporary disengaged condition
          const updatedPlayerCharactersCS = new Map(state.playerCharacters);
          updatedPlayerCharactersCS.set(characterId, {
            ...rogueCharWD,
            conditions: [...new Set([...(rogueCharWD.conditions || []), 'disengaged'])],
            updatedAt: Date.now()
          });
          
          return {
            ...state,
            playerCharacters: updatedPlayerCharactersCS,
            turnState: {
              ...state.turnState,
              // Add bonus movement for withdraw
              bonusMovement: (state.turnState?.bonusMovement || 0) + withdrawMovement
            },
            actionResultPopup: {
              actorName: rogueCharWD.name || 'Rogue',
              actionName: `Cunning Strike: ${effect.name}`,
              actionIcon: effect.icon,
              result: resultMessage,
              isSuccess: true,
              timestamp: Date.now()
            },
            combatLog: [
              ...(state.combatLog || []),
              {
                type: 'cunning_strike',
                characterId,
                targetId,
                effectId,
                diceForfeited,
                timestamp: Date.now(),
                round: state.rightPanel?.round || 1
              }
            ]
          };
        }
      }
      
      return {
        ...state,
        monsters: updatedMonsters,
        actionResultPopup: {
          actorName: rogueChar?.name || 'Rogue',
          actionName: `Cunning Strike: ${effect.name}`,
          actionIcon: effect.icon,
          result: resultMessage,
          isSuccess: saveResult ? !saveResult.success : true,
          rollDetails: saveResult,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'cunning_strike',
            characterId,
            targetId,
            effectId,
            diceForfeited,
            saveResult,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // UNCANNY DODGE (Level 5+)
    // ========================================================================
    
    case 'UNCANNY_DODGE': {
      // Rogue uses Uncanny Dodge (Reaction) - halve incoming damage
      const { characterId, originalDamage, attackerId } = action.payload;
      
      const halvedDamage = Math.floor(originalDamage / 2);
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        // The actual damage reduction is handled by the damage system
        // This just tracks that the reaction was used
        pendingDamageModifier: {
          characterId,
          modifier: 0.5, // Halve damage
          source: 'Uncanny Dodge'
        },
        actionResultPopup: {
          actorName: state.playerCharacters?.get(characterId)?.name || 'Rogue',
          actionName: 'Uncanny Dodge',
          actionIcon: '🛡️',
          result: `Halved incoming damage! (${originalDamage} → ${halvedDamage})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'uncanny_dodge',
            characterId,
            attackerId,
            originalDamage,
            halvedDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // STROKE OF LUCK (Level 20)
    // ========================================================================
    
    case 'STROKE_OF_LUCK': {
      // Turn a failed d20 into a natural 20
      const { characterId, originalRoll, rollType } = action.payload;
      
      const updatedPlayerCharactersSOL = new Map(state.playerCharacters);
      const rogueChar = updatedPlayerCharactersSOL.get(characterId);
      
      if (!rogueChar) return state;
      
      // Check level requirement
      const level = rogueChar.level || 1;
      if (level < 20) return state;
      
      // Find and decrement Stroke of Luck uses
      const updatedFeatures = rogueChar.features?.map(f => {
        if (f.id === 'stroke-of-luck' || f.name?.toLowerCase().includes('stroke of luck')) {
          if (f.uses && f.uses.current > 0) {
            return {
              ...f,
              uses: { ...f.uses, current: f.uses.current - 1 }
            };
          }
        }
        return f;
      });
      
      updatedPlayerCharactersSOL.set(characterId, {
        ...rogueChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersSOL,
        // Store the modified roll result for the current roll resolution
        strokeOfLuckResult: {
          characterId,
          newRoll: 20,
          originalRoll,
          rollType
        },
        actionResultPopup: {
          actorName: rogueChar.name || 'Rogue',
          actionName: 'Stroke of Luck!',
          actionIcon: '🍀',
          result: `Turned ${originalRoll} into a NATURAL 20!`,
          isSuccess: true,
          isCritical: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'stroke_of_luck',
            characterId,
            characterName: rogueChar.name,
            originalRoll,
            newRoll: 20,
            rollType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // RESTORE RESOURCES (On Rest)
    // ========================================================================
    
    case 'RESTORE_ROGUE_RESOURCES': {
      // Restore Rogue resources on rest
      const { characterId, restType } = action.payload;
      
      const updatedPlayerCharactersRR = new Map(state.playerCharacters);
      const rogueChar = updatedPlayerCharactersRR.get(characterId);
      
      if (!rogueChar) return state;
      
      const updatedFeatures = rogueChar.features?.map(f => {
        // Stroke of Luck resets on short or long rest
        if (f.id === 'stroke-of-luck' || f.name?.toLowerCase().includes('stroke of luck')) {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses?.max || 1 }
          };
        }
        // Psionic Energy dice reset on long rest
        if ((f.id === 'psionic-power' || f.name?.toLowerCase().includes('psionic')) && restType === 'long') {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses?.max || 4 }
          };
        }
        // Spell Thief resets on long rest
        if ((f.id === 'spell-thief' || f.name?.toLowerCase().includes('spell thief')) && restType === 'long') {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses?.max || 1 }
          };
        }
        return f;
      });
      
      // Remove combat conditions
      const combatConditions = ['steady-aim', 'hiding', 'hidden', 'disengaged'];
      const updatedConditions = (rogueChar.conditions || []).filter(c => !combatConditions.includes(c));
      
      updatedPlayerCharactersRR.set(characterId, {
        ...rogueChar,
        features: updatedFeatures,
        conditions: updatedConditions,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRR
      };
    }
    
    // ========================================================================
    // POPUP STATE MANAGEMENT
    // ========================================================================
    
    case 'SHOW_CUNNING_STRIKE_POPUP': {
      // Show Cunning Strike selection popup after Sneak Attack hit
      const { characterId, targetId, sneakAttackDice, attackDamage, corner } = action.payload;
      
      return {
        ...state,
        cunningStrikePopup: {
          active: true,
          characterId,
          targetId,
          sneakAttackDice,
          attackDamage,
          corner,
          timestamp: Date.now()
        }
      };
    }
    
    case 'HIDE_CUNNING_STRIKE_POPUP': {
      return {
        ...state,
        cunningStrikePopup: null
      };
    }
    
    case 'SHOW_UNCANNY_DODGE_PROMPT': {
      // Show Uncanny Dodge reaction prompt when Rogue is attacked
      const { characterId, attackerId, attackerName, incomingDamage, damageType, corner } = action.payload;
      
      return {
        ...state,
        uncannyDodgePrompt: {
          active: true,
          characterId,
          attackerId,
          attackerName,
          incomingDamage,
          damageType,
          corner,
          timestamp: Date.now()
        }
      };
    }
    
    case 'HIDE_UNCANNY_DODGE_PROMPT': {
      return {
        ...state,
        uncannyDodgePrompt: null
      };
    }
    
    // ========================================================================
    // SOULKNIFE: PSIONIC POWER
    // ========================================================================
    
    case 'SPEND_PSIONIC_DIE': {
      // Soulknife spends a Psionic Energy die
      const { characterId, purpose } = action.payload;
      
      const updatedPlayerCharactersPD = new Map(state.playerCharacters);
      const rogueChar = updatedPlayerCharactersPD.get(characterId);
      
      if (!rogueChar) return state;
      
      const updatedFeatures = rogueChar.features?.map(f => {
        if (f.id === 'psionic-power' || f.name?.toLowerCase().includes('psionic')) {
          if (f.uses && f.uses.current > 0) {
            return {
              ...f,
              uses: { ...f.uses, current: f.uses.current - 1 }
            };
          }
        }
        return f;
      });
      
      updatedPlayerCharactersPD.set(characterId, {
        ...rogueChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersPD,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'spend_psionic_die',
            characterId,
            characterName: rogueChar.name,
            purpose,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
