/**
 * QuestChoice.jsx - Choice Selection for Faction Quests
 * 
 * This component displays branching choices that affect quest direction:
 * - Multiple choice options
 * - Consequences preview
 * - Party voting (multiplayer)
 */

import React, { memo, useState, useCallback, useMemo } from 'react';
import './QuestChoice.css';

const QuestChoice = memo(({
  scene,
  partyMembers,
  onChoiceSelected,
  isMultiplayer = false,
  votes = {},
  isRotated = false,
  factionColor = '#9b59b6'
}) => {
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [hoveredChoice, setHoveredChoice] = useState(null);
  
  // Get choices from scene
  const choices = useMemo(() => {
    return scene?.choices || [];
  }, [scene]);
  
  // Calculate vote counts for multiplayer
  const voteCounts = useMemo(() => {
    if (!isMultiplayer) return {};
    
    const counts = {};
    choices.forEach((_, idx) => {
      counts[idx] = Object.values(votes).filter(v => v === idx).length;
    });
    return counts;
  }, [isMultiplayer, votes, choices]);
  
  // Check if player has voted
  const hasVoted = useMemo(() => {
    if (!isMultiplayer) return false;
    return Object.keys(votes).length > 0;
  }, [isMultiplayer, votes]);
  
  // Handle choice selection
  const handleSelectChoice = useCallback((choiceIndex) => {
    setSelectedChoice(choiceIndex);
    onChoiceSelected?.(choiceIndex);
  }, [onChoiceSelected]);
  
  // Get choice icon based on type
  const getChoiceIcon = useCallback((choice) => {
    switch (choice.type) {
      case 'aggressive': return '⚔️';
      case 'diplomatic': return '🤝';
      case 'stealthy': return '🌙';
      case 'magical': return '✨';
      case 'cautious': return '🛡️';
      case 'bold': return '🔥';
      case 'helpful': return '💚';
      case 'selfish': return '💰';
      default: return '➤';
    }
  }, []);
  
  // Get consequence color
  const getConsequenceColor = useCallback((consequence) => {
    if (consequence.positive) return '#28a745';
    if (consequence.negative) return '#dc3545';
    if (consequence.neutral) return '#888';
    return '#4a90d9';
  }, []);
  
  if (!scene || choices.length === 0) {
    return null;
  }
  
  return (
    <div 
      className={`quest-choice ${isRotated ? 'rotated' : ''}`}
      style={{
        '--faction-color': factionColor,
        '--faction-glow': `${factionColor}66`
      }}
    >
      {/* Choice Header */}
      <div className="qc-header">
        <span className="qc-icon">🔀</span>
        <h3 className="qc-title">{scene.title || 'Choose Your Path'}</h3>
      </div>
      
      {/* Narrative */}
      {scene.narrative && (
        <div className="qc-narrative">
          <p className="qc-narrative-text">{scene.narrative}</p>
        </div>
      )}
      
      {/* Choices List */}
      <div className="qc-choices-container">
        {choices.map((choice, idx) => (
          <div
            key={idx}
            className={`qc-choice-card ${selectedChoice === idx ? 'selected' : ''} ${hoveredChoice === idx ? 'hovered' : ''}`}
            onClick={() => handleSelectChoice(idx)}
            onMouseEnter={() => setHoveredChoice(idx)}
            onMouseLeave={() => setHoveredChoice(null)}
          >
            {/* Choice Header */}
            <div className="qc-choice-header">
              <span className="qc-choice-icon">{getChoiceIcon(choice)}</span>
              <span className="qc-choice-label">{choice.label}</span>
              {isMultiplayer && voteCounts[idx] > 0 && (
                <span className="qc-vote-count">{voteCounts[idx]} vote{voteCounts[idx] !== 1 ? 's' : ''}</span>
              )}
            </div>
            
            {/* Choice Description */}
            <p className="qc-choice-description">{choice.description}</p>
            
            {/* Consequences Preview (if any) */}
            {choice.consequences && (
              <div className="qc-consequences">
                {choice.consequences.map((consequence, cIdx) => (
                  <span 
                    key={cIdx}
                    className="qc-consequence-tag"
                    style={{ color: getConsequenceColor(consequence) }}
                  >
                    {consequence.icon || '•'} {consequence.text}
                  </span>
                ))}
              </div>
            )}
            
            {/* Requirements (if any) */}
            {choice.requirements && (
              <div className="qc-requirements">
                {choice.requirements.map((req, rIdx) => {
                  const canMeet = partyMembers?.some(m => {
                    if (req.class) return m.class?.toLowerCase().includes(req.class.toLowerCase());
                    if (req.skill) return m.skillProficiencies?.includes(req.skill);
                    return true;
                  });
                  
                  return (
                    <span 
                      key={rIdx}
                      className={`qc-requirement ${canMeet ? 'met' : 'unmet'}`}
                    >
                      {canMeet ? '✓' : '✗'} {req.text}
                    </span>
                  );
                })}
              </div>
            )}
            
            {/* Selection indicator */}
            {selectedChoice === idx && (
              <div className="qc-selected-indicator">
                <span className="qc-selected-check">✓</span>
                <span className="qc-selected-text">Selected</span>
              </div>
            )}
          </div>
        ))}
      </div>
      
      {/* Multiplayer Voting Status */}
      {isMultiplayer && (
        <div className="qc-voting-status">
          <div className="qc-voters-list">
            {partyMembers?.map((member) => {
              const memberVote = votes[member.id];
              return (
                <div 
                  key={member.id}
                  className={`qc-voter ${memberVote !== undefined ? 'voted' : 'pending'}`}
                >
                  <img 
                    src={member.portrait || '/assets/characterportraits/default_character.webp'}
                    alt={member.name}
                    className="qc-voter-portrait"
                    onError={(e) => {
                      e.target.src = '/assets/characterportraits/default_character.webp';
                    }}
                  />
                  <span className="qc-voter-status">
                    {memberVote !== undefined ? '✓' : '...'}
                  </span>
                </div>
              );
            })}
          </div>
          <span className="qc-voting-label">
            Waiting for all votes...
          </span>
        </div>
      )}
      
      {/* Confirm Button (single player only) */}
      {!isMultiplayer && selectedChoice !== null && (
        <div className="qc-confirm-section">
          <button 
            className="qc-confirm-button"
            onClick={() => onChoiceSelected?.(selectedChoice, true)}
          >
            Confirm Choice
          </button>
        </div>
      )}
    </div>
  );
});

QuestChoice.displayName = 'QuestChoice';

export default QuestChoice;
