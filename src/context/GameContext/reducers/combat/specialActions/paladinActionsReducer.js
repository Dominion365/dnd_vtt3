/**
 * Paladin Actions Reducer - Handles Paladin Divine Smite and abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

import { getCharismaModifier, getAuraRange, getPaladinSaveDC } from '../../../../../utils/paladinUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../../../../models/PlayerCharacter.js';

export const paladinActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // PALADIN DIVINE SMITE ACTIONS (XPHB 2024)
    // ========================================================================
    
    case 'DIVINE_SMITE': {
      // Paladin uses Divine Smite (expends spell slot for radiant damage)
      const { characterId, targetId, spellSlotLevel = 1 } = action.payload;
      
      const updatedPlayerCharactersDS = new Map(state.playerCharacters);
      const paladinChar = updatedPlayerCharactersDS.get(characterId);
      
      if (!paladinChar) return state;
      
      // Check for spell slots
      const spellSlots = paladinChar.spellSlots || {};
      const slotKey = `level${spellSlotLevel}`;
      if (!spellSlots[slotKey] || spellSlots[slotKey].current <= 0) {
        return state; // No slots remaining
      }
      
      // Calculate smite damage: 2d8 + 1d8 per slot level above 1st (max 5d8)
      const numDice = Math.min(5, 2 + (spellSlotLevel - 1));
      let smiteDamage = 0;
      for (let i = 0; i < numDice; i++) {
        smiteDamage += Math.floor(Math.random() * 8) + 1;
      }
      
      // Check if target is undead/fiend for extra 1d8
      const target = state.enemies?.find(e => e.id === targetId);
      const isUndeadOrFiend = target?.type?.toLowerCase() === 'undead' || 
                              target?.type?.toLowerCase() === 'fiend' ||
                              target?.creatureType?.toLowerCase() === 'undead' ||
                              target?.creatureType?.toLowerCase() === 'fiend';
      if (isUndeadOrFiend) {
        smiteDamage += Math.floor(Math.random() * 8) + 1;
      }
      
      // Update spell slots
      const updatedSpellSlots = {
        ...spellSlots,
        [slotKey]: {
          ...spellSlots[slotKey],
          current: spellSlots[slotKey].current - 1
        }
      };
      
      updatedPlayerCharactersDS.set(characterId, {
        ...paladinChar,
        spellSlots: updatedSpellSlots,
        updatedAt: Date.now()
      });
      
      // Apply damage to target
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      if (target) {
        targetName = target.name;
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
            const newHp = Math.max(0, currentHp - smiteDamage);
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
        playerCharacters: updatedPlayerCharactersDS,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: paladinChar.name || 'Paladin',
          actionName: 'Divine Smite',
          actionIcon: '⚔️✨',
          result: `${smiteDamage} radiant damage to ${targetName}!${isUndeadOrFiend ? ' (Extra vs Undead/Fiend!)' : ''}`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'divine_smite',
            characterId,
            characterName: paladinChar.name,
            targetId,
            targetName,
            spellSlotLevel,
            damage: smiteDamage,
            isUndeadOrFiend,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'LAY_ON_HANDS': {
      // Paladin uses Lay on Hands healing
      const { characterId, targetId, healAmount } = action.payload;
      
      const updatedPlayerCharactersLOH = new Map(state.playerCharacters);
      const paladinChar = updatedPlayerCharactersLOH.get(characterId);
      
      if (!paladinChar) return state;
      
      // Check Lay on Hands pool
      const lohFeature = paladinChar.features?.find(f => 
        f.id === 'lay-on-hands' || f.name?.toLowerCase() === 'lay on hands'
      );
      
      if (!lohFeature?.pool || lohFeature.pool.current < healAmount) {
        return state; // Not enough points
      }
      
      // Update feature pool
      const updatedFeatures = paladinChar.features.map(f => {
        if (f.id === 'lay-on-hands' || f.name?.toLowerCase() === 'lay on hands') {
          return {
            ...f,
            pool: {
              ...f.pool,
              current: f.pool.current - healAmount
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersLOH.set(characterId, {
        ...paladinChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Apply healing to target
      let targetName = 'Target';
      const targetPC = updatedPlayerCharactersLOH.get(targetId);
      if (targetPC) {
        targetName = targetPC.name;
        const currentHp = targetPC.hitPoints?.current ?? targetPC.hp ?? 0;
        const maxHp = targetPC.hitPoints?.max ?? targetPC.maxHp ?? 1;
        const newHp = Math.min(maxHp, currentHp + healAmount);
        
        updatedPlayerCharactersLOH.set(targetId, {
          ...targetPC,
          hitPoints: targetPC.hitPoints ? { ...targetPC.hitPoints, current: newHp } : undefined,
          hp: targetPC.hp !== undefined ? newHp : undefined,
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersLOH,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: paladinChar.name || 'Paladin',
          actionName: 'Lay on Hands',
          actionIcon: '🤲✨',
          result: `Healed ${targetName} for ${healAmount} HP!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'lay_on_hands',
            characterId,
            characterName: paladinChar.name,
            targetId,
            targetName,
            healAmount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_LAY_ON_HANDS': {
      // Restore Lay on Hands pool (on long rest)
      const { characterId } = action.payload;
      
      const updatedPlayerCharactersLOH = new Map(state.playerCharacters);
      const paladinChar = updatedPlayerCharactersLOH.get(characterId);
      
      if (!paladinChar) return state;
      
      const updatedFeatures = paladinChar.features?.map(f => {
        if (f.id === 'lay-on-hands' || f.name?.toLowerCase() === 'lay on hands') {
          return {
            ...f,
            pool: {
              ...f.pool,
              current: f.pool.max
            }
          };
        }
        return f;
      });
      
      updatedPlayerCharactersLOH.set(characterId, {
        ...paladinChar,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharactersLOH
      };
    }
    
    // ========================================================================
    // AURA OF PROTECTION (Level 6+) - Passive save bonus
    // ========================================================================
    
    case 'APPLY_AURA_OF_PROTECTION': {
      // This is called during saving throw calculations to apply the aura bonus
      // The actual bonus is calculated in combat calculations, this tracks the aura state
      const { characterId, auraActive } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 6) return state;
      
      const chaMod = getCharismaModifier(paladin);
      const range = getAuraRange(level);
      
      updatedPCs.set(characterId, {
        ...paladin,
        auraOfProtection: {
          active: auraActive,
          bonus: Math.max(1, chaMod),
          range
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // RADIANT STRIKES (Level 11+) - +1d8 radiant on melee hit
    // ========================================================================
    
    case 'RADIANT_STRIKES': {
      // Apply Radiant Strikes damage on melee hit
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 11) return state;
      
      // Roll 1d8 radiant damage
      const radiantDamage = Math.floor(Math.random() * 8) + 1;
      
      // Apply damage to target
      let updatedEnemies = state.enemies;
      let targetName = 'Target';
      const target = state.enemies?.find(e => e.id === targetId);
      
      if (target) {
        targetName = target.name;
        updatedEnemies = state.enemies.map(e => {
          if (e.id === targetId) {
            const currentHp = e.hp ?? e.hitPoints?.current ?? 0;
            const newHp = Math.max(0, currentHp - radiantDamage);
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
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'radiant_strikes',
            characterId,
            characterName: paladin.name,
            targetId,
            targetName,
            damage: radiantDamage,
            damageType: 'radiant',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SACRED WEAPON (Oath of Devotion) - Channel Divinity
    // ========================================================================
    
    case 'SACRED_WEAPON': {
      // Devotion Channel Divinity: +CHA to attacks for 1 minute
      const { characterId, weaponId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      // Check Channel Divinity uses
      const channelDivinity = paladin.features?.find(f => 
        f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')
      );
      
      if (!channelDivinity?.uses || channelDivinity.uses.current < 1) {
        return state;
      }
      
      // Spend Channel Divinity
      const updatedFeatures = paladin.features.map(f => {
        if (f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')) {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses.current - 1 }
          };
        }
        return f;
      });
      
      const chaMod = getCharismaModifier(paladin);
      const attackBonus = Math.max(1, chaMod);
      
      updatedPCs.set(characterId, {
        ...paladin,
        features: updatedFeatures,
        sacredWeapon: {
          active: true,
          attackBonus,
          weaponId,
          startRound: state.rightPanel?.round || 1,
          endRound: (state.rightPanel?.round || 1) + 10 // 1 minute = 10 rounds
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
          actorName: paladin.name || 'Paladin',
          actionName: 'Sacred Weapon',
          actionIcon: '⚔️✨',
          result: `Weapon enchanted! +${attackBonus} to attack rolls for 1 minute!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'sacred_weapon',
            characterId,
            characterName: paladin.name,
            attackBonus,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_SACRED_WEAPON': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      updatedPCs.set(characterId, {
        ...paladin,
        sacredWeapon: {
          active: false,
          attackBonus: 0,
          weaponId: null
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // VOW OF ENMITY (Oath of Vengeance) - Channel Divinity
    // ========================================================================
    
    case 'VOW_OF_ENMITY': {
      // Vengeance Channel Divinity: Advantage on attacks vs one target for 1 minute
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      // Check Channel Divinity uses
      const channelDivinity = paladin.features?.find(f => 
        f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')
      );
      
      if (!channelDivinity?.uses || channelDivinity.uses.current < 1) {
        return state;
      }
      
      // Spend Channel Divinity
      const updatedFeatures = paladin.features.map(f => {
        if (f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')) {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses.current - 1 }
          };
        }
        return f;
      });
      
      // Find target name
      let targetName = 'Target';
      const target = state.enemies?.find(e => e.id === targetId) ||
                     state.characters?.find(c => c.id === targetId);
      if (target) targetName = target.name;
      
      updatedPCs.set(characterId, {
        ...paladin,
        features: updatedFeatures,
        vowOfEnmity: {
          active: true,
          targetId,
          targetName,
          startRound: state.rightPanel?.round || 1,
          endRound: (state.rightPanel?.round || 1) + 10 // 1 minute = 10 rounds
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
          actorName: paladin.name || 'Paladin',
          actionName: 'Vow of Enmity',
          actionIcon: '⚔️🔥',
          result: `Marked ${targetName}! Advantage on attack rolls for 1 minute!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'vow_of_enmity',
            characterId,
            characterName: paladin.name,
            targetId,
            targetName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_VOW_OF_ENMITY': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      updatedPCs.set(characterId, {
        ...paladin,
        vowOfEnmity: {
          active: false,
          targetId: null,
          targetName: null
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // DIVINE SENSE (Level 3+) - Channel Divinity detection
    // ========================================================================
    
    case 'DIVINE_SENSE': {
      // Channel Divinity: Detect celestials, fiends, undead within 60ft
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 3) return state;
      
      // Check Channel Divinity uses
      const channelDivinity = paladin.features?.find(f => 
        f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')
      );
      
      if (!channelDivinity?.uses || channelDivinity.uses.current < 1) {
        return state;
      }
      
      // Spend Channel Divinity
      const updatedFeatures = paladin.features.map(f => {
        if (f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')) {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses.current - 1 }
          };
        }
        return f;
      });
      
      // Detect creatures within 60ft
      const detectedTypes = ['celestial', 'fiend', 'undead'];
      const detectedCreatures = [];
      
      state.enemies?.forEach(enemy => {
        const creatureType = (enemy.type || enemy.creatureType || '').toLowerCase();
        if (detectedTypes.includes(creatureType)) {
          detectedCreatures.push({
            id: enemy.id,
            name: enemy.name,
            type: creatureType
          });
        }
      });
      
      updatedPCs.set(characterId, {
        ...paladin,
        features: updatedFeatures,
        divineSense: {
          active: true,
          detectedCreatures,
          startRound: state.rightPanel?.round || 1,
          endRound: (state.rightPanel?.round || 1) + 100 // 10 minutes
        },
        updatedAt: Date.now()
      });
      
      const resultMessage = detectedCreatures.length > 0
        ? `Detected: ${detectedCreatures.map(c => `${c.name} (${c.type})`).join(', ')}`
        : 'No celestials, fiends, or undead detected within 60ft.';
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: paladin.name || 'Paladin',
          actionName: 'Divine Sense',
          actionIcon: '👁️✨',
          result: resultMessage,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'divine_sense',
            characterId,
            characterName: paladin.name,
            detectedCreatures,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ABJURE FOES (Level 9+) - Channel Divinity
    // ========================================================================
    
    case 'ABJURE_FOES': {
      // Level 9 Channel Divinity: Frighten multiple creatures
      const { characterId, targetIds } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 9) return state;
      
      // Check Channel Divinity uses
      const channelDivinity = paladin.features?.find(f => 
        f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')
      );
      
      if (!channelDivinity?.uses || channelDivinity.uses.current < 1) {
        return state;
      }
      
      // Spend Channel Divinity
      const updatedFeatures = paladin.features.map(f => {
        if (f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')) {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses.current - 1 }
          };
        }
        return f;
      });
      
      const chaMod = getCharismaModifier(paladin);
      const maxTargets = Math.max(1, chaMod);
      const actualTargets = targetIds.slice(0, maxTargets);
      const saveDC = getPaladinSaveDC(paladin);
      
      // Process saves for each target
      let updatedEnemies = [...(state.enemies || [])];
      const affectedTargets = [];
      const resistedTargets = [];
      
      actualTargets.forEach(targetId => {
        const target = updatedEnemies.find(e => e.id === targetId);
        if (!target) return;
        
        // WIS save
        const wisMod = target.abilityScores?.wisdom?.modifier ?? 
                       (target.wis ? Math.floor((target.wis - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + wisMod;
        
        if (saveTotal < saveDC) {
          // Failed save - frightened and speed 0
          updatedEnemies = updatedEnemies.map(e => {
            if (e.id === targetId) {
              return {
                ...e,
                conditions: [...new Set([...(e.conditions || []), 'frightened'])],
                conditionSources: {
                  ...(e.conditionSources || {}),
                  frightened: {
                    source: 'Abjure Foes',
                    duration: 10,
                    speedZero: true,
                    appliedRound: state.rightPanel?.round || 1
                  }
                }
              };
            }
            return e;
          });
          affectedTargets.push(target.name);
        } else {
          resistedTargets.push(target.name);
        }
      });
      
      updatedPCs.set(characterId, {
        ...paladin,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      const resultParts = [];
      if (affectedTargets.length > 0) {
        resultParts.push(`Frightened: ${affectedTargets.join(', ')}`);
      }
      if (resistedTargets.length > 0) {
        resultParts.push(`Resisted: ${resistedTargets.join(', ')}`);
      }
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: paladin.name || 'Paladin',
          actionName: 'Abjure Foes',
          actionIcon: '😨',
          result: resultParts.join(' | ') || 'No targets affected.',
          isSuccess: affectedTargets.length > 0,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'abjure_foes',
            characterId,
            characterName: paladin.name,
            saveDC,
            affectedTargets,
            resistedTargets,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // RESTORE PALADIN RESOURCES (Rest)
    // ========================================================================
    
    // ========================================================================
    // AURA OF COURAGE (Level 10+) - Immunity to Frightened in aura
    // ========================================================================
    
    case 'APPLY_AURA_OF_COURAGE': {
      const { characterId, auraActive } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 10) return state;
      
      const range = getAuraRange(level);
      
      updatedPCs.set(characterId, {
        ...paladin,
        auraOfCourage: {
          active: auraActive,
          range
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // SMITE OF PROTECTION (Devotion L15) - Grant temp HP with Channel Divinity
    // ========================================================================
    
    case 'SMITE_OF_PROTECTION': {
      const { characterId, targetIds } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 15) return state;
      
      // Check subclass
      const subclass = paladin.subclass?.toLowerCase() || '';
      if (!subclass.includes('devotion')) return state;
      
      // Check Channel Divinity uses
      const channelDivinity = paladin.features?.find(f => 
        f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')
      );
      
      if (!channelDivinity?.uses || channelDivinity.uses.current < 1) {
        return state;
      }
      
      // Spend Channel Divinity
      const updatedFeatures = paladin.features.map(f => {
        if (f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')) {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses.current - 1 }
          };
        }
        return f;
      });
      
      // Calculate temp HP: 2d8 + level
      const roll1 = Math.floor(Math.random() * 8) + 1;
      const roll2 = Math.floor(Math.random() * 8) + 1;
      const tempHP = roll1 + roll2 + level;
      
      // Apply temp HP to targets
      const affectedTargets = [];
      targetIds.forEach(targetId => {
        const targetPC = updatedPCs.get(targetId);
        if (targetPC) {
          const currentTemp = targetPC.hitPoints?.temp || 0;
          updatedPCs.set(targetId, {
            ...targetPC,
            hitPoints: {
              ...targetPC.hitPoints,
              temp: Math.max(currentTemp, tempHP)
            },
            updatedAt: Date.now()
          });
          affectedTargets.push(targetPC.name || 'Ally');
        }
      });
      
      updatedPCs.set(characterId, {
        ...paladin,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: paladin.name || 'Paladin',
          actionName: 'Smite of Protection',
          actionIcon: '🛡️✨',
          result: `${affectedTargets.join(', ')} gained ${tempHP} temp HP! (${roll1}+${roll2}+${level})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'smite_of_protection',
            characterId,
            characterName: paladin.name,
            tempHP,
            affectedTargets,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // HOLY NIMBUS (Devotion L20) - 30ft radiant aura
    // ========================================================================
    
    case 'HOLY_NIMBUS': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 20) return state;
      
      // Check if already used this long rest
      if (paladin.holyNimbus?.usedThisLongRest) return state;
      
      updatedPCs.set(characterId, {
        ...paladin,
        holyNimbus: {
          active: true,
          usedThisLongRest: true,
          startRound: state.rightPanel?.round || 1,
          endRound: (state.rightPanel?.round || 1) + 10, // 1 minute
          radiusFeet: 30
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
          actorName: paladin.name || 'Paladin',
          actionName: 'Holy Nimbus',
          actionIcon: '☀️',
          result: '30ft aura of sunlight! Enemies take 10 radiant damage per turn, advantage on saves vs fiends/undead!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'holy_nimbus',
            characterId,
            characterName: paladin.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_HOLY_NIMBUS': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      updatedPCs.set(characterId, {
        ...paladin,
        holyNimbus: {
          ...paladin.holyNimbus,
          active: false
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // AVENGING ANGEL (Vengeance L20) - Wings and fear aura
    // ========================================================================
    
    case 'AVENGING_ANGEL': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 20) return state;
      
      // Check subclass
      const subclass = paladin.subclass?.toLowerCase() || '';
      if (!subclass.includes('vengeance')) return state;
      
      // Check if already used this long rest
      if (paladin.avengingAngel?.usedThisLongRest) return state;
      
      const saveDC = getPaladinSaveDC(paladin);
      
      updatedPCs.set(characterId, {
        ...paladin,
        avengingAngel: {
          active: true,
          usedThisLongRest: true,
          startRound: state.rightPanel?.round || 1,
          endRound: (state.rightPanel?.round || 1) + 10, // 1 minute
          flySpeed: 60,
          fearRadius: 30,
          saveDC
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
          actorName: paladin.name || 'Paladin',
          actionName: 'Avenging Angel',
          actionIcon: '👼⚔️',
          result: `Spectral wings! 60ft fly speed, enemies within 30ft WIS save DC ${saveDC} or frightened!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'avenging_angel',
            characterId,
            characterName: paladin.name,
            saveDC,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'END_AVENGING_ANGEL': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      updatedPCs.set(characterId, {
        ...paladin,
        avengingAngel: {
          ...paladin.avengingAngel,
          active: false
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // TURN THE UNHOLY (Devotion L3) - Turn undead and fiends
    // ========================================================================
    
    case 'TURN_THE_UNHOLY': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      // Check subclass
      const subclass = paladin.subclass?.toLowerCase() || '';
      if (!subclass.includes('devotion')) return state;
      
      // Check Channel Divinity uses
      const channelDivinity = paladin.features?.find(f => 
        f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')
      );
      
      if (!channelDivinity?.uses || channelDivinity.uses.current < 1) {
        return state;
      }
      
      // Spend Channel Divinity
      const updatedFeatures = paladin.features.map(f => {
        if (f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')) {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses.current - 1 }
          };
        }
        return f;
      });
      
      const saveDC = getPaladinSaveDC(paladin);
      
      // Find undead and fiends within 30ft and apply turned condition
      const targetTypes = ['undead', 'fiend'];
      const turnedCreatures = [];
      const resistedCreatures = [];
      
      let updatedEnemies = state.enemies?.map(enemy => {
        const creatureType = (enemy.type || enemy.creatureType || '').toLowerCase();
        if (!targetTypes.includes(creatureType)) return enemy;
        
        // WIS save
        const wisMod = enemy.abilityScores?.wisdom?.modifier ?? 
                       (enemy.wis ? Math.floor((enemy.wis - 10) / 2) : 0);
        const saveRoll = Math.floor(Math.random() * 20) + 1;
        const saveTotal = saveRoll + wisMod;
        
        if (saveTotal < saveDC) {
          turnedCreatures.push(enemy.name);
          return {
            ...enemy,
            conditions: [...new Set([...(enemy.conditions || []), 'turned', 'frightened'])],
            conditionSources: {
              ...(enemy.conditionSources || {}),
              turned: {
                source: 'Turn the Unholy',
                duration: 10,
                appliedRound: state.rightPanel?.round || 1
              }
            }
          };
        } else {
          resistedCreatures.push(enemy.name);
        }
        return enemy;
      }) || [];
      
      updatedPCs.set(characterId, {
        ...paladin,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      const resultParts = [];
      if (turnedCreatures.length > 0) {
        resultParts.push(`Turned: ${turnedCreatures.join(', ')}`);
      }
      if (resistedCreatures.length > 0) {
        resultParts.push(`Resisted: ${resistedCreatures.join(', ')}`);
      }
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        enemies: updatedEnemies,
        actionResultPopup: {
          actorName: paladin.name || 'Paladin',
          actionName: 'Turn the Unholy',
          actionIcon: '✝️',
          result: resultParts.join(' | ') || 'No undead or fiends in range.',
          isSuccess: turnedCreatures.length > 0,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'turn_the_unholy',
            characterId,
            characterName: paladin.name,
            saveDC,
            turnedCreatures,
            resistedCreatures,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // AURA OF DEVOTION (Devotion L7) - Charmed immunity in aura
    // ========================================================================
    
    case 'APPLY_AURA_OF_DEVOTION': {
      const { characterId, auraActive } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 7) return state;
      
      // Check subclass
      const subclass = paladin.subclass?.toLowerCase() || '';
      if (!subclass.includes('devotion')) return state;
      
      const range = getAuraRange(level);
      
      updatedPCs.set(characterId, {
        ...paladin,
        auraOfDevotion: {
          active: auraActive,
          charmedImmunity: true,
          range
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // RELENTLESS AVENGER (Vengeance L7) - Move after opportunity attack
    // ========================================================================
    
    case 'RELENTLESS_AVENGER': {
      // After hitting with opportunity attack, can move up to half speed without provoking
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 7) return state;
      
      // Check subclass
      const subclass = paladin.subclass?.toLowerCase() || '';
      if (!subclass.includes('vengeance')) return state;
      
      // Calculate half speed movement
      const baseSpeed = typeof paladin.speed === 'object' 
        ? (paladin.speed.walk || 30) 
        : (paladin.speed || 30);
      const bonusMovement = Math.floor(baseSpeed / 2);
      
      updatedPCs.set(characterId, {
        ...paladin,
        relentlessAvenger: {
          active: true,
          bonusMovement,
          noProvokeOA: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          movementMax: (state.turnState?.movementMax || 0) + bonusMovement
        },
        actionResultPopup: {
          actorName: paladin.name || 'Paladin',
          actionName: 'Relentless Avenger',
          actionIcon: '⚔️🏃',
          result: `Gained ${bonusMovement}ft bonus movement (no opportunity attacks)!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'relentless_avenger',
            characterId,
            characterName: paladin.name,
            bonusMovement,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // LAY ON HANDS CONDITION CURE (L14) - Spend 5HP to cure conditions
    // ========================================================================
    
    case 'LAY_ON_HANDS_CONDITION': {
      const { characterId, targetId, condition } = action.payload;
      // condition: 'blinded', 'charmed', 'deafened', 'frightened', 'paralyzed', 'poisoned'
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 14) return state;
      
      // Check Lay on Hands pool (costs 5 HP)
      const lohFeature = paladin.features?.find(f => 
        f.id === 'lay-on-hands' || f.name?.toLowerCase() === 'lay on hands'
      );
      
      if (!lohFeature?.pool || lohFeature.pool.current < 5) {
        return state; // Not enough points
      }
      
      // Update feature pool
      const updatedFeatures = paladin.features.map(f => {
        if (f.id === 'lay-on-hands' || f.name?.toLowerCase() === 'lay on hands') {
          return {
            ...f,
            pool: {
              ...f.pool,
              current: f.pool.current - 5
            }
          };
        }
        return f;
      });
      
      updatedPCs.set(characterId, {
        ...paladin,
        features: updatedFeatures,
        updatedAt: Date.now()
      });
      
      // Remove condition from target
      let targetName = 'Target';
      const targetPC = updatedPCs.get(targetId);
      if (targetPC) {
        targetName = targetPC.name;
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
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: paladin.name || 'Paladin',
          actionName: 'Lay on Hands: Cure',
          actionIcon: '🤲✨',
          result: `Cured ${condition} from ${targetName}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'lay_on_hands_condition',
            characterId,
            characterName: paladin.name,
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
    // SOUL OF VENGEANCE (Vengeance L15) - Extra attacks vs vowed target
    // ========================================================================
    
    case 'SOUL_OF_VENGEANCE': {
      // Reaction: When vowed target makes an attack, you can attack them
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      if (level < 15) return state;
      
      // Check subclass
      const subclass = paladin.subclass?.toLowerCase() || '';
      if (!subclass.includes('vengeance')) return state;
      
      // Check if target is the vowed target
      if (!paladin.vowOfEnmity?.active || paladin.vowOfEnmity.targetId !== targetId) {
        return state;
      }
      
      const target = state.enemies?.find(e => e.id === targetId);
      let targetName = target?.name || 'Target';
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        soulOfVengeanceAttack: {
          active: true,
          characterId,
          targetId
        },
        actionResultPopup: {
          actorName: paladin.name || 'Paladin',
          actionName: 'Soul of Vengeance',
          actionIcon: '⚔️💢',
          result: `Reaction attack against ${targetName}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'soul_of_vengeance',
            characterId,
            characterName: paladin.name,
            targetId,
            targetName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'RESTORE_PALADIN_RESOURCES': {
      const { characterId, restType } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const paladin = updatedPCs.get(characterId);
      
      if (!paladin) return state;
      
      const level = paladin.level || 1;
      let updates = {};
      
      // Short rest recovery
      if (restType === 'short') {
        // Channel Divinity: 1 use on short rest (all at level 11+)
        const channelDivinity = paladin.features?.find(f => 
          f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')
        );
        
        if (channelDivinity) {
          const recovery = level >= 11 ? channelDivinity.uses?.max : 1;
          updates.features = paladin.features?.map(f => {
            if (f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')) {
              return {
                ...f,
                uses: {
                  ...f.uses,
                  current: Math.min(f.uses.max, (f.uses.current || 0) + recovery)
                }
              };
            }
            return f;
          });
        }
      }
      
      // Long rest recovery
      if (restType === 'long') {
        // Full Channel Divinity recovery
        updates.features = paladin.features?.map(f => {
          if (f.id === 'channel-divinity-paladin' || f.name?.toLowerCase().includes('channel divinity')) {
            return { ...f, uses: { ...f.uses, current: f.uses.max } };
          }
          if (f.id === 'lay-on-hands' || f.name?.toLowerCase() === 'lay on hands') {
            return { ...f, pool: { ...f.pool, current: f.pool.max } };
          }
          if (f.id === 'paladins-smite' || f.id === 'free-smite') {
            return { ...f, uses: { ...f.uses, current: f.uses.max } };
          }
          return f;
        });
        
        // Clear temporary effects
        updates.sacredWeapon = { active: false };
        updates.vowOfEnmity = { active: false };
        updates.divineSense = { active: false };
        
        // Reset L20 features
        updates.holyNimbus = { active: false, usedThisLongRest: false };
        updates.avengingAngel = { active: false, usedThisLongRest: false };
      }
      
      updatedPCs.set(characterId, {
        ...paladin,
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
