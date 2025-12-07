/**
 * Player Character Reducer - Handles all PC-related actions
 * This is the largest reducer handling character creation, updates, equipment, spells, etc.
 */

import { CharacterCalculator } from '../../../utils/characterCalculator';
import { extractRaceBonuses, applyBonuses, revertSourceBonuses } from '../../../utils/bonusEngine';
import { calculateAC } from '../../../models/PlayerCharacter';
import { bonusApplied, bonusError } from '../gameState';

/**
 * Player Character action types handled by this reducer:
 * - CREATE_PLAYER_CHARACTER, ADD_PLAYER_CHARACTER, DELETE_PLAYER_CHARACTER
 * - UPDATE_PC_FIELD, UPDATE_PC_NAME, UPDATE_ABILITY_SCORE, UPDATE_PC_HP
 * - PC_SHORT_REST, PC_LONG_REST, TOGGLE_PC_INSPIRATION
 * - UPDATE_PC_DEATH_SAVES, UPDATE_PC_EXHAUSTION, UPDATE_HIT_DICE
 * - TOGGLE_SKILL_PROFICIENCY, TOGGLE_SAVE_PROFICIENCY
 * - ADD_TOOL_PROFICIENCY, REMOVE_TOOL_PROFICIENCY
 * - ADD_LANGUAGE, REMOVE_LANGUAGE
 * - APPLY_RACE, APPLY_RACE_CHOICES, CLEAR_PENDING_RACE
 * - APPLY_CLASS, APPLY_CLASS_CHOICES, CLEAR_PENDING_CLASS
 * - APPLY_BACKGROUND, APPLY_BACKGROUND_CHOICES, CLEAR_PENDING_BACKGROUND
 * - APPLY_FEAT, APPLY_FEAT_CHOICES, CLEAR_PENDING_FEAT
 * - EQUIP_ITEM, UNEQUIP_ITEM
 * - ADD_INVENTORY_ITEM, REMOVE_INVENTORY_ITEM, UPDATE_INVENTORY_ITEM, TOGGLE_EQUIPMENT
 * - UPDATE_PC_CURRENCY
 * - SPEND_SPELL_SLOT, RESTORE_SPELL_SLOT, LONG_REST_SPELLS, SHORT_REST_SPELLS
 * - PREPARE_SPELL, UNPREPARE_SPELL, ADD_SPELL, REMOVE_SPELL, CAST_SPELL
 * - INITIATE_SPELL_CAST, COMPLETE_SPELL_CAST, CANCEL_SPELL_CAST
 * - ADD_STATUS_EFFECT, REMOVE_STATUS_EFFECT, UPDATE_EFFECT_DURATION, CLEAR_STATUS_EFFECTS
 * - ADD_PC_FEATURE, REMOVE_PC_FEATURE, USE_PC_FEATURE, RESTORE_PC_FEATURE
 * - SHORT_REST_FEATURES, LONG_REST_FEATURES, ADD_FEATURE
 * - ADD_FAVORITE, REMOVE_FAVORITE, REORDER_FAVORITES, HEAL_PC
 * - UPDATE_PC_SETTINGS, IMPORT_PC_CHARACTER, EXPORT_PC_CHARACTER
 * - RECALCULATE_CHARACTER, UPDATE_PC_XP
 * - REMOVE_CLASS_LEVEL, REMOVE_RACE, REMOVE_BACKGROUND
 */

