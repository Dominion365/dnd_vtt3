/**
 * FactionStandingsPanel.jsx
 * Displays faction relationships and standings for Gauntlet mode
 * Shows progress bars, standing levels, and faction rewards
 */

import React from 'react';

// Faction standing thresholds
const STANDING_LEVELS = [
  { min: -100, max: -50, name: 'Hostile', color: '#ff4a4a' },
  { min: -50, max: -25, name: 'Unfriendly', color: '#ff8a4a' },
  { min: -25, max: 0, name: 'Wary', color: '#ffaa4a' },
  { min: 0, max: 25, name: 'Neutral', color: '#888888' },
  { min: 25, max: 50, name: 'Friendly', color: '#4aff7a' },
  { min: 50, max: 75, name: 'Favored', color: '#4a9eff' },
  { min: 75, max: 100, name: 'Exalted', color: '#ffd700' }
];

// Sample factions - in production this would come from GauntletContext
const GAUNTLET_FACTIONS = [
  {
    id: 'house-xilraen',
    name: "House Xil'raen",
    icon: '🕷️',
    description: 'The noble house that controls the Gauntlet arena.',
    rewards: ['Exclusive equipment', 'Arena modifiers', 'Story paths']
  },
  {
    id: 'gloomforged-syndicate',
    name: 'Gloomforged Syndicate',
    icon: '⚒️',
    description: 'Duergar merchants and craftsmen dealing in rare goods.',
    rewards: ['Weapon upgrades', 'Discount prices', 'Crafting options']
  },
  {
    id: 'house-zauvirr',
    name: 'House Zauvirr',
    icon: '🗡️',
    description: 'Rival noble house seeking to undermine the Gauntlet.',
    rewards: ['Sabotage options', 'Intel on enemies', 'Secret passages']
  },
  {
    id: 'silent-ones',
    name: 'The Silent Ones',
    icon: '🎭',
    description: 'A mysterious group of spies and assassins.',
    rewards: ['Stealth advantages', 'Poison supplies', 'Escape routes']
  },
  {
    id: 'crowd-collective',
    name: 'The Crowd Collective',
    icon: '🏟️',
    description: 'Representatives of the arena spectators.',
    rewards: ['Crowd bonuses', 'Fan gifts', 'Morale boosts']
  }
];

const FactionStandingsPanel = ({ 
  factionStandings = {}, 
  onViewMissions,
  onClose 
}) => {
  const getStandingLevel = (value) => {
    return STANDING_LEVELS.find(level => value >= level.min && value < level.max) || STANDING_LEVELS[3];
  };

  const getNextThreshold = (value) => {
    const currentLevel = getStandingLevel(value);
    const currentIndex = STANDING_LEVELS.indexOf(currentLevel);
    if (currentIndex < STANDING_LEVELS.length - 1) {
      return STANDING_LEVELS[currentIndex + 1];
    }
    return null;
  };

  const calculateProgress = (value) => {
    const level = getStandingLevel(value);
    const range = level.max - level.min;
    const progress = ((value - level.min) / range) * 100;
    return Math.max(0, Math.min(100, progress));
  };

  return (
    <div className="faction-standings-panel">
      <div className="faction-standings-header">
        <h3 className="faction-standings-title">Faction Standings</h3>
        <p className="faction-standings-subtitle">
          Your reputation with the powers of the Underdark
        </p>
      </div>

      <div className="factions-list">
        {GAUNTLET_FACTIONS.map(faction => {
          const standing = factionStandings[faction.id] || 0;
          const level = getStandingLevel(standing);
          const nextLevel = getNextThreshold(standing);
          const progress = calculateProgress(standing);

          return (
            <div 
              key={faction.id} 
              className={`faction-card ${standing < 0 ? 'negative' : standing > 25 ? 'positive' : ''}`}
            >
              <div className="faction-card-header">
                <div className="faction-icon">{faction.icon}</div>
                <div className="faction-info">
                  <div className="faction-name">{faction.name}</div>
                  <div 
                    className="faction-standing-level"
                    style={{ color: level.color }}
                  >
                    {level.name} ({standing > 0 ? '+' : ''}{standing})
                  </div>
                </div>
              </div>

              <div className="faction-progress-section">
                <div className="faction-progress-bar">
                  <div 
                    className="faction-progress-fill"
                    style={{ 
                      width: `${progress}%`,
                      background: level.color
                    }}
                  />
                  <div 
                    className="faction-progress-marker"
                    style={{ left: `${progress}%` }}
                  />
                </div>
                {nextLevel && (
                  <div className="faction-next-level">
                    Next: {nextLevel.name} at {nextLevel.min}
                  </div>
                )}
              </div>

              <div className="faction-description">
                {faction.description}
              </div>

              <div className="faction-rewards">
                <div className="faction-rewards-title">Rewards:</div>
                <div className="faction-rewards-list">
                  {faction.rewards.map((reward, idx) => (
                    <span key={idx} className="faction-reward-tag">
                      {reward}
                    </span>
                  ))}
                </div>
              </div>

              {standing < 0 && (
                <div className="faction-warning">
                  ⚠️ This faction is hostile toward you
                </div>
              )}
            </div>
          );
        })}
      </div>

      {onViewMissions && (
        <button 
          className="faction-view-missions-btn"
          onClick={onViewMissions}
        >
          View Faction Missions
        </button>
      )}
    </div>
  );
};

export default FactionStandingsPanel;
