/**
 * RestActivitiesPanel.jsx - HUD Integration Panel for Rest Phase Activities
 * 
 * This panel appears in the player's HUD during the rest phase,
 * providing access to merchants, tavern, walking the grounds, and sponsors.
 * Uses the HudPopup component for consistent draggable popup behavior.
 * Enhanced with sound effects and memoization for performance.
 */

import React, { useState, memo, useCallback, useEffect } from 'react';
import { useGame } from '../../../context/GameContext';
import { useGauntletOptional } from '../../../context/GauntletContext';
import HudPopup from './HudPopup';
import useRestPhaseSFX from './utils/useRestPhaseSFX';
import MissionSelectionPanel from './sponsors/MissionSelectionPanel';
import PersonalMissionSelectionPanel from './sponsors/PersonalMissionSelectionPanel';
import { getMissionById } from './sponsors/MissionData';
import { getPersonalMissionById } from './sponsors/PersonalMissionData';
import './RestActivitiesPanel.css';
import { createRestTimeEntry, REST_TIME_CONFIG } from '../../../systems/RestTimeSystem';

/**
 * Activity Card - A clickable card for each rest activity
 */
const ActivityCard = memo(({ 
  icon, 
  title, 
  description, 
  onClick, 
  disabled = false, 
  disabledText = '',
  variant = 'normal', // 'normal' | 'risky' | 'premium' | 'locked'
  playClick
}) => {
  const handleClick = useCallback(() => {
    if (disabled) return;
    playClick?.();
    onClick?.();
  }, [disabled, onClick, playClick]);
  
  return (
    <div 
      className={`activity-card ${variant} ${disabled ? 'disabled' : ''}`}
      onClick={handleClick}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <div className="activity-icon">{icon}</div>
      <div className="activity-info">
        <h4 className="activity-title">{title}</h4>
        <p className="activity-desc">{description}</p>
      </div>
      {disabled ? (
        <span className="disabled-text">{disabledText}</span>
      ) : (
        <button className="activity-btn touch-target">
          {variant === 'risky' ? '⚠️ Try' : variant === 'premium' ? '🎫 Open' : 'Open'}
        </button>
      )}
    </div>
  );
});

ActivityCard.displayName = 'ActivityCard';

/**
 * RestActivitiesPanel - Main panel component
 */
