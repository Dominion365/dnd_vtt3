/**
 * QuestCentralDisplay.jsx - Main Central Screen for Faction Quests
 * 
 * This component displays the central quest view including:
 * - Quest title and scene progress
 * - Atmospheric image
 * - Central meter (suspicion, collected items, etc.)
 * - Success tracking
 * - Party status display
 */

import React, { memo, useMemo, useCallback } from 'react';
import { METER_TYPES, SCENE_TYPES, getClassProfile } from '../QuestTypes';
import { getFaction } from '../../FactionData';
import './QuestCentralDisplay.css';

const QuestCentralDisplay = memo(({
  quest,
  questState,
  currentScene,
  partyMembers,
  onSceneAction,
  isRotated = false
}) => {
  // Calculate scene progress
  const sceneProgress = useMemo(() => {
    if (!quest || !questState) return { current: 0, total: 0 };
    // currentSceneIndex is in questState.active or directly on questState depending on where it's passed from
    const sceneIndex = questState.active?.currentSceneIndex ?? questState.currentSceneIndex ?? 0;
    return {
      current: sceneIndex + 1,
      total: quest.scenes.length
    };
  }, [quest, questState]);

  // Get meter configuration
  const meterConfig = useMemo(() => {
    // meter is in questState.progress or directly on questState
    const meter = questState?.progress?.meter || questState?.meter;
    if (!meter?.type) return null;
    return {
      ...METER_TYPES[meter.type],
      ...meter
    };
  }, [questState]);

  // Calculate meter percentage
  const meterPercentage = useMemo(() => {
    if (!meterConfig) return 0;
    return (meterConfig.current / meterConfig.max) * 100;
  }, [meterConfig]);

  // Get meter color based on direction and value
  const getMeterColor = useCallback((config) => {
    if (!config) return '#4a90d9';
    
    const percentage = (config.current / config.max) * 100;
    
    if (config.direction === 'up_is_bad') {
      if (percentage >= 80) return '#dc3545';
      if (percentage >= 60) return '#fd7e14';
      if (percentage >= 40) return '#ffc107';
      return '#28a745';
    } else {
      if (percentage >= 80) return '#28a745';
      if (percentage >= 50) return '#4a90d9';
      if (percentage >= 25) return '#ffc107';
      return '#dc3545';
    }
  }, []);

  // Get success tier color
  const getSuccessColor = useCallback((points) => {
    if (points >= 8) return '#ffd700'; // Gold for great
    if (points >= 5) return '#28a745'; // Green for good
    return '#888888'; // Gray for poor
  }, []);

  // Get character status in the current scene
  const getCharacterStatus = useCallback((memberId) => {
    if (!questState?.sceneState) return 'pending';
    
    const results = questState.sceneState.challengeResults;
    if (results[memberId]) {
      return results[memberId].success ? 'success' : 'failure';
    }
    
    if (questState.sceneState.currentCharacterTurn === memberId) {
      return 'active';
    }
    
    return 'pending';
  }, [questState?.sceneState]);

  // Get faction colors from FactionData based on factionId
  const factionColors = useMemo(() => {
    // Try to get factionId from questState or quest
    const factionId = questState?.active?.factionId || quest?.factionId;
    const faction = factionId ? getFaction(factionId) : null;
    
    if (faction?.colors) {
      return {
        primary: faction.colors.primary,
        secondary: faction.colors.secondary,
        accent: faction.colors.accent,
        glow: faction.colors.glow
      };
    }
    
    // Default colors (purple theme)
    return {
      primary: '#1a0a2e',
      secondary: '#9b59b6',
      accent: '#9400d3',
      glow: 'rgba(155, 89, 182, 0.4)'
    };
  }, [questState, quest]);

  if (!quest || !questState) {
    return null;
  }

  return (
    <div 
      className={`quest-central-display ${isRotated ? 'rotated' : ''}`}
      style={{
        '--faction-color': factionColors.secondary,
        '--faction-glow': factionColors.glow,
        '--faction-primary': factionColors.primary,
        '--faction-accent': factionColors.accent
      }}
    >
      {/* Quest Header */}
      <div className="quest-header">
        <div className="quest-title-frame">
          <span className="quest-faction-icon">{quest.factionIcon || '🏛️'}</span>
          <h2 className="quest-title">{quest.metadata?.name || 'Faction Quest'}</h2>
          <span className="quest-scene-counter">
            Scene {sceneProgress.current} of {sceneProgress.total}
          </span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="quest-main-content">
        {/* Atmospheric Image */}
        <div className="quest-image-container">
          {currentScene?.image ? (
            <img 
              src={`/assets/quest/${currentScene.image}.webp`}
              alt={currentScene.narrative || 'Quest Scene'}
              className="quest-scene-image"
              onError={(e) => {
                e.target.src = '/assets/maps/underdark_chamber.webp';
              }}
            />
          ) : (
            <div className="quest-image-placeholder">
              <span className="placeholder-icon">🏰</span>
            </div>
          )}
        </div>

        {/* Meters Row */}
        <div className="quest-meters-row">
          {/* Central Meter */}
          {meterConfig && (
            <div className="quest-meter-container">
              <div className="meter-header">
                <span className="meter-icon">{meterConfig.icon}</span>
                <span className="meter-label">{meterConfig.label}</span>
              </div>
              <div className="meter-bar-container">
                <div 
                  className="meter-bar-fill"
                  style={{
                    width: `${meterPercentage}%`,
                    backgroundColor: getMeterColor(meterConfig)
                  }}
                />
                <span className="meter-value">
                  {meterConfig.current}/{meterConfig.max}
                </span>
              </div>
              {meterConfig.thresholds && (
                <div className="meter-thresholds">
                  {meterConfig.thresholds.map((threshold, idx) => (
                    <div 
                      key={idx}
                      className={`threshold-marker ${meterConfig.current >= threshold.value ? 'reached' : ''}`}
                      style={{ left: `${(threshold.value / meterConfig.max) * 100}%` }}
                      title={threshold.effect}
                    >
                      <span className="threshold-tick">|</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        {/* Success Points */}
        <div className="quest-success-container">
          <div className="success-header">
            <span className="success-icon">⭐</span>
            <span className="success-label">Successes</span>
          </div>
          <div className="success-stars">
            {(() => {
              // successPoints is in questState.progress or directly on questState
              const successPoints = questState?.progress?.successPoints ?? questState?.successPoints ?? 0;
              return [...Array(10)].map((_, idx) => (
                <span 
                  key={idx}
                  className={`success-star ${idx < successPoints ? 'filled' : 'empty'}`}
                  style={{
                    color: idx < successPoints 
                      ? getSuccessColor(successPoints) 
                      : '#333'
                  }}
                >
                  ★
                </span>
              ));
            })()}
          </div>
            <div className="success-thresholds">
              <span className="threshold-label great">Great: 8+</span>
              <span className="threshold-label good">Good: 5+</span>
              <span className="threshold-label poor">Poor: &lt;5</span>
            </div>
          </div>
        </div>

        {/* Party Status */}
        <div className="quest-party-status">
          <div className="party-status-header">
            <span className="party-icon">👥</span>
            <span className="party-label">Party Status</span>
          </div>
          <div className="party-members-grid">
            {(partyMembers || []).map((member) => {
              const status = getCharacterStatus(member.id);
              // Get class from member - could be `class` or `characterClass`
              const memberClass = member.characterClass || member.class || 'Unknown';
              const classProfile = getClassProfile(memberClass);
              // Get portrait - could be `images.portrait` or `portrait`
              const portraitPath = member.images?.portrait || member.portrait || '/assets/characterportraits/default_character.webp';
              
              return (
                <div 
                  key={member.id}
                  className={`party-member-card ${status}`}
                >
                  <div className="member-portrait-container">
                    <img 
                      src={portraitPath}
                      alt={member.name || 'Character'}
                      className="member-portrait"
                      onError={(e) => {
                        e.target.src = '/assets/characterportraits/default_character.webp';
                      }}
                    />
                    <span className="member-class-icon">{classProfile?.icon || '⚔️'}</span>
                  </div>
                  <div className="member-info">
                    <span className="member-name">{member.name || 'Unknown'}</span>
                    <span className="member-class">{classProfile?.name || memberClass}</span>
                    <span className={`member-status ${status}`}>
                      {status === 'success' && '✓ Done'}
                      {status === 'failure' && '✗ Failed'}
                      {status === 'active' && '⏳ Acting'}
                      {status === 'pending' && '○ Waiting'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scene Type Indicator */}
      <div className="quest-scene-type">
        <span className="scene-type-badge">
          {currentScene?.type === SCENE_TYPES.BRIEFING && '📜 Briefing'}
          {currentScene?.type === SCENE_TYPES.CHALLENGE_INDIVIDUAL && '🎯 Individual Challenge'}
          {currentScene?.type === SCENE_TYPES.CHALLENGE_GROUP && '👥 Group Challenge'}
          {currentScene?.type === SCENE_TYPES.CHALLENGE_SEQUENTIAL && '🔗 Sequential Challenge'}
          {currentScene?.type === SCENE_TYPES.JOINT_EFFORT && '🤝 Joint Effort'}
          {currentScene?.type === SCENE_TYPES.CHOICE_BRANCH && '🔀 Choose Your Path'}
          {currentScene?.type === SCENE_TYPES.BANTER && '💬 Party Banter'}
          {currentScene?.type === SCENE_TYPES.CLIMAX && '⚔️ Climax'}
          {currentScene?.type === SCENE_TYPES.RESOLUTION && '🏆 Resolution'}
          {currentScene?.type === SCENE_TYPES.REVELATION && '📖 Revelation'}
          {currentScene?.type === SCENE_TYPES.COMBAT_MINI && '⚔️ Quick Combat'}
        </span>
      </div>
    </div>
  );
});

QuestCentralDisplay.displayName = 'QuestCentralDisplay';

export default QuestCentralDisplay;
