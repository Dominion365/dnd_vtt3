/**
 * Special Actions Reducer Index
 * Combines all specialized reducers into a single composite reducer
 */

import { crowdFavorReducer } from './crowdFavorReducer';
import { floorItemsReducer } from './floorItemsReducer';
import { tokenActionsReducer } from './tokenActionsReducer';
import { classFeatureReducer } from './classFeatureReducer';
import { monkActionsReducer } from './monkActionsReducer';
import { fighterActionsReducer } from './fighterActionsReducer';
import { clericActionsReducer } from './clericActionsReducer';
import { barbarianActionsReducer } from './barbarianActionsReducer';
import { paladinActionsReducer } from './paladinActionsReducer';
import { rogueActionsReducer } from './rogueActionsReducer';
import { warlockActionsReducer } from './warlockActionsReducer';
import { sorcererActionsReducer } from './sorcererActionsReducer';
import { bardActionsReducer } from './bardActionsReducer';
import { druidActionsReducer } from './druidActionsReducer';
import { wizardActionsReducer } from './wizardActionsReducer';
import { rangerActionsReducer } from './rangerActionsReducer';
import { shapeshiftReducer } from './shapeshiftReducer';
import { summonReducer } from './summonReducer';
import { CLASS_ABILITY_ANIMATIONS, CLASS_ABILITY_BY_ACTION } from '../../../../../data/classAbilityAnimations';

// List of all specialized reducers
const reducers = [
  crowdFavorReducer,
  floorItemsReducer,
  tokenActionsReducer,
  classFeatureReducer,
  monkActionsReducer,
  fighterActionsReducer,
  clericActionsReducer,
  barbarianActionsReducer,
  paladinActionsReducer,
  rogueActionsReducer,
  warlockActionsReducer,
  sorcererActionsReducer,
  bardActionsReducer,
  druidActionsReducer,
  wizardActionsReducer,
  rangerActionsReducer,
  shapeshiftReducer,
  summonReducer
];

/**
 * Combined special actions reducer
 * Tries each specialized reducer in order until one handles the action
 * Returns null if no reducer handles the action (for fallback to other reducers)
 * 
 * Special handling for redirects: If a reducer returns an object with __redirect: true,
 * the reducer will re-process the action with the new type and payload.
 */
export const specialActionsReducer = (state, action) => {
  for (const reducer of reducers) {
    const result = reducer(state, action);
    if (result !== null) {
      // Check if this is a redirect request from a reducer
      if (result.__redirect === true) {
        // Create a new action with the redirected type and re-process
        const redirectedAction = {
          type: result.type,
          payload: result.payload
        };
        console.log(`[SpecialActions] Redirecting action to: ${result.type}`);
        // Recursively call the reducer with the new action
        return specialActionsReducer(state, redirectedAction);
      }
      const abilityId = CLASS_ABILITY_BY_ACTION[action.type];
      if (!abilityId || result === state) return result;

      const config = CLASS_ABILITY_ANIMATIONS[abilityId];
      const payload = action.payload || {};
      const targetId = payload.targetId
        || payload.targetCharacterId
        || payload.allyId
        || payload.creatureId
        || payload.recipientId
        || null;

      return {
        ...result,
        lastClassAbility: {
          eventId: `${Date.now()}:${action.type}:${payload.characterId || 'unknown'}`,
          abilityId,
          actionType: action.type,
          characterId: payload.characterId,
          targetId,
          featureName: payload.featureName,
          animationConfig: config
        }
      };
    }
  }
  return null; // No reducer handled this action
};

// Export individual reducers for direct access if needed
export {
  crowdFavorReducer,
  floorItemsReducer,
  tokenActionsReducer,
  classFeatureReducer,
  monkActionsReducer,
  fighterActionsReducer,
  clericActionsReducer,
  barbarianActionsReducer,
  paladinActionsReducer,
  rogueActionsReducer,
  warlockActionsReducer,
  sorcererActionsReducer,
  bardActionsReducer,
  druidActionsReducer,
  wizardActionsReducer,
  rangerActionsReducer,
  shapeshiftReducer,
  summonReducer
};

