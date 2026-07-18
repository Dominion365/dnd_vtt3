/**
 * LiarsDiceLobby.jsx - Pre-game Lobby for Liar's Dice
 * 
 * Allows the host to configure the game and wait for other players to join.
 * Displays available slots and fills with NPCs when the game starts.
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useGauntletOptional } from '../../../../context/GauntletContext';
import { LIARS_DICE_CONFIG } from './TavernData';
import { selectRandomNPCs } from './LiarsDiceNPCs';
import './LiarsDiceMinigame.css';

/**
 * Player Slot Component
 */
const PlayerSlot = ({ player, slotIndex, isViewerHost, onKick, currentPlayerId }) => {
  if (!player) {
    return (
      <div className="player-slot empty">
        <div className="slot-icon">👤</div>
        <div className="slot-info">
          <span className="slot-label">Waiting for player...</span>
          <span className="slot-hint">Slot {slotIndex + 1}</span>
        </div>
      </div>
    );
  }
  
  const isMe = player.id === currentPlayerId;
  
  return (
    <div className={`player-slot filled ${player.isNPC ? 'npc' : 'human'} ${player.isHost ? 'host' : ''} ${isMe ? 'me' : ''}`}>
      <div className="slot-avatar">{player.avatar || '👤'}</div>
      <div className="slot-info">
        <span className="slot-name">
          {player.name}
          {isMe && <span className="you-tag"> (You)</span>}
        </span>
        {player.isNPC && <span className="npc-tag">{player.difficulty}</span>}
        {player.isHost && <span className="host-tag">👑 Host</span>}
      </div>
      <div className="slot-status">
        {!player.isNPC && !player.isHost && (
          player.ready ? (
            <span className="ready-badge">✓ Ready</span>
          ) : (
            <span className="waiting-badge">⏳ Waiting</span>
          )
        )}
        {player.isHost && <span className="ready-badge">✓ Ready</span>}
      </div>
      {/* Host can kick non-host players */}
      {isViewerHost && !player.isHost && !player.isNPC && (
        <button 
          className="kick-btn"
          onClick={() => onKick(player.id)}
          title={`Remove ${player.name} from lobby`}
        >
          ✕
        </button>
      )}
    </div>
  );
};

/**
 * Game Mode Selector
 */
