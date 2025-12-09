/**
 * BarFightMinigame.jsx - Bar Fight Mini-game Component
 * 
 * Players can start bar fights for crowd favor.
 * Risk vs reward mechanic with multi-round combat.
 */

import React, { useState, useCallback, useEffect } from 'react';
import { useGame } from '../../../../context/GameContext';
import {
  BAR_FIGHT_CONFIG,
  BAR_FIGHT_OPPONENTS,
  BAR_FIGHT_OUTCOMES,
  rollD20,
  rollDice,
  getSkillModifier,
  selectBarFightOpponent
} from './TavernData';
import './BarFightMinigame.css';

/**
 * Opponent Display Card
 */
const OpponentCard = ({ opponent }) => {
  const getDifficultyColor = () => {
    switch (opponent.difficulty) {
      case 'easy': return 'easy';
      case 'medium': return 'medium';
      case 'hard': return 'hard';
      default: return '';
    }
  };
  
  return (
    <div className={`opponent-card ${getDifficultyColor()}`}>
      <div className="opponent-avatar">{opponent.avatar}</div>
      <div className="opponent-info">
        <h4>{opponent.name}</h4>
        <p>{opponent.description}</p>
        <span className={`difficulty-badge ${opponent.difficulty}`}>
          {opponent.difficulty.toUpperCase()}
        </span>
      </div>
    </div>
  );
};

/**
 * Round Result Display
 */
