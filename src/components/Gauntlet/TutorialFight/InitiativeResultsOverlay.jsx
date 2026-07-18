/**
 * InitiativeResultsOverlay.jsx
 * Shows the sorted initiative order with flourish animations
 * Displays characters and monsters with their initiative totals
 */

import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useDragScroll } from '../../../hooks/useDragScroll';
import './InitiativeResultsOverlay.css';

// Individual initiative entry with flourish animation
const InitiativeEntry = React.memo(({ 
  entry, 
  index, 
  isPlayer, 
  isTied,
  showBonus,
  delay 
}) => {
  const [visible, setVisible] = useState(false);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(true);
    }, delay);
    return () => clearTimeout(timer);
  }, [delay]);
  
  const entryClasses = [
    'initiative-entry',
    isPlayer ? 'player' : 'enemy',
    visible ? 'visible' : '',
    isTied ? 'tied' : ''
  ].filter(Boolean).join(' ');
  
  const colorStyle = isPlayer && entry.hudColor ? {
    '--entry-color': entry.hudColor,
    '--entry-glow': entry.hudColor
  } : {
    '--entry-color': '#e74c3c',
    '--entry-glow': 'rgba(231, 76, 60, 0.6)'
  };
  
  return (
    <div className={entryClasses} style={colorStyle}>
      <div className="initiative-entry-rank">{index + 1}</div>
      <div className="initiative-entry-portrait">
        <img 
          src={entry.portraitPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'} 
          alt={entry.name}
          onError={(e) => {
            e.target.src = isPlayer 
              ? '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'
              : '/assets/monsters/tokens/default_monster.webp';
          }}
        />
      </div>
      <div className="initiative-entry-info">
        <div className="initiative-entry-name">{entry.name}</div>
        <div className="initiative-entry-type">{isPlayer ? 'Hero' : 'Enemy'}</div>
      </div>
      <div className="initiative-entry-total">
        <span className="initiative-total-value">{entry.total}</span>
        {/* Only show breakdown for players, hide monster bonuses */}
        {isPlayer && showBonus && (
          <span className="initiative-total-breakdown">
            ({entry.roll}+{entry.bonus})
          </span>
        )}
      </div>
      {isTied && <div className="initiative-tie-indicator">TIE</div>}
    </div>
  );
});

InitiativeEntry.displayName = 'InitiativeEntry';

// Panel component for top/bottom display
const InitiativeResultPanel = React.memo(({ 
  sortedOrder, 
  rotated, 
  onTieBreakerNeeded,
  tiedPlayers,
  onContinue,
  canContinue
}) => {
  const listRef = useRef(null);
  
  // Apply drag scroll to the initiative list
  useDragScroll({
    containerRef: listRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    direction: 'vertical',
    overscrollBehavior: 'clamp'
  });
  
  return (
    <div className={`initiative-results-panel ${rotated ? 'rotated' : ''}`}>
      <div className="initiative-results-header">
        <div className="initiative-results-title">Initiative Order</div>
      </div>
      <div
        className="initiative-results-list"
        ref={listRef}
        tabIndex={0}
        aria-label="Initiative order"
      >
        {sortedOrder.map((entry, idx) => {
          const isTied = tiedPlayers?.some(t => t.id === entry.id);
          return (
            <InitiativeEntry
              key={entry.id}
              entry={entry}
              index={idx}
              isPlayer={entry.isPlayer}
              isTied={isTied}
              showBonus={true}
              delay={idx * 150} // Stagger animation
            />
          );
        })}
      </div>
      <div className="initiative-results-footer">
        <button
          type="button"
          className="initiative-continue-btn"
          onClick={onContinue}
          disabled={!canContinue}
        >
          Begin Combat
        </button>
      </div>
    </div>
  );
});

InitiativeResultPanel.displayName = 'InitiativeResultPanel';

/**
 * Tie Breaker Popup for player vs player ties
 */