const RestActivitiesPanel = memo(({ 
  corner, 
  character, 
  onClose,
  onOpenMerchant,
  onOpenTavern,
  onOpenWalkGrounds,
  onOpenSponsors,
  onOpenStorage,
  hudRef
}) => {
  const { state } = useGame();
  const [showMissionPanel, setShowMissionPanel] = useState(false);
  const [showPersonalMissionPanel, setShowPersonalMissionPanel] = useState(false);
  const gauntlet = useGauntletOptional();
  const sfx = useRestPhaseSFX();
  const restTime = gauntlet?.state?.restTime?.[character?.id];

  useEffect(() => {
    if (!gauntlet || !character?.id || restTime) return;
    gauntlet.dispatch({
      type: 'INITIALIZE_REST_TIME',
      payload: {
        ...gauntlet.state.restTime,
        [character.id]: createRestTimeEntry(
          state.playerCharacters?.get?.(character.id) || character,
          gauntlet.state.restTimeCarryover?.[character.id],
          gauntlet.state.restRecoveryFlags?.[character.id]
        )
      }
    });
  }, [gauntlet, character, restTime, state.playerCharacters]);

  const availableTime = restTime?.available ?? REST_TIME_CONFIG.base;
  const maximumTime = restTime?.maximum ?? REST_TIME_CONFIG.base;
  
  // Get rest phase state
  const isRestPhase = gauntlet?.state?.phase === 'hub' || 
                      state.gauntletState?.phase === 'rest' || 
                      state.gauntletState?.isRestPhase || 
                      true; // Default to true for testing
  
  // Get activities used this rest phase
  const activitiesUsed = state.gauntletState?.restActivitiesUsed?.[character?.id] || {};
  
  // Get character's gold - check both token data and playerCharacters Map
  // This fixes the discrepancy with InventoryTab
  const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  
  // Also check playerCharacters Map directly (this is where UPDATE_PC_CURRENCY updates gold)
  const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
  const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;
  
  // Use the higher value (in case one source is outdated)
  const gold = Math.max(tokenGold, pcMapGold);
  
  // Get sponsor tokens - can be object {green, blue, red} or single number for backwards compatibility
  const sponsorTokensRaw = gauntlet?.state?.sponsorTokens || state.gauntletState?.sponsorTokens || {};
  const sponsorTokens = typeof sponsorTokensRaw === 'object' 
    ? { green: sponsorTokensRaw.green || 0, blue: sponsorTokensRaw.blue || 0, red: sponsorTokensRaw.red || 0 }
    : { green: 0, blue: sponsorTokensRaw, red: 0 };
  
  // Simple handlers - sounds disabled for less distraction during rest mode
  const handleOpenMerchant = useCallback(() => {
    onOpenMerchant?.();
  }, [onOpenMerchant]);
  
  const handleOpenTavern = useCallback(() => {
    onOpenTavern?.();
  }, [onOpenTavern]);
  
  const handleOpenWalkGrounds = useCallback(() => {
    onOpenWalkGrounds?.();
  }, [onOpenWalkGrounds]);
  
  const handleOpenSponsors = useCallback(() => {
    onOpenSponsors?.();
  }, [onOpenSponsors]);
  
  const handleOpenStorage = useCallback(() => {
    onOpenStorage?.();
  }, [onOpenStorage]);
  
  const handleOpenMissions = useCallback(() => {
    setShowMissionPanel(true);
  }, []);
  
  const handleCloseMissions = useCallback(() => {
    setShowMissionPanel(false);
  }, []);
  
  const handleOpenPersonalMissions = useCallback(() => {
    setShowPersonalMissionPanel(true);
  }, []);
  
  const handleClosePersonalMissions = useCallback(() => {
    setShowPersonalMissionPanel(false);
  }, []);
  
  // Get current mission for this character
  const currentMission = state.gauntletState?.missionState?.personalMissions?.[character?.id];
  // Check if it's a new personal mission or old mission system
  const isNewPersonalMission = currentMission?.isNewPersonalMission;
  const currentMissionData = currentMission 
    ? (isNewPersonalMission 
        ? currentMission.missionData || getPersonalMissionById(currentMission.selectedMissionId)
        : getMissionById(currentMission.selectedMissionId))
    : null;
  
  // Activities configuration
  const activities = [
    {
      id: 'merchants',
      icon: '🏪',
      title: 'Visit Merchants',
      description: 'Buy gear, potions, and magic items. Haggle for better prices!',
      variant: 'normal',
      disabled: false,
      onClick: handleOpenMerchant
    },
    {
      id: 'tavern',
      icon: '🍺',
      title: 'The Arena Tavern',
      description: 'Browse freely. Performing, gambling, and other commitments cost time.',
      variant: 'normal',
      disabled: false,
      onClick: handleOpenTavern
    },
    {
      id: 'walk',
      icon: '🚶',
      title: 'Walk the Grounds',
      description: 'See the available locations freely; exploring one costs time.',
      variant: 'risky',
      disabled: false,
      onClick: handleOpenWalkGrounds
    },
    {
      id: 'personal-missions',
      icon: '🎯',
      title: 'Personal Missions',
      description: currentMissionData 
        ? `${currentMissionData.icon || '📋'} ${currentMissionData.name}` 
        : 'Choose from 8 random missions for bonus rewards!',
      variant: currentMission ? 'normal' : 'premium',
      disabled: false,
      onClick: handleOpenPersonalMissions
    },
    {
      id: 'group-missions',
      icon: '👥',
      title: 'Group Missions',
      description: 'Vote on team missions with your party.',
      variant: 'normal',
      disabled: false,
      onClick: handleOpenMissions
    },
    {
      id: 'sponsors',
      icon: '🏛️',
      title: 'Meet Sponsors',
      description: 'Negotiate with faction patrons for missions and gifts.',
      variant: 'premium',
      disabled: false,
      onClick: handleOpenSponsors
    },
    {
      id: 'storage',
      icon: '📦',
      title: 'Personal Storage',
      description: 'Access items you\'ve reserved from merchants.',
      variant: 'normal',
      disabled: false,
      onClick: handleOpenStorage
    }
  ];

  return (
      <HudPopup
        title={(
          <span className="rest-title-time">
            <span>⚔️ Rest Activities</span>
            <span className="rest-time-dots" title={`${availableTime} of ${maximumTime} time available; up to 2 unused time carries over`}>
              {Array.from({ length: maximumTime }, (_, index) => (
                <i key={index} className={index < availableTime ? 'available' : 'spent'} />
              ))}
            </span>
          </span>
        )}
        corner={corner}
        onClose={onClose}
        className="rest-activities-popup rest-activity-hud-popup"
        enableSounds={false}
        uiScale={1}
        followHudScale={false}
        anchorRef={hudRef}
        matchAnchorSize
        popupId={`rest-activities-${character?.id || corner}`}
        // Ensure proper rendering quality
        animationDuration={250}
      >
      {showPersonalMissionPanel ? (
        <PersonalMissionSelectionPanel
          characterId={character?.id}
          characterName={character?.name}
          onClose={handleClosePersonalMissions}
          onMissionSelected={(mission) => {
            console.log('[RestActivitiesPanel] Personal mission selected:', mission?.name);
          }}
          embedded
        />
      ) : (
        <div className="rest-activities-panel">
        {/* Character Info Header */}
        <div className={`activities-header ${(() => {
          const name = character?.name || 'Champion';
          const nameParts = name.split(' ');
          const firstName = nameParts.length >= 2 ? nameParts.slice(0, -1).join(' ') : name;
          const lastName = nameParts.length >= 2 ? nameParts[nameParts.length - 1] : '';
          const isLongName = firstName.length > 10 || lastName.length > 10;
          return isLongName ? 'long-name' : '';
        })()}`}>
          <div className="activities-character">
            <img 
              src={character?.images?.token || character?.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
              alt={character?.name}
              className="character-mini-portrait"
              onError={(e) => {
                e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
              }}
            />
            <div className="character-name-wrapper">
              {(() => {
                const name = character?.name || 'Champion';
                const nameParts = name.split(' ');
                if (nameParts.length >= 2) {
                  return (
                    <>
                      <span className="character-name-first">{nameParts.slice(0, -1).join(' ')}</span>
                      <span className="character-name-last">{nameParts[nameParts.length - 1]}</span>
                    </>
                  );
                }
                return <span className="character-name">{name}</span>;
              })()}
            </div>
          </div>
          <div className="activities-resources">
            <span className="resource-badge gold" title="Gold">💰 {gold}</span>
            <span className="resource-badge token-green" title="Green Tokens">🌿 {sponsorTokens.green}</span>
            <span className="resource-badge token-blue" title="Blue Tokens">💎 {sponsorTokens.blue}</span>
            <span className="resource-badge token-red" title="Red Tokens">🔴 {sponsorTokens.red}</span>
          </div>
        </div>
        
        {/* Activities List */}
        <div className="activities-list">
          {activities.map(activity => (
            <ActivityCard
              key={activity.id}
              icon={activity.icon}
              title={activity.title}
              description={activity.description}
              variant={activity.variant}
              disabled={activity.disabled}
              disabledText={activity.disabledText}
              onClick={activity.onClick}
              playClick={null}
            />
          ))}
        </div>
        
        </div>
      )}
      
      {/* Group Mission Selection Panel */}
      {showMissionPanel && (
        <MissionSelectionPanel
          corner={corner}
          character={character}
          onClose={handleCloseMissions}
          isGroup={true}
          hudRef={hudRef}
        />
      )}
      
    </HudPopup>
  );
});

RestActivitiesPanel.displayName = 'RestActivitiesPanel';

export default RestActivitiesPanel;
