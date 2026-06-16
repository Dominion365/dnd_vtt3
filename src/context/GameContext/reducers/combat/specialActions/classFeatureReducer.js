/**
 * Class Feature Reducer - Handles generic class feature usage
 * Part of the specialActionsReducer refactoring
 */

/**
 * Map of class feature names to their dedicated action types.
 * These features have specialized reducers and should be routed there instead.
 */
const CLASS_FEATURE_ACTION_MAP = {
  // ========================================================================
  // BARBARIAN FEATURES
  // ========================================================================
  'rage': 'ENTER_RAGE',
  'enter rage': 'ENTER_RAGE',
  'reckless attack': 'RECKLESS_ATTACK',
  'danger sense': 'USE_DANGER_SENSE',
  'brutal strike': 'BRUTAL_STRIKE',
  'relentless rage': 'RELENTLESS_RAGE',
  'frenzy': 'FRENZY',
  'divine fury': 'DIVINE_FURY',
  'zealous presence': 'ZEALOUS_PRESENCE',
  'intimidating presence': 'INTIMIDATING_PRESENCE',
  'retaliation': 'RETALIATION',
  'rage of the wilds': 'RAGE_OF_THE_WILDS',
  'aspect of the wilds': 'ASPECT_OF_THE_WILDS',
  'power of the wilds': 'POWER_OF_THE_WILDS',
  'battering roots': 'BATTERING_ROOTS',
  'branches of the tree': 'BRANCHES_OF_THE_TREE',
  'vitality of the tree': 'VITALITY_OF_THE_TREE',
  'traveling along the tree': 'TRAVELING_ALONG_THE_TREE',
  'rage beyond death': 'RAGE_BEYOND_DEATH',
  
  // ========================================================================
  // BARD FEATURES
  // ========================================================================
  'bardic inspiration': 'BARDIC_INSPIRATION',
  'cutting words': 'CUTTING_WORDS',
  'countercharm': 'COUNTERCHARM',
  'font of inspiration': 'FONT_OF_INSPIRATION',
  'mantle of inspiration': 'MANTLE_OF_INSPIRATION',
  'mantle of majesty': 'MANTLE_OF_MAJESTY',
  'dancing steps': 'DANCING_STEPS',
  'leading evasion': 'LEADING_EVASION',
  'peerless skill': 'PEERLESS_SKILL',
  'battle magic': 'BATTLE_MAGIC',
  'unbreakable majesty': 'UNBREAKABLE_MAJESTY',
  
  // ========================================================================
  // CLERIC FEATURES
  // ========================================================================
  'channel divinity': 'USE_CHANNEL_DIVINITY',
  'turn undead': 'TURN_UNDEAD',
  'divine spark': 'DIVINE_SPARK',
  
  // ========================================================================
  // DRUID FEATURES
  // ========================================================================
  'wild shape': 'ENTER_WILD_SHAPE',
  'wild resurgence': 'WILD_RESURGENCE',
  'natural recovery': 'NATURAL_RECOVERY',
  'starry form': 'ACTIVATE_STARRY_FORM',
  'archer attack': 'ARCHER_ATTACK',
  'cosmic omen': 'COSMIC_OMEN',
  'full of stars': 'FULL_OF_STARS_NOVA',
  'moonlight step': 'MOONLIGHT_STEP',
  "nature's sanctuary": 'NATURES_SANCTUARY',
  'wrath of the sea': 'WRATH_OF_THE_SEA',
  
  // ========================================================================
  // FIGHTER FEATURES
  // ========================================================================
  'action surge': 'ACTION_SURGE',
  'second wind': 'SECOND_WIND',
  'indomitable': 'USE_INDOMITABLE',
  'superiority dice': 'SPEND_SUPERIORITY_DIE',
  'superiority die': 'SPEND_SUPERIORITY_DIE',
  'psionic energy': 'SPEND_PSIONIC_ENERGY_DIE',
  'psionic energy die': 'SPEND_PSIONIC_ENERGY_DIE',
  
  // ========================================================================
  // MONK FEATURES
  // ========================================================================
  'flurry of blows': 'FLURRY_OF_BLOWS',
  'patient defense': 'PATIENT_DEFENSE',
  'step of the wind': 'STEP_OF_THE_WIND',
  'stunning strike': 'STUNNING_STRIKE',
  'deflect attacks': 'DEFLECT_ATTACKS',
  'deflect missiles': 'DEFLECT_ATTACKS',
  
  // ========================================================================
  // PALADIN FEATURES
  // ========================================================================
  'lay on hands': 'LAY_ON_HANDS',
  'divine sense': 'DIVINE_SENSE',
  'divine smite': 'DIVINE_SMITE',
  
  // ========================================================================
  // RANGER FEATURES
  // ========================================================================
  "hunter's mark": 'CAST_HUNTERS_MARK',
  'hunters mark': 'CAST_HUNTERS_MARK',
  'tireless': 'USE_TIRELESS',
  "nature's veil": 'NATURES_VEIL',
  'natures veil': 'NATURES_VEIL',
  'dread ambusher': 'DREAD_AMBUSHER',
  'roving': 'APPLY_ROVING',
  "stalker's flurry": 'STALKERS_FLURRY',
  'stalkers flurry': 'STALKERS_FLURRY',
  'shadowy dodge': 'SHADOWY_DODGE',
  'colossus slayer': 'COLOSSUS_SLAYER',
  'giant killer': 'GIANT_KILLER',
  'horde breaker': 'HORDE_BREAKER',
  'multiattack defense': 'MULTIATTACK_DEFENSE',
  'dreadful strikes': 'DREADFUL_STRIKES',
  'beguiling twist': 'BEGUILING_TWIST',
  'misty wanderer': 'MISTY_WANDERER',
  
  // ========================================================================
  // ROGUE FEATURES
  // ========================================================================
  'cunning action': 'CUNNING_ACTION',
  'steady aim': 'STEADY_AIM',
  'sneak attack': 'APPLY_SNEAK_ATTACK',
  'cunning strike': 'CUNNING_STRIKE',
  'uncanny dodge': 'UNCANNY_DODGE',
  'stroke of luck': 'STROKE_OF_LUCK',
  
  // ========================================================================
  // SORCERER FEATURES
  // ========================================================================
  'innate sorcery': 'INNATE_SORCERY',
  'tides of chaos': 'TIDES_OF_CHAOS',
  'bend luck': 'BEND_LUCK',
  'dragon wings': 'DRAGON_WINGS',
  'trance of order': 'TRANCE_OF_ORDER',
  'sorcerous restoration': 'SORCEROUS_RESTORATION',
  // Metamagic options
  'careful spell': 'CAREFUL_SPELL',
  'quickened spell': 'QUICKENED_SPELL',
  'twinned spell': 'TWINNED_SPELL',
  'empowered spell': 'EMPOWERED_SPELL',
  'seeking spell': 'SEEKING_SPELL',
  'transmuted spell': 'TRANSMUTED_SPELL',
  'subtle spell': 'SUBTLE_SPELL',
  'extended spell': 'EXTENDED_SPELL',
  'distant spell': 'DISTANT_SPELL',
  'heightened spell': 'HEIGHTENED_SPELL',
  
  // ========================================================================
  // WARLOCK FEATURES
  // ========================================================================
  'magical cunning': 'MAGICAL_CUNNING',
  'hex': 'CAST_HEX',
  'eldritch blast': 'CAST_ELDRITCH_BLAST',
  'mystic arcanum': 'USE_MYSTIC_ARCANUM',
  'fey presence': 'FEY_PRESENCE',
  'healing light': 'HEALING_LIGHT',
  "dark one's blessing": 'DARK_ONES_BLESSING',
  'dark ones blessing': 'DARK_ONES_BLESSING',
  "dark one's own luck": 'DARK_ONES_OWN_LUCK',
  'dark ones own luck': 'DARK_ONES_OWN_LUCK',
  'entropic ward': 'ENTROPIC_WARD',
  
  // ========================================================================
  // WIZARD FEATURES
  // ========================================================================
  'arcane recovery': 'ARCANE_RECOVERY',
  'portent': 'USE_PORTENT',
  'sculpt spells': 'SCULPT_SPELLS',
  'overchannel': 'OVERCHANNEL',
  'illusory self': 'ILLUSORY_SELF',
  'malleable illusions': 'MALLEABLE_ILLUSIONS',
  'illusory reality': 'ILLUSORY_REALITY',
  'signature spell': 'USE_SIGNATURE_SPELL',
  'signature spells': 'USE_SIGNATURE_SPELL',
  'third eye': 'ACTIVATE_THIRD_EYE',
  'arcane ward': 'RECHARGE_ARCANE_WARD',
  'projected ward': 'PROJECTED_WARD',
};

