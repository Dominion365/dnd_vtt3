/**
 * PersonalMissionProgressPopup.jsx
 * Shows detailed mission progress when long-pressing on mission badge in HUD
 */

import React from 'react';
import { useGame } from '../../../context/GameContext/GameProvider';
import {
  getDifficultyColor,
  getDifficultyLabel,
  getTokenColorHex,
  formatPersonalMissionProgress,
  isPersonalMissionComplete,
  FACTION_IDS
} from '../../Gauntlet/RestPhase/sponsors/PersonalMissionData';
import './PersonalMissionProgressPopup.css';

// Faction display info
const FACTION_INFO = {
  [FACTION_IDS.HOUSE_XILRAEN]: { name: 'House Xil\'raen', color: '#9c27b0', icon: '🎭' },
  [FACTION_IDS.HOUSE_ZAUVIRR]: { name: 'House Zauvirr', color: '#3f51b5', icon: '⚔️' },
  [FACTION_IDS.EMBERBRAND_LEGION]: { name: 'Emberbrand Legion', color: '#f44336', icon: '🔥' },
  [FACTION_IDS.VEINS_OF_STONE]: { name: 'Veins of Stone', color: '#795548', icon: '🪨' },
  [FACTION_IDS.OBSIDIAN_CHOIR]: { name: 'Obsidian Choir', color: '#424242', icon: '🎵' },
  [FACTION_IDS.CRYSTAL_COURT]: { name: 'Crystal Court', color: '#00bcd4', icon: '💎' },
  [FACTION_IDS.DEEP_BLOOM]: { name: 'Deep Bloom', color: '#4caf50', icon: '🌿' },
  [FACTION_IDS.GLOOMFORGED_SYNDICATE]: { name: 'Gloomforged Syndicate', color: '#37474f', icon: '🗡️' }
};

