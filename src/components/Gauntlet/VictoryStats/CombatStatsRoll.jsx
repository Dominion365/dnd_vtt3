/**
 * CombatStatsRoll.jsx
 * Rolling combat statistics display for the Gauntlet victory screen
 * Shows interesting combat highlights with character tokens and names
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { computeDisplayStats, generateMockStats } from '../../../utils/combatStatsTracker';
import './CombatStatsRoll.css';

/**
 * Individual stat card component
 */
const StatCard = ({ stat, isActive, isExiting, index }) => {
  const { icon, title, entity, valueLabel, flavorText, isNegative, isEnemy, secondaryEntity } = stat;
  
  return (
    <div 
      className={`stat-card ${isActive ? 'active' : ''} ${isExiting ? 'exiting' : ''} ${isNegative ? 'negative' : ''} ${isEnemy ? 'enemy' : ''}`}
      style={{ '--card-index': index }}
    >
      <div className="stat-card-content">
        {/* Token/Portrait */}
        <div className="stat-token-container">
          <div className={`stat-token ${isEnemy ? 'enemy-token' : 'player-token'}`}>
            {entity.portraitPath ? (
              <img 
                src={entity.portraitPath} 
                alt={entity.name}
                className="stat-token-image"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div className="stat-token-fallback" style={{ display: entity.portraitPath ? 'none' : 'flex' }}>
              {entity.name?.charAt(0) || '?'}
            </div>
          </div>
          {/* Ring effect */}
          <div className={`stat-token-ring ${isEnemy ? 'enemy-ring' : 'player-ring'}`} />
        </div>
        
        {/* Secondary Token (for targets like "killed Goblin") */}
        {secondaryEntity && (
          <div className="stat-secondary-token-container">
            <div className="stat-token-connector">→</div>
            <div className={`stat-token secondary-token ${secondaryEntity.isPlayer === false ? 'enemy-token' : 'player-token'}`}>
              {secondaryEntity.portraitPath ? (
                <img 
                  src={secondaryEntity.portraitPath} 
                  alt={secondaryEntity.name}
                  className="stat-token-image"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div className="stat-token-fallback" style={{ display: secondaryEntity.portraitPath ? 'none' : 'flex' }}>
                {secondaryEntity.name?.charAt(0) || '?'}
              </div>
            </div>
            <div className="stat-secondary-name">{secondaryEntity.name}</div>
          </div>
        )}
        
        {/* Stat Info */}
        <div className="stat-info">
          <div className="stat-header">
            <span className="stat-icon">{icon}</span>
            <span className="stat-title">{title}</span>
          </div>
          <div className="stat-entity-name">{entity.name}</div>
          <div className="stat-value">{valueLabel}</div>
          <div className="stat-flavor">{flavorText}</div>
        </div>
      </div>
      
      {/* Decorative elements */}
      <div className="stat-card-glow" />
      <div className="stat-card-border" />
    </div>
  );
};

/**
 * Main rolling stats component
 */
const CombatStatsRoll = ({ 
  combatStats,
  characters = [],
  enemies = [],
  autoPlay = true,
  displayDuration = 3500,
  animationDuration = 800,
  onComplete,
  showControls = false,
  maxStats = 10,
  useMockData = false
}) => {
  // Compute display stats from raw combat data
  const [stats, setStats] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [hasStarted, setHasStarted] = useState(false);
  const [exitingIndex, setExitingIndex] = useState(-1);
  const timerRef = useRef(null);
  const completedRef = useRef(false);
  
  // Initialize stats on mount or when combat data changes
  useEffect(() => {
    let displayStats = [];
    
    if (useMockData || !combatStats) {
      // Generate mock data for testing
      const mockStats = generateMockStats(
        characters.length > 0 ? characters : [
          { id: 'test1', name: 'Thordak the Bold', portraitPath: '/assets/characterportraits/fighter.png' },
          { id: 'test2', name: 'Elara Moonwhisper', portraitPath: '/assets/characterportraits/wizard.png' },
          { id: 'test3', name: 'Brother Marcus', portraitPath: '/assets/characterportraits/cleric.png' }
        ],
        enemies.length > 0 ? enemies : [
          { id: 'enemy1', name: 'Goblin', portraitPath: '/assets/monsters/images/MM/tokens/Goblin.webp', cr: 0.25 },
          { id: 'enemy2', name: 'Hobgoblin', portraitPath: '/assets/monsters/images/MM/tokens/Hobgoblin.webp', cr: 0.5 }
        ]
      );
      displayStats = computeDisplayStats(mockStats, { maxStats });
    } else {
      displayStats = computeDisplayStats(combatStats, { maxStats });
    }
    
    setStats(displayStats);
    console.log('[CombatStatsRoll] Computed display stats:', displayStats.length);
  }, [combatStats, characters, enemies, maxStats, useMockData]);
  
  // Auto-advance logic
  useEffect(() => {
    if (!isPlaying || stats.length === 0 || completedRef.current) return;
    
    // Start the sequence
    if (!hasStarted) {
      setHasStarted(true);
      setCurrentIndex(0);
      return;
    }
    
    // Set up timer for next stat
    timerRef.current = setTimeout(() => {
      if (currentIndex < stats.length - 1) {
        // Trigger exit animation for current card
        setExitingIndex(currentIndex);
        
        // After exit animation, show next card
        setTimeout(() => {
          setExitingIndex(-1);
          setCurrentIndex(prev => prev + 1);
        }, animationDuration);
      } else {
        // Sequence complete
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete?.();
        }
      }
    }, displayDuration);
    
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isPlaying, hasStarted, currentIndex, stats.length, displayDuration, animationDuration, onComplete]);
  
  // Manual navigation
  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  }, [currentIndex]);
  
  const handleNext = useCallback(() => {
    if (currentIndex < stats.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onComplete?.();
    }
  }, [currentIndex, stats.length, onComplete]);
  
  const handleTogglePlay = useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);
  
  // Skip to end
  const handleSkip = useCallback(() => {
    completedRef.current = true;
    onComplete?.();
  }, [onComplete]);
  
  // Don't render if no stats
  if (stats.length === 0) {
    return null;
  }
  
  return (
    <div className="combat-stats-roll">
      {/* Background decoration */}
      <div className="stats-roll-background">
        <div className="stats-roll-vignette" />
        <div className="stats-roll-particles" />
      </div>
      
      {/* Stats display area */}
      <div className="stats-roll-container">
        {/* Header */}
        <div className="stats-roll-header">
          <div className="stats-roll-title">⚔️ COMBAT HIGHLIGHTS ⚔️</div>
          <div className="stats-roll-progress">
            {currentIndex + 1} / {stats.length}
          </div>
        </div>
        
        {/* Stats cards */}
        <div className="stats-cards-viewport">
          {stats.map((stat, index) => (
            <StatCard
              key={`${stat.id}-${index}`}
              stat={stat}
              isActive={index === currentIndex}
              isExiting={index === exitingIndex}
              index={index}
            />
          ))}
        </div>
        
        {/* Progress indicators */}
        <div className="stats-roll-indicators">
          {stats.map((_, index) => (
            <div
              key={index}
              className={`indicator ${index === currentIndex ? 'active' : ''} ${index < currentIndex ? 'completed' : ''}`}
              onClick={() => !isPlaying && setCurrentIndex(index)}
            />
          ))}
        </div>
        
        {/* Controls */}
        {showControls && (
          <div className="stats-roll-controls">
            <button 
              className="stats-control-btn"
              onClick={handlePrevious}
              disabled={currentIndex <= 0}
            >
              ◀
            </button>
            <button 
              className="stats-control-btn play-pause"
              onClick={handleTogglePlay}
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
            <button 
              className="stats-control-btn"
              onClick={handleNext}
              disabled={currentIndex >= stats.length - 1}
            >
              ▶
            </button>
          </div>
        )}
        
        {/* Skip button */}
        <button 
          className="stats-skip-btn"
          onClick={handleSkip}
        >
          Skip Stats →
        </button>
      </div>
    </div>
  );
};

/**
 * Compact stat summary for use after rolling display
 */
export const StatsSummary = ({ stats, maxDisplay = 4 }) => {
  if (!stats || stats.length === 0) return null;
  
  const topStats = stats.slice(0, maxDisplay);
  
  return (
    <div className="stats-summary">
      {topStats.map((stat, index) => (
        <div key={index} className="summary-stat">
          <span className="summary-icon">{stat.icon}</span>
          <span className="summary-name">{stat.entity.name}</span>
          <span className="summary-title">{stat.title}</span>
        </div>
      ))}
    </div>
  );
};

export default CombatStatsRoll;
