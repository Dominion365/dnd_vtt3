/**
 * InitiativeRollOverlay.jsx
 * Shows "Roll for Initiative" prompt before combat
 * Triggers initiative rolls for all participants based on their dice mode settings
 */

import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { calculateInitiative } from '../../../models/PlayerCharacter';
import './InitiativeRollOverlay.css';

// Panel content component - displays on both top and bottom of screen
const InitiativePromptPanel = React.memo(({ rotated, onStartRoll, waitingForTap }) => (
  <div className={`initiative-prompt-panel ${rotated ? 'rotated' : ''}`}>
    <div className="initiative-prompt-content">
      <div className="initiative-prompt-title">Roll for Initiative</div>
      {waitingForTap && (
        <div className="initiative-prompt-hint">Tap anywhere when ready</div>
      )}
    </div>
  </div>
));

InitiativePromptPanel.displayName = 'InitiativePromptPanel';

/**
 * Accept button component for each player's initiative result
 */
const InitiativeAcceptWidget = React.memo(({ 
  result, 
  characterName, 
  characterToken,
  hudColor,
  corner,
  onAccept, 
  timeRemaining,
  diceMode
}) => {
  const isTopCorner = corner === 'topLeft' || corner === 'topRight';
  
  return (
    <div className={`initiative-accept-widget ${corner} ${isTopCorner ? 'rotated' : ''}`}>
      <div className="initiative-accept-content" style={{ '--widget-color': hudColor }}>
        <div className="initiative-accept-header">
          <div className="initiative-accept-token">
            <img 
              src={characterToken || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'} 
              alt={characterName}
              onError={(e) => {
                e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
              }}
            />
          </div>
          <div className="initiative-accept-info">
            <div className="initiative-accept-name">{characterName}</div>
            <div className="initiative-accept-label">Initiative</div>
          </div>
        </div>
        
        <div className="initiative-accept-result">
          <div className="initiative-result-total">{result.total}</div>
          <div className="initiative-result-breakdown">
            ({result.roll} + {result.bonus})
          </div>
        </div>
        
        <button 
          className="initiative-accept-btn"
          onClick={onAccept}
        >
          Accept
        </button>
        
        <div className="initiative-accept-timer">
          <div 
            className="initiative-timer-bar"
            style={{ width: `${(timeRemaining / 30) * 100}%` }}
          />
          <span className="initiative-timer-text">{timeRemaining}s</span>
        </div>
      </div>
    </div>
  );
});

InitiativeAcceptWidget.displayName = 'InitiativeAcceptWidget';

/**
 * Manual input widget for manual dice modes
 */
const ManualInitiativeInput = React.memo(({
  characterName,
  characterToken,
  hudColor,
  corner,
  mode, // 'manual-raw' or 'manual-total'
  bonus,
  onSubmit,
  timeRemaining
}) => {
  const [value, setValue] = useState(10);
  const isTopCorner = corner === 'topLeft' || corner === 'topRight';
  
  const handleSubmit = () => {
    // For manual-raw, we add the bonus; for manual-total, value is the final
    const total = mode === 'manual-raw' ? value + bonus : value;
    onSubmit({ roll: value, bonus: mode === 'manual-raw' ? bonus : 0, total });
  };
  
  return (
    <div className={`initiative-manual-widget ${corner} ${isTopCorner ? 'rotated' : ''}`}>
      <div className="initiative-manual-content" style={{ '--widget-color': hudColor }}>
        <div className="initiative-manual-header">
          <div className="initiative-manual-token">
            <img 
              src={characterToken} 
              alt={characterName}
              onError={(e) => {
                e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
              }}
            />
          </div>
          <div className="initiative-manual-info">
            <div className="initiative-manual-name">{characterName}</div>
            <div className="initiative-manual-label">
              {mode === 'manual-raw' ? 'Enter your d20 roll' : 'Enter total initiative'}
            </div>
          </div>
        </div>
        
        {mode === 'manual-raw' && (
          <div className="initiative-manual-bonus">
            Your bonus: {bonus >= 0 ? '+' : ''}{bonus}
          </div>
        )}
        
        <div className="initiative-manual-input-area">
          <button 
            className="initiative-adjust-btn"
            onClick={() => setValue(v => Math.max(1, v - 1))}
          >
            −
          </button>
          <input
            type="number"
            className="initiative-manual-input"
            value={value}
            onChange={e => setValue(parseInt(e.target.value) || 0)}
            min={1}
            max={mode === 'manual-raw' ? 20 : 30}
          />
          <button 
            className="initiative-adjust-btn"
            onClick={() => setValue(v => Math.min(mode === 'manual-raw' ? 20 : 30, v + 1))}
          >
            +
          </button>
        </div>
        
        {mode === 'manual-raw' && (
          <div className="initiative-manual-total">
            Total: <strong>{value + bonus}</strong>
          </div>
        )}
        
        <button 
          className="initiative-submit-btn"
          onClick={handleSubmit}
        >
          Confirm Roll
        </button>
        
        <div className="initiative-manual-timer">
          <div 
            className="initiative-timer-bar"
            style={{ width: `${(timeRemaining / 30) * 100}%` }}
          />
          <span className="initiative-timer-text">{timeRemaining}s</span>
        </div>
      </div>
    </div>
  );
});

ManualInitiativeInput.displayName = 'ManualInitiativeInput';

/**
 * Main Initiative Roll Overlay Component
 */
const InitiativeRollOverlay = ({ 
  players = [],           // Array of { id, name, character, hudCorner, hudSettings }
  enemies = [],           // Array of enemy data
  dispatch,               // Redux dispatch
  gameState,              // Game state for dice integration
  onComplete,             // Callback when all rolls accepted: (sortedInitiative) => void
  onStartRolling          // Callback when player taps to start rolling
}) => {
  const [phase, setPhase] = useState('prompt'); // 'prompt', 'rolling', 'accepting'
  const [playerResults, setPlayerResults] = useState({}); // { playerId: { roll, bonus, total, accepted } }
  const [enemyResults, setEnemyResults] = useState([]); // [{ id, name, total, isPlayer: false }]
  const [timers, setTimers] = useState({}); // { playerId: secondsRemaining }
  const mountedRef = useRef(true);
  
  // Track mount state
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  
  // Calculate initiative bonus for a character
  const getInitiativeBonus = useCallback((character) => {
    if (!character) return 0;
    
    // Try using the calculateInitiative function
    try {
      // Handle different character data structures
      if (character.abilityScores?.dexterity) {
        const dexScore = character.abilityScores.dexterity.base || character.abilityScores.dexterity || 10;
        const dexMod = Math.floor((dexScore - 10) / 2);
        const initBonus = character.combat?.initiativeBonus || character.initiative?.bonus || 0;
        return dexMod + initBonus;
      }
      
      // Fallback for simpler structures
      const dex = character.dex || character.abilities?.dex || 10;
      const dexMod = Math.floor((dex - 10) / 2);
      return dexMod + (character.initiativeBonus || 0);
    } catch (e) {
      console.warn('Error calculating initiative bonus:', e);
      return 0;
    }
  }, []);
  
  // Calculate monster initiative bonus (hidden from players)
  const getMonsterInitiativeBonus = useCallback((monster) => {
    const dex = monster.abilities?.dex || monster.dex || 10;
    return Math.floor((dex - 10) / 2);
  }, []);
  
  // Handle tap to start rolling
  const handleStartRoll = useCallback(() => {
    if (phase !== 'prompt') return;
    
    setPhase('rolling');
    onStartRolling?.();
    
    // Initialize timers for all players (30 seconds)
    const initialTimers = {};
    players.forEach(player => {
      initialTimers[player.id] = 30;
    });
    setTimers(initialTimers);
    
    // Roll for monsters immediately (auto mode)
    const monsterRolls = enemies.map(enemy => {
      const bonus = getMonsterInitiativeBonus(enemy);
      const roll = Math.floor(Math.random() * 20) + 1;
      return {
        id: enemy.id,
        name: enemy.name,
        roll,
        bonus,
        total: roll + bonus,
        isPlayer: false,
        portraitPath: enemy.portraitPath || enemy.tokenPath
      };
    });
    setEnemyResults(monsterRolls);
    
    // Trigger rolls for each player based on their dice mode. Digital rolls
    // must be queued because the global dice state can host only one active
    // 3D roll (and one completion callback) at a time.
    const digitalRolls = [];
    players.forEach(player => {
      const diceMode = player.hudSettings?.diceMode || 'auto';
      const bonus = getInitiativeBonus(player.character);
      
      if (diceMode === 'auto') {
        // Auto roll - instant result
        const roll = Math.floor(Math.random() * 20) + 1;
        const total = roll + bonus;
        
        setPlayerResults(prev => ({
          ...prev,
          [player.id]: { roll, bonus, total, accepted: false, mode: 'auto' }
        }));
      } else if (diceMode === 'digital') {
        digitalRolls.push({ player, bonus });
      } else if (diceMode === 'manual-raw' || diceMode === 'manual-total') {
        // Manual input - show input widget
        setPlayerResults(prev => ({
          ...prev,
          [player.id]: { 
            roll: null, 
            bonus, 
            total: null, 
            accepted: false, 
            mode: diceMode,
            awaitingInput: true
          }
        }));
      }
    });

    const rollNextDigitalPlayer = (index) => {
      if (!mountedRef.current) return;

      const queuedRoll = digitalRolls[index];
      if (!queuedRoll) {
        dispatch({ type: 'HIDE_3D_DICE' });
        return;
      }

      const { player, bonus } = queuedRoll;
      dispatch({
        type: 'SHOW_3D_DICE',
        payload: {
          notation: '1d20',
          autoRoll: true,
          position: player.hudCorner,
          rollerId: player.id,
          rollerName: player.name,
          rollerToken: player.character?.images?.token || player.character?.tokenPath,
          rollType: 'initiative',
          rollLabel: 'Initiative',
          modifier: bonus,
          diceColor: player.hudSettings?.diceColor || '#9b59b6',
          diceScale: player.hudSettings?.diceScale || 6,
          showPopup: false,
          onComplete: (result) => {
            if (!mountedRef.current) return;

            setPlayerResults(prev => ({
              ...prev,
              [player.id]: {
                roll: result.total,
                bonus,
                total: result.total + bonus,
                accepted: false,
                mode: 'digital'
              }
            }));

            // Give the dice box one render to install the next character's
            // callback before starting their roll.
            setTimeout(() => rollNextDigitalPlayer(index + 1), 200);
          }
        }
      });
    };

    if (digitalRolls.length > 0) {
      rollNextDigitalPlayer(0);
    }

    setPhase('accepting');
  }, [phase, players, enemies, dispatch, getInitiativeBonus, getMonsterInitiativeBonus, onStartRolling]);
  
  // Handle manual input submission
  const handleManualSubmit = useCallback((playerId, result) => {
    setPlayerResults(prev => ({
      ...prev,
      [playerId]: {
        ...prev[playerId],
        roll: result.roll,
        total: result.total,
        awaitingInput: false
      }
    }));
  }, []);
  
  // Handle player accepting their roll
  const handleAccept = useCallback((playerId) => {
    setPlayerResults(prev => ({
      ...prev,
      [playerId]: { ...prev[playerId], accepted: true }
    }));
  }, []);
  
  // Timer countdown
  useEffect(() => {
    if (phase !== 'accepting') return;
    
    const interval = setInterval(() => {
      setTimers(prev => {
        const newTimers = { ...prev };
        let anyUpdated = false;
        
        Object.keys(newTimers).forEach(playerId => {
          if (newTimers[playerId] > 0) {
            newTimers[playerId] -= 1;
            anyUpdated = true;
            
            // Auto-accept when timer reaches 0
            if (newTimers[playerId] === 0) {
              setPlayerResults(prevResults => {
                if (prevResults[playerId] && !prevResults[playerId].accepted) {
                  // If still awaiting input, use a default roll
                  if (prevResults[playerId].awaitingInput) {
                    const bonus = prevResults[playerId].bonus;
                    const roll = Math.floor(Math.random() * 20) + 1;
                    return {
                      ...prevResults,
                      [playerId]: {
                        ...prevResults[playerId],
                        roll,
                        total: roll + bonus,
                        awaitingInput: false,
                        accepted: true
                      }
                    };
                  }
                  return {
                    ...prevResults,
                    [playerId]: { ...prevResults[playerId], accepted: true }
                  };
                }
                return prevResults;
              });
            }
          }
        });
        
        return anyUpdated ? newTimers : prev;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, [phase]);
  
  // Check if all players have accepted
  const allAccepted = useMemo(() => {
    const playerIds = players.map(p => p.id);
    return playerIds.every(id => playerResults[id]?.accepted);
  }, [players, playerResults]);
  
  // Complete when all accepted
  useEffect(() => {
    if (phase === 'accepting' && allAccepted) {
      // Combine player and enemy results
      const allResults = [
        ...Object.entries(playerResults).map(([id, result]) => {
          const player = players.find(p => p.id === id);
          return {
            id,
            name: player?.name || 'Player',
            roll: result.roll,
            bonus: result.bonus,
            total: result.total,
            isPlayer: true,
            portraitPath: player?.character?.images?.token || player?.character?.tokenPath,
            hudColor: player?.hudSettings?.colorTint || 'purple'
          };
        }),
        ...enemyResults
      ];
      
      // Sort by total (highest first)
      // Tiebreaker: initiative bonus, then isPlayer wins against monster
      allResults.sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        if (b.bonus !== a.bonus) return b.bonus - a.bonus;
        // If tied bonus, players go before monsters
        if (a.isPlayer && !b.isPlayer) return -1;
        if (!a.isPlayer && b.isPlayer) return 1;
        return 0;
      });
      
      // Small delay before completing
      setTimeout(() => {
        if (mountedRef.current) {
          onComplete?.(allResults);
        }
      }, 500);
    }
  }, [phase, allAccepted, playerResults, enemyResults, players, onComplete]);
  
  // Handle prompt tap/click - immediate response, no delay
  useEffect(() => {
    if (phase !== 'prompt') return;
    
    const handleClick = () => handleStartRoll();
    const handleKeyDown = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        handleStartRoll();
      }
    };
    
    // Add listeners immediately for instant response
    document.addEventListener('click', handleClick);
    document.addEventListener('touchstart', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('touchstart', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [phase, handleStartRoll]);
  
  // Render accept widgets for each player
  const renderPlayerWidgets = () => {
    return players.map(player => {
      const result = playerResults[player.id];
      if (!result) return null;
      
      const hudColor = player.hudSettings?.colorTint || '#9b59b6';
      const timeRemaining = timers[player.id] || 0;
      
      // Manual input mode
      if (result.awaitingInput) {
        return (
          <ManualInitiativeInput
            key={player.id}
            characterName={player.name}
            characterToken={player.character?.images?.token || player.character?.tokenPath}
            hudColor={hudColor}
            corner={player.hudCorner}
            mode={result.mode}
            bonus={result.bonus}
            onSubmit={(r) => handleManualSubmit(player.id, r)}
            timeRemaining={timeRemaining}
          />
        );
      }
      
      // Result display with accept button
      if (result.total !== null && !result.accepted) {
        return (
          <InitiativeAcceptWidget
            key={player.id}
            result={result}
            characterName={player.name}
            characterToken={player.character?.images?.token || player.character?.tokenPath}
            hudColor={hudColor}
            corner={player.hudCorner}
            onAccept={() => handleAccept(player.id)}
            timeRemaining={timeRemaining}
            diceMode={result.mode}
          />
        );
      }
      
      return null;
    });
  };
  
  return createPortal(
    <div className={`initiative-roll-overlay ${phase}`}>
      {/* Background with initiative image */}
      <div className="initiative-roll-background">
        <img 
          src="/assets/campaign/gauntlet/overlays/gauntlet_initiative.webp" 
          alt="Initiative"
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      </div>
      
      {/* Prompt phase - show "Roll for Initiative" */}
      {phase === 'prompt' && (
        <>
          <InitiativePromptPanel rotated={true} waitingForTap={true} />
          <InitiativePromptPanel rotated={false} waitingForTap={true} />
        </>
      )}
      
      {/* Rolling/Accepting phase - show player widgets */}
      {(phase === 'rolling' || phase === 'accepting') && (
        <div className="initiative-widgets-container">
          {renderPlayerWidgets()}
        </div>
      )}
    </div>,
    document.body
  );
};

export default InitiativeRollOverlay;
