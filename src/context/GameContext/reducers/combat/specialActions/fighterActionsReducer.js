/**
 * Fighter Actions Reducer - Handles Fighter combat abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

export const fighterActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // FIGHTER COMBAT ACTIONS (XPHB 2024)
    // ========================================================================
    
    case 'SECOND_WIND': {
      // Fighter's Second Wind (Bonus Action, heals 1d10 + level)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersSW = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersSW.get(characterId);
      
      if (!fighterChar) return state;
      
      // Check for Second Wind uses
      const secondWindFeature = fighterChar.features?.find(f => 
        f.id === 'second-wind' || f.name?.toLowerCase() === 'second wind'
      );
      
      if (!secondWindFeature?.uses || secondWindFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Roll 1d10 + level for healing
      const level = fighterChar.level || 1;
      const healRoll = Math.floor(Math.random() * 10) + 1;
      const healAmount = healRoll + level;
      
      // Apply healing
      const currentHp = fighterChar.hitPoints?.current ?? fighterChar.hp ?? 0;
      const maxHp = fighterChar.hitPoints?.max ?? fighterChar.maxHp ?? 1;
      const newHp = Math.min(maxHp, currentHp + healAmount);
      
      // Calculate Tactical Shift (Level 5+): Move half speed without OA
      const hasTacticalShift = level >= 5;
      const baseSpeed = typeof fighterChar.speed === 'object' 
        ? (fighterChar.speed.walk || 30) 
        : (fighterChar.speed || 30);
      const tacticalShiftDistance = hasTacticalShift ? Math.floor(baseSpeed / 2) : 0;
      
      // Update features to decrement uses
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'second-wind' || f.name?.toLowerCase() === 'second wind') {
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
      
      updatedPlayerCharactersSW.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        hitPoints: fighterChar.hitPoints ? {
          ...fighterChar.hitPoints,
          current: newHp
        } : undefined,
        hp: fighterChar.hp !== undefined ? newHp : undefined,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersSW,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          // Grant extra movement for Tactical Shift
          ...(hasTacticalShift && {
            tacticalShiftRemaining: tacticalShiftDistance
          })
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Second Wind',
          actionIcon: '💨',
          result: hasTacticalShift 
            ? `Healed ${healAmount} HP (1d10[${healRoll}]+${level})! +${tacticalShiftDistance}ft movement (no OA)!`
            : `Healed ${healAmount} HP (1d10[${healRoll}]+${level})!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'second_wind',
            characterId,
            characterName: fighterChar.name,
            healRoll,
            healAmount,
            tacticalShift: hasTacticalShift ? tacticalShiftDistance : 0,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'ACTION_SURGE': {
      // Fighter's Action Surge (Free Action, grants extra action)
      const { characterId } = action.payload;
      
      console.log('[Fighter] ACTION_SURGE dispatched for:', characterId);
      
      const updatedPlayerCharactersAS = new Map(state.playerCharacters);
      let fighterChar = updatedPlayerCharactersAS.get(characterId);
      
      // Also check state.characters array as fallback
      if (!fighterChar) {
        fighterChar = state.characters?.find(c => c.id === characterId);
        if (fighterChar) {
          console.log('[Fighter] Found character in state.characters array');
        }
      }
      
      if (!fighterChar) {
        console.warn('[Fighter] ACTION_SURGE: Character not found:', characterId);
        return null; // Return null to allow other reducers to try
      }
      
      // Check for Action Surge uses
      const actionSurgeFeature = fighterChar.features?.find(f => 
        f.id === 'action-surge' || f.name?.toLowerCase() === 'action surge'
      );
      
      if (!actionSurgeFeature?.uses || actionSurgeFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Check if already used Action Surge this turn (1 use per turn)
      if (state.turnState?.actionSurgeUsedThisTurn) {
        return state;
      }
      
      // Update features to decrement uses
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'action-surge' || f.name?.toLowerCase() === 'action surge') {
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
      
      updatedPlayerCharactersAS.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersAS,
        turnState: {
          ...state.turnState,
          // Grant an extra action - reset actionUsed but mark surge was used
          actionUsed: false,
          actionSurgeUsedThisTurn: true,
          hasExtraAction: true
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Action Surge',
          actionIcon: '⚡',
          result: 'Extra Action Granted!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'action_surge',
            characterId,
            characterName: fighterChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'USE_INDOMITABLE': {
      // Fighter's Indomitable (Reaction, reroll failed save with +level bonus)
      const { characterId, originalRoll, saveType, saveDC } = action.payload;
      
      const updatedPlayerCharactersInd = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersInd.get(characterId);
      
      if (!fighterChar) return state;
      
      // Check for Indomitable uses
      const indomitableFeature = fighterChar.features?.find(f => 
        f.id === 'indomitable' || f.name?.toLowerCase() === 'indomitable'
      );
      
      if (!indomitableFeature?.uses || indomitableFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Reroll the save with level bonus
      const level = fighterChar.level || 1;
      const reroll = Math.floor(Math.random() * 20) + 1;
      const levelBonus = level;
      
      // Get ability modifier for the save
      const saveAbilityMap = {
        'strength': 'strength',
        'dexterity': 'dexterity', 
        'constitution': 'constitution',
        'intelligence': 'intelligence',
        'wisdom': 'wisdom',
        'charisma': 'charisma'
      };
      const abilityKey = saveAbilityMap[saveType?.toLowerCase()] || 'constitution';
      const abilityScore = fighterChar.abilityScores?.[abilityKey]?.score || 10;
      const abilityMod = Math.floor((abilityScore - 10) / 2);
      const profBonus = Math.ceil(level / 4) + 1;
      
      // Check if proficient in save (simplified - assume proficient if Fighter)
      const isProficient = ['strength', 'constitution'].includes(abilityKey);
      const saveBonus = abilityMod + (isProficient ? profBonus : 0);
      
      const newTotal = reroll + saveBonus + levelBonus;
      const success = newTotal >= (saveDC || 15);
      
      // Update features to decrement uses
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'indomitable' || f.name?.toLowerCase() === 'indomitable') {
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
      
      updatedPlayerCharactersInd.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersInd,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Indomitable',
          actionIcon: '🛡️',
          result: success 
            ? `Reroll SUCCESS! ${reroll}+${saveBonus}+${levelBonus}=${newTotal} vs DC ${saveDC || 15}`
            : `Reroll failed: ${reroll}+${saveBonus}+${levelBonus}=${newTotal} vs DC ${saveDC || 15}`,
          isSuccess: success,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'indomitable',
            characterId,
            characterName: fighterChar.name,
            originalRoll,
            reroll,
            levelBonus,
            newTotal,
            saveDC: saveDC || 15,
            success,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'SPEND_SUPERIORITY_DIE': {
      // Battle Master's Superiority Dice usage
      const { characterId, maneuverName, amount = 1 } = action.payload;
      
      const updatedPlayerCharactersBM = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersBM.get(characterId);
      
      if (!fighterChar) return state;
      
      // Check for Combat Superiority feature
      const superiorityFeature = fighterChar.features?.find(f => 
        f.id === 'combat-superiority' || f.name?.toLowerCase() === 'combat superiority'
      );
      
      if (!superiorityFeature?.superiorityDice || superiorityFeature.superiorityDice.current < amount) {
        return state; // Not enough dice
      }
      
      // Update superiority dice
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'combat-superiority' || f.name?.toLowerCase() === 'combat superiority') {
          return {
            ...f,
            superiorityDice: {
              ...f.superiorityDice,
              current: f.superiorityDice.current - amount
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersBM.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersBM,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'superiority_die_spent',
            characterId,
            characterName: fighterChar.name,
            maneuverName,
            amount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_SUPERIORITY_DICE': {
      // Restore Superiority Dice (on rest or via Relentless feature)
      const { characterId, amount, restoreToMax } = action.payload;
      
      const updatedPlayerCharactersBM = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersBM.get(characterId);
      
      if (!fighterChar) return state;
      
      const updatedFeatures = fighterChar.features?.map(f => {
        if (f.id === 'combat-superiority' || f.name?.toLowerCase() === 'combat superiority') {
          const newCurrent = restoreToMax 
            ? f.superiorityDice.count 
            : Math.min(f.superiorityDice.count, (f.superiorityDice.current || 0) + (amount || 0));
          return {
            ...f,
            superiorityDice: {
              ...f.superiorityDice,
              current: newCurrent
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersBM.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersBM
      };
    }
    
    case 'SPEND_PSIONIC_ENERGY_DIE': {
      // Psi Warrior's Psionic Energy Dice usage
      const { characterId, abilityName, amount = 1 } = action.payload;
      
      const updatedPlayerCharactersPW = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersPW.get(characterId);
      
      if (!fighterChar) return state;
      
      // Check for Psionic Power feature
      const psionicFeature = fighterChar.features?.find(f => 
        f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power'
      );
      
      if (!psionicFeature?.psionicDice || psionicFeature.psionicDice.current < amount) {
        return state; // Not enough dice
      }
      
      // Update psionic dice
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power') {
          return {
            ...f,
            psionicDice: {
              ...f.psionicDice,
              current: f.psionicDice.current - amount
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersPW.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersPW,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'psionic_energy_die_spent',
            characterId,
            characterName: fighterChar.name,
            abilityName,
            amount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_PSIONIC_ENERGY_DICE': {
      // Restore Psionic Energy Dice (on rest)
      const { characterId, amount, restoreToMax } = action.payload;
      
      const updatedPlayerCharactersPW = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersPW.get(characterId);
      
      if (!fighterChar) return state;
      
      const updatedFeatures = fighterChar.features?.map(f => {
        if (f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power') {
          const newCurrent = restoreToMax 
            ? f.psionicDice.count 
            : Math.min(f.psionicDice.count, (f.psionicDice.current || 0) + (amount || 0));
          return {
            ...f,
            psionicDice: {
              ...f.psionicDice,
              current: newCurrent
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersPW.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersPW
      };
    }
    
    // ========================================================================
    // FIGHTER SUBCLASS FEATURES (XPHB 2024)
    // ========================================================================
    
    case 'CHAMPION_SURVIVOR': {
      // Champion Level 18: At start of turn, if below half HP, regain level + CON mod HP
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersCS = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersCS.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 1;
      if (level < 18) return state; // Requires level 18
      
      // Check for Survivor feature (Champion subclass)
      const survivorFeature = fighterChar.features?.find(f => 
        f.id === 'survivor' || f.name?.toLowerCase() === 'survivor'
      );
      
      if (!survivorFeature) {
        return state; // Not a Champion
      }
      
      // Check if below half HP
      const currentHp = fighterChar.hitPoints?.current ?? fighterChar.hp ?? 0;
      const maxHp = fighterChar.hitPoints?.max ?? fighterChar.maxHp ?? 1;
      
      if (currentHp >= maxHp / 2) {
        return state; // Not below half HP
      }
      
      // Calculate healing: level + CON modifier
      const conScore = fighterChar.abilityScores?.constitution?.score || 10;
      const conMod = Math.floor((conScore - 10) / 2);
      const healAmount = level + conMod;
      const newHp = Math.min(maxHp, currentHp + healAmount);
      
      updatedPlayerCharactersCS.set(characterId, {
        ...fighterChar,
        hitPoints: fighterChar.hitPoints ? {
          ...fighterChar.hitPoints,
          current: newHp
        } : undefined,
        hp: fighterChar.hp !== undefined ? newHp : undefined,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersCS,
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Survivor',
          actionIcon: '💪',
          result: `Regained ${healAmount} HP! (${level}+${conMod})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'champion_survivor',
            characterId,
            characterName: fighterChar.name,
            healAmount,
            newHp,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'TACTICAL_MIND': {
      // Level 2+: Use Second Wind for ability check instead of healing
      const { characterId, checkType } = action.payload;
      
      const updatedPlayerCharactersTM = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersTM.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 1;
      if (level < 2) return state; // Requires level 2
      
      // Check for Second Wind uses
      const secondWindFeature = fighterChar.features?.find(f => 
        f.id === 'second-wind' || f.name?.toLowerCase() === 'second wind'
      );
      
      if (!secondWindFeature?.uses || secondWindFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Roll 1d10 for ability check bonus
      const bonusRoll = Math.floor(Math.random() * 10) + 1;
      
      // Update features to decrement uses
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'second-wind' || f.name?.toLowerCase() === 'second wind') {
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
      
      updatedPlayerCharactersTM.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersTM,
        turnState: {
          ...state.turnState,
          tacticalMindBonus: bonusRoll
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Tactical Mind',
          actionIcon: '🧠',
          result: `+${bonusRoll} to ${checkType || 'ability check'}! (1d10)`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'tactical_mind',
            characterId,
            characterName: fighterChar.name,
            bonusRoll,
            checkType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'STUDIED_ATTACKS': {
      // Level 13+: After missing, gain advantage on next attack vs that target
      const { characterId, targetId, targetName } = action.payload;
      
      const updatedPlayerCharactersSA = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersSA.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 1;
      if (level < 13) return state; // Requires level 13
      
      // Track the studied target for advantage on next attack
      updatedPlayerCharactersSA.set(characterId, {
        ...fighterChar,
        studiedTarget: {
          targetId,
          expiresNextTurn: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersSA,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'studied_attacks',
            characterId,
            characterName: fighterChar.name,
            targetId,
            targetName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'PROTECTIVE_FIELD': {
      // Psi Warrior: Reduce damage to ally by psionic die + INT (Reaction)
      const { characterId, targetId, incomingDamage } = action.payload;
      
      const updatedPlayerCharactersPF = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersPF.get(characterId);
      
      if (!fighterChar) return state;
      
      // Check for Psionic Power feature
      const psionicFeature = fighterChar.features?.find(f => 
        f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power'
      );
      
      if (!psionicFeature?.psionicDice || psionicFeature.psionicDice.current <= 0) {
        return state; // Not enough dice
      }
      
      // Get die size based on level
      const level = fighterChar.level || 3;
      let dieSize = 6;
      if (level >= 17) dieSize = 12;
      else if (level >= 11) dieSize = 10;
      else if (level >= 5) dieSize = 8;
      
      // Roll psionic die + INT modifier
      const psionicRoll = Math.floor(Math.random() * dieSize) + 1;
      const intScore = fighterChar.abilityScores?.intelligence?.score || 10;
      const intMod = Math.floor((intScore - 10) / 2);
      const reduction = psionicRoll + intMod;
      
      // Update psionic dice
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power') {
          return {
            ...f,
            psionicDice: {
              ...f.psionicDice,
              current: f.psionicDice.current - 1
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersPF.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersPF,
        turnState: {
          ...state.turnState,
          reactionUsed: true,
          protectiveFieldReduction: reduction
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Protective Field',
          actionIcon: '🛡️',
          result: `Reduced damage by ${reduction}! (d${dieSize}[${psionicRoll}]+${intMod})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'protective_field',
            characterId,
            characterName: fighterChar.name,
            targetId,
            reduction,
            psionicRoll,
            intMod,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'PSIONIC_STRIKE': {
      // Psi Warrior: Add force damage on hit
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharactersPS = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersPS.get(characterId);
      
      if (!fighterChar) return state;
      
      // Check for Psionic Power feature
      const psionicFeature = fighterChar.features?.find(f => 
        f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power'
      );
      
      if (!psionicFeature?.psionicDice || psionicFeature.psionicDice.current <= 0) {
        return state; // Not enough dice
      }
      
      // Get die size based on level
      const level = fighterChar.level || 3;
      let dieSize = 6;
      if (level >= 17) dieSize = 12;
      else if (level >= 11) dieSize = 10;
      else if (level >= 5) dieSize = 8;
      
      // Roll psionic die (doubled for Psionic Strike)
      const psionicRoll1 = Math.floor(Math.random() * dieSize) + 1;
      const psionicRoll2 = Math.floor(Math.random() * dieSize) + 1;
      const totalDamage = psionicRoll1 + psionicRoll2;
      
      // Update psionic dice
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power') {
          return {
            ...f,
            psionicDice: {
              ...f.psionicDice,
              current: f.psionicDice.current - 1
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersPS.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Apply damage to target
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
            const newHp = Math.max(0, currentHp - totalDamage);
            return {
              ...e,
              hp: newHp,
              hitPoints: e.hitPoints ? { ...e.hitPoints, current: newHp } : undefined
            };
          }
          return e;
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersPS,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Psionic Strike',
          actionIcon: '🧠',
          result: `${totalDamage} force damage to ${targetName}! (2d${dieSize}[${psionicRoll1}+${psionicRoll2}])`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'psionic_strike',
            characterId,
            characterName: fighterChar.name,
            targetId,
            targetName,
            damage: totalDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'TELEKINETIC_MOVEMENT': {
      // Psi Warrior: Move object or creature 30ft (Bonus Action)
      const { characterId, targetId, targetType, direction } = action.payload;
      
      const updatedPlayerCharactersTM = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersTM.get(characterId);
      
      if (!fighterChar) return state;
      
      // Check for Psionic Power feature
      const psionicFeature = fighterChar.features?.find(f => 
        f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power'
      );
      
      if (!psionicFeature?.psionicDice || psionicFeature.psionicDice.current <= 0) {
        return state; // Not enough dice
      }
      
      // Level 7+ can use as bonus action without spending a die on Large or smaller
      const level = fighterChar.level || 3;
      const isTelekineticAdept = level >= 7;
      
      // Update psionic dice (free once per short rest at L7+)
      let spendDie = true;
      if (isTelekineticAdept && !state.turnState?.freeTelemovementUsed) {
        spendDie = false;
      }
      
      const updatedFeatures = spendDie ? fighterChar.features.map(f => {
        if (f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power') {
          return {
            ...f,
            psionicDice: {
              ...f.psionicDice,
              current: f.psionicDice.current - 1
            }
          };
        }
        return f;
      }) : fighterChar.features;
      
      updatedPlayerCharactersTM.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersTM,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          freeTelemovementUsed: !spendDie ? true : state.turnState?.freeTelemovementUsed,
          pendingTelekineticMovement: {
            targetId,
            targetType,
            distance: 30,
            direction
          }
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Telekinetic Movement',
          actionIcon: '🔮',
          result: `Moving ${targetType || 'target'} 30ft!${!spendDie ? ' (Free use)' : ''}`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'telekinetic_movement',
            characterId,
            characterName: fighterChar.name,
            targetId,
            targetType,
            distance: 30,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'BATTLE_MASTER_RELENTLESS': {
      // Battle Master L15: Regain 1 superiority die on initiative if at 0
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersBMR = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersBMR.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 1;
      if (level < 15) return state; // Requires level 15
      
      // Check for Combat Superiority feature with 0 dice
      const superiorityFeature = fighterChar.features?.find(f => 
        f.id === 'combat-superiority' || f.name?.toLowerCase() === 'combat superiority'
      );
      
      if (!superiorityFeature?.superiorityDice || superiorityFeature.superiorityDice.current > 0) {
        return state; // Not at 0 dice
      }
      
      // Regain 1 die
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'combat-superiority' || f.name?.toLowerCase() === 'combat superiority') {
          return {
            ...f,
            superiorityDice: {
              ...f.superiorityDice,
              current: 1
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersBMR.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersBMR,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'battle_master_relentless',
            characterId,
            characterName: fighterChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'EXECUTE_MANEUVER': {
      // Battle Master: Execute a specific maneuver with full effect
      const { characterId, maneuverName, targetId, attackHit = true } = action.payload;
      
      const updatedPlayerCharactersEM = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersEM.get(characterId);
      
      if (!fighterChar) return state;
      
      // Check for Combat Superiority feature
      const superiorityFeature = fighterChar.features?.find(f => 
        f.id === 'combat-superiority' || f.name?.toLowerCase() === 'combat superiority'
      );
      
      if (!superiorityFeature?.superiorityDice || superiorityFeature.superiorityDice.current <= 0) {
        return state; // Not enough dice
      }
      
      // Get die size based on level
      const level = fighterChar.level || 3;
      let dieSize = 8;
      if (level >= 18) dieSize = 12;
      else if (level >= 10) dieSize = 10;
      
      // Roll superiority die
      const superiorityRoll = Math.floor(Math.random() * dieSize) + 1;
      
      // Update superiority dice
      const updatedFeatures = fighterChar.features.map(f => {
        if (f.id === 'combat-superiority' || f.name?.toLowerCase() === 'combat superiority') {
          return {
            ...f,
            superiorityDice: {
              ...f.superiorityDice,
              current: f.superiorityDice.current - 1
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersEM.set(characterId, {
        ...fighterChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Apply maneuver effects based on type
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      let resultText = `Rolled d${dieSize}: ${superiorityRoll}`;
      let targetEffects = {};
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        
        // Calculate maneuver save DC: 8 + prof + max(STR, DEX)
        const profBonus = Math.ceil(level / 4) + 1;
        const strScore = fighterChar.abilityScores?.strength?.score || 10;
        const dexScore = fighterChar.abilityScores?.dexterity?.score || 10;
        const strMod = Math.floor((strScore - 10) / 2);
        const dexMod = Math.floor((dexScore - 10) / 2);
        const saveDC = 8 + profBonus + Math.max(strMod, dexMod);
        
        switch (maneuverName?.toLowerCase()) {
          case 'trip attack':
          case 'trip-attack': {
            // STR save or prone
            const targetStrMod = target.abilityScores?.strength?.modifier ?? 
                                (target.str ? Math.floor((target.str - 10) / 2) : 0);
            const saveRoll = Math.floor(Math.random() * 20) + 1;
            const saveTotal = saveRoll + targetStrMod;
            const saveFailed = saveTotal < saveDC;
            
            if (saveFailed) {
              updatedEnemies = state.enemies.map(e => {
                if (e.id === targetId) {
                  return {
                    ...e,
                    conditions: [...(e.conditions || []), 'prone'],
                    conditionSources: {
                      ...(e.conditionSources || {}),
                      prone: { source: 'Trip Attack', duration: 1, appliedRound: state.rightPanel?.round || 1 }
                    }
                  };
                }
                return e;
              });
              resultText = `+${superiorityRoll} damage, ${targetName} knocked prone!`;
            } else {
              resultText = `+${superiorityRoll} damage, ${targetName} kept footing (STR save ${saveTotal} vs DC ${saveDC})`;
            }
            break;
          }
          
          case 'menacing attack':
          case 'menacing-attack': {
            // WIS save or frightened
            const targetWisMod = target.abilityScores?.wisdom?.modifier ?? 
                                (target.wis ? Math.floor((target.wis - 10) / 2) : 0);
            const saveRoll = Math.floor(Math.random() * 20) + 1;
            const saveTotal = saveRoll + targetWisMod;
            const saveFailed = saveTotal < saveDC;
            
            if (saveFailed) {
              updatedEnemies = state.enemies.map(e => {
                if (e.id === targetId) {
                  return {
                    ...e,
                    conditions: [...(e.conditions || []), 'frightened'],
                    conditionSources: {
                      ...(e.conditionSources || {}),
                      frightened: { source: 'Menacing Attack', sourceId: characterId, duration: 1, appliedRound: state.rightPanel?.round || 1 }
                    }
                  };
                }
                return e;
              });
              resultText = `+${superiorityRoll} damage, ${targetName} frightened!`;
            } else {
              resultText = `+${superiorityRoll} damage, ${targetName} resisted fear (WIS save ${saveTotal} vs DC ${saveDC})`;
            }
            break;
          }
          
          case 'pushing attack':
          case 'pushing-attack': {
            // STR save or pushed 15ft
            const targetStrMod = target.abilityScores?.strength?.modifier ?? 
                                (target.str ? Math.floor((target.str - 10) / 2) : 0);
            const saveRoll = Math.floor(Math.random() * 20) + 1;
            const saveTotal = saveRoll + targetStrMod;
            const saveFailed = saveTotal < saveDC;
            
            resultText = saveFailed 
              ? `+${superiorityRoll} damage, ${targetName} pushed 15ft!`
              : `+${superiorityRoll} damage, ${targetName} held ground (STR save ${saveTotal} vs DC ${saveDC})`;
            break;
          }
          
          case 'disarming attack':
          case 'disarming-attack': {
            // STR save or drop weapon
            const targetStrMod = target.abilityScores?.strength?.modifier ?? 
                                (target.str ? Math.floor((target.str - 10) / 2) : 0);
            const saveRoll = Math.floor(Math.random() * 20) + 1;
            const saveTotal = saveRoll + targetStrMod;
            const saveFailed = saveTotal < saveDC;
            
            if (saveFailed) {
              updatedEnemies = state.enemies.map(e => {
                if (e.id === targetId) {
                  return {
                    ...e,
                    conditions: [...(e.conditions || []), 'disarmed'],
                    conditionSources: {
                      ...(e.conditionSources || {}),
                      disarmed: { source: 'Disarming Attack', duration: 1, appliedRound: state.rightPanel?.round || 1 }
                    }
                  };
                }
                return e;
              });
              resultText = `+${superiorityRoll} damage, ${targetName} disarmed!`;
            } else {
              resultText = `+${superiorityRoll} damage, ${targetName} kept weapon (STR save ${saveTotal} vs DC ${saveDC})`;
            }
            break;
          }
          
          default:
            // Generic damage-adding maneuver (Precision Attack, Riposte, etc.)
            resultText = `+${superiorityRoll} damage!`;
        }
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersEM,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: maneuverName || 'Maneuver',
          actionIcon: '⚔️',
          result: resultText,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'execute_maneuver',
            characterId,
            characterName: fighterChar.name,
            maneuverName,
            targetId,
            targetName,
            superiorityRoll,
            dieSize,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ELDRITCH KNIGHT FEATURES (XPHB 2024)
    // ========================================================================
    
    case 'WAR_MAGIC': {
      // Eldritch Knight L7: Cast cantrip + bonus action weapon attack
      const { characterId, cantrip } = action.payload;
      
      const fighterChar = state.playerCharacters?.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 1;
      if (level < 7) return state; // Requires level 7
      
      // Check for Eldritch Knight subclass
      const subclass = fighterChar.subclass?.toLowerCase() || '';
      if (!subclass.includes('eldritch') && !subclass.includes('knight')) {
        return state;
      }
      
      // Grant bonus action weapon attack after casting cantrip
      return {
        ...state,
        turnState: {
          ...state.turnState,
          warMagicBonusAttackGranted: true,
          castCantrip: cantrip
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'War Magic',
          actionIcon: '⚔️✨',
          result: 'Cantrip cast! Bonus action weapon attack granted!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'war_magic',
            characterId,
            characterName: fighterChar.name,
            cantrip,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'ELDRITCH_STRIKE': {
      // Eldritch Knight L7: After weapon hit, target has disadvantage on saves vs your spells
      const { characterId, targetId } = action.payload;
      
      const fighterChar = state.playerCharacters?.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 1;
      if (level < 7) return state; // Requires level 7
      
      // Check for Eldritch Knight subclass
      const subclass = fighterChar.subclass?.toLowerCase() || '';
      if (!subclass.includes('eldritch') && !subclass.includes('knight')) {
        return state;
      }
      
      // Apply disadvantage on saves to target
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            return {
              ...e,
              conditionSources: {
                ...(e.conditionSources || {}),
                eldritchStrike: {
                  source: 'Eldritch Strike',
                  sourceId: characterId,
                  appliedRound: state.rightPanel?.round || 1,
                  duration: 1, // Until end of your next turn
                  effect: 'disadvantageOnSpellSaves'
                }
              }
            };
          }
          return e;
        });
      }
      
      return {
        ...state,
        enemies: updatedEnemies,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'eldritch_strike',
            characterId,
            characterName: fighterChar.name,
            targetId,
            targetName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'ARCANE_CHARGE': {
      // Eldritch Knight L15: Teleport 30ft when using Action Surge
      const { characterId, targetPosition } = action.payload;
      
      const fighterChar = state.playerCharacters?.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 1;
      if (level < 15) return state; // Requires level 15
      
      // Check for Eldritch Knight subclass
      const subclass = fighterChar.subclass?.toLowerCase() || '';
      if (!subclass.includes('eldritch') && !subclass.includes('knight')) {
        return state;
      }
      
      // Must have used Action Surge this turn
      if (!state.turnState?.actionSurgeUsedThisTurn) {
        return state;
      }
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          pendingTeleport: {
            characterId,
            targetPosition,
            distance: 30,
            type: 'arcane_charge'
          }
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Arcane Charge',
          actionIcon: '⚡✨',
          result: 'Teleporting up to 30ft!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'arcane_charge',
            characterId,
            characterName: fighterChar.name,
            targetPosition,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'IMPROVED_WAR_MAGIC': {
      // Eldritch Knight L18: Cast 1st/2nd level spell + bonus action weapon attack
      const { characterId, spellName, spellLevel } = action.payload;
      
      const fighterChar = state.playerCharacters?.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 1;
      if (level < 18) return state; // Requires level 18
      
      // Check for Eldritch Knight subclass
      const subclass = fighterChar.subclass?.toLowerCase() || '';
      if (!subclass.includes('eldritch') && !subclass.includes('knight')) {
        return state;
      }
      
      // Spell must be 1st or 2nd level
      if (spellLevel > 2) {
        return state;
      }
      
      // Grant bonus action weapon attack after casting spell
      return {
        ...state,
        turnState: {
          ...state.turnState,
          warMagicBonusAttackGranted: true,
          castSpell: spellName
        },
        actionResultPopup: {
          actorName: fighterChar.name || 'Fighter',
          actionName: 'Improved War Magic',
          actionIcon: '⚔️🔮',
          result: `${spellName} cast! Bonus action weapon attack granted!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'improved_war_magic',
            characterId,
            characterName: fighterChar.name,
            spellName,
            spellLevel,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'SETUP_ELDRITCH_KNIGHT_SPELLCASTING': {
      // Initialize Eldritch Knight spellcasting (1/3 caster)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersEK = new Map(state.playerCharacters);
      const fighterChar = updatedPlayerCharactersEK.get(characterId);
      
      if (!fighterChar) return state;
      
      const level = fighterChar.level || 3;
      
      // Calculate spell slots (1/3 caster rounded up at levels 3+)
      const effectiveCasterLevel = Math.ceil(level / 3);
      const spellSlots = {
        1: { max: effectiveCasterLevel >= 1 ? Math.min(4, 1 + Math.floor(effectiveCasterLevel / 2)) : 0, current: 0 },
        2: { max: effectiveCasterLevel >= 3 ? Math.min(3, Math.floor((effectiveCasterLevel - 2) / 2) + 1) : 0, current: 0 },
        3: { max: effectiveCasterLevel >= 5 ? Math.min(3, Math.floor((effectiveCasterLevel - 4) / 2) + 1) : 0, current: 0 },
        4: { max: effectiveCasterLevel >= 7 ? Math.min(3, Math.floor((effectiveCasterLevel - 6) / 2) + 1) : 0, current: 0 }
      };
      
      // Known cantrips: 2 at L3, 3 at L10
      const cantripCount = level >= 10 ? 3 : 2;
      
      // Known spells: 3 at L3, +1 per level (mostly Abjuration/Evocation)
      const knownSpells = 3 + Math.max(0, Math.floor((level - 3) / 1));
      
      // Eldritch Knight default cantrips (combat-focused)
      const defaultCantrips = ['fire-bolt', 'booming-blade', 'green-flame-blade'].slice(0, cantripCount);
      
      // Eldritch Knight default spells (Abjuration/Evocation)
      const defaultSpells = [
        'shield', 'absorb-elements', 'magic-missile',
        'burning-hands', 'thunderwave', 'chromatic-orb'
      ].slice(0, Math.min(knownSpells, 6));
      
      const spellcasting = {
        ability: 'intelligence',
        spellSlots,
        cantripsKnown: defaultCantrips,
        spellsKnown: defaultSpells,
        restrictions: ['abjuration', 'evocation'], // Most must be from these schools
        freeSchoolSlots: Math.floor((level - 3) / 4) + 1 // Some can be any school
      };
      
      updatedPlayerCharactersEK.set(characterId, {
        ...fighterChar,
        spellcasting,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersEK,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'eldritch_knight_setup',
            characterId,
            characterName: fighterChar.name,
            effectiveCasterLevel,
            timestamp: Date.now()
          }
        ]
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
