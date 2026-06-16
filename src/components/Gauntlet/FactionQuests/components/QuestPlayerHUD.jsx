/**
 * QuestPlayerHUD.jsx - Player View for Faction Quests
 * 
 * This component displays the individual player's view during quests:
 * - Character portrait and info
 * - Current challenge/action prompt
 * - Dice rolling interface
 * - Available options (class features, spells, etc.)
 */

import React, { memo, useMemo, useState, useCallback, useEffect } from 'react';
import { getClassProfile, CHALLENGE_TYPES } from '../QuestTypes';
import './QuestPlayerHUD.css';

const QuestPlayerHUD = memo(({
  character,
  challenge,
  onRollDice,
  onUseAbility,
  onSkipTurn,
  isActive = false,
  rollResult = null,
  isRotated = false
}) => {
  const [isRolling, setIsRolling] = useState(false);
  const [showAbilities, setShowAbilities] = useState(false);
  
  // Get class profile for the character
  const classProfile = useMemo(() => {
    return getClassProfile(character?.class);
  }, [character?.class]);
  
  // Calculate what the character needs to roll
  const rollRequirement = useMemo(() => {
    if (!challenge) return null;
    
    const dc = challenge.dc || 12;
    const modifier = challenge.characterModifier || 0;
    const needed = Math.max(1, dc - modifier);
    
    return {
      dc,
      modifier,
      needed: Math.min(20, needed),
      advantage: challenge.hasAdvantage || false,
      disadvantage: challenge.hasDisadvantage || false
    };
  }, [challenge]);
  
  // Handle dice roll
  const handleRollDice = useCallback(async () => {
    if (isRolling) return;
    
    setIsRolling(true);
    
    // Simulate dice rolling animation
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Call parent handler
    onRollDice?.();
    
    setIsRolling(false);
  }, [isRolling, onRollDice]);
  
  // Handle ability use
  const handleUseAbility = useCallback((ability) => {
    setShowAbilities(false);
    onUseAbility?.(ability);
  }, [onUseAbility]);
  
  // Get available abilities for this challenge
  const availableAbilities = useMemo(() => {
    if (!character || !challenge) return [];
    
    const abilities = [];
    
    // Wizard: Portent dice
    if (character.class?.toLowerCase() === 'wizard' && character.portentDice?.length > 0) {
      character.portentDice.forEach((die, idx) => {
        abilities.push({
          id: `portent_${idx}`,
          name: `Use Portent (${die})`,
          icon: '📖',
          description: `Replace your roll with ${die}`,
          type: 'portent',
          value: die
        });
      });
    }
    
    // Cleric: Guidance
    if (character.spellsKnown?.includes('guidance') || character.class?.toLowerCase() === 'cleric') {
      abilities.push({
        id: 'guidance',
        name: 'Cast Guidance (+1d4)',
        icon: '✨',
        description: 'Add 1d4 to your roll',
        type: 'guidance'
      });
    }
    
    // Bard: Bardic Inspiration
    if (character.bardicInspiration > 0) {
      abilities.push({
        id: 'bardic_inspiration',
        name: `Use Bardic Inspiration (+1d${character.bardicDie || 6})`,
        icon: '🎵',
        description: `Add 1d${character.bardicDie || 6} to your roll`,
        type: 'bardic_inspiration'
      });
    }
    
    // Rogue: Reliable Talent (auto-10 on proficient skills)
    if (character.class?.toLowerCase() === 'rogue' && character.level >= 11) {
      abilities.push({
        id: 'reliable_talent',
        name: 'Reliable Talent',
        icon: '🎯',
        description: 'Treat any d20 roll of 9 or lower as a 10',
        type: 'reliable_talent'
      });
    }
    
    // Lucky feat
    if (character.feats?.includes('lucky') && character.luckyPoints > 0) {
      abilities.push({
        id: 'lucky',
        name: 'Use Lucky',
        icon: '🍀',
        description: 'Reroll the d20 and choose which result to use',
        type: 'lucky'
      });
    }
    
    return abilities;
  }, [character, challenge]);
  
  if (!character) {
    return null;
  }
  
  return (
    <div 
      className={`quest-player-hud ${isActive ? 'active' : ''} ${isRotated ? 'rotated' : ''}`}
      style={{
        '--class-color': classProfile?.color || '#9b59b6'
      }}
    >
      {/* Character Info */}
      <div className="qph-character-info">
        <div className="qph-portrait-container">
          <img 
            src={character.portrait || '/assets/characterportraits/default_character.webp'}
            alt={character.name}
            className="qph-portrait"
            onError={(e) => {
              e.target.src = '/assets/characterportraits/default_character.webp';
            }}
          />
          <span className="qph-class-icon">{classProfile?.icon || '⚔️'}</span>
        </div>
        <div className="qph-character-details">
          <h3 className="qph-character-name">{character.name}</h3>
          <span className="qph-character-class">{classProfile?.name || character.class}</span>
          {isActive && (
            <span className="qph-turn-indicator">▶ YOUR TURN</span>
          )}
        </div>
      </div>
      
      {/* Challenge Display */}
      {challenge && isActive && (
        <div className="qph-challenge-section">
          {/* Challenge Narrative */}
          <div className="qph-challenge-narrative">
            <p className="qph-narrative-text">
              {challenge.narrative || 'A challenge awaits...'}
            </p>
          </div>
          
          {/* Challenge Info */}
          <div className="qph-challenge-info">
            <div className="qph-challenge-header">
              <span className="qph-challenge-type">
                {challenge.type === CHALLENGE_TYPES.SKILL_CHECK && `${challenge.skill?.toUpperCase()} CHECK`}
                {challenge.type === CHALLENGE_TYPES.SAVING_THROW && `${challenge.save?.toUpperCase()} SAVE`}
                {challenge.type === CHALLENGE_TYPES.ABILITY_CHECK && `${challenge.ability?.toUpperCase()} CHECK`}
                {challenge.type === CHALLENGE_TYPES.TOOL_PROFICIENCY && `${challenge.tool?.replace(/_/g, ' ').toUpperCase()}`}
                {!challenge.type && 'CHECK'}
              </span>
              <span className="qph-dc">DC {challenge.dc || 12}</span>
            </div>
            
            {rollRequirement && (
              <div className="qph-roll-requirement">
                <span className="qph-modifier-label">Your Modifier:</span>
                <span className="qph-modifier-value">
                  {rollRequirement.modifier >= 0 ? '+' : ''}{rollRequirement.modifier}
                </span>
                <span className="qph-needed-label">You need:</span>
                <span className="qph-needed-value">
                  {rollRequirement.needed} or higher
                </span>
              </div>
            )}
          </div>
          
          {/* Roll Result Display */}
          {rollResult && (
            <div className={`qph-roll-result ${rollResult.success ? 'success' : 'failure'}`}>
              <div className="qph-dice-display">
                <span className="qph-dice-value">{rollResult.roll}</span>
                <span className="qph-dice-modifier">
                  {rollRequirement?.modifier >= 0 ? '+' : ''}{rollRequirement?.modifier || 0}
                </span>
                <span className="qph-dice-equals">=</span>
                <span className="qph-dice-total">{rollResult.total}</span>
              </div>
              <div className="qph-result-text">
                {rollResult.success ? (
                  <span className="qph-success-text">✓ SUCCESS!</span>
                ) : (
                  <span className="qph-failure-text">✗ FAILED</span>
                )}
              </div>
              <p className="qph-result-narrative">
                {rollResult.success ? challenge.success : challenge.failure}
              </p>
            </div>
          )}
          
          {/* Roll Button */}
          {!rollResult && (
            <div className="qph-action-buttons">
              <button 
                className={`qph-roll-button ${isRolling ? 'rolling' : ''}`}
                onClick={handleRollDice}
                disabled={isRolling}
              >
                {isRolling ? (
                  <span className="qph-rolling-text">🎲 Rolling...</span>
                ) : (
                  <span className="qph-roll-text">
                    🎲 ROLL {challenge.skill?.toUpperCase() || challenge.save?.toUpperCase() || 'CHECK'}
                  </span>
                )}
              </button>
              
              {/* Ability Buttons */}
              {availableAbilities.length > 0 && (
                <div className="qph-abilities-row">
                  {availableAbilities.slice(0, 2).map((ability) => (
                    <button
                      key={ability.id}
                      className="qph-ability-button"
                      onClick={() => handleUseAbility(ability)}
                      title={ability.description}
                    >
                      <span className="qph-ability-icon">{ability.icon}</span>
                      <span className="qph-ability-name">{ability.name}</span>
                    </button>
                  ))}
                  {availableAbilities.length > 2 && (
                    <button
                      className="qph-more-abilities-button"
                      onClick={() => setShowAbilities(!showAbilities)}
                    >
                      +{availableAbilities.length - 2} more
                    </button>
                  )}
                </div>
              )}
              
              {/* More Abilities Dropdown */}
              {showAbilities && availableAbilities.length > 2 && (
                <div className="qph-abilities-dropdown">
                  {availableAbilities.slice(2).map((ability) => (
                    <button
                      key={ability.id}
                      className="qph-dropdown-ability"
                      onClick={() => handleUseAbility(ability)}
                    >
                      <span className="qph-ability-icon">{ability.icon}</span>
                      <span className="qph-ability-name">{ability.name}</span>
                      <span className="qph-ability-desc">{ability.description}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      
      {/* Waiting State */}
      {!isActive && (
        <div className="qph-waiting-state">
          <span className="qph-waiting-text">Waiting for your turn...</span>
        </div>
      )}
    </div>
  );
});

QuestPlayerHUD.displayName = 'QuestPlayerHUD';

export default QuestPlayerHUD;
