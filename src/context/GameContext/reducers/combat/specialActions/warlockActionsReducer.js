/**
 * Warlock Actions Reducer - Handles Warlock combat abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

import { 
  getPactSlotCount,
  getPactSlotLevel,
  getEldritchBlastBeams,
  hasInvocation,
  calculateDarkOnesBlessing,
  getHealingLightPool,
  getWarlockSpellDC,
  getPatron
} from '../../../../../utils/warlockUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../../../models/PlayerCharacter.js';
import { getEffectiveArmorClass } from '../../../../../utils/combatStats.js';

export const warlockActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // PACT MAGIC SLOT USAGE
    // ========================================================================
    
    case 'USE_PACT_SLOT': {
      // Consume a Pact Magic slot
      const { characterId, spellName } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const pactSlots = warlockChar.pactMagicSlots || warlockChar.classResources?.pactMagicSlots;
      if (!pactSlots || pactSlots.current <= 0) return state;
      
      // Decrement slot
      const updatedPactSlots = {
        ...pactSlots,
        current: pactSlots.current - 1
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        pactMagicSlots: updatedPactSlots,
        classResources: {
          ...(warlockChar.classResources || {}),
          pactMagicSlots: updatedPactSlots
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'pact_slot_used',
            characterId,
            characterName: warlockChar.name,
            spellName,
            slotLevel: pactSlots.level,
            slotsRemaining: pactSlots.current - 1,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // RESTORE PACT SLOTS (Short Rest)
    // ========================================================================
    
    case 'RESTORE_PACT_SLOTS': {
      // Restore all Pact Magic slots on short rest
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const level = warlockChar.level || 1;
      const maxSlots = getPactSlotCount(level);
      const slotLevel = getPactSlotLevel(level);
      
      const updatedPactSlots = {
        level: slotLevel,
        max: maxSlots,
        current: maxSlots,
        reset: 'shortRest'
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        pactMagicSlots: updatedPactSlots,
        classResources: {
          ...(warlockChar.classResources || {}),
          pactMagicSlots: updatedPactSlots
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: 'Pact Magic Restored',
          actionIcon: '🔮',
          result: `Recovered ${maxSlots} Pact slot(s) (${slotLevel}${getOrdinal(slotLevel)} level)`,
          isSuccess: true,
          timestamp: Date.now()
        }
      };
    }
    
    // ========================================================================
    // MAGICAL CUNNING
    // ========================================================================
    
    case 'MAGICAL_CUNNING': {
      // Use Magical Cunning to restore half (or all at Level 20) Pact slots
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const level = warlockChar.level || 1;
      if (level < 2) return state;
      
      // Check if already used
      const magicalCunning = warlockChar.magicalCunning || warlockChar.classResources?.magicalCunning;
      if (magicalCunning?.used) return state;
      
      const maxSlots = getPactSlotCount(level);
      const slotsToRestore = level >= 20 ? maxSlots : Math.ceil(maxSlots / 2);
      
      const currentSlots = warlockChar.pactMagicSlots?.current || 0;
      const newSlots = Math.min(maxSlots, currentSlots + slotsToRestore);
      
      const updatedPactSlots = {
        ...(warlockChar.pactMagicSlots || {}),
        current: newSlots
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        pactMagicSlots: updatedPactSlots,
        magicalCunning: { used: true, reset: 'longRest' },
        classResources: {
          ...(warlockChar.classResources || {}),
          pactMagicSlots: updatedPactSlots,
          magicalCunning: { used: true, reset: 'longRest' }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: level >= 20 ? 'Eldritch Master' : 'Magical Cunning',
          actionIcon: '✨',
          result: `Restored ${newSlots - currentSlots} Pact slot(s)! (${newSlots}/${maxSlots})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'magical_cunning',
            characterId,
            characterName: warlockChar.name,
            slotsRestored: newSlots - currentSlots,
            eldritchMaster: level >= 20,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CAST ELDRITCH BLAST
    // ========================================================================
    
    case 'CAST_ELDRITCH_BLAST': {
      // Cast Eldritch Blast cantrip with multiple beams and invocation effects
      // Payload can include: targets (array), or targetId + beamResults (pre-rolled)
      const { characterId, targetId, targets, beamResults } = action.payload;
      
      const warlockChar = state.playerCharacters?.get(characterId);
      if (!warlockChar) return state;
      
      const level = warlockChar.level || 1;
      const beamCount = getEldritchBlastBeams(level);
      
      // Get CHA modifier for Agonizing Blast
      const chaScore = getTotalAbilityScore(warlockChar.abilityScores?.charisma) || 10;
      const chaMod = calculateAbilityModifier(chaScore);
      const profBonus = warlockChar.proficiencyBonus || Math.floor((level - 1) / 4) + 2;
      const spellAttackBonus = chaMod + profBonus;
      
      // Check invocations
      const hasAgonizing = hasInvocation(warlockChar, 'agonizing-blast');
      const hasRepelling = hasInvocation(warlockChar, 'repelling-blast');
      const hasGrasp = hasInvocation(warlockChar, 'grasp-of-hadar');
      const hasLethargy = hasInvocation(warlockChar, 'lance-of-lethargy');
      const hasEldritch = hasInvocation(warlockChar, 'eldritch-spear'); // Range 300ft
      
      // Check if target is hexed for bonus damage
      const hexTarget = warlockChar.hexTarget || warlockChar.classResources?.hexTarget;
      
      // Process beam attacks
      // If beamResults provided, use those. Otherwise roll here
      let processedBeams = beamResults || [];
      
      // If no pre-rolled results, we need to roll for each beam
      if (!beamResults || beamResults.length === 0) {
        const targetList = targets || (targetId ? [targetId] : []);
        
        // Roll for each beam (distribute evenly among targets or all to single target)
        for (let i = 0; i < beamCount; i++) {
          const currentTarget = targetList[i % targetList.length] || targetList[0];
          if (!currentTarget) continue;
          
          // Get target entity
          const targetEntity = 
            state.monsters?.find(m => m.id === currentTarget) ||
            Array.from(state.entityInstances?.values() || []).find(e => e.id === currentTarget) ||
            state.playerCharacters?.get(currentTarget);
          
          if (!targetEntity) continue;
          
          const targetAC = getEffectiveArmorClass(targetEntity, state);
          
          // Roll attack (1d20 + spell attack bonus)
          const d20Roll = Math.floor(Math.random() * 20) + 1;
          const attackTotal = d20Roll + spellAttackBonus;
          const isCrit = d20Roll === 20;
          const isCritFail = d20Roll === 1;
          const isHit = isCrit || (!isCritFail && attackTotal >= targetAC);
          
          // Roll damage if hit (1d10 force)
          let damage = 0;
          let hexDamage = 0;
          
          if (isHit) {
            // Base damage: 1d10 (or 2d10 on crit)
            const diceCount = isCrit ? 2 : 1;
            for (let d = 0; d < diceCount; d++) {
              damage += Math.floor(Math.random() * 10) + 1;
            }
            
            // Agonizing Blast: +CHA mod per beam
            if (hasAgonizing && chaMod > 0) {
              damage += chaMod;
            }
            
            // Hex bonus: 1d6 necrotic if target is hexed
            if (hexTarget === currentTarget) {
              hexDamage = Math.floor(Math.random() * 6) + 1;
            }
          }
          
          processedBeams.push({
            targetId: currentTarget,
            targetName: targetEntity.name || targetEntity.role || 'Target',
            d20Roll,
            attackTotal,
            targetAC,
            isHit,
            isCrit,
            isCritFail,
            damage,
            hexDamage,
            damageType: 'force',
            beamIndex: i + 1
          });
        }
      }
      
      // Apply damage to targets
      const updatedMonsters = [...(state.monsters || [])];
      const updatedEntityInstances = new Map(state.entityInstances || new Map());
      const damageByTarget = {};
      let totalDamage = 0;
      let totalHexDamage = 0;
      let hitCount = 0;
      
      processedBeams.forEach(beam => {
        if (beam.isHit) {
          hitCount++;
          totalDamage += beam.damage;
          totalHexDamage += beam.hexDamage || 0;
          
          if (!damageByTarget[beam.targetId]) {
            damageByTarget[beam.targetId] = { force: 0, necrotic: 0, pushDistance: 0 };
          }
          damageByTarget[beam.targetId].force += beam.damage;
          damageByTarget[beam.targetId].necrotic += beam.hexDamage || 0;
          
          // Repelling Blast: Push 10ft per hit
          if (hasRepelling) {
            damageByTarget[beam.targetId].pushDistance += 10;
          }
        }
      });
      
      // Apply damage and effects to each target
      const effects = [];
      let graspUsed = false;
      let lethargyUsed = false;
      
      Object.entries(damageByTarget).forEach(([tgtId, dmgData]) => {
        const totalTargetDamage = dmgData.force + dmgData.necrotic;
        
        // Find and update target
        const monsterIndex = updatedMonsters.findIndex(m => m.id === tgtId);
        if (monsterIndex >= 0) {
          const monster = updatedMonsters[monsterIndex];
          const currentHp = monster.hp?.current ?? monster.currentHp ?? monster.hp ?? 0;
          const newHp = Math.max(0, currentHp - totalTargetDamage);
          
          const updatedConditions = [...(monster.conditions || [])];
          
          // Lance of Lethargy: -10ft speed (once per turn)
          if (hasLethargy && !lethargyUsed && !state.turnState?.lanceOfLethargyUsed) {
            updatedConditions.push('slowed');
            effects.push('Speed -10ft');
            lethargyUsed = true;
          }
          
          updatedMonsters[monsterIndex] = {
            ...monster,
            hp: typeof monster.hp === 'object' ? { ...monster.hp, current: newHp } : newHp,
            currentHp: newHp,
            conditions: [...new Set(updatedConditions)]
          };
          
          // Grasp of Hadar: Pull 10ft (once per turn)
          if (hasGrasp && !graspUsed && !state.turnState?.graspOfHadarUsed) {
            effects.push('Pulled 10ft');
            graspUsed = true;
            // Note: Actual position update would need grid calculation
          }
          
          // Repelling Blast: Push
          if (dmgData.pushDistance > 0) {
            if (!effects.includes(`Pushed ${dmgData.pushDistance}ft`)) {
              effects.push(`Pushed ${dmgData.pushDistance}ft`);
            }
            // Note: Actual position update would need grid calculation
          }
        }
        
        // Also check entityInstances
        if (updatedEntityInstances.has(tgtId)) {
          const entity = updatedEntityInstances.get(tgtId);
          const currentHp = entity.hp ?? 0;
          const newHp = Math.max(0, currentHp - totalTargetDamage);
          updatedEntityInstances.set(tgtId, {
            ...entity,
            hp: newHp
          });
        }
      });
      
      // Build result message
      const resultParts = [`${hitCount}/${beamCount} beams hit for ${totalDamage} force`];
      if (totalHexDamage > 0) {
        resultParts[0] += ` + ${totalHexDamage} necrotic (Hex)`;
      }
      resultParts[0] += ' damage!';
      if (effects.length > 0) {
        resultParts.push(effects.join(', '));
      }
      
      return {
        ...state,
        monsters: updatedMonsters,
        entityInstances: updatedEntityInstances,
        turnState: {
          ...state.turnState,
          actionUsed: true,
          graspOfHadarUsed: graspUsed || state.turnState?.graspOfHadarUsed,
          lanceOfLethargyUsed: lethargyUsed || state.turnState?.lanceOfLethargyUsed
        },
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: 'Eldritch Blast',
          actionIcon: '💀',
          result: resultParts.join(' '),
          isSuccess: hitCount > 0,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'eldritch_blast',
            characterId,
            characterName: warlockChar.name,
            beams: processedBeams,
            beamCount,
            hitCount,
            totalDamage: totalDamage + totalHexDamage,
            forceDamage: totalDamage,
            hexDamage: totalHexDamage,
            agonizingBlast: hasAgonizing,
            repellingBlast: hasRepelling,
            effects,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CAST HEX
    // ========================================================================
    
    case 'CAST_HEX': {
      // Apply Hex curse to a target
      const { characterId, targetId, ability } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      // Set Hex tracking on character
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        hexTarget: targetId,
        hexAbility: ability,
        concentration: 'hex',
        classResources: {
          ...(warlockChar.classResources || {}),
          hexTarget: targetId,
          hexAbility: ability
        },
        updatedAt: Date.now()
      });
      
      // Apply hex condition to target
      const updatedMonsters = [...(state.monsters || [])];
      const targetIndex = updatedMonsters.findIndex(m => m.id === targetId);
      if (targetIndex >= 0) {
        const target = updatedMonsters[targetIndex];
        updatedMonsters[targetIndex] = {
          ...target,
          conditions: [...new Set([...(target.conditions || []), 'hexed'])],
          conditionSources: {
            ...(target.conditionSources || {}),
            hexed: {
              source: characterId,
              ability: ability,
              duration: 'concentration'
            }
          }
        };
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        monsters: updatedMonsters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: 'Hex',
          actionIcon: '🎯',
          result: `Hexed target! +1d6 necrotic per hit. ${ability.toUpperCase()} checks at disadvantage.`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'cast_hex',
            characterId,
            characterName: warlockChar.name,
            targetId,
            ability,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // MOVE HEX
    // ========================================================================
    
    case 'MOVE_HEX': {
      // Transfer Hex to a new target when current target dies
      const { characterId, newTargetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const previousTarget = warlockChar.hexTarget;
      const hexAbility = warlockChar.hexAbility;
      
      // Update warlock's hex target
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        hexTarget: newTargetId,
        classResources: {
          ...(warlockChar.classResources || {}),
          hexTarget: newTargetId
        },
        updatedAt: Date.now()
      });
      
      // Remove hex from old target, apply to new target
      const updatedMonsters = [...(state.monsters || [])];
      
      // Remove from old target
      const oldTargetIndex = updatedMonsters.findIndex(m => m.id === previousTarget);
      if (oldTargetIndex >= 0) {
        const oldTarget = updatedMonsters[oldTargetIndex];
        updatedMonsters[oldTargetIndex] = {
          ...oldTarget,
          conditions: (oldTarget.conditions || []).filter(c => c !== 'hexed'),
          conditionSources: {
            ...(oldTarget.conditionSources || {}),
            hexed: undefined
          }
        };
      }
      
      // Apply to new target
      const newTargetIndex = updatedMonsters.findIndex(m => m.id === newTargetId);
      if (newTargetIndex >= 0) {
        const newTarget = updatedMonsters[newTargetIndex];
        updatedMonsters[newTargetIndex] = {
          ...newTarget,
          conditions: [...new Set([...(newTarget.conditions || []), 'hexed'])],
          conditionSources: {
            ...(newTarget.conditionSources || {}),
            hexed: {
              source: characterId,
              ability: hexAbility,
              duration: 'concentration'
            }
          }
        };
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        monsters: updatedMonsters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: 'Move Hex',
          actionIcon: '🎯',
          result: 'Hex transferred to new target!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'move_hex',
            characterId,
            characterName: warlockChar.name,
            previousTarget,
            newTargetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // MYSTIC ARCANUM
    // ========================================================================
    
    case 'USE_MYSTIC_ARCANUM': {
      // Cast a Mystic Arcanum spell (6-9th level, 1/long rest each)
      const { characterId, spellLevel, spellName } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const mysticArcanum = warlockChar.mysticArcanum || warlockChar.classResources?.mysticArcanum || {};
      
      // Check if already used
      if (mysticArcanum[spellLevel]?.used) return state;
      
      // Mark as used
      const updatedArcanum = {
        ...mysticArcanum,
        [spellLevel]: {
          ...(mysticArcanum[spellLevel] || {}),
          used: true
        }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        mysticArcanum: updatedArcanum,
        classResources: {
          ...(warlockChar.classResources || {}),
          mysticArcanum: updatedArcanum
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: `Mystic Arcanum (${spellLevel}${getOrdinal(spellLevel)})`,
          actionIcon: '📜',
          result: `Cast ${spellName || 'arcanum spell'}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'mystic_arcanum',
            characterId,
            characterName: warlockChar.name,
            spellLevel,
            spellName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // FEY PRESENCE (Archfey Patron)
    // ========================================================================
    
    case 'FEY_PRESENCE': {
      // Use Fey Presence to charm or frighten creatures in 10ft cube
      const { characterId, effectType, targetIds, saveResults } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const patron = getPatron(warlockChar);
      if (patron !== 'archfey') return state;
      
      // Check if already used
      const feyPresence = warlockChar.feyPresence || warlockChar.classResources?.feyPresence;
      if (feyPresence?.used) return state;
      
      // Mark as used
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        feyPresence: { used: true, reset: 'shortRest' },
        classResources: {
          ...(warlockChar.classResources || {}),
          feyPresence: { used: true, reset: 'shortRest' }
        },
        updatedAt: Date.now()
      });
      
      // Apply charm/frighten to failed targets
      const updatedMonsters = [...(state.monsters || [])];
      const condition = effectType === 'charm' ? 'charmed' : 'frightened';
      let affectedCount = 0;
      
      saveResults?.forEach(result => {
        if (!result.success) {
          const targetIndex = updatedMonsters.findIndex(m => m.id === result.targetId);
          if (targetIndex >= 0) {
            const target = updatedMonsters[targetIndex];
            updatedMonsters[targetIndex] = {
              ...target,
              conditions: [...new Set([...(target.conditions || []), condition])],
              conditionSources: {
                ...(target.conditionSources || {}),
                [condition]: {
                  source: characterId,
                  duration: 1, // Until end of your next turn
                  appliedRound: state.rightPanel?.round || 1
                }
              }
            };
            affectedCount++;
          }
        }
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        monsters: updatedMonsters,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: 'Fey Presence',
          actionIcon: '🧚',
          result: `${affectedCount} creature(s) ${condition}!`,
          isSuccess: affectedCount > 0,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'fey_presence',
            characterId,
            characterName: warlockChar.name,
            effectType,
            affectedCount,
            saveResults,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // HEALING LIGHT (Celestial Patron)
    // ========================================================================
    
    case 'HEALING_LIGHT': {
      // Use Healing Light to heal an ally
      const { characterId, targetId, diceCount, healingRoll } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const patron = getPatron(warlockChar);
      if (patron !== 'celestial') return state;
      
      // Check pool
      const healingLight = warlockChar.healingLight || warlockChar.classResources?.healingLight;
      const currentPool = healingLight?.pool?.current || 0;
      
      if (currentPool < diceCount) return state;
      
      // Reduce pool
      const updatedHealingLight = {
        pool: {
          max: healingLight?.pool?.max || getHealingLightPool(warlockChar.level || 1),
          current: currentPool - diceCount
        }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        healingLight: updatedHealingLight,
        classResources: {
          ...(warlockChar.classResources || {}),
          healingLight: updatedHealingLight
        },
        updatedAt: Date.now()
      });
      
      // Apply healing to target
      const targetChar = updatedPlayerCharacters.get(targetId);
      if (targetChar) {
        const maxHp = targetChar.maxHp || targetChar.hp?.max || 1;
        const currentHp = targetChar.hp?.current ?? targetChar.currentHp ?? maxHp;
        const newHp = Math.min(maxHp, currentHp + healingRoll);
        
        updatedPlayerCharacters.set(targetId, {
          ...targetChar,
          hp: {
            ...(targetChar.hp || {}),
            current: newHp,
            max: maxHp
          },
          currentHp: newHp,
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: 'Healing Light',
          actionIcon: '💛',
          result: `Healed ${targetChar?.name || 'ally'} for ${healingRoll} HP! (${diceCount}d6 used, ${currentPool - diceCount} remaining)`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'healing_light',
            characterId,
            characterName: warlockChar.name,
            targetId,
            targetName: targetChar?.name,
            diceCount,
            healingRoll,
            poolRemaining: currentPool - diceCount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // DARK ONE'S BLESSING (Fiend Patron)
    // ========================================================================
    
    case 'DARK_ONES_BLESSING': {
      // Auto-triggered when Fiend Warlock reduces hostile to 0 HP
      const { characterId, killedTargetId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const patron = getPatron(warlockChar);
      if (patron !== 'fiend') return state;
      
      const level = warlockChar.level || 1;
      if (level < 3) return state;
      
      // Calculate temp HP
      const tempHpGain = calculateDarkOnesBlessing(warlockChar);
      const currentTempHp = warlockChar.tempHp || warlockChar.hp?.temp || 0;
      const newTempHp = Math.max(currentTempHp, tempHpGain);
      
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        tempHp: newTempHp,
        hp: {
          ...(warlockChar.hp || {}),
          temp: newTempHp
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: "Dark One's Blessing",
          actionIcon: '🔥',
          result: `Gained ${tempHpGain} temporary HP!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'dark_ones_blessing',
            characterId,
            characterName: warlockChar.name,
            killedTargetId,
            tempHpGain,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // DARK ONE'S OWN LUCK (Fiend Patron - Level 6)
    // ========================================================================
    
    case 'DARK_ONES_OWN_LUCK': {
      // Add 1d10 to an ability check or saving throw (reaction, 1/short rest)
      const { characterId, rollType, originalRoll, bonusRoll } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const patron = getPatron(warlockChar);
      if (patron !== 'fiend') return state;
      
      const level = warlockChar.level || 1;
      if (level < 6) return state;
      
      // Check if already used
      const darkOnesOwnLuck = warlockChar.darkOnesOwnLuck || warlockChar.classResources?.darkOnesOwnLuck;
      if (darkOnesOwnLuck?.used) return state;
      
      // Roll the d10 bonus if not provided
      const bonus = bonusRoll || (Math.floor(Math.random() * 10) + 1);
      const newTotal = originalRoll + bonus;
      
      // Mark as used
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        darkOnesOwnLuck: { used: true, reset: 'shortRest' },
        classResources: {
          ...(warlockChar.classResources || {}),
          darkOnesOwnLuck: { used: true, reset: 'shortRest' }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: "Dark One's Own Luck",
          actionIcon: '🎲',
          result: `Added ${bonus} to ${rollType}! (${originalRoll} + ${bonus} = ${newTotal})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'dark_ones_own_luck',
            characterId,
            characterName: warlockChar.name,
            rollType,
            originalRoll,
            bonusRoll: bonus,
            newTotal,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ENTROPIC WARD (Great Old One Patron)
    // ========================================================================
    
    case 'ENTROPIC_WARD': {
      // Use Entropic Ward to impose disadvantage on an attack
      const { characterId, attackerId, originalRoll } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const patron = getPatron(warlockChar);
      if (patron !== 'great-old-one') return state;
      
      const level = warlockChar.level || 1;
      if (level < 6) return state;
      
      // Check if already used
      const entropicWard = warlockChar.entropicWard || warlockChar.classResources?.entropicWard;
      if (entropicWard?.used) return state;
      
      // Mark as used
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        entropicWard: { 
          used: true, 
          reset: 'shortRest',
          hasAdvantage: true // If attack misses, gain advantage on next attack
        },
        classResources: {
          ...(warlockChar.classResources || {}),
          entropicWard: { 
            used: true, 
            reset: 'shortRest',
            hasAdvantage: true 
          }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        // Store pending disadvantage for the attack
        pendingEntropicWard: {
          characterId,
          attackerId,
          originalRoll
        },
        actionResultPopup: {
          actorName: warlockChar.name || 'Warlock',
          actionName: 'Entropic Ward',
          actionIcon: '🛡️',
          result: 'Imposed disadvantage on the attack!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'entropic_ward',
            characterId,
            characterName: warlockChar.name,
            attackerId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // RESTORE WARLOCK RESOURCES (On Rest)
    // ========================================================================
    
    case 'RESTORE_WARLOCK_RESOURCES': {
      // Restore Warlock resources on rest
      const { characterId, restType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const warlockChar = updatedPlayerCharacters.get(characterId);
      
      if (!warlockChar) return state;
      
      const level = warlockChar.level || 1;
      const patron = getPatron(warlockChar);
      
      // Always restore Pact slots on any rest
      const maxSlots = getPactSlotCount(level);
      const slotLevel = getPactSlotLevel(level);
      
      const updates = {
        pactMagicSlots: {
          level: slotLevel,
          max: maxSlots,
          current: maxSlots,
          reset: 'shortRest'
        }
      };
      
      // Short rest resets
      if (patron === 'archfey') {
        updates.feyPresence = { used: false, reset: 'shortRest' };
      }
      if (patron === 'great-old-one' && level >= 6) {
        updates.entropicWard = { used: false, reset: 'shortRest', hasAdvantage: false };
      }
      if (patron === 'fiend' && level >= 6) {
        updates.darkOnesOwnLuck = { used: false, reset: 'shortRest' };
      }
      
      // Long rest resets
      if (restType === 'long') {
        updates.magicalCunning = { used: false, reset: 'longRest' };
        
        // Reset Mystic Arcanum
        const arcanumLevels = [6, 7, 8, 9].filter(l => level >= (l === 6 ? 11 : l === 7 ? 13 : l === 8 ? 15 : 17));
        if (arcanumLevels.length > 0) {
          updates.mysticArcanum = {};
          arcanumLevels.forEach(spellLevel => {
            updates.mysticArcanum[spellLevel] = {
              spell: warlockChar.mysticArcanum?.[spellLevel]?.spell || null,
              used: false
            };
          });
        }
        
        // Reset Celestial Healing Light pool
        if (patron === 'celestial') {
          const poolMax = getHealingLightPool(level);
          updates.healingLight = {
            pool: { max: poolMax, current: poolMax }
          };
        }
      }
      
      // Clear Hex on rest
      updates.hexTarget = null;
      updates.hexAbility = null;
      updates.concentration = null;
      
      updatedPlayerCharacters.set(characterId, {
        ...warlockChar,
        ...updates,
        classResources: {
          ...(warlockChar.classResources || {}),
          ...updates
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};

// Helper function for ordinal suffixes
function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
