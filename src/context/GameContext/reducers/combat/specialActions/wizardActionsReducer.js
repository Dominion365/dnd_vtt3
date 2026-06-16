/**
 * Wizard Actions Reducer - Handles Wizard combat abilities (XPHB 2024)
 * Part of the specialActionsReducer refactoring
 */

import { 
  getWizardLevel,
  getSubclass,
  canUseArcaneRecovery,
  getArcaneRecoverySlots,
  canUseMemorizeSpell,
  getArcaneWard,
  getArcaneWardMax,
  getWardRechargeAmount,
  canUseProjectedWard,
  getPortentDice,
  rollPortentDice,
  getPortentDiceCount,
  canUseThirdEye,
  canUseOverchannel,
  canUseIllusorySelf,
  canUseMalleableIllusions,
  canUseIllusoryReality,
  checkSignatureSpell,
  resetWizardResourcesOnShortRest,
  resetWizardResourcesOnLongRest
} from '../../../../../utils/wizardUtils.js';

export const wizardActionsReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // ARCANE RECOVERY
    // ========================================================================
    
    case 'ARCANE_RECOVERY': {
      const { characterId, slotsToRecover } = action.payload;
      // slotsToRecover is an object like { level1: 1, level2: 1 } totaling max slots
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const check = canUseArcaneRecovery(wizardChar);
      if (!check.canUse) return state;
      
      // Validate total slots recovered <= maxSlots
      let totalLevels = 0;
      Object.entries(slotsToRecover || {}).forEach(([level, count]) => {
        const lvl = parseInt(level.replace('level', ''));
        if (lvl <= 5) { // Can't recover 6th+ level slots
          totalLevels += lvl * count;
        }
      });
      
      if (totalLevels > check.maxSlots) return state;
      
      // Recover spell slots
      const spellSlots = wizardChar.spellSlots || wizardChar.spellcasting?.slots || {};
      const updatedSpellSlots = { ...spellSlots };
      
      Object.entries(slotsToRecover || {}).forEach(([slotKey, count]) => {
        const lvl = parseInt(slotKey.replace('level', ''));
        if (lvl <= 5 && count > 0) {
          const current = typeof updatedSpellSlots[slotKey] === 'object' 
            ? updatedSpellSlots[slotKey].current 
            : (updatedSpellSlots[slotKey] || 0);
          const max = typeof updatedSpellSlots[slotKey] === 'object' 
            ? updatedSpellSlots[slotKey].max 
            : (updatedSpellSlots[slotKey] || 0);
          
          updatedSpellSlots[slotKey] = typeof updatedSpellSlots[slotKey] === 'object'
            ? { ...updatedSpellSlots[slotKey], current: Math.min(max, current + count) }
            : Math.min(max, current + count);
        }
      });
      
      // Mark Arcane Recovery as used
      const updatedArcaneRecovery = {
        used: true,
        maxSlots: check.maxSlots,
        reset: 'longRest'
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        spellSlots: updatedSpellSlots,
        arcaneRecovery: updatedArcaneRecovery,
        spellcasting: {
          ...(wizardChar.spellcasting || {}),
          slots: updatedSpellSlots
        },
        classResources: {
          ...(wizardChar.classResources || {}),
          arcaneRecovery: updatedArcaneRecovery
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: wizardChar.name || 'Wizard',
          actionName: 'Arcane Recovery',
          actionIcon: '🔮',
          result: `Recovered ${totalLevels} slot levels!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'arcane_recovery',
            characterId,
            characterName: wizardChar.name,
            slotsRecovered: slotsToRecover,
            totalLevels,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // MEMORIZE SPELL (Level 5+)
    // ========================================================================
    
    case 'MEMORIZE_SPELL': {
      const { characterId, oldSpellId, newSpellId, newSpellName } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const check = canUseMemorizeSpell(wizardChar);
      if (!check.canUse) return state;
      
      // Swap prepared spells
      const preparedSpells = [...(wizardChar.spellcasting?.preparedSpells || [])];
      const oldIndex = preparedSpells.findIndex(s => 
        (typeof s === 'string' ? s : s.id) === oldSpellId
      );
      
      if (oldIndex >= 0) {
        preparedSpells[oldIndex] = newSpellId;
      }
      
      // Mark Memorize Spell as used
      const updatedMemorizeSpell = {
        used: true,
        reset: 'shortRest'
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        memorizeSpell: updatedMemorizeSpell,
        spellcasting: {
          ...(wizardChar.spellcasting || {}),
          preparedSpells
        },
        classResources: {
          ...(wizardChar.classResources || {}),
          memorizeSpell: updatedMemorizeSpell
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        actionResultPopup: {
          actorName: wizardChar.name || 'Wizard',
          actionName: 'Memorize Spell',
          actionIcon: '📖',
          result: `Swapped to ${newSpellName || newSpellId}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'memorize_spell',
            characterId,
            characterName: wizardChar.name,
            oldSpellId,
            newSpellId,
            timestamp: Date.now()
          }
        ]
      };
    }
    
    // ========================================================================
    // ARCANE WARD (Abjurer) - Recharge on Abjuration cast
    // ========================================================================
    
    case 'RECHARGE_ARCANE_WARD': {
      const { characterId, spellLevel, spellSchool } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const subclass = getSubclass(wizardChar);
      if (subclass !== 'abjurer') return state;
      
      // Only recharge on abjuration spells
      if ((spellSchool || '').toLowerCase() !== 'abjuration') return state;
      
      const currentWard = getArcaneWard(wizardChar);
      const rechargeAmount = getWardRechargeAmount(spellLevel);
      const newWardHP = Math.min(currentWard.max, currentWard.current + rechargeAmount);
      
      const updatedArcaneWard = {
        max: currentWard.max,
        current: newWardHP
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        arcaneWard: updatedArcaneWard,
        classResources: {
          ...(wizardChar.classResources || {}),
          arcaneWard: updatedArcaneWard
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'recharge_arcane_ward',
            characterId,
            characterName: wizardChar.name,
            amountRecharged: rechargeAmount,
            newWardHP,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // PROJECTED WARD (Abjurer L6+) - Protect ally
    // ========================================================================
    
    case 'PROJECTED_WARD': {
      const { characterId, targetId, damageAmount } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const check = canUseProjectedWard(wizardChar, state.turnState || {});
      if (!check.canUse) return state;
      
      const currentWard = getArcaneWard(wizardChar);
      const damageAbsorbed = Math.min(currentWard.current, damageAmount);
      const newWardHP = currentWard.current - damageAbsorbed;
      const remainingDamage = damageAmount - damageAbsorbed;
      
      const updatedArcaneWard = {
        max: currentWard.max,
        current: newWardHP
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        arcaneWard: updatedArcaneWard,
        classResources: {
          ...(wizardChar.classResources || {}),
          arcaneWard: updatedArcaneWard
        },
        updatedAt: Date.now()
      });
      
      // Get target name
      const target = updatedPlayerCharacters.get(targetId) || 
        state.characters?.find(c => c.id === targetId);
      const targetName = target?.name || 'Ally';
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          reactionUsed: true
        },
        actionResultPopup: {
          actorName: wizardChar.name || 'Wizard',
          actionName: 'Projected Ward',
          actionIcon: '🔰',
          result: `Protected ${targetName}! Absorbed ${damageAbsorbed} damage!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'projected_ward',
            characterId,
            characterName: wizardChar.name,
            targetId,
            targetName,
            damageAbsorbed,
            remainingDamage,
            wardRemaining: newWardHP,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // USE PORTENT (Diviner)
    // ========================================================================
    
    case 'USE_PORTENT': {
      const { characterId, portentIndex, portentValue, targetId, rollType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const subclass = getSubclass(wizardChar);
      if (subclass !== 'diviner') return state;
      
      const currentPortentDice = getPortentDice(wizardChar);
      if (portentIndex >= currentPortentDice.length) return state;
      
      // Remove used portent die
      const newPortentDice = [...currentPortentDice];
      newPortentDice.splice(portentIndex, 1);
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        portentDice: newPortentDice,
        classResources: {
          ...(wizardChar.classResources || {}),
          portentDice: newPortentDice
        },
        updatedAt: Date.now()
      });
      
      // Get target name if applicable
      const target = targetId ? (
        updatedPlayerCharacters.get(targetId) || 
        state.characters?.find(c => c.id === targetId)
      ) : null;
      const targetName = target?.name || 'target';
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        // Store the portent result for the roll system to use
        turnState: {
          ...state.turnState,
          activePortent: {
            value: portentValue,
            usedBy: characterId,
            forTarget: targetId,
            rollType
          }
        },
        actionResultPopup: {
          actorName: wizardChar.name || 'Wizard',
          actionName: 'Portent',
          actionIcon: '👁️',
          result: `Replaced ${rollType || 'roll'} with ${portentValue}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'use_portent',
            characterId,
            characterName: wizardChar.name,
            portentValue,
            targetId,
            targetName: targetId ? targetName : null,
            rollType,
            portentDiceRemaining: newPortentDice.length,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ACTIVATE THIRD EYE (Diviner L10+)
    // ========================================================================
    
    case 'ACTIVATE_THIRD_EYE': {
      const { characterId, eyeType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const check = canUseThirdEye(wizardChar);
      if (!check.canUse) return state;
      
      const validTypes = ['darkvision', 'seeinvisible', 'detectevil'];
      if (!validTypes.includes(eyeType)) return state;
      
      const updatedThirdEye = {
        active: true,
        type: eyeType
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        thirdEye: updatedThirdEye,
        classResources: {
          ...(wizardChar.classResources || {}),
          thirdEye: updatedThirdEye
        },
        updatedAt: Date.now()
      });
      
      const eyeNames = {
        darkvision: 'Darkvision',
        seeinvisible: 'See Invisible',
        detectevil: 'Detect Evil'
      };
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: wizardChar.name || 'Wizard',
          actionName: 'The Third Eye',
          actionIcon: '👁️‍🗨️',
          result: `Activated ${eyeNames[eyeType]}!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'activate_third_eye',
            characterId,
            characterName: wizardChar.name,
            eyeType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // SCULPT SPELLS (Evoker) - Mark allies safe from AoE
    // ========================================================================
    
    case 'SCULPT_SPELLS': {
      const { characterId, protectedIds, spellName, spellLevel } = action.payload;
      
      const wizardChar = state.playerCharacters?.get(characterId);
      if (!wizardChar) return state;
      
      const subclass = getSubclass(wizardChar);
      if (subclass !== 'evoker') return state;
      
      // 1 + spell level creatures can be protected
      const maxProtected = 1 + (spellLevel || 0);
      const actualProtected = (protectedIds || []).slice(0, maxProtected);
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          sculptedSpellTargets: actualProtected // These creatures auto-succeed and take no damage
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'sculpt_spells',
            characterId,
            characterName: wizardChar.name,
            protectedIds: actualProtected,
            spellName,
            maxProtected,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // OVERCHANNEL (Evoker L14+)
    // ========================================================================
    
    case 'OVERCHANNEL': {
      const { characterId, spellName, spellLevel } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const check = canUseOverchannel(wizardChar);
      if (!check.canUse) return state;
      
      // Can only overchannel L5 or lower
      if (spellLevel > 5) return state;
      
      const overchannel = wizardChar.overchannel || wizardChar.classResources?.overchannel || {};
      const useCount = (overchannel.useCount || 0) + 1;
      
      // Calculate self-damage (2d12 per previous use, rolled)
      let selfDamage = 0;
      if (useCount > 1) {
        // Roll 2d12 per previous use
        for (let i = 0; i < (useCount - 1) * 2; i++) {
          selfDamage += Math.floor(Math.random() * 12) + 1;
        }
        
        // Apply damage to wizard
        const newHP = Math.max(0, (wizardChar.hitPoints?.current || 0) - selfDamage);
        wizardChar.hitPoints = {
          ...wizardChar.hitPoints,
          current: newHP
        };
      }
      
      const updatedOverchannel = {
        useCount,
        reset: 'longRest'
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        overchannel: updatedOverchannel,
        classResources: {
          ...(wizardChar.classResources || {}),
          overchannel: updatedOverchannel
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          overchannelActive: true // Spell damage will be maximized
        },
        actionResultPopup: {
          actorName: wizardChar.name || 'Wizard',
          actionName: 'Overchannel',
          actionIcon: '💥',
          result: selfDamage > 0 
            ? `Maximum damage! (Took ${selfDamage} necrotic damage)`
            : 'Maximum damage!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'overchannel',
            characterId,
            characterName: wizardChar.name,
            spellName,
            spellLevel,
            useCount,
            selfDamage,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ILLUSORY SELF (Illusionist L10+)
    // ========================================================================
    
    case 'ILLUSORY_SELF': {
      const { characterId, attackerId, attackRoll } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const check = canUseIllusorySelf(wizardChar, state.turnState || {});
      if (!check.canUse) return state;
      
      const updatedIllusorySelf = {
        used: true,
        reset: 'shortRest'
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        illusorySelf: updatedIllusorySelf,
        classResources: {
          ...(wizardChar.classResources || {}),
          illusorySelf: updatedIllusorySelf
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        turnState: {
          ...state.turnState,
          reactionUsed: true,
          illusorySelfActive: true // Attack automatically misses
        },
        actionResultPopup: {
          actorName: wizardChar.name || 'Wizard',
          actionName: 'Illusory Self',
          actionIcon: '👤',
          result: 'Attack misses! Illusion shatters!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'illusory_self',
            characterId,
            characterName: wizardChar.name,
            attackerId,
            attackRoll,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // MALLEABLE ILLUSIONS (Illusionist L6+)
    // ========================================================================
    
    case 'MALLEABLE_ILLUSIONS': {
      const { characterId, illusionId, newDescription } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const check = canUseMalleableIllusions(wizardChar);
      if (!check.canUse) return state;
      
      // Update the illusion
      const activeIllusions = [...(wizardChar.activeIllusions || wizardChar.classResources?.activeIllusions || [])];
      const illusionIndex = activeIllusions.findIndex(i => i.id === illusionId);
      
      if (illusionIndex >= 0) {
        activeIllusions[illusionIndex] = {
          ...activeIllusions[illusionIndex],
          description: newDescription,
          modifiedAt: Date.now()
        };
      }
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        activeIllusions,
        classResources: {
          ...(wizardChar.classResources || {}),
          activeIllusions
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
          actorName: wizardChar.name || 'Wizard',
          actionName: 'Malleable Illusions',
          actionIcon: '🔄',
          result: 'Illusion modified!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'malleable_illusions',
            characterId,
            characterName: wizardChar.name,
            illusionId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ILLUSORY REALITY (Illusionist L14+)
    // ========================================================================
    
    case 'ILLUSORY_REALITY': {
      const { characterId, illusionId, objectDescription } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const check = canUseIllusoryReality(wizardChar);
      if (!check.canUse) return state;
      
      // Mark an object in the illusion as real
      const activeIllusions = [...(wizardChar.activeIllusions || wizardChar.classResources?.activeIllusions || [])];
      const illusionIndex = activeIllusions.findIndex(i => i.id === illusionId);
      
      if (illusionIndex >= 0) {
        activeIllusions[illusionIndex] = {
          ...activeIllusions[illusionIndex],
          realObject: {
            description: objectDescription,
            madeRealAt: Date.now(),
            duration: 10 // 1 minute = 10 rounds
          }
        };
      }
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        activeIllusions,
        classResources: {
          ...(wizardChar.classResources || {}),
          activeIllusions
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
          actorName: wizardChar.name || 'Wizard',
          actionName: 'Illusory Reality',
          actionIcon: '✨',
          result: `${objectDescription} is now REAL for 1 minute!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'illusory_reality',
            characterId,
            characterName: wizardChar.name,
            objectDescription,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // USE SIGNATURE SPELL (Level 20) - Cast L3 spell free 1/SR
    // ========================================================================
    
    case 'USE_SIGNATURE_SPELL': {
      const { characterId, spellIndex, spellId } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const level = getWizardLevel(wizardChar);
      if (level < 20) return state;
      
      const check = checkSignatureSpell(wizardChar, spellId);
      if (!check.isSignature || !check.canCastFree) return state;
      
      // Mark signature spell as used
      const signatureSpells = wizardChar.signatureSpells || wizardChar.classResources?.signatureSpells || {};
      const spellKey = spellIndex === 0 ? 'spell1' : 'spell2';
      
      const updatedSignatureSpells = {
        ...signatureSpells,
        [spellKey]: {
          ...signatureSpells[spellKey],
          used: true
        }
      };
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        signatureSpells: updatedSignatureSpells,
        classResources: {
          ...(wizardChar.classResources || {}),
          signatureSpells: updatedSignatureSpells
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPlayerCharacters,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'use_signature_spell',
            characterId,
            characterName: wizardChar.name,
            spellId,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // RESTORE WIZARD RESOURCES (On Rest)
    // ========================================================================
    
    case 'RESTORE_WIZARD_RESOURCES': {
      const { characterId, restType } = action.payload;
      
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const wizardChar = updatedPlayerCharacters.get(characterId);
      
      if (!wizardChar) return state;
      
      const level = getWizardLevel(wizardChar);
      if (level < 1) return state;
      
      let updates = {};
      
      if (restType === 'short') {
        updates = resetWizardResourcesOnShortRest(wizardChar);
      } else if (restType === 'long') {
        updates = resetWizardResourcesOnLongRest(wizardChar);
      }
      
      updatedPlayerCharacters.set(characterId, {
        ...wizardChar,
        ...updates,
        classResources: {
          ...(wizardChar.classResources || {}),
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

export default wizardActionsReducer;