export const playerCharacterReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // PLAYER CHARACTER CRUD ACTIONS
    // ========================================================================
    
    case 'CREATE_PLAYER_CHARACTER':
      const newPCs = new Map(state.playerCharacters);
      newPCs.set(action.payload.id, action.payload);
      return {
        ...state,
        playerCharacters: newPCs
      };
    
    case 'ADD_PLAYER_CHARACTER':
      const pcsAfterAdd = new Map(state.playerCharacters);
      pcsAfterAdd.set(action.payload.id, {
        ...action.payload,
        updatedAt: Date.now()
      });
      return {
        ...state,
        playerCharacters: pcsAfterAdd
      };
      
    case 'SET_PLAYER_CHARACTERS':
      // Bulk set of player characters (used for async loading)
      return {
        ...state,
        playerCharacters: action.payload
      };
    
    case 'UPDATE_PC_FIELD':
      const pcsAfterUpdate = new Map(state.playerCharacters);
      const pc = pcsAfterUpdate.get(action.payload.characterId);
      if (pc) {
        const updatedPC = { ...pc, updatedAt: Date.now() };
        // Support nested path updates like 'abilityScores.strength.base'
        const path = action.payload.path.split('.');
        let target = updatedPC;
        for (let i = 0; i < path.length - 1; i++) {
          target = target[path[i]];
        }
        target[path[path.length - 1]] = action.payload.value;
        
        // Auto-recalculate if the update affects calculated stats
        const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
        pcsAfterUpdate.set(action.payload.characterId, recalculatedPC);
      }
      return {
        ...state,
        playerCharacters: pcsAfterUpdate
      };
    
    case 'DELETE_PLAYER_CHARACTER':
      const pcsAfterDelete = new Map(state.playerCharacters);
      pcsAfterDelete.delete(action.payload);
      return {
        ...state,
        playerCharacters: pcsAfterDelete,
        activeCharacterId: state.activeCharacterId === action.payload ? null : state.activeCharacterId
      };
    
    case 'UPDATE_PC_NAME':
      const pcsAfterNameUpdate = new Map(state.playerCharacters);
      const pcForNameUpdate = pcsAfterNameUpdate.get(action.payload.characterId);
      if (pcForNameUpdate) {
        pcsAfterNameUpdate.set(action.payload.characterId, {
          ...pcForNameUpdate,
          name: action.payload.name,
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterNameUpdate
      };
    
    // ========================================================================
    // REST MECHANICS
    // ========================================================================
    
    case 'PC_SHORT_REST':
      const pcsAfterShortRest = new Map(state.playerCharacters);
      const pcForShortRest = pcsAfterShortRest.get(action.payload);
      if (pcForShortRest) {
        const hitDiceToRestore = Math.ceil((pcForShortRest.level || 1) / 2);
        const currentHitDice = pcForShortRest.hitDice?.current || 0;
        const maxHitDice = pcForShortRest.hitDice?.max || 0;
        const newHitDiceCurrent = Math.min(maxHitDice, currentHitDice + hitDiceToRestore);
        
        pcsAfterShortRest.set(action.payload, {
          ...pcForShortRest,
          hitDice: {
            ...pcForShortRest.hitDice,
            current: newHitDiceCurrent
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterShortRest
      };
    
    case 'PC_LONG_REST':
      const pcsAfterLongRest = new Map(state.playerCharacters);
      const pcForLongRest = pcsAfterLongRest.get(action.payload);
      if (pcForLongRest) {
        const maxHitDice = pcForLongRest.hitDice?.max || 0;
        
        pcsAfterLongRest.set(action.payload, {
          ...pcForLongRest,
          hitDice: {
            ...pcForLongRest.hitDice,
            current: maxHitDice
          },
          spellcasting: pcForLongRest.spellcasting ? {
            ...pcForLongRest.spellcasting,
            spellSlots: Object.fromEntries(
              Object.entries(pcForLongRest.spellcasting.spellSlots || {}).map(([level, data]) => [
                level,
                { ...data, current: 0 }
              ])
            )
          } : undefined,
          hitPoints: pcForLongRest.hitPoints ? {
            ...pcForLongRest.hitPoints,
            current: pcForLongRest.hitPoints.max
          } : undefined,
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterLongRest
      };
    
    case 'TOGGLE_PC_INSPIRATION':
      const pcsAfterInspiration = new Map(state.playerCharacters);
      const pcForInspiration = pcsAfterInspiration.get(action.payload);
      if (pcForInspiration) {
        pcsAfterInspiration.set(action.payload, {
          ...pcForInspiration,
          inspiration: !pcForInspiration.inspiration,
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterInspiration
      };
    
    // ========================================================================
    // ABILITY SCORES AND STATS
    // ========================================================================
    
    case 'UPDATE_ABILITY_SCORE':
      const pcsAfterAbility = new Map(state.playerCharacters);
      const pcWithAbility = pcsAfterAbility.get(action.payload.characterId);
      if (pcWithAbility) {
        const updatedPC = {
          ...pcWithAbility,
          abilityScores: {
            ...pcWithAbility.abilityScores,
            [action.payload.ability]: {
              ...pcWithAbility.abilityScores[action.payload.ability],
              base: action.payload.value
            }
          },
          updatedAt: Date.now()
        };
        
        const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
        pcsAfterAbility.set(action.payload.characterId, recalculatedPC);
      }
      return {
        ...state,
        playerCharacters: pcsAfterAbility
      };
    
    case 'UPDATE_PC_HP':
      const pcsAfterHP = new Map(state.playerCharacters);
      const pcWithHP = pcsAfterHP.get(action.payload.characterId);
      if (pcWithHP) {
        pcsAfterHP.set(action.payload.characterId, {
          ...pcWithHP,
          hitPoints: {
            ...pcWithHP.hitPoints,
            ...action.payload
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterHP
      };
    
    case 'UPDATE_PC_DEATH_SAVES':
      const pcsAfterDeathSaves = new Map(state.playerCharacters);
      const pcWithDeathSaves = pcsAfterDeathSaves.get(action.payload.characterId);
      if (pcWithDeathSaves) {
        pcsAfterDeathSaves.set(action.payload.characterId, {
          ...pcWithDeathSaves,
          deathSaves: {
            successes: action.payload.successes,
            failures: action.payload.failures
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterDeathSaves
      };
    
    case 'UPDATE_PC_EXHAUSTION':
      const pcsAfterExhaustion = new Map(state.playerCharacters);
      const pcWithExhaustion = pcsAfterExhaustion.get(action.payload.characterId);
      if (pcWithExhaustion) {
        pcsAfterExhaustion.set(action.payload.characterId, {
          ...pcWithExhaustion,
          exhaustion: action.payload.exhaustion,
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterExhaustion
      };
    
    case 'UPDATE_HIT_DICE':
      const pcsAfterHitDice = new Map(state.playerCharacters);
      const pcWithHitDice = pcsAfterHitDice.get(action.payload.characterId);
      if (pcWithHitDice) {
        pcsAfterHitDice.set(action.payload.characterId, {
          ...pcWithHitDice,
          hitDice: {
            ...pcWithHitDice.hitDice,
            current: action.payload.current
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterHitDice
      };
    
    // ========================================================================
    // SKILLS AND PROFICIENCIES
    // ========================================================================
    
    case 'TOGGLE_SKILL_PROFICIENCY':
      const pcsAfterSkill = new Map(state.playerCharacters);
      const pcWithSkill = pcsAfterSkill.get(action.payload.characterId);
      if (pcWithSkill) {
        const skillKey = action.payload.skillKey || action.payload.skill;
        const skill = pcWithSkill.skills[skillKey];
        
        let newProficient = skill.proficient;
        let newExpertise = skill.expertise;
        
        if (!skill.proficient && !skill.expertise) {
          newProficient = true;
          newExpertise = false;
        } else if (skill.proficient && !skill.expertise) {
          newProficient = true;
          newExpertise = true;
        } else {
          newProficient = false;
          newExpertise = false;
        }
        
        pcsAfterSkill.set(action.payload.characterId, {
          ...pcWithSkill,
          skills: {
            ...pcWithSkill.skills,
            [skillKey]: {
              ...skill,
              proficient: newProficient,
              expertise: newExpertise
            }
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterSkill
      };
    
    case 'TOGGLE_SAVE_PROFICIENCY':
      const pcsAfterSave = new Map(state.playerCharacters);
      const pcWithSave = pcsAfterSave.get(action.payload.characterId);
      if (pcWithSave) {
        const abilityKey = action.payload.abilityKey || action.payload.ability;
        pcsAfterSave.set(action.payload.characterId, {
          ...pcWithSave,
          savingThrows: {
            ...pcWithSave.savingThrows,
            [abilityKey]: {
              ...pcWithSave.savingThrows[abilityKey],
              proficient: !pcWithSave.savingThrows[abilityKey].proficient
            }
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterSave
      };
    
    case 'ADD_TOOL_PROFICIENCY':
      const pcsAfterAddTool = new Map(state.playerCharacters);
      const pcWithNewTool = pcsAfterAddTool.get(action.payload.characterId);
      if (pcWithNewTool) {
        const tools = pcWithNewTool.proficiencies?.tools || [];
        if (!tools.includes(action.payload.tool)) {
          pcsAfterAddTool.set(action.payload.characterId, {
            ...pcWithNewTool,
            proficiencies: {
              ...pcWithNewTool.proficiencies,
              tools: [...tools, action.payload.tool]
            },
            updatedAt: Date.now()
          });
        }
      }
      return {
        ...state,
        playerCharacters: pcsAfterAddTool
      };
    
    case 'REMOVE_TOOL_PROFICIENCY':
      const pcsAfterRemoveTool = new Map(state.playerCharacters);
      const pcWithoutTool = pcsAfterRemoveTool.get(action.payload.characterId);
      if (pcWithoutTool) {
        const tools = pcWithoutTool.proficiencies?.tools || [];
        pcsAfterRemoveTool.set(action.payload.characterId, {
          ...pcWithoutTool,
          proficiencies: {
            ...pcWithoutTool.proficiencies,
            tools: tools.filter(t => t !== action.payload.tool)
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterRemoveTool
      };
    
    case 'ADD_LANGUAGE':
      const pcsAfterAddLang = new Map(state.playerCharacters);
      const pcWithNewLang = pcsAfterAddLang.get(action.payload.characterId);
      if (pcWithNewLang) {
        const languages = pcWithNewLang.proficiencies?.languages || [];
        if (!languages.includes(action.payload.language)) {
          pcsAfterAddLang.set(action.payload.characterId, {
            ...pcWithNewLang,
            proficiencies: {
              ...pcWithNewLang.proficiencies,
              languages: [...languages, action.payload.language]
            },
            updatedAt: Date.now()
          });
        }
      }
      return {
        ...state,
        playerCharacters: pcsAfterAddLang
      };
    
    case 'REMOVE_LANGUAGE':
      const pcsAfterRemoveLang = new Map(state.playerCharacters);
      const pcWithoutLang = pcsAfterRemoveLang.get(action.payload.characterId);
      if (pcWithoutLang) {
        const languages = pcWithoutLang.proficiencies?.languages || [];
        pcsAfterRemoveLang.set(action.payload.characterId, {
          ...pcWithoutLang,
          proficiencies: {
            ...pcWithoutLang.proficiencies,
            languages: languages.filter(l => l !== action.payload.language)
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterRemoveLang
      };
    
    // ========================================================================
    // RACE APPLICATION
    // ========================================================================
    
    case 'APPLY_RACE': {
      const { characterId, raceData } = action.payload;
      const pcsAfterRace = new Map(state.playerCharacters);
      const pcForRace = pcsAfterRace.get(characterId);
      
      if (!pcForRace) {
        console.error('Character not found:', characterId);
        return state;
      }
      
      const raceBonuses = extractRaceBonuses(raceData);
      const choiceBonuses = raceBonuses.filter(b => b.requiresChoice);
      
      if (choiceBonuses.length > 0) {
        return {
          ...state,
          pendingRaceApplication: {
            characterId,
            raceData,
            bonuses: raceBonuses,
            choiceBonuses
          }
        };
      }
      
      const updatedPC = { ...pcForRace };
      const applyResult = applyBonuses(updatedPC, raceBonuses);
      
      updatedPC.race = {
        name: raceData.name,
        source: raceData.source,
        size: raceData.size,
        speed: raceData.speed,
        bonuses: raceBonuses
      };
      
      updatedPC.updatedAt = Date.now();
      pcsAfterRace.set(characterId, updatedPC);
      
      if (applyResult.errors.length > 0) {
        applyResult.errors.forEach(error => {
          bonusError('Race Bonus', error.message || 'Unknown error');
        });
      } else {
        bonusApplied(raceData.name, `${applyResult.applied.length} bonuses applied`);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterRace
      };
    }
    
    case 'APPLY_RACE_CHOICES': {
      const { characterId, raceData, choices } = action.payload;
      const pcsAfterChoices = new Map(state.playerCharacters);
      const pcForChoices = pcsAfterChoices.get(characterId);
      
      if (!pcForChoices) return state;
      
      const raceBonuses = extractRaceBonuses(raceData);
      
      const resolvedBonuses = raceBonuses.map(bonus => {
        if (!bonus.requiresChoice) return bonus;
        
        const choice = choices[bonus.type];
        if (!choice || !choice.selections) return null;
        
        return choice.selections.map(selection => ({
          ...bonus,
          subtype: selection,
          requiresChoice: false,
          choiceOptions: undefined
        }));
      }).flat().filter(Boolean);
      
      const updatedPC = { ...pcForChoices };
      const applyResult = applyBonuses(updatedPC, resolvedBonuses);
      
      updatedPC.race = {
        name: raceData.name,
        source: raceData.source,
        size: raceData.size,
        speed: raceData.speed,
        bonuses: resolvedBonuses
      };
      
      updatedPC.updatedAt = Date.now();
      
      const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
      pcsAfterChoices.set(characterId, recalculatedPC);
      
      if (applyResult.applied.length > 0) {
        bonusApplied(raceData.name, `${applyResult.applied.length} bonuses applied with choices`);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterChoices,
        pendingRaceApplication: null
      };
    }
    
    case 'CLEAR_PENDING_RACE':
      return {
        ...state,
        pendingRaceApplication: null
      };
    
    // ========================================================================
    // CLASS APPLICATION
    // ========================================================================
    
    case 'APPLY_CLASS': {
      const { characterId, classData } = action.payload;
      const pcsAfterClass = new Map(state.playerCharacters);
      const pcForClass = pcsAfterClass.get(characterId);
      
      if (!pcForClass) {
        console.error('Character not found:', characterId);
        return state;
      }
      
      const { extractClassBonuses } = require('../../../utils/bonusEngine');
      const classBonuses = extractClassBonuses(classData);
      const choiceBonuses = classBonuses.filter(b => b.requiresChoice);
      
      if (choiceBonuses.length > 0) {
        return {
          ...state,
          pendingClassApplication: {
            characterId,
            classData,
            bonuses: classBonuses,
            choiceBonuses
          }
        };
      }
      
      const updatedPC = { ...pcForClass };
      applyBonuses(updatedPC, classBonuses);
      
      if (!updatedPC.classes) {
        updatedPC.classes = [];
      }
      
      const existingClassIndex = updatedPC.classes.findIndex(c => c.name === classData.name);
      
      if (existingClassIndex >= 0) {
        updatedPC.classes[existingClassIndex].level += 1;
      } else {
        updatedPC.classes.push({
          name: classData.name,
          source: classData.source,
          level: 1,
          hitDice: classData.hd?.faces || 8,
          classFeatures: classData.classFeatures || [],
          bonuses: classBonuses
        });
      }
      
      if (updatedPC.classes.length === 1) {
        updatedPC.class = updatedPC.classes[0].name;
        updatedPC.level = updatedPC.classes[0].level;
      } else {
        updatedPC.level = updatedPC.classes.reduce((total, c) => total + c.level, 0);
      }
      
      updatedPC.updatedAt = Date.now();
      pcsAfterClass.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterClass
      };
    }
    
    case 'APPLY_CLASS_CHOICES': {
      const { characterId, classData, choices } = action.payload;
      const pcsAfterChoices = new Map(state.playerCharacters);
      const pcForChoices = pcsAfterChoices.get(characterId);
      
      if (!pcForChoices) return state;
      
      const { extractClassBonuses } = require('../../../utils/bonusEngine');
      const classBonuses = extractClassBonuses(classData);
      
      const resolvedBonuses = classBonuses.map(bonus => {
        if (!bonus.requiresChoice) return bonus;
        
        const choice = choices[bonus.type];
        if (!choice || !choice.selections) return null;
        
        return choice.selections.map(selection => ({
          ...bonus,
          subtype: selection,
          requiresChoice: false,
          choiceOptions: undefined
        }));
      }).flat().filter(Boolean);
      
      const updatedPC = { ...pcForChoices };
      const applyResult = applyBonuses(updatedPC, resolvedBonuses);
      
      if (!updatedPC.classes) {
        updatedPC.classes = [];
      }
      
      const existingClassIndex = updatedPC.classes.findIndex(c => c.name === classData.name);
      
      if (existingClassIndex >= 0) {
        updatedPC.classes[existingClassIndex].level += 1;
        updatedPC.classes[existingClassIndex].bonuses = resolvedBonuses;
      } else {
        updatedPC.classes.push({
          name: classData.name,
          source: classData.source,
          level: 1,
          hitDice: classData.hd?.faces || 8,
          classFeatures: classData.classFeatures || [],
          bonuses: resolvedBonuses
        });
      }
      
      if (updatedPC.classes.length === 1) {
        updatedPC.class = updatedPC.classes[0].name;
        updatedPC.level = updatedPC.classes[0].level;
      } else {
        updatedPC.level = updatedPC.classes.reduce((total, c) => total + c.level, 0);
      }
      
      updatedPC.updatedAt = Date.now();
      
      const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
      pcsAfterChoices.set(characterId, recalculatedPC);
      
      if (applyResult.applied.length > 0) {
        bonusApplied(classData.name, `${applyResult.applied.length} bonuses applied with choices`);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterChoices,
        pendingClassApplication: null
      };
    }
    
    case 'CLEAR_PENDING_CLASS':
      return {
        ...state,
        pendingClassApplication: null
      };
    
    // ========================================================================
    // BACKGROUND APPLICATION
    // ========================================================================
    
    case 'APPLY_BACKGROUND': {
      const { characterId, backgroundData } = action.payload;
      const pcsAfterBackground = new Map(state.playerCharacters);
      const pcForBackground = pcsAfterBackground.get(characterId);
      
      if (!pcForBackground) {
        console.error('Character not found:', characterId);
        return state;
      }
      
      const { extractBackgroundBonuses } = require('../../../utils/bonusEngine');
      const backgroundBonuses = extractBackgroundBonuses(backgroundData);
      const choiceBonuses = backgroundBonuses.filter(b => b.requiresChoice);
      
      if (choiceBonuses.length > 0) {
        return {
          ...state,
          pendingBackgroundApplication: {
            characterId,
            backgroundData,
            bonuses: backgroundBonuses,
            choiceBonuses
          }
        };
      }
      
      const updatedPC = { ...pcForBackground };
      const applyResult = applyBonuses(updatedPC, backgroundBonuses);
      
      updatedPC.background = {
        name: backgroundData.name,
        source: backgroundData.source,
        bonuses: backgroundBonuses
      };
      
      updatedPC.updatedAt = Date.now();
      pcsAfterBackground.set(characterId, updatedPC);
      
      if (applyResult.errors.length > 0) {
        applyResult.errors.forEach(error => {
          bonusError('Background Bonus', error.message || 'Unknown error');
        });
      } else {
        bonusApplied(backgroundData.name, `${applyResult.applied.length} bonuses applied`);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterBackground
      };
    }
    
    case 'APPLY_BACKGROUND_CHOICES': {
      const { characterId, backgroundData, choices } = action.payload;
      const pcsAfterChoices = new Map(state.playerCharacters);
      const pcForChoices = pcsAfterChoices.get(characterId);
      
      if (!pcForChoices) return state;
      
      const { extractBackgroundBonuses } = require('../../../utils/bonusEngine');
      const backgroundBonuses = extractBackgroundBonuses(backgroundData);
      
      const resolvedBonuses = backgroundBonuses.map(bonus => {
        if (!bonus.requiresChoice) return bonus;
        
        const choice = choices[bonus.type];
        if (!choice || !choice.selections) return null;
        
        return choice.selections.map(selection => ({
          ...bonus,
          subtype: selection,
          requiresChoice: false,
          choiceOptions: undefined
        }));
      }).flat().filter(Boolean);
      
      const updatedPC = { ...pcForChoices };
      const applyResult = applyBonuses(updatedPC, resolvedBonuses);
      
      updatedPC.background = {
        name: backgroundData.name,
        source: backgroundData.source,
        bonuses: resolvedBonuses
      };
      
      updatedPC.updatedAt = Date.now();
      pcsAfterChoices.set(characterId, updatedPC);
      
      if (applyResult.applied.length > 0) {
        bonusApplied(backgroundData.name, `${applyResult.applied.length} bonuses applied with choices`);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterChoices,
        pendingBackgroundApplication: null
      };
    }
    
    case 'CLEAR_PENDING_BACKGROUND':
      return {
        ...state,
        pendingBackgroundApplication: null
      };
    
    // ========================================================================
    // FEAT APPLICATION
    // ========================================================================
    
    case 'APPLY_FEAT': {
      const { characterId, featData } = action.payload;
      const pcsAfterFeat = new Map(state.playerCharacters);
      const pcForFeat = pcsAfterFeat.get(characterId);
      
      if (!pcForFeat) {
        console.error('Character not found:', characterId);
        return state;
      }
      
      const { extractFeatBonuses } = require('../../../utils/bonusEngine');
      const featBonuses = extractFeatBonuses(featData);
      const choiceBonuses = featBonuses.filter(b => b.requiresChoice);
      
      if (choiceBonuses.length > 0) {
        return {
          ...state,
          pendingFeatApplication: {
            characterId,
            featData,
            bonuses: featBonuses,
            choiceBonuses
          }
        };
      }
      
      const updatedPC = { ...pcForFeat };
      const applyResult = applyBonuses(updatedPC, featBonuses);
      
      if (!updatedPC.feats) {
        updatedPC.feats = [];
      }
      
      updatedPC.feats.push({
        name: featData.name,
        source: featData.source,
        description: featData.entries,
        bonuses: featBonuses
      });
      
      updatedPC.updatedAt = Date.now();
      pcsAfterFeat.set(characterId, updatedPC);
      
      if (applyResult.errors.length > 0) {
        applyResult.errors.forEach(error => {
          bonusError('Feat Bonus', error.message || 'Unknown error');
        });
      } else {
        bonusApplied(featData.name, `${applyResult.applied.length} bonuses applied`);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterFeat
      };
    }
    
    case 'APPLY_FEAT_CHOICES': {
      const { characterId, featData, choices } = action.payload;
      const pcsAfterChoices = new Map(state.playerCharacters);
      const pcForChoices = pcsAfterChoices.get(characterId);
      
      if (!pcForChoices) return state;
      
      const { extractFeatBonuses } = require('../../../utils/bonusEngine');
      const featBonuses = extractFeatBonuses(featData);
      
      const resolvedBonuses = featBonuses.map(bonus => {
        if (!bonus.requiresChoice) return bonus;
        
        const choice = choices[bonus.type];
        if (!choice || !choice.selections) return null;
        
        return choice.selections.map(selection => ({
          ...bonus,
          subtype: selection,
          requiresChoice: false,
          choiceOptions: undefined
        }));
      }).flat().filter(Boolean);
      
      const updatedPC = { ...pcForChoices };
      const applyResult = applyBonuses(updatedPC, resolvedBonuses);
      
      if (!updatedPC.feats) {
        updatedPC.feats = [];
      }
      
      updatedPC.feats.push({
        name: featData.name,
        source: featData.source,
        description: featData.entries,
        bonuses: resolvedBonuses
      });
      
      updatedPC.updatedAt = Date.now();
      pcsAfterChoices.set(characterId, updatedPC);
      
      if (applyResult.applied.length > 0) {
        bonusApplied(featData.name, `${applyResult.applied.length} bonuses applied with choices`);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterChoices,
        pendingFeatApplication: null
      };
    }
    
    case 'CLEAR_PENDING_FEAT':
      return {
        ...state,
        pendingFeatApplication: null
      };
    
    // ========================================================================
    // EQUIPMENT SLOT ACTIONS
    // ========================================================================
    
    case 'EQUIP_ITEM': {
      const { characterId, item, slot } = action.payload;
      const pcsAfterEquip = new Map(state.playerCharacters);
      const pcForEquip = pcsAfterEquip.get(characterId);
      
      if (!pcForEquip) return state;
      
      const updatedPC = { ...pcForEquip };
      
      if (!updatedPC.equipment) {
        updatedPC.equipment = {
          armor: null, shield: null, mainHand: null, offHand: null,
          ring1: null, ring2: null, necklace: null, cloak: null,
          boots: null, gloves: null, belt: null, headband: null,
          wondrous: []
        };
      }
      
      const previousItem = updatedPC.equipment[slot];
      if (previousItem) {
        previousItem.equipped = false;
        previousItem.equippedSlot = null;
        const items = updatedPC.inventory?.items || [];
        if (!items.find(i => i.id === previousItem.id)) {
          items.push(previousItem);
        }
      }
      
      const equippedItem = { ...item, equipped: true, equippedSlot: slot };
      
      if (slot === 'wondrous') {
        updatedPC.equipment.wondrous = [...(updatedPC.equipment.wondrous || []), equippedItem];
      } else {
        updatedPC.equipment[slot] = equippedItem;
      }
      
      updatedPC.inventory.items = (updatedPC.inventory?.items || []).map(invItem =>
        invItem.id === item.id ? equippedItem : invItem
      );
      
      if (slot === 'armor' || slot === 'shield') {
        const newAC = calculateAC(updatedPC);
        updatedPC.armorClass = {
          ...updatedPC.armorClass,
          total: newAC
        };
      }
      
      updatedPC.updatedAt = Date.now();
      pcsAfterEquip.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterEquip
      };
    }
    
    case 'UNEQUIP_ITEM': {
      const { characterId, slot, itemId } = action.payload;
      const pcsAfterUnequip = new Map(state.playerCharacters);
      const pcForUnequip = pcsAfterUnequip.get(characterId);
      
      if (!pcForUnequip || !pcForUnequip.equipment) return state;
      
      const updatedPC = { ...pcForUnequip };
      const inventoryItems = updatedPC.inventory?.items || [];
      
      if (slot === 'wondrous') {
        updatedPC.equipment.wondrous = updatedPC.equipment.wondrous.filter(item => {
          if (item.id === itemId) {
            const unequippedItem = { ...item, equipped: false, equippedSlot: null };
            const existingIndex = inventoryItems.findIndex(invItem => invItem.id === itemId);
            if (existingIndex >= 0) {
              inventoryItems[existingIndex] = unequippedItem;
            } else {
              inventoryItems.push(unequippedItem);
            }
            return false;
          }
          return true;
        });
      } else {
        const unequippedItem = updatedPC.equipment[slot];
        if (unequippedItem) {
          const updatedItem = { ...unequippedItem, equipped: false, equippedSlot: null };
          const existingIndex = inventoryItems.findIndex(invItem => invItem.id === unequippedItem.id);
          if (existingIndex >= 0) {
            inventoryItems[existingIndex] = updatedItem;
          } else {
            inventoryItems.push(updatedItem);
          }
          updatedPC.equipment[slot] = null;
        }
      }
      
      updatedPC.inventory = {
        ...updatedPC.inventory,
        items: inventoryItems
      };
      
      if (slot === 'armor' || slot === 'shield') {
        const newAC = calculateAC(updatedPC);
        updatedPC.armorClass = {
          ...updatedPC.armorClass,
          total: newAC
        };
      }
      
      updatedPC.updatedAt = Date.now();
      pcsAfterUnequip.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterUnequip
      };
    }
    
    // ========================================================================
    // INVENTORY ACTIONS
    // ========================================================================
    
    case 'ADD_INVENTORY_ITEM':
      const pcsAfterAddItem = new Map(state.playerCharacters);
      const pcForAddItem = pcsAfterAddItem.get(action.payload.characterId);
      
      if (pcForAddItem) {
        const items = pcForAddItem.inventory?.items || [];
        const newItem = action.payload.item;
        
        pcsAfterAddItem.set(action.payload.characterId, {
          ...pcForAddItem,
          inventory: {
            ...pcForAddItem.inventory,
            items: [...items, newItem]
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterAddItem
      };
    
    case 'REMOVE_INVENTORY_ITEM':
      const pcsAfterRemoveItem = new Map(state.playerCharacters);
      const pcForRemoveItem = pcsAfterRemoveItem.get(action.payload.characterId);
      if (pcForRemoveItem) {
        const items = pcForRemoveItem.inventory?.items || [];
        pcsAfterRemoveItem.set(action.payload.characterId, {
          ...pcForRemoveItem,
          inventory: {
            ...pcForRemoveItem.inventory,
            items: items.filter(item => item.id !== action.payload.itemId)
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterRemoveItem
      };
    
    case 'UPDATE_INVENTORY_ITEM':
      const pcsAfterUpdateItem = new Map(state.playerCharacters);
      const pcForUpdateItem = pcsAfterUpdateItem.get(action.payload.characterId);
      if (pcForUpdateItem) {
        const items = pcForUpdateItem.inventory?.items || [];
        pcsAfterUpdateItem.set(action.payload.characterId, {
          ...pcForUpdateItem,
          inventory: {
            ...pcForUpdateItem.inventory,
            items: items.map(item =>
              item.id === action.payload.itemId
                ? { ...item, ...action.payload.updates }
                : item
            )
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterUpdateItem
      };
    
    case 'TOGGLE_EQUIPMENT':
      const pcsAfterToggleEquip = new Map(state.playerCharacters);
      const pcForToggleEquip = pcsAfterToggleEquip.get(action.payload.characterId);
      if (pcForToggleEquip) {
        const items = pcForToggleEquip.inventory?.items || [];
        pcsAfterToggleEquip.set(action.payload.characterId, {
          ...pcForToggleEquip,
          inventory: {
            ...pcForToggleEquip.inventory,
            items: items.map(item =>
              item.id === action.payload.itemId
                ? { ...item, equipped: !item.equipped }
                : item
            )
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterToggleEquip
      };
    
    case 'UPDATE_PC_CURRENCY':
      const pcsAfterCurrency = new Map(state.playerCharacters);
      const pcForCurrency = pcsAfterCurrency.get(action.payload.characterId);
      if (pcForCurrency) {
        pcsAfterCurrency.set(action.payload.characterId, {
          ...pcForCurrency,
          inventory: {
            ...pcForCurrency.inventory,
            [action.payload.currencyType]: action.payload.value
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterCurrency
      };
    
    // ========================================================================
    // SPELL ACTIONS
    // ========================================================================
    
    case 'SPEND_SPELL_SLOT':
      const pcsAfterSpendSlot = new Map(state.playerCharacters);
      const pcForSpendSlot = pcsAfterSpendSlot.get(action.payload.characterId);
      if (pcForSpendSlot) {
        const level = action.payload.level;
        const slots = pcForSpendSlot.spellcasting?.spellSlots?.[level];
        if (slots && slots.current < slots.max) {
          pcsAfterSpendSlot.set(action.payload.characterId, {
            ...pcForSpendSlot,
            spellcasting: {
              ...pcForSpendSlot.spellcasting,
              spellSlots: {
                ...pcForSpendSlot.spellcasting.spellSlots,
                [level]: {
                  ...slots,
                  current: slots.current + 1
                }
              }
            },
            updatedAt: Date.now()
          });
        }
      }
      return {
        ...state,
        playerCharacters: pcsAfterSpendSlot
      };
    
    case 'RESTORE_SPELL_SLOT':
      const pcsAfterRestoreSlot = new Map(state.playerCharacters);
      const pcForRestoreSlot = pcsAfterRestoreSlot.get(action.payload.characterId);
      if (pcForRestoreSlot) {
        const level = action.payload.level;
        const slots = pcForRestoreSlot.spellcasting?.spellSlots?.[level];
        if (slots && slots.current > 0) {
          pcsAfterRestoreSlot.set(action.payload.characterId, {
            ...pcForRestoreSlot,
            spellcasting: {
              ...pcForRestoreSlot.spellcasting,
              spellSlots: {
                ...pcForRestoreSlot.spellcasting.spellSlots,
                [level]: {
                  ...slots,
                  current: slots.current - 1
                }
              }
            },
            updatedAt: Date.now()
          });
        }
      }
      return {
        ...state,
        playerCharacters: pcsAfterRestoreSlot
      };
    
    case 'LONG_REST_SPELLS':
      const pcsAfterLongRestSpells = new Map(state.playerCharacters);
      const pcForLongRestSpells = pcsAfterLongRestSpells.get(action.payload.characterId);
      if (pcForLongRestSpells && pcForLongRestSpells.spellcasting) {
        const restoredSlots = {};
        for (let level = 1; level <= 9; level++) {
          const slots = pcForLongRestSpells.spellcasting.spellSlots[level];
          if (slots) {
            restoredSlots[level] = { ...slots, current: 0 };
          }
        }
        pcsAfterLongRestSpells.set(action.payload.characterId, {
          ...pcForLongRestSpells,
          spellcasting: {
            ...pcForLongRestSpells.spellcasting,
            spellSlots: {
              ...pcForLongRestSpells.spellcasting.spellSlots,
              ...restoredSlots
            }
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterLongRestSpells
      };
    
    case 'SHORT_REST_SPELLS':
      const pcsAfterShortRestSpells = new Map(state.playerCharacters);
      const pcForShortRestSpells = pcsAfterShortRestSpells.get(action.payload.characterId);
      if (pcForShortRestSpells && pcForShortRestSpells.spellcasting) {
        const restoredSlots = {};
        for (let level = 1; level <= 9; level++) {
          const slots = pcForShortRestSpells.spellcasting.spellSlots[level];
          if (slots) {
            restoredSlots[level] = { ...slots, current: 0 };
          }
        }
        pcsAfterShortRestSpells.set(action.payload.characterId, {
          ...pcForShortRestSpells,
          spellcasting: {
            ...pcForShortRestSpells.spellcasting,
            spellSlots: {
              ...pcForShortRestSpells.spellcasting.spellSlots,
              ...restoredSlots
            }
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterShortRestSpells
      };
    
    case 'PREPARE_SPELL':
      const pcsAfterPrepare = new Map(state.playerCharacters);
      const pcForPrepare = pcsAfterPrepare.get(action.payload.characterId);
      if (pcForPrepare && pcForPrepare.spellcasting) {
        const preparedSpells = pcForPrepare.spellcasting.preparedSpells || [];
        if (!preparedSpells.includes(action.payload.spellId)) {
          pcsAfterPrepare.set(action.payload.characterId, {
            ...pcForPrepare,
            spellcasting: {
              ...pcForPrepare.spellcasting,
              preparedSpells: [...preparedSpells, action.payload.spellId]
            },
            updatedAt: Date.now()
          });
        }
      }
      return {
        ...state,
        playerCharacters: pcsAfterPrepare
      };
    
    case 'UNPREPARE_SPELL':
      const pcsAfterUnprepare = new Map(state.playerCharacters);
      const pcForUnprepare = pcsAfterUnprepare.get(action.payload.characterId);
      if (pcForUnprepare && pcForUnprepare.spellcasting) {
        const preparedSpells = pcForUnprepare.spellcasting.preparedSpells || [];
        pcsAfterUnprepare.set(action.payload.characterId, {
          ...pcForUnprepare,
          spellcasting: {
            ...pcForUnprepare.spellcasting,
            preparedSpells: preparedSpells.filter(id => id !== action.payload.spellId)
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterUnprepare
      };
    
    case 'ADD_SPELL':
      const pcsAfterAddSpell = new Map(state.playerCharacters);
      const pcForAddSpell = pcsAfterAddSpell.get(action.payload.characterId);
      if (pcForAddSpell && pcForAddSpell.spellcasting) {
        const knownSpells = pcForAddSpell.spellcasting.knownSpells || [];
        pcsAfterAddSpell.set(action.payload.characterId, {
          ...pcForAddSpell,
          spellcasting: {
            ...pcForAddSpell.spellcasting,
            knownSpells: [...knownSpells, action.payload.spell]
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterAddSpell
      };
    
    case 'REMOVE_SPELL':
      const pcsAfterRemoveSpell = new Map(state.playerCharacters);
      const pcForRemoveSpell = pcsAfterRemoveSpell.get(action.payload.characterId);
      if (pcForRemoveSpell && pcForRemoveSpell.spellcasting) {
        const knownSpells = pcForRemoveSpell.spellcasting.knownSpells || [];
        const preparedSpells = pcForRemoveSpell.spellcasting.preparedSpells || [];
        pcsAfterRemoveSpell.set(action.payload.characterId, {
          ...pcForRemoveSpell,
          spellcasting: {
            ...pcForRemoveSpell.spellcasting,
            knownSpells: knownSpells.filter(spell => spell.id !== action.payload.spellId),
            preparedSpells: preparedSpells.filter(id => id !== action.payload.spellId)
          },
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterRemoveSpell
      };
    
    case 'CAST_SPELL': {
      const { characterId, spell, spellLevel, targets } = action.payload;
      const pcsAfterCast = new Map(state.playerCharacters);
      const pcForCast = pcsAfterCast.get(characterId);
      
      if (!pcForCast) return state;
      
      const updatedPC = { ...pcForCast };
      
      if (spellLevel > 0 && updatedPC.spellcasting) {
        const slot = updatedPC.spellcasting.spellSlots[spellLevel];
        if (slot && slot.current > 0) {
          updatedPC.spellcasting = {
            ...updatedPC.spellcasting,
            spellSlots: {
              ...updatedPC.spellcasting.spellSlots,
              [spellLevel]: {
                ...slot,
                current: slot.current - 1
              }
            }
          };
        } else {
          return state;
        }
      }
      
      updatedPC.updatedAt = Date.now();
      pcsAfterCast.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterCast
      };
    }
    
    // ========================================================================
    // SPELL CASTING ACTIONS (Phase 7)
    // ========================================================================
    
    case 'INITIATE_SPELL_CAST':
      return {
        ...state,
        spellCastingState: {
          active: true,
          casterId: action.payload.casterId,
          caster: action.payload.caster,
          spell: action.payload.spell,
          spellLevel: action.payload.spellLevel,
          casterStats: action.payload.casterStats,
          targetingMode: action.payload.targetingMode
        }
      };
    
    case 'COMPLETE_SPELL_CAST':
      return {
        ...state,
        spellCastingState: {
          active: false,
          casterId: null,
          caster: null,
          spell: null,
          spellLevel: null,
          casterStats: null,
          targetingMode: null
        }
      };
    
    case 'CANCEL_SPELL_CAST':
      return {
        ...state,
        spellCastingState: {
          active: false,
          casterId: null,
          caster: null,
          spell: null,
          spellLevel: null,
          casterStats: null,
          targetingMode: null
        }
      };
    
    // ========================================================================
    // STATUS EFFECT ACTIONS
    // ========================================================================
    
    case 'ADD_STATUS_EFFECT': {
      const { characterId, effect } = action.payload;
      const pcsAfterAddEffect = new Map(state.playerCharacters);
      const pcForAddEffect = pcsAfterAddEffect.get(characterId);
      
      if (!pcForAddEffect) return state;
      
      const statusEffects = pcForAddEffect.statusEffects || [];
      const updatedPC = {
        ...pcForAddEffect,
        statusEffects: [...statusEffects, {
          ...effect,
          id: effect.id || crypto.randomUUID(),
          appliedAt: Date.now()
        }],
        updatedAt: Date.now()
      };
      
      if (effect.modifiers?.ac) {
        const newAC = calculateAC(updatedPC);
        updatedPC.armorClass = {
          ...updatedPC.armorClass,
          total: newAC
        };
      }
      
      pcsAfterAddEffect.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterAddEffect
      };
    }
    
    case 'REMOVE_STATUS_EFFECT': {
      const { characterId, effectId } = action.payload;
      const pcsAfterRemoveEffect = new Map(state.playerCharacters);
      const pcForRemoveEffect = pcsAfterRemoveEffect.get(characterId);
      
      if (!pcForRemoveEffect) return state;
      
      const removedEffect = (pcForRemoveEffect.statusEffects || []).find(e => e.id === effectId);
      const updatedPC = {
        ...pcForRemoveEffect,
        statusEffects: (pcForRemoveEffect.statusEffects || []).filter(e => e.id !== effectId),
        updatedAt: Date.now()
      };
      
      if (removedEffect?.modifiers?.ac) {
        const newAC = calculateAC(updatedPC);
        updatedPC.armorClass = {
          ...updatedPC.armorClass,
          total: newAC
        };
      }
      
      pcsAfterRemoveEffect.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterRemoveEffect
      };
    }
    
    case 'UPDATE_EFFECT_DURATION': {
      const { characterId, effectId, duration } = action.payload;
      const pcsAfterUpdateDuration = new Map(state.playerCharacters);
      const pcForUpdateDuration = pcsAfterUpdateDuration.get(characterId);
      
      if (!pcForUpdateDuration) return state;
      
      const updatedPC = {
        ...pcForUpdateDuration,
        statusEffects: (pcForUpdateDuration.statusEffects || []).map(effect =>
          effect.id === effectId
            ? { ...effect, duration: duration !== undefined ? duration : Math.max(0, effect.duration - 1) }
            : effect
        ).filter(effect => effect.duration !== 0),
        updatedAt: Date.now()
      };
      
      pcsAfterUpdateDuration.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterUpdateDuration
      };
    }
    
    case 'CLEAR_STATUS_EFFECTS': {
      const { characterId } = action.payload;
      const pcsAfterClear = new Map(state.playerCharacters);
      const pcForClear = pcsAfterClear.get(characterId);
      
      if (!pcForClear) return state;
      
      const updatedPC = {
        ...pcForClear,
        statusEffects: [],
        updatedAt: Date.now()
      };
      
      const newAC = calculateAC(updatedPC);
      updatedPC.armorClass = {
        ...updatedPC.armorClass,
        total: newAC
      };
      
      pcsAfterClear.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterClear
      };
    }
    
    // ========================================================================
    // FEATURE ACTIONS
    // ========================================================================
    
    case 'ADD_PC_FEATURE':
      const pcsAfterAddFeature = new Map(state.playerCharacters);
      const pcForAddFeature = pcsAfterAddFeature.get(action.payload.characterId);
      if (pcForAddFeature) {
        const features = pcForAddFeature.features || [];
        pcsAfterAddFeature.set(action.payload.characterId, {
          ...pcForAddFeature,
          features: [...features, action.payload.feature],
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterAddFeature
      };
    
    case 'REMOVE_PC_FEATURE':
      const pcsAfterRemoveFeature = new Map(state.playerCharacters);
      const pcForRemoveFeature = pcsAfterRemoveFeature.get(action.payload.characterId);
      if (pcForRemoveFeature) {
        const features = pcForRemoveFeature.features || [];
        pcsAfterRemoveFeature.set(action.payload.characterId, {
          ...pcForRemoveFeature,
          features: features.filter(f => f.id !== action.payload.featureId),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterRemoveFeature
      };
    
    case 'USE_PC_FEATURE':
      const pcsAfterUseFeature = new Map(state.playerCharacters);
      const pcForUseFeature = pcsAfterUseFeature.get(action.payload.characterId);
      if (pcForUseFeature) {
        const features = pcForUseFeature.features || [];
        pcsAfterUseFeature.set(action.payload.characterId, {
          ...pcForUseFeature,
          features: features.map(feature =>
            feature.id === action.payload.featureId && feature.uses
              ? {
                  ...feature,
                  uses: {
                    ...feature.uses,
                    current: Math.max(0, feature.uses.current - 1)
                  }
                }
              : feature
          ),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterUseFeature
      };
    
    case 'RESTORE_PC_FEATURE':
      const pcsAfterRestoreFeature = new Map(state.playerCharacters);
      const pcForRestoreFeature = pcsAfterRestoreFeature.get(action.payload.characterId);
      if (pcForRestoreFeature) {
        const features = pcForRestoreFeature.features || [];
        pcsAfterRestoreFeature.set(action.payload.characterId, {
          ...pcForRestoreFeature,
          features: features.map(feature =>
            feature.id === action.payload.featureId && feature.uses
              ? {
                  ...feature,
                  uses: {
                    ...feature.uses,
                    current: feature.uses.max
                  }
                }
              : feature
          ),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterRestoreFeature
      };
    
    case 'SHORT_REST_FEATURES':
      const pcsAfterShortRestFeatures = new Map(state.playerCharacters);
      const pcForShortRestFeatures = pcsAfterShortRestFeatures.get(action.payload.characterId);
      if (pcForShortRestFeatures) {
        const features = pcForShortRestFeatures.features || [];
        pcsAfterShortRestFeatures.set(action.payload.characterId, {
          ...pcForShortRestFeatures,
          features: features.map(feature =>
            feature.uses && feature.uses.resetOn === 'short rest'
              ? {
                  ...feature,
                  uses: {
                    ...feature.uses,
                    current: feature.uses.max
                  }
                }
              : feature
          ),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterShortRestFeatures
      };
    
    case 'LONG_REST_FEATURES':
      const pcsAfterLongRestFeatures = new Map(state.playerCharacters);
      const pcForLongRestFeatures = pcsAfterLongRestFeatures.get(action.payload.characterId);
      if (pcForLongRestFeatures) {
        const features = pcForLongRestFeatures.features || [];
        pcsAfterLongRestFeatures.set(action.payload.characterId, {
          ...pcForLongRestFeatures,
          features: features.map(feature =>
            feature.uses && (feature.uses.resetOn === 'long rest' || feature.uses.resetOn === 'short rest')
              ? {
                  ...feature,
                  uses: {
                    ...feature.uses,
                    current: feature.uses.max
                  }
                }
              : feature
          ),
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterLongRestFeatures
      };
    
    case 'ADD_FEATURE': {
      const { characterId, feature } = action.payload;
      const pcsAfterAddFeature2 = new Map(state.playerCharacters);
      const pcForAddFeature2 = pcsAfterAddFeature2.get(characterId);
      
      if (!pcForAddFeature2) return state;
      
      const updatedPC = { ...pcForAddFeature2 };
      
      if (feature.type === 'class') {
        updatedPC.classFeatures = [...(updatedPC.classFeatures || []), feature];
      } else if (feature.type === 'racial') {
        updatedPC.racialTraits = [...(updatedPC.racialTraits || []), feature];
      } else {
        updatedPC.feats = [...(updatedPC.feats || []), feature];
      }
      
      updatedPC.updatedAt = Date.now();
      pcsAfterAddFeature2.set(characterId, updatedPC);
      
      return {
        ...state,
        playerCharacters: pcsAfterAddFeature2
      };
    }
    
    // ========================================================================
    // FAVORITES AND MISC
    // ========================================================================
    
    case 'ADD_FAVORITE': {
      const { pcId, favorite } = action.payload;
      return {
        ...state,
        playerCharacters: state.playerCharacters.map(pc =>
          pc.id === pcId
            ? {
                ...pc,
                favorites: [...(pc.favorites || []), {
                  ...favorite,
                  id: `fav-${Date.now()}-${Math.random()}`,
                  order: pc.favorites ? pc.favorites.length : 0
                }]
              }
            : pc
        )
      };
    }

    case 'REMOVE_FAVORITE': {
      const { pcId, favoriteId } = action.payload;
      return {
        ...state,
        playerCharacters: state.playerCharacters.map(pc =>
          pc.id === pcId
            ? {
                ...pc,
                favorites: (pc.favorites || [])
                  .filter(fav => fav.id !== favoriteId)
                  .map((fav, index) => ({ ...fav, order: index }))
              }
            : pc
        )
      };
    }

    case 'REORDER_FAVORITES': {
      const { pcId, favorites } = action.payload;
      return {
        ...state,
        playerCharacters: state.playerCharacters.map(pc =>
          pc.id === pcId
            ? {
                ...pc,
                favorites: favorites.map((fav, index) => ({ ...fav, order: index }))
              }
            : pc
        )
      };
    }

    case 'HEAL_PC': {
      const { pcId, amount } = action.payload;
      return {
        ...state,
        playerCharacters: state.playerCharacters.map(pc => {
          if (pc.id === pcId) {
            const newHp = Math.min(pc.maxHp, pc.currentHp + amount);
            return { ...pc, currentHp: newHp };
          }
          return pc;
        })
      };
    }
    
    // ========================================================================
    // PC SETTINGS ACTIONS - Phase 14
    // ========================================================================
    
    case 'UPDATE_PC_SETTINGS': {
      const { characterId, settings } = action.payload;
      const pcsAfterSettingsUpdate = new Map(state.playerCharacters);
      const pcForSettings = pcsAfterSettingsUpdate.get(characterId);
      
      if (pcForSettings) {
        pcsAfterSettingsUpdate.set(characterId, {
          ...pcForSettings,
          settings: {
            ...pcForSettings.settings,
            ...settings,
            display: {
              ...pcForSettings.settings?.display,
              ...settings.display
            },
            dice: {
              ...pcForSettings.settings?.dice,
              ...settings.dice
            },
            character: {
              ...pcForSettings.settings?.character,
              ...settings.character
            },
            advanced: {
              ...pcForSettings.settings?.advanced,
              ...settings.advanced
            }
          },
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterSettingsUpdate
      };
    }
    
    case 'IMPORT_PC_CHARACTER': {
      const { characterData, mode = 'replace' } = action.payload;
      const pcsAfterImport = new Map(state.playerCharacters);
      
      if (mode === 'replace') {
        pcsAfterImport.set(characterData.id, {
          ...characterData,
          updatedAt: Date.now()
        });
      } else if (mode === 'merge') {
        const existingPC = pcsAfterImport.get(characterData.id);
        if (!existingPC) {
          pcsAfterImport.set(characterData.id, characterData);
        }
      }
      
      localStorage.setItem('dnd5e_player_characters', JSON.stringify(Array.from(pcsAfterImport.entries())));
      
      return {
        ...state,
        playerCharacters: pcsAfterImport,
        activeCharacterId: characterData.id
      };
    }
    
    case 'EXPORT_PC_CHARACTER':
      return state;
    
    case 'RECALCULATE_CHARACTER': {
      const { characterId } = action.payload;
      const pcsAfterRecalc = new Map(state.playerCharacters);
      const pcToRecalc = pcsAfterRecalc.get(characterId);
      
      if (pcToRecalc) {
        const recalculatedPC = CharacterCalculator.recalculate(pcToRecalc);
        pcsAfterRecalc.set(characterId, recalculatedPC);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterRecalc
      };
    }
    
    case 'UPDATE_PC_XP': {
      const { characterId, experiencePoints } = action.payload;
      const pcsAfterXP = new Map(state.playerCharacters);
      const pcForXP = pcsAfterXP.get(characterId);
      
      if (pcForXP) {
        pcsAfterXP.set(characterId, {
          ...pcForXP,
          experiencePoints,
          updatedAt: Date.now()
        });
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterXP
      };
    }
    
    // ========================================================================
    // REMOVE CLASS/RACE/BACKGROUND
    // ========================================================================
    
    case 'REMOVE_CLASS_LEVEL': {
      const { characterId } = action.payload;
      const pcsAfterRemoveClass = new Map(state.playerCharacters);
      const pcForRemoveClass = pcsAfterRemoveClass.get(characterId);
      
      if (pcForRemoveClass) {
        let updatedPC = { ...pcForRemoveClass };

        if (updatedPC.classes && updatedPC.classes.length > 0) {
          const firstClass = updatedPC.classes[0];
          
          if (firstClass.level > 1) {
            const newLevel = firstClass.level - 1;
            
            if (updatedPC.classFeatures && Array.isArray(updatedPC.classFeatures)) {
                updatedPC.classFeatures = updatedPC.classFeatures.filter(feature => {
                    return !feature.level || feature.level <= newLevel;
                });
            }

            firstClass.level = newLevel;
            updatedPC.level = (updatedPC.level || 0) - 1;
          } else {
            updatedPC = revertSourceBonuses(updatedPC, 'class', firstClass.name);
            updatedPC.classes.shift();
            updatedPC.level = (updatedPC.level || 1) - 1;
            if (updatedPC.level < 1) updatedPC.level = 1;

            if (updatedPC.classes.length === 0) {
              updatedPC.class = null;
            } else {
              updatedPC.class = updatedPC.classes[0].name;
            }
          }
        } else if (updatedPC.class) {
          if (updatedPC.level > 1) {
             updatedPC.level -= 1;
          } else {
             updatedPC = revertSourceBonuses(updatedPC, 'class', updatedPC.class);
             updatedPC.class = null;
             updatedPC.level = 1;
          }
        }

        updatedPC.updatedAt = Date.now();
        
        const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
        pcsAfterRemoveClass.set(characterId, recalculatedPC);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterRemoveClass
      };
    }
    
    case 'REMOVE_RACE': {
      const { characterId } = action.payload;
      const pcsAfterRemoveRace = new Map(state.playerCharacters);
      const pcForRemoveRace = pcsAfterRemoveRace.get(characterId);
      
      if (pcForRemoveRace && pcForRemoveRace.race) {
        let updatedPC = revertSourceBonuses({ ...pcForRemoveRace }, 'race', pcForRemoveRace.race.name);
        
        updatedPC.race = null;
        updatedPC.updatedAt = Date.now();
        
        const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
        pcsAfterRemoveRace.set(characterId, recalculatedPC);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterRemoveRace
      };
    }
    
    case 'REMOVE_BACKGROUND': {
      const { characterId } = action.payload;
      const pcsAfterRemoveBackground = new Map(state.playerCharacters);
      const pcForRemoveBackground = pcsAfterRemoveBackground.get(characterId);
      
      if (pcForRemoveBackground && pcForRemoveBackground.background) {
        let updatedPC = revertSourceBonuses({ ...pcForRemoveBackground }, 'background', pcForRemoveBackground.background.name);
        
        updatedPC.background = null;
        updatedPC.updatedAt = Date.now();
        
        const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
        pcsAfterRemoveBackground.set(characterId, recalculatedPC);
      }
      
      return {
        ...state,
        playerCharacters: pcsAfterRemoveBackground
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
