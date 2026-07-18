/**
 * PersonalMissionSelectionPanel.jsx
 * Rest phase UI component for selecting from 8 randomized personal missions
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useGame } from '../../../../context/GameContext/GameProvider';
import { useGauntlet } from '../../../../context/GauntletContext';
import {
  getDifficultyColor,
  getDifficultyLabel,
  getTokenColorHex,
  FACTION_IDS
} from './PersonalMissionData';
import { generateDiversePool } from './PersonalMissionGenerator';
import SponsorIcon from './SponsorIcon';
import './PersonalMissionSelectionPanel.css';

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

const PersonalMissionSelectionPanel = ({ 
  characterId, 
  characterName,
  onClose,
  onMissionSelected,
  embedded = false
}) => {
  const { state, dispatch } = useGame();
  const { state: gauntletState } = useGauntlet();
  
  const [selectedMissionId, setSelectedMissionId] = useState(null);
  const [expandedMissionId, setExpandedMissionId] = useState(null);
  const [confirmingSelection, setConfirmingSelection] = useState(false);
  
  // Get the mission pool for this character
  const missionPool = state.gauntletState?.missionState?.personalMissionPools?.[characterId];
  const currentMission = state.gauntletState?.missionState?.personalMissions?.[characterId];
  
  // Generate pool if not exists
  useEffect(() => {
    if (!missionPool) {
      dispatch({
        type: 'GENERATE_PERSONAL_MISSION_POOL',
        payload: { characterId }
      });
    }
  }, [characterId, missionPool, dispatch]);
  
  // Handle mission card click
  const handleMissionClick = useCallback((missionId) => {
    if (expandedMissionId === missionId) {
      // Clicking expanded card selects it
      setSelectedMissionId(missionId);
    } else {
      // First click expands
      setExpandedMissionId(missionId);
    }
  }, [expandedMissionId]);
  
  // Handle mission selection confirmation
  const handleConfirmSelection = useCallback(() => {
    if (!selectedMissionId) return;
    
    setConfirmingSelection(true);
    
    // Dispatch selection action
    dispatch({
      type: 'SELECT_FROM_PERSONAL_MISSION_POOL',
      payload: {
        characterId,
        missionId: selectedMissionId
      }
    });
    
    // Notify parent
    if (onMissionSelected) {
      const mission = missionPool?.availableMissions?.find(m => m.id === selectedMissionId);
      onMissionSelected(mission);
    }
    
    // Close panel after brief delay
    setTimeout(() => {
      setConfirmingSelection(false);
      if (onClose) onClose();
    }, 500);
  }, [selectedMissionId, characterId, dispatch, missionPool, onMissionSelected, onClose]);
  
  // Handle cancel (no penalty if not locked in)
  const handleCancel = useCallback(() => {
    if (currentMission && !currentMission.lockedIn) {
      dispatch({
        type: 'CANCEL_PERSONAL_MISSION',
        payload: { characterId, applyPenalty: false }
      });
    }
    if (onClose) onClose();
  }, [currentMission, characterId, dispatch, onClose]);
  
  // Regenerate pool (for testing or if needed)
  const handleRegeneratePool = useCallback(() => {
    dispatch({
      type: 'GENERATE_PERSONAL_MISSION_POOL',
      payload: { characterId }
    });
    setSelectedMissionId(null);
    setExpandedMissionId(null);
  }, [characterId, dispatch]);
  
  // Render faction badges
  const renderFactionBadge = (factionId, amount) => {
    const factionInfo = FACTION_INFO[factionId];
    if (!factionInfo) return null;
    
    return (
      <div 
        className="faction-badge"
        style={{ backgroundColor: factionInfo.color }}
        title={`${factionInfo.name}: +${amount} standing`}
      >
        <SponsorIcon factionId={factionId} className="faction-icon" title={factionInfo.name} />
        <span className="faction-amount">+{amount}</span>
      </div>
    );
  };
  
  // Render token reward
  const renderTokenReward = (tokens) => {
    if (!tokens) return null;
    
    return (
      <div 
        className="token-reward"
        style={{ backgroundColor: getTokenColorHex(tokens.color) + '30', borderColor: getTokenColorHex(tokens.color) }}
      >
        <span className="token-die">{tokens.die}</span>
        <span 
          className="token-color-indicator"
          style={{ backgroundColor: getTokenColorHex(tokens.color) }}
        />
      </div>
    );
  };
  
  // Render a mission card
  const renderMissionCard = (mission) => {
    const isExpanded = expandedMissionId === mission.id;
    const isSelected = selectedMissionId === mission.id;
    const difficultyColor = getDifficultyColor(mission.difficulty);
    
    return (
      <div 
        key={mission.id}
        className={`mission-card ${isExpanded ? 'expanded' : ''} ${isSelected ? 'selected' : ''} ${mission.isDirty ? 'dirty' : ''}`}
        onClick={() => handleMissionClick(mission.id)}
        style={{ '--difficulty-color': difficultyColor }}
      >
        <div className="mission-card-header">
          <span className="mission-icon">{mission.icon}</span>
          <span className="mission-name">{mission.name}</span>
          <span className="mission-difficulty" title={mission.difficulty}>
            {getDifficultyLabel(mission.difficulty)}
          </span>
        </div>
        
        <div className="mission-card-brief">
          <span className="mission-short-desc">{mission.shortDescription}</span>
        </div>
        
        {isExpanded && (
          <div className="mission-card-details">
            <p className="mission-full-desc">{mission.description}</p>
            
            <div className="mission-rewards">
              <div className="reward-row">
                <span className="reward-label">🏟️ Crowd Favor</span>
                <span className="reward-value">+{mission.rewards.crowdFavor}</span>
              </div>
              <div className="reward-row">
                <span className="reward-label">💰 Gold</span>
                <span className="reward-value">+{mission.rewards.gold}</span>
              </div>
              <div className="reward-row">
                <span className="reward-label">🎲 Tokens</span>
                {renderTokenReward(mission.rewards.tokens)}
              </div>
            </div>
            
            <div className="faction-rewards">
              {mission.rewards.factionStanding?.primary && 
                renderFactionBadge(
                  mission.rewards.factionStanding.primary.faction,
                  mission.rewards.factionStanding.primary.amount
                )
              }
              {mission.rewards.factionStanding?.secondary && 
                renderFactionBadge(
                  mission.rewards.factionStanding.secondary.faction,
                  mission.rewards.factionStanding.secondary.amount
                )
              }
            </div>
            
            {mission.isDirty && (
              <div className="dirty-warning">
                ⚠️ This mission may require questionable actions
              </div>
            )}
            
            <div className="mission-penalties">
              <span className="penalty-label">Failure/Cancel:</span>
              <span className="penalty-value">
                {mission.penalties.crowdFavor} 🏟️, {mission.penalties.factionStanding?.amount || -1} standing
              </span>
            </div>
          </div>
        )}
        
        {isSelected && (
          <div className="selected-indicator">✓ Selected</div>
        )}
      </div>
    );
  };
  
  // Loading state
  if (!missionPool?.availableMissions) {
    return (
      <div className={`personal-mission-selection-panel loading ${embedded ? 'embedded' : ''}`}>
        <div className="loading-spinner">⏳</div>
        <p>Generating mission offers...</p>
      </div>
    );
  }
  
  // Already has a mission
  if (currentMission && currentMission.status === 'active') {
    const activeMission = currentMission.missionData;
    return (
      <div className={`personal-mission-selection-panel has-mission ${embedded ? 'embedded' : ''}`}>
        <div className="panel-header">
          <h2>Active Personal Mission</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        
        <div className="active-mission-display">
          <div className="mission-icon-large">{activeMission?.icon || '📋'}</div>
          <h3>{activeMission?.name || 'Unknown Mission'}</h3>
          <p>{activeMission?.description}</p>
          
          {!currentMission.lockedIn && (
            <button 
              className="cancel-mission-btn"
              onClick={handleCancel}
            >
              Cancel Mission (No Penalty)
            </button>
          )}
          
          {currentMission.lockedIn && (
            <div className="locked-notice">
              🔒 Mission locked - Complete in combat
            </div>
          )}
        </div>
        
        <button className="close-panel-btn" onClick={onClose}>Close</button>
      </div>
    );
  }
  
  return (
    <div className={`personal-mission-selection-panel ${embedded ? 'embedded' : ''}`}>
      <div className="panel-header">
        <h2>Personal Missions</h2>
        <span className="character-name">{characterName}</span>
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>
      
      <p className="panel-instructions">
        Choose a personal mission to complete during the next combat. 
        Tap a card to see details, tap again to select.
      </p>
      
      <div className="mission-grid">
        {missionPool.availableMissions.map(mission => renderMissionCard(mission))}
      </div>
      
      <div className="panel-footer">
        {selectedMissionId && (
          <button 
            className="confirm-btn"
            onClick={handleConfirmSelection}
            disabled={confirmingSelection}
          >
            {confirmingSelection ? 'Accepting...' : 'Accept Mission'}
          </button>
        )}
        
        <button 
          className="cancel-btn"
          onClick={handleCancel}
        >
          Cancel
        </button>
        
        {/* Debug: Regenerate pool */}
        {process.env.NODE_ENV === 'development' && (
          <button 
            className="regenerate-btn"
            onClick={handleRegeneratePool}
            title="Regenerate mission pool (debug)"
          >
            🔄
          </button>
        )}
      </div>
    </div>
  );
};

export default PersonalMissionSelectionPanel;
