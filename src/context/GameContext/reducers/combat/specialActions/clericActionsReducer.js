/**
 * Cleric Actions Reducer - Handles Cleric Channel Divinity and Divine abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

export const clericActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // CLERIC CHANNEL DIVINITY ACTIONS (XPHB 2024)
    // ========================================================================
    
    case 'USE_CHANNEL_DIVINITY': {
      // Generic Channel Divinity use handler
      const { characterId, channelName } = action.payload;
      
      const updatedPlayerCharactersCD = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersCD.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Channel Divinity uses
      const channelFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!channelFeature?.uses || channelFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Update features to decrement uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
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
      
      updatedPlayerCharactersCD.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersCD,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'channel_divinity',
            characterId,
            characterName: clericChar.name,
            channelName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'DIVINE_SPARK': {
      // Cleric's Divine Spark (healing/damage based on target type)
      const { characterId, targetId, isHealing, spellcastingMod = 3 } = action.payload;
      
      const updatedPlayerCharactersDS = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersDS.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Channel Divinity uses
      const channelFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!channelFeature?.uses || channelFeature.uses.current <= 0) {
        return state;
      }
      
      // Roll 1d8 (or higher at higher levels)
      const level = clericChar.level || 1;
      let dieSize = 8;
      let numDice = 1;
      if (level >= 13) { numDice = 3; }
      else if (level >= 7) { numDice = 2; }
      
      let totalEffect = 0;
      for (let i = 0; i < numDice; i++) {
        totalEffect += Math.floor(Math.random() * dieSize) + 1;
      }
      
      // Add spellcasting modifier for healing
      if (isHealing) {
        totalEffect += spellcastingMod;
      }
      
      // Update features
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
        }
        return f;
      });
      
      updatedPlayerCharactersDS.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Apply effect to target
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      
      if (isHealing) {
        // Heal an ally
        const target = state.characters?.find(c => c.id === targetId) ||
                       updatedPlayerCharactersDS.get(targetId);
        if (target) {
          targetName = target.name;
          const currentHp = target.hitPoints?.current ?? target.hp ?? 0;
          const maxHp = target.hitPoints?.max ?? target.maxHp ?? 1;
          const newHp = Math.min(maxHp, currentHp + totalEffect);
          
          if (updatedPlayerCharactersDS.has(targetId)) {
            const targetPC = updatedPlayerCharactersDS.get(targetId);
            updatedPlayerCharactersDS.set(targetId, {
              ...targetPC,
              hitPoints: targetPC.hitPoints ? { ...targetPC.hitPoints, current: newHp } : undefined,
              hp: targetPC.hp !== undefined ? newHp : undefined,
              updatedAt: Date.now()
            });
          }
        }
      } else {
        // Damage an enemy (radiant/necrotic, CON save for half)
        const target = state.enemies?.find(e => e.id === targetId);
        if (target) {
          targetName = target.name;
          const conMod = target.abilityScores?.constitution?.modifier ?? 
                         (target.con ? Math.floor((target.con - 10) / 2) : 0);
          const saveRoll = Math.floor(Math.random() * 20) + 1;
          const saveDC = 8 + (clericChar.proficiencyBonus || 2) + spellcastingMod;
          const saveTotal = saveRoll + conMod;
          const damageTaken = saveTotal >= saveDC ? Math.floor(totalEffect / 2) : totalEffect;
          
          updatedEnemies = state.enemies.map(e => {
            if (e.id === targetId) {
              const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
              const newHp = Math.max(0, currentHp - damageTaken);
              return {
                ...e,
                hp: newHp,
                hitPoints: e.hitPoints ? { ...e.hitPoints, current: newHp } : undefined
              };
            }
            return e;
          });
        }
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersDS,
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Divine Spark',
          actionIcon: isHealing ? '✨' : '⚡',
          result: isHealing 
            ? `Healed ${targetName} for ${totalEffect} HP!`
            : `${totalEffect} radiant damage to ${targetName}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'divine_spark',
            characterId,
            characterName: clericChar.name,
            targetId,
            targetName,
            isHealing,
            amount: totalEffect,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'TURN_UNDEAD': {
      // Cleric's Turn Undead Channel Divinity
      const { characterId, saveDC } = action.payload;
      
      const updatedPlayerCharactersTU = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersTU.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Channel Divinity uses
      const channelFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!channelFeature?.uses || channelFeature.uses.current <= 0) {
        return state;
      }
      
      // Update features
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
          return { ...f, uses: { ...f.uses, current: f.uses.current - 1 } };
        }
        return f;
      });
      
      updatedPlayerCharactersTU.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Find all undead within 30 feet and make them save
      // For simplicity, we'll apply to all undead enemies
      let turnedCount = 0;
      let destroyedCount = 0;
      const clericLevel = clericChar.level || 1;
      
      const updatedEnemies = state.enemies.map(enemy => {
        // Check if undead (simplified check)
        const isUndead = enemy.type?.toLowerCase() === 'undead' || 
                         enemy.creatureType?.toLowerCase() === 'undead';
        if (!isUndead) return enemy;
        
        // Make WIS save
        const wisMod = enemy.abilityScores?.wisdom?.modifier ?? 
                       (enemy.wis ? Math.floor((enemy.wis - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + wisMod;
        
        if (saveTotal < (saveDC || 13)) {
          // Check for Destroy Undead (Level 5+)
          const cr = parseFloat(enemy.cr) || 0;
          let destroyThreshold = 0;
          if (clericLevel >= 17) destroyThreshold = 4;
          else if (clericLevel >= 14) destroyThreshold = 3;
          else if (clericLevel >= 11) destroyThreshold = 2;
          else if (clericLevel >= 8) destroyThreshold = 1;
          else if (clericLevel >= 5) destroyThreshold = 0.5;
          
          if (cr <= destroyThreshold) {
            destroyedCount++;
            return {
              ...enemy,
              hp: 0,
              hitPoints: enemy.hitPoints ? { ...enemy.hitPoints, current: 0 } : undefined,
              conditions: [...(enemy.conditions || []), 'destroyed']
            };
          } else {
            turnedCount++;
            return {
              ...enemy,
              conditions: [...(enemy.conditions || []), 'turned'],
              conditionSources: {
                ...(enemy.conditionSources || {}),
                turned: { source: 'Turn Undead', duration: 10, appliedRound: state.rightPanel?.round || 1 }
              }
            };
          }
        }
        return enemy;
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersTU,
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Turn Undead',
          actionIcon: '☀️',
          result: destroyedCount > 0 
            ? `${turnedCount} turned, ${destroyedCount} destroyed!`
            : `${turnedCount} undead turned!`,
          isSuccess: turnedCount > 0 || destroyedCount > 0,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'turn_undead',
            characterId,
            characterName: clericChar.name,
            turnedCount,
            destroyedCount,
            saveDC: saveDC || 13,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_CHANNEL_DIVINITY': {
      // Restore Channel Divinity uses (on rest)
      const { characterId, restoreToMax } = action.payload;
      
      const updatedPlayerCharactersCD = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersCD.get(characterId);
      
      if (!clericChar) return state;
      
      const updatedFeatures = clericChar.features?.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
          return {
            ...f,
            uses: {
              ...f.uses,
              current: restoreToMax ? f.uses.max : f.uses.current + 1
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersCD.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersCD
      };
    }
    
    // ========================================================================
    // CLERIC SUBCLASS FEATURES
    // ========================================================================
    
    case 'WAR_PRIEST': {
      // War Domain: Bonus action weapon attack (WIS mod uses per long rest)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersWP = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersWP.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for War Priest uses
      const warPriestFeature = clericChar.features?.find(f => 
        f.id === 'war-priest' || f.name?.toLowerCase() === 'war priest'
      );
      
      if (!warPriestFeature?.uses || warPriestFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Update features to decrement uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'war-priest' || f.name?.toLowerCase() === 'war priest') {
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
      
      updatedPlayerCharactersWP.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersWP,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          warPriestAttackGranted: true
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'War Priest',
          actionIcon: '⚔️',
          result: 'Bonus weapon attack granted!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'war_priest',
            characterId,
            characterName: clericChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'WARDING_FLARE': {
      // Light Domain: Reaction to impose disadvantage on attack (CHA/Prof uses per LR)
      const { characterId, attackerId, attackerName } = action.payload;
      
      const updatedPlayerCharactersWF = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersWF.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Warding Flare uses
      const wardingFlareFeature = clericChar.features?.find(f => 
        f.id === 'warding-flare' || f.name?.toLowerCase() === 'warding flare'
      );
      
      if (!wardingFlareFeature?.uses || wardingFlareFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Update features to decrement uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'warding-flare' || f.name?.toLowerCase() === 'warding flare') {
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
      
      updatedPlayerCharactersWF.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Apply disadvantage to the pending attack
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersWF,
        turnState: {
          ...state.turnState,
          reactionUsed: true,
          pendingWardingFlare: {
            attackerId,
            imposesDisadvantage: true
          }
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Warding Flare',
          actionIcon: '💡',
          result: `${attackerName || 'Attacker'} has disadvantage on the attack!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'warding_flare',
            characterId,
            characterName: clericChar.name,
            attackerId,
            attackerName: attackerName || 'Enemy',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'DIVINE_INTERVENTION': {
      // Level 10+: Cast any Cleric spell up to 5th level (9th at 20) free, no components
      const { characterId, spellId, spellName, spellLevel } = action.payload;
      
      const updatedPlayerCharactersDI = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersDI.get(characterId);
      
      if (!clericChar) return state;
      
      const level = clericChar.level || 1;
      if (level < 10) return state; // Not high enough level
      
      // Check for Divine Intervention uses
      const divineInterventionFeature = clericChar.features?.find(f => 
        f.id === 'divine-intervention' || f.name?.toLowerCase().includes('divine intervention')
      );
      
      if (divineInterventionFeature?.uses && divineInterventionFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Get max spell level (5 normally, 9 at level 20 for Wish)
      const maxSpellLevel = level >= 20 ? 9 : 5;
      if (spellLevel > maxSpellLevel) {
        return state; // Spell level too high
      }
      
      // Update features to decrement uses (if tracked)
      const updatedFeatures = clericChar.features?.map(f => {
        if (f.id === 'divine-intervention' || f.name?.toLowerCase().includes('divine intervention')) {
          if (f.uses) {
            return {
              ...f,
              uses: {
                ...f.uses,
                current: f.uses.current - 1
              }
            };
          }
        }
        return f;
      });
      
      updatedPlayerCharactersDI.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Set up spell casting state (the actual spell effect handled by SpellCastingSystem)
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersDI,
        turnState: {
          ...state.turnState,
          actionUsed: true,
          divineInterventionSpell: {
            spellId,
            spellName,
            spellLevel,
            noSlotCost: true,
            noMaterialComponents: true
          }
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: level >= 20 ? 'Greater Divine Intervention' : 'Divine Intervention',
          actionIcon: '🙏',
          result: `Casting ${spellName} through divine power!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'divine_intervention',
            characterId,
            characterName: clericChar.name,
            spellId,
            spellName,
            spellLevel,
            isGreater: level >= 20,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_WAR_PRIEST': {
      // Restore War Priest uses (on long rest)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersWP = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersWP.get(characterId);
      
      if (!clericChar) return state;
      
      // Calculate WIS mod for max uses
      const wisScore = clericChar.abilityScores?.wisdom?.score || 10;
      const wisMod = Math.floor((wisScore - 10) / 2);
      const maxUses = Math.max(1, wisMod);
      
      const updatedFeatures = clericChar.features?.map(f => {
        if (f.id === 'war-priest' || f.name?.toLowerCase() === 'war priest') {
          return {
            ...f,
            uses: {
              ...f.uses,
              max: maxUses,
              current: maxUses
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersWP.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersWP
      };
    }
    
    case 'RESTORE_WARDING_FLARE': {
      // Restore Warding Flare uses (on long rest)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersWF = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersWF.get(characterId);
      
      if (!clericChar) return state;
      
      const level = clericChar.level || 1;
      let maxUses;
      
      if (level >= 6) {
        // Improved Flare: Uses proficiency bonus
        maxUses = Math.ceil(level / 4) + 1;
      } else {
        // Base: Uses CHA modifier (min 1)
        const chaScore = clericChar.abilityScores?.charisma?.score || 10;
        const chaMod = Math.floor((chaScore - 10) / 2);
        maxUses = Math.max(1, chaMod);
      }
      
      const updatedFeatures = clericChar.features?.map(f => {
        if (f.id === 'warding-flare' || f.name?.toLowerCase() === 'warding flare') {
          return {
            ...f,
            uses: {
              ...f.uses,
              max: maxUses,
              current: maxUses
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersWF.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersWF
      };
    }
    
    case 'RESTORE_DIVINE_INTERVENTION': {
      // Restore Divine Intervention uses (on long rest)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersDI = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersDI.get(characterId);
      
      if (!clericChar) return state;
      
      const updatedFeatures = clericChar.features?.map(f => {
        if (f.id === 'divine-intervention' || f.name?.toLowerCase() === 'divine intervention') {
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
      
      updatedPlayerCharactersDI.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersDI
      };
    }
    
    case 'DISCIPLE_OF_LIFE': {
      // Life Domain L3: Add 2 + spell level to healing spells
      const { characterId, spellLevel, baseHealing, targetId } = action.payload;
      
      const clericChar = state.playerCharacters?.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Disciple of Life feature
      const discipleFeature = clericChar.features?.find(f => 
        f.id === 'disciple-of-life' || f.name?.toLowerCase() === 'disciple of life'
      );
      
      if (!discipleFeature) {
        return state; // Not Life Domain
      }
      
      // Calculate bonus healing: 2 + spell level
      const bonusHealing = 2 + (spellLevel || 1);
      const totalHealing = (baseHealing || 0) + bonusHealing;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          discipleOfLifeBonus: bonusHealing,
          totalHealing
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'disciple_of_life',
            characterId,
            characterName: clericChar.name,
            targetId,
            bonusHealing,
            spellLevel,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'SUPREME_HEALING': {
      // Life Domain L17: Maximize healing dice instead of rolling
      const { characterId, spellName, numDice, dieSize, targetId } = action.payload;
      
      const clericChar = state.playerCharacters?.get(characterId);
      
      if (!clericChar) return state;
      
      const level = clericChar.level || 1;
      if (level < 17) return state; // Requires level 17
      
      // Check for Supreme Healing feature
      const supremeFeature = clericChar.features?.find(f => 
        f.id === 'supreme-healing' || f.name?.toLowerCase() === 'supreme healing'
      );
      
      if (!supremeFeature) {
        return state; // Not Life Domain
      }
      
      // Calculate max healing
      const maxHealing = (numDice || 1) * (dieSize || 8);
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          supremeHealingActive: true,
          maxedHealing: maxHealing
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Supreme Healing',
          actionIcon: '✨',
          result: `${spellName || 'Healing'} maximized: ${maxHealing} HP!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'supreme_healing',
            characterId,
            characterName: clericChar.name,
            targetId,
            spellName,
            maxHealing,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'INVOKE_DUPLICITY': {
      // Trickery Domain L3: Create illusory duplicate
      const { characterId, duplicatePosition } = action.payload;
      
      const updatedPlayerCharactersID = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersID.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Invoke Duplicity feature
      const duplicityFeature = clericChar.features?.find(f => 
        f.id === 'invoke-duplicity' || f.name?.toLowerCase() === 'invoke duplicity'
      );
      
      if (!duplicityFeature) {
        return state; // Not Trickery Domain
      }
      
      // Check for Channel Divinity uses
      const cdFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!cdFeature?.uses || cdFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      // Update features to decrement CD uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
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
      
      // Create the duplicate
      updatedPlayerCharactersID.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        invokeDuplicityActive: true,
        duplicatePosition,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersID,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Invoke Duplicity',
          actionIcon: '👥',
          result: 'Illusory duplicate created! Advantage on attacks when within 5ft of duplicate and target.',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'invoke_duplicity',
            characterId,
            characterName: clericChar.name,
            duplicatePosition,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'DISMISS_DUPLICITY': {
      // End Invoke Duplicity effect
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersDD = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersDD.get(characterId);
      
      if (!clericChar) return state;
      
      updatedPlayerCharactersDD.set(characterId, {
        ...clericChar,
        invokeDuplicityActive: false,
        duplicatePosition: null,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersDD
      };
    }
    
    case 'SEAR_UNDEAD': {
      // Level 5+: Undead that fail Turn Undead save take radiant damage
      const { characterId, targetIds, failedSaveIds } = action.payload;
      
      const clericChar = state.playerCharacters?.get(characterId);
      
      if (!clericChar) return state;
      
      const level = clericChar.level || 1;
      if (level < 5) return state; // Requires level 5
      
      // Check for Sear Undead feature
      const searFeature = clericChar.features?.find(f => 
        f.id === 'sear-undead' || f.name?.toLowerCase() === 'sear undead'
      );
      
      if (!searFeature) {
        return state;
      }
      
      // Calculate damage based on Divine Spark damage
      const wisScore = clericChar.abilityScores?.wisdom?.score || 10;
      const wisMod = Math.floor((wisScore - 10) / 2);
      const numDice = Math.max(1, wisMod);
      
      // Roll damage for each failed undead
      let updatedEnemies = state.enemies;
      const damageLog = [];
      
      failedSaveIds?.forEach(targetId => {
        const target = state.enemies?.find(e => e.id === targetId);
        if (target && target.creatureType?.toLowerCase() === 'undead') {
          // Roll damage dice
          let totalDamage = 0;
          for (let i = 0; i < numDice; i++) {
            totalDamage += Math.floor(Math.random() * 8) + 1;
          }
          
          damageLog.push({ name: target.name, damage: totalDamage });
          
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
      });
      
      const totalTargets = damageLog.length;
      const totalDamage = damageLog.reduce((sum, d) => sum + d.damage, 0);
      
      return {
        ...state,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Sear Undead',
          actionIcon: '☀️',
          result: totalTargets > 0 
            ? `${totalTargets} undead seared for ${totalDamage} total radiant damage!`
            : 'No undead failed their save.',
          isSuccess: totalTargets > 0,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'sear_undead',
            characterId,
            characterName: clericChar.name,
            damageLog,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'PRESERVE_LIFE': {
      // Life Domain Channel Divinity: Distribute healing to allies within 30ft
      const { characterId, targetIds, healingDistribution } = action.payload;
      
      const updatedPlayerCharactersPL = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersPL.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Channel Divinity uses
      const cdFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!cdFeature?.uses || cdFeature.uses.current <= 0) {
        return state; // No uses remaining
      }
      
      const level = clericChar.level || 1;
      const totalHealingPool = level * 5; // 5 × cleric level
      
      // Update features to decrement CD uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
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
      
      updatedPlayerCharactersPL.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Distribute healing to allies (up to half their max HP)
      let totalHealed = 0;
      const healLog = [];
      
      healingDistribution?.forEach(({ targetId, amount }) => {
        const ally = updatedPlayerCharactersPL.get(targetId);
        if (ally) {
          const currentHp = ally.hitPoints?.current ?? ally.hp ?? 0;
          const maxHp = ally.hitPoints?.max ?? ally.maxHp ?? 1;
          const halfMax = Math.floor(maxHp / 2);
          
          // Can only heal up to half max HP
          const healableAmount = Math.max(0, halfMax - currentHp);
          const actualHeal = Math.min(amount, healableAmount, totalHealingPool - totalHealed);
          
          if (actualHeal > 0) {
            const newHp = currentHp + actualHeal;
            updatedPlayerCharactersPL.set(targetId, {
              ...ally,
              hitPoints: ally.hitPoints ? { ...ally.hitPoints, current: newHp } : undefined,
              hp: ally.hp !== undefined ? newHp : undefined,
              updatedAt: Date.now()
            });
            
            totalHealed += actualHeal;
            healLog.push({ name: ally.name, healed: actualHeal });
          }
        }
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersPL,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Preserve Life',
          actionIcon: '💗',
          result: `Distributed ${totalHealed} HP to ${healLog.length} allies!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'preserve_life',
            characterId,
            characterName: clericChar.name,
            totalHealed,
            healLog,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RADIANCE_OF_THE_DAWN': {
      // Light Domain Channel Divinity: Dispel darkness + radiant damage
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersRD = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersRD.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Channel Divinity uses
      const cdFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!cdFeature?.uses || cdFeature.uses.current <= 0) {
        return state;
      }
      
      const level = clericChar.level || 1;
      
      // Update features to decrement CD uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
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
      
      updatedPlayerCharactersRD.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Calculate damage: 2d10 + cleric level radiant
      const roll1 = Math.floor(Math.random() * 10) + 1;
      const roll2 = Math.floor(Math.random() * 10) + 1;
      const baseDamage = roll1 + roll2 + level;
      
      // Calculate save DC
      const wisScore = clericChar.abilityScores?.wisdom?.score || 10;
      const wisMod = Math.floor((wisScore - 10) / 2);
      const profBonus = Math.ceil(level / 4) + 1;
      const saveDC = 8 + wisMod + profBonus;
      
      // Apply damage to all enemies within 30ft (CON save for half)
      let updatedEnemies = state.enemies;
      const damageLog = [];
      
      state.enemies?.forEach(enemy => {
        // Simplified: apply to all enemies
        const conMod = enemy.abilityScores?.constitution?.modifier ?? 
                      (enemy.con ? Math.floor((enemy.con - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + conMod;
        const saveSuccess = saveTotal >= saveDC;
        
        const damageTaken = saveSuccess ? Math.floor(baseDamage / 2) : baseDamage;
        
        damageLog.push({
          name: enemy.name,
          damage: damageTaken,
          saved: saveSuccess
        });
        
        updatedEnemies = updatedEnemies.map(e => {
          if (e.id === enemy.id) {
            const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
            const newHp = Math.max(0, currentHp - damageTaken);
            return {
              ...e,
              hp: newHp,
              hitPoints: e.hitPoints ? { ...e.hitPoints, current: newHp } : undefined
            };
          }
          return e;
        });
      });
      
      const totalDamage = damageLog.reduce((sum, d) => sum + d.damage, 0);
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersRD,
        enemies: updatedEnemies,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Radiance of the Dawn',
          actionIcon: '☀️',
          result: `${baseDamage} radiant damage (2d10[${roll1}+${roll2}]+${level}) to ${damageLog.length} enemies!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'radiance_of_the_dawn',
            characterId,
            characterName: clericChar.name,
            baseDamage,
            damageLog,
            saveDC,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'GUIDED_STRIKE': {
      // War Domain Channel Divinity: +10 to attack roll
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersGS = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersGS.get(characterId);
      
      if (!clericChar) return state;
      
      // Check for Channel Divinity uses
      const cdFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!cdFeature?.uses || cdFeature.uses.current <= 0) {
        return state;
      }
      
      // Update features to decrement CD uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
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
      
      updatedPlayerCharactersGS.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersGS,
        turnState: {
          ...state.turnState,
          guidedStrikeActive: true,
          attackBonus: 10
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Guided Strike',
          actionIcon: '🎯',
          result: '+10 to your next attack roll!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'guided_strike',
            characterId,
            characterName: clericChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'WAR_GODS_BLESSING': {
      // War Domain Level 6 Channel Divinity: Grant +10 to ally's attack roll (Reaction)
      const { characterId, targetAllyId, targetAllyName } = action.payload;
      
      const updatedPlayerCharactersWGB = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersWGB.get(characterId);
      
      if (!clericChar) return state;
      
      const level = clericChar.level || 1;
      if (level < 6) return state; // Requires level 6
      
      // Check for Channel Divinity uses
      const cdFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!cdFeature?.uses || cdFeature.uses.current <= 0) {
        return state;
      }
      
      // Update features to decrement CD uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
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
      
      updatedPlayerCharactersWGB.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersWGB,
        turnState: {
          ...state.turnState,
          reactionUsed: true,
          warGodsBlessingTarget: targetAllyId,
          allyAttackBonus: 10
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: "War God's Blessing",
          actionIcon: '⚔️',
          result: `${targetAllyName || 'Ally'} gains +10 to their attack!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'war_gods_blessing',
            characterId,
            characterName: clericChar.name,
            targetAllyId,
            targetAllyName: targetAllyName || 'Ally',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'CLOAK_OF_SHADOWS': {
      // Trickery Domain Level 6 Channel Divinity: Become invisible
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersCS = new Map(state.playerCharacters);
      const clericChar = updatedPlayerCharactersCS.get(characterId);
      
      if (!clericChar) return state;
      
      const level = clericChar.level || 1;
      if (level < 6) return state; // Requires level 6
      
      // Check for Channel Divinity uses
      const cdFeature = clericChar.features?.find(f => 
        f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
      );
      
      if (!cdFeature?.uses || cdFeature.uses.current <= 0) {
        return state;
      }
      
      // Update features to decrement CD uses
      const updatedFeatures = clericChar.features.map(f => {
        if (f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity') {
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
      
      // Add invisible condition
      const currentConditions = clericChar.conditions || [];
      const newConditions = [...new Set([...currentConditions, 'invisible'])];
      
      updatedPlayerCharactersCS.set(characterId, {
        ...clericChar,
        features: updatedFeatures,
        conditions: newConditions,
        conditionSources: {
          ...(clericChar.conditionSources || {}),
          invisible: {
            source: 'Cloak of Shadows',
            duration: 10, // Until end of next turn or attack/spell
            appliedRound: state.rightPanel?.round || 1,
            endsOnAttackOrSpell: true
          }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersCS,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Cloak of Shadows',
          actionIcon: '👤',
          result: 'Became invisible! Ends if you attack or cast a spell.',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'cloak_of_shadows',
            characterId,
            characterName: clericChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'BLESSED_STRIKES': {
      // Level 7+: Extra damage on weapon hit or cantrip damage
      const { characterId, targetId, attackType } = action.payload;
      
      const clericChar = state.playerCharacters?.get(characterId);
      
      if (!clericChar) return state;
      
      const level = clericChar.level || 1;
      if (level < 7) return state; // Requires level 7
      
      // Check for Blessed Strikes feature
      const blessedFeature = clericChar.features?.find(f => 
        f.id === 'blessed-strikes' || f.name?.toLowerCase() === 'blessed strikes'
      );
      
      if (!blessedFeature) {
        return state;
      }
      
      // Can only use once per turn
      if (state.turnState?.blessedStrikesUsedThisTurn) {
        return state;
      }
      
      // Calculate damage: 1d8 radiant (increases to 2d8 at L14)
      const numDice = level >= 14 ? 2 : 1;
      let bonusDamage = 0;
      const rolls = [];
      for (let i = 0; i < numDice; i++) {
        const roll = Math.floor(Math.random() * 8) + 1;
        rolls.push(roll);
        bonusDamage += roll;
      }
      
      // Apply damage to target
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      
      const target = state.enemies?.find(e => e.id === targetId);
      if (target) {
        targetName = target.name;
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
            const newHp = Math.max(0, currentHp - bonusDamage);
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
          blessedStrikesUsedThisTurn: true
        },
        actionResultPopup: {
          actorName: clericChar.name || 'Cleric',
          actionName: 'Blessed Strikes',
          actionIcon: '✝️',
          result: `+${bonusDamage} radiant damage to ${targetName}! (${numDice}d8[${rolls.join('+')}])`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'blessed_strikes',
            characterId,
            characterName: clericChar.name,
            targetId,
            targetName,
            damage: bonusDamage,
            attackType,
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