export const classFeatureReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // CLASS FEATURE ACTIONS (Phase 7)
    // ========================================================================
    
    case 'USE_CHARACTER_FEATURE': {
      const { characterId, featureId, featureName, featureData } = action.payload;
      
      // Check if this feature should be routed to a dedicated action handler
      const featureNameLower = featureName?.toLowerCase();
      const dedicatedActionType = CLASS_FEATURE_ACTION_MAP[featureNameLower];
      
      if (dedicatedActionType) {
        // Route to the dedicated action handler by returning null with a redirect flag
        // The specialActionsReducer will handle the redirection
        console.log(`[Combat] USE_CHARACTER_FEATURE: Routing "${featureName}" to ${dedicatedActionType}`);
        return {
          __redirect: true,
          type: dedicatedActionType,
          payload: { characterId, featureId, featureName, featureData }
        };
      }

      // Find the character - check playerCharacters Map first (Gauntlet mode), then arrays
      let featureCharacter = state.playerCharacters?.get?.(characterId);
      if (!featureCharacter) {
        featureCharacter = state.characters?.find?.(c => c.id === characterId) ||
                           state.turnOrder?.find?.(t => t.id === characterId);
      }

      if (!featureCharacter) {
        console.warn('[Combat] USE_CHARACTER_FEATURE: Character not found:', characterId);
        return state;
      }

      // Find the feature on the character (case-insensitive name matching)
      // Note: featureNameLower already defined above for routing check
      const feature = featureCharacter.features?.find(f =>
        f.id === featureId || 
        f.name === featureName ||
        f.name?.toLowerCase() === featureNameLower
      );

      if (!feature) {
        // Only warn if we expected to find it (character has features array)
        if (featureCharacter.features?.length > 0) {
          console.warn('[Combat] USE_CHARACTER_FEATURE: Feature not found:', featureName, 
            '- Available features:', featureCharacter.features.map(f => f.name || f.id).join(', '));
        }
        // Still allow activation for features without explicit data
      }

      // Check if feature has uses and if any remain
      if (feature?.uses && feature.uses.current <= 0) {
        return state;
      }

      // Get effect configuration from featureData if available
      const effectConfig = featureData?.effectConfig || null;
      const effectType = featureData?.effectType || 'utility';

      // Initialize result tracking
      let updatedCharacters = state.characters;
      let resultPopupData = null;
      let usedAction = false;
      let usedBonusAction = false;
      let usedReaction = false;

      // Decrement feature uses
      const decrementFeatureUses = (entity) => {
        if (entity.id !== characterId) return entity;
        return {
          ...entity,
          features: entity.features?.map(f => {
            if ((f.id === featureId || f.name === featureName) && f.uses) {
              return {
                ...f,
                uses: {
                  ...f.uses,
                  current: Math.max(0, f.uses.current - 1)
                }
              };
            }
            return f;
          })
        };
      };

      // Apply condition to entity
      const applyConditionToEntity = (entity, condition, duration, source) => {
        const currentConditions = entity.conditions || [];
        if (currentConditions.includes(condition)) return entity;
        return {
          ...entity,
          conditions: [...currentConditions, condition],
          conditionSources: {
            ...(entity.conditionSources || {}),
            [condition]: { source, duration, appliedRound: state.rightPanel?.round || 1 }
          }
        };
      };

      // Handle different effect types
      switch (effectType) {
        case 'self_buff':
        case 'toggle': {
          const condition = effectConfig?.condition;
          const duration = effectConfig?.duration || 1;

          if (condition) {
            updatedCharacters = state.characters.map(c => {
              if (c.id === characterId) {
                return applyConditionToEntity(
                  decrementFeatureUses(c),
                  condition,
                  duration,
                  featureName
                );
              }
              return c;
            });
          } else {
            updatedCharacters = state.characters.map(decrementFeatureUses);
          }

          resultPopupData = {
            actorName: featureCharacter.name || 'Character',
            actionName: featureName,
            actionIcon: featureData?.icon || '⭐',
            result: condition ? `${condition.charAt(0).toUpperCase() + condition.slice(1)}!` : 'Activated!',
            isSuccess: true
          };
          usedAction = featureData?.actionType === 'action';
          usedBonusAction = featureData?.actionType === 'bonus';
          break;
        }

        case 'heal_self': {
          const healingConfig = effectConfig?.healing;
          let healAmount = 0;

          if (healingConfig?.dice) {
            const diceMatch = healingConfig.dice.match(/(\d+)d(\d+)/i);
            if (diceMatch) {
              const numDice = parseInt(diceMatch[1]);
              const dieSize = parseInt(diceMatch[2]);
              for (let i = 0; i < numDice; i++) {
                healAmount += Math.floor(Math.random() * dieSize) + 1;
              }
            }
            if (healingConfig.addLevel) {
              healAmount += featureCharacter.level || 1;
            }
          }

          updatedCharacters = state.characters.map(c => {
            if (c.id === characterId) {
              const updatedC = decrementFeatureUses(c);
              const currentHP = updatedC.hitPoints?.current || updatedC.hp || 0;
              const maxHP = updatedC.hitPoints?.max || updatedC.maxHp || 1;
              const newHP = Math.min(maxHP, currentHP + healAmount);

              if (updatedC.hitPoints) {
                return { ...updatedC, hitPoints: { ...updatedC.hitPoints, current: newHP } };
              }
              return { ...updatedC, hp: newHP };
            }
            return c;
          });

          resultPopupData = {
            actorName: featureCharacter.name || 'Character',
            actionName: featureName,
            actionIcon: featureData?.icon || '💚',
            result: `Healed for ${healAmount} HP!`,
            isSuccess: true
          };
          usedBonusAction = featureData?.actionType === 'bonus';
          usedAction = featureData?.actionType === 'action';
          break;
        }

        case 'utility': {
          updatedCharacters = state.characters.map(decrementFeatureUses);

          if (effectConfig?.grantsExtraAction) {
            resultPopupData = {
              actorName: featureCharacter.name || 'Character',
              actionName: featureName,
              actionIcon: featureData?.icon || '⚡',
              result: 'Extra Action Granted!',
              isSuccess: true
            };
          } else {
            resultPopupData = {
              actorName: featureCharacter.name || 'Character',
              actionName: featureName,
              actionIcon: featureData?.icon || '⭐',
              result: 'Activated!',
              isSuccess: true
            };
            usedAction = featureData?.actionType === 'action';
            usedBonusAction = featureData?.actionType === 'bonus';
            usedReaction = featureData?.actionType === 'reaction';
          }
          break;
        }

        default: {
          updatedCharacters = state.characters.map(decrementFeatureUses);
          resultPopupData = {
            actorName: featureCharacter.name || 'Character',
            actionName: featureName,
            actionIcon: featureData?.icon || '⭐',
            result: 'Activated!',
            isSuccess: true
          };
          usedAction = featureData?.actionType === 'action';
          usedBonusAction = featureData?.actionType === 'bonus';
          usedReaction = featureData?.actionType === 'reaction';
        }
      }

      // Build updated turn state
      const updatedTurnState = { ...state.turnState };
      if (usedAction) updatedTurnState.actionUsed = true;
      if (usedBonusAction) updatedTurnState.bonusActionUsed = true;
      if (usedReaction) updatedTurnState.reactionUsed = true;

      return {
        ...state,
        characters: updatedCharacters,
        turnState: updatedTurnState,
        combatLog: [...(state.combatLog || []), {
          type: 'feature_use',
          characterId,
          characterName: featureCharacter.name,
          featureName,
          effectType,
          timestamp: Date.now(),
          round: state.rightPanel?.round || 1
        }],
        actionResultPopup: resultPopupData ? {
          ...resultPopupData,
          timestamp: Date.now()
        } : state.actionResultPopup
      };
    }
    
    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
