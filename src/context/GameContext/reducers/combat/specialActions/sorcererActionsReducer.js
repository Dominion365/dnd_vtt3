/**
 * Sorcerer Actions Reducer - Handles Sorcerer combat abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

import { 
  getSorcererLevel,
  getSorceryPoints,
  getSpellSlotCost,
  getSlotToSpCost,
  getMetamagicCost,
  getMetamagicOptions,
  canApplyMetamagic,
  canTwinSpell,
  getInnateSorceryBonus,
  canUseInnateSorcery,
  canUseSorcerousRestoration,
  getSubclass,
  canUseBendLuck,
  canUseTranceOfOrder,
  getDraconicElement,
  rollWildMagicSurge,
  getSorcererSpellDC,
  METAMAGIC_OPTIONS
} from '../../../../../utils/sorcererUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../../../models/PlayerCharacter.js';

export const sorcererActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // INNATE SORCERY
    // ========================================================================
    
    case 'INNATE_SORCERY': {
      // Activate Innate Sorcery (+1 DC, advantage on spell attacks for 1 minute)
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const check = canUseInnateSorcery(sorcererChar);
      if (!check.canUse) return state;
      
      const innateSorcery = sorcererChar.innateSorcery || sorcererChar.classResources?.innateSorcery || {};
      const uses = innateSorcery.uses || { max: 2, current: 2 };
      
      const updatedInnateSorcery = {
        uses: { max: uses.max, current: uses.current - 1, reset: 'longRest' },
        active: true,
        endRound: (state.rightPanel?.round || 1) + 10 // Lasts 1 minute (10 rounds)
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        innateSorcery: updatedInnateSorcery,
        classResources: {
          ...(sorcererChar.classResources || {}),
          innateSorcery: updatedInnateSorcery
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Innate Sorcery',
          actionIcon: '✨',
          result: '+1 Spell DC, Advantage on spell attacks for 1 minute!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'innate_sorcery',
            characterId,
            characterName: sorcererChar.name,
            usesRemaining: uses.current - 1,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CONVERT SPELL SLOT TO SORCERY POINTS
    // ========================================================================
    
    case 'CONVERT_SLOT_TO_SP': {
      const { characterId, slotLevel } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const level = getSorcererLevel(sorcererChar);
      if (level < 2) return state;
      
      // Check if character has the spell slot
      const spellSlots = sorcererChar.spellSlots || sorcererChar.spellcasting?.slots || {};
      const slotKey = `level${slotLevel}`;
      const currentSlots = spellSlots[slotKey]?.current ?? spellSlots[slotKey] ?? 0;
      
      if (currentSlots <= 0) return state;
      
      // Calculate SP gained (equals slot level)
      const spGained = getSlotToSpCost(slotLevel);
      const currentSP = sorcererChar.sorceryPoints?.current ?? 0;
      const maxSP = getSorceryPoints(level);
      const newSP = Math.min(maxSP, currentSP + spGained);
      
      // Deduct slot
      const updatedSpellSlots = {
        ...spellSlots,
        [slotKey]: typeof spellSlots[slotKey] === 'object' 
          ? { ...spellSlots[slotKey], current: currentSlots - 1 }
          : currentSlots - 1
      };
      
      const updatedSorceryPoints = {
        max: maxSP,
        current: newSP,
        reset: 'longRest'
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        spellSlots: updatedSpellSlots,
        sorceryPoints: updatedSorceryPoints,
        spellcasting: {
          ...(sorcererChar.spellcasting || {}),
          slots: updatedSpellSlots
        },
        classResources: {
          ...(sorcererChar.classResources || {}),
          sorceryPoints: updatedSorceryPoints
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Font of Magic',
          actionIcon: '💎',
          result: `Converted ${slotLevel}${getOrdinal(slotLevel)} level slot → ${spGained} SP! (${newSP}/${maxSP})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'convert_slot_to_sp',
            characterId,
            characterName: sorcererChar.name,
            slotLevel,
            spGained,
            newSP,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CREATE SPELL SLOT FROM SORCERY POINTS
    // ========================================================================
    
    case 'CREATE_SLOT_FROM_SP': {
      const { characterId, slotLevel } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const level = getSorcererLevel(sorcererChar);
      if (level < 2) return state;
      
      // Can only create slots up to 5th level
      if (slotLevel > 5 || slotLevel < 1) return state;
      
      // Check SP cost
      const spCost = getSpellSlotCost(slotLevel);
      const currentSP = sorcererChar.sorceryPoints?.current ?? 0;
      
      if (currentSP < spCost) return state;
      
      // Deduct SP and add slot
      const spellSlots = sorcererChar.spellSlots || sorcererChar.spellcasting?.slots || {};
      const slotKey = `level${slotLevel}`;
      const currentSlots = typeof spellSlots[slotKey] === 'object' 
        ? spellSlots[slotKey].current 
        : (spellSlots[slotKey] || 0);
      const maxSlots = typeof spellSlots[slotKey] === 'object' 
        ? spellSlots[slotKey].max 
        : (spellSlots[slotKey] || 0);
      
      const updatedSpellSlots = {
        ...spellSlots,
        [slotKey]: typeof spellSlots[slotKey] === 'object' 
          ? { ...spellSlots[slotKey], current: currentSlots + 1 }
          : currentSlots + 1
      };
      
      const maxSP = getSorceryPoints(level);
      const newSP = currentSP - spCost;
      
      const updatedSorceryPoints = {
        max: maxSP,
        current: newSP,
        reset: 'longRest'
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        spellSlots: updatedSpellSlots,
        sorceryPoints: updatedSorceryPoints,
        spellcasting: {
          ...(sorcererChar.spellcasting || {}),
          slots: updatedSpellSlots
        },
        classResources: {
          ...(sorcererChar.classResources || {}),
          sorceryPoints: updatedSorceryPoints
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Font of Magic',
          actionIcon: '🔮',
          result: `Created ${slotLevel}${getOrdinal(slotLevel)} level slot for ${spCost} SP! (${newSP}/${maxSP} SP remaining)`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'create_slot_from_sp',
            characterId,
            characterName: sorcererChar.name,
            slotLevel,
            spCost,
            newSP,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // APPLY METAMAGIC
    // ========================================================================
    
    case 'APPLY_METAMAGIC': {
      const { characterId, metamagicType, spellLevel, spellName } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const check = canApplyMetamagic(sorcererChar, metamagicType, spellLevel, state.turnState);
      if (!check.canUse) return state;
      
      const level = getSorcererLevel(sorcererChar);
      const cost = getMetamagicCost(metamagicType, spellLevel);
      const currentSP = sorcererChar.sorceryPoints?.current ?? getSorceryPoints(level);
      const maxSP = getSorceryPoints(level);
      
      // Level 20 Arcane Apotheosis: Empowered Spell costs 0 SP during Innate Sorcery
      const innateSorceryActive = sorcererChar.innateSorcery?.active || sorcererChar.classResources?.innateSorcery?.active;
      const finalCost = (level >= 20 && innateSorceryActive && metamagicType === 'empowered') ? 0 : cost;
      
      const newSP = currentSP - finalCost;
      
      const updatedSorceryPoints = {
        max: maxSP,
        current: newSP,
        reset: 'longRest'
      };
      
      // Track metamagic used this turn
      const metamagicUsedThisTurn = [...(state.turnState?.metamagicUsedThisTurn || []), metamagicType];
      
      const metamagicData = METAMAGIC_OPTIONS[metamagicType];
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        sorceryPoints: updatedSorceryPoints,
        classResources: {
          ...(sorcererChar.classResources || {}),
          sorceryPoints: updatedSorceryPoints
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          metamagicUsedThisTurn,
          activeMetamagic: metamagicType,
          metamagicData: {
            type: metamagicType,
            spellLevel,
            spellName,
            ...metamagicData
          }
        },
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: metamagicData?.name || 'Metamagic',
          actionIcon: metamagicData?.icon || '✨',
          result: `${metamagicData?.name} applied to ${spellName || 'spell'}!${finalCost > 0 ? ` (-${finalCost} SP)` : ' (Free!)'}`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'apply_metamagic',
            characterId,
            characterName: sorcererChar.name,
            metamagicType,
            spellLevel,
            spellName,
            spCost: finalCost,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CAREFUL SPELL
    // ========================================================================
    
    case 'CAREFUL_SPELL': {
      const { characterId, protectedIds, spellName } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const chaScore = getTotalAbilityScore(sorcererChar.abilityScores?.charisma) || 10;
      const chaMod = calculateAbilityModifier(chaScore);
      const maxProtected = Math.max(1, chaMod);
      
      // Validate number of protected creatures
      const actualProtected = (protectedIds || []).slice(0, maxProtected);
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          carefulSpellTargets: actualProtected // These creatures auto-succeed on save
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'careful_spell',
            characterId,
            characterName: sorcererChar.name,
            protectedIds: actualProtected,
            spellName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // QUICKENED SPELL
    // ========================================================================
    
    case 'QUICKENED_SPELL': {
      const { characterId, spellName } = action.payload;
      
      // Mark that a Quickened spell was cast (restricts other L1+ spells this turn)
      return {
        ...state,
        turnState: {
          ...state.turnState,
          quickenedSpellUsed: true,
          bonusActionUsed: true // Quickened uses bonus action
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'quickened_spell',
            characterId,
            spellName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // TWINNED SPELL
    // ========================================================================
    
    case 'TWINNED_SPELL': {
      const { characterId, spell, secondTargetId } = action.payload;
      
      // Validate spell can be twinned
      if (!canTwinSpell(spell)) return state;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          twinnedSpellActive: true,
          twinnedSecondTarget: secondTargetId
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'twinned_spell',
            characterId,
            spellName: spell?.name,
            secondTargetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // EMPOWERED SPELL
    // ========================================================================
    
    case 'EMPOWERED_SPELL': {
      const { characterId, originalDice, rerolledDice, diceToReroll } = action.payload;
      
      // Empowered allows rerolling CHA mod damage dice
      // This is tracked so damage resolution knows which dice were rerolled
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          empoweredSpellActive: true,
          empoweredDiceRerolls: diceToReroll
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'empowered_spell',
            characterId,
            originalDice,
            rerolledDice,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SEEKING SPELL
    // ========================================================================
    
    case 'SEEKING_SPELL': {
      const { characterId, originalRoll, reroll, targetId } = action.payload;
      
      // Reroll a missed spell attack
      return {
        ...state,
        turnState: {
          ...state.turnState,
          seekingSpellUsed: true
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'seeking_spell',
            characterId,
            originalRoll,
            reroll,
            targetId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // TRANSMUTED SPELL
    // ========================================================================
    
    case 'TRANSMUTED_SPELL': {
      const { characterId, originalType, newType, spellName } = action.payload;
      
      // Validate new type is in valid list
      const validTypes = ['acid', 'cold', 'fire', 'lightning', 'poison', 'thunder'];
      if (!validTypes.includes(newType)) return state;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          transmutedDamageType: newType
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'transmuted_spell',
            characterId,
            spellName,
            originalType,
            newType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SUBTLE SPELL
    // ========================================================================
    
    case 'SUBTLE_SPELL': {
      const { characterId, spellName } = action.payload;
      
      // No verbal/somatic components - spell cannot be counterspelled
      return {
        ...state,
        turnState: {
          ...state.turnState,
          subtleSpellActive: true
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'subtle_spell',
            characterId,
            spellName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // EXTENDED SPELL
    // ========================================================================
    
    case 'EXTENDED_SPELL': {
      const { characterId, spellName } = action.payload;
      
      // Double duration, advantage on concentration
      return {
        ...state,
        turnState: {
          ...state.turnState,
          extendedSpellActive: true,
          concentrationAdvantage: true
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'extended_spell',
            characterId,
            spellName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // DISTANT SPELL
    // ========================================================================
    
    case 'DISTANT_SPELL': {
      const { characterId, spellName, originalRange, newRange } = action.payload;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          distantSpellActive: true,
          modifiedSpellRange: newRange
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'distant_spell',
            characterId,
            spellName,
            originalRange,
            newRange,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // HEIGHTENED SPELL
    // ========================================================================
    
    case 'HEIGHTENED_SPELL': {
      const { characterId, targetId, spellName } = action.payload;
      
      // Target has disadvantage on first save
      return {
        ...state,
        turnState: {
          ...state.turnState,
          heightenedSpellTarget: targetId
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'heightened_spell',
            characterId,
            targetId,
            spellName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // WILD MAGIC SURGE
    // ========================================================================
    
    case 'WILD_MAGIC_SURGE': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const subclass = getSubclass(sorcererChar);
      if (subclass !== 'wildMagic') return state;
      
      // Roll on the surge table
      const surgeResult = rollWildMagicSurge();
      
      // Update wild magic state
      const wildMagic = sorcererChar.wildMagic || sorcererChar.classResources?.wildMagic || {};
      
      const updatedWildMagic = {
        ...wildMagic,
        surgeActive: true,
        lastSurgeRoll: surgeResult.roll,
        lastSurgeEffect: surgeResult.effect,
        // Restore Tides of Chaos if it was used
        tidesOfChaos: { used: false, reset: 'surge' }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        wildMagic: updatedWildMagic,
        classResources: {
          ...(sorcererChar.classResources || {}),
          wildMagic: updatedWildMagic
        },
        updatedAt: Date.now()
      });
      
      // Handle surge effects that need immediate processing
      let additionalUpdates = {};
      
      if (surgeResult.effect?.regainSP) {
        // 99-00: Regain all SP
        const level = getSorcererLevel(sorcererChar);
        const maxSP = getSorceryPoints(level);
        const updatedSorceryPoints = { max: maxSP, current: maxSP, reset: 'longRest' };
        
        updatedPlayerCharacters.set(characterId, {
          ...updatedPlayerCharacters.get(characterId),
          sorceryPoints: updatedSorceryPoints,
          classResources: {
            ...updatedPlayerCharacters.get(characterId).classResources,
            sorceryPoints: updatedSorceryPoints
          }
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        ...additionalUpdates,
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Wild Magic Surge!',
          actionIcon: '🎲',
          result: `Rolled ${surgeResult.roll}: ${surgeResult.effect?.effect || 'Unknown effect'}`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'wild_magic_surge',
            characterId,
            characterName: sorcererChar.name,
            roll: surgeResult.roll,
            effect: surgeResult.effect?.effect,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // TIDES OF CHAOS
    // ========================================================================
    
    case 'TIDES_OF_CHAOS': {
      const { characterId, rollType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const subclass = getSubclass(sorcererChar);
      if (subclass !== 'wildMagic') return state;
      
      const wildMagic = sorcererChar.wildMagic || sorcererChar.classResources?.wildMagic || {};
      if (wildMagic.tidesOfChaos?.used) return state;
      
      const updatedWildMagic = {
        ...wildMagic,
        tidesOfChaos: { used: true, reset: 'surge' }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        wildMagic: updatedWildMagic,
        classResources: {
          ...(sorcererChar.classResources || {}),
          wildMagic: updatedWildMagic
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          tidesOfChaosAdvantage: true
        },
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Tides of Chaos',
          actionIcon: '🌊',
          result: `Gained advantage on ${rollType || 'roll'}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'tides_of_chaos',
            characterId,
            characterName: sorcererChar.name,
            rollType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // BEND LUCK (Wild Magic L6+)
    // ========================================================================
    
    case 'BEND_LUCK': {
      const { characterId, targetId, rollType, originalRoll, modifier, isSubtract } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const check = canUseBendLuck(sorcererChar, state.turnState);
      if (!check.canUse) return state;
      
      const level = getSorcererLevel(sorcererChar);
      
      // Spend 1 SP
      const currentSP = sorcererChar.sorceryPoints?.current ?? getSorceryPoints(level);
      const maxSP = getSorceryPoints(level);
      const newSP = currentSP - 1;
      
      const updatedSorceryPoints = {
        max: maxSP,
        current: newSP,
        reset: 'longRest'
      };
      
      // Roll 1d4
      const d4Roll = modifier || (Math.floor(Math.random() * 4) + 1);
      const adjustment = isSubtract ? -d4Roll : d4Roll;
      const newTotal = originalRoll + adjustment;
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        sorceryPoints: updatedSorceryPoints,
        classResources: {
          ...(sorcererChar.classResources || {}),
          sorceryPoints: updatedSorceryPoints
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
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Bend Luck',
          actionIcon: '🍀',
          result: `${isSubtract ? 'Subtracted' : 'Added'} ${d4Roll} to roll! (${originalRoll} → ${newTotal})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'bend_luck',
            characterId,
            characterName: sorcererChar.name,
            targetId,
            rollType,
            originalRoll,
            d4Roll,
            isSubtract,
            newTotal,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // DRAGON WINGS (Draconic L14+)
    // ========================================================================
    
    case 'DRAGON_WINGS': {
      const { characterId, activate } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const level = getSorcererLevel(sorcererChar);
      if (level < 14) return state;
      
      const subclass = getSubclass(sorcererChar);
      if (subclass !== 'draconic') return state;
      
      const draconic = sorcererChar.draconic || sorcererChar.classResources?.draconic || {};
      
      const updatedDraconic = {
        ...draconic,
        wingsActive: activate
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        draconic: updatedDraconic,
        classResources: {
          ...(sorcererChar.classResources || {}),
          draconic: updatedDraconic
        },
        // Update speed if wings are activated
        flySpeed: activate ? (sorcererChar.speed || 30) : undefined,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Dragon Wings',
          actionIcon: '🐉',
          result: activate 
            ? `Spectral dragon wings unfurl! Flying speed: ${sorcererChar.speed || 30} ft`
            : 'Wings retracted',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'dragon_wings',
            characterId,
            characterName: sorcererChar.name,
            activated: activate,
            flySpeed: activate ? (sorcererChar.speed || 30) : 0,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // TRANCE OF ORDER (Clockwork L14+)
    // ========================================================================
    
    case 'TRANCE_OF_ORDER': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const check = canUseTranceOfOrder(sorcererChar);
      if (!check.canUse) return state;
      
      const level = getSorcererLevel(sorcererChar);
      const clockwork = sorcererChar.clockwork || sorcererChar.classResources?.clockwork || {};
      
      let spCost = 0;
      let updatedSorceryPoints = sorcererChar.sorceryPoints;
      
      // If free use is already used, costs 5 SP
      if (clockwork.tranceOfOrder?.used) {
        spCost = 5;
        const currentSP = sorcererChar.sorceryPoints?.current ?? getSorceryPoints(level);
        const maxSP = getSorceryPoints(level);
        updatedSorceryPoints = {
          max: maxSP,
          current: currentSP - 5,
          reset: 'longRest'
        };
      }
      
      const updatedClockwork = {
        ...clockwork,
        tranceOfOrder: { 
          used: true, 
          reset: 'longRest',
          active: true,
          endRound: (state.rightPanel?.round || 1) + 10 // 1 minute
        }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        clockwork: updatedClockwork,
        sorceryPoints: updatedSorceryPoints,
        classResources: {
          ...(sorcererChar.classResources || {}),
          clockwork: updatedClockwork,
          sorceryPoints: updatedSorceryPoints
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Trance of Order',
          actionIcon: '⚙️',
          result: `Entered Trance of Order! d20 rolls of 9 or lower count as 10.${spCost > 0 ? ` (-${spCost} SP)` : ''}`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'trance_of_order',
            characterId,
            characterName: sorcererChar.name,
            spCost,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SORCEROUS RESTORATION (L5+)
    // ========================================================================
    
    case 'SORCEROUS_RESTORATION': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const check = canUseSorcerousRestoration(sorcererChar);
      if (!check.canUse) return state;
      
      const level = getSorcererLevel(sorcererChar);
      const currentSP = sorcererChar.sorceryPoints?.current ?? 0;
      const maxSP = getSorceryPoints(level);
      const spRestored = check.spToRestore;
      const newSP = Math.min(maxSP, currentSP + spRestored);
      
      const updatedSorceryPoints = {
        max: maxSP,
        current: newSP,
        reset: 'longRest'
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        sorceryPoints: updatedSorceryPoints,
        sorcerousRestoration: { used: true, reset: 'longRest' },
        classResources: {
          ...(sorcererChar.classResources || {}),
          sorceryPoints: updatedSorceryPoints,
          sorcerousRestoration: { used: true, reset: 'longRest' }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: sorcererChar.name || 'Sorcerer',
          actionName: 'Sorcerous Restoration',
          actionIcon: '💎',
          result: `Restored ${spRestored} Sorcery Points! (${newSP}/${maxSP})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'sorcerous_restoration',
            characterId,
            characterName: sorcererChar.name,
            spRestored,
            newSP,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // RESTORE SORCERER RESOURCES (On Rest)
    // ========================================================================
    
    case 'RESTORE_SORCERER_RESOURCES': {
      const { characterId, restType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const sorcererChar = updatedPlayerCharacters.get(characterId);
      
      if (!sorcererChar) return state;
      
      const level = getSorcererLevel(sorcererChar);
      const subclass = getSubclass(sorcererChar);
      const chaScore = getTotalAbilityScore(sorcererChar.abilityScores?.charisma) || 10;
      const chaMod = calculateAbilityModifier(chaScore);
      
      const updates = {
        metamagicUsedThisTurn: []
      };
      
      // Long rest resets
      if (restType === 'long') {
        // Full SP restore
        const maxSP = getSorceryPoints(level);
        updates.sorceryPoints = {
          max: maxSP,
          current: maxSP,
          reset: 'longRest'
        };
        
        // Innate Sorcery
        updates.innateSorcery = {
          uses: { max: 2, current: 2, reset: 'longRest' },
          active: false,
          endRound: null
        };
        
        // Sorcerous Restoration
        if (level >= 5) {
          updates.sorcerousRestoration = { used: false, reset: 'longRest' };
        }
        
        // Subclass resets
        if (subclass === 'wildMagic') {
          updates.wildMagic = {
            surgeActive: false,
            lastSurgeRoll: null,
            tidesOfChaos: { used: false, reset: 'surge' }
          };
        }
        
        if (subclass === 'clockwork') {
          updates.clockwork = {
            restoreBalance: {
              uses: { max: Math.max(1, chaMod), current: Math.max(1, chaMod) },
              reset: 'longRest'
            }
          };
          if (level >= 14) {
            updates.clockwork.tranceOfOrder = { used: false, reset: 'longRest', active: false };
          }
        }
        
        if (subclass === 'aberrant') {
          updates.aberrant = {
            psionicSorceryUsed: false
          };
          if (level >= 14) {
            updates.aberrant.warpingImplosion = { used: false, reset: 'longRest' };
          }
        }
      }
      
      updatedPlayerCharacters.set(characterId, {
        ...sorcererChar,
        ...updates,
        classResources: {
          ...(sorcererChar.classResources || {}),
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
