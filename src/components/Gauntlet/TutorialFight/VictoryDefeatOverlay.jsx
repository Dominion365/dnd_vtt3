/**
 * VictoryDefeatOverlay.jsx
 * Full-screen overlay for victory and defeat screens in Gauntlet mode
 */

import React, { useState, useEffect, useCallback } from 'react';
import CombatStatsRoll from '../VictoryStats/CombatStatsRoll';
import './VictoryDefeatOverlay.css';

const VICTORY_IMAGES = [
  '/assets/campaign/gauntlet/story/webp/gauntlet_victory_1.webp',
  '/assets/campaign/gauntlet/story/webp/gauntlet_victory_2.webp'
];

const DEFEAT_IMAGE = '/assets/campaign/gauntlet/story/webp/gauntlet_defeat_1.webp';

const VICTORY_MESSAGES = [
  "You have survived the Culling!",
  "The crowd roars with approval!",
  "Your prowess is unmatched!",
  "The arena yields to your might!"
];

const DEFEAT_MESSAGES = [
  "The arena claims another soul...",
  "Your journey ends here, gladiator.",
  "The Underdark shows no mercy.",
  "Darkness takes you..."
];

const VictoryDefeatOverlay = ({ 
  type, // 'victory' or 'defeat'
  onContinue,
  goldEarned = 0,
  waveNumber = 0,
  enemiesDefeated = 0,
  showStats = true,
  // Combat stats for the rolling display
  combatStats = null,
  characters = [],
  enemies = []
}) => {
  const [visible, setVisible] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showStatsRoll, setShowStatsRoll] = useState(type === 'victory');
  const [statsComplete, setStatsComplete] = useState(false);
  
  // Select random image and message
  const [selectedImage] = useState(() => {
    if (type === 'victory') {
      return VICTORY_IMAGES[Math.floor(Math.random() * VICTORY_IMAGES.length)];
    }
    return DEFEAT_IMAGE;
  });
  
  const [selectedMessage] = useState(() => {
    const messages = type === 'victory' ? VICTORY_MESSAGES : DEFEAT_MESSAGES;
    return messages[Math.floor(Math.random() * messages.length)];
  });
  
  // Fade in animation
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);
  
  // Handle stats roll complete
  const handleStatsComplete = useCallback(() => {
    setStatsComplete(true);
    setShowStatsRoll(false);
  }, []);
  
  const handleContinue = () => {
    setVisible(false);
    setTimeout(() => {
      onContinue?.();
    }, 500);
  };
  
  return (
    <div className={`victory-defeat-overlay ${type} ${visible ? 'visible' : ''}`}>
      {/* Background Image */}
      <div className="vd-background">
        <img 
          src={selectedImage}
          alt={type === 'victory' ? 'Victory' : 'Defeat'}
          className={`vd-background-image ${imageLoaded ? 'loaded' : ''}`}
          onLoad={() => setImageLoaded(true)}
        />
        <div className="vd-overlay-gradient" />
      </div>
      
      {/* Content */}
      <div className={`vd-content ${showStatsRoll ? 'stats-mode' : ''}`}>
        {/* Title */}
        <h1 className={`vd-title ${type}`}>
          {type === 'victory' ? 'VICTORY' : 'DEFEAT'}
        </h1>
        
        {/* Message */}
        <p className="vd-message">{selectedMessage}</p>
        
        {/* Rolling Combat Stats (Victory only) */}
        {type === 'victory' && showStatsRoll && (
          <CombatStatsRoll
            combatStats={combatStats}
            characters={characters}
            enemies={enemies}
            autoPlay={true}
            displayDuration={3000}
            animationDuration={600}
            onComplete={handleStatsComplete}
            maxStats={8}
            useMockData={!combatStats}
          />
        )}
        
        {/* Stats Panel (shown after rolling stats complete or for defeat) */}
        {showStats && (!showStatsRoll || type === 'defeat') && (
          <div className="vd-stats-panel">
            {type === 'victory' ? (
              <>
                <div className="vd-stat">
                  <span className="vd-stat-label">Wave Cleared</span>
                  <span className="vd-stat-value">{waveNumber || 'Tutorial'}</span>
                </div>
                <div className="vd-stat">
                  <span className="vd-stat-label">Enemies Defeated</span>
                  <span className="vd-stat-value">{enemiesDefeated}</span>
                </div>
                <div className="vd-stat gold">
                  <span className="vd-stat-label">Gold Earned</span>
                  <span className="vd-stat-value">{goldEarned} GP</span>
                </div>
              </>
            ) : (
              <>
                <div className="vd-stat">
                  <span className="vd-stat-label">Waves Survived</span>
                  <span className="vd-stat-value">{Math.max(0, waveNumber - 1)}</span>
                </div>
                <div className="vd-stat">
                  <span className="vd-stat-label">Final Stand</span>
                  <span className="vd-stat-value">Wave {waveNumber || 'Tutorial'}</span>
                </div>
              </>
            )}
          </div>
        )}
        
        {/* Continue Button (shown after stats complete) */}
        {(!showStatsRoll || statsComplete || type === 'defeat') && (
          <button 
            className={`vd-continue-btn ${type}`}
            onClick={handleContinue}
          >
            {type === 'victory' ? 'Continue to Hub' : 'Return to Menu'}
          </button>
        )}
        
        {/* Subtitle for defeat */}
        {type === 'defeat' && (
          <p className="vd-subtitle">
            Your legend will be remembered in the annals of the arena.
          </p>
        )}
      </div>
    </div>
  );
};