// Export list of action types handled by this reducer (for documentation)
export const SPECIAL_ACTION_TYPES = {
  // Crowd Favor Actions
  CROWD_FAVOR: [
    'INITIALIZE_CROWD_FAVOR',
    'GRANT_NEXT_FIGHT_HEAT_BONUS',
    'CONSUME_NEXT_FIGHT_HEAT_BONUSES',
    'UPDATE_CROWD_FAVOR',
    'UPDATE_CROWD_FAVOR_COMBAT_STATS',
    'PROCESS_COMBAT_EVENT_FAVOR',
    'ADD_COMBAT_LOG_ENTRY',
    'CLEAR_COMBAT_LOG',
    'OPEN_SHOWBOAT_PANEL',
    'CLOSE_SHOWBOAT_PANEL',
    'SELECT_SHOWBOAT_OPTION',
    'SET_SHOWBOAT_PENDING_ROLL',
    'RESOLVE_SHOWBOAT',
    'CLEAR_SHOWBOAT_RESULT',
    'SHOW_CROWD_FAVOR_POPUP',
    'CLEAR_CROWD_FAVOR_POPUP',
    'ADD_TO_FAVOR_POPUP_QUEUE',
    'CLEAR_FAVOR_POPUP_QUEUE'
  ],

  // Floor Items / Item Cache Actions
  FLOOR_ITEMS: [
    'DROP_FLOOR_ITEM',
    'PICKUP_FLOOR_ITEM',
    'PICKUP_ALL_FLOOR_ITEMS',
    'CONFIRM_PICKUP_FLOOR_ITEM',
    'CANCEL_PICKUP_FLOOR_ITEM',
    'REMOVE_FLOOR_ITEM',
    'REMOVE_FLOOR_CACHE',
    'RENAME_FLOOR_CACHE',
    'TOGGLE_CACHE_VISIBILITY',
    'TOGGLE_ITEM_VISIBILITY',
    'SET_CACHE_SKILL_CHECK',
    'REORDER_CACHE_ITEMS',
    'CLEAR_FLOOR_ITEMS',
    'CLEAR_FLOOR_ITEMS_AT_POSITION',
    'UPDATE_CHARACTER_INVENTORY'
  ],

  // Token Actions
  TOKEN_ACTIONS: [
    'CHANGE_TOKEN_SIZE',
    'ADD_TO_COMBAT',
    'REMOVE_FROM_COMBAT',
    'REMOVE_TOKEN',
    'DOMINATE_CREATURE',
    'RELEASE_DOMINATED_CREATURE',
    'SHOW_DOMINATED_CREATURE_POPUP',
    'HIDE_DOMINATED_CREATURE_POPUP',
    'SET_DOMINATED_CREATURE_ACTION',
    'DOMINATED_CREATURE_MOVE',
    'DOMINATED_CREATURE_ATTACK',
    'END_DOMINATED_CREATURE_TURN'
  ],

  // Class Feature Actions
  CLASS_FEATURES: [
    'USE_CHARACTER_FEATURE'
  ],

  // Monk Actions
  MONK: [
    'SPEND_FOCUS_POINTS',
    'RESTORE_FOCUS_POINTS',
    'FLURRY_OF_BLOWS',
    'PATIENT_DEFENSE',
    'STEP_OF_THE_WIND',
    'STUNNING_STRIKE',
    'DEFLECT_ATTACKS'
  ],

  // Fighter Actions
  FIGHTER: [
    'SECOND_WIND',
    'ACTION_SURGE',
    'USE_INDOMITABLE',
    'SPEND_SUPERIORITY_DIE',
    'RESTORE_SUPERIORITY_DICE',
    'SPEND_PSIONIC_ENERGY_DIE',
    'RESTORE_PSIONIC_ENERGY_DICE'
  ],

  // Cleric Actions
  CLERIC: [
    'USE_CHANNEL_DIVINITY',
    'DIVINE_SPARK',
    'TURN_UNDEAD',
    'RESTORE_CHANNEL_DIVINITY'
  ],

  // Barbarian Actions
  BARBARIAN: [
    'ENTER_RAGE',
    'END_RAGE',
    'RECKLESS_ATTACK',
    'USE_DANGER_SENSE',
    'RESTORE_RAGE'
  ],

  // Paladin Actions
  PALADIN: [
    'DIVINE_SMITE',
    'LAY_ON_HANDS',
    'RESTORE_LAY_ON_HANDS'
  ],

  // Rogue Actions
  ROGUE: [
    'CUNNING_ACTION',
    'STEADY_AIM',
    'APPLY_SNEAK_ATTACK',
    'CUNNING_STRIKE',
    'UNCANNY_DODGE',
    'STROKE_OF_LUCK',
    'RESTORE_ROGUE_RESOURCES',
    'SPEND_PSIONIC_DIE'
  ],

  // Warlock Actions
  WARLOCK: [
    'USE_PACT_SLOT',
    'RESTORE_PACT_SLOTS',
    'MAGICAL_CUNNING',
    'CAST_ELDRITCH_BLAST',
    'CAST_HEX',
    'MOVE_HEX',
    'USE_MYSTIC_ARCANUM',
    'FEY_PRESENCE',
    'HEALING_LIGHT',
    'DARK_ONES_BLESSING',
    'DARK_ONES_OWN_LUCK',
    'ENTROPIC_WARD',
    'RESTORE_WARLOCK_RESOURCES'
  ],

  // Sorcerer Actions
  SORCERER: [
    'INNATE_SORCERY',
    'CONVERT_SLOT_TO_SP',
    'CREATE_SLOT_FROM_SP',
    'APPLY_METAMAGIC',
    'CAREFUL_SPELL',
    'QUICKENED_SPELL',
    'TWINNED_SPELL',
    'EMPOWERED_SPELL',
    'SEEKING_SPELL',
    'TRANSMUTED_SPELL',
    'SUBTLE_SPELL',
    'EXTENDED_SPELL',
    'DISTANT_SPELL',
    'HEIGHTENED_SPELL',
    'WILD_MAGIC_SURGE',
    'TIDES_OF_CHAOS',
    'BEND_LUCK',
    'DRAGON_WINGS',
    'TRANCE_OF_ORDER',
    'SORCEROUS_RESTORATION',
    'RESTORE_SORCERER_RESOURCES'
  ],

  // Bard Actions
  BARD: [
    'BARDIC_INSPIRATION',
    'USE_BARDIC_INSPIRATION',
    'FONT_OF_INSPIRATION',
    'CUTTING_WORDS',
    'MANTLE_OF_INSPIRATION',
    'MANTLE_OF_MAJESTY',
    'DANCING_STEPS',
    'LEADING_EVASION',
    'COUNTERCHARM',
    'PEERLESS_SKILL',
    'BATTLE_MAGIC',
    'UNBREAKABLE_MAJESTY',
    'EXPIRE_BARDIC_INSPIRATION',
    'RESTORE_BARD_RESOURCES'
  ],

  // Druid Actions
  DRUID: [
    'WILD_RESURGENCE',
    'ACTIVATE_STARRY_FORM',
    'CHANGE_CONSTELLATION',
    'END_STARRY_FORM',
    'ARCHER_ATTACK',
    'COSMIC_OMEN',
    'FULL_OF_STARS_NOVA',
    'MOON_HEAL_IN_FORM',
    'MOONLIGHT_STEP',
    'NATURAL_RECOVERY',
    'NATURES_SANCTUARY',
    'WRATH_OF_THE_SEA',
    'RESTORE_DRUID_RESOURCES'
  ],

  // Wizard Actions
  WIZARD: [
    'ARCANE_RECOVERY',
    'MEMORIZE_SPELL',
    'RECHARGE_ARCANE_WARD',
    'PROJECTED_WARD',
    'USE_PORTENT',
    'ACTIVATE_THIRD_EYE',
    'SCULPT_SPELLS',
    'OVERCHANNEL',
    'ILLUSORY_SELF',
    'MALLEABLE_ILLUSIONS',
    'ILLUSORY_REALITY',
    'USE_SIGNATURE_SPELL',
    'RESTORE_WIZARD_RESOURCES'
  ],

  // Ranger Actions
  RANGER: [
    'CAST_HUNTERS_MARK',
    'MOVE_HUNTERS_MARK',
    'END_HUNTERS_MARK',
    'USE_TIRELESS',
    'NATURES_VEIL',
    'END_NATURES_VEIL',
    'APPLY_ROVING',
    'DREAD_AMBUSHER',
    'USE_DREAD_AMBUSHER_ATTACK',
    'STALKERS_FLURRY',
    'SHADOWY_DODGE',
    'COLOSSUS_SLAYER',
    'GIANT_KILLER',
    'HORDE_BREAKER',
    'MULTIATTACK_DEFENSE',
    'DREADFUL_STRIKES',
    'BEGUILING_TWIST',
    'MISTY_WANDERER',
    'SUMMON_BEAST_COMPANION',
    'COMMAND_COMPANION',
    'DISMISS_COMPANION',
    'RESTORE_RANGER_RESOURCES',
    'RESET_RANGER_TURN'
  ],

  // Shapeshift Actions
  SHAPESHIFT: [
    'ENTER_WILD_SHAPE',
    'EXIT_WILD_SHAPE',
    'RESTORE_WILD_SHAPE'
  ],

  // Summon Actions
  SUMMON: [
    'SUMMON_CREATURE',
    'DISMISS_SUMMON',
    'COMMAND_SUMMON',
    'RESOLVE_SUMMON_COMMAND',
    'CHECK_SUMMON_DURATIONS'
  ]
};