const RoundResult = ({ round, playerRoll, playerTotal, opponentRoll, opponentTotal, won }) => {
  return (
    <div className={`round-result ${won ? 'won' : 'lost'}`}>
      <div className="round-header">
        <span className="round-number">Round {round}</span>
        <span className={`round-outcome ${won ? 'win' : 'lose'}`}>
          {won ? '✓ Won' : '✗ Lost'}
        </span>
      </div>
      <div className="round-rolls">
        <div className="roll-side player">
          <span className="roll-label">You</span>
          <span className="roll-value">[{playerRoll}] → {playerTotal}</span>
        </div>
        <span className="vs">VS</span>
        <div className="roll-side opponent">
          <span className="roll-label">Opponent</span>
          <span className="roll-value">[{opponentRoll}] → {opponentTotal}</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Fight Animation Component
 */
const FightAnimation = ({ isAnimating }) => {
  const [frame, setFrame] = useState(0);
  const frames = ['👊', '💥', '🤜', '💫', '🤛', '⚡'];
  
  useEffect(() => {
    if (isAnimating) {
      const interval = setInterval(() => {
        setFrame(f => (f + 1) % frames.length);
      }, 150);
      return () => clearInterval(interval);
    }
  }, [isAnimating, frames.length]);
  
  return (
    <div className="fight-animation">
      <span className="fight-frame">{frames[frame]}</span>
    </div>
  );
};

/**
 * Final Result Display
 */
const FinalResult = ({ result, onClose }) => {
  const getResultClass = () => {
    if (result.critical && result.won) return 'critical-win';
    if (result.critical && !result.won) return 'critical-lose';
    if (result.won) return 'win';
    return 'lose';
  };
  
  return (
    <div className={`final-result ${getResultClass()}`}>
      <div className="result-icon">
        {result.critical && result.won ? '🏆' :
         result.won ? '💪' :
         result.critical ? '😵' : '😓'}
      </div>
      
      {result.critical && (
        <span className="critical-badge">
          {result.won ? '⭐ KNOCKOUT!' : '💀 BRUTAL DEFEAT'}
        </span>
      )}
      
      <h3>{result.won ? 'Victory!' : 'Defeated...'}</h3>
      
      <p className="result-message">{result.message}</p>
      
      <div className="result-rewards">
        {result.crowdFavor !== 0 && (
          <div className={`reward-item favor ${result.crowdFavor > 0 ? 'positive' : 'negative'}`}>
            <span className="reward-icon">👥</span>
            <span className="reward-value">
              {result.crowdFavor > 0 ? '+' : ''}{result.crowdFavor} Crowd Favor
            </span>
          </div>
        )}
        
        {result.gold && (
          <div className="reward-item gold">
            <span className="reward-icon">💰</span>
            <span className="reward-value">+{result.gold} gp</span>
          </div>
        )}
        
        {result.damage && (
          <div className="reward-item damage">
            <span className="reward-icon">💔</span>
            <span className="reward-value">-{result.damage} HP</span>
          </div>
        )}
        
        {result.title && (
          <div className="reward-item title">
            <span className="reward-icon">🎖️</span>
            <span className="reward-value">{result.title}</span>
          </div>
        )}
        
        {result.disadvantage && (
          <div className="reward-item debuff">
            <span className="reward-icon">⚠️</span>
            <span className="reward-value">Disadvantage on first combat roll</span>
          </div>
        )}
      </div>
      
      <button className="close-btn" onClick={onClose}>
        Done
      </button>
    </div>
  );
};

/**
 * Main Bar Fight Minigame Component
 */
const BarFightMinigame = ({ 
  character, 
  onComplete, 
  onCancel 
}) => {
  const { dispatch } = useGame();
  
  // State
  const [phase, setPhase] = useState('initiation'); // 'initiation' | 'opponent' | 'fighting' | 'result'
  const [opponent, setOpponent] = useState(null);
  const [currentRound, setCurrentRound] = useState(0);
  const [roundResults, setRoundResults] = useState([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [finalResult, setFinalResult] = useState(null);
  const [initiationResult, setInitiationResult] = useState(null);
  
  // Calculate player's combat bonus
  const getPlayerBonus = useCallback(() => {
    const athleticsBonus = getSkillModifier(character, 'athletics');
    const acrobaticsBonus = getSkillModifier(character, 'acrobatics');
    return Math.max(athleticsBonus, acrobaticsBonus);
  }, [character]);
  
  // Handle fight initiation
  const handleInitiateFight = useCallback(() => {
    setIsAnimating(true);
    
    setTimeout(() => {
      const roll = rollD20();
      const skill = 'intimidation';
      const bonus = getSkillModifier(character, skill);
      const total = roll + bonus;
      const success = total >= BAR_FIGHT_CONFIG.initiationDC;
      
      setInitiationResult({
        roll,
        bonus,
        total,
        success,
        dc: BAR_FIGHT_CONFIG.initiationDC
      });
      
      setIsAnimating(false);
      
      if (success) {
        // Select opponent
        const selectedOpponent = selectBarFightOpponent();
        setOpponent(selectedOpponent);
        setPhase('opponent');
      } else {
        // Failed to start fight - back down
        const result = {
          won: false,
          critical: false,
          crowdFavor: -1,
          message: "You couldn't find anyone willing to fight. The crowd snickers.",
          damage: 0
        };
        
        dispatch?.({
          type: 'UPDATE_CROWD_FAVOR',
          payload: { amount: result.crowdFavor }
        });
        
        dispatch?.({
          type: 'USE_REST_ACTIVITY',
          payload: { characterId: character?.id, activity: 'barFight' }
        });
        
        setFinalResult(result);
        setPhase('result');
      }
    }, 1000);
  }, [character, dispatch]);
  
  // Start the actual fight
  const handleStartFight = useCallback(() => {
    setPhase('fighting');
    setCurrentRound(1);
    runRound(1);
  }, []);
  
  // Run a single round
  const runRound = useCallback((roundNum) => {
    setIsAnimating(true);
    
    setTimeout(() => {
      const playerRoll = rollD20();
      const playerBonus = getPlayerBonus();
      const playerTotal = playerRoll + playerBonus;
      
      const opponentRoll = rollD20();
      const opponentTotal = opponentRoll + opponent.bonusMod;
      
      const won = playerTotal >= opponentTotal;
      
      const roundResult = {
        round: roundNum,
        playerRoll,
        playerTotal,
        opponentRoll,
        opponentTotal,
        won
      };
      
      setRoundResults(prev => [...prev, roundResult]);
      setIsAnimating(false);
      
      // Check if fight is over
      const allResults = [...roundResults, roundResult];
      const wins = allResults.filter(r => r.won).length;
      const losses = allResults.filter(r => !r.won).length;
      
      if (wins >= BAR_FIGHT_CONFIG.roundsToWin || losses >= BAR_FIGHT_CONFIG.roundsToWin || roundNum >= BAR_FIGHT_CONFIG.rounds) {
        // Fight is over
        setTimeout(() => {
          resolveFight(allResults);
        }, 1000);
      } else {
        // Continue to next round
        setTimeout(() => {
          setCurrentRound(roundNum + 1);
          runRound(roundNum + 1);
        }, 1500);
      }
    }, 1500);
  }, [opponent, getPlayerBonus, roundResults]);
  
  // Resolve the fight
  const resolveFight = useCallback((results) => {
    const wins = results.filter(r => r.won).length;
    const losses = results.filter(r => !r.won).length;
    const won = wins >= losses;
    
    // Check for critical results
    const hasCritWin = results.some(r => r.playerRoll === 20 && r.won);
    const hasCritLose = results.some(r => r.playerRoll === 1 && !r.won);
    
    let outcome;
    if (won && hasCritWin) {
      outcome = { ...BAR_FIGHT_OUTCOMES.criticalWin, won: true, critical: true };
    } else if (!won && hasCritLose) {
      outcome = { ...BAR_FIGHT_OUTCOMES.criticalLose, won: false, critical: true };
      outcome.damage = rollDice(outcome.damage);
    } else if (won) {
      outcome = { ...BAR_FIGHT_OUTCOMES.win, won: true, critical: false };
    } else {
      outcome = { ...BAR_FIGHT_OUTCOMES.lose, won: false, critical: false };
      outcome.damage = rollDice(outcome.damage);
    }
    
    // Apply results
    dispatch?.({
      type: 'UPDATE_CROWD_FAVOR',
      payload: { amount: outcome.crowdFavor }
    });
    
    if (outcome.gold) {
      dispatch?.({
        type: 'ADD_GOLD',
        payload: { characterId: character?.id, amount: outcome.gold }
      });
    }
    
    if (outcome.damage) {
      dispatch?.({
        type: 'DAMAGE_CHARACTER',
        payload: { characterId: character?.id, damage: outcome.damage }
      });
    }
    
    if (outcome.title) {
      dispatch?.({
        type: 'ADD_CHARACTER_BUFF',
        payload: { 
          characterId: character?.id, 
          buff: { type: 'title', name: outcome.title, duration: outcome.titleDuration || 1 }
        }
      });
    }
    
    if (outcome.disadvantage) {
      dispatch?.({
        type: 'ADD_CHARACTER_DEBUFF',
        payload: { 
          characterId: character?.id, 
          debuff: { type: 'disadvantage', target: 'first_combat_roll', duration: 1 }
        }
      });
    }
    
    dispatch?.({
      type: 'USE_REST_ACTIVITY',
      payload: { characterId: character?.id, activity: 'barFight' }
    });
    
    setFinalResult(outcome);
    setPhase('result');
  }, [character, dispatch]);
  
  // Handle completion
  const handleComplete = useCallback(() => {
    onComplete(finalResult);
  }, [finalResult, onComplete]);
  
  return (
    <div className="barfight-minigame">
      {/* Initiation Phase */}
      {phase === 'initiation' && (
        <div className="initiation-phase">
          <div className="phase-header">
            <h3>👊 Looking for a Fight</h3>
            <p>Make an Intimidation check to pick a fight!</p>
          </div>
          
          {!initiationResult && !isAnimating && (
            <div className="initiation-info">
              <div className="check-info">
                <span>Intimidation Check</span>
                <span className="dc">DC {BAR_FIGHT_CONFIG.initiationDC}</span>
              </div>
              <p className="warning">⚠️ Bar fights are risky! You could get hurt.</p>
            </div>
          )}
          
          {isAnimating && (
            <FightAnimation isAnimating={true} />
          )}
          
          {initiationResult && !initiationResult.success && (
            <div className="initiation-failed">
              <div className="roll-display">
                [{initiationResult.roll}] + {initiationResult.bonus} = {initiationResult.total} vs DC {initiationResult.dc}
              </div>
              <p>No one takes the bait...</p>
            </div>
          )}
          
          {!initiationResult && !isAnimating && (
            <div className="initiation-actions">
              <button className="cancel-btn" onClick={onCancel}>
                Never mind
              </button>
              <button className="fight-btn" onClick={handleInitiateFight}>
                👊 Start Something
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Opponent Reveal Phase */}
      {phase === 'opponent' && opponent && (
        <div className="opponent-phase">
          <div className="phase-header">
            <h3>🎯 Opponent Found!</h3>
            <div className="initiation-success">
              <div className="roll-display">
                [{initiationResult.roll}] + {initiationResult.bonus} = {initiationResult.total} ✓
              </div>
            </div>
          </div>
          
          <OpponentCard opponent={opponent} />
          
          <div className="fight-preview">
            <div className="stat-row">
              <span>Your bonus:</span>
              <span className="stat-value">+{getPlayerBonus()}</span>
            </div>
            <div className="stat-row">
              <span>Their bonus:</span>
              <span className="stat-value">+{opponent.bonusMod}</span>
            </div>
            <div className="stat-row">
              <span>Rounds to win:</span>
              <span className="stat-value">{BAR_FIGHT_CONFIG.roundsToWin}/{BAR_FIGHT_CONFIG.rounds}</span>
            </div>
          </div>
          
          <div className="opponent-actions">
            <button className="cancel-btn" onClick={onCancel}>
              Back Down (-1 Favor)
            </button>
            <button className="fight-btn" onClick={handleStartFight}>
              💥 Fight!
            </button>
          </div>
        </div>
      )}
      
      {/* Fighting Phase */}
      {phase === 'fighting' && (
        <div className="fighting-phase">
          <div className="phase-header">
            <h3>⚔️ Round {currentRound} of {BAR_FIGHT_CONFIG.rounds}</h3>
            <div className="score-display">
              <span className="wins">Wins: {roundResults.filter(r => r.won).length}</span>
              <span className="losses">Losses: {roundResults.filter(r => !r.won).length}</span>
            </div>
          </div>
          
          {isAnimating && (
            <FightAnimation isAnimating={true} />
          )}
          
          <div className="round-history">
            {roundResults.map((result, index) => (
              <RoundResult key={index} {...result} />
            ))}
          </div>
          
          {!isAnimating && roundResults.length < currentRound && (
            <p className="waiting">Preparing next round...</p>
          )}
        </div>
      )}
      
      {/* Result Phase */}
      {phase === 'result' && finalResult && (
        <FinalResult result={finalResult} onClose={handleComplete} />
      )}
    </div>
  );
};

export default BarFightMinigame;
