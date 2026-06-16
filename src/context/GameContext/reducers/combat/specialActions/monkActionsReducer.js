/**
 * Monk Actions Reducer - Handles Monk Focus Point abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

import { 
  getFocusSaveDC, 
  getMartialArtsDie, 
  getMartialArtsDieSize,
  getUncannyMetabolismHealing,
  getMaxFocusPoints
} from '../../../../../utils/monkUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../../../../models/PlayerCharacter.js';

export const monkActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // MONK FOCUS POINT ACTIONS (XPHB 2024)
    // ========================================================================
    
    case 'SPEND_FOCUS_POINTS': {
      // Spend Focus Points for a Monk ability
      const { characterId, amount, featureName } = action.payload;
      
      // Update playerCharacters Map
      const updatedPlayerCharactersFP = new Map(state.playerCharacters);
      const pcForFP = updatedPlayerCharactersFP.get(characterId);
      
      if (pcForFP) {
        const focusFeature = pcForFP.features?.find(f => 
          f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
        );
        
        if (focusFeature?.uses && focusFeature.uses.current >= amount) {
          const updatedFeatures = pcForFP.features.map(f => {
            if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
              return {
                ...f,
                uses: {
                  ...f.uses,
                  current: f.uses.current - amount
                }
              };
            }
            return f;
          });
          
          updatedPlayerCharactersFP.set(characterId, {
            ...pcForFP,
            features: updatedFeatures,
            updatedAt: Date.now()
          });
          
          return {
            ...state,
            playerCharacters: updatedPlayerCharactersFP,
            combatLog: [
              ...(state.combatLog || []),
              {
                type: 'focus_points_spent',
                characterId,
                characterName: pcForFP.name,
                amount,
                featureName,
                timestamp: Date.now(),
                round: state.rightPanel?.round || 1
              }
            ]
          };
        }
      }
      
      return state;
    }
    
    case 'RESTORE_FOCUS_POINTS': {
      // Restore Focus Points (on rest or via features)
      const { characterId, amount, restoreToMax } = action.payload;
      
      const updatedPlayerCharactersFP = new Map(state.playerCharacters);
      const pcForFP = updatedPlayerCharactersFP.get(characterId);
      
      if (pcForFP) {
        const updatedFeatures = pcForFP.features?.map(f => {
          if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
            const newCurrent = restoreToMax 
              ? f.uses.max 
              : Math.min(f.uses.max, (f.uses.current || 0) + (amount || 0));
            return {
              ...f,
              uses: {
                ...f.uses,
                current: newCurrent
              }
            };
          }
          return f;
        });
        
        updatedPlayerCharactersFP.set(characterId, {
          ...pcForFP,
          features: updatedFeatures,
          updatedAt: Date.now()
        });
        
        return {
          ...state,
          playerCharacters: updatedPlayerCharactersFP
        };
      }
      
      return state;
    }
    
    case 'FLURRY_OF_BLOWS': {
      // Monk's Flurry of Blows (1 FP, Bonus Action, 2-3 unarmed strikes)
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharactersFOB = new Map(state.playerCharacters);
      const monkChar = updatedPlayerCharactersFOB.get(characterId);
      
      if (!monkChar) return state;
      
      // Check for Focus Points
      const focusFeature = monkChar.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 1) {
        return state; // Not enough Focus Points
      }
      
      // Spend 1 Focus Point
      const updatedFeatures = monkChar.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return {
            ...f,
            uses: {
              ...f.uses,
              current: f.uses.current - 1
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersFOB.set(characterId, {
        ...monkChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Determine number of strikes (2 normally, 3 at level 10+)
      const numStrikes = (monkChar.level || 1) >= 10 ? 3 : 2;
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersFOB,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        // Set up targeting mode for the Flurry attacks
        flurryState: {
          active: true,
          characterId,
          strikesRemaining: numStrikes,
          targetId
        },
        actionResultPopup: {
          actorName: monkChar.name || 'Monk',
          actionName: 'Flurry of Blows',
          actionIcon: '👊',
          result: `${numStrikes} unarmed strikes!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'flurry_of_blows',
            characterId,
            characterName: monkChar.name,
            numStrikes,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'PATIENT_DEFENSE': {
      // Monk's Patient Defense (1 FP, Bonus Action, Disengage + Dodge)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersPD = new Map(state.playerCharacters);
      const monkChar = updatedPlayerCharactersPD.get(characterId);
      
      if (!monkChar) return state;
      
      // Check for Focus Points
      const focusFeature = monkChar.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 1) {
        return state;
      }
      
      // Spend 1 Focus Point and update features
      const updatedFeatures = monkChar.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
        }
        return f;
      });
      
      // Calculate temp HP for level 10+ (Heightened Focus)
      let tempHp = 0;
      if ((monkChar.level || 1) >= 10) {
        // Roll 2x Martial Arts die for temp HP
        const martialDie = (monkChar.level >= 17) ? 12 : (monkChar.level >= 11) ? 10 : 8;
        tempHp = Math.floor(Math.random() * martialDie) + 1 + Math.floor(Math.random() * martialDie) + 1;
      }
      
      // Add conditions
      const currentConditions = monkChar.conditions || [];
      const newConditions = [...new Set([...currentConditions, 'dodging', 'disengaged'])];
      
      updatedPlayerCharactersPD.set(characterId, {
        ...monkChar,
        features: updatedFeatures,
        conditions: newConditions,
        hitPoints: tempHp > 0 ? {
          ...monkChar.hitPoints,
          temp: (monkChar.hitPoints?.temp || 0) + tempHp
        } : monkChar.hitPoints,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersPD,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: monkChar.name || 'Monk',
          actionName: 'Patient Defense',
          actionIcon: '🛡️',
          result: tempHp > 0 
            ? `Dodge + Disengage! +${tempHp} temp HP!`
            : 'Dodge + Disengage!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'patient_defense',
            characterId,
            characterName: monkChar.name,
            tempHp,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'STEP_OF_THE_WIND': {
      // Monk's Step of the Wind (1 FP, Bonus Action, Disengage + Dash)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersSOW = new Map(state.playerCharacters);
      const monkChar = updatedPlayerCharactersSOW.get(characterId);
      
      if (!monkChar) return state;
      
      // Check for Focus Points
      const focusFeature = monkChar.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 1) {
        return state;
      }
      
      // Spend 1 Focus Point
      const updatedFeatures = monkChar.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
        }
        return f;
      });
      
      // Calculate speed bonus (doubled movement)
      const baseSpeed = typeof monkChar.speed === 'object' 
        ? (monkChar.speed.walk || 30) 
        : (monkChar.speed || 30);
      const newMovementMax = baseSpeed * 2;
      
      // Add disengaged condition
      const currentConditions = monkChar.conditions || [];
      const newConditions = [...new Set([...currentConditions, 'disengaged'])];
      
      updatedPlayerCharactersSOW.set(characterId, {
        ...monkChar,
        features: updatedFeatures,
        conditions: newConditions,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersSOW,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          movementMax: newMovementMax
        },
        actionResultPopup: {
          actorName: monkChar.name || 'Monk',
          actionName: 'Step of the Wind',
          actionIcon: '💨',
          result: `Dash + Disengage! ${newMovementMax}ft movement!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'step_of_the_wind',
            characterId,
            characterName: monkChar.name,
            movementMax: newMovementMax,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'STUNNING_STRIKE': {
      // Monk's Stunning Strike (1 FP, Free on hit, CON save or Stunned)
      const { characterId, targetId, targetName, attackRoll, saveDC } = action.payload;
      
      const updatedPlayerCharactersSS = new Map(state.playerCharacters);
      const monkChar = updatedPlayerCharactersSS.get(characterId);
      
      if (!monkChar) return state;
      
      // Check for Focus Points
      const focusFeature = monkChar.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 1) {
        return state;
      }
      
      // Spend 1 Focus Point
      const updatedFeatures = monkChar.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
        }
        return f;
      });
      
      updatedPlayerCharactersSS.set(characterId, {
        ...monkChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Target makes CON save
      const target = state.enemies?.find(e => e.id === targetId) ||
                     state.characters?.find(c => c.id === targetId);
      
      const conMod = target?.abilityScores?.constitution?.modifier ?? 
                     (target?.con ? Math.floor((target.con - 10) / 2) : 0);
      const saveRoll = Math.floor(Math.random() * 20) + 1;
      const saveTotal = saveRoll + conMod;
      const saveFailed = saveTotal < saveDC;
      
      // Apply stunned condition on failed save
      let updatedEnemies = state.enemies;
      if (saveFailed && target) {
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            return {
              ...e,
              conditions: [...(e.conditions || []), 'stunned'],
              conditionSources: {
                ...(e.conditionSources || {}),
                stunned: {
                  source: 'Stunning Strike',
                  duration: 1,
                  appliedRound: state.rightPanel?.round || 1
                }
              }
            };
          }
          return e;
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersSS,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: monkChar.name || 'Monk',
          actionName: 'Stunning Strike',
          actionIcon: '✨',
          result: saveFailed 
            ? `${targetName || 'Target'} is STUNNED! (rolled ${saveRoll}+${conMod}=${saveTotal} vs DC ${saveDC})`
            : `${targetName || 'Target'} resists! (rolled ${saveRoll}+${conMod}=${saveTotal} vs DC ${saveDC})`,
          isSuccess: saveFailed,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'stunning_strike',
            characterId,
            characterName: monkChar.name,
            targetId,
            targetName: targetName || target?.name,
            saveRoll,
            saveTotal,
            saveDC,
            success: saveFailed,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'DEFLECT_ATTACKS': {
      // Monk's Deflect Attacks (Reaction, reduce BPS damage)
      const { characterId, incomingDamage, damageType, attackerId, redirect } = action.payload;
      
      const updatedPlayerCharactersDA = new Map(state.playerCharacters);
      const monkChar = updatedPlayerCharactersDA.get(characterId);
      
      if (!monkChar) return state;
      
      // Calculate damage reduction: 1d10 + DEX mod + level
      const dexMod = monkChar.abilityScores?.dexterity?.modifier ?? 
                     Math.floor(((monkChar.abilityScores?.dexterity?.score || 10) - 10) / 2);
      const level = monkChar.level || 1;
      const reductionRoll = Math.floor(Math.random() * 10) + 1;
      const totalReduction = reductionRoll + dexMod + level;
      const reducedDamage = Math.max(0, incomingDamage - totalReduction);
      
      let resultMessage = `Reduced ${incomingDamage} to ${reducedDamage} damage!`;
      let updatedEnemies = state.enemies;
      let focusPointsSpent = 0;
      
      // If damage reduced to 0 and player wants to redirect, spend 1 FP
      if (reducedDamage === 0 && redirect) {
        const focusFeature = monkChar.features?.find(f => 
          f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
        );
        
        if (focusFeature?.uses?.current >= 1) {
          focusPointsSpent = 1;
          
          // Calculate redirect damage: 2 x Martial Arts die + DEX mod
          const martialDie = (level >= 17) ? 12 : (level >= 11) ? 10 : (level >= 5) ? 8 : 6;
          const redirectDamage = Math.floor(Math.random() * martialDie) + 1 + 
                                 Math.floor(Math.random() * martialDie) + 1 + dexMod;
          
          // Apply redirect damage to attacker
          const attacker = state.enemies?.find(e => e.id === attackerId);
          if (attacker) {
            updatedEnemies = state.enemies.map(e => {
              if (e.id === attackerId) {
                const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
                const newHp = Math.max(0, currentHp - redirectDamage);
                return {
                  ...e,
                  hp: newHp,
                  hitPoints: e.hitPoints ? { ...e.hitPoints, current: newHp } : undefined
                };
              }
              return e;
            });
            resultMessage = `Deflected all damage and redirected ${redirectDamage} ${damageType} to ${attacker.name}!`;
          }
          
          // Spend Focus Point
          const updatedFeatures = monkChar.features.map(f => {
            if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
              return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
            }
            return f;
          });
          
          updatedPlayerCharactersDA.set(characterId, {
            ...monkChar,
            features: updatedFeatures,
            updatedAt: Date.now()
          });
        }
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersDA,
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        actionResultPopup: {
          actorName: monkChar.name || 'Monk',
          actionName: 'Deflect Attacks',
          actionIcon: '🛡️',
          result: resultMessage,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'deflect_attacks',
            characterId,
            characterName: monkChar.name,
            incomingDamage,
            totalReduction,
            reducedDamage,
            redirect: focusPointsSpent > 0,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // UNCANNY METABOLISM (Level 2+) - Regain FP and heal on initiative
    // ========================================================================
    
    case 'UNCANNY_METABOLISM': {
      // On initiative (1/long rest): Regain all FP and heal level + Martial Arts die
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 2) return state;
      
      // Check if already used this long rest
      const uncannyFeature = monk.features?.find(f => 
        f.id === 'uncanny-metabolism' || f.name?.toLowerCase() === 'uncanny metabolism'
      );
      
      if (uncannyFeature?.uses?.current < 1) return state;
      
      // Calculate healing: level + Martial Arts die
      const martialDieSize = getMartialArtsDieSize(level);
      const martialDieRoll = Math.floor(Math.random() * martialDieSize) + 1;
      const healAmount = level + martialDieRoll;
      
      // Get max Focus Points
      const maxFP = getMaxFocusPoints(level);
      
      // Update features: restore FP, spend Uncanny Metabolism use
      const updatedFeatures = monk.features?.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.max || maxFP } };
        }
        if (f.id === 'uncanny-metabolism' || f.name?.toLowerCase() === 'uncanny metabolism') {
          return { ...f, uses: { ...f.uses, current: 0 } };
        }
        return f;
      });
      
      // Apply healing
      const currentHp = monk.hitPoints?.current ?? monk.hp ?? 0;
      const maxHp = monk.hitPoints?.max ?? monk.maxHp ?? 1;
      const newHp = Math.min(maxHp, currentHp + healAmount);
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        hitPoints: monk.hitPoints ? { ...monk.hitPoints, current: newHp } : undefined,
        hp: monk.hp !== undefined ? newHp : undefined,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Uncanny Metabolism',
          actionIcon: '🔄',
          result: `Regained all Focus Points and healed ${healAmount} HP! (${level} + ${martialDieRoll})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'uncanny_metabolism',
            characterId,
            characterName: monk.name,
            healAmount,
            fpRestored: maxFP,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // OPEN HAND TECHNIQUE (Way of the Open Hand) - Flurry effects
    // ========================================================================
    
    case 'OPEN_HAND_TECHNIQUE': {
      // On Flurry hit: Push 15ft, knock prone (DEX save), or prevent reactions
      const { characterId, targetId, effect } = action.payload;
      // effect: 'push' | 'prone' | 'noReactions'
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('open hand') && !subclass.includes('open-hand')) return state;
      
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      let resultMessage = '';
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) targetName = target.name;
      
      const saveDC = getFocusSaveDC(monk);
      
      if (effect === 'push') {
        // Push 15ft - no save
        resultMessage = `Pushed ${targetName} 15ft!`;
        // Note: Actual position update would be handled separately
        
      } else if (effect === 'prone') {
        // Knock prone - DEX save
        const dexMod = target?.abilityScores?.dexterity?.modifier ?? 
                       (target?.dex ? Math.floor((target.dex - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + dexMod;
        
        if (saveTotal < saveDC) {
          updatedEnemies = state.enemies.map(e => {
            if (e.id === targetId) {
              return {
                ...e,
                conditions: [...new Set([...(e.conditions || []), 'prone'])]
              };
            }
            return e;
          });
          resultMessage = `${targetName} knocked prone! (rolled ${saveTotal} vs DC ${saveDC})`;
        } else {
          resultMessage = `${targetName} resists! (rolled ${saveTotal} vs DC ${saveDC})`;
        }
        
      } else if (effect === 'noReactions') {
        // Prevent reactions until end of your next turn
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            return {
              ...e,
              conditions: [...new Set([...(e.conditions || []), 'noReactions'])],
              conditionSources: {
                ...(e.conditionSources || {}),
                noReactions: {
                  source: 'Open Hand Technique',
                  duration: 2,
                  appliedRound: state.rightPanel?.round || 1
                }
              }
            };
          }
          return e;
        });
        resultMessage = `${targetName} cannot take reactions until end of your next turn!`;
      }
      
      return {
        ...state,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Open Hand Technique',
          actionIcon: '🖐️',
          result: resultMessage,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'open_hand_technique',
            characterId,
            characterName: monk.name,
            targetId,
            targetName,
            effect,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SHADOW STEP (Way of Shadow) - 60ft teleport in dim light
    // ========================================================================
    
    case 'SHADOW_STEP': {
      // Bonus action: Teleport 60ft from dim/dark to dim/dark, advantage on next melee
      const { characterId, targetX, targetY } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 6) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('shadow') && !subclass.includes('way of shadow')) return state;
      
      // Teleport to new position
      updatedPCs.set(characterId, {
        ...monk,
        gridX: targetX,
        gridY: targetY,
        shadowStep: {
          active: true,
          advantageOnNextMelee: true,
          usedThisTurn: true
        },
        updatedAt: Date.now()
      });
      
      // Also update in characters array
      const updatedCharacters = state.characters?.map(c => {
        if (c.id === characterId) {
          return { ...c, gridX: targetX, gridY: targetY };
        }
        return c;
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        characters: updatedCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Shadow Step',
          actionIcon: '👤🌑',
          result: 'Teleported through shadow! Advantage on next melee attack!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'shadow_step',
            characterId,
            characterName: monk.name,
            targetX,
            targetY,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // HANDS OF HEALING (Way of Mercy) - Heal with Focus Points
    // ========================================================================
    
    case 'HANDS_OF_HEALING': {
      // 1 FP: Heal target Martial Arts die + WIS mod
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('mercy') && !subclass.includes('way of mercy')) return state;
      
      // Check Focus Points
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 1) return state;
      
      // Spend 1 Focus Point
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
        }
        return f;
      });
      
      // Calculate healing: Martial Arts die + WIS mod
      const level = monk.level || 1;
      const martialDieSize = getMartialArtsDieSize(level);
      const martialDieRoll = Math.floor(Math.random() * martialDieSize) + 1;
      const wisScore = getTotalAbilityScore(monk.abilityScores?.wisdom) || 10;
      const wisMod = calculateAbilityModifier(wisScore);
      const healAmount = martialDieRoll + wisMod;
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Apply healing to target
      let targetName = 'Target';
      const targetPC = updatedPCs.get(targetId);
      if (targetPC) {
        targetName = targetPC.name;
        const currentHp = targetPC.hitPoints?.current ?? targetPC.hp ?? 0;
        const maxHp = targetPC.hitPoints?.max ?? targetPC.maxHp ?? 1;
        const newHp = Math.min(maxHp, currentHp + healAmount);
        
        updatedPCs.set(targetId, {
          ...targetPC,
          hitPoints: targetPC.hitPoints ? { ...targetPC.hitPoints, current: newHp } : undefined,
          hp: targetPC.hp !== undefined ? newHp : undefined,
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Hands of Healing',
          actionIcon: '🖐️✨',
          result: `Healed ${targetName} for ${healAmount} HP! (${martialDieRoll}+${wisMod})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'hands_of_healing',
            characterId,
            characterName: monk.name,
            targetId,
            targetName,
            healAmount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // HANDS OF HARM (Way of Mercy) - Extra necrotic damage + poisoned
    // ========================================================================
    
    case 'HANDS_OF_HARM': {
      // 1 FP: Add Martial Arts die necrotic damage + CON save or poisoned
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('mercy') && !subclass.includes('way of mercy')) return state;
      
      // Check Focus Points
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 1) return state;
      
      // Spend 1 Focus Point
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
        }
        return f;
      });
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Calculate damage: Martial Arts die necrotic
      const level = monk.level || 1;
      const martialDieSize = getMartialArtsDieSize(level);
      const martialDieRoll = Math.floor(Math.random() * martialDieSize) + 1;
      const wisScore = getTotalAbilityScore(monk.abilityScores?.wisdom) || 10;
      const wisMod = calculateAbilityModifier(wisScore);
      const totalDamage = martialDieRoll + wisMod;
      
      const saveDC = getFocusSaveDC(monk);
      
      // Apply damage and check for poisoned
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      let poisoned = false;
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        
        // CON save to avoid poisoned
        const conMod = target.abilityScores?.constitution?.modifier ?? 
                       (target.con ? Math.floor((target.con - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + conMod;
        poisoned = saveTotal < saveDC;
        
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
            const newHp = Math.max(0, currentHp - totalDamage);
            return {
              ...e,
              hp: newHp,
              hitPoints: e.hitPoints ? { ...e.hitPoints, current: newHp } : undefined,
              conditions: poisoned 
                ? [...new Set([...(e.conditions || []), 'poisoned'])]
                : e.conditions
            };
          }
          return e;
        });
      }
      
      const resultMessage = poisoned
        ? `${totalDamage} necrotic damage and ${targetName} is poisoned!`
        : `${totalDamage} necrotic damage to ${targetName}!`;
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Hands of Harm',
          actionIcon: '🖐️💀',
          result: resultMessage,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'hands_of_harm',
            characterId,
            characterName: monk.name,
            targetId,
            targetName,
            damage: totalDamage,
            poisoned,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ELEMENTAL BURST (Way of the Elements) - AoE elemental damage
    // ========================================================================
    
    case 'ELEMENTAL_BURST': {
      // 2 FP: 20ft radius, DEX save or Martial Arts die + WIS mod damage
      const { characterId, centerX, centerY, elementType } = action.payload;
      // elementType: 'acid' | 'cold' | 'fire' | 'lightning' | 'thunder'
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('elements') && !subclass.includes('four elements')) return state;
      
      // Check Focus Points (costs 2)
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 2) return state;
      
      // Spend 2 Focus Points
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 2 } };
        }
        return f;
      });
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Calculate damage
      const level = monk.level || 1;
      const martialDieSize = getMartialArtsDieSize(level);
      const martialDieRoll = Math.floor(Math.random() * martialDieSize) + 1;
      const wisScore = getTotalAbilityScore(monk.abilityScores?.wisdom) || 10;
      const wisMod = calculateAbilityModifier(wisScore);
      const baseDamage = martialDieRoll + wisMod;
      
      const saveDC = getFocusSaveDC(monk);
      
      // Find enemies in 20ft radius (4 squares)
      const radius = 4; // 20ft = 4 squares
      const affectedEnemies = [];
      const unaffectedEnemies = [];
      
      let updatedEnemies = state.enemies?.map(enemy => {
        const distance = Math.sqrt(
          Math.pow((enemy.gridX || 0) - centerX, 2) + 
          Math.pow((enemy.gridY || 0) - centerY, 2)
        );
        
        if (distance <= radius) {
          // DEX save
          const dexMod = enemy.abilityScores?.dexterity?.modifier ?? 
                         (enemy.dex ? Math.floor((enemy.dex - 10) / 2) : 0);
          const saveRoll = Math.floor(Math.random() * 20) + 1;
          const saveTotal = saveRoll + dexMod;
          
          const damage = saveTotal >= saveDC ? Math.floor(baseDamage / 2) : baseDamage;
          const currentHp = enemy.hp ?? enemy.hitPoints?.current ?? 0;
          const newHp = Math.max(0, currentHp - damage);
          
          if (saveTotal >= saveDC) {
            unaffectedEnemies.push({ name: enemy.name, damage, saved: true });
          } else {
            affectedEnemies.push({ name: enemy.name, damage, saved: false });
          }
          
          return {
            ...enemy,
            hp: newHp,
            hitPoints: enemy.hitPoints ? { ...enemy.hitPoints, current: newHp } : undefined
          };
        }
        return enemy;
      }) || [];
      
      const elementIcons = {
        acid: '🧪', cold: '❄️', fire: '🔥', lightning: '⚡', thunder: '💥'
      };
      
      const resultParts = [];
      if (affectedEnemies.length > 0) {
        resultParts.push(`Hit: ${affectedEnemies.map(e => `${e.name} (${e.damage})`).join(', ')}`);
      }
      if (unaffectedEnemies.length > 0) {
        resultParts.push(`Saved: ${unaffectedEnemies.map(e => `${e.name} (${e.damage})`).join(', ')}`);
      }
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Elemental Burst',
          actionIcon: elementIcons[elementType] || '🌀',
          result: `${elementType} burst! ${resultParts.join(' | ') || 'No targets in range.'}`,
          isSuccess: affectedEnemies.length > 0 || unaffectedEnemies.length > 0,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'elemental_burst',
            characterId,
            characterName: monk.name,
            elementType,
            centerX,
            centerY,
            affectedEnemies,
            unaffectedEnemies,
            baseDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // PERFECT FOCUS (Level 15+) - Regain FP at initiative if low
    // ========================================================================
    
    case 'PERFECT_FOCUS': {
      // If at initiative with <4 FP, regain to 4 FP (if Uncanny Metabolism not used)
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 15) return state;
      
      // Check if Uncanny Metabolism was used
      const uncannyFeature = monk.features?.find(f => 
        f.id === 'uncanny-metabolism' || f.name?.toLowerCase() === 'uncanny metabolism'
      );
      
      if (uncannyFeature?.uses?.current > 0) {
        // Uncanny Metabolism available, so we use that instead
        return state;
      }
      
      // Check current FP
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current >= 4) {
        return state; // Already have 4+ FP
      }
      
      // Restore to 4 FP
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: 4 } };
        }
        return f;
      });
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Perfect Focus',
          actionIcon: '🧘',
          result: 'Regained Focus Points to 4!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'perfect_focus',
            characterId,
            characterName: monk.name,
            fpRestored: 4 - (focusFeature.uses.current || 0),
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SUPERIOR DEFENSE (Level 18+) - Resistance to all damage except Force
    // ========================================================================
    
    case 'SUPERIOR_DEFENSE': {
      // Spend 3 FP: Resistance to all damage except Force for 1 minute
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 18) return state;
      
      // Check Focus Points (costs 3)
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 3) return state;
      
      // Spend 3 Focus Points
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 3 } };
        }
        return f;
      });
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        superiorDefense: {
          active: true,
          startRound: state.rightPanel?.round || 1,
          endRound: (state.rightPanel?.round || 1) + 10 // 1 minute
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Superior Defense',
          actionIcon: '🛡️✨',
          result: 'Resistance to all damage (except Force) for 1 minute!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'superior_defense',
            characterId,
            characterName: monk.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_SUPERIOR_DEFENSE': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      updatedPCs.set(characterId, {
        ...monk,
        superiorDefense: { active: false },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // QUIVERING PALM (Open Hand L17) - Deadly touch attack
    // ========================================================================
    
    case 'QUIVERING_PALM': {
      // Spend 4 FP on hit: Target makes CON save or drops to 0 HP / takes 10d12 necrotic
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 17) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('open hand') && !subclass.includes('open-hand')) return state;
      
      // Check Focus Points (costs 4)
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 4) return state;
      
      // Spend 4 Focus Points
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 4 } };
        }
        return f;
      });
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      const saveDC = getFocusSaveDC(monk);
      
      // Find target and make them save
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      let savedSuccessfully = false;
      let damage = 0;
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        
        // CON save
        const conMod = target.abilityScores?.constitution?.modifier ?? 
                       (target.con ? Math.floor((target.con - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + conMod;
        savedSuccessfully = saveTotal >= saveDC;
        
        if (savedSuccessfully) {
          // Takes 10d12 necrotic damage
          for (let i = 0; i < 10; i++) {
            damage += Math.floor(Math.random() * 12) + 1;
          }
        }
        
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
            const newHp = savedSuccessfully ? Math.max(0, currentHp - damage) : 0;
            return {
              ...e,
              hp: newHp,
              hitPoints: e.hitPoints ? { ...e.hitPoints, current: newHp } : undefined
            };
          }
          return e;
        });
      }
      
      const resultMessage = savedSuccessfully
        ? `${targetName} saved but takes ${damage} necrotic damage!`
        : `${targetName} fails the save and drops to 0 HP!`;
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Quivering Palm',
          actionIcon: '💀',
          result: resultMessage,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'quivering_palm',
            characterId,
            characterName: monk.name,
            targetId,
            targetName,
            saveDC,
            savedSuccessfully,
            damage: savedSuccessfully ? damage : 'instant death',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // OPPORTUNIST (Shadow L17) - Reaction attack when ally hits
    // ========================================================================
    
    case 'OPPORTUNIST': {
      // Reaction: Make attack when ally hits enemy within 5ft of you
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 17) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('shadow') && !subclass.includes('way of shadow')) return state;
      
      // This is tracked - the actual attack would be handled by attack system
      // Here we just grant the reaction opportunity attack
      
      const target = state.enemies?.find(e => e.id === targetId);
      let targetName = target?.name || 'Target';
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        // Set up an opportunity attack mode
        opportunistAttack: {
          active: true,
          characterId,
          targetId
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Opportunist',
          actionIcon: '⚔️',
          result: `Reaction attack against ${targetName}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'opportunist',
            characterId,
            characterName: monk.name,
            targetId,
            targetName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ELEMENTAL EPITOME (Elements L17) - Enhanced elemental form
    // ========================================================================
    
    case 'ELEMENTAL_EPITOME': {
      // Spend 4 FP: Transform for 1 minute - fly, resistance, bonus damage
      const { characterId, elementType } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 17) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('elements') && !subclass.includes('four elements')) return state;
      
      // Check Focus Points (costs 4)
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 4) return state;
      
      // Spend 4 Focus Points
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 4 } };
        }
        return f;
      });
      
      const elementIcons = {
        acid: '🧪', cold: '❄️', fire: '🔥', lightning: '⚡', thunder: '💥'
      };
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        elementalEpitome: {
          active: true,
          elementType,
          flySpeed: 40,
          resistance: elementType,
          bonusDamage: true,
          startRound: state.rightPanel?.round || 1,
          endRound: (state.rightPanel?.round || 1) + 10 // 1 minute
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Elemental Epitome',
          actionIcon: elementIcons[elementType] || '🌀',
          result: `Transformed! 40ft fly, ${elementType} resistance, +1d10 ${elementType} on Flurry!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'elemental_epitome',
            characterId,
            characterName: monk.name,
            elementType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_ELEMENTAL_EPITOME': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      updatedPCs.set(characterId, {
        ...monk,
        elementalEpitome: { active: false },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // BODY AND MIND (Level 20) - +4 DEX and WIS (max 26)
    // ========================================================================
    
    case 'APPLY_BODY_AND_MIND': {
      // Passive L20: +4 DEX and WIS, max 26
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 20) return state;
      
      // Track that this bonus is applied
      updatedPCs.set(characterId, {
        ...monk,
        bodyAndMind: {
          active: true,
          dexBonus: 4,
          wisBonus: 4,
          maxScore: 26
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // SLOW FALL (Level 4+) - Reduce fall damage
    // ========================================================================
    
    case 'SLOW_FALL': {
      // Reaction: Reduce falling damage by 5x level
      const { characterId, fallDamage } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 4) return state;
      
      // Reduce damage by 5 x level
      const reduction = level * 5;
      const reducedDamage = Math.max(0, fallDamage - reduction);
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Slow Fall',
          actionIcon: '🪶',
          result: `Reduced ${fallDamage} fall damage to ${reducedDamage}! (-${reduction})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'slow_fall',
            characterId,
            characterName: monk.name,
            fallDamage,
            reduction,
            reducedDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SELF-RESTORATION (Level 10+) - End charmed/frightened
    // ========================================================================
    
    case 'SELF_RESTORATION': {
      // Action: End charmed or frightened on self (no FP cost)
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 10) return state;
      
      // Remove charmed and frightened conditions
      const removableConditions = ['charmed', 'frightened'];
      const currentConditions = monk.conditions || [];
      const removedConditions = currentConditions.filter(c => removableConditions.includes(c));
      const newConditions = currentConditions.filter(c => !removableConditions.includes(c));
      
      if (removedConditions.length === 0) return state;
      
      updatedPCs.set(characterId, {
        ...monk,
        conditions: newConditions,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Self-Restoration',
          actionIcon: '🧘',
          result: `Ended ${removedConditions.join(', ')}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'self_restoration',
            characterId,
            characterName: monk.name,
            removedConditions,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // WHOLENESS OF BODY (Open Hand L6) - Heal 3x level HP
    // ========================================================================
    
    case 'WHOLENESS_OF_BODY': {
      // 1/long rest: Bonus action, heal 3x level HP
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 6) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('open hand') && !subclass.includes('open-hand')) return state;
      
      // Check if already used this long rest
      const wholenessFeature = monk.features?.find(f => 
        f.id === 'wholeness-of-body' || f.name?.toLowerCase() === 'wholeness of body'
      );
      
      if (wholenessFeature?.uses?.current < 1) return state;
      
      // Calculate healing: 3x level
      const healAmount = level * 3;
      
      // Update feature uses
      const updatedFeatures = monk.features?.map(f => {
        if (f.id === 'wholeness-of-body' || f.name?.toLowerCase() === 'wholeness of body') {
          return { ...f, uses: { ...f.uses, current: 0 } };
        }
        return f;
      });
      
      // Apply healing
      const currentHp = monk.hitPoints?.current ?? monk.hp ?? 0;
      const maxHp = monk.hitPoints?.max ?? monk.maxHp ?? 1;
      const newHp = Math.min(maxHp, currentHp + healAmount);
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        hitPoints: monk.hitPoints ? { ...monk.hitPoints, current: newHp } : undefined,
        hp: monk.hp !== undefined ? newHp : undefined,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Wholeness of Body',
          actionIcon: '💚',
          result: `Healed ${healAmount} HP! (3 × ${level})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'wholeness_of_body',
            characterId,
            characterName: monk.name,
            healAmount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // FLEET STEP (Open Hand L11) - Enhanced Step of the Wind
    // ========================================================================
    
    case 'FLEET_STEP': {
      // Step of Wind grants +10ft and OA vs you have disadvantage
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 11) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('open hand') && !subclass.includes('open-hand')) return state;
      
      updatedPCs.set(characterId, {
        ...monk,
        fleetStep: {
          active: true,
          bonusSpeed: 10,
          oaDisadvantage: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Fleet Step',
          actionIcon: '💨✨',
          result: 'Step of the Wind enhanced: +10ft speed, OA against you have disadvantage!',
          isSuccess: true,
          timestamp: Date.now()
        }
      };
    }
    
    // ========================================================================
    // SHADOW ARTS (Shadow L3) - Cast spells for Focus Points
    // ========================================================================
    
    case 'SHADOW_ARTS': {
      // 2 FP: Cast darkness, darkvision, pass without trace, or silence
      const { characterId, spellName } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('shadow') && !subclass.includes('way of shadow')) return state;
      
      // Check Focus Points (costs 2)
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 2) return state;
      
      // Spend 2 Focus Points
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 2 } };
        }
        return f;
      });
      
      const spellIcons = {
        darkness: '⬛',
        darkvision: '👁️',
        'pass without trace': '👣',
        silence: '🔇'
      };
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        shadowArts: {
          active: true,
          spell: spellName,
          startRound: state.rightPanel?.round || 1
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Shadow Arts',
          actionIcon: spellIcons[spellName.toLowerCase()] || '🌑',
          result: `Cast ${spellName}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'shadow_arts',
            characterId,
            characterName: monk.name,
            spellName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CLOAK OF SHADOWS (Shadow L11) - Invisible in dim light/darkness
    // ========================================================================
    
    case 'CLOAK_OF_SHADOWS': {
      // Action: Become invisible in dim light/darkness until attacking/in bright light
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 11) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('shadow') && !subclass.includes('way of shadow')) return state;
      
      updatedPCs.set(characterId, {
        ...monk,
        cloakOfShadows: {
          active: true,
          invisible: true
        },
        conditions: [...new Set([...(monk.conditions || []), 'invisible'])],
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Cloak of Shadows',
          actionIcon: '🫥',
          result: 'Became invisible in dim light/darkness!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'cloak_of_shadows',
            characterId,
            characterName: monk.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_CLOAK_OF_SHADOWS': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const newConditions = (monk.conditions || []).filter(c => c !== 'invisible');
      
      updatedPCs.set(characterId, {
        ...monk,
        cloakOfShadows: { active: false, invisible: false },
        conditions: newConditions,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // STRIDE OF THE ELEMENTS (Elements L6) - Fly/swim speed
    // ========================================================================
    
    case 'STRIDE_OF_THE_ELEMENTS': {
      // Passive: Fly and swim speed equal to walk speed
      const { characterId, activate } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 6) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('elements') && !subclass.includes('four elements')) return state;
      
      const walkSpeed = typeof monk.speed === 'object' 
        ? (monk.speed.walk || 30) 
        : (monk.speed || 30);
      
      updatedPCs.set(characterId, {
        ...monk,
        strideOfElements: {
          active: activate,
          flySpeed: activate ? walkSpeed : 0,
          swimSpeed: activate ? walkSpeed : 0
        },
        speed: activate ? {
          ...(typeof monk.speed === 'object' ? monk.speed : { walk: monk.speed || 30 }),
          fly: walkSpeed,
          swim: walkSpeed
        } : monk.speed,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: activate ? {
          actorName: monk.name || 'Monk',
          actionName: 'Stride of the Elements',
          actionIcon: '🌊💨',
          result: `Gained ${walkSpeed}ft fly and swim speed!`,
          isSuccess: true,
          timestamp: Date.now()
        } : undefined
      };
    }
    
    // ========================================================================
    // PHYSICIANS TOUCH (Mercy L6) - Cure conditions with healing
    // ========================================================================
    
    case 'PHYSICIANS_TOUCH': {
      // When using Hands of Healing, can also cure one of these conditions
      const { characterId, targetId, condition } = action.payload;
      // condition: 'blinded', 'deafened', 'paralyzed', 'poisoned', 'stunned'
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 6) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('mercy') && !subclass.includes('way of mercy')) return state;
      
      // Remove condition from target
      let targetName = 'Target';
      const targetPC = updatedPCs.get(targetId);
      if (targetPC) {
        targetName = targetPC.name || 'Ally';
        const newConditions = (targetPC.conditions || []).filter(c => c !== condition);
        
        updatedPCs.set(targetId, {
          ...targetPC,
          conditions: newConditions,
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: "Physician's Touch",
          actionIcon: '🩺',
          result: `Cured ${condition} from ${targetName}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'physicians_touch',
            characterId,
            characterName: monk.name,
            targetId,
            targetName,
            condition,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // HAND OF ULTIMATE MERCY (Mercy L17) - Revive dead creature
    // ========================================================================
    
    case 'HAND_OF_ULTIMATE_MERCY': {
      // 5 FP: Touch creature dead less than 24h, return to 1 HP
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      if (level < 17) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('mercy') && !subclass.includes('way of mercy')) return state;
      
      // Check Focus Points (costs 5)
      const focusFeature = monk.features?.find(f => 
        f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
      );
      
      if (!focusFeature?.uses || focusFeature.uses.current < 5) return state;
      
      // Spend 5 Focus Points
      const updatedFeatures = monk.features.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 5 } };
        }
        return f;
      });
      
      updatedPCs.set(characterId, {
        ...monk,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Revive target to 1 HP
      let targetName = 'Target';
      const targetPC = updatedPCs.get(targetId);
      if (targetPC) {
        targetName = targetPC.name || 'Ally';
        
        // Remove death-related conditions
        const newConditions = (targetPC.conditions || []).filter(c => 
          c !== 'dead' && c !== 'unconscious' && c !== 'dying'
        );
        
        updatedPCs.set(targetId, {
          ...targetPC,
          hitPoints: targetPC.hitPoints ? { ...targetPC.hitPoints, current: 1 } : undefined,
          hp: targetPC.hp !== undefined ? 1 : undefined,
          conditions: newConditions,
          deathSaves: { successes: 0, failures: 0 },
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Hand of Ultimate Mercy',
          actionIcon: '✨💚',
          result: `Revived ${targetName} to 1 HP!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'hand_of_ultimate_mercy',
            characterId,
            characterName: monk.name,
            targetId,
            targetName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ELEMENTAL ATTUNEMENT (Elements L3) - Minor elemental effects
    // ========================================================================
    
    case 'ELEMENTAL_ATTUNEMENT': {
      // Create harmless sensory elemental effect
      const { characterId, effectType } = action.payload;
      // effectType: 'fire', 'water', 'earth', 'air'
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      // Check subclass
      const subclass = monk.subclass?.toLowerCase() || '';
      if (!subclass.includes('elements') && !subclass.includes('four elements')) return state;
      
      const effectIcons = {
        fire: '🔥', water: '💧', earth: '🪨', air: '💨'
      };
      
      const effectDescriptions = {
        fire: 'A small flame appears in your hand.',
        water: 'You chill or warm water.',
        earth: 'You cause a small tremor.',
        air: 'You create a light breeze.'
      };
      
      return {
        ...state,
        actionResultPopup: {
          actorName: monk.name || 'Monk',
          actionName: 'Elemental Attunement',
          actionIcon: effectIcons[effectType] || '🌀',
          result: effectDescriptions[effectType] || 'Minor elemental effect.',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'elemental_attunement',
            characterId,
            characterName: monk.name,
            effectType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // RESTORE MONK RESOURCES (Rest)
    // ========================================================================
    
    case 'RESTORE_MONK_RESOURCES': {
      const { characterId, restType } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const monk = updatedPCs.get(characterId);
      
      if (!monk) return state;
      
      const level = monk.level || 1;
      const maxFP = getMaxFocusPoints(level);
      
      // Both short and long rest restore Focus Points
      const updatedFeatures = monk.features?.map(f => {
        if (f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points') {
          return { ...f, uses: { ...f.uses, current: f.uses.max || maxFP } };
        }
        // Long rest restores Uncanny Metabolism
        if (restType === 'long' && (f.id === 'uncanny-metabolism' || f.name?.toLowerCase() === 'uncanny metabolism')) {
          return { ...f, uses: { ...f.uses, current: f.uses.max || 1 } };
        }
        // Long rest restores Wholeness of Body
        if (restType === 'long' && (f.id === 'wholeness-of-body' || f.name?.toLowerCase() === 'wholeness of body')) {
          return { ...f, uses: { ...f.uses, current: f.uses.max || 1 } };
        }
        return f;
      });
      
      let updates = { features: updatedFeatures };
      
      // Clear Shadow Step advantage
      updates.shadowStep = { active: false, advantageOnNextMelee: false };
      
      // Clear Superior Defense
      updates.superiorDefense = { active: false };
      
      // Clear Elemental Epitome
      updates.elementalEpitome = { active: false };
      
      updatedPCs.set(characterId, {
        ...monk,
        ...updates,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
