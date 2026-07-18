/**
 * PerformanceMinigame.jsx - Performance for Tips Mini-game
 * 
 * Players can choose a performance type and roll to entertain the crowd.
 * Different classes get bonuses for different performance types.
 */

import React, { useState, useCallback } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useGauntletOptional } from '../../../../context/GauntletContext';
import {
  PERFORMANCE_OPTIONS,
  PERFORMANCE_CONFIG,
  rollDice,
  getSkillModifier,
  getCharacterClass,
  hasClassBonus
} from './TavernData';
import './PerformanceMinigame.css';
import { rollHudEventD20 } from '../../../../utils/hudEventDice';

/**
 * Performance Option Card
 */
const PerformanceOption = ({ 
  option, 
  character, 
  isSelected, 
  onSelect 
}) => {
  const charClass = getCharacterClass(character);
  const hasBonus = hasClassBonus(character, option.bonusFor);
  
  return (
    <div 
      className={`performance-option ${isSelected ? 'selected' : ''} ${hasBonus ? 'has-bonus' : ''}`}
      onClick={() => onSelect(option)}
    >
      <div className="option-icon">{option.icon}</div>
      <div className="option-info">
        <h4>{option.name}</h4>
        <p>{option.description}</p>
        <div className="option-details">
          <span className="skill-badge">{option.skill}</span>
          {hasBonus && (
            <span className="class-bonus-badge">
              +{option.classBonus} ({charClass})
            </span>
          )}
        </div>
      </div>
      {isSelected && <span className="selected-indicator">✓</span>}
    </div>
  );
};

/**
 * Roll Animation Component
 */
const RollAnimation = ({ roll, isAnimating }) => {
  const [displayedRoll, setDisplayedRoll] = useState(1);
  
  React.useEffect(() => {
    if (isAnimating) {
      const interval = setInterval(() => {
        setDisplayedRoll(Math.floor(Math.random() * 20) + 1);
      }, 50);
      
      return () => clearInterval(interval);
    } else if (roll !== null) {
      setDisplayedRoll(roll);
    }
  }, [isAnimating, roll]);
  
  return (
    <div className={`roll-animation ${isAnimating ? 'rolling' : ''} ${roll === 20 ? 'nat-20' : roll === 1 ? 'nat-1' : ''}`}>
      <span className="roll-value">{displayedRoll}</span>
    </div>
  );
};

/**
 * Main Performance Minigame Component
 */
