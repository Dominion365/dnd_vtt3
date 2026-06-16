import React, { useCallback } from 'react';
import { useGame } from '../../../context/GameContext';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../models/PlayerCharacter';
import { logDiceRoll } from '../../../utils/debugLogger';

/**
 * HitDiceTracker - Display and spend hit dice
 * Shows dots for available hit dice, click to spend
 * In edit mode, clicking spent hit dice recovers them
 */
const HitDiceTracker = ({ character, isEditMode = false }) => {
  const { dispatch } = useGame();
  
  const { total = 0, current = 0, die = 'd8' } = character.hitDice || {};
  
  // Handle spending a hit die
  const handleSpendHitDie = useCallback(() => {
    if (current <= 0) return;
    
    // Roll the hit die
    const dieValue = parseInt(die.substring(1), 10); // "d10" -> 10
    const roll = Math.floor(Math.random() * dieValue) + 1;
    
    // Add CON modifier
    const conMod = character.abilityScores?.constitution
      ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.constitution))
      : 0;
    const healing = Math.max(1, roll + conMod); // Minimum 1 HP
    
    // Calculate new HP (capped at max)
    const newHP = Math.min(
      character.hitPoints.current + healing,
      character.hitPoints.max
    );
    
    // Dispatch actions
    dispatch({
      type: 'UPDATE_PC_HP',
      payload: {
        characterId: character.id,
        hp: newHP
      }
    });
    
    dispatch({
      type: 'UPDATE_HIT_DICE',
      payload: {
        characterId: character.id,
        current: current - 1
      }
    });
    
    // Dispatch descriptive dice roll log
    dispatch({
      type: 'ADD_DICE_ROLL_LOG',
      payload: {
        id: `roll-${Date.now()}-${Math.random()}`,
        user: character.name || 'Player',
        character: character,
        purpose: 'Hit Die (Healing)',
        rollType: 'hitdie',
        dieType: die,
        notation: `${die}+${conMod}`,
        modifier: conMod,
        result: { rolls: [roll], total: roll },
        total: healing,
        timestamp: Date.now()
      }
    });
    
    // Log dice roll (respects debug mode)
    logDiceRoll(
      character,
      'Hit Die',
      `${die}: ${roll} + CON(${conMod})`,
      healing
    );
  }, [character, current, die, dispatch]);
  
  // Handle recovering a hit die (edit mode only)
  const handleRecoverHitDie = useCallback(() => {
    if (!isEditMode) return;
    if (current >= total) return; // Can't recover more than total
    
    dispatch({
      type: 'UPDATE_HIT_DICE',
      payload: {
        characterId: character.id,
        current: current + 1
      }
    });
  }, [character, current, total, isEditMode, dispatch]);
  
  // Render hit die dots
  const renderDots = () => {
    const dots = [];
    for (let i = 0; i < total; i++) {
      const isAvailable = i < current;
      const canRecover = isEditMode && !isAvailable && current < total;
      
      dots.push(
        <button
          key={i}
          className={`pc-sidebar-hit-die-dot ${isAvailable ? 'available' : 'spent'} ${isEditMode && !isAvailable ? 'editable' : ''}`}
          onClick={isAvailable ? handleSpendHitDie : (canRecover ? handleRecoverHitDie : undefined)}
          disabled={!isAvailable && !canRecover}
          title={
            isAvailable 
              ? `Spend Hit Die (${die})` 
              : (canRecover ? `Recover Hit Die (${die}) [Edit Mode]` : 'Spent')
          }
        >
          ●
        </button>
      );
    }
    return dots;
  };
  
  return (
    <div className="pc-sidebar-hit-dice" role="group" aria-label="Hit Dice">
      <div className="pc-sidebar-hit-dice-header">
        <span className="pc-sidebar-hit-dice-label">Hit Dice: {die}</span>
        <span className="pc-sidebar-hit-dice-count" aria-label={`${current} of ${total} hit dice remaining`}>
          {current}/{total}
        </span>
      </div>
      <div className="pc-sidebar-hit-dice-dots" role="group" aria-label="Hit dice available">
        {renderDots()}
      </div>
    </div>
  );
};

export default HitDiceTracker;