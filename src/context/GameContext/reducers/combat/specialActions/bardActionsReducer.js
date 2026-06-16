/**
 * Bard Actions Reducer - Handles Bard combat abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

import { 
  getBardLevel,
  getBardicInspirationDie,
  getBardicInspirationUses,
  hasBardicInspiration,
  canGiveBardicInspiration,
  hasFontOfInspiration,
  canUseFontOfInspiration,
  canUseCountercharm,
  getSubclass,
  canUseCuttingWords,
  canUseMantleOfInspiration,
  canUseMantleOfMajesty,
  canUseDancingSteps,
  canUseLeadingEvasion,
  canUseBattleMagic,
  canUsePeerlessSkill,
  canUseUnbreakableMajesty,
  resetBardResourcesOnShortRest,
  resetBardResourcesOnLongRest
} from '../../../../../utils/bardUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../../../models/PlayerCharacter.js';

export const bardActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // BARDIC INSPIRATION - Give inspiration die to ally
    // ========================================================================
    
    case 'BARDIC_INSPIRATION': {
      const { characterId, targetId, targetName } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canGiveBardicInspiration(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      const level = getBardLevel(bardChar);
      const die = getBardicInspirationDie(level);
      
      // Deduct inspiration use from Bard
      const bardicInspiration = bardChar.bardicInspiration || bardChar.classResources?.bardicInspiration || {};
      const uses = bardicInspiration.uses || { max: getBardicInspirationUses(bardChar), current: getBardicInspirationUses(bardChar) };
      
      const updatedBardicInspiration = {
        die,
        uses: { max: uses.max, current: uses.current - 1, reset: level >= 5 ? 'shortRest' : 'longRest' }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        bardicInspiration: updatedBardicInspiration,
        classResources: {
          ...(bardChar.classResources || {}),
          bardicInspiration: updatedBardicInspiration
        },
        updatedAt: Date.now()
      });
      
      // Add inspiration to target ally
      const targetChar = updatedPlayerCharacters.get(targetId);
      if (targetChar) {
        const expiresAt = Date.now() + (60 * 60 * 1000); // 1 hour expiration
        
        updatedPlayerCharacters.set(targetId, {
          ...targetChar,
          bardicInspirationReceived: {
            die,
            grantedBy: characterId,
            grantedByName: bardChar.name,
            expiresAt
          },
          classResources: {
            ...(targetChar.classResources || {}),
            bardicInspirationReceived: {
              die,
              grantedBy: characterId,
              grantedByName: bardChar.name,
              expiresAt
            }
          },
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
          actorName: bardChar.name || 'Bard',
          actionName: 'Bardic Inspiration',
          actionIcon: '🎵',
          result: `${targetName || 'Ally'} receives a ${die} inspiration die!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'bardic_inspiration',
            characterId,
            characterName: bardChar.name,
            targetId,
            targetName: targetName || 'Ally',
            die,
            usesRemaining: uses.current - 1,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // USE_BARDIC_INSPIRATION - Ally uses their inspiration die
    // ========================================================================
    
    case 'USE_BARDIC_INSPIRATION': {
      const { characterId, rollType, originalRoll, inspirationRoll } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const allyChar = updatedPlayerCharacters.get(characterId);
      
      if (!allyChar) return state;
      
      const inspiration = allyChar.bardicInspirationReceived || allyChar.classResources?.bardicInspirationReceived;
      if (!inspiration) return state;
      
      const die = inspiration.die;
      const bardName = inspiration.grantedByName || 'Bard';
      
      // Remove inspiration from ally
      const updatedAlly = { ...allyChar };
      delete updatedAlly.bardicInspirationReceived;
      if (updatedAlly.classResources) {
        delete updatedAlly.classResources.bardicInspirationReceived;
      }
      updatedAlly.updatedAt = Date.now();
      
      updatedPlayerCharacters.set(characterId, updatedAlly);
      
      const newTotal = originalRoll + (inspirationRoll || Math.floor(Math.random() * parseInt(die.substring(1))) + 1);
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: allyChar.name || 'Ally',
          actionName: 'Bardic Inspiration',
          actionIcon: '🎵',
          result: `Used ${die} from ${bardName}! (${originalRoll} + ${inspirationRoll || '?'} = ${newTotal})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'use_bardic_inspiration',
            characterId,
            characterName: allyChar.name,
            rollType,
            originalRoll,
            inspirationRoll,
            die,
            newTotal,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // FONT_OF_INSPIRATION - Convert spell slot to regain 1 Bardic Inspiration
    // ========================================================================
    
    case 'FONT_OF_INSPIRATION': {
      const { characterId, slotLevel } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const level = getBardLevel(bardChar);
      if (level < 5) return state;
      
      // Check if character has the spell slot
      const spellSlots = bardChar.spellSlots || bardChar.spellcasting?.slots || {};
      const slotKey = `level${slotLevel}`;
      const currentSlots = spellSlots[slotKey]?.current ?? spellSlots[slotKey] ?? 0;
      
      if (currentSlots <= 0) return state;
      
      // Deduct slot
      const updatedSpellSlots = {
        ...spellSlots,
        [slotKey]: typeof spellSlots[slotKey] === 'object' 
          ? { ...spellSlots[slotKey], current: currentSlots - 1 }
          : currentSlots - 1
      };
      
      // Add 1 Bardic Inspiration use
      const bardicInspiration = bardChar.bardicInspiration || bardChar.classResources?.bardicInspiration || {};
      const maxUses = getBardicInspirationUses(bardChar);
      const die = getBardicInspirationDie(level);
      const currentUses = bardicInspiration.uses?.current ?? maxUses;
      const newUses = Math.min(maxUses, currentUses + 1);
      
      const updatedBardicInspiration = {
        die,
        uses: { max: maxUses, current: newUses, reset: 'shortRest' }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        spellSlots: updatedSpellSlots,
        bardicInspiration: updatedBardicInspiration,
        spellcasting: {
          ...(bardChar.spellcasting || {}),
          slots: updatedSpellSlots
        },
        classResources: {
          ...(bardChar.classResources || {}),
          bardicInspiration: updatedBardicInspiration
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: bardChar.name || 'Bard',
          actionName: 'Font of Inspiration',
          actionIcon: '🔄',
          result: `Spent ${slotLevel}${getOrdinal(slotLevel)} level slot → Regained 1 Bardic Inspiration! (${newUses}/${maxUses})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'font_of_inspiration',
            characterId,
            characterName: bardChar.name,
            slotLevel,
            newUses,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CUTTING_WORDS - Reaction: subtract from enemy roll (Lore)
    // ========================================================================
    
    case 'CUTTING_WORDS': {
      const { characterId, targetId, targetName, rollType, originalRoll, inspirationRoll } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUseCuttingWords(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      const level = getBardLevel(bardChar);
      const die = getBardicInspirationDie(level);
      
      // Deduct Bardic Inspiration use
      const bardicInspiration = bardChar.bardicInspiration || bardChar.classResources?.bardicInspiration || {};
      const uses = bardicInspiration.uses || { max: getBardicInspirationUses(bardChar), current: getBardicInspirationUses(bardChar) };
      
      const updatedBardicInspiration = {
        die,
        uses: { max: uses.max, current: uses.current - 1, reset: level >= 5 ? 'shortRest' : 'longRest' }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        bardicInspiration: updatedBardicInspiration,
        classResources: {
          ...(bardChar.classResources || {}),
          bardicInspiration: updatedBardicInspiration
        },
        updatedAt: Date.now()
      });
      
      // Roll inspiration die if not provided
      const dieMax = parseInt(die.substring(1));
      const subtraction = inspirationRoll || Math.floor(Math.random() * dieMax) + 1;
      const newTotal = Math.max(0, originalRoll - subtraction);
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          reactionUsed: true,
          cuttingWordsResult: {
            originalRoll,
            subtraction,
            newTotal
          }
        },
        actionResultPopup: {
          actorName: bardChar.name || 'Bard',
          actionName: 'Cutting Words',
          actionIcon: '📜',
          result: `${targetName || 'Enemy'}'s ${rollType || 'roll'}: ${originalRoll} - ${subtraction} = ${newTotal}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'cutting_words',
            characterId,
            characterName: bardChar.name,
            targetId,
            targetName: targetName || 'Enemy',
            rollType,
            originalRoll,
            subtraction,
            newTotal,
            die,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // MANTLE_OF_INSPIRATION - Grant temp HP + movement (Glamour)
    // ========================================================================
    
    case 'MANTLE_OF_INSPIRATION': {
      const { characterId, targetIds, targetNames } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUseMantleOfInspiration(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      const level = getBardLevel(bardChar);
      const die = getBardicInspirationDie(level);
      const chaScore = getTotalAbilityScore(bardChar.abilityScores?.charisma) || 10;
      const chaMod = calculateAbilityModifier(chaScore);
      const maxTargets = Math.max(1, chaMod);
      const tempHP = level * 2;
      
      // Deduct Bardic Inspiration use
      const bardicInspiration = bardChar.bardicInspiration || bardChar.classResources?.bardicInspiration || {};
      const uses = bardicInspiration.uses || { max: getBardicInspirationUses(bardChar), current: getBardicInspirationUses(bardChar) };
      
      const updatedBardicInspiration = {
        die,
        uses: { max: uses.max, current: uses.current - 1, reset: level >= 5 ? 'shortRest' : 'longRest' }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        bardicInspiration: updatedBardicInspiration,
        classResources: {
          ...(bardChar.classResources || {}),
          bardicInspiration: updatedBardicInspiration
        },
        updatedAt: Date.now()
      });
      
      // Apply temp HP to targets (limit to maxTargets)
      const actualTargets = (targetIds || []).slice(0, maxTargets);
      actualTargets.forEach(targetId => {
        const targetChar = updatedPlayerCharacters.get(targetId);
        if (targetChar) {
          updatedPlayerCharacters.set(targetId, {
            ...targetChar,
            temporaryHitPoints: Math.max(targetChar.temporaryHitPoints || 0, tempHP),
            mantleOfInspirationMove: true, // Can move half speed without OA
            updatedAt: Date.now()
          });
        }
      });
      
      const targetsStr = (targetNames || []).slice(0, maxTargets).join(', ') || 'allies';
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: bardChar.name || 'Bard',
          actionName: 'Mantle of Inspiration',
          actionIcon: '👑',
          result: `${targetsStr} gain ${tempHP} temp HP and can move without OA!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'mantle_of_inspiration',
            characterId,
            characterName: bardChar.name,
            targetIds: actualTargets,
            targetNames: (targetNames || []).slice(0, maxTargets),
            tempHP,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // MANTLE_OF_MAJESTY - Cast Command as bonus action (Glamour L6+)
    // ========================================================================
    
    case 'MANTLE_OF_MAJESTY': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUseMantleOfMajesty(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      const glamour = bardChar.glamour || bardChar.classResources?.glamour || {};
      
      const updatedGlamour = {
        ...glamour,
        mantleOfMajesty: { 
          used: true, 
          active: true, 
          reset: 'longRest',
          endRound: (state.rightPanel?.round || 1) + 10 // 1 minute
        }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        glamour: updatedGlamour,
        classResources: {
          ...(bardChar.classResources || {}),
          glamour: updatedGlamour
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
          actorName: bardChar.name || 'Bard',
          actionName: 'Mantle of Majesty',
          actionIcon: '👸',
          result: 'Activated! Can cast Command as bonus action for 1 minute.',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'mantle_of_majesty',
            characterId,
            characterName: bardChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // DANCING_STEPS - Ally moves half speed no OA (Dance)
    // ========================================================================
    
    case 'DANCING_STEPS': {
      const { characterId, targetId, targetName } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUseDancingSteps(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      const dance = bardChar.dance || bardChar.classResources?.dance || {};
      
      const updatedDance = {
        ...dance,
        dancingStepsUsed: true
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        dance: updatedDance,
        classResources: {
          ...(bardChar.classResources || {}),
          dance: updatedDance
        },
        updatedAt: Date.now()
      });
      
      // Grant ally the movement bonus
      const targetChar = updatedPlayerCharacters.get(targetId);
      if (targetChar) {
        updatedPlayerCharacters.set(targetId, {
          ...targetChar,
          dancingStepsMove: true, // Can move half speed without OA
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
          actorName: bardChar.name || 'Bard',
          actionName: 'Dancing Steps',
          actionIcon: '💃',
          result: `${targetName || 'Ally'} can move half speed without opportunity attacks!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'dancing_steps',
            characterId,
            characterName: bardChar.name,
            targetId,
            targetName: targetName || 'Ally',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // LEADING_EVASION - Dodge + ally disengage (Dance L6+)
    // ========================================================================
    
    case 'LEADING_EVASION': {
      const { characterId, targetId, targetName } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUseLeadingEvasion(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      const dance = bardChar.dance || bardChar.classResources?.dance || {};
      
      const updatedDance = {
        ...dance,
        leadingEvasion: { used: true, reset: 'shortRest' }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        dance: updatedDance,
        classResources: {
          ...(bardChar.classResources || {}),
          dance: updatedDance
        },
        updatedAt: Date.now()
      });
      
      // Grant ally Disengage effect
      const targetChar = updatedPlayerCharacters.get(targetId);
      if (targetChar) {
        updatedPlayerCharacters.set(targetId, {
          ...targetChar,
          conditions: [...(targetChar.conditions || []), {
            type: 'disengaged',
            duration: 1,
            source: 'Leading Evasion'
          }],
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          dodgeActive: true // Bard takes Dodge
        },
        actionResultPopup: {
          actorName: bardChar.name || 'Bard',
          actionName: 'Leading Evasion',
          actionIcon: '🩰',
          result: `Dodging! ${targetName || 'Ally'} can Disengage!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'leading_evasion',
            characterId,
            characterName: bardChar.name,
            targetId,
            targetName: targetName || 'Ally',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // COUNTERCHARM - Reaction: reroll charm/fright with advantage
    // ========================================================================
    
    case 'COUNTERCHARM': {
      const { characterId, targetId, targetName, originalRoll, reroll } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUseCountercharm(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      // Roll with advantage (take better of two rolls)
      const roll1 = reroll || Math.floor(Math.random() * 20) + 1;
      const roll2 = Math.floor(Math.random() * 20) + 1;
      const advantageRoll = Math.max(roll1, roll2);
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          reactionUsed: true,
          countercharmResult: {
            originalRoll,
            advantageRoll,
            roll1,
            roll2
          }
        },
        actionResultPopup: {
          actorName: bardChar.name || 'Bard',
          actionName: 'Countercharm',
          actionIcon: '🎼',
          result: `${targetName || 'Ally'} rerolls with Advantage! (${roll1}, ${roll2} → ${advantageRoll})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'countercharm',
            characterId,
            characterName: bardChar.name,
            targetId,
            targetName: targetName || 'Ally',
            originalRoll,
            advantageRoll,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // PEERLESS_SKILL - Add inspiration to own check (Lore L14+)
    // ========================================================================
    
    case 'PEERLESS_SKILL': {
      const { characterId, rollType, originalRoll, inspirationRoll } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUsePeerlessSkill(bardChar);
      if (!check.canUse) return state;
      
      const level = getBardLevel(bardChar);
      const die = getBardicInspirationDie(level);
      
      // Deduct Bardic Inspiration use
      const bardicInspiration = bardChar.bardicInspiration || bardChar.classResources?.bardicInspiration || {};
      const uses = bardicInspiration.uses || { max: getBardicInspirationUses(bardChar), current: getBardicInspirationUses(bardChar) };
      
      const updatedBardicInspiration = {
        die,
        uses: { max: uses.max, current: uses.current - 1, reset: 'shortRest' }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        bardicInspiration: updatedBardicInspiration,
        classResources: {
          ...(bardChar.classResources || {}),
          bardicInspiration: updatedBardicInspiration
        },
        updatedAt: Date.now()
      });
      
      const dieMax = parseInt(die.substring(1));
      const addition = inspirationRoll || Math.floor(Math.random() * dieMax) + 1;
      const newTotal = originalRoll + addition;
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: bardChar.name || 'Bard',
          actionName: 'Peerless Skill',
          actionIcon: '🎓',
          result: `Added ${die} to ${rollType || 'check'}! (${originalRoll} + ${addition} = ${newTotal})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'peerless_skill',
            characterId,
            characterName: bardChar.name,
            rollType,
            originalRoll,
            addition,
            newTotal,
            die,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // BATTLE_MAGIC - Bonus attack after cantrip (Valor L14+)
    // ========================================================================
    
    case 'BATTLE_MAGIC': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUseBattleMagic(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true,
          battleMagicAttackGranted: true // Enable bonus action attack
        },
        actionResultPopup: {
          actorName: bardChar.name || 'Bard',
          actionName: 'Battle Magic',
          actionIcon: '🗡️✨',
          result: 'Make a bonus action weapon attack!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'battle_magic',
            characterId,
            characterName: bardChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // UNBREAKABLE_MAJESTY - Charm immunity (Glamour L14+)
    // ========================================================================
    
    case 'UNBREAKABLE_MAJESTY': {
      const { characterId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      const check = canUseUnbreakableMajesty(bardChar, state.turnState);
      if (!check.canUse) return state;
      
      const glamour = bardChar.glamour || bardChar.classResources?.glamour || {};
      
      const updatedGlamour = {
        ...glamour,
        unbreakableMajesty: { 
          used: true, 
          active: true, 
          reset: 'shortRest',
          endRound: (state.rightPanel?.round || 1) + 10 // 1 minute
        }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        glamour: updatedGlamour,
        classResources: {
          ...(bardChar.classResources || {}),
          glamour: updatedGlamour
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
          actorName: bardChar.name || 'Bard',
          actionName: 'Unbreakable Majesty',
          actionIcon: '💎',
          result: 'Attacks against you have disadvantage for 1 minute!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'unbreakable_majesty',
            characterId,
            characterName: bardChar.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // EXPIRE_BARDIC_INSPIRATION - Remove expired dice (1 hour timeout)
    // ========================================================================
    
    case 'EXPIRE_BARDIC_INSPIRATION': {
      const now = Date.now();
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      let expiredCount = 0;
      
      // Check all characters for expired inspiration
      for (const [charId, charData] of updatedPlayerCharacters) {
        const inspiration = charData.bardicInspirationReceived || charData.classResources?.bardicInspirationReceived;
        if (inspiration && inspiration.expiresAt && inspiration.expiresAt <= now) {
          const updatedChar = { ...charData };
          delete updatedChar.bardicInspirationReceived;
          if (updatedChar.classResources) {
            delete updatedChar.classResources.bardicInspirationReceived;
          }
          updatedChar.updatedAt = Date.now();
          updatedPlayerCharacters.set(charId, updatedChar);
          expiredCount++;
        }
      }
      
      if (expiredCount === 0) return state;
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'expire_bardic_inspiration',
            expiredCount,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // RESTORE_BARD_RESOURCES - Rest restoration
    // ========================================================================
    
    case 'RESTORE_BARD_RESOURCES': {
      const { characterId, restType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const bardChar = updatedPlayerCharacters.get(characterId);
      
      if (!bardChar) return state;
      
      let updates;
      if (restType === 'long') {
        updates = resetBardResourcesOnLongRest(bardChar);
      } else {
        updates = resetBardResourcesOnShortRest(bardChar);
      }
      
      updatedPlayerCharacters.set(characterId, {
        ...bardChar,
        ...updates,
        classResources: {
          ...(bardChar.classResources || {}),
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