/**
 * Helper function to check if all players are incapacitated
 * @param {Array|Map} playerCharacters - Player character data
 * @returns {boolean} True if all players are incapacitated
 */
export const checkAllPlayersIncapacitated = (playerCharacters) => {
  if (!playerCharacters) return false;
  
  const incapacitatingConditions = [
    'dead', 'dying', 'unconscious', 'petrified'
  ];
  
  let allIncapacitated = true;
  let playerCount = 0;
  
  const checkPlayer = (pc) => {
    playerCount++;
    const hp = pc.hp ?? pc.hitPoints?.current ?? 0;
    const conditions = pc.conditions || pc.statusEffects || [];
    
    // Check if dead (HP <= 0)
    if (hp <= 0) return true;
    
    // Check for incapacitating conditions
    const hasIncapacitatingCondition = conditions.some(condition => {
      const conditionName = typeof condition === 'string' 
        ? condition.toLowerCase() 
        : (condition.name || condition.id || '').toLowerCase();
      return incapacitatingConditions.some(ic => conditionName.includes(ic));
    });
    
    return hasIncapacitatingCondition;
  };
  
  if (playerCharacters instanceof Map) {
    playerCharacters.forEach(pc => {
      if (!checkPlayer(pc)) {
        allIncapacitated = false;
      }
    });
  } else if (Array.isArray(playerCharacters)) {
    for (const pc of playerCharacters) {
      if (!checkPlayer(pc)) {
        allIncapacitated = false;
        break;
      }
    }
  }
  
  // Only return true if there are players and all are incapacitated
  return playerCount > 0 && allIncapacitated;
};

/**
 * Helper function to check if all enemies are defeated
 * @param {Array} enemies - Enemy array
 * @param {boolean} tutorialOnly - Only check tutorial enemies
 * @returns {boolean} True if all enemies are defeated
 */
export const checkAllEnemiesDefeated = (enemies, tutorialOnly = false) => {
  if (!enemies || enemies.length === 0) return false;
  
  const relevantEnemies = tutorialOnly 
    ? enemies.filter(e => e.isTutorialEnemy)
    : enemies;
  
  if (relevantEnemies.length === 0) return false;
  
  return relevantEnemies.every(e => (e.hp ?? 0) <= 0);
};

export default VictoryDefeatOverlay;
