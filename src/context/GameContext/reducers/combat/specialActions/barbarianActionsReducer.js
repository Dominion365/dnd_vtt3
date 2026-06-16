/**
 * Barbarian Actions Reducer - Handles Barbarian Rage and combat abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

export const barbarianActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // BARBARIAN RAGE ACTIONS (XPHB 2024)
    // ========================================================================
    
    case 'ENTER_RAGE': {
      // Barbarian enters Rage (Bonus Action)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersRage = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersRage.get(characterId);
      
      if (!barbarianChar) return state;
      
      // Check for Rage uses
      const rageFeature = barbarianChar.features?.find(f => 
        f.id === 'rage' || f.name?.toLowerCase() === 'rage'
      );
      
      if (!rageFeature?.uses || rageFeature.uses.current <= 0) {
        return state; // No rages remaining
      }
      
      // Get rage damage bonus based on level
      const level = barbarianChar.level || 1;
      let rageDamage = 2;
      if (level >= 16) rageDamage = 4;
      else if (level >= 9) rageDamage = 3;
      
      // Update features
      const updatedFeatures = barbarianChar.features.map(f => {
        if (f.id === 'rage' || f.name?.toLowerCase() === 'rage') {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses.current - 1 },
            rageDamage,
            active: true
          };
        }
        return f;
      });
      
      // Add raging condition
      const currentConditions = barbarianChar.conditions || [];
      const newConditions = [...new Set([...currentConditions, 'raging'])];
      
      updatedPlayerCharactersRage.set(characterId, {
        ...barbarianChar,
        features: updatedFeatures,
        conditions: newConditions,
        rageActive: true,
        rageDamage,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRage,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'RAGE!',
          actionIcon: '😤',
          result: `Entered Rage! +${rageDamage} melee damage, resistance to BPS!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'enter_rage',
            characterId,
            characterName: barbarianChar.name,
            rageDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_RAGE': {
      // Barbarian's Rage ends (voluntary or forced)
      const { characterId, reason } = action.payload;
      
      const updatedPlayerCharactersER = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersER.get(characterId);
      
      if (!barbarianChar) return state;
      
      // Remove raging condition and rage state
      const updatedFeatures = barbarianChar.features?.map(f => {
        if (f.id === 'rage' || f.name?.toLowerCase() === 'rage') {
          return { ...f, active: false };
        }
        return f;
      });
      
      const currentConditions = barbarianChar.conditions || [];
      const newConditions = currentConditions.filter(c => c !== 'raging');
      
      updatedPlayerCharactersER.set(characterId, {
        ...barbarianChar,
        features: updatedFeatures,
        conditions: newConditions,
        rageActive: false,
        rageDamage: 0,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersER,
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Rage Ends',
          actionIcon: '😌',
          result: reason || 'Rage has ended.',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'end_rage',
            characterId,
            characterName: barbarianChar.name,
            reason: reason || 'ended',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RECKLESS_ATTACK': {
      // Barbarian uses Reckless Attack (first attack of turn)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersRA = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersRA.get(characterId);
      
      if (!barbarianChar) return state;
      
      // Add reckless condition (advantage on attacks, attacks against have advantage)
      const currentConditions = barbarianChar.conditions || [];
      const newConditions = [...new Set([...currentConditions, 'reckless'])];
      
      updatedPlayerCharactersRA.set(characterId, {
        ...barbarianChar,
        conditions: newConditions,
        conditionSources: {
          ...(barbarianChar.conditionSources || {}),
          reckless: { 
            source: 'Reckless Attack', 
            duration: 1, 
            appliedRound: state.rightPanel?.round || 1 
          }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRA,
        turnState: {
          ...state.turnState,
          recklessAttack: true
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Reckless Attack',
          actionIcon: '⚔️',
          result: 'Advantage on STR attacks! Attacks against you have advantage.',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'reckless_attack',
            characterId,
            characterName: barbarianChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'USE_DANGER_SENSE': {
      // Barbarian uses Danger Sense (advantage on DEX saves)
      const { characterId, saveType } = action.payload;
      
      // Simply log the use - advantage is applied in save calculation
      return {
        ...state,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'danger_sense',
            characterId,
            saveType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_RAGE': {
      // Restore Rage uses (on rest)
      const { characterId, restoreToMax } = action.payload;
      
      const updatedPlayerCharactersRR = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersRR.get(characterId);
      
      if (!barbarianChar) return state;
      
      const updatedFeatures = barbarianChar.features?.map(f => {
        if (f.id === 'rage' || f.name?.toLowerCase() === 'rage') {
          return {
            ...f,
            uses: {
              ...f.uses,
              current: restoreToMax ? f.uses.max : f.uses.current + 1
            },
            active: false
          };
        }
        return f;
      });
      
      updatedPlayerCharactersRR.set(characterId, {
        ...barbarianChar,
        features: updatedFeatures,
        rageActive: false,
        rageDamage: 0,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRR
      };
    }
    
    // ========================================================================
    // BARBARIAN SUBCLASS FEATURES (XPHB 2024)
    // ========================================================================
    
    case 'FRENZY': {
      // Path of the Berserker: Bonus action attack while raging
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharactersF = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersF.get(characterId);
      
      if (!barbarianChar) return state;
      
      // Must be raging
      if (!barbarianChar.conditions?.includes('raging')) {
        return state;
      }
      
      // Check for Frenzy feature (Path of the Berserker Level 3+)
      const frenzyFeature = barbarianChar.features?.find(f => 
        f.id === 'frenzy' || f.name?.toLowerCase() === 'frenzy'
      );
      
      if (!frenzyFeature) {
        return state; // Not a Berserker
      }
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          frenzyAttackGranted: true
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Frenzy',
          actionIcon: '😤',
          result: 'Frenzied bonus attack granted!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'frenzy',
            characterId,
            characterName: barbarianChar.name,
            targetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RAGE_OF_THE_WILDS': {
      // Path of the Wild Heart: Animal aspect abilities when raging
      const { characterId, aspect } = action.payload;
      
      const updatedPlayerCharactersRW = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersRW.get(characterId);
      
      if (!barbarianChar) return state;
      
      // Must be raging
      if (!barbarianChar.conditions?.includes('raging')) {
        return state;
      }
      
      // Valid aspects: bear, eagle, wolf
      const validAspects = ['bear', 'eagle', 'wolf'];
      if (!validAspects.includes(aspect?.toLowerCase())) {
        return state;
      }
      
      // Apply aspect effects
      let aspectEffect = {};
      let resultText = '';
      
      switch (aspect.toLowerCase()) {
        case 'bear':
          // Resistance to all damage except Psychic
          aspectEffect = {
            resistances: ['bludgeoning', 'piercing', 'slashing', 'acid', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'poison', 'radiant', 'thunder'],
            description: 'Resistance to all damage except Psychic'
          };
          resultText = 'Bear Aspect: Resistance to all damage except Psychic!';
          break;
        case 'eagle':
          // Dash as bonus action
          aspectEffect = {
            dashAsBonus: true,
            description: 'Can Dash as a bonus action'
          };
          resultText = 'Eagle Aspect: Can Dash as bonus action!';
          break;
        case 'wolf':
          // Allies have advantage on melee attacks vs enemies within 5ft of you
          aspectEffect = {
            allyAdvantage: true,
            description: 'Allies have advantage on melee attacks vs enemies within 5ft'
          };
          resultText = 'Wolf Aspect: Allies have advantage on nearby enemies!';
          break;
      }
      
      updatedPlayerCharactersRW.set(characterId, {
        ...barbarianChar,
        rageAspect: aspect.toLowerCase(),
        rageAspectEffect: aspectEffect,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRW,
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Rage of the Wilds',
          actionIcon: '🐻',
          result: resultText,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'rage_of_the_wilds',
            characterId,
            characterName: barbarianChar.name,
            aspect,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'DIVINE_FURY': {
      // Path of the Zealot: Extra damage on first hit each turn while raging
      const { characterId, targetId, damageType = 'radiant' } = action.payload;
      
      const updatedPlayerCharactersDF = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersDF.get(characterId);
      
      if (!barbarianChar) return state;
      
      // Must be raging
      if (!barbarianChar.conditions?.includes('raging')) {
        return state;
      }
      
      // Check for Divine Fury feature (Path of the Zealot Level 3+)
      const divineFuryFeature = barbarianChar.features?.find(f => 
        f.id === 'divine-fury' || f.name?.toLowerCase() === 'divine fury'
      );
      
      if (!divineFuryFeature) {
        return state; // Not a Zealot
      }
      
      // Can only use once per turn
      if (state.turnState?.divineFuryUsedThisTurn) {
        return state;
      }
      
      // Calculate damage: 1d6 + half barbarian level
      const level = barbarianChar.level || 1;
      const bonusDamage = Math.floor(level / 2);
      const dieRoll = Math.floor(Math.random() * 6) + 1;
      const totalDamage = dieRoll + bonusDamage;
      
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
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          divineFuryUsedThisTurn: true
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Divine Fury',
          actionIcon: '⚡',
          result: `${totalDamage} ${damageType} damage to ${targetName}! (1d6[${dieRoll}]+${bonusDamage})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'divine_fury',
            characterId,
            characterName: barbarianChar.name,
            targetId,
            targetName,
            damage: totalDamage,
            damageType,
            dieRoll,
            bonusDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'BATTERING_ROOTS': {
      // Path of the World Tree: Push and prone on hit while raging (Level 10+)
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharactersBR = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersBR.get(characterId);
      
      if (!barbarianChar) return state;
      
      // Must be raging
      if (!barbarianChar.conditions?.includes('raging')) {
        return state;
      }
      
      const level = barbarianChar.level || 1;
      if (level < 10) return state; // Requires level 10
      
      // Check for Battering Roots feature
      const batteringRootsFeature = barbarianChar.features?.find(f => 
        f.id === 'battering-roots' || f.name?.toLowerCase() === 'battering roots'
      );
      
      if (!batteringRootsFeature) {
        return state; // Not World Tree
      }
      
      // Target makes STR save
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      let saveSuccess = false;
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        
        // Calculate save DC: 8 + prof + max(STR, CON)
        const profBonus = Math.ceil(level / 4) + 1;
        const strScore = barbarianChar.abilityScores?.strength?.score || 10;
        const conScore = barbarianChar.abilityScores?.constitution?.score || 10;
        const strMod = Math.floor((strScore - 10) / 2);
        const conMod = Math.floor((conScore - 10) / 2);
        const saveDC = 8 + profBonus + Math.max(strMod, conMod);
        
        // Target rolls STR save
        const targetStrMod = target.abilityScores?.strength?.modifier ?? 
                            (target.str ? Math.floor((target.str - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + targetStrMod;
        saveSuccess = saveTotal >= saveDC;
        
        if (!saveSuccess) {
          // Push 10ft and knock prone
          updatedEnemies = state.enemies.map(e => {
            if (e.id === targetId) {
              return {
                ...e,
                conditions: [...(e.conditions || []), 'prone'],
                conditionSources: {
                  ...(e.conditionSources || {}),
                  prone: { 
                    source: 'Battering Roots', 
                    duration: 1, 
                    appliedRound: state.rightPanel?.round || 1 
                  }
                }
              };
            }
            return e;
          });
        }
      }
      
      return {
        ...state,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Battering Roots',
          actionIcon: '🌳',
          result: saveSuccess 
            ? `${targetName} resisted! (STR save successful)`
            : `${targetName} pushed 10ft and knocked prone!`,
          isSuccess: !saveSuccess,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'battering_roots',
            characterId,
            characterName: barbarianChar.name,
            targetId,
            targetName,
            saveSuccess,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'INTIMIDATING_PRESENCE': {
      // Path of the Berserker Level 14: Frighten a creature
      const { characterId, targetId } = action.payload;
      
      const updatedPlayerCharactersIP = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersIP.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 14) return state; // Requires level 14
      
      // Check for Intimidating Presence feature
      const ipFeature = barbarianChar.features?.find(f => 
        f.id === 'intimidating-presence' || f.name?.toLowerCase() === 'intimidating presence'
      );
      
      if (!ipFeature) {
        return state; // Not a Berserker
      }
      
      // Target makes WIS save
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      let saveSuccess = false;
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        
        // Calculate save DC: 8 + prof + max(STR, CON)
        const profBonus = Math.ceil(level / 4) + 1;
        const strScore = barbarianChar.abilityScores?.strength?.score || 10;
        const conScore = barbarianChar.abilityScores?.constitution?.score || 10;
        const strMod = Math.floor((strScore - 10) / 2);
        const conMod = Math.floor((conScore - 10) / 2);
        const saveDC = 8 + profBonus + Math.max(strMod, conMod);
        
        // Target rolls WIS save
        const targetWisMod = target.abilityScores?.wisdom?.modifier ?? 
                            (target.wis ? Math.floor((target.wis - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + targetWisMod;
        saveSuccess = saveTotal >= saveDC;
        
        if (!saveSuccess) {
          // Frighten for 1 minute (10 rounds)
          updatedEnemies = state.enemies.map(e => {
            if (e.id === targetId) {
              return {
                ...e,
                conditions: [...(e.conditions || []), 'frightened'],
                conditionSources: {
                  ...(e.conditionSources || {}),
                  frightened: { 
                    source: 'Intimidating Presence', 
                    sourceId: characterId,
                    duration: 10, 
                    appliedRound: state.rightPanel?.round || 1 
                  }
                }
              };
            }
            return e;
          });
        }
      }
      
      return {
        ...state,
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Intimidating Presence',
          actionIcon: '😨',
          result: saveSuccess 
            ? `${targetName} resisted! (WIS save successful)`
            : `${targetName} is frightened for 1 minute!`,
          isSuccess: !saveSuccess,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'intimidating_presence',
            characterId,
            characterName: barbarianChar.name,
            targetId,
            targetName,
            saveSuccess,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'ZEALOUS_PRESENCE': {
      // Path of the Zealot Level 10: Allies get advantage (1/LR)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersZP = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersZP.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 10) return state; // Requires level 10
      
      // Check for Zealous Presence feature and uses
      const zpFeature = barbarianChar.features?.find(f => 
        f.id === 'zealous-presence' || f.name?.toLowerCase() === 'zealous presence'
      );
      
      if (!zpFeature?.uses || zpFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Update features to decrement uses
      const updatedFeatures = barbarianChar.features.map(f => {
        if (f.id === 'zealous-presence' || f.name?.toLowerCase() === 'zealous presence') {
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
      
      updatedPlayerCharactersZP.set(characterId, {
        ...barbarianChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Grant advantage to all allies within 60ft until start of next turn
      // This is tracked in turnState and applied during attack/save rolls
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersZP,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          zealousPresenceActive: {
            sourceId: characterId,
            expiresOnTurn: characterId, // Expires at start of Barbarian's next turn
            round: state.rightPanel?.round || 1
          }
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Zealous Presence',
          actionIcon: '✨',
          result: 'Allies within 60ft have advantage on attacks and saves!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'zealous_presence',
            characterId,
            characterName: barbarianChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RETALIATION': {
      // Path of the Berserker Level 10: Reaction melee attack when hit
      const { characterId, targetId } = action.payload;
      
      const barbarianChar = state.playerCharacters?.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 10) return state; // Requires level 10
      
      // Check for Retaliation feature
      const retaliationFeature = barbarianChar.features?.find(f => 
        f.id === 'retaliation' || f.name?.toLowerCase() === 'retaliation'
      );
      
      if (!retaliationFeature) {
        return state; // Not a Berserker
      }
      
      // Grant reaction attack
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true,
          retaliationAttackGranted: {
            targetId,
            sourceId: characterId
          }
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Retaliation',
          actionIcon: '⚔️',
          result: 'Reaction melee attack granted!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'retaliation',
            characterId,
            characterName: barbarianChar.name,
            targetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_ZEALOUS_PRESENCE': {
      // Restore Zealous Presence uses (on long rest)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersZP = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersZP.get(characterId);
      
      if (!barbarianChar) return state;
      
      const updatedFeatures = barbarianChar.features?.map(f => {
        if (f.id === 'zealous-presence' || f.name?.toLowerCase() === 'zealous presence') {
          return {
            ...f,
            uses: {
              max: 1,
              current: 1,
              resetOn: 'long rest'
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersZP.set(characterId, {
        ...barbarianChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersZP
      };
    }
    
    case 'BRUTAL_STRIKE': {
      // Level 9+: Forgo advantage on Reckless Attack for extra damage + effect
      const { characterId, targetId, effectChoice } = action.payload;
      
      const updatedPlayerCharactersBS = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersBS.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 9) return state; // Requires level 9
      
      // Must be using Reckless Attack
      if (!state.turnState?.recklessAttack) {
        return state;
      }
      
      // Calculate damage: 1d10 (2d10 at L17+)
      const numDice = level >= 17 ? 2 : 1;
      let totalDamage = 0;
      const rolls = [];
      for (let i = 0; i < numDice; i++) {
        const roll = Math.floor(Math.random() * 10) + 1;
        rolls.push(roll);
        totalDamage += roll;
      }
      
      // Apply effect based on choice
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      let effectText = '';
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        
        switch (effectChoice?.toLowerCase()) {
          case 'forceful-blow':
          case 'forceful blow':
            // Push 15ft and follow up
            effectText = `Pushed ${targetName} 15ft!`;
            break;
            
          case 'hamstring-blow':
          case 'hamstring blow':
            // Reduce speed by 15ft
            updatedEnemies = state.enemies.map(e => {
              if (e.id === targetId) {
                return {
                  ...e,
                  speedReduction: (e.speedReduction || 0) + 15,
                  conditionSources: {
                    ...(e.conditionSources || {}),
                    hamstrung: { source: 'Hamstring Blow', duration: 1, appliedRound: state.rightPanel?.round || 1 }
                  }
                };
              }
              return e;
            });
            effectText = `${targetName}'s speed reduced by 15ft!`;
            break;
            
          case 'staggering-blow':
          case 'staggering blow':
            if (level >= 13) {
              // Disadvantage on saves, no reactions
              updatedEnemies = state.enemies.map(e => {
                if (e.id === targetId) {
                  return {
                    ...e,
                    conditions: [...(e.conditions || []), 'staggered'],
                    conditionSources: {
                      ...(e.conditionSources || {}),
                      staggered: { source: 'Staggering Blow', duration: 1, appliedRound: state.rightPanel?.round || 1 }
                    }
                  };
                }
                return e;
              });
              effectText = `${targetName} staggered (disadv. on saves, no reactions)!`;
            }
            break;
            
          case 'sundering-blow':
          case 'sundering blow':
            if (level >= 13) {
              // +5 to next attack
              effectText = `Next attack vs ${targetName} has +5 to hit!`;
            }
            break;
            
          default:
            effectText = 'Extra damage dealt!';
        }
      }
      
      // Apply damage to target
      if (target) {
        updatedEnemies = updatedEnemies.map(e => {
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
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          brutalStrikeUsedThisTurn: true,
          // Remove advantage for this attack
          recklessAttackAdvantage: false,
          sunderingBlowTarget: effectChoice?.toLowerCase().includes('sundering') ? targetId : null
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Brutal Strike',
          actionIcon: '💥',
          result: `+${totalDamage} damage (${numDice}d10[${rolls.join('+')}])! ${effectText}`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'brutal_strike',
            characterId,
            characterName: barbarianChar.name,
            targetId,
            targetName,
            damage: totalDamage,
            effect: effectChoice,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RELENTLESS_RAGE': {
      // Level 11+: CON save to stay at HP instead of falling to 0 while raging
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersRR = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersRR.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 11) return state; // Requires level 11
      
      // Must be raging
      if (!barbarianChar.conditions?.includes('raging')) {
        return state;
      }
      
      // Calculate save DC: 10 + 5 per previous use
      const previousUses = barbarianChar.relentlessRageUses || 0;
      const saveDC = 10 + (previousUses * 5);
      
      // Make CON save
      const conScore = barbarianChar.abilityScores?.constitution?.score || 10;
      const conMod = Math.floor((conScore - 10) / 2);
      const profBonus = Math.ceil(level / 4) + 1;
      const saveRoll = Math.floor(Math.random() * 20) + 1;
      const saveTotal = saveRoll + conMod + profBonus; // Proficient in CON saves
      const saveSuccess = saveTotal >= saveDC;
      
      // Calculate HP restored: Barbarian level × 2
      const hpRestored = level * 2;
      
      if (saveSuccess) {
        const maxHp = barbarianChar.hitPoints?.max ?? barbarianChar.maxHp ?? 1;
        
        updatedPlayerCharactersRR.set(characterId, {
          ...barbarianChar,
          hitPoints: barbarianChar.hitPoints ? {
            ...barbarianChar.hitPoints,
            current: hpRestored
          } : undefined,
          hp: barbarianChar.hp !== undefined ? hpRestored : undefined,
          relentlessRageUses: previousUses + 1,
          updatedAt: Date.now()
        });
      } else {
        // Save failed - falls unconscious
        const currentConditions = barbarianChar.conditions || [];
        const newConditions = currentConditions.filter(c => c !== 'raging');
        newConditions.push('unconscious');
        
        updatedPlayerCharactersRR.set(characterId, {
          ...barbarianChar,
          hitPoints: barbarianChar.hitPoints ? {
            ...barbarianChar.hitPoints,
            current: 0
          } : undefined,
          hp: barbarianChar.hp !== undefined ? 0 : undefined,
          conditions: newConditions,
          rageActive: false,
          rageDamage: 0,
          relentlessRageUses: previousUses + 1,
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRR,
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Relentless Rage',
          actionIcon: saveSuccess ? '💪' : '💀',
          result: saveSuccess 
            ? `CON save ${saveTotal} vs DC ${saveDC}: SUCCESS! Restored to ${hpRestored} HP!`
            : `CON save ${saveTotal} vs DC ${saveDC}: FAILED! Falls unconscious!`,
          isSuccess: saveSuccess,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'relentless_rage',
            characterId,
            characterName: barbarianChar.name,
            saveRoll,
            saveTotal,
            saveDC,
            saveSuccess,
            hpRestored: saveSuccess ? hpRestored : 0,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'VITALITY_OF_THE_TREE': {
      // World Tree L3: Gain temp HP on rage, grant temp HP when rage ends
      const { characterId, isRageStart, targetAllyId } = action.payload;
      
      const updatedPlayerCharactersVT = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersVT.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      const tempHp = level; // Temp HP = Barbarian level
      
      if (isRageStart) {
        // Grant temp HP to self on rage start
        updatedPlayerCharactersVT.set(characterId, {
          ...barbarianChar,
          temporaryHitPoints: (barbarianChar.temporaryHitPoints || 0) + tempHp,
          updatedAt: Date.now()
        });
        
        return {
          ...state,
          playerCharacters: updatedPlayerCharactersVT,
          actionResultPopup: {
            actorName: barbarianChar.name || 'Barbarian',
            actionName: 'Vitality of the Tree',
            actionIcon: '🌳',
            result: `Gained ${tempHp} temporary HP!`,
            isSuccess: true,
            timestamp: Date.now()
          },
          combatLog: [
            ...(state.combatLog || []),
            {
              type: 'vitality_of_the_tree',
              characterId,
              characterName: barbarianChar.name,
              tempHp,
              isRageStart: true,
              timestamp: Date.now(),
              round: state.rightPanel?.round || 1
            }
          ]
        };
      } else {
        // Grant temp HP to ally within 10ft when rage ends
        let allyName = 'Ally';
        
        if (targetAllyId) {
          const ally = updatedPlayerCharactersVT.get(targetAllyId);
          if (ally) {
            allyName = ally.name;
            updatedPlayerCharactersVT.set(targetAllyId, {
              ...ally,
              temporaryHitPoints: (ally.temporaryHitPoints || 0) + tempHp,
              updatedAt: Date.now()
            });
          }
        }
        
        return {
          ...state,
          playerCharacters: updatedPlayerCharactersVT,
          actionResultPopup: {
            actorName: barbarianChar.name || 'Barbarian',
            actionName: 'Vitality of the Tree',
            actionIcon: '🌳',
            result: `${allyName} gained ${tempHp} temporary HP!`,
            isSuccess: true,
            timestamp: Date.now()
          },
          combatLog: [
            ...(state.combatLog || []),
            {
              type: 'vitality_of_the_tree',
              characterId,
              characterName: barbarianChar.name,
              targetAllyId,
              allyName,
              tempHp,
              isRageStart: false,
              timestamp: Date.now(),
              round: state.rightPanel?.round || 1
            }
          ]
        };
      }
    }
    
    case 'BRANCHES_OF_THE_TREE': {
      // World Tree L6: Teleport up to 60ft to space within 5ft of ally/enemy while raging
      const { characterId, targetPosition, nearEntityId, nearEntityName } = action.payload;
      
      const updatedPlayerCharactersBT = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersBT.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 6) return state; // Requires level 6
      
      // Must be raging
      if (!barbarianChar.conditions?.includes('raging')) {
        return state;
      }
      
      // Update position (actual position change handled by movement system)
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          pendingTeleport: {
            characterId,
            targetPosition,
            distance: 60,
            type: 'branches_of_the_tree'
          }
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Branches of the Tree',
          actionIcon: '🌲',
          result: `Teleporting up to 60ft near ${nearEntityName || 'target'}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'branches_of_the_tree',
            characterId,
            characterName: barbarianChar.name,
            nearEntityId,
            nearEntityName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_RELENTLESS_RAGE': {
      // Reset Relentless Rage DC counter on rest
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersRR = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersRR.get(characterId);
      
      if (!barbarianChar) return state;
      
      updatedPlayerCharactersRR.set(characterId, {
        ...barbarianChar,
        relentlessRageUses: 0,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRR
      };
    }
    
    case 'ASPECT_OF_THE_WILDS': {
      // Wild Heart L6: Permanent passive benefits based on animal choice
      const { characterId, aspect } = action.payload;
      
      const updatedPlayerCharactersAW = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersAW.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 6) return state; // Requires level 6
      
      // Valid aspects: owl, panther, salmon
      const validAspects = ['owl', 'panther', 'salmon'];
      if (!validAspects.includes(aspect?.toLowerCase())) {
        return state;
      }
      
      // Apply permanent aspect benefits
      let aspectBenefits = {};
      let resultText = '';
      
      switch (aspect.toLowerCase()) {
        case 'owl':
          // Darkvision 60ft, advantage on Perception
          aspectBenefits = {
            darkvision: 60,
            skillAdvantage: ['perception'],
            description: 'Darkvision 60ft, advantage on Perception checks'
          };
          resultText = 'Owl Aspect: Darkvision 60ft, advantage on Perception!';
          break;
        case 'panther':
          // Climbing speed, +10ft movement
          aspectBenefits = {
            climbingSpeed: true,
            speedBonus: 10,
            description: 'Climbing speed, +10ft movement'
          };
          resultText = 'Panther Aspect: Climbing speed, +10ft movement!';
          break;
        case 'salmon':
          // Swimming speed, can hold breath 1 hour
          aspectBenefits = {
            swimmingSpeed: true,
            breathHolding: 60, // minutes
            description: 'Swimming speed, hold breath 1 hour'
          };
          resultText = 'Salmon Aspect: Swimming speed, hold breath 1 hour!';
          break;
      }
      
      updatedPlayerCharactersAW.set(characterId, {
        ...barbarianChar,
        aspectOfTheWilds: aspect.toLowerCase(),
        aspectBenefits,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersAW,
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Aspect of the Wilds',
          actionIcon: '🦉',
          result: resultText,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'aspect_of_the_wilds',
            characterId,
            characterName: barbarianChar.name,
            aspect,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'POWER_OF_THE_WILDS': {
      // Wild Heart L14: Share rage aspect with ally
      const { characterId, targetAllyId } = action.payload;
      
      const updatedPlayerCharactersPW = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersPW.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 14) return state; // Requires level 14
      
      // Must be raging and have an aspect active
      if (!barbarianChar.conditions?.includes('raging') || !barbarianChar.rageAspect) {
        return state;
      }
      
      // Grant the same rage aspect to ally
      const ally = updatedPlayerCharactersPW.get(targetAllyId);
      if (!ally) return state;
      
      const allyName = ally.name || 'Ally';
      const aspect = barbarianChar.rageAspect;
      
      updatedPlayerCharactersPW.set(targetAllyId, {
        ...ally,
        sharedRageAspect: aspect,
        sharedRageAspectEffect: barbarianChar.rageAspectEffect,
        sharedRageAspectSource: characterId,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersPW,
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Power of the Wilds',
          actionIcon: '🐺',
          result: `${allyName} gains ${aspect} aspect benefits!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'power_of_the_wilds',
            characterId,
            characterName: barbarianChar.name,
            targetAllyId,
            allyName,
            aspect,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RAGE_BEYOND_DEATH': {
      // Zealot L14: While raging at 0 HP, death saves don't kill you until rage ends
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersRBD = new Map(state.playerCharacters);
      const barbarianChar = updatedPlayerCharactersRBD.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 14) return state; // Requires level 14
      
      // Must be raging
      if (!barbarianChar.conditions?.includes('raging')) {
        return state;
      }
      
      // Mark that Rage Beyond Death is active
      updatedPlayerCharactersRBD.set(characterId, {
        ...barbarianChar,
        rageBeyondDeathActive: true,
        deathSaveSuspended: true,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRBD,
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Rage Beyond Death',
          actionIcon: '💀',
          result: 'Fighting at 0 HP! Death delayed until rage ends!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'rage_beyond_death',
            characterId,
            characterName: barbarianChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'TRAVELING_ALONG_THE_TREE': {
      // World Tree L14: Teleport self + allies to any location you can see
      const { characterId, targetPositions, allyIds } = action.payload;
      
      const barbarianChar = state.playerCharacters?.get(characterId);
      
      if (!barbarianChar) return state;
      
      const level = barbarianChar.level || 1;
      if (level < 14) return state; // Requires level 14
      
      // Must be raging
      if (!barbarianChar.conditions?.includes('raging')) {
        return state;
      }
      
      // Set up group teleport
      const teleportingEntities = [characterId, ...(allyIds || [])];
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          pendingGroupTeleport: {
            sourceId: characterId,
            entities: teleportingEntities,
            targetPositions,
            distance: 60,
            type: 'traveling_along_the_tree'
          }
        },
        actionResultPopup: {
          actorName: barbarianChar.name || 'Barbarian',
          actionName: 'Traveling Along the Tree',
          actionIcon: '🌳',
          result: `Teleporting ${teleportingEntities.length} allies up to 60ft!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'traveling_along_the_tree',
            characterId,
            characterName: barbarianChar.name,
            allyCount: allyIds?.length || 0,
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
