import React from 'react';
import { useGame } from '../../../../context/GameContext';
import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../../../models/PlayerCharacter';
import { useDice } from '../../../../hooks/useDice';
import ClickableRoll from '../../ClickableRoll';
import '../../PCSheet.css';

/**
 * SavingThrows - Display all 6 D&D 5e saving throws with proficiency toggles and roll buttons
 * Phase 5-6: Details Tab
 */

const SAVES_CONFIG = [
  { key: 'strength', label: 'Strength', short: 'STR' },
  { key: 'dexterity', label: 'Dexterity', short: 'DEX' },
  { key: 'constitution', label: 'Constitution', short: 'CON' },
  { key: 'intelligence', label: 'Intelligence', short: 'INT' },
  { key: 'wisdom', label: 'Wisdom', short: 'WIS' },
  { key: 'charisma', label: 'Charisma', short: 'CHA' }
];

const SavingThrows = ({ character }) => {
  const { state, dispatch } = useGame();
  const { roll } = useDice();

  // Calculate save bonus
  const calculateSaveBonus = (abilityKey) => {
    const save = character.savingThrows?.[abilityKey];
    if (!save) return 0;

    const abilityScoreData = character.abilityScores?.[abilityKey];
    if (!abilityScoreData) return 0;
    
    const abilityScore = getTotalAbilityScore(abilityScoreData);
    const abilityMod = calculateAbilityModifier(abilityScore);
    const profBonus = save.proficient ? calculateProficiencyBonus(character.level) : 0;

    return abilityMod + profBonus + (save.bonus || 0);
  };

  // Toggle save proficiency
  const toggleSaveProficiency = (abilityKey) => {
    dispatch({
      type: 'TOGGLE_SAVE_PROFICIENCY',
      payload: { characterId: character.id, abilityKey }
    });
  };

  // Roll saving throw
  const rollSave = (abilityKey, label) => {
    const bonus = calculateSaveBonus(abilityKey);
    const notation = `1d20${bonus >= 0 ? '+' : ''}${bonus}`;
    const result = roll(notation, { character, forceRoll: true });
    
    // Handle both Promise (confirmation dialog) and direct result
    if (result && typeof result.then === 'function') {
      result.then(resolvedResult => {
        if (resolvedResult && resolvedResult.rolls && resolvedResult.rolls.length > 0) {
          dispatch({
            type: 'ADD_DICE_ROLL_LOG',
            payload: {
              id: `roll-${Date.now()}-${Math.random()}`,
              user: character.name || 'Player',
              character: character,
              purpose: `${label} Saving Throw`,
              rollType: 'save',
              dieType: 'd20',
              notation: notation,
              modifier: bonus,
              result: resolvedResult,
              total: resolvedResult.total,
              timestamp: Date.now()
            }
          });
        }
      });
    } else if (result && result.rolls && result.rolls.length > 0) {
      dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          id: `roll-${Date.now()}-${Math.random()}`,
          user: character.name || 'Player',
          character: character,
          purpose: `${label} Saving Throw`,
          rollType: 'save',
          dieType: 'd20',
          notation: notation,
          modifier: bonus,
          result: result,
          total: result.total,
          timestamp: Date.now()
        }
      });
    }
  };

  return (
    <div className="pc-saves-list">
      <div className="pc-saves-header">
        <h3>Saving Throws</h3>
      </div>
      <div className="pc-saves-items">
        {SAVES_CONFIG.map(config => {
          const save = character.savingThrows?.[config.key] || { proficient: false };
          const bonus = calculateSaveBonus(config.key);
          const indicator = save.proficient ? '●' : '○';

          return (
            <ClickableRoll
              key={config.key}
              rollType="save"
              label={`${config.label} Save`}
              modifier={bonus}
              onRoll={() => rollSave(config.key, config.label)}
              disabled={state.editMode}
            >
              <div className="pc-save-row">
                <button
                  className="pc-save-proficiency-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSaveProficiency(config.key);
                  }}
                  title={save.proficient ? 'Proficient' : 'Not Proficient'}
                >
                  {indicator}
                </button>
                <span className="pc-save-name">
                  {config.short}
                </span>
                <span className="pc-save-bonus">
                  {bonus >= 0 ? '+' : ''}{bonus}
                </span>
              </div>
            </ClickableRoll>
          );
        })}
      </div>
    </div>
  );
};

export default SavingThrows;