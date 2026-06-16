/**
 * GamblingMinigame.jsx - Gambling Mini-game Component
 * 
 * Players can gamble at various games in the tavern.
 * Includes insight check to detect cheating and affects win chances.
 */

import React, { useState, useCallback } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useGauntletOptional } from '../../../../context/GauntletContext';
import {
  GAMBLING_CONFIG,
  rollD20,
  getSkillModifier,
  resolveGamble
} from './TavernData';
import './GamblingMinigame.css';

/**
 * Game Selection Card
 */
const GameCard = ({ game, gold, isSelected, onSelect }) => {
  const canAfford = gold >= game.minBet;
  
  return (
    <div 
      className={`game-card ${isSelected ? 'selected' : ''} ${!canAfford ? 'disabled' : ''}`}
      onClick={() => canAfford && onSelect(game)}
    >
      <div className="game-icon">{game.icon}</div>
      <div className="game-info">
        <h4>{game.name}</h4>
        <p>{game.description}</p>
        <div className="game-stats">
          <span className="bet-range">Bet: {game.minBet}-{game.maxBet} gp</span>
          <span className="win-chance">{Math.round(game.baseWinChance * 100)}% base</span>
          <span className="multiplier">×{game.winMultiplier}</span>
        </div>
      </div>
      {isSelected && <span className="selected-check">✓</span>}
      {!canAfford && <span className="cant-afford">Need {game.minBet} gp</span>}
    </div>
  );
};

/**
 * Bet Slider Component
 */
const BetSlider = ({ game, gold, bet, onBetChange }) => {
  const maxBet = Math.min(game.maxBet, gold);
  
  return (
    <div className="bet-slider-container">
      <div className="bet-header">
        <span className="bet-label">Your Bet:</span>
        <span className="bet-amount">{bet} gp</span>
      </div>
      <input
        type="range"
        min={game.minBet}
        max={maxBet}
        value={bet}
        onChange={(e) => onBetChange(parseInt(e.target.value))}
        className="bet-slider"
      />
      <div className="bet-range-labels">
        <span>{game.minBet}</span>
        <span>{maxBet}</span>
      </div>
      <div className="potential-winnings">
        <span>Potential win: </span>
        <span className="win-amount">{Math.floor(bet * game.winMultiplier)} gp</span>
      </div>
    </div>
  );
};

/**
 * Insight Check Phase
 */