const PersonalMissionProgressPopup = ({ 
  characterId,
  onClose,
  onCancel,
  position = { x: 0, y: 0 }
}) => {
  const { state, dispatch } = useGame();
  
  // Get mission data for this character
  const missionData = state.gauntletState?.missionState?.personalMissions?.[characterId];
  
  if (!missionData || !missionData.isNewPersonalMission) {
    return null;
  }
  
  const mission = missionData.missionData;
  const progress = missionData.progress;
  const isLocked = missionData.lockedIn;
  const isComplete = missionData.status === 'completed' || isPersonalMissionComplete(mission, progress);
  const isFailed = missionData.status === 'failed';
  const progressText = formatPersonalMissionProgress(mission, progress);
  
  // Calculate progress percentage for bar
  const getProgressPercentage = () => {
    if (isComplete) return 100;
    if (!mission?.trigger?.target) return 0;
    
    const target = mission.trigger.target;
    const current = progress.current || 0;
    
    if (typeof target === 'boolean') {
      return progress.completed ? 100 : 0;
    }
    
    if (typeof target === 'number') {
      return Math.min(100, (current / target) * 100);
    }
    
    return 0;
  };
  
  // Handle cancel during combat
  const handleCancel = () => {
    if (isLocked) {
      // During combat - apply penalty
      dispatch({
        type: 'CANCEL_PERSONAL_MISSION_DURING_COMBAT',
        payload: { characterId }
      });
    } else {
      // Before combat - no penalty
      dispatch({
        type: 'CANCEL_PERSONAL_MISSION',
        payload: { characterId, applyPenalty: false }
      });
    }
    
    if (onCancel) onCancel();
    if (onClose) onClose();
  };
  
  const difficultyColor = getDifficultyColor(mission.difficulty);
  const progressPercent = getProgressPercentage();
  
  return (
    <div 
      className="personal-mission-progress-popup"
      style={{
        '--popup-x': `${position.x}px`,
        '--popup-y': `${position.y}px`,
        '--difficulty-color': difficultyColor
      }}
    >
      <div className="popup-header">
        <span className="mission-icon">{mission.icon}</span>
        <span className="mission-name">{mission.name}</span>
        <span className="mission-difficulty">{getDifficultyLabel(mission.difficulty)}</span>
        <button className="close-popup-btn" onClick={onClose}>✕</button>
      </div>
      
      <div className="popup-body">
        <p className="mission-description">{mission.description}</p>
        
        {/* Progress Section */}
        <div className="progress-section">
          <div className="progress-header">
            <span className="progress-label">Progress</span>
            <span className={`progress-value ${isComplete ? 'complete' : ''}`}>
              {progressText}
            </span>
          </div>
          <div className="progress-bar-container">
            <div 
              className={`progress-bar-fill ${isComplete ? 'complete' : ''}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
        
        {/* Tracking Details */}
        {progress.tracking && Object.keys(progress.tracking).length > 0 && (
          <div className="tracking-details">
            <span className="tracking-title">Tracking:</span>
            <div className="tracking-items">
              {Object.entries(progress.tracking).map(([key, value]) => (
                <div key={key} className="tracking-item">
                  <span className="tracking-key">{formatTrackingKey(key)}:</span>
                  <span className="tracking-value">{formatTrackingValue(value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Rewards Preview */}
        <div className="rewards-section">
          <span className="rewards-title">Rewards:</span>
          <div className="rewards-grid">
            <div className="reward-item">
              <span className="reward-icon">🏟️</span>
              <span className="reward-amount">+{mission.rewards.crowdFavor}</span>
            </div>
            <div className="reward-item">
              <span className="reward-icon">💰</span>
              <span className="reward-amount">+{mission.rewards.gold}</span>
            </div>
            {mission.rewards.tokens && (
              <div className="reward-item tokens">
                <span className="reward-icon">🎲</span>
                <span className="reward-amount">{mission.rewards.tokens.die}</span>
                <span 
                  className="token-color-dot"
                  style={{ backgroundColor: getTokenColorHex(mission.rewards.tokens.color) }}
                />
              </div>
            )}
          </div>
          
          {/* Faction Standings */}
          <div className="faction-standings">
            {mission.rewards.factionStanding?.primary && (
              <FactionBadge 
                factionId={mission.rewards.factionStanding.primary.faction}
                amount={mission.rewards.factionStanding.primary.amount}
              />
            )}
            {mission.rewards.factionStanding?.secondary && (
              <FactionBadge 
                factionId={mission.rewards.factionStanding.secondary.faction}
                amount={mission.rewards.factionStanding.secondary.amount}
              />
            )}
          </div>
        </div>
        
        {/* Status */}
        <div className={`status-section ${missionData.status}`}>
          {isLocked && !isComplete && (
            <div className="status-locked">
              🔒 Mission Locked - In Combat
            </div>
          )}
          {isComplete && (
            <div className="status-complete">
              ✅ Mission Complete!
            </div>
          )}
          {isComplete && missionData.rewardSummary && (
            <div className="status-complete mission-resolution-detail">
              Rewards granted: {missionData.rewardSummary.crowdFavor || 0} favor, {missionData.rewardSummary.gold || 0} gp
              {missionData.rewardSummary.tokens?.amount
                ? `, ${missionData.rewardSummary.tokens.amount} ${missionData.rewardSummary.tokens.color} token${missionData.rewardSummary.tokens.amount === 1 ? '' : 's'}`
                : ''}
            </div>
          )}
          {isFailed && (
            <div className="status-failed">
              Mission Failed
              <span className="mission-resolution-detail">
                {missionData.failureReason || 'The objective was not completed before combat ended.'}
              </span>
            </div>
          )}
          {!isLocked && missionData.status === 'active' && (
            <div className="status-active">
              📋 Active - Complete in next combat
            </div>
          )}
        </div>
        
        {/* Cancel Button */}
        {missionData.status === 'active' && !isComplete && (
          <div className="cancel-section">
            <button 
              className={`cancel-mission-btn ${isLocked ? 'with-penalty' : ''}`}
              onClick={handleCancel}
            >
              {isLocked 
                ? `Cancel Mission (${mission.penalties.crowdFavor} 🏟️)` 
                : 'Cancel Mission (No Penalty)'
              }
            </button>
            {isLocked && (
              <span className="penalty-warning">
                ⚠️ Canceling during combat incurs penalties
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Faction Badge sub-component
const FactionBadge = ({ factionId, amount }) => {
  const factionInfo = FACTION_INFO[factionId];
  if (!factionInfo) return null;
  
  return (
    <div 
      className="faction-badge-mini"
      style={{ backgroundColor: factionInfo.color }}
      title={factionInfo.name}
    >
      <span className="faction-icon">{factionInfo.icon}</span>
      <span className="faction-amount">+{amount}</span>
    </div>
  );
};

// Helper to format tracking key names
const formatTrackingKey = (key) => {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
};

// Helper to format tracking values
const formatTrackingValue = (value) => {
  if (typeof value === 'boolean') {
    return value ? '✓' : '✗';
  }
  if (typeof value === 'number') {
    return value.toString();
  }
  if (value === null || value === undefined) {
    return '-';
  }
  return String(value);
};

export default PersonalMissionProgressPopup;
