/**
 * MissionConfirmationPopup.jsx - Pre-Combat Mission Confirmation
 * 
 * Shows before combat starts with:
 * - All active individual missions
 * - Active group missions
 * - Option to cancel/change missions
 * - Proceed to combat button
 */

import React, { memo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { FACTION_DATA } from './SponsorDialogueData';
import SponsorIcon from './SponsorIcon';
import { getMissionById, getDifficultyColor, getDifficultyLabel } from './SponsorMissionData';
import './MissionConfirmationPopup.css';

const MissionSummaryCard = memo(({ 
  characterId,
  characterName,
  characterToken,
  missionData,
  onCancel 
}) => {
  if (!missionData) {
    return (
      <div className="mission-summary-card no-mission">
        <div className="character-info">
          <div className="char-portrait">
            <img 
              src={characterToken || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
              alt={characterName}
              onError={(e) => {
                e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
              }}
            />
          </div>
          <span className="char-name">{characterName}</span>
        </div>
        <div className="no-mission-info">
          <span className="no-mission-icon">📜</span>
          <span className="no-mission-text">No mission selected</span>
        </div>
      </div>
    );
  }
  
  const mission = getMissionById(missionData.missionId) || missionData.mission;
  const faction = FACTION_DATA[missionData.selectedFaction];
  const difficultyColor = getDifficultyColor(mission?.difficulty || 'medium');
  
  return (
    <div 
      className="mission-summary-card"
      style={{ '--faction-color': faction?.colors?.primary || '#9b59b6' }}
    >
      <div className="character-info">
        <div className="char-portrait">
          <img 
            src={characterToken || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
            alt={characterName}
            onError={(e) => {
              e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
            }}
          />
        </div>
        <span className="char-name">{characterName}</span>
      </div>
      
      <div className="mission-info">
        <div className="faction-indicator">
          <SponsorIcon faction={faction} className="faction-icon" />
          <span className="faction-name">{faction?.shortName || 'Unknown'}</span>
        </div>
        
        <div className="mission-details">
          <h4 className="mission-name">{mission?.name || 'Unknown Mission'}</h4>
          <p className="mission-desc">{mission?.description || ''}</p>
        </div>
        
        <div className="standing-preview">
          <span className="standing-gain">✓ +{mission?.standingGain || 0}</span>
          <span className="standing-loss">✗ -{mission?.standingLoss || 0}</span>
        </div>
      </div>
      
      <button 
        className="cancel-mission-btn"
        onClick={() => onCancel?.(characterId)}
        title="Cancel mission"
      >
        ✕
      </button>
    </div>
  );
});

MissionSummaryCard.displayName = 'MissionSummaryCard';

const MissionConfirmationPopup = memo(({ 
  characters = [],
  playerMissions = {}, // { [characterId]: { selectedFaction, missionId, mission } }
  groupMission = null,
  onCancelMission,
  onCancelGroupMission,
  onProceedToCombat,
  onGoBack
}) => {
  const handleProceed = useCallback(() => {
    onProceedToCombat?.();
  }, [onProceedToCombat]);
  
  const handleBack = useCallback(() => {
    onGoBack?.();
  }, [onGoBack]);
  
  // Count active missions
  const activeMissionCount = Object.values(playerMissions).filter(
    m => m?.missionStatus === 'pending'
  ).length;
  
  const content = (
    <div className="mission-confirmation-overlay">
      <div className="mission-confirmation-popup">
        <div className="popup-header">
          <h2 className="popup-title">
            <span className="title-icon">⚔️</span>
            Combat Preparation
          </h2>
          <p className="popup-subtitle">
            Review active missions before entering combat
          </p>
        </div>
        
        <div className="popup-content">
          {/* Individual Missions */}
          <div className="missions-section">
            <h3 className="section-title">
              <span className="section-icon">🎯</span>
              Individual Missions
              <span className="mission-count">{activeMissionCount}/{characters.length}</span>
            </h3>
            
            <div className="missions-list">
              {characters.map(char => (
                <MissionSummaryCard
                  key={char.id}
                  characterId={char.id}
                  characterName={char.name}
                  characterToken={char.images?.token || char.tokenPath}
                  missionData={playerMissions[char.id]}
                  onCancel={onCancelMission}
                />
              ))}
            </div>
          </div>
          
          {/* Group Mission */}
          {groupMission && (
            <div className="group-mission-section">
              <h3 className="section-title">
                <span className="section-icon">👥</span>
                Party Mission
              </h3>
              
              <div className="group-mission-card">
                <div className="group-mission-header">
                  <SponsorIcon faction={FACTION_DATA[groupMission.factionId]} factionId={groupMission.factionId} className="group-icon" />
                  <div className="group-mission-info">
                    <h4 className="group-mission-name">{groupMission.name}</h4>
                    <span className="group-faction-name">
                      {FACTION_DATA[groupMission.factionId]?.shortName}
                    </span>
                  </div>
                </div>
                <p className="group-mission-desc">{groupMission.description}</p>
                <div className="group-standing-preview">
                  <span className="standing-gain">Party +{groupMission.standingGain}</span>
                  <span className="standing-loss">Party -{groupMission.standingLoss}</span>
                </div>
                <button 
                  className="cancel-group-btn"
                  onClick={onCancelGroupMission}
                >
                  Cancel Party Mission
                </button>
              </div>
            </div>
          )}
          
          {/* Info Notice */}
          <div className="info-notice">
            <span className="info-icon">ℹ️</span>
            <span className="info-text">
              Missions will be evaluated at the end of combat. 
              Success grants standing and rewards. Failure reduces standing.
            </span>
          </div>
        </div>
        
        <div className="popup-footer">
          <button className="back-btn" onClick={handleBack}>
            ← Back to Rest Zone
          </button>
          <button className="proceed-btn" onClick={handleProceed}>
            <span className="proceed-icon">⚔️</span>
            Proceed to Combat
          </button>
        </div>
      </div>
    </div>
  );
  
  return createPortal(content, document.body);
});

MissionConfirmationPopup.displayName = 'MissionConfirmationPopup';

export default MissionConfirmationPopup;