const GameModeSelector = ({ selectedMode, onSelect }) => {
  const modes = LIARS_DICE_CONFIG.gameModes;
  
  return (
    <div className="game-mode-selector">
      <label>Game Mode</label>
      <div className="mode-options">
        {Object.values(modes).map(mode => (
          <button
            key={mode.id}
            className={`mode-btn ${selectedMode === mode.id ? 'selected' : ''}`}
            onClick={() => onSelect(mode.id)}
          >
            <span className="mode-icon">{mode.icon}</span>
            <span className="mode-name">{mode.name}</span>
            <span className="mode-desc">{mode.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

/**
 * Dice Count Selector
 */
const DiceCountSelector = ({ count, onCountChange }) => {
  const { min, max } = LIARS_DICE_CONFIG.dicePerPlayer;
  
  return (
    <div className="dice-count-selector">
      <label>Dice per Player</label>
      <div className="dice-slider">
        <button 
          type="button"
          aria-label="Use one fewer die per player"
          onClick={() => onCountChange(Math.max(min, count - 1))}
          disabled={count <= min}
        >
          −
        </button>
        <div
          className="dice-display"
          role="status"
          aria-live="polite"
          aria-label={`${count} dice per player`}
        >
          <span className="dice-stack-icon" aria-hidden="true">🎲</span>
          <span className="dice-count-label" aria-hidden="true">× <strong>{count}</strong></span>
        </div>
        <button 
          type="button"
          aria-label="Use one more die per player"
          onClick={() => onCountChange(Math.min(max, count + 1))}
          disabled={count >= max}
        >
          +
        </button>
      </div>
    </div>
  );
};

/**
 * Bet Amount Selector
 */
const BetAmountSelector = ({ bet, maxBet, onBetChange }) => {
  const presets = [5, 10, 25, 50, 100].filter(p => p <= maxBet);
  
  return (
    <div className="bet-amount-selector">
      <label>Bet Amount</label>
      <div className="bet-input">
        <button 
          onClick={() => onBetChange(Math.max(LIARS_DICE_CONFIG.minBet, bet - 5))}
          disabled={bet <= LIARS_DICE_CONFIG.minBet}
        >
          −
        </button>
        <span className="bet-value">
          <span className="gold-icon">💰</span>
          {bet} gp
        </span>
        <button 
          onClick={() => onBetChange(Math.min(maxBet, bet + 5))}
          disabled={bet >= maxBet}
        >
          +
        </button>
      </div>
      <div className="bet-presets">
        {presets.map(preset => (
          <button 
            key={preset}
            className={`preset-btn ${bet === preset ? 'selected' : ''}`}
            onClick={() => onBetChange(preset)}
          >
            {preset}
          </button>
        ))}
      </div>
    </div>
  );
};

/**
 * Main Lobby Component
 */
const LiarsDiceLobby = ({ 
  character,
  gold,
  isHost = true,
  lobbyId = null,
  otherPlayers = [],
  onStartGame,
  onCancel
}) => {
  const gauntlet = useGauntletOptional();
  const [myLobbyId, setMyLobbyId] = useState(lobbyId);
  
  // Configuration state (only used by host)
  const [gameMode, setGameMode] = useState('singleRound');
  const [dicePerPlayer, setDicePerPlayer] = useState(LIARS_DICE_CONFIG.dicePerPlayer.default);
  const [betAmount, setBetAmount] = useState(LIARS_DICE_CONFIG.minBet);
  const [enableSpotOn, setEnableSpotOn] = useState(LIARS_DICE_CONFIG.enableSpotOnDefault);
  
  // Ready state for non-host players
  const [isReady, setIsReady] = useState(false);
  
  // Lobby state
  const [lobbyTimeRemaining, setLobbyTimeRemaining] = useState(LIARS_DICE_CONFIG.lobbyTimeoutSeconds);
  const [pendingNPCs, setPendingNPCs] = useState([]);
  
  // Max bet based on player's gold
  const maxBet = Math.min(LIARS_DICE_CONFIG.maxBet, gold);
  
  // Track created lobby ID in a ref for cleanup
  const createdLobbyRef = React.useRef(null);
  // Store gauntlet dispatch in a ref to avoid dependency issues
  const gauntletDispatchRef = React.useRef(null);
  gauntletDispatchRef.current = gauntlet?.dispatch;
  const isHostRef = React.useRef(isHost);
  isHostRef.current = isHost;
  
  // Flag to track if user explicitly left (vs React remount)
  const userLeftRef = React.useRef(false);
  
  // Create lobby in context when host opens (if not joining existing)
  useEffect(() => {
    // Only create lobby if host and no existing lobby
    if (isHost && gauntlet && !lobbyId && !myLobbyId && !createdLobbyRef.current) {
      const newLobbyId = `lobby_${character?.id}_${Date.now()}`;
      console.log('[LiarsDiceLobby] Creating lobby:', newLobbyId);
      gauntlet.dispatch({
        type: 'CREATE_LIARS_DICE_LOBBY',
        payload: {
          lobbyId: newLobbyId,
          hostId: character?.id,
          hostName: character?.name,
          hostAvatar: '⚔️',
          betAmount,
          diceCount: dicePerPlayer,
          gameMode,
          enableSpotOn
        }
      });
      createdLobbyRef.current = newLobbyId;
      setMyLobbyId(newLobbyId);
    }
  }, [isHost, gauntlet, lobbyId, myLobbyId, character?.id, character?.name]);
  
  // Sync settings changes to context when host modifies them (resets other players' ready state)
  useEffect(() => {
    const lid = myLobbyId || lobbyId;
    // The host may reopen an already-persisted lobby. In that case this
    // component did not create the lobby during the current mount, but its
    // controls must still be allowed to update the shared settings.
    const sharedLobby = lid ? gauntlet?.state?.liarsDiceLobbies?.[lid] : null;
    const settingsChanged = sharedLobby && (
      sharedLobby.betAmount !== betAmount
      || sharedLobby.diceCount !== dicePerPlayer
      || sharedLobby.gameMode !== gameMode
      || sharedLobby.enableSpotOn !== enableSpotOn
    );

    if (isHost && lid && gauntlet && settingsChanged) {
      gauntlet.dispatch({
        type: 'UPDATE_LIARS_DICE_SETTINGS',
        payload: {
          lobbyId: lid,
          settings: {
            betAmount,
            diceCount: dicePerPlayer,
            gameMode,
            enableSpotOn
          }
        }
      });
    }
  }, [isHost, myLobbyId, lobbyId, gauntlet, betAmount, dicePerPlayer, gameMode, enableSpotOn]);
  
  // NO automatic cleanup on unmount - lobbies persist until explicitly closed
  // This prevents React Strict Mode from closing lobbies during its double-mount cycle
  // Lobbies are closed when:
  // 1. Host clicks "Leave Table" button (handleCancel)
  // 2. Game starts (onStartGame)
  
  // Toggle ready state for non-host players
  const handleToggleReady = useCallback(() => {
    const lid = myLobbyId || lobbyId;
    if (!isHost && lid && gauntlet) {
      const newReady = !isReady;
      setIsReady(newReady);
      gauntlet.dispatch({
        type: 'UPDATE_LIARS_DICE_PLAYER_READY',
        payload: {
          lobbyId: lid,
          playerId: character?.id,
          ready: newReady
        }
      });
    }
  }, [isHost, myLobbyId, lobbyId, gauntlet, isReady, character?.id]);
  
  // Kick a player from the lobby (host only)
  const handleKickPlayer = useCallback((playerId) => {
    const lid = myLobbyId || lobbyId;
    if (isHost && lid && gauntlet) {
      console.log('[LiarsDiceLobby] Kicking player:', playerId);
      gauntlet.dispatch({
        type: 'KICK_LIARS_DICE_PLAYER',
        payload: {
          lobbyId: lid,
          playerId
        }
      });
    }
  }, [isHost, myLobbyId, lobbyId, gauntlet]);
  
  // Sync from existing lobby if joining (get host's settings)
  // Also resets local ready state when settings change
  const prevSettingsRef = React.useRef(null);
  const hasHydratedHostSettingsRef = React.useRef(false);
  useEffect(() => {
    const lid = myLobbyId || lobbyId;
    if (lid && gauntlet) {
      const lobby = gauntlet.state?.liarsDiceLobbies?.[lid];
      if (lobby) {
        const newSettings = {
          betAmount: lobby.betAmount || LIARS_DICE_CONFIG.minBet,
          diceCount: lobby.diceCount || LIARS_DICE_CONFIG.dicePerPlayer.default,
          gameMode: lobby.gameMode || 'singleRound',
          enableSpotOn: lobby.enableSpotOn ?? LIARS_DICE_CONFIG.enableSpotOnDefault
        };
        
        // Check if settings changed (for non-host players)
        if (!isHost && prevSettingsRef.current) {
          const settingsChanged = 
            prevSettingsRef.current.betAmount !== newSettings.betAmount ||
            prevSettingsRef.current.diceCount !== newSettings.diceCount ||
            prevSettingsRef.current.gameMode !== newSettings.gameMode ||
            prevSettingsRef.current.enableSpotOn !== newSettings.enableSpotOn;
          
          if (settingsChanged) {
            // Reset local ready state when host changes settings
            setIsReady(false);
          }
        }
        
        prevSettingsRef.current = newSettings;
        
        // Guests follow the shared lobby continuously. The host only hydrates
        // once when opening/reopening the table; continuously copying the
        // shared value back into host state can undo a click before its update
        // has reached the context reducer.
        if (!isHost || !hasHydratedHostSettingsRef.current) {
          setBetAmount(newSettings.betAmount);
          setDicePerPlayer(newSettings.diceCount);
          setGameMode(newSettings.gameMode);
          setEnableSpotOn(newSettings.enableSpotOn);
          if (isHost) hasHydratedHostSettingsRef.current = true;
        }
      }
    }
  }, [myLobbyId, lobbyId, gauntlet?.state?.liarsDiceLobbies, isHost]);
  
  // Get players from context lobby
  const contextPlayers = useMemo(() => {
    const lid = myLobbyId || lobbyId;
    if (lid && gauntlet) {
      return gauntlet.state?.liarsDiceLobbies?.[lid]?.players || [];
    }
    return [];
  }, [myLobbyId, lobbyId, gauntlet?.state?.liarsDiceLobbies]);

  // Generate pending NPCs for preview
  useEffect(() => {
    const currentPlayers = contextPlayers.length || (otherPlayers.length + 1);
    const slotsNeeded = LIARS_DICE_CONFIG.maxPlayers - currentPlayers;
    const npcsToShow = Math.min(slotsNeeded, LIARS_DICE_CONFIG.maxNPCs);
    const npcs = selectRandomNPCs(npcsToShow);
    setPendingNPCs(npcs);
  }, [otherPlayers.length, contextPlayers.length]);
  
  // Create slots array for display
  const slots = useMemo(() => {
    const result = [];
    const lid = myLobbyId || lobbyId;
    
    // Get players from context if we have a lobby
    if (lid && gauntlet && contextPlayers.length > 0) {
      // Use players from context (includes host and joined players)
      contextPlayers.forEach(player => {
        result.push({
          id: player.id,
          name: player.name,
          avatar: player.avatar || '👤',
          isHost: player.isHost || false,
          isNPC: false,
          ready: player.ready || player.isHost // Host is always ready
        });
      });
    } else {
      // Fallback: Host player (always first) when no context players yet
      result.push({
        id: character?.id,
        name: character?.name || 'You',
        avatar: '⚔️',
        isHost: isHost,
        isNPC: false,
        hasAccepted: true
      });
      
      // Other human players from props (legacy support)
      otherPlayers.forEach(player => {
        result.push({
          id: player.id,
          name: player.name,
          avatar: player.avatar || '👤',
          isHost: false,
          isNPC: false,
          hasAccepted: player.hasAccepted || false
        });
      });
    }
    
    // NPC slots (will be filled when game starts)
    const remainingSlots = LIARS_DICE_CONFIG.maxPlayers - result.length;
    const npcsToAdd = Math.min(remainingSlots, pendingNPCs.length);
    
    for (let i = 0; i < npcsToAdd; i++) {
      const npc = pendingNPCs[i];
      result.push({
        id: npc.id,
        name: npc.name,
        avatar: npc.avatar,
        difficulty: npc.difficulty,
        isHost: false,
        isNPC: true,
        npcData: npc
      });
    }
    
    // Empty slots for potential additional players
    while (result.length < LIARS_DICE_CONFIG.maxPlayers) {
      result.push(null);
    }
    
    return result;
  }, [character, otherPlayers, pendingNPCs, myLobbyId, lobbyId, gauntlet, contextPlayers, isHost]);
  
  // Calculate minimum players needed
  const humanPlayers = slots.filter(s => s && !s.isNPC).length;
  const npcPlayers = slots.filter(s => s && s.isNPC).length;
  const totalPlayers = humanPlayers + npcPlayers;
  
  // Check if all non-host human players are ready
  const nonHostHumans = slots.filter(s => s && !s.isNPC && !s.isHost);
  const allPlayersReady = nonHostHumans.length === 0 || nonHostHumans.every(p => p.ready);
  
  const canStart = totalPlayers >= LIARS_DICE_CONFIG.minPlayers && 
                   betAmount <= gold && 
                   allPlayersReady;
  
  // Handle starting the game
  const handleStartGame = useCallback(() => {
    if (!canStart) return;
    
    const config = {
      betAmount,
      dicePerPlayer,
      gameMode,
      enableSpotOn
    };
    
    // Get list of joined players (excluding NPCs)
    const joinedPlayers = slots
      .filter(s => s && !s.isNPC)
      .map(s => ({
        id: s.id,
        name: s.name,
        avatar: s.avatar
      }));
    
    onStartGame(config, joinedPlayers);
  }, [canStart, betAmount, dicePerPlayer, gameMode, enableSpotOn, slots, onStartGame]);
  
  // Handle bet change with validation
  const handleBetChange = useCallback((newBet) => {
    setBetAmount(Math.max(LIARS_DICE_CONFIG.minBet, Math.min(newBet, maxBet)));
  }, [maxBet]);
  
  return (
    <div className="liars-dice-lobby">
      <div className="lobby-header">
        <h3>🎲 Liar's Dice</h3>
        <p className="lobby-subtitle">Set up your game and wait for players</p>
      </div>
      
      {/* Player's Gold Display */}
      <div className="lobby-gold">
        <span className="gold-icon">💰</span>
        <span className="gold-amount">{gold} gp available</span>
      </div>
      
      {/* Player Slots */}
      <div className="lobby-players">
        <h4>Players ({totalPlayers}/{LIARS_DICE_CONFIG.maxPlayers})</h4>
        <div className="player-slots">
          {slots.map((player, index) => (
            <PlayerSlot 
              key={player?.id || `slot-${index}`} 
              player={player} 
              slotIndex={index}
              isViewerHost={isHost}
              onKick={handleKickPlayer}
              currentPlayerId={character?.id}
            />
          ))}
        </div>
        {npcPlayers > 0 && (
          <p className="npc-notice">
            🎭 {npcPlayers} NPC{npcPlayers > 1 ? 's' : ''} will join when the game starts
          </p>
        )}
        {!isHost && nonHostHumans.length > 0 && !allPlayersReady && (
          <p className="ready-notice">
            ⏳ Waiting for all players to ready up...
          </p>
        )}
      </div>
      
      {/* Game Configuration - Show to everyone, but only host can edit */}
      <div className="lobby-config">
        <h4>Game Settings {!isHost && <span className="readonly-tag">(Set by host)</span>}</h4>
        
        {isHost ? (
          <>
          
          {/* Game Mode */}
          <GameModeSelector 
            selectedMode={gameMode}
            onSelect={setGameMode}
          />
          
          {/* Dice Count */}
          <DiceCountSelector
            count={dicePerPlayer}
            onCountChange={setDicePerPlayer}
          />
          
          {/* Bet Amount */}
          <BetAmountSelector
            bet={betAmount}
            maxBet={maxBet}
            onBetChange={handleBetChange}
          />
          
          {/* Spot-On Toggle */}
          <div className="spot-on-toggle">
            <label>
              <input 
                type="checkbox"
                checked={enableSpotOn}
                onChange={(e) => setEnableSpotOn(e.target.checked)}
              />
              <span className="toggle-label">
                ✨ Enable "Spot On" Rule
              </span>
            </label>
            <p className="toggle-hint">
              Players can call "Spot On" if they think the bid is exactly correct
            </p>
          </div>
        </>
        ) : (
          /* Non-host players see read-only settings summary */
          <div className="settings-readonly">
            <div className="setting-item">
              <span className="setting-label">Game Mode:</span>
              <span className="setting-value">
                {LIARS_DICE_CONFIG.gameModes[gameMode]?.name || gameMode}
              </span>
            </div>
            <div className="setting-item">
              <span className="setting-label">Dice per Player:</span>
              <span className="setting-value">{dicePerPlayer} 🎲</span>
            </div>
            <div className="setting-item">
              <span className="setting-label">Bet Amount:</span>
              <span className="setting-value">💰 {betAmount} gp</span>
            </div>
            <div className="setting-item">
              <span className="setting-label">Spot On Rule:</span>
              <span className="setting-value">{enableSpotOn ? '✅ Enabled' : '❌ Disabled'}</span>
            </div>
          </div>
        )}
      </div>
      
      {/* Summary */}
      <div className="lobby-summary">
        <div className="summary-item">
          <span className="summary-label">Pot:</span>
          <span className="summary-value">💰 {betAmount * totalPlayers} gp</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Your Risk:</span>
          <span className="summary-value">💰 {betAmount} gp</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Potential Win:</span>
          <span className="summary-value win">
            💰 +{betAmount * (totalPlayers - 1)} gp
          </span>
        </div>
      </div>
      
      {/* Actions */}
      <div className="lobby-actions">
        <button className="cancel-btn" onClick={() => {
          // Close the lobby when host leaves explicitly
          const lid = myLobbyId || lobbyId;
          if (isHost && lid && gauntlet) {
            console.log('[LiarsDiceLobby] Host leaving - closing lobby:', lid);
            gauntlet.dispatch({
              type: 'CLOSE_LIARS_DICE_LOBBY',
              payload: { lobbyId: lid }
            });
          } else if (!isHost && lid && gauntlet) {
            // Non-host players just leave the lobby
            console.log('[LiarsDiceLobby] Player leaving lobby:', lid);
            gauntlet.dispatch({
              type: 'LEAVE_LIARS_DICE_LOBBY',
              payload: { lobbyId: lid, playerId: character?.id }
            });
          }
          onCancel();
        }}>
          Leave Table
        </button>
        
        {isHost ? (
          <button 
            className="start-btn"
            onClick={handleStartGame}
            disabled={!canStart}
          >
            {!canStart 
              ? (betAmount > gold 
                  ? 'Not enough gold' 
                  : totalPlayers < LIARS_DICE_CONFIG.minPlayers
                    ? `Need ${LIARS_DICE_CONFIG.minPlayers} players`
                    : 'Waiting for players to ready up')
              : '🎲 Start Game'
            }
          </button>
        ) : (
          <button 
            className={`ready-btn ${isReady ? 'is-ready' : ''}`}
            onClick={handleToggleReady}
          >
            {isReady ? '✓ Ready!' : '✋ Ready Up'}
          </button>
        )}
      </div>
      
      {/* Rules Summary */}
      <div className="lobby-rules">
        <h5>📜 Quick Rules</h5>
        <ul>
          <li>Each player secretly rolls their dice</li>
          <li>Take turns bidding how many of a face value are on ALL tables combined</li>
          <li>Raise the bid or call "LIAR!" to challenge</li>
          <li>1s are wild and count as any value</li>
          <li>Winner takes the pot!</li>
        </ul>
      </div>
    </div>
  );
};

export default LiarsDiceLobby;
