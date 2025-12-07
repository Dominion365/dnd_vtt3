import React, { useState, useMemo } from 'react';
import { useGame } from '../../../context/GameContext';
import { calculateInitiative, calculateAbilityModifier, getTotalAbilityScore } from '../../../models/PlayerCharacter';
import BonusBreakdown from '../BonusBreakdown';
import { CharacterCalculator } from '../../../utils/characterCalculator';
import ClickableRoll from '../ClickableRoll';
import { useDice } from '../../../hooks/useDice';

/**
 * InitiativeBadge - Display Initiative with hover tooltip and click to roll
 * Shows initiative calculation breakdown on hover
 */
const InitiativeBadge = ({ character }) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const { dispatch } = useGame();
  const { roll } = useDice();
  
  // Memoize initiative calculation
  const initiative = useMemo(() => calculateInitiative(character), [character]);
  const dexMod = useMemo(() => {
    if (!character.abilityScores?.dexterity) return 0;
    return calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity));
  }, [character.abilityScores?.dexterity]);
  
  // Handle initiative roll
  const handleInitiativeRoll = () => {
    // Roll d20 + initiative modifier
    const notation = `1d20+${initiative}`;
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
              purpose: 'Initiative',
              rollType: 'initiative',
              dieType: 'd20',
              notation: notation,
              modifier: initiative,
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
          purpose: 'Initiative',
          rollType: 'initiative',
          dieType: 'd20',
          notation: notation,
          modifier: initiative,
          result: result,
          total: result.total,
          timestamp: Date.now()
        }
      });
    }
  };
  
  // Get initiative breakdown for tooltip
  const breakdown = useMemo(() => CharacterCalculator.getStatBreakdown(character, 'initiative'), [character]);
  
  return (
    <div
      className="pc-sidebar-initiative-badge"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      aria-label={`Initiative: ${initiative >= 0 ? '+' : ''}${initiative}`}
    >
      <ClickableRoll
        rollType="initiative"
        label="Initiative"
        modifier={initiative}
        onRoll={handleInitiativeRoll}
      >
        <div className="pc-sidebar-initiative-value">
          <span className="pc-sidebar-initiative-number" aria-hidden="true">
            {initiative >= 0 ? '+' : ''}{initiative}
          </span>
          <span className="pc-sidebar-initiative-label">Initiative</span>
        </div>
      </ClickableRoll>
      
      <BonusBreakdown
        breakdown={breakdown}
        statName="Initiative"
        show={showTooltip}
      />
    </div>
  );
};

export default InitiativeBadge;