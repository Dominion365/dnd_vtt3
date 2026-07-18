/**
 * Player Character Reducer - Handles all PC-related actions
 * This is the largest reducer handling character creation, updates, equipment, spells, etc.
 */

import { CharacterCalculator } from '../../../utils/characterCalculator';
import {
  extractRaceBonuses,
  applyBonuses,
  revertSourceBonuses,
  extractClassBonuses,
  extractBackgroundBonuses,
  extractFeatBonuses
} from '../../../utils/bonusEngine';
import { calculateAC } from '../../../models/PlayerCharacter';
import { getEquipSlotForItem } from '../../../utils/itemUtils';
import { bonusApplied, bonusError } from '../gameState';
import { getSpellScribingCost, normalizeSpellScrollLevel } from '../../../utils/spellScrollRules';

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
      let characterToAdd = { ...action.payload, updatedAt: Date.now() };

      // Only initialize gold in gauntlet mode during character selection phase (before tutorial fight)
      // Valid steps for gold initialization: 'intro', 'selection', 'story_intro'
      // In normal VTT mode (gauntletModeActive = false), preserve existing gold/inventory/equipment from character sheet
      const gauntletStep = state.gauntletState?.step || 'intro';
      const isBeforeTutorialFight = ['intro', 'selection', 'story_intro'].includes(gauntletStep);

      if (state.gauntletModeActive && characterToAdd.hudCorner && isBeforeTutorialFight) {
        const currentGold = characterToAdd.inventory?.gold || characterToAdd.inventory?.gp || characterToAdd.gold || 0;
        if (currentGold === 0) {
          // Initialize with 50 gold
          characterToAdd = {
            ...characterToAdd,
            inventory: {
              ...characterToAdd.inventory,
              gold: 50,
              gp: 50
            },
            gold: 50
          };
          console.log(`[ADD_PLAYER_CHARACTER] Initialized 50 gold for ${characterToAdd.name} in gauntlet mode (step: ${gauntletStep})`);
        }
      }

      pcsAfterAdd.set(action.payload.id, characterToAdd);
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
        const maxHitDice = pcForLongRest.hitDice?.max || pcForLongRest.hitDice?.total || 0;
        const currentHitDice = pcForLongRest.hitDice?.current || 0;
        // D&D 5e: Regain spent hit dice up to half your total (minimum 1)
        const spentHitDice = maxHitDice - currentHitDice;
        const hitDiceToRestore = Math.max(1, Math.floor(maxHitDice / 2));
        const restoredHitDice = Math.min(maxHitDice, currentHitDice + Math.min(hitDiceToRestore, spentHitDice));

        // Restore all spell slots to max
        const restoredSpellSlots = pcForLongRest.spellcasting?.spellSlots
          ? Object.fromEntries(
            Object.entries(pcForLongRest.spellcasting.spellSlots).map(([level, data]) => [
              level,
              typeof data === 'object'
                ? { ...data, current: data.max || 0 }
                : data
            ])
          )
          : undefined;

        // Restore all features (both 'short' and 'long' reset types, plus 'short rest' and 'long rest')
        const restoredFeatures = (pcForLongRest.features || []).map(feature => {
          if (feature.uses) {
            const resetType = feature.uses.resetOn?.toLowerCase() || '';
            if (resetType === 'long' || resetType === 'long rest' ||
              resetType === 'short' || resetType === 'short rest') {
              return {
                ...feature,
                uses: {
                  ...feature.uses,
                  current: feature.uses.max
                }
              };
            }
          }
          return feature;
        });

        pcsAfterLongRest.set(action.payload, {
          ...pcForLongRest,
          hitDice: {
            ...pcForLongRest.hitDice,
            current: restoredHitDice
          },
          spellcasting: pcForLongRest.spellcasting ? {
            ...pcForLongRest.spellcasting,
            spellSlots: restoredSpellSlots
          } : undefined,
          hitPoints: pcForLongRest.hitPoints ? {
            ...pcForLongRest.hitPoints,
            current: pcForLongRest.hitPoints.max
          } : undefined,
          features: restoredFeatures,
          // 2024 PHB: Long Rest removes 1 exhaustion level
          exhaustion: Math.max(0, (pcForLongRest.exhaustion || 0) - 1),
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

      // const { extractClassBonuses } = require('../../../utils/bonusEngine');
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

      // const { extractClassBonuses } = require('../../../utils/bonusEngine');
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

      // const { extractBackgroundBonuses } = require('../../../utils/bonusEngine');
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

      // const { extractBackgroundBonuses } = require('../../../utils/bonusEngine');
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

      // const { extractFeatBonuses } = require('../../../utils/bonusEngine');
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

      // const { extractFeatBonuses } = require('../../../utils/bonusEngine');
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
          utility: null, grenade: null,
          wondrous: []
        };
      }

      let targetSlot = slot;

      // DUAL WIELDING LOGIC
      // If equipping a weapon and slot is mainHand (default) or generic, check if we should use offHand
      const isWeapon = item.type === 'weapon' || (item.itemType === 'weapon') || (item.type === 'M' || item.type === 'R');
      if (isWeapon && (targetSlot === 'mainHand' || !targetSlot)) {
        const mainHandItem = updatedPC.equipment.mainHand;
        const offHandItem = updatedPC.equipment.offHand;

        if (mainHandItem && !offHandItem) {
          // Main hand full, off hand empty -> Equip to off hand
          targetSlot = 'offHand';
        } else if (mainHandItem && offHandItem) {
          // Both full -> Replace Main Hand (Standard behavior) but we could implement a prompt or swap logic here
          // For now, swapping Main Hand is the expected RPG behavior
          targetSlot = 'mainHand';
        } else {
          targetSlot = 'mainHand';
        }
      }

      // STRICT VALIDATION: Ensure item fits in target slot
      // This prevents "Armor in OffHand" bugs if logic above or UI failed
      // We import isItemCompatibleWithSlot dynamically or duplicate checks if import hard
      // For now, simple checks
      if (['mainHand', 'offHand'].includes(targetSlot)) {
        if (item.type === 'armor' && !['shield'].includes(item.subtype) && !['shield'].includes(item.type)) {
          console.warn(`[Reducer] Blocked attempt to equip Armor to ${targetSlot}`);
          return state; // Reject invalid equip
        }
      }

      const previousItem = updatedPC.equipment[targetSlot];
      const inventoryItems = updatedPC.inventory?.items || [];

      if (previousItem) {
        // Explicitly update the item in the inventory list to be unequipped
        // This prevents "Ghost" items that Recalculate thinks are still equipped
        const prevIndex = inventoryItems.findIndex(i => i.id === previousItem.id);
        if (prevIndex >= 0) {
          inventoryItems[prevIndex] = {
            ...inventoryItems[prevIndex],
            equipped: false,
            equippedSlot: null
          };
        } else {
          // Edge case: Item wasn't in inventory? Add it back.
          inventoryItems.push({
            ...previousItem,
            equipped: false,
            equippedSlot: null
          });
        }
        updatedPC.equipment[targetSlot] = null;
      }

      const equippedItem = { ...item, equipped: true, equippedSlot: targetSlot };

      if (targetSlot === 'wondrous') {
        updatedPC.equipment.wondrous = [...(updatedPC.equipment.wondrous || []), equippedItem];
      } else {
        updatedPC.equipment[targetSlot] = equippedItem;
      }

      // Update inventory: Replace if exists, Add if it's a new item (from compendium)
      // Note: inventoryItems is likely mutated/same ref as currentItems above? NO, we redeclared.
      // Let's rely on consistent usage of 'inventoryItems' we defined above.
      const itemIndex = inventoryItems.findIndex(invItem => invItem.id === item.id);

      if (itemIndex >= 0) {
        inventoryItems[itemIndex] = equippedItem;
      } else {
        inventoryItems.push(equippedItem);
      }

      updatedPC.inventory = {
        ...(updatedPC.inventory || {}),
        items: inventoryItems
      };

      updatedPC.inventory = {
        ...(updatedPC.inventory || {}),
        items: inventoryItems
      };

      console.log(`[Reducer] Successfully equipped "${item.name}" in slot "${targetSlot}"`);

      // Always recalculate stats (AC, weight, etc.) after equipping
      const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
      pcsAfterEquip.set(characterId, recalculatedPC);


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
            // Essential: Preserve original item data to prevent "Unknown Type" bugs in lists
            const unequippedItem = {
              ...item,
              equipped: false,
              equippedSlot: null,
              // Reset any transient equipped state but keep core props
            };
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

      // Always recalculate stats (AC, weight, etc.) after unequipping
      // This fixes the bug where unequipped armor didn't update total AC immediately
      const recalculatedPC = CharacterCalculator.recalculate(updatedPC);
      pcsAfterUnequip.set(characterId, recalculatedPC);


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
        const newItemsContent = action.payload.items || (action.payload.item ? [action.payload.item] : []);

        // Log weight for debugging
        const addedWeight = newItemsContent.reduce((sum, item) => sum + (item.weight || 0) * (item.quantity || 1), 0);
        console.log(`[ADD_INVENTORY_ITEM] Adding ${newItemsContent.length} items to ${pcForAddItem.name}. Total added weight: ${addedWeight} lbs`);

        pcsAfterAddItem.set(action.payload.characterId, CharacterCalculator.recalculate({
          ...pcForAddItem,
          inventory: {
            ...pcForAddItem.inventory,
            items: [...items, ...newItemsContent]
          },
          updatedAt: Date.now()
        }));
      }
      return {
        ...state,
        playerCharacters: pcsAfterAddItem
      };

    case 'CONSUME_INVENTORY_ITEM': {
      const { characterId, itemId } = action.payload;
      const consumeItem = (items = []) => {
        const item = items.find(entry => entry.id === itemId);
        if (!item) return items;
        if ((item.quantity || 1) > 1) {
          return items.map(entry => entry.id === itemId
            ? { ...entry, quantity: entry.quantity - 1 }
            : entry);
        }
        return items.filter(entry => entry.id !== itemId);
      };
      const updateInventory = (entity) => {
        if (!entity || entity.id !== characterId) return entity;
        return {
          ...entity,
          inventory: {
            ...entity.inventory,
            items: consumeItem(entity.inventory?.items || entity.items || [])
          },
          items: consumeItem(entity.items || []),
          updatedAt: Date.now()
        };
      };
      const playerCharacters = new Map(state.playerCharacters);
      const playerCharacter = playerCharacters.get(characterId);
      if (playerCharacter) {
        playerCharacters.set(characterId, CharacterCalculator.recalculate(updateInventory(playerCharacter)));
      }

      return {
        ...state,
        playerCharacters,
        characters: (state.characters || []).map(updateInventory),
        turnOrder: (state.turnOrder || []).map(updateInventory)
      };
    }

    case 'ACTIVATE_STRONGHOLD_COMBAT_ABILITY': {
      const { characterId, ability, mode } = action.payload;
      const updateCharacter = character => {
        if (!character || character.id !== characterId || !character.strongholdCombat) return character;
        const combat = { ...character.strongholdCombat };

        if (ability === 'training') {
          if ((combat.trainingUses || 0) <= 0) return character;
          combat.trainingUses -= 1;
          if (combat.training === 'offense') combat.nextAttackAdvantage = true;
          if (combat.training === 'defense') combat.nextIncomingDisadvantage = true;
          if (combat.training === 'mobility') combat.ignoreOpportunityAttacks = true;
        } else if (ability === 'empowerSpell') {
          if ((combat.empowerSpellUses || 0) <= 0) return character;
          combat.empowerSpellUses -= 1;
          combat.spellEmpowerQueued = mode || 'save-dc';
        } else if (ability === 'sharedAttackAdvantage' || ability === 'oathReroll' || ability === 'boundReroll') {
          if (ability === 'boundReroll') {
            if ((combat.boundHeroRerolls || 0) <= 0) return character;
            combat.boundHeroRerolls -= 1;
          }
          combat.nextAttackAdvantage = true;
        } else if (ability === 'bardicInspiration') {
          combat.nextAttackBonusDie = mode || combat.bardicInspirationDie || '1d4';
        } else if (ability === 'damageReroll') {
          if ((combat.damageRerolls || 0) <= 0) return character;
          combat.damageRerolls -= 1;
          combat.rerollLowDamageDie = true;
        } else {
          return character;
        }
        return { ...character, strongholdCombat: combat };
      };

      const updatedPlayers = new Map(state.playerCharacters);
      const player = updatedPlayers.get(characterId);
      if (player) updatedPlayers.set(characterId, updateCharacter(player));

      return {
        ...state,
        playerCharacters: updatedPlayers,
        characters: (state.characters || []).map(updateCharacter),
        turnOrder: (state.turnOrder || []).map(updateCharacter)
      };
    }

    case 'CLEAR_STRONGHOLD_COMBAT_FLAG': {
      const { characterId, flag } = action.payload;
      const clearFlag = character => character?.id === characterId && character.strongholdCombat
        ? { ...character, strongholdCombat: { ...character.strongholdCombat, [flag]: false } }
        : character;
      const players = new Map(state.playerCharacters);
      if (players.has(characterId)) players.set(characterId, clearFlag(players.get(characterId)));
      return {
        ...state,
        playerCharacters: players,
        characters: (state.characters || []).map(clearFlag),
        turnOrder: (state.turnOrder || []).map(clearFlag)
      };
    }

    case 'REMOVE_INVENTORY_ITEM':
      const pcsAfterRemoveItem = new Map(state.playerCharacters);
      const pcForRemoveItem = pcsAfterRemoveItem.get(action.payload.characterId);
      if (pcForRemoveItem) {
        const items = pcForRemoveItem.inventory?.items || [];
        const updatedPC = {
          ...pcForRemoveItem,
          inventory: {
            ...pcForRemoveItem.inventory,
            items: items.filter(item => item.id !== action.payload.itemId)
          },
          updatedAt: Date.now()
        };

        // CLEAR PHANTOM EQUIPMENT BUG: Remove from equipment slots if equipped
        if (updatedPC.equipment) {
          Object.keys(updatedPC.equipment).forEach(slot => {
            if (slot === 'wondrous') {
              updatedPC.equipment.wondrous = (updatedPC.equipment.wondrous || []).filter(
                item => item.id !== action.payload.itemId
              );
            } else if (updatedPC.equipment[slot] && updatedPC.equipment[slot].id === action.payload.itemId) {
              updatedPC.equipment[slot] = null;
            }
          });
        }

        pcsAfterRemoveItem.set(action.payload.characterId, CharacterCalculator.recalculate(updatedPC));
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
        pcsAfterUpdateItem.set(action.payload.characterId, CharacterCalculator.recalculate({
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
        }));
      }
      return {
        ...state,
        playerCharacters: pcsAfterUpdateItem
      };

    case 'TOGGLE_EQUIPMENT': {
      // Old behavior just flipped item.equipped without updating pc.equipment[slot].
      // That left orphaned "ghost-equipped" items: a second armor would set
      // equipped:true but never claim the slot, so the inventory list (which
      // hides equipped items) and the slot UI (which shows only one) both
      // stopped rendering it — the item appeared to vanish. Now we route
      // through the same slot-aware logic as EQUIP_ITEM / UNEQUIP_ITEM.
      const { characterId, itemId } = action.payload;
      const pcsAfterToggleEquip = new Map(state.playerCharacters);
      let pcForToggleEquip = pcsAfterToggleEquip.get(characterId);
      if (!pcForToggleEquip) return state;

      // Self-heal any pre-existing orphans (items flagged equipped but not
      // present in any equipment slot — left over from the old buggy toggle).
      if (pcForToggleEquip.inventory?.items && pcForToggleEquip.equipment) {
        const slotIds = new Set();
        Object.entries(pcForToggleEquip.equipment).forEach(([slotKey, slotVal]) => {
          if (slotKey === 'wondrous') (slotVal || []).forEach(i => slotIds.add(i.id));
          else if (slotVal) slotIds.add(slotVal.id);
        });
        let healed = false;
        const healedItems = pcForToggleEquip.inventory.items.map(i => {
          if (i.equipped && !slotIds.has(i.id)) {
            healed = true;
            return { ...i, equipped: false, equippedSlot: null };
          }
          return i;
        });
        if (healed) {
          pcForToggleEquip = {
            ...pcForToggleEquip,
            inventory: { ...pcForToggleEquip.inventory, items: healedItems },
          };
        }
      }

      const items = pcForToggleEquip.inventory?.items || [];
      const targetItem = items.find(i => i.id === itemId);
      if (!targetItem) return state;

      const equipment = pcForToggleEquip.equipment || {
        armor: null, shield: null, mainHand: null, offHand: null,
        ring1: null, ring2: null, necklace: null, cloak: null,
        boots: null, gloves: null, belt: null, headband: null,
        utility: null, grenade: null, wondrous: []
      };

      // Locate the slot this item is currently sitting in (if any).
      const findCurrentSlot = () => {
        for (const [slotKey, slotVal] of Object.entries(equipment)) {
          if (slotKey === 'wondrous') {
            if ((slotVal || []).some(i => i.id === itemId)) return 'wondrous';
          } else if (slotVal && slotVal.id === itemId) {
            return slotKey;
          }
        }
        return null;
      };
      const currentSlot = findCurrentSlot();

      if (currentSlot) {
        // ── Unequip ────────────────────────────────────────────────────
        const newEquipment = { ...equipment };
        if (currentSlot === 'wondrous') {
          newEquipment.wondrous = (newEquipment.wondrous || []).filter(i => i.id !== itemId);
        } else {
          newEquipment[currentSlot] = null;
        }
        const updatedItems = items.map(i =>
          i.id === itemId ? { ...i, equipped: false, equippedSlot: null } : i
        );
        pcsAfterToggleEquip.set(characterId, CharacterCalculator.recalculate({
          ...pcForToggleEquip,
          equipment: newEquipment,
          inventory: { ...pcForToggleEquip.inventory, items: updatedItems },
          updatedAt: Date.now(),
        }));
        return { ...state, playerCharacters: pcsAfterToggleEquip };
      }

      // ── Equip ──────────────────────────────────────────────────────────
      let targetSlot = getEquipSlotForItem(targetItem);
      // Ring fallback: if ring1 is full and ring2 is empty, use ring2.
      if (targetSlot === 'ring1' && equipment.ring1 && !equipment.ring2) {
        targetSlot = 'ring2';
      }
      // Weapon fallback: main hand full, off hand empty → off hand.
      if (targetSlot === 'mainHand' && equipment.mainHand && !equipment.offHand) {
        targetSlot = 'offHand';
      }
      if (!targetSlot) {
        console.warn('[TOGGLE_EQUIPMENT] No equippable slot for item', targetItem.name);
        return state;
      }

      const newEquipment = { ...equipment };
      const newItems = [...items];
      const equippedItem = { ...targetItem, equipped: true, equippedSlot: targetSlot };

      if (targetSlot === 'wondrous') {
        newEquipment.wondrous = [...(newEquipment.wondrous || []), equippedItem];
      } else {
        // Push whatever was in this slot back to inventory as unequipped.
        const previousItem = newEquipment[targetSlot];
        if (previousItem) {
          const prevIdx = newItems.findIndex(i => i.id === previousItem.id);
          if (prevIdx >= 0) {
            newItems[prevIdx] = { ...newItems[prevIdx], equipped: false, equippedSlot: null };
          } else {
            newItems.push({ ...previousItem, equipped: false, equippedSlot: null });
          }
        }
        newEquipment[targetSlot] = equippedItem;
      }

      // Mark the equipped item in inventory.
      const targetIdx = newItems.findIndex(i => i.id === itemId);
      if (targetIdx >= 0) {
        newItems[targetIdx] = equippedItem;
      } else {
        newItems.push(equippedItem);
      }

      pcsAfterToggleEquip.set(characterId, CharacterCalculator.recalculate({
        ...pcForToggleEquip,
        equipment: newEquipment,
        inventory: { ...pcForToggleEquip.inventory, items: newItems },
        updatedAt: Date.now(),
      }));
      return { ...state, playerCharacters: pcsAfterToggleEquip };
    }

    case 'UPDATE_PC_CURRENCY':
      const pcsAfterCurrency = new Map(state.playerCharacters);
      const pcForCurrency = pcsAfterCurrency.get(action.payload.characterId);
      if (pcForCurrency) {
        const value = action.payload.value;
        pcsAfterCurrency.set(action.payload.characterId, {
          ...pcForCurrency,
          inventory: {
            ...pcForCurrency.inventory,
            gold: value,
            gp: value
          },
          gold: value,
          updatedAt: Date.now()
        });
      }
      return {
        ...state,
        playerCharacters: pcsAfterCurrency
      };

    case 'TRANSFER_GOLD': {
      // Transfer gold between two player characters
      const { fromId, toId, amount } = action.payload;
      const pcsAfterTransfer = new Map(state.playerCharacters);
      const fromPC = pcsAfterTransfer.get(fromId);
      const toPC = pcsAfterTransfer.get(toId);

      if (!fromPC || !toPC || amount <= 0) {
        console.warn('[TRANSFER_GOLD] Invalid transfer:', { fromId, toId, amount });
        return state;
      }

      // Get current gold amounts (check multiple possible locations)
      const fromGold = fromPC.inventory?.gold || fromPC.inventory?.gp || fromPC.gold || 0;
      const toGold = toPC.inventory?.gold || toPC.inventory?.gp || toPC.gold || 0;

      // Validate sender has enough gold
      if (fromGold < amount) {
        console.warn('[TRANSFER_GOLD] Insufficient gold:', { fromGold, amount });
        return state;
      }

      // Update sender
      pcsAfterTransfer.set(fromId, {
        ...fromPC,
        inventory: {
          ...fromPC.inventory,
          gold: fromGold - amount,
          gp: fromGold - amount // Update both for compatibility
        },
        gold: fromGold - amount, // Also update top-level
        updatedAt: Date.now()
      });

      // Update recipient
      pcsAfterTransfer.set(toId, {
        ...toPC,
        inventory: {
          ...toPC.inventory,
          gold: toGold + amount,
          gp: toGold + amount // Update both for compatibility
        },
        gold: toGold + amount, // Also update top-level
        updatedAt: Date.now()
      });

      console.log(`[TRANSFER_GOLD] Transferred ${amount} GP from ${fromPC.name} to ${toPC.name}`);

      return {
        ...state,
        playerCharacters: pcsAfterTransfer
      };
    }

    case 'TRANSFER_ITEM': {
      // Transfer an item between two player characters
      // In Gauntlet mode, items may be in state.characters instead of playerCharacters
      const { fromId, toId, itemId } = action.payload;
      const pcsAfterItemTransfer = new Map(state.playerCharacters);

      // Get characters from playerCharacters Map
      let fromPC = pcsAfterItemTransfer.get(fromId);
      let toPC = pcsAfterItemTransfer.get(toId);

      // Also check state.characters array for the data (Gauntlet mode uses this)
      const fromCharacter = state.characters?.find(c => c.id === fromId);
      const toCharacter = state.characters?.find(c => c.id === toId);

      // Merge data - prefer state.characters for inventory since that's where gauntlet items are stored
      const fromInventoryItems = fromCharacter?.inventory?.items || fromPC?.inventory?.items || [];
      const toInventoryItems = toCharacter?.inventory?.items || toPC?.inventory?.items || [];

      if (!fromPC && !fromCharacter) {
        console.warn('[TRANSFER_ITEM] Sender character not found:', fromId);
        return state;
      }

      if (!toPC && !toCharacter) {
        console.warn('[TRANSFER_ITEM] Recipient character not found:', toId);
        return state;
      }

      // Find the item in sender's inventory
      const itemToTransfer = fromInventoryItems.find(item => item.id === itemId);

      if (!itemToTransfer) {
        console.warn('[TRANSFER_ITEM] Item not found in sender inventory:', itemId, 'Available items:', fromInventoryItems.map(i => i.id));
        return state;
      }

      // Handle partial quantity transfer
      const transferQuantity = action.payload.quantity || itemToTransfer.quantity || 1;
      const totalQuantity = itemToTransfer.quantity || 1;

      let updatedFromItems;
      let transferredItem;

      if (transferQuantity < totalQuantity) {
        // Decrease quantity for the sender
        updatedFromItems = fromInventoryItems.map(item =>
          item.id === itemId
            ? { ...item, quantity: totalQuantity - transferQuantity }
            : item
        );
        // Create a new item copy for the recipient with the specified quantity
        transferredItem = {
          ...itemToTransfer,
          id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, // New ID for the split stack
          quantity: transferQuantity,
          equipped: false,
          equippedSlot: null
        };
      } else {
        // Full transfer: remove item from sender
        updatedFromItems = fromInventoryItems.filter(item => item.id !== itemId);
        transferredItem = { ...itemToTransfer, equipped: false, equippedSlot: null };
      }

      // Add item to recipient's inventory (or merge if same name/type)
      // For now, just add as a new item instance to be simple and safe
      const updatedToItems = [...toInventoryItems, transferredItem];

      // Update playerCharacters Map
      if (fromPC) {
        let updatedPC = {
          ...fromPC,
          inventory: {
            ...fromPC.inventory,
            items: updatedFromItems
          },
          updatedAt: Date.now()
        };

        // If the item was equipped, remove it from the equipment slot too
        if (updatedPC.equipment && itemToTransfer.equipped) {
          Object.keys(updatedPC.equipment).forEach(slot => {
            if (slot === 'wondrous') {
              updatedPC.equipment.wondrous = (updatedPC.equipment.wondrous || []).filter(
                item => item.id !== itemId
              );
            } else if (updatedPC.equipment[slot] && updatedPC.equipment[slot].id === itemId) {
              updatedPC.equipment[slot] = null;
            }
          });
        }

        pcsAfterItemTransfer.set(fromId, CharacterCalculator.recalculate(updatedPC));
      }

      if (toPC) {
        pcsAfterItemTransfer.set(toId, CharacterCalculator.recalculate({
          ...toPC,
          inventory: {
            ...toPC.inventory,
            items: updatedToItems
          },
          updatedAt: Date.now()
        }));
      }

      // Also update state.characters array for Gauntlet mode
      let updatedCharacters = state.characters;
      if (fromCharacter || toCharacter) {
        updatedCharacters = (state.characters || []).map(char => {
          if (char.id === fromId) {
            return {
              ...char,
              inventory: {
                ...char.inventory,
                items: updatedFromItems
              }
            };
          }
          if (char.id === toId) {
            return {
              ...char,
              inventory: {
                ...char.inventory,
                items: updatedToItems
              }
            };
          }
          return char;
        });
      }

      console.log(`[TRANSFER_ITEM] Transferred ${itemToTransfer.name} from ${fromPC?.name || fromCharacter?.name} to ${toPC?.name || toCharacter?.name}`);

      return {
        ...state,
        playerCharacters: pcsAfterItemTransfer,
        characters: updatedCharacters
      };
    }

    case 'TRANSCRIBE_SPELL_SCROLL': {
      // Wizard copies a spell scroll to their spellbook
      // This: 1) Deducts gold cost, 2) Adds spell to knownSpells, 3) Removes scroll from inventory
      const { characterId, scrollItem, spellName, spellLevel, school } = action.payload;
      const normalizedSpellLevel = normalizeSpellScrollLevel(spellLevel);
      const cost = getSpellScribingCost(normalizedSpellLevel);
      const pcsAfterTranscribe = new Map(state.playerCharacters);

      // Get character from playerCharacters Map
      let pc = pcsAfterTranscribe.get(characterId);

      // Also check state.characters array for Gauntlet mode
      const charFromState = state.characters?.find(c => c.id === characterId);

      if (!pc && !charFromState) {
        console.warn('[TRANSCRIBE_SPELL_SCROLL] Character not found:', characterId);
        return state;
      }

      // Get current gold (check multiple places)
      const currentGold = pc?.inventory?.gold || pc?.inventory?.gp || pc?.gold ||
        charFromState?.inventory?.gold || charFromState?.inventory?.gp || charFromState?.gold || 0;

      // Validate enough gold
      if (currentGold < cost) {
        console.warn('[TRANSCRIBE_SPELL_SCROLL] Insufficient gold:', { currentGold, cost });
        return state;
      }

      // Get current inventory items
      const currentItems = charFromState?.inventory?.items || pc?.inventory?.items || [];

      // Get current known spells
      const currentKnownSpells = charFromState?.spellcasting?.knownSpells || pc?.spellcasting?.knownSpells || [];

      // Check if spell already known
      const alreadyKnown = currentKnownSpells.some(spell =>
        spell.name?.toLowerCase() === spellName.toLowerCase()
      );

      if (alreadyKnown) {
        console.warn('[TRANSCRIBE_SPELL_SCROLL] Spell already known:', spellName);
        return state;
      }

      // Create the new spell entry for the spellbook
      const sourceSpell = scrollItem.spellData || scrollItem.spell || {};
      const newSpell = {
        ...sourceSpell,
        id: `spell-${spellName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
        name: spellName,
        level: normalizedSpellLevel,
        school: school || sourceSpell.school || scrollItem.school || 'unknown',
        source: 'Transcribed from scroll',
        // Copy relevant data from scroll if available
        time: sourceSpell.time || scrollItem.time || [{ number: 1, unit: 'action' }],
        range: sourceSpell.range || scrollItem.range || { type: 'point', distance: { type: 'feet', amount: 60 } },
        components: sourceSpell.components || scrollItem.components || { v: true, s: true },
        duration: sourceSpell.duration || scrollItem.duration || [{ type: 'instant' }],
        entries: sourceSpell.entries || scrollItem.entries ||
          (scrollItem.effect ? [scrollItem.effect] : [`${spellName} spell effect`]),
        // Mark as from transcription
        transcribed: true,
        transcribedAt: Date.now()
      };

      // Remove scroll from inventory
      const updatedItems = currentItems.filter(item => item.id !== scrollItem.id);

      // Deduct gold and add spell
      const newGold = currentGold - cost;
      const updatedKnownSpells = [...currentKnownSpells, newSpell];

      // Update playerCharacters Map
      if (pc) {
        pcsAfterTranscribe.set(characterId, {
          ...pc,
          inventory: {
            ...pc.inventory,
            gold: newGold,
            gp: newGold,
            items: updatedItems
          },
          gold: newGold,
          spellcasting: {
            ...pc.spellcasting,
            knownSpells: updatedKnownSpells
          },
          updatedAt: Date.now()
        });
      }

      // Also update state.characters array for Gauntlet mode
      let updatedCharacters = state.characters;
      if (charFromState) {
        updatedCharacters = (state.characters || []).map(char => {
          if (char.id === characterId) {
            return {
              ...char,
              inventory: {
                ...char.inventory,
                gold: newGold,
                gp: newGold,
                items: updatedItems
              },
              gold: newGold,
              spellcasting: {
                ...char.spellcasting,
                knownSpells: updatedKnownSpells
              }
            };
          }
          return char;
        });
      }

      console.log(`[TRANSCRIBE_SPELL_SCROLL] ${pc?.name || charFromState?.name} transcribed ${spellName} for ${cost} gp`);

      return {
        ...state,
        playerCharacters: pcsAfterTranscribe,
        characters: updatedCharacters
      };
    }

    case 'CONSUME_SCRIPTORIUM_CAST': {
      const { characterId, spellId } = action.payload;
      const consumePreparedCast = entity => {
        if (!entity || entity.id !== characterId) return entity;
        const knownSpells = entity.spellcasting?.knownSpells || [];
        const hasAvailableCast = knownSpells.some(spell => (
          spell.id === spellId &&
          spell._castFromScriptorium === true &&
          (spell._scriptoriumUsesRemaining || 0) > 0
        ));
        if (!hasAvailableCast) return entity;
        return {
          ...entity,
          spellcasting: {
            ...entity.spellcasting,
            knownSpells: knownSpells.map(spell => spell.id === spellId
              ? { ...spell, _scriptoriumUsesRemaining: 0 }
              : spell)
          }
        };
      };

      const players = new Map(state.playerCharacters);
      if (players.has(characterId)) players.set(characterId, consumePreparedCast(players.get(characterId)));
      return {
        ...state,
        playerCharacters: players,
        characters: (state.characters || []).map(consumePreparedCast),
        turnOrder: (state.turnOrder || []).map(consumePreparedCast)
      };
    }

    case 'OFFER_POTION_TO_ALLY': {
      // Offer a healing potion to another character
      // This stores the pending offer in state so the target character's HUD can show the acceptance popup
      const { giverId, targetId, item, giverName, giverToken } = action.payload;

      console.log(`[OFFER_POTION_TO_ALLY] ${giverName} offering ${item.name} to target ${targetId}`);

      return {
        ...state,
        pendingPotionOffer: {
          giverId,
          targetId,
          item,
          giverName,
          giverToken: giverToken || null,
          potionName: item.name,
          potionHealing: item.healing,
          potionIcon: item.icon || '🧪',
          timestamp: Date.now()
        }
      };
    }

    case 'CANCEL_POTION_OFFER': {
      // Cancel the pending potion offer (timeout or decline)
      console.log('[CANCEL_POTION_OFFER] Potion offer cancelled');
      return {
        ...state,
        pendingPotionOffer: null
      };
    }

    case 'GIVE_POTION_TO_ALLY': {
      // Give a healing potion to another character (either accepted or target is dying/unconscious)
      // This: 1) Applies healing to target, 2) Removes item from giver's inventory, 3) Costs an ACTION
      const { giverId, targetId, item, healing } = action.payload;
      const pcsAfterGivePotion = new Map(state.playerCharacters);

      // Get giver from playerCharacters Map and state.characters
      let giverPC = pcsAfterGivePotion.get(giverId);
      const giverFromState = state.characters?.find(c => c.id === giverId);

      // Get target from playerCharacters Map and state.characters
      let targetPC = pcsAfterGivePotion.get(targetId);
      const targetFromState = state.characters?.find(c => c.id === targetId);

      if (!giverPC && !giverFromState) {
        console.warn('[GIVE_POTION_TO_ALLY] Giver not found:', giverId);
        return { ...state, pendingPotionOffer: null };
      }

      if (!targetPC && !targetFromState) {
        console.warn('[GIVE_POTION_TO_ALLY] Target not found:', targetId);
        return { ...state, pendingPotionOffer: null };
      }

      // Get giver's inventory items
      const giverItems = giverFromState?.inventory?.items || giverPC?.inventory?.items || [];

      // Find the item to use
      const itemToUse = giverItems.find(i => i.id === item.id);
      if (!itemToUse) {
        console.warn('[GIVE_POTION_TO_ALLY] Item not found in giver inventory:', item.id);
        return { ...state, pendingPotionOffer: null };
      }

      // Calculate healing
      let healedAmount = 0;
      const healingValue = healing || item.healing;
      if (healingValue) {
        const diceMatch = healingValue.match(/(\d+)d(\d+)(?:\+(\d+))?/i);
        if (diceMatch) {
          const strongholdBonusDice = (pc || charFromState)?.strongholdCombat?.potionBonusDice || 0;
          const isHealingPotion = /potion/i.test(itemToUse.name || itemToUse.type || '');
          const numDice = (parseInt(diceMatch[1]) || 1) + (isHealingPotion ? strongholdBonusDice : 0);
          const dieSize = parseInt(diceMatch[2]) || 4;
          const bonus = parseInt(diceMatch[3]) || 0;

          for (let i = 0; i < numDice; i++) {
            healedAmount += Math.floor(Math.random() * dieSize) + 1;
          }
          healedAmount += bonus;
        } else {
          healedAmount = parseInt(healingValue) || 0;
        }
      }

      // Remove item from giver's inventory or reduce quantity
      let updatedGiverItems;
      if (itemToUse.quantity && itemToUse.quantity > 1) {
        updatedGiverItems = giverItems.map(i =>
          i.id === item.id
            ? { ...i, quantity: i.quantity - 1 }
            : i
        );
      } else {
        updatedGiverItems = giverItems.filter(i => i.id !== item.id);
      }

      // Get target's current HP
      const targetCurrentHP = targetFromState?.hitPoints?.current ?? targetFromState?.currentHp ??
        targetPC?.hitPoints?.current ?? targetPC?.currentHp ?? 0;
      const targetMaxHP = targetFromState?.hitPoints?.max ?? targetFromState?.maxHp ??
        targetPC?.hitPoints?.max ?? targetPC?.maxHp ?? targetCurrentHP;

      // Apply healing (cap at max HP)
      const newTargetHP = Math.min(targetMaxHP, targetCurrentHP + healedAmount);

      // If target was at 0 HP (dying), reset death saves
      const wasAtZeroHP = targetCurrentHP <= 0;

      // Update giver in playerCharacters Map
      if (giverPC) {
        pcsAfterGivePotion.set(giverId, {
          ...giverPC,
          inventory: {
            ...giverPC.inventory,
            items: updatedGiverItems
          },
          updatedAt: Date.now()
        });
      }

      // Update target in playerCharacters Map
      if (targetPC) {
        const updatedTargetPC = {
          ...targetPC,
          hitPoints: {
            ...targetPC.hitPoints,
            current: newTargetHP
          },
          currentHp: newTargetHP,
          updatedAt: Date.now()
        };

        // Reset death saves if was at 0 HP
        if (wasAtZeroHP) {
          updatedTargetPC.deathSaves = { successes: 0, failures: 0 };
        }

        pcsAfterGivePotion.set(targetId, updatedTargetPC);
      }

      // Update state.characters array for Gauntlet mode
      let updatedCharacters = state.characters;
      if (giverFromState || targetFromState) {
        updatedCharacters = (state.characters || []).map(char => {
          if (char.id === giverId) {
            return {
              ...char,
              inventory: {
                ...char.inventory,
                items: updatedGiverItems
              }
            };
          }
          if (char.id === targetId) {
            const updatedChar = {
              ...char,
              hitPoints: {
                ...char.hitPoints,
                current: newTargetHP
              },
              currentHp: newTargetHP
            };

            // Reset death saves if was at 0 HP
            if (wasAtZeroHP) {
              updatedChar.deathSaves = { successes: 0, failures: 0 };
            }

            return updatedChar;
          }
          return char;
        });
      }

      const giverName = giverPC?.name || giverFromState?.name || 'Character';
      const targetName = targetPC?.name || targetFromState?.name || 'Ally';

      console.log(`[GIVE_POTION_TO_ALLY] ${giverName} gave ${item.name} to ${targetName}, healed ${healedAmount} HP`);

      // Also update turnOrder for initiative tracking
      let updatedTurnOrder = state.turnOrder;
      if (state.turnOrder && state.turnOrder.length > 0) {
        updatedTurnOrder = state.turnOrder.map(entity => {
          if (entity.id === targetId) {
            const updatedEntity = {
              ...entity,
              hp: newTargetHP,
              hitPoints: entity.hitPoints ? {
                ...entity.hitPoints,
                current: newTargetHP
              } : undefined
            };

            // Reset death saves if was at 0 HP
            if (wasAtZeroHP) {
              updatedEntity.deathSaves = { successes: 0, failures: 0 };
            }

            return updatedEntity;
          }
          return entity;
        });
      }

      // Clear pendingDeathSave if the revived character had one pending
      let newPendingDeathSave = state.pendingDeathSave;
      if (wasAtZeroHP && newPendingDeathSave?.characterId === targetId) {
        newPendingDeathSave = null;
      }

      return {
        ...state,
        playerCharacters: pcsAfterGivePotion,
        characters: updatedCharacters,
        turnOrder: updatedTurnOrder,
        pendingPotionOffer: null,
        pendingDeathSave: newPendingDeathSave,
        // Show result popup for feedback
        actionResultPopup: {
          actorName: giverName,
          actionName: 'Give Potion',
          actionIcon: '🧪',
          result: `Gave ${item.name} to ${targetName}! Healed ${healedAmount} HP!`,
          isSuccess: true,
          targetName,
          healedAmount,
          timestamp: Date.now()
        }
      };
    }

    case 'USE_CONSUMABLE': {
      // Use a consumable item (potion, etc.)
      // This: 1) Applies the item effect (healing), 2) Removes item from inventory (or reduces quantity)
      const { characterId, item, healing } = action.payload;
      const pcsAfterUse = new Map(state.playerCharacters);

      // Get character from playerCharacters Map
      let pc = pcsAfterUse.get(characterId);

      // Also check state.characters array for Gauntlet mode
      const charFromState = state.characters?.find(c => c.id === characterId);

      if (!pc && !charFromState) {
        console.warn('[USE_CONSUMABLE] Character not found:', characterId);
        return state;
      }

      // Get current inventory items
      const currentItems = charFromState?.inventory?.items || pc?.inventory?.items || [];

      // Find the item to use
      const itemToUse = currentItems.find(i => i.id === item.id);
      if (!itemToUse) {
        console.warn('[USE_CONSUMABLE] Item not found in inventory:', item.id);
        return state;
      }

      // Calculate healing if applicable
      let healedAmount = 0;
      if (healing) {
        // Parse dice notation like "2d4+2"
        const diceMatch = healing.match(/(\d+)d(\d+)(?:\+(\d+))?/i);
        if (diceMatch) {
          const numDice = parseInt(diceMatch[1]) || 1;
          const dieSize = parseInt(diceMatch[2]) || 4;
          const bonus = parseInt(diceMatch[3]) || 0;

          // Roll the dice
          for (let i = 0; i < numDice; i++) {
            healedAmount += Math.floor(Math.random() * dieSize) + 1;
          }
          healedAmount += bonus;
        } else {
          // Try to parse as a flat number
          healedAmount = parseInt(healing) || 0;
        }
      }

      // Remove item or reduce quantity
      let updatedItems;
      if (itemToUse.quantity && itemToUse.quantity > 1) {
        // Reduce quantity
        updatedItems = currentItems.map(i =>
          i.id === item.id
            ? { ...i, quantity: i.quantity - 1 }
            : i
        );
      } else {
        // Remove item entirely
        updatedItems = currentItems.filter(i => i.id !== item.id);
      }

      // Get current HP
      const currentHP = charFromState?.hitPoints?.current || charFromState?.currentHp ||
        pc?.hitPoints?.current || pc?.currentHp || 0;
      const maxHP = charFromState?.hitPoints?.max || charFromState?.maxHp ||
        pc?.hitPoints?.max || pc?.maxHp || currentHP;

      // Apply healing (cap at max HP)
      const newHP = Math.min(maxHP, currentHP + healedAmount);

      // Update playerCharacters Map
      if (pc) {
        pcsAfterUse.set(characterId, {
          ...pc,
          inventory: {
            ...pc.inventory,
            items: updatedItems
          },
          hitPoints: {
            ...pc.hitPoints,
            current: newHP
          },
          currentHp: newHP,
          updatedAt: Date.now()
        });
      }

      // Also update state.characters array for Gauntlet mode
      let updatedCharacters = state.characters;
      if (charFromState) {
        updatedCharacters = (state.characters || []).map(char => {
          if (char.id === characterId) {
            return {
              ...char,
              inventory: {
                ...char.inventory,
                items: updatedItems
              },
              hitPoints: {
                ...char.hitPoints,
                current: newHP
              },
              currentHp: newHP
            };
          }
          return char;
        });
      }

      // Check if character was at 0 HP (dying) and is being revived
      const wasAtZeroHP = currentHP <= 0;

      // If revived from 0 HP, reset death saves
      if (wasAtZeroHP && newHP > 0) {
        // Update playerCharacters Map with death save reset
        if (pc) {
          const updatedPC = pcsAfterUse.get(characterId);
          pcsAfterUse.set(characterId, {
            ...updatedPC,
            deathSaves: { successes: 0, failures: 0 }
          });
        }

        // Update characters array with death save reset
        if (charFromState) {
          updatedCharacters = updatedCharacters.map(char => {
            if (char.id === characterId) {
              return {
                ...char,
                deathSaves: { successes: 0, failures: 0 }
              };
            }
            return char;
          });
        }
      }

      // Also update turnOrder for initiative tracking
      let updatedTurnOrder = state.turnOrder;
      if (state.turnOrder && state.turnOrder.length > 0) {
        updatedTurnOrder = state.turnOrder.map(entity => {
          if (entity.id === characterId) {
            const updatedEntity = {
              ...entity,
              hp: newHP,
              hitPoints: entity.hitPoints ? {
                ...entity.hitPoints,
                current: newHP
              } : undefined
            };

            // Reset death saves if was at 0 HP
            if (wasAtZeroHP && newHP > 0) {
              updatedEntity.deathSaves = { successes: 0, failures: 0 };
            }

            return updatedEntity;
          }
          return entity;
        });
      }

      // Clear pendingDeathSave if this character was revived
      let newPendingDeathSave = state.pendingDeathSave;
      if (wasAtZeroHP && newHP > 0 && newPendingDeathSave?.characterId === characterId) {
        newPendingDeathSave = null;
      }

      console.log(`[USE_CONSUMABLE] ${pc?.name || charFromState?.name} used ${item.name}${healing ? ` and healed ${healedAmount} HP` : ''}${wasAtZeroHP && newHP > 0 ? ' (revived from dying!)' : ''}`);

      return {
        ...state,
        playerCharacters: pcsAfterUse,
        characters: updatedCharacters,
        turnOrder: updatedTurnOrder,
        pendingDeathSave: newPendingDeathSave,
        // Show result popup for feedback
        actionResultPopup: healing ? {
          actorName: pc?.name || charFromState?.name || 'Character',
          actionName: 'Potion',
          actionIcon: '🧪',
          result: `Healed ${healedAmount} HP!${wasAtZeroHP && newHP > 0 ? ' Back in action!' : ''}`,
          isSuccess: true,
          timestamp: Date.now()
        } : null
      };
    }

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
            // Restore to max, not 0
            restoredSlots[level] = { ...slots, current: slots.max || 0 };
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
          id: effect.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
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
          features: features.map(feature => {
            if (feature.uses) {
              const resetType = feature.uses.resetOn?.toLowerCase() || '';
              // Handle both 'short' and 'short rest' formats
              if (resetType === 'short' || resetType === 'short rest') {
                return {
                  ...feature,
                  uses: {
                    ...feature.uses,
                    current: feature.uses.max
                  }
                };
              }
            }
            return feature;
          }),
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
          features: features.map(feature => {
            if (feature.uses) {
              const resetType = feature.uses.resetOn?.toLowerCase() || '';
              // Handle both 'short'/'long' and 'short rest'/'long rest' formats
              if (resetType === 'long' || resetType === 'long rest' ||
                resetType === 'short' || resetType === 'short rest') {
                return {
                  ...feature,
                  uses: {
                    ...feature.uses,
                    current: feature.uses.max
                  }
                };
              }
            }
            return feature;
          }),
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

    // ========================================================================
    // MERCHANT BARTER SYSTEM (default mode, non-Gauntlet)
    // ========================================================================

    case 'SET_TOKEN_MERCHANT': {
      // Mark a token/entity as a merchant and attach merchantData
      const { entityId, merchantData } = action.payload;
      const updatedCharacters = (state.characters || []).map(c =>
        c.id === entityId ? { ...c, merchantData: { ...merchantData, isMerchant: true } } : c
      );
      return { ...state, characters: updatedCharacters };
    }

    case 'REMOVE_TOKEN_MERCHANT': {
      const { entityId } = action.payload;
      const updatedCharacters = (state.characters || []).map(c => {
        if (c.id === entityId) {
          const { merchantData, ...rest } = c;
          return rest;
        }
        return c;
      });
      return { ...state, characters: updatedCharacters };
    }

    case 'UPDATE_MERCHANT_CONFIG': {
      // Update merchant settings (template, markup, disposition, barterMode, etc.)
      const { entityId, updates } = action.payload;
      const updatedCharacters = (state.characters || []).map(c =>
        c.id === entityId && c.merchantData
          ? { ...c, merchantData: { ...c.merchantData, ...updates } }
          : c
      );
      return { ...state, characters: updatedCharacters };
    }

    case 'UPDATE_MERCHANT_INVENTORY': {
      // Replace or update the merchant's item list
      const { entityId, items } = action.payload;
      const updatedCharacters = (state.characters || []).map(c =>
        c.id === entityId && c.merchantData
          ? { ...c, merchantData: { ...c.merchantData, items } }
          : c
      );
      return { ...state, characters: updatedCharacters };
    }

    case 'UPDATE_MERCHANT_CURRENCY': {
      // Set the merchant's pp/gp/sp/cp
      const { entityId, currency } = action.payload;
      const updatedCharacters = (state.characters || []).map(c =>
        c.id === entityId && c.merchantData
          ? { ...c, merchantData: { ...c.merchantData, currency: { ...c.merchantData.currency, ...currency } } }
          : c
      );
      return { ...state, characters: updatedCharacters };
    }

    case 'BARTER_BUY_ITEM': {
      // Player buys an item from a merchant
      const { playerCharacterId, merchantEntityId, itemInstanceId, price } = action.payload;

      // Find merchant entity
      const merchant = (state.characters || []).find(c => c.id === merchantEntityId);
      if (!merchant?.merchantData) return state;

      // Find player character
      const pcsAfterBarter = new Map(state.playerCharacters);
      const pc = pcsAfterBarter.get(playerCharacterId);
      if (!pc) return state;

      // Find item in merchant stock
      const merchantItems = merchant.merchantData.items || [];
      const itemIndex = merchantItems.findIndex(i => i.instanceId === itemInstanceId);
      if (itemIndex === -1) return state;

      const item = merchantItems[itemIndex];

      // Create inventory item for the player
      const boughtItem = { ...item };
      delete boughtItem.instanceId;
      delete boughtItem.isBaseStock;
      boughtItem.id = crypto?.randomUUID?.() || (Math.random().toString(36).slice(2) + Date.now().toString(36));
      boughtItem.quantity = boughtItem.quantity || 1;
      boughtItem.value = item.price || 0;

      // Remove from merchant stock
      const newMerchantItems = [...merchantItems];
      newMerchantItems.splice(itemIndex, 1);

      // Update merchant currency (add gold)
      const mCurrency = merchant.merchantData.currency || { pp: 0, gp: 0, sp: 0, cp: 0 };
      const newMerchantCurrency = { ...mCurrency, gp: (mCurrency.gp || 0) + price };

      // Update merchant entity
      const updatedCharacters = (state.characters || []).map(c =>
        c.id === merchantEntityId
          ? { ...c, merchantData: { ...c.merchantData, items: newMerchantItems, currency: newMerchantCurrency } }
          : c
      );

      // Update player: deduct gold, add item.
      // Gold may be stored under inventory.gp, inventory.gold, or root .gold —
      // read whichever is set and write to all of them so the value stays in sync.
      const playerGp = pc.inventory?.gp ?? pc.inventory?.gold ?? pc.gold ?? 0;
      const newGp = playerGp - price;
      const updatedPC = CharacterCalculator.recalculate({
        ...pc,
        inventory: {
          ...pc.inventory,
          gp: newGp,
          gold: newGp,
          items: [...(pc.inventory?.items || []), boughtItem],
        },
        gold: newGp,
        updatedAt: Date.now(),
      });
      pcsAfterBarter.set(playerCharacterId, updatedPC);

      console.log(`[BARTER_BUY] ${pc.name} bought "${item.name}" for ${price} gp`);

      return { ...state, characters: updatedCharacters, playerCharacters: pcsAfterBarter };
    }

    case 'BARTER_SELL_ITEM': {
      // Player sells an item to a merchant
      const { playerCharacterId, merchantEntityId, itemId, price } = action.payload;

      const merchant = (state.characters || []).find(c => c.id === merchantEntityId);
      if (!merchant?.merchantData) return state;

      const pcsAfterSell = new Map(state.playerCharacters);
      const pc = pcsAfterSell.get(playerCharacterId);
      if (!pc) return state;

      // Find item in player inventory
      const playerItems = pc.inventory?.items || [];
      const itemIndex = playerItems.findIndex(i => i.id === itemId);
      if (itemIndex === -1) return state;

      const item = playerItems[itemIndex];

      // Check merchant can afford
      const mCurrency = merchant.merchantData.currency || { pp: 0, gp: 0, sp: 0, cp: 0 };
      const merchantTotalGp = (mCurrency.pp || 0) * 10 + (mCurrency.gp || 0) + (mCurrency.sp || 0) / 10 + (mCurrency.cp || 0) / 100;
      if (merchantTotalGp < price) return state;

      // Add to merchant stock
      const soldToMerchant = {
        ...item,
        instanceId: `merch-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isBaseStock: false,
        price: item.price || item.value || price * 2, // Merchant sells at markup
      };
      delete soldToMerchant.equipped;
      delete soldToMerchant.equippedSlot;

      const newMerchantItems = [...(merchant.merchantData.items || []), soldToMerchant];
      const newMerchantCurrency = { ...mCurrency, gp: (mCurrency.gp || 0) - price };

      const updatedCharacters = (state.characters || []).map(c =>
        c.id === merchantEntityId
          ? { ...c, merchantData: { ...c.merchantData, items: newMerchantItems, currency: newMerchantCurrency } }
          : c
      );

      // Remove from player, add gold (mirror gp/gold/root.gold like BARTER_BUY_ITEM)
      const newPlayerItems = [...playerItems];
      newPlayerItems.splice(itemIndex, 1);

      const sellerGp = pc.inventory?.gp ?? pc.inventory?.gold ?? pc.gold ?? 0;
      const newSellerGp = sellerGp + price;

      // Also unequip if equipped
      let updatedPC = {
        ...pc,
        inventory: {
          ...pc.inventory,
          gp: newSellerGp,
          gold: newSellerGp,
          items: newPlayerItems,
        },
        gold: newSellerGp,
        updatedAt: Date.now(),
      };

      if (updatedPC.equipment && item.equipped) {
        Object.keys(updatedPC.equipment).forEach(slot => {
          if (slot === 'wondrous') {
            updatedPC.equipment.wondrous = (updatedPC.equipment.wondrous || []).filter(i => i.id !== itemId);
          } else if (updatedPC.equipment[slot]?.id === itemId) {
            updatedPC.equipment[slot] = null;
          }
        });
      }

      pcsAfterSell.set(playerCharacterId, CharacterCalculator.recalculate(updatedPC));

      console.log(`[BARTER_SELL] ${pc.name} sold "${item.name}" for ${price} gp`);

      return { ...state, characters: updatedCharacters, playerCharacters: pcsAfterSell };
    }

    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
