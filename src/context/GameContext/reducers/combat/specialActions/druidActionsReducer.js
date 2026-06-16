/**
 * Druid Actions Reducer
 * Handles Druid-specific actions beyond basic Wild Shape
 * Basic Wild Shape (ENTER/EXIT/RESTORE) handled in shapeshiftReducer.js
 */

import { 
  getDruidLevel, 
  getSubclass, 
  getDruidSaveDC,
  getWildShapeTempHP,
  getMoonHealAmount,
  getNaturalRecoverySlots,
  getStarryFormEffect,
  STARRY_CONSTELLATIONS
} from '../../../../../utils/druidUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../../../../models/PlayerCharacter.js';

export const druidActionsReducer = (state, action) => {
  switch (action.type) {
    
    // ========================================================================
    // WILD RESURGENCE (Level 5+)
    // ========================================================================
    
    case 'WILD_RESURGENCE': {
      // Expend a spell slot to regain 1 Wild Shape use
      const { characterId, slotLevel } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      
      const level = getDruidLevel(druid);
      if (level < 5) return state;
      
      // Check if already used this long rest
      if (druid.wildResurgence?.usedThisLongRest) return state;
      
      // Deduct spell slot
      const spellSlots = druid.spellcasting?.spellSlots || druid.spellSlots;
      if (!spellSlots) return state;
      
      const slotKey = `level${slotLevel}` || Object.keys(spellSlots).find(key => {
        const slot = spellSlots[key];
        return (slot.current || slot.remaining || 0) > 0;
      });
      
      if (!slotKey) return state;
      
      const currentSlot = spellSlots[slotKey];
      if ((currentSlot.current || currentSlot.remaining || 0) <= 0) return state;
      
      // Update Wild Shape uses
      const updatedFeatures = druid.features?.map(f => {
        if (f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape') {
          return {
            ...f,
            uses: { ...f.uses, current: (f.uses.current || 0) + 1 }
          };
        }
        return f;
      });
      
      // Update spell slots
      const updatedSpellSlots = {
        ...spellSlots,
        [slotKey]: {
          ...currentSlot,
          current: (currentSlot.current || currentSlot.remaining || 0) - 1,
          remaining: (currentSlot.remaining || currentSlot.current || 0) - 1
        }
      };
      
      updatedPCs.set(characterId, {
        ...druid,
        features: updatedFeatures,
        spellcasting: {
          ...druid.spellcasting,
          spellSlots: updatedSpellSlots
        },
        spellSlots: updatedSpellSlots,
        wildResurgence: { usedThisLongRest: true },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Wild Resurgence',
          actionIcon: '🔄',
          result: `Expended level ${slotLevel || 1} slot to regain 1 Wild Shape use!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'wild_resurgence',
            characterId,
            characterName: druid.name,
            slotLevel: slotLevel || 1,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // STARRY FORM (Circle of Stars)
    // ========================================================================
    
    case 'ACTIVATE_STARRY_FORM': {
      // Enter Starry Form (uses Wild Shape OR spell slot)
      const { characterId, constellation, useWildShape } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'stars') return state;
      
      const constellationData = STARRY_CONSTELLATIONS[constellation];
      if (!constellationData) return state;
      
      let updatedDruid = { ...druid };
      
      // Deduct resource (Wild Shape use or spell slot)
      if (useWildShape) {
        const updatedFeatures = druid.features?.map(f => {
          if (f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape') {
            return {
              ...f,
              uses: { ...f.uses, current: Math.max(0, (f.uses.current || 0) - 1) }
            };
          }
          return f;
        });
        updatedDruid.features = updatedFeatures;
      } else {
        // Deduct lowest available spell slot
        const spellSlots = druid.spellcasting?.spellSlots || druid.spellSlots;
        if (spellSlots) {
          const slotKey = Object.keys(spellSlots).find(key => {
            const slot = spellSlots[key];
            return (slot.current || slot.remaining || 0) > 0;
          });
          
          if (slotKey) {
            const currentSlot = spellSlots[slotKey];
            const updatedSpellSlots = {
              ...spellSlots,
              [slotKey]: {
                ...currentSlot,
                current: (currentSlot.current || currentSlot.remaining || 0) - 1,
                remaining: (currentSlot.remaining || currentSlot.current || 0) - 1
              }
            };
            updatedDruid.spellcasting = { ...druid.spellcasting, spellSlots: updatedSpellSlots };
            updatedDruid.spellSlots = updatedSpellSlots;
          }
        }
      }
      
      // Set Starry Form state
      updatedDruid.starryForm = {
        active: true,
        constellation,
        startRound: state.rightPanel?.round || 1,
        endRound: (state.rightPanel?.round || 1) + 100, // 10 minutes = ~100 rounds
        novaUsed: false
      };
      
      updatedDruid.updatedAt = Date.now();
      updatedPCs.set(characterId, updatedDruid);
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Starry Form',
          actionIcon: constellationData.icon,
          result: `Assumed ${constellationData.name} constellation!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'starry_form_activate',
            characterId,
            characterName: druid.name,
            constellation,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'CHANGE_CONSTELLATION': {
      // Switch Starry Form constellation (bonus action)
      const { characterId, newConstellation } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid || !druid.starryForm?.active) return state;
      
      const constellationData = STARRY_CONSTELLATIONS[newConstellation];
      if (!constellationData) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        starryForm: {
          ...druid.starryForm,
          constellation: newConstellation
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
          actorName: druid.name || 'Druid',
          actionName: 'Change Constellation',
          actionIcon: constellationData.icon,
          result: `Shifted to ${constellationData.name}!`,
          isSuccess: true,
          timestamp: Date.now()
        }
      };
    }
    
    case 'END_STARRY_FORM': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        starryForm: {
          active: false,
          constellation: null,
          startRound: null,
          endRound: null
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Starry Form Ends',
          actionIcon: '⭐',
          result: 'Returned to normal form.',
          isSuccess: true,
          timestamp: Date.now()
        }
      };
    }
    
    case 'ARCHER_ATTACK': {
      // Starry Form Archer bonus action attack
      const { characterId, targetId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid || druid.starryForm?.constellation !== 'archer') return state;
      
      const level = getDruidLevel(druid);
      const wisScore = getTotalAbilityScore(druid.abilityScores?.wisdom) || 10;
      const wisMod = calculateAbilityModifier(wisScore);
      const profBonus = calculateProficiencyBonus(level);
      const isUpgraded = level >= 10;
      
      // Roll attack
      const attackRoll = Math.floor(Math.random() * 20) + 1;
      const attackTotal = attackRoll + wisMod + profBonus;
      
      // Roll damage
      const damageRoll = Math.floor(Math.random() * 8) + 1;
      const damageTotal = damageRoll + wisMod + (isUpgraded ? profBonus : 0);
      
      // Find target
      let target = state.characters?.find(c => c.id === targetId);
      if (!target) {
        target = state.playerCharacters?.get(targetId);
      }
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Archer Attack',
          actionIcon: '🏹',
          result: `Attack: ${attackRoll} + ${wisMod + profBonus} = ${attackTotal}\nDamage: ${damageTotal} radiant`,
          isSuccess: attackRoll !== 1,
          rollDetails: { attackRoll, damageRoll, attackTotal, damageTotal },
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'archer_attack',
            characterId,
            characterName: druid.name,
            targetId,
            targetName: target?.name || 'Target',
            attackRoll,
            attackTotal,
            damageTotal,
            damageType: 'radiant',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'COSMIC_OMEN': {
      // Apply Cosmic Omen bonus/penalty to a d20 roll
      const { characterId, targetRoll, applyTo } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid || !druid.cosmicOmen?.available) return state;
      
      const omenType = druid.cosmicOmen.type; // 'weal' or 'woe'
      const omenRoll = Math.floor(Math.random() * 6) + 1;
      const modifier = omenType === 'weal' ? omenRoll : -omenRoll;
      
      updatedPCs.set(characterId, {
        ...druid,
        cosmicOmen: {
          ...druid.cosmicOmen,
          available: false
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Cosmic Omen',
          actionIcon: omenType === 'weal' ? '☀️' : '🌙',
          result: `${omenType === 'weal' ? 'Weal' : 'Woe'}: ${modifier > 0 ? '+' : ''}${modifier} to the roll!`,
          isSuccess: true,
          rollDetails: { omenRoll, modifier, omenType },
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'cosmic_omen',
            characterId,
            characterName: druid.name,
            omenType,
            omenRoll,
            modifier,
            applyTo,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'FULL_OF_STARS_NOVA': {
      // Stars L14: 30ft blinding nova
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid || !druid.starryForm?.active) return state;
      if (druid.starryForm.novaUsed) return state;
      
      const saveDC = getDruidSaveDC(druid);
      
      updatedPCs.set(characterId, {
        ...druid,
        starryForm: {
          ...druid.starryForm,
          novaUsed: true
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
          actorName: druid.name || 'Druid',
          actionName: 'Full of Stars Nova',
          actionIcon: '💫',
          result: `30ft nova! CON save DC ${saveDC} or blinded until end of next turn!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'full_of_stars_nova',
            characterId,
            characterName: druid.name,
            saveDC,
            radius: 30,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CIRCLE OF THE MOON
    // ========================================================================
    
    case 'MOON_HEAL_IN_FORM': {
      // Moon Druid: Heal while in Wild Shape
      const { characterId, slotLevel } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid || !druid.wildShapeActive) return state;
      if (getSubclass(druid) !== 'moon') return state;
      
      // Deduct spell slot
      const spellSlots = druid.spellcasting?.spellSlots || druid.spellSlots;
      if (!spellSlots) return state;
      
      const slotKey = `level${slotLevel}`;
      const currentSlot = spellSlots[slotKey];
      if (!currentSlot || (currentSlot.current || currentSlot.remaining || 0) <= 0) return state;
      
      // Roll healing: 1d8 per slot level
      let healTotal = 0;
      const healRolls = [];
      for (let i = 0; i < slotLevel; i++) {
        const roll = Math.floor(Math.random() * 8) + 1;
        healRolls.push(roll);
        healTotal += roll;
      }
      
      // Apply healing
      const newHP = Math.min(
        druid.hitPoints.max,
        (druid.hitPoints.current || 0) + healTotal
      );
      
      // Update spell slots
      const updatedSpellSlots = {
        ...spellSlots,
        [slotKey]: {
          ...currentSlot,
          current: (currentSlot.current || currentSlot.remaining || 0) - 1,
          remaining: (currentSlot.remaining || currentSlot.current || 0) - 1
        }
      };
      
      updatedPCs.set(characterId, {
        ...druid,
        hitPoints: {
          ...druid.hitPoints,
          current: newHP
        },
        spellcasting: {
          ...druid.spellcasting,
          spellSlots: updatedSpellSlots
        },
        spellSlots: updatedSpellSlots,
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
          actorName: druid.name || 'Druid',
          actionName: 'Combat Wild Shape Heal',
          actionIcon: '🌙',
          result: `Healed ${healTotal} HP! (${healRolls.join(' + ')})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'moon_heal',
            characterId,
            characterName: druid.name,
            slotLevel,
            healTotal,
            healRolls,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'MOONLIGHT_STEP': {
      // Moon L10: Teleport 30ft in dim light/darkness
      const { characterId, targetX, targetY } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (druid.moon?.moonlightStep?.used) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        gridX: targetX,
        gridY: targetY,
        moon: {
          ...druid.moon,
          moonlightStep: { used: true }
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
          actorName: druid.name || 'Druid',
          actionName: 'Moonlight Step',
          actionIcon: '🌕',
          result: 'Teleported through moonlight!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'moonlight_step',
            characterId,
            characterName: druid.name,
            targetX,
            targetY,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CIRCLE OF THE LAND
    // ========================================================================
    
    case 'NATURAL_RECOVERY': {
      // Land Druid: Regain spell slots during short rest
      const { characterId, slotsToRecover } = action.payload;
      // slotsToRecover: array like [{ level: 1, count: 2 }, { level: 2, count: 1 }]
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'land') return state;
      if (druid.land?.naturalRecovery?.used) return state;
      
      const level = getDruidLevel(druid);
      const maxSlotLevels = getNaturalRecoverySlots(level);
      
      // Validate total slot levels
      let totalLevels = 0;
      slotsToRecover.forEach(s => {
        totalLevels += s.level * s.count;
      });
      
      if (totalLevels > maxSlotLevels) return state;
      
      // Recover slots
      const spellSlots = { ...(druid.spellcasting?.spellSlots || druid.spellSlots) };
      slotsToRecover.forEach(({ level: slotLevel, count }) => {
        const slotKey = `level${slotLevel}`;
        if (spellSlots[slotKey]) {
          const slot = spellSlots[slotKey];
          const newCurrent = Math.min(
            slot.max || 0,
            (slot.current || slot.remaining || 0) + count
          );
          spellSlots[slotKey] = {
            ...slot,
            current: newCurrent,
            remaining: newCurrent
          };
        }
      });
      
      updatedPCs.set(characterId, {
        ...druid,
        spellcasting: {
          ...druid.spellcasting,
          spellSlots
        },
        spellSlots,
        land: {
          ...druid.land,
          naturalRecovery: { used: true }
        },
        updatedAt: Date.now()
      });
      
      const recoveryDescription = slotsToRecover
        .map(s => `${s.count}x level ${s.level}`)
        .join(', ');
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Natural Recovery',
          actionIcon: '🌿',
          result: `Recovered spell slots: ${recoveryDescription}`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'natural_recovery',
            characterId,
            characterName: druid.name,
            slotsRecovered: slotsToRecover,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'NATURES_SANCTUARY': {
      // Land L10: Charm fey and elementals within 60ft
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      
      const saveDC = getDruidSaveDC(druid);
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          actionUsed: true
        },
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: "Nature's Sanctuary",
          actionIcon: '🌿',
          result: `Fey and elementals within 60ft must make WIS save DC ${saveDC} or be charmed for 1 minute!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'natures_sanctuary',
            characterId,
            characterName: druid.name,
            saveDC,
            radius: 60,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // CIRCLE OF THE SEA
    // ========================================================================
    
    case 'WRATH_OF_THE_SEA': {
      // Sea L3: Bonus action damage and push
      const { characterId, targetId, damageType } = action.payload;
      // damageType: 'cold' or 'lightning'
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'sea') return state;
      
      const wisScore = getTotalAbilityScore(druid.abilityScores?.wisdom) || 10;
      const wisMod = calculateAbilityModifier(wisScore);
      
      // Roll damage: 1d6 + WIS
      const damageRoll = Math.floor(Math.random() * 6) + 1;
      const damageTotal = damageRoll + wisMod;
      
      let target = state.characters?.find(c => c.id === targetId);
      if (!target) {
        target = state.playerCharacters?.get(targetId);
      }
      
      return {
        ...state,
        turnState: {
          ...state.turnState,
          bonusActionUsed: true
        },
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Wrath of the Sea',
          actionIcon: '🌊',
          result: `${damageTotal} ${damageType} damage and pushed 15ft!`,
          isSuccess: true,
          rollDetails: { damageRoll, damageTotal, damageType },
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'wrath_of_the_sea',
            characterId,
            characterName: druid.name,
            targetId,
            targetName: target?.name || 'Target',
            damageTotal,
            damageType,
            pushDistance: 15,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // PRIMAL STRIKE (Level 5+) - Wild Shape attacks count as magical
    // ========================================================================
    
    case 'APPLY_PRIMAL_STRIKE': {
      // This is a passive - Wild Shape attacks become magical at level 5+
      // This action is called to track/toggle the state
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      
      const level = getDruidLevel(druid);
      if (level < 5) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        primalStrike: {
          active: true,
          magicalAttacks: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // LAND'S AID (Circle of the Land) - Heal in Plant Growth area
    // ========================================================================
    
    case 'LANDS_AID': {
      // Land L3: When casting Plant Growth, heal 2d6 to allies in area
      const { characterId, targetIds } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'land') return state;
      
      const level = getDruidLevel(druid);
      if (level < 3) return state;
      
      // Roll 2d6 healing
      const healRoll1 = Math.floor(Math.random() * 6) + 1;
      const healRoll2 = Math.floor(Math.random() * 6) + 1;
      const healAmount = healRoll1 + healRoll2;
      
      // Apply healing to all targets
      const healedTargets = [];
      targetIds.forEach(targetId => {
        const targetPC = updatedPCs.get(targetId);
        if (targetPC) {
          const currentHp = targetPC.hitPoints?.current ?? targetPC.hp ?? 0;
          const maxHp = targetPC.hitPoints?.max ?? targetPC.maxHp ?? 1;
          const newHp = Math.min(maxHp, currentHp + healAmount);
          
          updatedPCs.set(targetId, {
            ...targetPC,
            hitPoints: targetPC.hitPoints ? { ...targetPC.hitPoints, current: newHp } : undefined,
            hp: targetPC.hp !== undefined ? newHp : undefined,
            updatedAt: Date.now()
          });
          
          healedTargets.push(targetPC.name || 'Ally');
        }
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: "Land's Aid",
          actionIcon: '🌿',
          result: `Healed ${healedTargets.join(', ')} for ${healAmount} HP! (${healRoll1}+${healRoll2})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'lands_aid',
            characterId,
            characterName: druid.name,
            healAmount,
            healedTargets,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // IMPROVED CIRCLE FORMS (Circle of the Moon L6) - Higher CR beasts
    // ========================================================================
    
    case 'SET_IMPROVED_CIRCLE_FORMS': {
      // Moon L6: Track that improved forms are available
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'moon') return state;
      
      const level = getDruidLevel(druid);
      if (level < 6) return state;
      
      // Calculate max CR for Wild Shape
      // Moon Druid: CR = level / 3 (rounded down)
      const maxCR = Math.floor(level / 3);
      
      updatedPCs.set(characterId, {
        ...druid,
        improvedCircleForms: {
          active: true,
          maxCR,
          level
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // TWINKLING CONSTELLATIONS (Circle of Stars L10) - Free constellation change
    // ========================================================================
    
    case 'TWINKLING_CONSTELLATIONS': {
      // Stars L10: Free action to change constellation form
      const { characterId, newConstellation } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid || !druid.starryForm?.active) return state;
      if (getSubclass(druid) !== 'stars') return state;
      
      const level = getDruidLevel(druid);
      if (level < 10) return state;
      
      const constellationData = STARRY_CONSTELLATIONS[newConstellation];
      if (!constellationData) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        starryForm: {
          ...druid.starryForm,
          constellation: newConstellation
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        // Note: At L10, this doesn't cost a bonus action
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Twinkling Constellations',
          actionIcon: constellationData.icon,
          result: `Shifted to ${constellationData.name} (free action)!`,
          isSuccess: true,
          timestamp: Date.now()
        }
      };
    }
    
    // ========================================================================
    // AQUATIC AFFINITY (Circle of the Sea L6) - Swim speed, water breathing
    // ========================================================================
    
    case 'AQUATIC_AFFINITY': {
      // Sea L6: Grant swim speed and water breathing
      const { characterId, targetIds } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'sea') return state;
      
      const level = getDruidLevel(druid);
      if (level < 6) return state;
      
      // Apply to druid and allies
      const affectedTargets = [];
      [characterId, ...targetIds].forEach(targetId => {
        const targetPC = updatedPCs.get(targetId);
        if (targetPC) {
          const walkSpeed = typeof targetPC.speed === 'object' 
            ? (targetPC.speed.walk || 30) 
            : (targetPC.speed || 30);
          
          updatedPCs.set(targetId, {
            ...targetPC,
            speed: {
              ...(typeof targetPC.speed === 'object' ? targetPC.speed : { walk: targetPC.speed || 30 }),
              swim: walkSpeed
            },
            aquaticAffinity: {
              active: true,
              waterBreathing: true,
              swimSpeed: walkSpeed
            },
            updatedAt: Date.now()
          });
          
          affectedTargets.push(targetPC.name || 'Ally');
        }
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Aquatic Affinity',
          actionIcon: '🌊',
          result: `${affectedTargets.join(', ')} gained swim speed and water breathing!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'aquatic_affinity',
            characterId,
            characterName: druid.name,
            affectedTargets,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ELEMENTAL WILD SHAPE (Level 10+) - Transform into elementals
    // ========================================================================
    
    case 'ELEMENTAL_WILD_SHAPE': {
      // L10: Use 2 Wild Shape uses to become an elemental
      const { characterId, elementalType } = action.payload;
      // elementalType: 'air' | 'earth' | 'fire' | 'water'
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      
      const level = getDruidLevel(druid);
      if (level < 10) return state;
      
      // Check Wild Shape uses (costs 2)
      const wildShapeFeature = druid.features?.find(f => 
        f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape'
      );
      
      if (!wildShapeFeature?.uses || wildShapeFeature.uses.current < 2) {
        return state;
      }
      
      // Spend 2 Wild Shape uses
      const updatedFeatures = druid.features.map(f => {
        if (f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape') {
          return {
            ...f,
            uses: { ...f.uses, current: f.uses.current - 2 }
          };
        }
        return f;
      });
      
      // Elemental stats (simplified)
      const elementalStats = {
        air: { hp: 90, ac: 15, speed: { walk: 0, fly: 90 }, icon: '💨' },
        earth: { hp: 126, ac: 17, speed: { walk: 30, burrow: 30 }, icon: '🪨' },
        fire: { hp: 102, ac: 13, speed: { walk: 50 }, icon: '🔥' },
        water: { hp: 114, ac: 14, speed: { walk: 30, swim: 90 }, icon: '💧' }
      };
      
      const stats = elementalStats[elementalType] || elementalStats.earth;
      
      updatedPCs.set(characterId, {
        ...druid,
        features: updatedFeatures,
        wildShapeActive: true,
        elementalForm: {
          active: true,
          type: elementalType,
          tempHP: stats.hp,
          ac: stats.ac,
          speed: stats.speed
        },
        // Store original form
        originalForm: {
          hitPoints: druid.hitPoints,
          ac: druid.ac,
          speed: druid.speed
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
          actorName: druid.name || 'Druid',
          actionName: 'Elemental Wild Shape',
          actionIcon: stats.icon,
          result: `Transformed into ${elementalType} elemental! (${stats.hp} HP, AC ${stats.ac})`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'elemental_wild_shape',
            characterId,
            characterName: druid.name,
            elementalType,
            stats,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    case 'EXIT_ELEMENTAL_FORM': {
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid || !druid.elementalForm?.active) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        wildShapeActive: false,
        elementalForm: { active: false },
        hitPoints: druid.originalForm?.hitPoints || druid.hitPoints,
        ac: druid.originalForm?.ac || druid.ac,
        speed: druid.originalForm?.speed || druid.speed,
        originalForm: null,
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Exit Elemental Form',
          actionIcon: '🧑',
          result: 'Returned to normal form.',
          isSuccess: true,
          timestamp: Date.now()
        }
      };
    }
    
    // ========================================================================
    // STAR FLARE (Circle of Stars L14) - Teleport ally when damaged
    // ========================================================================
    
    case 'STAR_FLARE': {
      // Reaction: When ally takes damage, teleport them 30ft
      const { characterId, targetId, targetX, targetY } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'stars') return state;
      
      const level = getDruidLevel(druid);
      if (level < 14) return state;
      
      // Check if Star Flare is available
      if (druid.starFlare?.usedThisRound) return state;
      
      // Update target position
      const targetPC = updatedPCs.get(targetId);
      let targetName = 'Ally';
      
      if (targetPC) {
        targetName = targetPC.name || 'Ally';
        updatedPCs.set(targetId, {
          ...targetPC,
          gridX: targetX,
          gridY: targetY,
          updatedAt: Date.now()
        });
      }
      
      updatedPCs.set(characterId, {
        ...druid,
        starFlare: {
          usedThisRound: true
        },
        updatedAt: Date.now()
      });
      
      // Also update in characters array
      const updatedCharacters = state.characters?.map(c => {
        if (c.id === targetId) {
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
          reactionUsed: true
        },
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Star Flare',
          actionIcon: '✨',
          result: `Teleported ${targetName} 30ft to safety!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'star_flare',
            characterId,
            characterName: druid.name,
            targetId,
            targetName,
            targetX,
            targetY,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // THOUSAND FORMS (Circle of Moon L14) - At-will Alter Self
    // ========================================================================
    
    case 'THOUSAND_FORMS': {
      // At-will Alter Self
      const { characterId, formType } = action.payload;
      // formType: 'aquatic' | 'change_appearance' | 'natural_weapons'
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'moon') return state;
      
      const level = getDruidLevel(druid);
      if (level < 14) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        thousandForms: {
          active: true,
          formType,
          startRound: state.rightPanel?.round || 1
        },
        updatedAt: Date.now()
      });
      
      const formDescriptions = {
        aquatic: 'Aquatic Adaptation: Gills and swim speed!',
        change_appearance: 'Change Appearance: Altered form!',
        natural_weapons: 'Natural Weapons: Claws deal 1d6+STR!'
      };
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Thousand Forms',
          actionIcon: '🎭',
          result: formDescriptions[formType] || 'Form altered!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'thousand_forms',
            characterId,
            characterName: druid.name,
            formType,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // ARCHDRUID (Level 18+) - At-will Wild Shape, ignore components
    // ========================================================================
    
    case 'APPLY_ARCHDRUID': {
      // Passive: Track that Archdruid is active
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      
      const level = getDruidLevel(druid);
      if (level < 18) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        archdruid: {
          active: true,
          infiniteWildShape: true,
          ignoreComponents: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // BEAST SPELLS (Level 18+) - Cast spells in Wild Shape
    // ========================================================================
    
    case 'APPLY_BEAST_SPELLS': {
      // Passive: Track that Beast Spells is active
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      
      const level = getDruidLevel(druid);
      if (level < 18) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        beastSpells: {
          active: true,
          canCastInWildShape: true
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs
      };
    }
    
    // ========================================================================
    // UNIFIED WITH NATURE (Circle of Land L14) - Free land spell
    // ========================================================================
    
    case 'UNIFIED_WITH_NATURE': {
      // 1/long rest: Cast one land circle spell without a spell slot
      const { characterId, spellName } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'land') return state;
      
      const level = getDruidLevel(druid);
      if (level < 14) return state;
      
      // Check if already used this long rest
      if (druid.land?.unifiedWithNature?.usedThisLongRest) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        land: {
          ...druid.land,
          unifiedWithNature: { usedThisLongRest: true }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Unified with Nature',
          actionIcon: '🌍',
          result: `Cast ${spellName} without expending a spell slot!`,
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'unified_with_nature',
            characterId,
            characterName: druid.name,
            spellName,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // STORMBORN (Circle of Sea L10) - 60ft fly speed outdoors
    // ========================================================================
    
    case 'STORMBORN': {
      const { characterId, activate } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'sea') return state;
      
      const level = getDruidLevel(druid);
      if (level < 10) return state;
      
      updatedPCs.set(characterId, {
        ...druid,
        stormborn: {
          active: activate,
          flySpeed: activate ? 60 : 0
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: activate ? {
          actorName: druid.name || 'Druid',
          actionName: 'Stormborn',
          actionIcon: '🌪️',
          result: 'Gained 60ft fly speed (outdoors only)!',
          isSuccess: true,
          timestamp: Date.now()
        } : undefined
      };
    }
    
    // ========================================================================
    // OCEANIC GIFT (Circle of Sea L14) - Revive at 1HP underwater
    // ========================================================================
    
    case 'OCEANIC_GIFT': {
      // 1/long rest: When dropped to 0 HP while underwater, restore to 1 HP
      const { characterId } = action.payload;
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      if (getSubclass(druid) !== 'sea') return state;
      
      const level = getDruidLevel(druid);
      if (level < 14) return state;
      
      // Check if already used this long rest
      if (druid.sea?.oceanicGift?.usedThisLongRest) return state;
      
      // Restore to 1 HP
      updatedPCs.set(characterId, {
        ...druid,
        hitPoints: {
          ...druid.hitPoints,
          current: Math.max(1, druid.hitPoints?.current || 0)
        },
        hp: druid.hp !== undefined ? Math.max(1, druid.hp || 0) : undefined,
        sea: {
          ...druid.sea,
          oceanicGift: { usedThisLongRest: true }
        },
        updatedAt: Date.now()
      });
      
      return {
        ...state,
        playerCharacters: updatedPCs,
        actionResultPopup: {
          actorName: druid.name || 'Druid',
          actionName: 'Oceanic Gift',
          actionIcon: '🌊✨',
          result: 'The sea restores you to 1 HP!',
          isSuccess: true,
          timestamp: Date.now()
        },
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'oceanic_gift',
            characterId,
            characterName: druid.name,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }
    
    // ========================================================================
    // DRUID RESOURCE RESTORATION
    // ========================================================================
    
    case 'RESTORE_DRUID_RESOURCES': {
      // Restore resources on rest
      const { characterId, restType } = action.payload;
      // restType: 'short' or 'long'
      
      const updatedPCs = new Map(state.playerCharacters);
      const druid = updatedPCs.get(characterId);
      
      if (!druid) return state;
      
      const subclass = getSubclass(druid);
      const level = getDruidLevel(druid);
      let updates = {};
      
      // Short rest resets
      if (restType === 'short') {
        // Wild Shape already handled by RESTORE_WILD_SHAPE
        
        // Land: Natural Recovery resets
        if (subclass === 'land') {
          updates.land = {
            ...druid.land,
            naturalRecovery: { used: false }
          };
        }
        
        // Moon: Moonlight Step resets
        if (subclass === 'moon') {
          updates.moon = {
            ...druid.moon,
            moonlightStep: { used: false }
          };
        }
        
        // Stars: Full of Stars nova resets
        if (subclass === 'stars' && druid.starryForm) {
          updates.starryForm = {
            ...druid.starryForm,
            novaUsed: false
          };
        }
      }
      
      // Long rest resets (includes short rest resets)
      if (restType === 'long') {
        updates = {
          ...updates,
          wildResurgence: { usedThisLongRest: false }
        };
        
        // Stars: Re-roll Cosmic Omen
        if (subclass === 'stars' && level >= 6) {
          updates.cosmicOmen = {
            available: true,
            type: Math.random() < 0.5 ? 'weal' : 'woe'
          };
        }
        
        // Land: Unified with Nature resets
        if (subclass === 'land' && level >= 14) {
          updates.land = {
            ...updates.land,
            ...druid.land,
            unifiedWithNature: { usedThisLongRest: false },
            naturalRecovery: { used: false }
          };
        }
        
        // Moon: All resources reset
        if (subclass === 'moon') {
          updates.moon = {
            moonlightStep: { used: false }
          };
        }
      }
      
      updatedPCs.set(characterId, {
        ...druid,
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
