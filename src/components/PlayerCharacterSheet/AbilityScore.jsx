import React from 'react';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../models/PlayerCharacter';
import { logDiceRoll } from '../../utils/debugLogger';
import { useDice } from '../../hooks/useDice';
import { useGame } from '../../context/GameContext';
import EditableValue from './EditableValue';
import BonusBadge from './BonusBadge';
import ClickableRoll from './ClickableRoll';
import { getBonusSources } from '../../utils/bonusEngine';

/**
 * AbilityScore - Individual ability score display box
 * Shows ability name, total score, and modifier
 */
const AbilityScore = ({ abilityKey, abilityData, abilityName, character }) => {
  const { roll } = useDice();
  const { state, dispatch } = useGame();
  
  // Calculate total score and modifier
  const totalScore = getTotalAbilityScore(abilityData);
  const modifier = calculateAbilityModifier(totalScore);
  
  // Handle base ability score change in edit mode
  const handleScoreChange = (newValue) => {
    dispatch({
      type: 'UPDATE_ABILITY_SCORE',
      payload: {
        characterId: character.id,
        ability: abilityKey,
        value: newValue
      }
    });
    
    // Trigger auto-calculation if enabled
    if (character.settings?.character?.autoCalculate !== false) {
      setTimeout(() => {
        dispatch({
          type: 'RECALCULATE_CHARACTER',
          payload: { characterId: character.id }
        });
      }, 100); // Small delay to ensure the ability score is updated first
    }
  };
  
  // Format modifier with + or -
  const modifierText = modifier >= 0 ? `+${modifier}` : `${modifier}`;
  
  /**
   * Handle ability check roll (d20 + modifier)
   */
  const handleRoll = ({ advantage }) => {
    // Create dice notation for d20 + modifier
    const notation = `1d20${modifierText}`;
    
    // Use dice hook which will automatically use 3D dice if enabled
    const result = roll(notation, { character, advantage, forceRoll: true });
    
    // Handle both Promise (confirmation dialog) and direct result
    if (result && typeof result.then === 'function') {
      result.then(resolvedResult => {
        if (resolvedResult && resolvedResult.rolls && resolvedResult.rolls.length > 0) {
          logDiceRoll(
            character,
            'Ability Check',
            `${character.name} - ${abilityName}: ${notation}`,
            resolvedResult.total
          );
          
          dispatch({
            type: 'ADD_DICE_ROLL_LOG',
            payload: {
              id: `roll-${Date.now()}-${Math.random()}`,
              user: character.name || 'Player',
              character: character,
              purpose: `${abilityName} Check`,
              rollType: 'ability',
              dieType: 'd20',
              notation: notation,
              modifier: modifier,
              result: resolvedResult,
              total: resolvedResult.total,
              timestamp: Date.now()
            }
          });
        }
      });
    } else if (result && result.rolls && result.rolls.length > 0) {
      logDiceRoll(
        character,
        'Ability Check',
        `${character.name} - ${abilityName}: ${notation}`,
        result.total
      );
      
      dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          id: `roll-${Date.now()}-${Math.random()}`,
          user: character.name || 'Player',
          character: character,
          purpose: `${abilityName} Check`,
          rollType: 'ability',
          dieType: 'd20',
          notation: notation,
          modifier: modifier,
          result: result,
          total: result.total,
          timestamp: Date.now()
        }
      });
    }
  };
  
  return (
    <div className="pc-ability-score">
      <div className="pc-ability-name">{abilityName}</div>
      {state.editMode ? (
        <EditableValue
          value={abilityData.base}
          onChange={handleScoreChange}
          editMode={state.editMode}
          type="number"
          min={1}
          max={30}
          className="pc-ability-total"
        />
      ) : (
        <div className="pc-ability-total">{totalScore}</div>
      )}
      <ClickableRoll
        rollType="ability"
        label={`${abilityName} Check`}
        modifier={modifier}
        onRoll={handleRoll}
        disabled={state.editMode}
        character={character}
      >
        <div
          className="pc-ability-modifier"
          aria-label={`${abilityName} modifier: ${modifierText}`}
        >
          {modifierText}
        </div>
      </ClickableRoll>
      <BonusBadge
        bonuses={getBonusSources(character, 'abilityScores', abilityKey)}
        statName={abilityName}
      />
    </div>
  );
};

export default AbilityScore;