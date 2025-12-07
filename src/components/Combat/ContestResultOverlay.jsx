/**
 * ContestResultOverlay.jsx
 * Displays contested check results with flourish animation
 * Shows at middle-top (180° rotated) and middle-bottom of screen
 */

import React, { useState, useEffect } from 'react';
import './ContestResultOverlay.css';

const ContestResultOverlay = ({ contestResult, onDismiss }) => {
  const [phase, setPhase] = useState('entering'); // entering, initiator, defender, result, exiting
  const [showInitiator, setShowInitiator] = useState(false);
  const [showDefender, setShowDefender] = useState(false);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    if (!contestResult) return;

    // Flourish animation sequence
    const timers = [];
    
    // Phase 1: Show initiator roll (after 300ms)
    timers.push(setTimeout(() => {
      setShowInitiator(true);
      setPhase('initiator');
    }, 300));
    
    // Phase 2: Show defender roll (after 1500ms)
    timers.push(setTimeout(() => {
      setShowDefender(true);
      setPhase('defender');
    }, 1500));
    
    // Phase 3: Show result (after 2700ms)
    timers.push(setTimeout(() => {
      setShowResult(true);
      setPhase('result');
    }, 2700));
    
    // Auto-dismiss after 5 seconds
    timers.push(setTimeout(() => {
      setPhase('exiting');
      setTimeout(onDismiss, 500);
    }, 5000));

    return () => timers.forEach(clearTimeout);
  }, [contestResult, onDismiss]);

  if (!contestResult) return null;

  const { description, initiator, defender, initiatorWins, isTie, effect } = contestResult;
  
  // Determine if participants are players (have detailed roll info shown)
  const isInitiatorPlayer = !initiator.name?.toLowerCase().includes('goblin') && 
                            !initiator.name?.toLowerCase().includes('orc') &&
                            initiator.roll?.modifier !== undefined;
  const isDefenderPlayer = !defender.name?.toLowerCase().includes('goblin') && 
                           !defender.name?.toLowerCase().includes('orc') &&
                           defender.roll?.modifier !== undefined;

  // Format roll display
  const formatRoll = (rollData, isPlayer) => {
    const { rolls, finalRoll, modifier, total } = rollData;
    if (isPlayer) {
      const modStr = modifier >= 0 ? `+${modifier}` : modifier;
      return (
        <>
          <span className="roll-dice">[{finalRoll}]</span>
          <span className="roll-modifier">{modStr}</span>
          <span className="roll-equals">=</span>
          <span className="roll-total">{total}</span>
        </>
      );
    }
    // For NPCs/monsters, just show the total
    return <span className="roll-total npc">{total}</span>;
  };

  return (
    <div className={`contest-result-overlay ${phase}`} onClick={onDismiss}>
      {/* Top panel (rotated 180° for player at top) */}
      <div className="contest-panel top rotated">
        <div className="contest-header">
          <span className="contest-icon">⚔️</span>
          <h2 className="contest-title">{description}</h2>
        </div>
        
        <div className="contest-participants">
          {/* Initiator */}
          <div className={`contest-participant initiator ${showInitiator ? 'visible' : ''}`}>
            <div className="participant-token">
              <div className="token-glow"></div>
              <span className="token-initial">{initiator.name?.[0] || '?'}</span>
            </div>
            <div className="participant-info">
              <div className="participant-name">{initiator.name}</div>
              <div className="participant-skill">{initiator.skill}</div>
            </div>
            <div className="participant-roll">
              {showInitiator && formatRoll(initiator.roll, isInitiatorPlayer)}
            </div>
          </div>
          
          <div className="contest-vs">VS</div>
          
          {/* Defender */}
          <div className={`contest-participant defender ${showDefender ? 'visible' : ''}`}>
            <div className="participant-token">
              <div className="token-glow"></div>
              <span className="token-initial">{defender.name?.[0] || '?'}</span>
            </div>
            <div className="participant-info">
              <div className="participant-name">{defender.name}</div>
              <div className="participant-skill">{defender.skill}</div>
            </div>
            <div className="participant-roll">
              {showDefender && formatRoll(defender.roll, isDefenderPlayer)}
            </div>
          </div>
        </div>
        
        {/* Result */}
        <div className={`contest-result ${showResult ? 'visible' : ''} ${initiatorWins ? 'success' : 'failure'}`}>
          <div className="result-text">
            {isTie ? 'TIE - Defender Wins!' : 
             initiatorWins ? `${initiator.name} Succeeds!` : `${defender.name} Resists!`}
          </div>
          {effect && <div className="result-effect">Effect: {effect}</div>}
        </div>
      </div>

      {/* Bottom panel (normal orientation) */}
      <div className="contest-panel bottom">
        <div className="contest-header">
          <span className="contest-icon">⚔️</span>
          <h2 className="contest-title">{description}</h2>
        </div>
        
        <div className="contest-participants">
          {/* Initiator */}
          <div className={`contest-participant initiator ${showInitiator ? 'visible' : ''}`}>
            <div className="participant-token">
              <div className="token-glow"></div>
              <span className="token-initial">{initiator.name?.[0] || '?'}</span>
            </div>
            <div className="participant-info">
              <div className="participant-name">{initiator.name}</div>
              <div className="participant-skill">{initiator.skill}</div>
            </div>
            <div className="participant-roll">
              {showInitiator && formatRoll(initiator.roll, isInitiatorPlayer)}
            </div>
          </div>
          
          <div className="contest-vs">VS</div>
          
          {/* Defender */}
          <div className={`contest-participant defender ${showDefender ? 'visible' : ''}`}>
            <div className="participant-token">
              <div className="token-glow"></div>
              <span className="token-initial">{defender.name?.[0] || '?'}</span>
            </div>
            <div className="participant-info">
              <div className="participant-name">{defender.name}</div>
              <div className="participant-skill">{defender.skill}</div>
            </div>
            <div className="participant-roll">
              {showDefender && formatRoll(defender.roll, isDefenderPlayer)}
            </div>
          </div>
        </div>
        
        {/* Result */}
        <div className={`contest-result ${showResult ? 'visible' : ''} ${initiatorWins ? 'success' : 'failure'}`}>
          <div className="result-text">
            {isTie ? 'TIE - Defender Wins!' : 
             initiatorWins ? `${initiator.name} Succeeds!` : `${defender.name} Resists!`}
          </div>
          {effect && <div className="result-effect">Effect: {effect}</div>}
        </div>
      </div>
    </div>
  );
};

export default ContestResultOverlay;