const InsightCheckPhase = ({ game, character, onComplete, onSkip }) => {
  const [isRolling, setIsRolling] = useState(false);
  const [result, setResult] = useState(null);
  
  const handleInsightCheck = () => {
    setIsRolling(true);
    
    setTimeout(() => {
      const roll = rollD20();
      const bonus = getSkillModifier(character, 'insight');
      const total = roll + bonus;
      const success = total >= game.insightDC;
      
      let message;
      if (roll === 20) {
        message = "You catch them cheating red-handed!";
      } else if (roll === 1) {
        message = "You look suspicious... the dealer noticed.";
      } else if (success) {
        message = "You spot some tricks. +5% win chance!";
      } else {
        message = "The game looks fair to you.";
      }
      
      setResult({ roll, bonus, total, success, message, dc: game.insightDC });
      setIsRolling(false);
    }, 1200);
  };
  
  return (
    <div className="insight-check-phase">
      <h4>🔍 Check for Cheating?</h4>
      <p>Make an Insight check to see if the house is cheating.</p>
      
      {!result ? (
        <div className="insight-actions">
          <button 
            className="insight-btn"
            onClick={handleInsightCheck}
            disabled={isRolling}
          >
            {isRolling ? '🎲 Rolling...' : '🎲 Roll Insight'}
          </button>
          <button className="skip-btn" onClick={onSkip}>
            Skip (Play fair)
          </button>
        </div>
      ) : (
        <div className={`insight-result ${result.roll === 20 ? 'nat-20' : result.roll === 1 ? 'nat-1' : result.success ? 'success' : ''}`}>
          <div className="roll-display">
            [{result.roll}] + {result.bonus} = {result.total} vs DC {result.dc}
          </div>
          <p className="result-message">{result.message}</p>
          <button className="continue-btn" onClick={() => onComplete(result)}>
            Continue to Game
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Gambling Result Display
 */
const GamblingResult = ({ result, onClose }) => {
  const getResultClass = () => {
    if (result.result === 'caught_cheating') return 'caught-cheating';
    if (result.result === 'win') return 'win';
    return 'lose';
  };
  
  return (
    <div className={`gambling-result ${getResultClass()}`}>
      <div className="result-icon">
        {result.result === 'caught_cheating' ? '🕵️' : 
         result.result === 'win' ? '🎉' : '😞'}
      </div>
      <h3>
        {result.result === 'caught_cheating' ? 'Caught Cheating!' :
         result.result === 'win' ? 'You Win!' : 'You Lose...'}
      </h3>
      <p className="result-message">{result.message}</p>
      <div className={`gold-change ${result.goldChange >= 0 ? 'gain' : 'loss'}`}>
        <span className="gold-icon">💰</span>
        <span className="gold-amount">
          {result.goldChange >= 0 ? '+' : ''}{result.goldChange} gp
        </span>
      </div>
      <button className="close-btn" onClick={onClose}>
        Done
      </button>
    </div>
  );
};

/**
 * Main Gambling Minigame Component
 */
const GamblingMinigame = ({ 
  character, 
  gold,
  attemptsRemaining,
  onComplete, 
  onCancel 
}) => {
  const { dispatch } = useGame();
  const gauntlet = useGauntletOptional();
  
  // State
  const [selectedGame, setSelectedGame] = useState(null);
  const [bet, setBet] = useState(5);
  const [phase, setPhase] = useState('select'); // 'select' | 'insight' | 'playing' | 'result'
  const [insightResult, setInsightResult] = useState(null);
  const [gamblingResult, setGamblingResult] = useState(null);
  
  // Handle game selection
  const handleSelectGame = useCallback((game) => {
    setSelectedGame(game);
    setBet(game.minBet);
  }, []);
  
  // Handle bet change
  const handleBetChange = useCallback((newBet) => {
    if (selectedGame) {
      setBet(Math.max(selectedGame.minBet, Math.min(newBet, gold)));
    }
  }, [selectedGame, gold]);
  
  // Start the game (go to insight check)
  const handleStartGame = useCallback(() => {
    setPhase('insight');
  }, []);
  
  // Handle insight check completion
  const handleInsightComplete = useCallback((result) => {
    setInsightResult(result);
    setPhase('playing');
    
    // Resolve gambling after a short delay
    setTimeout(() => {
      const gamblingOutcome = resolveGamble(
        selectedGame, 
        bet, 
        result?.roll || 10, 
        result?.total || 10
      );
      
      // Apply gold change to individual character's inventory
      if (gamblingOutcome.goldChange !== 0 && character?.id) {
        // Get current gold - check both token data and playerCharacters Map
        const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
        const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
        const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;
        const currentGold = Math.max(tokenGold, pcMapGold);
        
        const newGold = Math.max(0, currentGold + gamblingOutcome.goldChange);
        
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
      
      // Increment gambling counter
      dispatch?.({
        type: 'INCREMENT_REST_ACTIVITY',
        payload: { characterId: character?.id, activity: 'gambling' }
      });
      
      setGamblingResult(gamblingOutcome);
      setPhase('result');
    }, 1500);
  }, [selectedGame, bet, character, dispatch]);
  
  // Skip insight check
  const handleSkipInsight = useCallback(() => {
    handleInsightComplete(null);
  }, [handleInsightComplete]);
  
  // Handle completion
  const handleComplete = useCallback(() => {
    onComplete({
      ...gamblingResult,
      game: selectedGame?.name,
      bet
    });
  }, [gamblingResult, selectedGame, bet, onComplete]);
  
  // Get games as array
  const games = Object.values(GAMBLING_CONFIG.games);
  
  return (
    <div className="gambling-minigame">
      {/* Game Selection Phase */}
      {phase === 'select' && (
        <>
          <div className="gambling-header">
            <h3>🎲 Choose a Game</h3>
            <div className="gambling-info">
              <span className="gold-display">💰 {gold} gp</span>
              <span className="attempts-display">
                {attemptsRemaining} game{attemptsRemaining !== 1 ? 's' : ''} left
              </span>
            </div>
          </div>
          
          <div className="games-list">
            {games.map(game => (
              <GameCard
                key={game.id}
                game={game}
                gold={gold}
                isSelected={selectedGame?.id === game.id}
                onSelect={handleSelectGame}
              />
            ))}
          </div>
          
          {selectedGame && (
            <BetSlider
              game={selectedGame}
              gold={gold}
              bet={bet}
              onBetChange={handleBetChange}
            />
          )}
          
          <div className="gambling-actions">
            <button className="cancel-btn" onClick={onCancel}>
              Leave Table
            </button>
            <button 
              className="play-btn"
              onClick={handleStartGame}
              disabled={!selectedGame || bet < selectedGame.minBet}
            >
              🎲 Place Bet
            </button>
          </div>
        </>
      )}
      
      {/* Insight Check Phase */}
      {phase === 'insight' && selectedGame && (
        <InsightCheckPhase
          game={selectedGame}
          character={character}
          onComplete={handleInsightComplete}
          onSkip={handleSkipInsight}
        />
      )}
      
      {/* Playing Phase (animation) */}
      {phase === 'playing' && (
        <div className="playing-phase">
          <div className="game-animation">
            <span className="rolling-dice">🎲</span>
            <span className="rolling-dice delay-1">🎲</span>
            <span className="rolling-dice delay-2">🎲</span>
          </div>
          <h3>Playing {selectedGame?.name}...</h3>
          <p className="bet-reminder">Bet: {bet} gp</p>
        </div>
      )}
      
      {/* Result Phase */}
      {phase === 'result' && gamblingResult && (
        <GamblingResult
          result={gamblingResult}
          onClose={handleComplete}
        />
      )}
    </div>
  );
};

export default GamblingMinigame;
