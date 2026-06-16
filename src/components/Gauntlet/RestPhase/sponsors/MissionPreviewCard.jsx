/**
 * MissionPreviewCard.jsx - Mission Card with Standing Preview
 * 
 * Displays a mission with:
 * - Mission name and description
 * - Difficulty badge
 * - Standing gain on success
 * - Standing loss on failure
 * - Reward preview
 * - Tier indicator (for tier 2 missions)
 */

import React, { memo } from 'react';
import { getDifficultyColor, getDifficultyLabel } from './SponsorMissionData';
import './MissionPreviewCard.css';

const MissionPreviewCard = memo(({ 
  mission, 
  isSelected = false, 
  onClick,
  factionColor = '#9b59b6',
  disabled = false,
  compact = false
}) => {
  if (!mission) return null;
  
  const difficultyColor = getDifficultyColor(mission.difficulty);
  const difficultyLabel = getDifficultyLabel(mission.difficulty);
  const isTier2 = mission.tier === 2;
  const isGroupMission = mission.isGroupMission;
  
  const handleClick = () => {
    if (!disabled && onClick) {
      onClick(mission);
    }
  };
  
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };
  
  // Format rewards for display
  const formatRewards = () => {
    const rewards = mission.rewards || {};
    const parts = [];
    
    if (rewards.gold) {
      parts.push({ icon: '💰', value: `${rewards.gold} gp`, type: 'gold' });
    }
    if (rewards.crowdFavor) {
      parts.push({ icon: '🎭', value: `${rewards.crowdFavor}`, type: 'favor' });
    }
    if (rewards.item) {
      parts.push({ icon: '🎁', value: 'Item', type: 'item' });
    }
    if (rewards.partyItem) {
      parts.push({ icon: '📦', value: 'Party Item', type: 'partyItem' });
    }
    
    return parts;
  };
  
  const rewards = formatRewards();
  
  return (
    <div 
      className={`mission-preview-card ${isSelected ? 'selected' : ''} ${disabled ? 'disabled' : ''} ${isTier2 ? 'tier-2' : ''} ${isGroupMission ? 'group-mission' : ''} ${compact ? 'compact' : ''}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={disabled ? -1 : 0}
      style={{ 
        '--faction-color': factionColor,
        '--difficulty-color': difficultyColor
      }}
    >
      {/* Tier Badge */}
      {isTier2 && (
        <div className="tier-badge tier-2-badge">
          <span className="tier-icon">⭐</span>
          <span className="tier-label">Elite</span>
        </div>
      )}
      
      {isGroupMission && (
        <div className="tier-badge group-badge">
          <span className="tier-icon">👥</span>
          <span className="tier-label">Party</span>
        </div>
      )}
      
      {/* Mission Header */}
      <div className="mission-header">
        <h4 className="mission-name">{mission.name}</h4>
        <span 
          className="difficulty-badge"
          style={{ color: difficultyColor, borderColor: difficultyColor }}
        >
          {difficultyLabel}
        </span>
      </div>
      
      {/* Description */}
      <p className="mission-description">{mission.description}</p>
      
      {/* Standing Preview */}
      <div className="standing-preview">
        <div className="standing-gain">
          <span className="standing-icon success">✓</span>
          <span className="standing-label">Success:</span>
          <span className="standing-value positive">+{mission.standingGain}</span>
        </div>
        <div className="standing-loss">
          <span className="standing-icon failure">✗</span>
          <span className="standing-label">Failure:</span>
          <span className="standing-value negative">-{mission.standingLoss}</span>
        </div>
      </div>
      
      {/* Rewards */}
      {rewards.length > 0 && (
        <div className="mission-rewards">
          <span className="rewards-label">Rewards:</span>
          <div className="rewards-list">
            {rewards.map((reward, index) => (
              <span key={index} className={`reward-item ${reward.type}`}>
                <span className="reward-icon">{reward.icon}</span>
                <span className="reward-value">{reward.value}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      
      {/* Selection Indicator */}
      {isSelected && (
        <div className="selection-indicator">
          <span className="check-icon">✓</span>
          <span className="selection-text">Selected</span>
        </div>
      )}
      
      {/* Faction-Specific Indicator */}
      {mission.factionOnly && (
        <div className="faction-exclusive-badge">
          <span className="exclusive-icon">★</span>
          <span className="exclusive-text">Faction Exclusive</span>
        </div>
      )}
    </div>
  );
});

MissionPreviewCard.displayName = 'MissionPreviewCard';

export default MissionPreviewCard;