const PerformanceMinigame = ({ 
  character, 
  corner = 'bottomLeft',
  hudSettings = {},
  onComplete, 
  onCancel 
}) => {
  const { state, dispatch } = useGame();
  const gauntlet = useGauntletOptional();
  
  // State
  const [selectedOption, setSelectedOption] = useState(null);
  const [phase, setPhase] = useState('select'); // 'select' | 'rolling' | 'result'
  const [rollResult, setRollResult] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  
  // Calculate skill bonus
  const calculateBonus = useCallback((option) => {
    if (!option || !character) return 0;
    
    const skillBonus = getSkillModifier(character, option.skill);
    const classBonus = hasClassBonus(character, option.bonusFor) ? option.classBonus : 0;
    
    return skillBonus + classBonus;
  }, [character]);
  
  // Handle performance roll
  const handlePerform = useCallback(async () => {
    if (!selectedOption) return;
    
    setPhase('rolling');
    setIsAnimating(true);
    
    const bonus = calculateBonus(selectedOption);
    if (hudSettings.diceMode !== 'digital') {
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    const roll = await rollHudEventD20({
      dispatch,
      hudSettings,
      corner,
      character,
      modifier: bonus,
      label: `${selectedOption.skill} performance check (DC ${PERFORMANCE_CONFIG.baseDC})`
    });
      const total = roll + bonus;
      const dc = PERFORMANCE_CONFIG.baseDC;
      
      setIsAnimating(false);
      
      // Determine result
      let result;
      if (roll === 20) {
        // Critical success
        const gold = rollDice(PERFORMANCE_CONFIG.rewards.criticalSuccess.gold);
        const crowdFavor = PERFORMANCE_CONFIG.rewards.criticalSuccess.crowdFavor + selectedOption.crowdFavorBonus;
        result = {
          success: true,
          critical: true,
          roll,
          bonus,
          total,
          dc,
          title: 'Legendary Performance!',
          message: PERFORMANCE_CONFIG.rewards.criticalSuccess.message,
          rewards: { gold, crowdFavor }
        };
      } else if (roll === 1) {
        // Critical failure
        result = {
          success: false,
          critical: true,
          roll,
          bonus,
          total,
          dc,
          title: 'Disaster!',
          message: PERFORMANCE_CONFIG.rewards.criticalFailure.message,
          rewards: { 
            gold: 0, 
            crowdFavor: PERFORMANCE_CONFIG.rewards.criticalFailure.crowdFavor 
          }
        };
      } else if (total >= dc) {
        // Success
        const charismaBonus = getSkillModifier(character, 'persuasion'); // CHA-based
        const gold = rollDice(PERFORMANCE_CONFIG.rewards.success.gold) + Math.max(0, charismaBonus);
        const crowdFavor = selectedOption.crowdFavorBonus;
        result = {
          success: true,
          critical: false,
          roll,
          bonus,
          total,
          dc,
          title: 'Great Performance!',
          message: PERFORMANCE_CONFIG.rewards.success.message,
          rewards: { gold, crowdFavor }
        };
      } else {
        // Failure
        const gold = rollDice(PERFORMANCE_CONFIG.rewards.failure.gold);
        result = {
          success: false,
          critical: false,
          roll,
          bonus,
          total,
          dc,
          title: 'Mediocre Performance',
          message: PERFORMANCE_CONFIG.rewards.failure.message,
          rewards: { gold, crowdFavor: 0 }
        };
      }
      
      setRollResult(result);
      setPhase('result');
      
      // Apply gold rewards to individual character's inventory
      if (result.rewards.gold > 0 && character?.id) {
        // Get current gold - check both token data and playerCharacters Map
        const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
        const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
        const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;
        const currentGold = Math.max(tokenGold, pcMapGold);
        
        const newGold = currentGold + result.rewards.gold;
        
        // Update character's inventory gold
        dispatch?.({ 
          type: 'UPDATE_PC_CURRENCY', 
          payload: { 
            characterId: character.id, 
            currencyType: 'gold',
            value: newGold
          } 
        });
        
        // Also update 'gp' for compatibility
        dispatch?.({ 
          type: 'UPDATE_PC_CURRENCY', 
          payload: { 
            characterId: character.id, 
            currencyType: 'gold',
            value: newGold
          } 
        });
      }
      
      if (result.rewards.crowdFavor !== 0) {
        if (gauntlet?.addCrowdFavor) {
          gauntlet.addCrowdFavor(result.rewards.crowdFavor);
        } else {
          dispatch?.({ 
            type: 'UPDATE_CROWD_FAVOR', 
            payload: { amount: result.rewards.crowdFavor } 
          });
        }
      }
      
      // Mark performance as used
      dispatch?.({ 
        type: 'USE_REST_ACTIVITY', 
        payload: { characterId: character?.id, activity: 'performance' } 
      });
      
  }, [selectedOption, character, calculateBonus, dispatch, hudSettings, corner, state.playerCharacters, gauntlet]);
  
  // Handle completion
  const handleComplete = useCallback(() => {
    onComplete(rollResult);
  }, [rollResult, onComplete]);
  
  return (
    <div className="performance-minigame">
      {/* Selection Phase */}
      {phase === 'select' && (
        <>
          <div className="performance-header">
            <h3>🎭 Choose Your Performance</h3>
            <p>Select how you want to entertain the crowd</p>
          </div>
          
          <div className="performance-options">
            {PERFORMANCE_OPTIONS.map(option => (
              <PerformanceOption
                key={option.id}
                option={option}
                character={character}
                isSelected={selectedOption?.id === option.id}
                onSelect={setSelectedOption}
              />
            ))}
          </div>
          
          {selectedOption && (
            <div className="performance-preview">
              <div className="preview-stats">
                <span className="preview-label">Your bonus:</span>
                <span className="preview-value">+{calculateBonus(selectedOption)}</span>
                <span className="preview-dc">vs DC {PERFORMANCE_CONFIG.baseDC}</span>
              </div>
            </div>
          )}
          
          <div className="performance-actions">
            <button 
              className="cancel-btn"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button 
              className="perform-btn"
              onClick={handlePerform}
              disabled={!selectedOption}
            >
              🎲 Perform!
            </button>
          </div>
        </>
      )}
      
      {/* Rolling Phase */}
      {phase === 'rolling' && (
        <div className="performance-rolling">
          <h3>Rolling for {selectedOption?.name}...</h3>
          <RollAnimation roll={null} isAnimating={isAnimating} />
          <p className="rolling-flavor">The crowd watches with anticipation...</p>
        </div>
      )}
      
      {/* Result Phase */}
      {phase === 'result' && rollResult && (
        <div className={`performance-result ${rollResult.success ? 'success' : 'failure'} ${rollResult.critical ? 'critical' : ''}`}>
          <div className="result-title">
            {rollResult.critical && (
              <span className="critical-indicator">
                {rollResult.success ? '⭐ NATURAL 20! ⭐' : '💀 NATURAL 1! 💀'}
              </span>
            )}
            <h3>{rollResult.title}</h3>
          </div>
          
          <div className="result-roll-display">
            <RollAnimation roll={rollResult.roll} isAnimating={false} />
            <div className="roll-breakdown">
              <span className="roll-base">[{rollResult.roll}]</span>
              <span className="roll-plus">+</span>
              <span className="roll-bonus">{rollResult.bonus}</span>
              <span className="roll-equals">=</span>
              <span className="roll-total">{rollResult.total}</span>
              <span className="roll-vs">vs DC {rollResult.dc}</span>
            </div>
          </div>
          
          <p className="result-message">{rollResult.message}</p>
          
          <div className="result-rewards">
            {rollResult.rewards.gold > 0 && (
              <div className="reward-item gold">
                <span className="reward-icon">💰</span>
                <span className="reward-amount">+{rollResult.rewards.gold} gp</span>
              </div>
            )}
            {rollResult.rewards.crowdFavor !== 0 && (
              <div className={`reward-item favor ${rollResult.rewards.crowdFavor > 0 ? 'positive' : 'negative'}`}>
                <span className="reward-icon">👥</span>
                <span className="reward-amount">
                  {rollResult.rewards.crowdFavor > 0 ? '+' : ''}{rollResult.rewards.crowdFavor} Crowd Favor
                </span>
              </div>
            )}
          </div>
          
          <button className="continue-btn" onClick={handleComplete}>
            Continue
          </button>
        </div>
      )}
    </div>
  );
};

export default PerformanceMinigame;