const TieBreakerPopup = React.memo(({
  tiedPlayers,
  corner, // Which corner this popup belongs to
  onSelectPlayer,
  selectedByOther, // ID of player selected by the other tied player
  isResolved,
  rollResult // Result of tiebreaker d20 roll if needed
}) => {
  const isTopCorner = corner === 'topLeft' || corner === 'topRight';
  
  return (
    <div className={`tiebreaker-popup ${corner} ${isTopCorner ? 'rotated' : ''}`}>
      <div className="tiebreaker-content">
        <div className="tiebreaker-title">Initiative Tie!</div>
        <div className="tiebreaker-subtitle">
          Who should go first?
        </div>
        
        <div className="tiebreaker-options">
          {tiedPlayers.map(player => (
            <button
              key={player.id}
              className={`tiebreaker-option ${selectedByOther === player.id ? 'selected-by-other' : ''}`}
              onClick={() => onSelectPlayer(player.id)}
            >
              <img 
                src={player.portraitPath} 
                alt={player.name}
                onError={(e) => {
                  e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                }}
              />
              <span className="tiebreaker-name">{player.name}</span>
            </button>
          ))}
        </div>
        
        {rollResult && (
          <div className="tiebreaker-roll-result">
            <div className="tiebreaker-roll-title">Tiebreaker Roll!</div>
            <div className="tiebreaker-roll-values">
              {tiedPlayers.map((player, idx) => (
                <div key={player.id} className="tiebreaker-roll-entry">
                  <span className="tiebreaker-roll-name">{player.name}:</span>
                  <span className="tiebreaker-roll-value">{rollResult[idx]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="tiebreaker-hint">
          {isResolved 
            ? 'Tie resolved!'
            : 'Both players must agree, or a d20 will be rolled'}
        </div>
      </div>
    </div>
  );
});

TieBreakerPopup.displayName = 'TieBreakerPopup';

/**
 * Main Initiative Results Overlay Component
 */
const InitiativeResultsOverlay = ({ 
  initiativeOrder = [], // Sorted array of { id, name, total, roll, bonus, isPlayer, portraitPath, hudColor }
  players = [],         // Player data for tie-breaking
  onComplete,           // Callback when results are accepted: (finalOrder) => void
  onTieBreakerComplete  // Callback when tie is resolved
}) => {
  const [showResults, setShowResults] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const [tiedPlayers, setTiedPlayers] = useState([]);
  const [tieSelections, setTieSelections] = useState({}); // { playerId: selectedPlayerId }
  const [tieResolved, setTieResolved] = useState(false);
  const [tieRollResult, setTieRollResult] = useState(null);
  const [finalOrder, setFinalOrder] = useState([]);
  const [tieProcessed, setTieProcessed] = useState(false); // Prevent re-processing
  const mountedRef = useRef(true);
  const overlayRef = useRef(null);
  
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Trackpads frequently dispatch their wheel gesture over the space between
  // the mirrored panels. Capture it on the full overlay with a non-passive
  // listener and keep both views at the same initiative position.
  useEffect(() => {
    if (!showResults) return undefined;

    const overlay = overlayRef.current;
    if (!overlay) return undefined;

    const handleOverlayWheel = (event) => {
      const lists = overlay.querySelectorAll('.initiative-results-list');
      if (!lists.length) return;

      let delta = event.deltaY;
      if (event.deltaMode === 1) delta *= 20;
      if (event.deltaMode === 2) delta *= window.innerHeight;
      if (Math.abs(delta) < 0.01 && Math.abs(event.deltaX) > 0.01) {
        delta = event.deltaX;
      }

      event.preventDefault();
      event.stopPropagation();
      lists.forEach(list => {
        list.scrollTop += delta;
      });
    };

    overlay.addEventListener('wheel', handleOverlayWheel, { passive: false });
    return () => overlay.removeEventListener('wheel', handleOverlayWheel);
  }, [showResults]);
  
  // Detect player ties (same total, both are players)
  useEffect(() => {
    if (!initiativeOrder.length) return;
    
    // Find consecutive players with same total
    const playerTies = [];
    for (let i = 0; i < initiativeOrder.length - 1; i++) {
      const current = initiativeOrder[i];
      const next = initiativeOrder[i + 1];
      
      if (current.isPlayer && next.isPlayer && current.total === next.total) {
        // Found a tie between players
        if (!playerTies.find(t => t.id === current.id)) {
          playerTies.push(current);
        }
        if (!playerTies.find(t => t.id === next.id)) {
          playerTies.push(next);
        }
      }
    }
    
    if (playerTies.length > 0) {
      setTiedPlayers(playerTies);
    } else {
      setTiedPlayers([]);
      setFinalOrder(initiativeOrder);
    }
    
    // Show results after brief delay
    const timer = setTimeout(() => {
      if (mountedRef.current) {
        setShowResults(true);
      }
    }, 300);
    
    return () => clearTimeout(timer);
  }, [initiativeOrder]);
  
  // Handle tie selection by a player
  const handleTieSelection = useCallback((selectingPlayerId, selectedPlayerId) => {
    setTieSelections(prev => ({
      ...prev,
      [selectingPlayerId]: selectedPlayerId
    }));
  }, []);
  
  // Check if tie is resolved
  useEffect(() => {
    // Don't process if already processed or resolved
    if (tiedPlayers.length < 2 || tieResolved || tieProcessed) return;
    
    const selections = Object.values(tieSelections);
    if (selections.length < 2) return;
    
    const [sel1, sel2] = tiedPlayers.map(p => tieSelections[p.id]);
    
    if (sel1 && sel2) {
      // Mark as processed to prevent re-triggering
      setTieProcessed(true);
      
      if (sel1 === sel2) {
        // Both agreed on who goes first
        setTieResolved(true);
        
        // Reorder the tied players
        const winner = tiedPlayers.find(p => p.id === sel1);
        const loser = tiedPlayers.find(p => p.id !== sel1);
        
        if (!winner || !loser) {
          console.warn('[InitiativeResults] Could not find winner/loser, using random order');
          // Fallback: random order
          const randomFirst = Math.random() < 0.5 ? 0 : 1;
          const randomWinner = tiedPlayers[randomFirst];
          const randomLoser = tiedPlayers[1 - randomFirst];
          
          const newOrder = initiativeOrder.map(entry => {
            if (entry.id === randomWinner.id) return { ...entry, tieOrder: 0 };
            if (entry.id === randomLoser.id) return { ...entry, tieOrder: 1 };
            return entry;
          }).sort((a, b) => {
            if (a.total !== b.total) return b.total - a.total;
            if (a.tieOrder !== undefined && b.tieOrder !== undefined) {
              return a.tieOrder - b.tieOrder;
            }
            return 0;
          });
          
          setFinalOrder(newOrder);
          onTieBreakerComplete?.(newOrder);
          return;
        }
        
        const newOrder = initiativeOrder.map(entry => {
          if (entry.id === winner.id) return { ...entry, tieOrder: 0 };
          if (entry.id === loser.id) return { ...entry, tieOrder: 1 };
          return entry;
        }).sort((a, b) => {
          if (a.total !== b.total) return b.total - a.total;
          if (a.tieOrder !== undefined && b.tieOrder !== undefined) {
            return a.tieOrder - b.tieOrder;
          }
          return 0;
        });
        
        setFinalOrder(newOrder);
        onTieBreakerComplete?.(newOrder);
      } else {
        // Disagreement - roll d20 for each
        let finalRoll1 = Math.floor(Math.random() * 20) + 1;
        let finalRoll2 = Math.floor(Math.random() * 20) + 1;
        
        // Handle re-tie by re-rolling with a max attempt limit
        let attempts = 0;
        const maxAttempts = 100;
        while (finalRoll1 === finalRoll2 && attempts < maxAttempts) {
          finalRoll1 = Math.floor(Math.random() * 20) + 1;
          finalRoll2 = Math.floor(Math.random() * 20) + 1;
          attempts++;
        }
        
        // If still tied after max attempts, force a random decision
        if (finalRoll1 === finalRoll2) {
          console.log('[InitiativeResults] Tiebreaker rolls still tied, using random decision');
          finalRoll1 = Math.random() < 0.5 ? 20 : 1;
          finalRoll2 = finalRoll1 === 20 ? 1 : 20;
        }
        
        setTieRollResult([finalRoll1, finalRoll2]);
        setTieResolved(true);
        
        // Winner is higher roll
        const winnerIndex = finalRoll1 > finalRoll2 ? 0 : 1;
        const winner = tiedPlayers[winnerIndex];
        const loser = tiedPlayers[1 - winnerIndex];
        
        if (!winner || !loser) {
          console.warn('[InitiativeResults] Could not find winner/loser from tiebreaker, using random order');
          setFinalOrder(initiativeOrder);
          setTimeout(() => {
            if (mountedRef.current) {
              onTieBreakerComplete?.(initiativeOrder);
            }
          }, 2000);
          return;
        }
        
        const newOrder = initiativeOrder.map(entry => {
          if (entry.id === winner.id) return { ...entry, tieOrder: 0 };
          if (entry.id === loser.id) return { ...entry, tieOrder: 1 };
          return entry;
        }).sort((a, b) => {
          if (a.total !== b.total) return b.total - a.total;
          if (a.tieOrder !== undefined && b.tieOrder !== undefined) {
            return a.tieOrder - b.tieOrder;
          }
          return 0;
        });
        
        setFinalOrder(newOrder);
        
        // Delay the callback to show the roll result
        setTimeout(() => {
          if (mountedRef.current) {
            onTieBreakerComplete?.(newOrder);
          }
        }, 2000);
      }
    }
  }, [tieSelections, tiedPlayers, initiativeOrder, onTieBreakerComplete, tieResolved, tieProcessed]);
  
  // Handle dismiss
  const handleDismiss = useCallback(() => {
    // Don't allow dismiss if there's an unresolved tie
    if (tiedPlayers.length > 0 && !tieResolved) return;
    
    setFadeOut(true);
    setTimeout(() => {
      if (mountedRef.current) {
        onComplete?.(finalOrder.length > 0 ? finalOrder : initiativeOrder);
      }
    }, 400);
  }, [tiedPlayers, tieResolved, finalOrder, initiativeOrder, onComplete]);
  
  // Keep keyboard dismissal, but do not globally dismiss on click/touch. A
  // touch that begins on the list may become a scroll gesture.
  useEffect(() => {
    if (!showResults) return;
    if (tiedPlayers.length > 0 && !tieResolved) return; // Don't allow dismiss during tie resolution

    const handleKeyDown = (e) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        handleDismiss();
      }
    };
    
    // Add listeners after brief delay to avoid immediate dismissal
    const timer = setTimeout(() => {
      document.addEventListener('keydown', handleKeyDown);
    }, 1500); // Wait for animations
    
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showResults, tiedPlayers, tieResolved, handleDismiss]);
  
  // Get player's HUD corner
  const getPlayerCorner = (playerId) => {
    const player = players.find(p => p.id === playerId);
    return player?.hudCorner || 'bottomLeft';
  };
  
  // Current display order (use final if resolved, otherwise initial)
  const displayOrder = finalOrder.length > 0 ? finalOrder : initiativeOrder;
  const canContinue = tiedPlayers.length === 0 || tieResolved;
  
  if (!showResults) return null;
  
  return createPortal(
    <div
      ref={overlayRef}
      className={`initiative-results-overlay ${fadeOut ? 'fade-out' : 'fade-in'}`}
    >
      {/* Background */}
      <div className="initiative-results-background" onClick={handleDismiss} />
      
      {/* Top panel (rotated) */}
      <InitiativeResultPanel 
        sortedOrder={displayOrder}
        rotated={true}
        tiedPlayers={tiedPlayers}
        onContinue={handleDismiss}
        canContinue={canContinue}
      />
      
      {/* Bottom panel (normal) */}
      <InitiativeResultPanel 
        sortedOrder={displayOrder}
        rotated={false}
        tiedPlayers={tiedPlayers}
        onContinue={handleDismiss}
        canContinue={canContinue}
      />
      
      {/* Tie breaker popups for each tied player */}
      {tiedPlayers.length > 0 && !tieResolved && tiedPlayers.map(player => {
        const otherPlayer = tiedPlayers.find(p => p.id !== player.id);
        const otherSelection = otherPlayer ? tieSelections[otherPlayer.id] : null;
        
        return (
          <TieBreakerPopup
            key={player.id}
            tiedPlayers={tiedPlayers}
            corner={getPlayerCorner(player.id)}
            onSelectPlayer={(selectedId) => handleTieSelection(player.id, selectedId)}
            selectedByOther={otherSelection}
            isResolved={tieResolved}
            rollResult={tieRollResult}
          />
        );
      })}
    </div>,
    document.body
  );
};

export default InitiativeResultsOverlay;
