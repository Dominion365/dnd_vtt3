/**
 * QuestResolution.jsx - Quest End Screen for Faction Quests
 * 
 * This component displays the quest completion screen:
 * - Success tier (Great/Good/Poor)
 * - Rewards earned
 * - Reputation changes
 * - Party performance summary
 */

import React, { memo, useMemo, useCallback } from 'react';
import { getClassProfile } from '../QuestTypes';
import './QuestResolution.css';

const QuestResolution = memo(({
  quest,
  questResult,
  partyMembers,
  rewards,
  onComplete,
  isRotated = false
}) => {
  // Calculate success tier
  const successTier = useMemo(() => {
    const points = questResult?.successPoints || 0;
    if (points >= 8) return { tier: 'great', label: 'Great Success!', icon: '🏆', color: '#ffd700' };
    if (points >= 5) return { tier: 'good', label: 'Good Outcome', icon: '✓', color: '#28a745' };
    return { tier: 'poor', label: 'Poor Result', icon: '⚠', color: '#888888' };
  }, [questResult?.successPoints]);
  
  // Get party performance stats
  const partyStats = useMemo(() => {
    if (!questResult?.challengeResults || !partyMembers) return [];
    
    return partyMembers.map(member => {
      const memberResults = Object.values(questResult.challengeResults)
        .filter(r => r.characterId === member.id);
      
      const successes = memberResults.filter(r => r.success).length;
      const failures = memberResults.filter(r => !r.success).length;
      const criticals = memberResults.filter(r => r.roll === 20).length;
      
      return {
        ...member,
        successes,
        failures,
        criticals,
        total: successes + failures,
        classProfile: getClassProfile(member.class)
      };
    });
  }, [questResult?.challengeResults, partyMembers]);
  
  // Format reward display
  const formatReward = useCallback((reward) => {
    switch (reward.type) {
      case 'gold': return `${reward.amount} Gold`;
      case 'reputation': return `${reward.amount > 0 ? '+' : ''}${reward.amount} ${reward.faction} Reputation`;
      case 'item': return reward.item?.name || 'Mystery Item';
      case 'experience': return `${reward.amount} XP`;
      default: return reward.description || 'Reward';
    }
  }, []);
  
  // Get reward icon
  const getRewardIcon = useCallback((reward) => {
    switch (reward.type) {
      case 'gold': return '💰';
      case 'reputation': return '⭐';
      case 'item': return '🎁';
      case 'experience': return '📈';
      default: return '🎯';
    }
  }, []);
  
  if (!quest || !questResult) {
    return null;
  }
  
  return (
    <div 
      className={`quest-resolution ${isRotated ? 'rotated' : ''}`}
      style={{
        '--faction-color': quest.factionColor || '#9b59b6',
        '--faction-glow': quest.factionGlow || 'rgba(155, 89, 182, 0.4)',
        '--success-color': successTier.color
      }}
    >
      {/* Header */}
      <div className="qr-header">
        <span className="qr-quest-icon">{quest.factionIcon || '🏛️'}</span>
        <h2 className="qr-quest-title">{quest.metadata?.name || 'Quest Complete'}</h2>
      </div>
      
      {/* Success Banner */}
      <div className={`qr-success-banner ${successTier.tier}`}>
        <span className="qr-success-icon">{successTier.icon}</span>
        <h3 className="qr-success-label">{successTier.label}</h3>
        <div className="qr-success-stars">
          {[...Array(10)].map((_, idx) => (
            <span 
              key={idx}
              className={`qr-star ${idx < questResult.successPoints ? 'filled' : 'empty'}`}
            >
              ★
            </span>
          ))}
        </div>
        <span className="qr-success-count">{questResult.successPoints}/10 Successes</span>
      </div>
      
      {/* Resolution Narrative */}
      {questResult.narrative && (
        <div className="qr-narrative">
          <p className="qr-narrative-text">{questResult.narrative}</p>
        </div>
      )}
      
      {/* Rewards Section */}
      {rewards && rewards.length > 0 && (
        <div className="qr-rewards-section">
          <div className="qr-section-header">
            <span className="qr-section-icon">🎁</span>
            <h4 className="qr-section-title">Rewards</h4>
          </div>
          <div className="qr-rewards-grid">
            {rewards.map((reward, idx) => (
              <div key={idx} className="qr-reward-card">
                <span className="qr-reward-icon">{getRewardIcon(reward)}</span>
                <span className="qr-reward-text">{formatReward(reward)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Party Performance */}
      <div className="qr-performance-section">
        <div className="qr-section-header">
          <span className="qr-section-icon">👥</span>
          <h4 className="qr-section-title">Party Performance</h4>
        </div>
        <div className="qr-performance-grid">
          {partyStats.map((member) => (
            <div key={member.id} className="qr-member-card">
              <div className="qr-member-portrait-container">
                <img 
                  src={member.portrait || '/assets/characterportraits/default_character.webp'}
                  alt={member.name}
                  className="qr-member-portrait"
                  onError={(e) => {
                    e.target.src = '/assets/characterportraits/default_character.webp';
                  }}
                />
                <span className="qr-member-class-icon">{member.classProfile?.icon || '⚔️'}</span>
              </div>
              <div className="qr-member-info">
                <span className="qr-member-name">{member.name}</span>
                <span className="qr-member-class">{member.classProfile?.name || member.class}</span>
              </div>
              <div className="qr-member-stats">
                <span className="qr-stat success">
                  <span className="qr-stat-icon">✓</span>
                  <span className="qr-stat-value">{member.successes}</span>
                </span>
                <span className="qr-stat failure">
                  <span className="qr-stat-icon">✗</span>
                  <span className="qr-stat-value">{member.failures}</span>
                </span>
                {member.criticals > 0 && (
                  <span className="qr-stat critical">
                    <span className="qr-stat-icon">★</span>
                    <span className="qr-stat-value">{member.criticals}</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Consequence Summary (if any) */}
      {questResult.consequences && questResult.consequences.length > 0 && (
        <div className="qr-consequences-section">
          <div className="qr-section-header">
            <span className="qr-section-icon">📜</span>
            <h4 className="qr-section-title">Consequences</h4>
          </div>
          <div className="qr-consequences-list">
            {questResult.consequences.map((consequence, idx) => (
              <div 
                key={idx} 
                className={`qr-consequence ${consequence.positive ? 'positive' : consequence.negative ? 'negative' : 'neutral'}`}
              >
                <span className="qr-consequence-icon">
                  {consequence.positive ? '✓' : consequence.negative ? '✗' : '•'}
                </span>
                <span className="qr-consequence-text">{consequence.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Complete Button */}
      <div className="qr-actions">
        <button 
          className="qr-complete-button"
          onClick={onComplete}
        >
          Complete Quest
        </button>
      </div>
    </div>
  );
});

QuestResolution.displayName = 'QuestResolution';

export default QuestResolution;
