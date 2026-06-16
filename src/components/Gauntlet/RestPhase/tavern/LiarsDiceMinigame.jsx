/**
 * LiarsDiceMinigame.jsx - Multiplayer Liar's Dice Game
 * 
 * A bluffing dice game for 2-6 players (up to 4 human + 2 NPCs).
 * Players roll dice secretly, then take turns bidding or calling bluffs.
 */

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useGauntletOptional } from '../../../../context/GauntletContext';
// DiceBox is not used for Liar's Dice - we use emoji dice instead for simplicity
// import DiceBoxComponent from '../../../Dice/DiceBox';
import { LIARS_DICE_CONFIG, LIARS_DICE_MESSAGES } from './TavernData';
import { 
  selectRandomNPCs, 
  getNPCDecision, 
  getNPCById,
  countOwnDice 
} from './LiarsDiceNPCs';
import LiarsDiceLobby from './LiarsDiceLobby';
import './LiarsDiceMinigame.css';

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

/**
 * Player Card - Shows a player's status in the game
 */
const PlayerCard = ({ 
  player, 
  isCurrentTurn, 
  isRevealed, 
  showDice,
  targetFaceValue 
}) => {
  const diceDisplay = useMemo(() => {
    if (!showDice || !player.dice) return null;
    
    return player.dice.map((value, idx) => {
      const isMatch = targetFaceValue && (value === targetFaceValue || value === 1);
      return (
        <span 
          key={idx} 
          className={`die-value ${isMatch ? 'match' : ''}`}
        >
          {['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][value - 1]}
        </span>
      );
    });
  }, [showDice, player.dice, targetFaceValue]);

  return (
    <div className={`player-card ${isCurrentTurn ? 'current-turn' : ''} ${player.isEliminated ? 'eliminated' : ''} ${player.isNPC ? 'npc' : 'human'}`}>
      <div className="player-avatar">{player.avatar || '👤'}</div>
      <div className="player-info">
        <span className="player-name">{player.name}</span>
        {player.isNPC && <span className="npc-badge">{player.difficulty}</span>}
        <span className="dice-count">🎲 ×{player.diceCount || player.dice?.length || 0}</span>
      </div>
      {isCurrentTurn && <div className="turn-indicator">◀ Turn</div>}
      {player.lastAction && (
        <div className={`last-action ${player.lastAction.type}`}>
          {player.lastAction.message}
        </div>
      )}
      {showDice && player.dice && (
        <div className="revealed-dice">
          {diceDisplay}
        </div>
      )}
    </div>
  );
};

/**
 * Current Bid Display
 */
const CurrentBidDisplay = ({ bid, bidderName }) => {
  if (!bid) {
    return (
      <div className="current-bid empty">
        <span className="bid-label">No bid yet</span>
        <span className="bid-hint">First player must place a bid</span>
      </div>
    );
  }

  const faceNames = LIARS_DICE_CONFIG.faceNames;
  
  return (
    <div className="current-bid">
      <span className="bid-label">Current Bid</span>
      <div className="bid-value">
        <span className="bid-quantity">{bid.quantity}</span>
        <span className="bid-face">{faceNames[bid.faceValue]}</span>
      </div>
      <span className="bidder-name">by {bidderName}</span>
    </div>
  );
};

/**
 * Bid Input Panel
 */
const BidInputPanel = ({ 
  currentBid, 
  totalDice, 
  onPlaceBid, 
  onCallBluff, 
  onCallSpotOn,
  enableSpotOn,
  isFirstBid,
  disabled 
}) => {
  // Simple state - no auto-updating based on currentBid
  const [quantity, setQuantity] = useState(1);
  const [faceValue, setFaceValue] = useState(2);
  
  // Validate bid is higher than current
  const isValidBid = useMemo(() => {
    if (!currentBid) return quantity >= 1 && faceValue >= 1 && faceValue <= 6;
    
    // Higher quantity is always valid
    if (quantity > currentBid.quantity) return true;
    
    // Same quantity with higher face is valid
    if (quantity === currentBid.quantity && faceValue > currentBid.faceValue) return true;
    
    return false;
  }, [quantity, faceValue, currentBid]);

  const handlePlaceBid = useCallback(() => {
    if (isValidBid && !disabled) {
      onPlaceBid({ quantity, faceValue });
    }
  }, [quantity, faceValue, isValidBid, disabled, onPlaceBid]);

  const faceNames = LIARS_DICE_CONFIG.faceNames;

  return (
    <div className={`bid-input-panel ${disabled ? 'disabled' : ''}`}>
      <div className="bid-controls">
        <div className="bid-control quantity">
          <label>Quantity</label>
          <div className="qty-input">
            <button 
              onClick={() => setQuantity(q => Math.max(1, q - 1))}
              disabled={disabled || quantity <= 1}
            >
              −
            </button>
            <span className="qty-value">{quantity}</span>
            <button 
              onClick={() => setQuantity(q => Math.min(totalDice, q + 1))}
              disabled={disabled || quantity >= totalDice}
            >
              +
            </button>
          </div>
        </div>
        
        <div className="bid-control face-value">
          <label>Face Value</label>
          <div className="face-selector">
            {[1, 2, 3, 4, 5, 6].map(face => (
              <button
                key={face}
                className={`face-btn ${faceValue === face ? 'selected' : ''}`}
                onClick={() => setFaceValue(face)}
                disabled={disabled}
              >
                {['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][face - 1]}
              </button>
            ))}
          </div>
          <span className="face-name">{faceNames[faceValue]}</span>
        </div>
      </div>
      
      <div className="bid-actions">
        <button 
          className="bid-btn place-bid"
          onClick={handlePlaceBid}
          disabled={disabled || !isValidBid}
        >
          {isFirstBid ? '🎲 Place First Bid' : '📈 Raise Bid'}
        </button>
        
        {!isFirstBid && (
          <>
            <button 
              className="bid-btn call-bluff"
              onClick={onCallBluff}
              disabled={disabled}
            >
              🎭 LIAR!
            </button>
            
            {enableSpotOn && (
              <button 
                className="bid-btn call-spot-on"
                onClick={onCallSpotOn}
                disabled={disabled}
              >
                ✨ Spot On!
              </button>
            )}
          </>
        )}
      </div>
      
      {!isFirstBid && currentBid && (
        <div className="bid-hint">
          Raise to at least {currentBid.quantity} {faceNames[currentBid.faceValue + 1] || ''} 
          or {currentBid.quantity + 1} of any value
        </div>
      )}
    </div>
  );
};

/**
 * Turn Timer Display
 */
const TurnTimer = ({ timeRemaining, isActive }) => {
  const percentage = (timeRemaining / LIARS_DICE_CONFIG.turnTimeoutSeconds) * 100;
  const isLow = timeRemaining <= 10;
  
  return (
    <div className={`turn-timer ${isActive ? 'active' : ''} ${isLow ? 'low' : ''}`}>
      <div className="timer-bar" style={{ width: `${percentage}%` }} />
      <span className="timer-text">{timeRemaining}s</span>
    </div>
  );
};

/**
 * Reveal Phase Display
 */
const RevealDisplay = ({ 
  players, 
  bid, 
  actualCount, 
  result, 
  winner, 
  loser,
  onContinue 
}) => {
  const faceNames = LIARS_DICE_CONFIG.faceNames;
  
  return (
    <div className="reveal-display">
      <h3 className="reveal-title">🎲 Dice Revealed!</h3>
      
      <div className="reveal-bid">
        <span>The bid was:</span>
        <strong>{bid.quantity} {faceNames[bid.faceValue]}</strong>
      </div>
      
      <div className="reveal-players">
        {players.map(player => (
          <div key={player.id} className="reveal-player">
            <span className="reveal-player-name">{player.name}</span>
            <div className="reveal-player-dice">
              {player.dice.map((value, idx) => {
                const isMatch = value === bid.faceValue || value === 1;
                return (
                  <span 
                    key={idx} 
                    className={`reveal-die ${isMatch ? 'match' : ''}`}
                  >
                    {['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][value - 1]}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      
      <div className="reveal-count">
        <span>Total {faceNames[bid.faceValue]} (including wilds):</span>
        <strong className="count-value">{actualCount}</strong>
        <span className="count-comparison">
          {actualCount >= bid.quantity ? '≥' : '<'} {bid.quantity}
        </span>
      </div>
      
      <div className={`reveal-result ${result}`}>
        {result === 'bluffCorrect' && (
          <>
            <span className="result-icon">🎭</span>
            <span className="result-text">{LIARS_DICE_MESSAGES.bluffCalledCorrect}</span>
          </>
        )}
        {result === 'bluffWrong' && (
          <>
            <span className="result-icon">❌</span>
            <span className="result-text">{LIARS_DICE_MESSAGES.bluffCalledWrong}</span>
          </>
        )}
        {result === 'spotOnCorrect' && (
          <>
            <span className="result-icon">✨</span>
            <span className="result-text">{LIARS_DICE_MESSAGES.spotOnCorrect}</span>
          </>
        )}
        {result === 'spotOnWrong' && (
          <>
            <span className="result-icon">💫</span>
            <span className="result-text">{LIARS_DICE_MESSAGES.spotOnWrong}</span>
          </>
        )}
      </div>
      
      <div className="reveal-winner">
        <span className="winner-label">Winner:</span>
        <span className="winner-name">{winner.name}</span>
        {winner.isNPC && <span className="npc-badge">NPC</span>}
      </div>
      
      <div className="reveal-loser">
        <span className="loser-label">Loser:</span>
        <span className="loser-name">{loser.name}</span>
      </div>
      
      <button className="continue-btn" onClick={onContinue}>
        Continue
      </button>
    </div>
  );
};

/**
 * Game Over Display
 */
const GameOverDisplay = ({ 
  winner, 
  pot, 
  players,
  playerCharacter,
  onPlayAgain, 
  onLeave 
}) => {
  const playerWon = !winner.isNPC;
  const goldChange = playerWon ? pot : -(playerCharacter?.bet || 0);
  
  return (
    <div className={`game-over-display ${playerWon ? 'victory' : 'defeat'}`}>
      <h2 className="game-over-title">
        {playerWon ? '🎉 Victory!' : '💀 Defeat!'}
      </h2>
      
      <div className="game-over-winner">
        <span className="winner-avatar">{winner.avatar || '👤'}</span>
        <span className="winner-name">{winner.name}</span>
        <span className="winner-label">takes the pot!</span>
      </div>
      
      <div className="game-over-pot">
        <span className="pot-icon">💰</span>
        <span className="pot-amount">{pot} gold</span>
      </div>
      
      {playerCharacter && (
        <div className={`gold-change ${goldChange >= 0 ? 'gain' : 'loss'}`}>
          {goldChange >= 0 ? '+' : ''}{goldChange} gp
        </div>
      )}
      
      <div className="game-over-actions">
        <button className="play-again-btn" onClick={onPlayAgain}>
          🎲 Play Again
        </button>
        <button className="leave-btn" onClick={onLeave}>
          Leave Table
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const LiarsDiceMinigame = ({ 
  character, 
  onComplete, 
  onCancel,
  otherPlayers = [],  // Other human players who joined
  isHost = true,      // Is this player the host?
  lobbyId = null      // Lobby ID if joining an existing lobby
}) => {
  const { state, dispatch } = useGame();
  const gauntlet = useGauntletOptional();
  
  // Game phase state
  const [phase, setPhase] = useState('lobby'); // 'lobby' | 'rolling' | 'playing' | 'reveal' | 'roundEnd' | 'gameOver'
  
  // Game configuration (set in lobby)
  const [gameConfig, setGameConfig] = useState({
    betAmount: LIARS_DICE_CONFIG.minBet,
    dicePerPlayer: LIARS_DICE_CONFIG.dicePerPlayer.default,
    gameMode: 'singleRound',
    enableSpotOn: LIARS_DICE_CONFIG.enableSpotOnDefault
  });
  
  // Players state
  const [players, setPlayers] = useState([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  
  // Bidding state
  const [currentBid, setCurrentBid] = useState(null);
  const [lastBidderId, setLastBidderId] = useState(null);
  
  // Turn timer
  const [turnTimeRemaining, setTurnTimeRemaining] = useState(LIARS_DICE_CONFIG.turnTimeoutSeconds);
  const turnTimerRef = useRef(null);
  
  // Reveal state
  const [revealData, setRevealData] = useState(null);
  
  // Round tracking for elimination mode
  const [roundNumber, setRoundNumber] = useState(1);
  
  // Dice rolling state
  const [playerDice, setPlayerDice] = useState([]);
  
  // Calculate pot
  const pot = useMemo(() => {
    return players.length * gameConfig.betAmount;
  }, [players.length, gameConfig.betAmount]);
  
  // Get current player
  const currentPlayer = useMemo(() => {
    return players[currentPlayerIndex] || null;
  }, [players, currentPlayerIndex]);
  
  // Is it the local player's turn?
  const isMyTurn = useMemo(() => {
    return currentPlayer && currentPlayer.id === character?.id;
  }, [currentPlayer, character]);
  
  // Total dice in play
  const totalDice = useMemo(() => {
    return players.reduce((sum, p) => sum + (p.diceCount || p.dice?.length || 0), 0);
  }, [players]);
  
  // Get character's gold - check both token data and playerCharacters Map
  // This fixes the discrepancy with InventoryTab
  const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  
  // Also check playerCharacters Map directly (this is where UPDATE_PC_CURRENCY updates gold)
  const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
  const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;
  
  // Use the higher value (in case one source is outdated)
  const gold = Math.max(tokenGold, pcMapGold);

  // ========================================================================
  // LOBBY HANDLERS
  // ========================================================================
  
  const handleStartGame = useCallback((config, joinedPlayers) => {
    setGameConfig(config);
    
    // Create player list with the host character
    const allPlayers = [{
      id: character.id,
      name: character.name,
      avatar: '⚔️',
      isNPC: false,
      dice: [],
      diceCount: config.dicePerPlayer,
      bet: config.betAmount,
      isEliminated: false
    }];
    
    // Add other human players (if any)
    joinedPlayers.forEach(p => {
      if (p.id !== character.id) {
        allPlayers.push({
          id: p.id,
          name: p.name,
          avatar: p.avatar || '👤',
          isNPC: false,
          dice: [],
          diceCount: config.dicePerPlayer,
          bet: config.betAmount,
          isEliminated: false
        });
      }
    });
    
    // Fill remaining slots with NPCs
    const npcsNeeded = Math.max(2, LIARS_DICE_CONFIG.minPlayers) - allPlayers.length;
    if (npcsNeeded > 0) {
      const npcs = selectRandomNPCs(Math.min(npcsNeeded, LIARS_DICE_CONFIG.maxNPCs));
      npcs.forEach(npc => {
        allPlayers.push({
          id: npc.id,
          name: npc.name,
          avatar: npc.avatar,
          isNPC: true,
          npcData: npc,
          difficulty: npc.difficulty,
          dice: [],
          diceCount: config.dicePerPlayer,
          bet: config.betAmount,
          isEliminated: false
        });
      });
    }
    
    setPlayers(allPlayers);
    setPhase('rolling');
    
    // Deduct bet from player's gold
    dispatch?.({
      type: 'UPDATE_PC_CURRENCY',
      payload: {
        characterId: character.id,
        currencyType: 'gold',
        value: Math.max(0, gold - config.betAmount)
      }
    });
  }, [character, gold, dispatch]);

  // ========================================================================
  // DICE ROLLING
  // ========================================================================
  
  // Roll dice for all players when entering rolling phase
  useEffect(() => {
    if (phase === 'rolling' && players.length > 0) {
      const rollDelay = setTimeout(() => {
        // Generate dice for all players
        const updatedPlayers = players.map(player => {
          const dice = [];
          for (let i = 0; i < player.diceCount; i++) {
            dice.push(Math.floor(Math.random() * 6) + 1);
          }
          return { ...player, dice };
        });
        
        setPlayers(updatedPlayers);
        
        // Store player's dice separately for display
        const myPlayer = updatedPlayers.find(p => p.id === character?.id);
        if (myPlayer) {
          setPlayerDice(myPlayer.dice);
        }
        
        // Move to playing phase after dice animation
        setTimeout(() => {
          setPhase('playing');
          setCurrentPlayerIndex(0);
          setTurnTimeRemaining(LIARS_DICE_CONFIG.turnTimeoutSeconds);
        }, 2000);
      }, 500);
      
      return () => clearTimeout(rollDelay);
    }
  }, [phase, players.length, character?.id, gameConfig.dicePerPlayer]);

  // ========================================================================
  // TURN TIMER
  // ========================================================================
  
  useEffect(() => {
    if (phase === 'playing') {
      turnTimerRef.current = setInterval(() => {
        setTurnTimeRemaining(t => {
          if (t <= 1) {
            // Time's up - auto action
            if (currentPlayer?.isNPC) {
              // NPC takes action (handled separately)
            } else if (isMyTurn) {
              // Player ran out of time - auto-call bluff or bid minimum
              if (currentBid) {
                handleCallBluff();
              } else {
                handlePlaceBid({ quantity: 1, faceValue: 2 });
              }
            }
            return LIARS_DICE_CONFIG.turnTimeoutSeconds;
          }
          return t - 1;
        });
      }, 1000);
      
      return () => {
        if (turnTimerRef.current) {
          clearInterval(turnTimerRef.current);
        }
      };
    }
  }, [phase, currentPlayer, isMyTurn, currentBid]);
  
  // Reset timer when turn changes
  useEffect(() => {
    setTurnTimeRemaining(LIARS_DICE_CONFIG.turnTimeoutSeconds);
  }, [currentPlayerIndex]);

  // ========================================================================
  // NPC AI
  // ========================================================================
  
  useEffect(() => {
    if (phase === 'playing' && currentPlayer?.isNPC && !revealData) {
      const npcDelay = setTimeout(() => {
        const npc = currentPlayer.npcData || getNPCById(currentPlayer.id);
        if (!npc) return;
        
        const decision = getNPCDecision(
          npc,
          currentBid,
          currentPlayer.dice,
          totalDice,
          gameConfig.enableSpotOn
        );
        
        // Update player's last action for display
        setPlayers(prev => prev.map(p => 
          p.id === currentPlayer.id 
            ? { ...p, lastAction: { type: decision.action, message: decision.message } }
            : p
        ));
        
        // Execute action after a delay for drama
        setTimeout(() => {
          switch (decision.action) {
            case 'bid':
              handlePlaceBid(decision.bid);
              break;
            case 'bluff':
              handleCallBluff();
              break;
            case 'spotOn':
              handleCallSpotOn();
              break;
            default:
              // Default to raising bid
              const safeBid = { 
                quantity: (currentBid?.quantity || 0) + 1, 
                faceValue: currentBid?.faceValue || 2 
              };
              handlePlaceBid(safeBid);
          }
        }, 1500);
      }, 1000 + Math.random() * 1500); // Random delay for realism
      
      return () => clearTimeout(npcDelay);
    }
  }, [phase, currentPlayerIndex, currentPlayer, currentBid, totalDice, gameConfig.enableSpotOn, revealData]);

  // ========================================================================
  // GAME ACTIONS
  // ========================================================================
  
  const handlePlaceBid = useCallback((bid) => {
    if (phase !== 'playing') return;
    
    setCurrentBid(bid);
    setLastBidderId(currentPlayer.id);
    
    // Update last action
    const faceNames = LIARS_DICE_CONFIG.faceNames;
    setPlayers(prev => prev.map(p => 
      p.id === currentPlayer.id 
        ? { ...p, lastAction: { type: 'bid', message: `${bid.quantity} ${faceNames[bid.faceValue]}` } }
        : p
    ));
    
    // Move to next player
    advanceToNextPlayer();
  }, [phase, currentPlayer]);
  
  const handleCallBluff = useCallback(() => {
    if (phase !== 'playing' || !currentBid) return;
    
    // Update last action
    setPlayers(prev => prev.map(p => 
      p.id === currentPlayer.id 
        ? { ...p, lastAction: { type: 'bluff', message: 'LIAR!' } }
        : p
    ));
    
    // Count actual dice matching the bid
    const actualCount = players.reduce((sum, p) => {
      return sum + countOwnDice(p.dice, currentBid.faceValue);
    }, 0);
    
    // Determine winner/loser
    const bidder = players.find(p => p.id === lastBidderId);
    const challenger = currentPlayer;
    
    const bluffWasCorrect = actualCount < currentBid.quantity;
    const winner = bluffWasCorrect ? challenger : bidder;
    const loser = bluffWasCorrect ? bidder : challenger;
    
    setRevealData({
      bid: currentBid,
      actualCount,
      result: bluffWasCorrect ? 'bluffCorrect' : 'bluffWrong',
      winner,
      loser
    });
    
    setPhase('reveal');
  }, [phase, currentBid, currentPlayer, players, lastBidderId]);
  
  const handleCallSpotOn = useCallback(() => {
    if (phase !== 'playing' || !currentBid || !gameConfig.enableSpotOn) return;
    
    // Update last action
    setPlayers(prev => prev.map(p => 
      p.id === currentPlayer.id 
        ? { ...p, lastAction: { type: 'spotOn', message: 'Spot On!' } }
        : p
    ));
    
    // Count actual dice matching the bid
    const actualCount = players.reduce((sum, p) => {
      return sum + countOwnDice(p.dice, currentBid.faceValue);
    }, 0);
    
    // Determine winner/loser
    const bidder = players.find(p => p.id === lastBidderId);
    const caller = currentPlayer;
    
    const spotOnCorrect = actualCount === currentBid.quantity;
    const winner = spotOnCorrect ? caller : bidder;
    const loser = spotOnCorrect ? bidder : caller;
    
    setRevealData({
      bid: currentBid,
      actualCount,
      result: spotOnCorrect ? 'spotOnCorrect' : 'spotOnWrong',
      winner,
      loser
    });
    
    setPhase('reveal');
  }, [phase, currentBid, currentPlayer, players, lastBidderId, gameConfig.enableSpotOn]);
  
  const advanceToNextPlayer = useCallback(() => {
    const activePlayers = players.filter(p => !p.isEliminated);
    let nextIndex = (currentPlayerIndex + 1) % players.length;
    
    // Skip eliminated players
    while (players[nextIndex]?.isEliminated) {
      nextIndex = (nextIndex + 1) % players.length;
    }
    
    setCurrentPlayerIndex(nextIndex);
  }, [players, currentPlayerIndex]);

  // ========================================================================
  // ROUND/GAME END HANDLING
  // ========================================================================
  
  const handleRoundEnd = useCallback(() => {
    if (!revealData) return;
    
    const { winner, loser } = revealData;
    
    if (gameConfig.gameMode === 'singleRound') {
      // Single round - game over
      setPhase('gameOver');
    } else {
      // Elimination mode - loser loses a die
      setPlayers(prev => prev.map(p => {
        if (p.id === loser.id) {
          const newDiceCount = p.diceCount - 1;
          return {
            ...p,
            diceCount: newDiceCount,
            isEliminated: newDiceCount <= 0
          };
        }
        return p;
      }));
      
      // Check if only one player remains
      const remainingPlayers = players.filter(p => 
        p.id === loser.id ? p.diceCount > 1 : !p.isEliminated
      );
      
      if (remainingPlayers.length <= 1) {
        setPhase('gameOver');
      } else {
        // Start new round
        setRoundNumber(r => r + 1);
        setCurrentBid(null);
        setLastBidderId(null);
        setRevealData(null);
        setPhase('rolling');
        
        // Loser starts next round
        const loserIndex = players.findIndex(p => p.id === loser.id);
        setCurrentPlayerIndex(loserIndex >= 0 ? loserIndex : 0);
      }
    }
  }, [revealData, gameConfig.gameMode, players]);
  
  const handlePlayAgain = useCallback(() => {
    // Reset for new game
    setPhase('lobby');
    setPlayers([]);
    setCurrentBid(null);
    setLastBidderId(null);
    setRevealData(null);
    setRoundNumber(1);
    setCurrentPlayerIndex(0);
    setPlayerDice([]);
  }, []);
  
  const handleLeave = useCallback(() => {
    // Calculate result - use isNPC flag to determine winner (more reliable than ID comparison)
    const winner = revealData?.winner || players[0];
    const playerWon = winner && !winner.isNPC;
    
    // Award gold if player won
    if (playerWon) {
      dispatch?.({
        type: 'UPDATE_PC_CURRENCY',
        payload: {
          characterId: character.id,
          currencyType: 'gold',
          value: gold + pot
        }
      });
    }
    
    onComplete?.({
      result: playerWon ? 'win' : 'lose',
      goldChange: playerWon ? pot - gameConfig.betAmount : -gameConfig.betAmount,
      winner: winner?.name || 'Unknown'
    });
  }, [players, character, gold, pot, gameConfig.betAmount, revealData, dispatch, onComplete]);

  // ========================================================================
  // RENDER
  // ========================================================================
  
  // Lobby phase
  if (phase === 'lobby') {
    return (
      <LiarsDiceLobby
        character={character}
        gold={gold}
        isHost={isHost}
        lobbyId={lobbyId}
        otherPlayers={otherPlayers}
        onStartGame={handleStartGame}
        onCancel={onCancel}
      />
    );
  }
  
  // Find local player
  const myPlayer = players.find(p => p.id === character?.id);
  const faceNames = LIARS_DICE_CONFIG.faceNames;
  
  return (
    <div className="liars-dice-minigame">
      {/* Header */}
      <div className="game-header">
        <h3>🎲 Liar's Dice</h3>
        <div className="game-info">
          <span className="pot-display">💰 Pot: {pot} gp</span>
          <span className="round-display">Round {roundNumber}</span>
          {gameConfig.gameMode === 'elimination' && (
            <span className="mode-badge">⚔️ Elimination</span>
          )}
        </div>
      </div>
      
      {/* Turn Timer */}
      {phase === 'playing' && (
        <TurnTimer 
          timeRemaining={turnTimeRemaining} 
          isActive={isMyTurn} 
        />
      )}
      
      {/* Players List */}
      <div className="players-list">
        {players.map((player, index) => (
          <PlayerCard
            key={player.id}
            player={player}
            isCurrentTurn={index === currentPlayerIndex && phase === 'playing'}
            isRevealed={phase === 'reveal'}
            showDice={phase === 'reveal' || phase === 'gameOver'}
            targetFaceValue={currentBid?.faceValue}
          />
        ))}
      </div>
      
      {/* Current Bid Display */}
      {phase === 'playing' && (
        <CurrentBidDisplay 
          bid={currentBid}
          bidderName={players.find(p => p.id === lastBidderId)?.name || '—'}
        />
      )}
      
      {/* Player's Dice (3D) */}
      {myPlayer && phase !== 'lobby' && (
        <div className="my-dice-section">
          <h4>Your Dice</h4>
          <div className="my-dice-display">
            {myPlayer.dice?.map((value, idx) => (
              <span key={idx} className="my-die">
                {['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][value - 1]}
              </span>
            ))}
          </div>
          {/* Note: Using emoji dice display instead of 3D DiceBox for this minigame */}
        </div>
      )}
      
      {/* Bid Input (only on player's turn) */}
      {phase === 'playing' && isMyTurn && (
        <BidInputPanel
          currentBid={currentBid}
          totalDice={totalDice}
          onPlaceBid={handlePlaceBid}
          onCallBluff={handleCallBluff}
          onCallSpotOn={handleCallSpotOn}
          enableSpotOn={gameConfig.enableSpotOn}
          isFirstBid={!currentBid}
          disabled={false}
        />
      )}
      
      {/* Waiting message when not your turn */}
      {phase === 'playing' && !isMyTurn && currentPlayer && (
        <div className="waiting-message">
          <span className="waiting-icon">⏳</span>
          <span>Waiting for {currentPlayer.name}...</span>
        </div>
      )}
      
      {/* Reveal Phase */}
      {phase === 'reveal' && revealData && (
        <RevealDisplay
          players={players}
          bid={revealData.bid}
          actualCount={revealData.actualCount}
          result={revealData.result}
          winner={revealData.winner}
          loser={revealData.loser}
          onContinue={handleRoundEnd}
        />
      )}
      
      {/* Game Over */}
      {phase === 'gameOver' && revealData && (
        <GameOverDisplay
          winner={revealData.winner}
          pot={pot}
          players={players}
          playerCharacter={myPlayer}
          onPlayAgain={handlePlayAgain}
          onLeave={handleLeave}
        />
      )}
      
      {/* Rolling Phase Animation */}
      {phase === 'rolling' && (
        <div className="rolling-phase">
          <div className="rolling-animation">
            <span className="rolling-die">🎲</span>
            <span className="rolling-die delay-1">🎲</span>
            <span className="rolling-die delay-2">🎲</span>
          </div>
          <h3>Rolling dice...</h3>
        </div>
      )}
    </div>
  );
};

export default LiarsDiceMinigame;
