/**
 * GroupMissionVotePopup.jsx
 * A popup that appears when a player proposes a group mission
 * Allows all players to vote yes/no with a countdown timer
 */

import React, { useState, useEffect, useMemo, memo, useCallback } from 'react';
import { useGame } from '../../../context/GameContext';
import { getMissionById, getDifficultyColor, getDifficultyLabel } from '../../Gauntlet/RestPhase/sponsors/MissionData';
import './GroupMissionVotePopup.css';

/**
 * VoteButton - Styled vote button
 */
const VoteButton = memo(({ type, onClick, disabled, selected }) => {
  return (
    <button 
      className={`vote-btn ${type} ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
      onClick={onClick}
      disabled={disabled}
    >
      {type === 'yes' ? '✓ Accept' : '✗ Reject'}
    </button>
  );
});

VoteButton.displayName = 'VoteButton';

/**
 * VoterAvatar - Shows a player's vote status
 */
const VoterAvatar = memo(({ player, vote }) => {
  return (
    <div 
      className={`voter-avatar ${vote || 'pending'}`}
      title={`${player.name}: ${vote === 'yes' ? 'Accepted' : vote === 'no' ? 'Rejected' : 'Pending'}`}
    >
      <img 
        src={player.token || player.images?.token || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
        alt={player.name}
        onError={(e) => {
          e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
        }}
      />
      <span className={`vote-indicator ${vote || 'pending'}`}>
        {vote === 'yes' ? '✓' : vote === 'no' ? '✗' : '?'}
      </span>
    </div>
  );
});

VoterAvatar.displayName = 'VoterAvatar';

/**
 * CountdownTimer - Shows time remaining for vote
 */
const CountdownTimer = memo(({ expiresAt }) => {
  const [timeLeft, setTimeLeft] = useState(0);
  
  useEffect(() => {
    const updateTime = () => {
      const remaining = Math.max(0, expiresAt - Date.now());
      setTimeLeft(remaining);
    };
    
    updateTime();
    const interval = setInterval(updateTime, 100);
    
    return () => clearInterval(interval);
  }, [expiresAt]);
  
  const seconds = Math.ceil(timeLeft / 1000);
  const progress = (timeLeft / 60000) * 100; // 60 second total
  
  return (
    <div className="countdown-timer">
      <div className="countdown-bar" style={{ width: `${progress}%` }} />
      <span className="countdown-text">
        {seconds > 0 ? `${seconds}s remaining` : 'Vote expired'}
      </span>
    </div>
  );
});

CountdownTimer.displayName = 'CountdownTimer';

/**
 * GroupMissionVotePopup - Main component
 */
const GroupMissionVotePopup = memo(({ characterId, characterName, allPlayers = [] }) => {
  const { state, dispatch } = useGame();
  const [hasVoted, setHasVoted] = useState(false);
  
  // Get pending vote data
  const pendingVote = state.gauntletState?.missionState?.pendingGroupVote;
  
  // Get the mission being voted on
  const mission = useMemo(() => {
    if (!pendingVote?.missionId) return null;
    return getMissionById(pendingVote.missionId);
  }, [pendingVote?.missionId]);
  
  // Get current vote status for this character
  const myVote = pendingVote?.votes?.[characterId];
  
  // Calculate vote counts
  const voteCounts = useMemo(() => {
    if (!pendingVote?.votes) return { yes: 0, no: 0, pending: 0, total: 0 };
    
    const votes = Object.values(pendingVote.votes);
    return {
      yes: votes.filter(v => v === 'yes').length,
      no: votes.filter(v => v === 'no').length,
      pending: votes.filter(v => v === null).length,
      total: votes.length
    };
  }, [pendingVote?.votes]);
  
  // Check if all votes are in
  const allVotesIn = voteCounts.pending === 0;
  
  // Check if vote passed
  const votePassed = voteCounts.yes > voteCounts.total / 2;
  
  // Handle voting
  const handleVote = useCallback((vote) => {
    if (!characterId || myVote) return;
    
    dispatch({
      type: 'VOTE_GROUP_MISSION',
      payload: { characterId, vote }
    });
    setHasVoted(true);
  }, [dispatch, characterId, myVote]);
  
  // Auto-finalize when all votes are in
  useEffect(() => {
    if (allVotesIn && pendingVote) {
      // Give a brief delay so players can see the final vote state
      const timer = setTimeout(() => {
        dispatch({ type: 'FINALIZE_GROUP_MISSION_VOTE' });
      }, 1500);
      
      return () => clearTimeout(timer);
    }
  }, [allVotesIn, pendingVote, dispatch]);
  
  // Auto-finalize when timer expires
  useEffect(() => {
    if (!pendingVote?.expiresAt) return;
    
    const timeUntilExpiry = pendingVote.expiresAt - Date.now();
    if (timeUntilExpiry <= 0) {
      dispatch({ type: 'FINALIZE_GROUP_MISSION_VOTE' });
      return;
    }
    
    const timer = setTimeout(() => {
      dispatch({ type: 'FINALIZE_GROUP_MISSION_VOTE' });
    }, timeUntilExpiry);
    
    return () => clearTimeout(timer);
  }, [pendingVote?.expiresAt, dispatch]);
  
  // Don't render if no pending vote
  if (!pendingVote || !mission) {
    return null;
  }
  
  // Get player data for vote display
  const voters = useMemo(() => {
    if (!pendingVote?.votes) return [];
    
    return Object.keys(pendingVote.votes).map(id => {
      const player = allPlayers.find(p => p.id === id);
      return {
        id,
        name: player?.name || 'Unknown',
        token: player?.images?.token || player?.token,
        vote: pendingVote.votes[id]
      };
    });
  }, [pendingVote?.votes, allPlayers]);
  
  const isProposer = pendingVote.proposerId === characterId;
  
  return (
    <div className="group-vote-popup">
      <div className="vote-popup-content">
        {/* Header */}
        <div className="vote-header">
          <span className="vote-icon">👥</span>
          <h3>Group Mission Vote</h3>
        </div>
        
        {/* Proposer info */}
        <div className="proposer-info">
          <span className="proposer-name">{pendingVote.proposerName}</span>
          <span className="proposer-action">proposes a group mission:</span>
        </div>
        
        {/* Mission details */}
        <div className="vote-mission-card">
          <div className="mission-header">
            <span className="mission-icon">{mission.icon}</span>
            <div className="mission-info">
              <div className="mission-name">{mission.name}</div>
              <div 
                className="mission-difficulty"
                style={{ color: getDifficultyColor(mission.difficulty) }}
              >
                {getDifficultyLabel(mission.difficulty)}
              </div>
            </div>
          </div>
          
          <div className="mission-description">
            {mission.shortDescription || mission.description}
          </div>
          
          <div className="mission-rewards">
            {mission.rewards?.crowdFavorAll && (
              <span className="reward">🏟️ +{mission.rewards.crowdFavorAll} Favor (All)</span>
            )}
            {mission.rewards?.partyGold && (
              <span className="reward">💰 +{mission.rewards.partyGold} Party Gold</span>
            )}
          </div>
        </div>
        
        {/* Countdown timer */}
        <CountdownTimer expiresAt={pendingVote.expiresAt} />
        
        {/* Voters */}
        <div className="voters-row">
          {voters.map(voter => (
            <VoterAvatar 
              key={voter.id}
              player={voter}
              vote={voter.vote}
            />
          ))}
        </div>
        
        {/* Vote counts */}
        <div className="vote-tally">
          <span className="tally-yes">✓ {voteCounts.yes}</span>
          <span className="tally-separator">/</span>
          <span className="tally-no">✗ {voteCounts.no}</span>
          <span className="tally-pending">({voteCounts.pending} pending)</span>
        </div>
        
        {/* Vote result (if complete) */}
        {allVotesIn && (
          <div className={`vote-result ${votePassed ? 'passed' : 'failed'}`}>
            {votePassed ? '✓ Mission Accepted!' : '✗ Mission Rejected'}
          </div>
        )}
        
        {/* Vote buttons (only if not yet voted and vote is ongoing) */}
        {!myVote && !allVotesIn && (
          <div className="vote-buttons">
            <VoteButton 
              type="yes" 
              onClick={() => handleVote('yes')}
              disabled={hasVoted}
              selected={myVote === 'yes'}
            />
            <VoteButton 
              type="no" 
              onClick={() => handleVote('no')}
              disabled={hasVoted}
              selected={myVote === 'no'}
            />
          </div>
        )}
        
        {/* Already voted message */}
        {myVote && !allVotesIn && (
          <div className="voted-message">
            You voted: <span className={myVote}>{myVote === 'yes' ? 'Accept' : 'Reject'}</span>
            <br />
            <span className="waiting">Waiting for other votes...</span>
          </div>
        )}
        
        {/* Proposer note */}
        {isProposer && !myVote && (
          <div className="proposer-note">
            You proposed this mission (auto-accepted)
          </div>
        )}
      </div>
    </div>
  );
});

GroupMissionVotePopup.displayName = 'GroupMissionVotePopup';

export default GroupMissionVotePopup;
