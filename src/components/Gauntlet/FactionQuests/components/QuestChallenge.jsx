/**
 * QuestChallenge.jsx - Skill Check Interface for Faction Quests
 * 
 * This component displays the challenge/skill check UI:
 * - Skill/save type and DC
 * - Roll button with dice animation
 * - Result display with success/failure
 * - Alternative options (class features, spell use, etc.)
 */

import React, { memo, useState, useCallback, useMemo } from 'react';
import { getClassProfile } from '../QuestTypes';
import './QuestChallenge.css';

const QuestChallenge = memo(({
  challenge,
  character,
  onRollComplete,
  onUseAlternative,
  isRotated = false,
  factionColor = '#9b59b6'
}) => {
  const [isRolling, setIsRolling] = useState(false);
  const [rollResult, setRollResult] = useState(null);
  const [showResult, setShowResult] = useState(false);
  
  // Get character's modifier for the check
  const getModifier = useCallback((skill, ability, save) => {
    if (!character) return 0;
    
    // For skill checks
    if (skill) {
      const skillMods = character.skillModifiers || {};
      return skillMods[skill] || 0;
    }
    
    // For saving throws
    if (save) {
      const saveMods = character.savingThrows || {};
      return saveMods[save] || 0;
    }
    
    // For ability checks
    if (ability) {
      const abilityScores = character.abilityScores || {};
      const score = abilityScores[ability] || 10;
      return Math.floor((score - 10) / 2);
    }
    
    return 0;
  }, [character]);
  
  // Get the DC for the challenge
  const dc = useMemo(() => {
    return challenge?.dc || challenge?.check?.dc || 10;
  }, [challenge]);
  
  // Get the check type label
  const checkTypeLabel = useMemo(() => {
    const check = challenge?.check || challenge;
    if (check.skill) return `${check.skill.charAt(0).toUpperCase() + check.skill.slice(1)} Check`;
    if (check.save) return `${check.save.charAt(0).toUpperCase() + check.save.slice(1)} Save`;
    if (check.ability) return `${check.ability.charAt(0).toUpperCase() + check.ability.slice(1)} Check`;
    return 'Ability Check';
  }, [challenge]);
  
  // Get modifier for current check
  const modifier = useMemo(() => {
    const check = challenge?.check || challenge;
    return getModifier(check.skill, check.ability, check.save);
  }, [challenge, getModifier]);
  
  // Calculate what roll is needed
  const rollNeeded = useMemo(() => {
    const needed = dc - modifier;
    if (needed <= 1) return 'Auto-success (need 1+)';
    if (needed > 20) return 'Impossible (need > 20)';
    return `Need ${needed} or higher`;
  }, [dc, modifier]);
  
  // Get class profile for character
  const classProfile = useMemo(() => {
    if (!character?.class) return null;
    return getClassProfile(character.class);
  }, [character]);
  
  // Handle dice roll
  const handleRoll = useCallback(() => {
    setIsRolling(true);
    
    // Simulate dice roll animation
    let rollCount = 0;
    const rollInterval = setInterval(() => {
      const fakeRoll = Math.floor(Math.random() * 20) + 1;
      setRollResult({ roll: fakeRoll, total: fakeRoll + modifier, isAnimating: true });
      rollCount++;
      
      if (rollCount >= 10) {
        clearInterval(rollInterval);
        
        // Final roll
        const finalRoll = Math.floor(Math.random() * 20) + 1;
        const total = finalRoll + modifier;
        const success = total >= dc;
        const isCritSuccess = finalRoll === 20;
        const isCritFail = finalRoll === 1;
        
        setRollResult({
          roll: finalRoll,
          total,
          success: isCritFail ? false : (isCritSuccess || success),
          isCritSuccess,
          isCritFail,
          isAnimating: false
        });
        setIsRolling(false);
        setShowResult(true);
        
        // Notify parent after a short delay
        setTimeout(() => {
          onRollComplete?.({
            roll: finalRoll,
            modifier,
            total,
            dc,
            success: isCritFail ? false : (isCritSuccess || success),
            isCritSuccess,
            isCritFail
          });
        }, 2000);
      }
    }, 80);
  }, [modifier, dc, onRollComplete]);
  
  // Handle alternative use
  const handleAlternative = useCallback((alt) => {
    onUseAlternative?.(alt);
  }, [onUseAlternative]);
  
  // Get alternatives from challenge
  const alternatives = useMemo(() => {
    return challenge?.check?.alternatives || challenge?.alternatives || [];
  }, [challenge]);
  
  if (!challenge) {
    return null;
  }
  
  return (
    <div 
      className={`quest-challenge ${isRotated ? 'rotated' : ''}`}
      style={{
        '--faction-color': factionColor,
        '--faction-glow': `${factionColor}66`
      }}
    >
      {/* Character Info */}
      {character && (
        <div className="qch-character-section">
          <div className="qch-portrait-container">
            <img 
              src={character.portrait || '/assets/characterportraits/default_character.webp'}
              alt={character.name}
              className="qch-portrait"
              onError={(e) => {
                e.target.src = '/assets/characterportraits/default_character.webp';
              }}
            />
            <span className="qch-class-icon">{classProfile?.icon || '⚔️'}</span>
          </div>
          <div className="qch-character-info">
            <h3 className="qch-character-name">{character.name}</h3>
            <span className="qch-character-class">{classProfile?.name || character.class}</span>
          </div>
        </div>
      )}
      
      {/* Challenge Header */}
      <div className="qch-header">
        <span className="qch-icon">🎲</span>
        <h3 className="qch-title">{checkTypeLabel}</h3>
        <span className="qch-dc">DC {dc}</span>
      </div>
      
      {/* Challenge Narrative */}
      {challenge.narrative && (
        <div className="qch-narrative">
          <p className="qch-narrative-text">{challenge.narrative}</p>
        </div>
      )}
      
      {/* Modifier Display */}
      <div className="qch-modifier-section">
        <div className="qch-modifier-row">
          <span className="qch-modifier-label">Your Modifier:</span>
          <span className={`qch-modifier-value ${modifier >= 0 ? 'positive' : 'negative'}`}>
            {modifier >= 0 ? '+' : ''}{modifier}
          </span>
        </div>
        <div className="qch-needed-row">
          <span className="qch-needed-text">{rollNeeded}</span>
        </div>
      </div>
      
      {/* Roll Result Display */}
      {rollResult && (
        <div className={`qch-result-section ${rollResult.isAnimating ? 'animating' : ''} ${showResult ? (rollResult.success ? 'success' : 'failure') : ''}`}>
          <div className="qch-dice-display">
            <span className={`qch-dice ${rollResult.isCritSuccess ? 'crit-success' : ''} ${rollResult.isCritFail ? 'crit-fail' : ''}`}>
              {rollResult.roll}
            </span>
          </div>
          {!rollResult.isAnimating && (
            <div className="qch-total-display">
              <span className="qch-roll-breakdown">
                {rollResult.roll} {modifier >= 0 ? '+' : ''} {modifier} = 
              </span>
              <span className="qch-total-value">{rollResult.total}</span>
              <span className="qch-vs-dc">vs DC {dc}</span>
            </div>
          )}
          {showResult && !rollResult.isAnimating && (
            <div className={`qch-result-banner ${rollResult.success ? 'success' : 'failure'}`}>
              {rollResult.isCritSuccess ? '🌟 CRITICAL SUCCESS!' : 
               rollResult.isCritFail ? '💀 CRITICAL FAILURE!' :
               rollResult.success ? '✓ SUCCESS!' : '✗ FAILURE'}
            </div>
          )}
        </div>
      )}
      
      {/* Roll Button */}
      {!showResult && (
        <div className="qch-actions">
          <button 
            className={`qch-roll-button ${isRolling ? 'rolling' : ''}`}
            onClick={handleRoll}
            disabled={isRolling}
          >
            {isRolling ? '🎲 Rolling...' : `🎲 Roll ${checkTypeLabel}`}
          </button>
        </div>
      )}
      
      {/* Alternatives */}
      {alternatives.length > 0 && !showResult && (
        <div className="qch-alternatives-section">
          <div className="qch-alternatives-header">
            <span className="qch-alt-label">Or use:</span>
          </div>
          <div className="qch-alternatives-list">
            {alternatives.map((alt, idx) => (
              <button
                key={idx}
                className="qch-alternative-button"
                onClick={() => handleAlternative(alt)}
                disabled={isRolling}
              >
                {alt.feature ? `✨ ${alt.feature}` : 
                 alt.skill ? `📊 ${alt.skill} (DC ${alt.dc})` :
                 `Alternative ${idx + 1}`}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

QuestChallenge.displayName = 'QuestChallenge';

export default QuestChallenge;
