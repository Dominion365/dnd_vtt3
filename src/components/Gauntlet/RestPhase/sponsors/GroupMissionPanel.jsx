/**
 * GroupMissionPanel.jsx - Party Mission Voting System
 * 
 * Allows the party to vote on group missions from sponsors.
 * Features:
 * - All 4 players can vote yes/no
 * - Equal votes = highest standing player decides
 * - Shows mission details and party rewards
 */

import React, { useState, memo, useCallback, useMemo } from 'react';
import { FACTION_DATA, getStandingLabel, getStandingColor } from './SponsorDialogueData';
import SponsorIcon from './SponsorIcon';
import { getGroupMission, getDifficultyColor, getDifficultyLabel } from './SponsorMissionData';
import './GroupMissionPanel.css';

const VoteCard = memo(({ 
  character, 
  vote, // 'yes' | 'no' | null
  isCurrentPlayer,
  onVote 
}) => {
  return (
    <div className={`vote-card ${vote ? `voted-${vote}` : ''} ${isCurrentPlayer ? 'current-player' : ''}`}>
      <div className="vote-portrait">
        <img 
          src={character?.images?.token || character?.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
          alt={character?.name}
          onError={(e) => {
            e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
          }}
        />
      </div>
      <span className="vote-name">{character?.name || 'Unknown'}</span>
      
      {vote ? (
        <div className={`vote-indicator ${vote}`}>
          <span className="vote-icon">{vote === 'yes' ? '✓' : '✗'}</span>
          <span className="vote-text">{vote === 'yes' ? 'Accept' : 'Decline'}</span>
        </div>
      ) : isCurrentPlayer ? (
        <div className="vote-buttons">
          <button 
            className="vote-btn yes"
            onClick={() => onVote('yes')}
          >
            ✓ Yes
          </button>
          <button 
            className="vote-btn no"
            onClick={() => onVote('no')}
          >
            ✗ No
          </button>
        </div>
      ) : (
        <div className="vote-pending">
          <span className="pending-icon">⏳</span>
          <span className="pending-text">Waiting...</span>
        </div>
      )}
    </div>
  );
});

VoteCard.displayName = 'VoteCard';

const GroupMissionPanel = memo(({ 
  factionId,
  characters = [], // All party characters
  currentCharacterId,
  factionStandings = {},
  votes = {}, // { [characterId]: 'yes' | 'no' }
  onVote,
  onAcceptGroupMission,
  onDeclineGroupMission,
  onClose
}) => {
  const faction = FACTION_DATA[factionId];
  const groupMission = useMemo(() => getGroupMission(factionId), [factionId]);
  
  if (!faction || !groupMission) {
    return (
      <div className="group-mission-panel">
        <div className="no-mission">
          <span className="no-mission-icon">📜</span>
          <p>No group mission available from this faction.</p>
          <button className="close-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }
  
  const difficultyColor = getDifficultyColor(groupMission.difficulty);
  const difficultyLabel = getDifficultyLabel(groupMission.difficulty);
  
  // Calculate vote results
  const voteResults = useMemo(() => {
    const yesVotes = [];
    const noVotes = [];
    const pendingVotes = [];
    
    characters.forEach(char => {
      const vote = votes[char.id];
      if (vote === 'yes') {
        yesVotes.push(char.id);
      } else if (vote === 'no') {
        noVotes.push(char.id);
      } else {
        pendingVotes.push(char.id);
      }
    });
    
    return { yesVotes, noVotes, pendingVotes };
  }, [characters, votes]);
  
  const allVotesIn = voteResults.pendingVotes.length === 0;
  
  // Determine outcome
  const outcome = useMemo(() => {
    if (!allVotesIn) return null;
    
    const yesCount = voteResults.yesVotes.length;
    const noCount = voteResults.noVotes.length;
    
    if (yesCount > noCount) return 'accepted';
    if (noCount > yesCount) return 'declined';
    
    // Tie - highest standing decides
    let highestStanding = -Infinity;
    let decidingCharacterId = null;
    let decidingVote = null;
    
    characters.forEach(char => {
      const standing = factionStandings[factionId] || 0;
      if (standing > highestStanding) {
        highestStanding = standing;
        decidingCharacterId = char.id;
        decidingVote = votes[char.id];
      }
    });
    
    return decidingVote === 'yes' ? 'accepted' : 'declined';
  }, [allVotesIn, voteResults, characters, factionStandings, factionId, votes]);
  
  const handleVote = useCallback((vote) => {
    if (onVote && currentCharacterId) {
      onVote(currentCharacterId, vote);
    }
  }, [onVote, currentCharacterId]);
  
  const handleConfirmOutcome = useCallback(() => {
    if (outcome === 'accepted') {
      onAcceptGroupMission?.(groupMission);
    } else {
      onDeclineGroupMission?.();
    }
  }, [outcome, groupMission, onAcceptGroupMission, onDeclineGroupMission]);
  
  // Format rewards
  const formatRewards = () => {
    const rewards = groupMission.rewards || {};
    const parts = [];
    
    if (rewards.gold) {
      parts.push({ icon: '💰', label: 'Gold', value: `${rewards.gold} gp` });
    }
    if (rewards.partyItem) {
      parts.push({ icon: '📦', label: 'Party Item', value: rewards.partyItem });
    }
    parts.push({ 
      icon: '⬆️', 
      label: 'Standing (Success)', 
      value: `+${groupMission.standingGain}`,
      type: 'positive'
    });
    parts.push({ 
      icon: '⬇️', 
      label: 'Standing (Failure)', 
      value: `-${groupMission.standingLoss}`,
      type: 'negative'
    });
    
    return parts;
  };
  
  const rewards = formatRewards();
  
  return (
    <div 
      className="group-mission-panel"
      style={{
        '--faction-color': faction.colors.primary,
        '--faction-secondary': faction.colors.secondary,
        '--faction-glow': faction.colors.glow
      }}
    >
      <div className="group-mission-header">
        <div className="header-title">
          <span className="header-icon">👥</span>
          <h2>Party Mission</h2>
        </div>
        <div className="faction-badge">
          <SponsorIcon faction={faction} className="faction-icon" />
          <span className="faction-name">{faction.shortName}</span>
        </div>
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>
      
      <div className="group-mission-content">
        {/* Mission Details */}
        <div className="mission-details">
          <div className="mission-card">
            <div className="mission-header">
              <h3 className="mission-name">{groupMission.name}</h3>
              <span 
                className="difficulty-badge"
                style={{ color: difficultyColor, borderColor: difficultyColor }}
              >
                {difficultyLabel}
              </span>
            </div>
            <p className="mission-description">{groupMission.description}</p>
            
            <div className="mission-rewards">
              <h4 className="rewards-title">Rewards & Consequences</h4>
              <div className="rewards-grid">
                {rewards.map((reward, index) => (
                  <div key={index} className={`reward-item ${reward.type || ''}`}>
                    <span className="reward-icon">{reward.icon}</span>
                    <span className="reward-label">{reward.label}:</span>
                    <span className="reward-value">{reward.value}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="party-note">
              <span className="note-icon">ℹ️</span>
              <span className="note-text">
                This mission affects the entire party. Standing changes apply to all members.
              </span>
            </div>
          </div>
        </div>
        
        {/* Voting Section */}
        <div className="voting-section">
          <h3 className="voting-title">Party Vote</h3>
          <p className="voting-subtitle">
            {allVotesIn 
              ? 'All votes are in!' 
              : `Waiting for ${voteResults.pendingVotes.length} vote${voteResults.pendingVotes.length > 1 ? 's' : ''}...`
            }
          </p>
          
          <div className="votes-grid">
            {characters.map(char => (
              <VoteCard
                key={char.id}
                character={char}
                vote={votes[char.id]}
                isCurrentPlayer={char.id === currentCharacterId}
                onVote={handleVote}
              />
            ))}
          </div>
          
          {/* Vote Count */}
          <div className="vote-count">
            <div className="count-item yes">
              <span className="count-icon">✓</span>
              <span className="count-value">{voteResults.yesVotes.length}</span>
              <span className="count-label">Accept</span>
            </div>
            <div className="count-item no">
              <span className="count-icon">✗</span>
              <span className="count-value">{voteResults.noVotes.length}</span>
              <span className="count-label">Decline</span>
            </div>
          </div>
          
          {/* Tie Breaker Notice */}
          {allVotesIn && voteResults.yesVotes.length === voteResults.noVotes.length && (
            <div className="tiebreaker-notice">
              <span className="tiebreaker-icon">⚖️</span>
              <span className="tiebreaker-text">
                Tie! Player with highest {faction.shortName} standing decides.
              </span>
            </div>
          )}
        </div>
      </div>
      
      {/* Footer with outcome */}
      <div className="group-mission-footer">
        {outcome ? (
          <div className={`outcome-display ${outcome}`}>
            <div className="outcome-info">
              <span className="outcome-icon">
                {outcome === 'accepted' ? '✓' : '✗'}
              </span>
              <span className="outcome-text">
                Mission {outcome === 'accepted' ? 'Accepted' : 'Declined'}!
              </span>
            </div>
            <button 
              className={`confirm-btn ${outcome}`}
              onClick={handleConfirmOutcome}
            >
              {outcome === 'accepted' ? 'Begin Mission' : 'Close'}
            </button>
          </div>
        ) : (
          <div className="waiting-display">
            <span className="waiting-text">
              Vote to accept or decline this party mission
            </span>
          </div>
        )}
      </div>
    </div>
  );
});

GroupMissionPanel.displayName = 'GroupMissionPanel';

export default GroupMissionPanel;
