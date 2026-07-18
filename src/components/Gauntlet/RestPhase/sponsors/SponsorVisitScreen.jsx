/**
 * SponsorVisitScreen.jsx - Full-Screen Sponsor Visit Experience
 * 
 * Displays full-screen faction art with:
 * - Large faction leader portrait
 * - Dialogue options
 * - Mission selection
 * - Gift giving
 * - Group mission access
 */

import React, { useState, memo, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { FACTION_DATA, getStandingLabel, getStandingColor } from './SponsorDialogueData';
import { getAvailableMissionsForPlayer, getGroupMission } from './SponsorMissionData';
import MissionPreviewCard from './MissionPreviewCard';
import SponsorDialoguePanel from './SponsorDialoguePanel';
import { getQuestsForFaction } from '../../FactionQuests';
import SponsorIcon from './SponsorIcon';
import './SponsorVisitScreen.css';

const SponsorVisitScreen = memo(({ 
  factionId,
  character,
  factionStandings = {},
  waveNumber = 1,
  playerMission = null,
  onSelectMission,
  onOpenGifts,
  onOpenGroupMission,
  onStandingChange,
  onStartQuest,
  onBack,
  onClose,
  isRotated = false,
  uiScale = 1
}) => {
  const [selectedMission, setSelectedMission] = useState(null);
  const [activeTab, setActiveTab] = useState('missions'); // 'missions' | 'dialogue' | 'info'
  const [showDialogue, setShowDialogue] = useState(false);
  
  const faction = FACTION_DATA[factionId];
  if (!faction) return null;
  
  const standing = factionStandings[factionId] || 0;
  const standingLabel = getStandingLabel(standing);
  const standingColor = getStandingColor(standing);
  
  // Get available missions for this player
  const availableMissions = useMemo(() => {
    return getAvailableMissionsForPlayer(
      character?.id,
      factionId,
      standing,
      waveNumber
    );
  }, [character?.id, factionId, standing, waveNumber]);
  
  // Get group mission
  const groupMission = useMemo(() => {
    return getGroupMission(factionId);
  }, [factionId]);
  
  // Get available quests for this faction
  const availableQuests = useMemo(() => {
    return getQuestsForFaction(factionId);
  }, [factionId]);
  
  // Check if player already has a mission
  const hasActiveMission = playerMission?.missionStatus === 'pending';
  const activeMissionIsThisFaction = hasActiveMission && playerMission?.selectedFaction === factionId;
  
  const handleMissionSelect = useCallback((mission) => {
    if (hasActiveMission && !activeMissionIsThisFaction) {
      // Can't select if already have mission with different faction
      return;
    }
    setSelectedMission(mission);
  }, [hasActiveMission, activeMissionIsThisFaction]);
  
  const handleAcceptMission = useCallback(() => {
    if (!selectedMission || !character?.id) return;
    
    onSelectMission?.({
      characterId: character.id,
      factionId,
      missionId: selectedMission.id,
      mission: selectedMission
    });
  }, [selectedMission, character?.id, factionId, onSelectMission]);
  
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      onClose?.();
    }
    // TAB key is handled globally by GauntletManager for screen flipping
  }, [onClose]);
  
  const content = (
    <div 
      className={`sponsor-visit-screen ${isRotated ? 'rotated' : ''}`}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      style={{
        '--faction-color': faction.colors.primary,
        '--faction-secondary': faction.colors.secondary,
        '--faction-glow': faction.colors.glow
      }}
    >
      {/* Background with faction image */}
      <div 
        className="sponsor-background"
        style={{ 
          backgroundImage: `linear-gradient(to bottom, rgba(10, 5, 20, 0.3), rgba(10, 5, 20, 0.95)), url(${faction.image})` 
        }}
      />
      
      {/* Header */}
      <div className="sponsor-visit-header">
        <button className="back-btn" onClick={onBack}>
          ← Back
        </button>
        <div className="faction-title">
          <SponsorIcon faction={faction} className="faction-icon" />
          <h1 className="faction-name">{faction.name}</h1>
          <button
            className="close-btn sponsor-title-close"
            onClick={onClose}
            aria-label="Close sponsor meeting"
            title="Close"
          >
            ✕
          </button>
        </div>
      </div>
      
      {/* Main Content Area */}
      <div className="sponsor-visit-content">
        {/* Left Side - Leader Info */}
        <div className="leader-section">
          <div className="leader-portrait-container">
            <div className="leader-portrait">
              <img 
                src={faction.leader.portrait || faction.image}
                alt={faction.leader.name}
                onError={(e) => {
                  e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                }}
              />
            </div>
            <div className="leader-glow" />
          </div>
          
          <div className="leader-info">
            <h2 className="leader-name">
              {faction.leader.title} {faction.leader.name}
            </h2>
            <span className="leader-race">{faction.leader.race}</span>
          </div>
          
          <div className="standing-display">
            <div className="standing-bar-bg">
              <div 
                className="standing-bar-fill"
                style={{ 
                  width: `${Math.min(100, Math.max(0, (standing + 100) / 2))}%` 
                }}
              />
              <div className="standing-markers">
                <span className="marker" style={{ left: '25%' }}>30</span>
                <span className="marker" style={{ left: '50%' }}>60</span>
                <span className="marker" style={{ left: '75%' }}>75</span>
              </div>
            </div>
            <div className="standing-info">
              <span 
                className="standing-value"
                style={{ color: standingColor }}
              >
                {standing}
              </span>
              <span 
                className="standing-label"
                style={{ color: standingColor }}
              >
                {standingLabel}
              </span>
            </div>
          </div>
          
          {/* Quick Actions */}
          <div className="quick-actions">
            <button 
              className="action-btn dialogue"
              onClick={() => setShowDialogue(true)}
            >
              <span className="action-icon">💬</span>
              <span className="action-label">Speak</span>
            </button>
            <button 
              className="action-btn gifts"
              onClick={onOpenGifts}
            >
              <span className="action-icon">🎁</span>
              <span className="action-label">Gift</span>
            </button>
            {groupMission && (
              <button 
                className="action-btn group-quest"
                onClick={onOpenGroupMission}
              >
                <span className="action-icon">👥</span>
                <span className="action-label">Group</span>
              </button>
            )}
            {availableQuests.length > 0 && (
              <button 
                className="action-btn quest"
                onClick={() => {
                  const quest = availableQuests[0];
                  onStartQuest?.(quest);
                }}
                style={{ background: 'linear-gradient(135deg, #9b59b6 0%, #6c3483 100%)' }}
                title={`Start quest: ${availableQuests[0]?.name}`}
              >
                <span className="action-icon">📜</span>
                <span className="action-label">Quest</span>
              </button>
            )}
          </div>
        </div>
        
        {/* Right Side - Missions */}
        <div className="missions-section">
          <div className="missions-header">
            <h3 className="missions-title">🎯 Available Missions</h3>
            <p className="missions-subtitle">
              {hasActiveMission && !activeMissionIsThisFaction ? (
                <span className="warning">You have an active mission with another faction</span>
              ) : standing >= 60 ? (
                <span className="elite">Elite missions unlocked!</span>
              ) : standing >= 30 ? (
                <span className="bonus">Bonus mission unlocked!</span>
              ) : (
                <span>Select a mission to undertake</span>
              )}
            </p>
          </div>
          
          {/* Mission Categories */}
          <div className="missions-content">
            {/* Tier 2 Elite Missions */}
            {availableMissions.tier2.length > 0 && (
              <div className="mission-category tier-2">
                <h4 className="category-title">
                  <span className="category-icon">⭐</span>
                  Elite Missions
                </h4>
                <div className="missions-grid">
                  {availableMissions.tier2.map(mission => (
                    <MissionPreviewCard
                      key={mission.id}
                      mission={mission}
                      isSelected={selectedMission?.id === mission.id}
                      onClick={handleMissionSelect}
                      factionColor={faction.colors.primary}
                      disabled={hasActiveMission && !activeMissionIsThisFaction}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {/* Tier 1 Standard Missions */}
            <div className="mission-category tier-1">
              <h4 className="category-title">
                <span className="category-icon">🎯</span>
                Standard Missions
              </h4>
              <div className="missions-grid">
                {availableMissions.tier1.map(mission => (
                  <MissionPreviewCard
                    key={mission.id}
                    mission={mission}
                    isSelected={selectedMission?.id === mission.id}
                    onClick={handleMissionSelect}
                    factionColor={faction.colors.primary}
                    disabled={hasActiveMission && !activeMissionIsThisFaction}
                  />
                ))}
              </div>
            </div>
            
            {/* Faction-Specific Missions */}
            {availableMissions.factionSpecific.length > 0 && (
              <div className="mission-category faction-specific">
                <h4 className="category-title">
                  <span className="category-icon">★</span>
                  Faction Exclusive
                </h4>
                <div className="missions-grid">
                  {availableMissions.factionSpecific.map(mission => (
                    <MissionPreviewCard
                      key={mission.id}
                      mission={mission}
                      isSelected={selectedMission?.id === mission.id}
                      onClick={handleMissionSelect}
                      factionColor={faction.colors.primary}
                      disabled={hasActiveMission && !activeMissionIsThisFaction}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Accept Button */}
          <div className="missions-footer">
            {activeMissionIsThisFaction ? (
              <div className="active-mission-notice">
                <span className="notice-icon">🎯</span>
                <span>You have an active mission with this faction</span>
              </div>
            ) : (
              <button 
                className="accept-mission-btn"
                onClick={handleAcceptMission}
                disabled={!selectedMission || (hasActiveMission && !activeMissionIsThisFaction)}
              >
                {selectedMission ? (
                  <>
                    <span className="btn-icon">✓</span>
                    Accept: {selectedMission.name}
                  </>
                ) : (
                  'Select a Mission'
                )}
              </button>
            )}
          </div>
        </div>
      </div>
      
      {/* Faction Theme Quote */}
      <div className="faction-quote">
        <span className="quote-text">"{faction.description}"</span>
      </div>
      
      {/* Dialogue Panel */}
      {showDialogue && (
        <SponsorDialoguePanel
          factionId={factionId}
          standing={standing}
          onClose={() => setShowDialogue(false)}
          onAction={(action, option) => {
            console.log('Dialogue action:', action, option);
            // Handle dialogue actions like show_missions, open_gift_interface, etc.
            if (action === 'show_missions' || action === 'show_elite_missions') {
              setShowDialogue(false);
              // Already on missions tab
            } else if (action === 'open_gift_interface') {
              setShowDialogue(false);
              onOpenGifts?.();
            } else if (action === 'open_faction_shop') {
              setShowDialogue(false);
              // TODO: Open faction shop
            }
          }}
          onStandingChange={onStandingChange}
          isRotated={isRotated}
          uiScale={uiScale}
        />
      )}
    </div>
  );
  
  return createPortal(
    <div
      className="sponsor-visit-scale-layer"
      style={{
        '--rest-ui-scale': uiScale,
        width: `${100 / uiScale}vw`,
        height: `${100 / uiScale}vh`
      }}
    >
      {content}
    </div>,
    document.body
  );
});

SponsorVisitScreen.displayName = 'SponsorVisitScreen';

export default SponsorVisitScreen;
