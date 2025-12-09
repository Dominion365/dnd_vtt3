/**
 * SponsorMissionPanel.jsx - Mission Selection Panel for Sponsor System
 * 
 * Allows players to select secret missions from faction sponsors.
 * Each player can select ONE mission from ONE faction before each combat.
 */

import React, { useState, useMemo } from 'react';
import { useGauntlet } from '../../../../context/GauntletContext';
import { 
  FACTION_DATA, 
  getAvailableMissions, 
  getMissionById,
  getStandingLabel,
  getStandingColor 
} from './SponsorDialogueData';
import './SponsorMissionPanel.css';

const SponsorMissionPanel = ({ 
  character, 
  onClose,
  onMissionSelected,
  corner = 'bottomLeft'
}) => {
  const { 
    state, 
    selectFactionMission,
    updateFactionStanding 
  } = useGauntlet();
  
  const [selectedFaction, setSelectedFaction] = useState(null);
  const [selectedMission, setSelectedMission] = useState(null);
  const [confirmingAbandon, setConfirmingAbandon] = useState(false);
  
  const factionStandings = state.factionStandings || {};
  const playerMissions = state.playerMissions || {};
  const currentMission = playerMissions[character?.id];
  
  // Check if player already has an active mission
  const hasActiveMission = currentMission?.selectedMission && 
                           currentMission?.missionStatus === 'pending';
  
  // Get available factions (not hostile)
  const availableFactions = useMemo(() => {
    return Object.values(FACTION_DATA).filter(faction => {
      const standing = factionStandings[faction.id] || 10;
      return standing > -50; // Can't take missions from hostile factions
    });
  }, [factionStandings]);
  
  // Get available missions for selected faction
  const availableMissions = useMemo(() => {
    if (!selectedFaction) return [];
    const standing = factionStandings[selectedFaction] || 10;
    return getAvailableMissions(selectedFaction, standing);
  }, [selectedFaction, factionStandings]);
  
  const handleFactionSelect = (factionId) => {
    setSelectedFaction(factionId);
    setSelectedMission(null);
  };
  
  const handleMissionSelect = (mission) => {
    setSelectedMission(mission);
  };
  
  const handleAcceptMission = () => {
    if (!selectedFaction || !selectedMission || !character?.id) return;
    
    selectFactionMission(character.id, selectedFaction, selectedMission.id);
    
    if (onMissionSelected) {
      onMissionSelected({
        characterId: character.id,
        factionId: selectedFaction,
        missionId: selectedMission.id,
        mission: selectedMission
      });
    }
    
    onClose();
  };
  
  const handleAbandonMission = () => {
    if (!character?.id || !currentMission?.selectedFaction) return;
    
    // Apply standing penalty
    updateFactionStanding(currentMission.selectedFaction, -5);
    
    // Clear the mission
    selectFactionMission(character.id, null, null);
    
    setConfirmingAbandon(false);
  };
  
  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy': return '#4ade80';
      case 'medium': return '#fbbf24';
      case 'hard': return '#f87171';
      case 'very_hard': return '#dc143c';
      case 'luck': return '#a78bfa';
      case 'situational': return '#60a5fa';
      case 'team_dependent': return '#34d399';
      case 'risky': return '#fb923c';
      default: return '#9ca3af';
    }
  };
  
  const getDifficultyLabel = (difficulty) => {
    return difficulty.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };
  
  const isRotated = corner === 'topLeft' || corner === 'topRight';
  
  // Render active mission view
  if (hasActiveMission) {
    const activeFaction = FACTION_DATA[currentMission.selectedFaction];
    const activeMissionData = getMissionById(currentMission.selectedMission);
    
    return (
      <div className={`sponsor-mission-panel ${isRotated ? 'rotated' : ''}`}>
        <div className="mission-panel-header">
          <h2>🎯 Active Mission</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        
        <div className="active-mission-content">
          <div 
            className="active-faction-banner"
            style={{ 
              '--faction-color': activeFaction?.colors?.primary,
              '--faction-glow': activeFaction?.colors?.glow
            }}
          >
            <span className="faction-icon">{activeFaction?.icon}</span>
            <span className="faction-name">{activeFaction?.shortName}</span>
          </div>
          
          <div className="mission-card active">
            <div className="mission-header">
              <span className="mission-name">{activeMissionData?.name}</span>
              <span 
                className="difficulty-badge"
                style={{ color: getDifficultyColor(activeMissionData?.difficulty) }}
              >
                {getDifficultyLabel(activeMissionData?.difficulty || 'medium')}
              </span>
            </div>
            <p className="mission-description">{activeMissionData?.description}</p>
            <div className="mission-rewards">
              {activeMissionData?.rewards?.standing && (
                <span className="reward standing">+{activeMissionData.rewards.standing} standing</span>
              )}
              {activeMissionData?.rewards?.gold && (
                <span className="reward gold">+{activeMissionData.rewards.gold} gp</span>
              )}
              {activeMissionData?.rewards?.crowdFavor && (
                <span className="reward favor">+{activeMissionData.rewards.crowdFavor} favor</span>
              )}
              {activeMissionData?.rewards?.item && (
                <span className="reward item">🎁 Item Reward</span>
              )}
            </div>
            <div className="mission-status pending">
              <span className="status-icon">⏳</span>
              <span>In Progress - Complete in next combat</span>
            </div>
          </div>
          
          <p className="abandon-warning">
            Complete your mission in the next combat, or abandon it below.
          </p>
          
          {!confirmingAbandon ? (
            <button 
              className="abandon-btn"
              onClick={() => setConfirmingAbandon(true)}
            >
              Abandon Mission
            </button>
          ) : (
            <div className="abandon-confirm">
              <p>Abandon mission? You'll lose 5 standing with {activeFaction?.shortName}.</p>
              <div className="confirm-buttons">
                <button onClick={() => setConfirmingAbandon(false)}>Cancel</button>
                <button className="confirm-abandon" onClick={handleAbandonMission}>
                  Confirm (-5 Standing)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
  
  // Render mission selection view
  return (
    <div className={`sponsor-mission-panel ${isRotated ? 'rotated' : ''}`}>
      <div className="mission-panel-header">
        <h2>🎯 Sponsor Missions</h2>
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>
      
      <div className="mission-panel-content">
        {/* Faction Selection */}
        <div className="faction-selection">
          <h3>Choose a Sponsor</h3>
          <div className="faction-grid">
            {availableFactions.map(faction => {
              const standing = factionStandings[faction.id] || 10;
              const isSelected = selectedFaction === faction.id;
              
              return (
                <div 
                  key={faction.id}
                  className={`faction-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleFactionSelect(faction.id)}
                  style={{ 
                    '--faction-color': faction.colors.primary,
                    '--faction-secondary': faction.colors.secondary,
                    '--faction-glow': faction.colors.glow
                  }}
                >
                  <span className="faction-icon">{faction.icon}</span>
                  <span className="faction-name">{faction.shortName}</span>
                  <span 
                    className="faction-standing"
                    style={{ color: getStandingColor(standing) }}
                  >
                    {standing}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        
        {/* Mission Selection */}
        {selectedFaction && (
          <div className="mission-selection">
            <h3>Available Missions</h3>
            <div className="mission-list">
              {availableMissions.map(mission => {
                const isSelected = selectedMission?.id === mission.id;
                
                return (
                  <div 
                    key={mission.id}
                    className={`mission-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleMissionSelect(mission)}
                  >
                    <div className="mission-header">
                      <span className="mission-name">{mission.name}</span>
                      <span 
                        className="difficulty-badge"
                        style={{ color: getDifficultyColor(mission.difficulty) }}
                      >
                        {getDifficultyLabel(mission.difficulty)}
                      </span>
                    </div>
                    <p className="mission-description">{mission.description}</p>
                    <div className="mission-rewards">
                      {mission.rewards.standing && (
                        <span className="reward standing">+{mission.rewards.standing} standing</span>
                      )}
                      {mission.rewards.gold && (
                        <span className="reward gold">+{mission.rewards.gold} gp</span>
                      )}
                      {mission.rewards.crowdFavor && (
                        <span className="reward favor">+{mission.rewards.crowdFavor} favor</span>
                      )}
                      {mission.rewards.item && (
                        <span className="reward item">🎁 Item</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        
        {/* No Faction Selected */}
        {!selectedFaction && (
          <div className="no-faction-selected">
            <p>Select a faction sponsor above to view their available missions.</p>
            <p className="hint">
              <span className="hint-icon">💡</span>
              Missions are secret - only you know your objective!
            </p>
          </div>
        )}
      </div>
      
      {/* Action Buttons */}
      <div className="mission-actions">
        <button onClick={onClose}>Cancel</button>
        <button 
          className="accept-btn"
          onClick={handleAcceptMission}
          disabled={!selectedMission}
        >
          Accept Mission
        </button>
      </div>
    </div>
  );
};

export default SponsorMissionPanel;
