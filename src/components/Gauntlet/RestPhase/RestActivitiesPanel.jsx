/**
 * RestActivitiesPanel.jsx - HUD Integration Panel for Rest Phase Activities
 * 
 * This panel appears in the player's HUD during the rest phase,
 * providing access to merchants, tavern, walking the grounds, and sponsors.
 * Uses the HudPopup component for consistent draggable popup behavior.
 * Enhanced with sound effects and memoization for performance.
 */

import React, { useState, memo, useCallback } from 'react';
import { useGame } from '../../../context/GameContext';
import { useGauntletOptional } from '../../../context/GauntletContext';
import HudPopup from './HudPopup';
import useRestPhaseSFX from './utils/useRestPhaseSFX';
import './RestActivitiesPanel.css';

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
  onOpenStorage
}) => {
  const { state } = useGame();
  const gauntlet = useGauntletOptional();
  const sfx = useRestPhaseSFX();
  
  // Get rest phase state
  const isRestPhase = gauntlet?.state?.phase === 'hub' || 
                      state.gauntletState?.phase === 'rest' || 
                      state.gauntletState?.isRestPhase || 
                      true; // Default to true for testing
  
  // Get activities used this rest phase
  const activitiesUsed = state.gauntletState?.restActivitiesUsed?.[character?.id] || {};
  
  // Get character's gold
  const gold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  
  // Get sponsor tokens
  const sponsorTokens = gauntlet?.state?.sponsorTokens || state.gauntletState?.sponsorTokens || 0;
  
  // Wrapped handlers with sound effects
  const handleOpenMerchant = useCallback(() => {
    sfx.playClick();
    onOpenMerchant?.();
  }, [onOpenMerchant, sfx]);
  
  const handleOpenTavern = useCallback(() => {
    sfx.playClick();
    onOpenTavern?.();
  }, [onOpenTavern, sfx]);
  
  const handleOpenWalkGrounds = useCallback(() => {
    sfx.playClick();
    sfx.playEncounter();
    onOpenWalkGrounds?.();
  }, [onOpenWalkGrounds, sfx]);
  
  const handleOpenSponsors = useCallback(() => {
    sfx.playClick();
    onOpenSponsors?.();
  }, [onOpenSponsors, sfx]);
  
  const handleOpenStorage = useCallback(() => {
    sfx.playClick();
    onOpenStorage?.();
  }, [onOpenStorage, sfx]);
  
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
      description: 'Perform for tips, gamble, or gather rumors about your foes.',
      variant: activitiesUsed.tavern ? 'locked' : 'normal',
      disabled: activitiesUsed.tavern,
      disabledText: 'Already visited',
      onClick: handleOpenTavern
    },
    {
      id: 'walk',
      icon: '🚶',
      title: 'Walk the Grounds',
      description: 'Explore the arena. Risk encounters for potential rewards.',
      variant: activitiesUsed.walk ? 'locked' : 'risky',
      disabled: activitiesUsed.walk,
      disabledText: 'Already explored',
      onClick: handleOpenWalkGrounds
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
      title="⚔️ Rest Activities"
      corner={corner}
      onClose={onClose}
      width={380}
      enableSounds={true}
    >
      <div className="rest-activities-panel">
        {/* Character Info Header */}
        <div className="activities-header">
          <div className="activities-character">
            <img 
              src={character?.images?.token || character?.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
              alt={character?.name}
              className="character-mini-portrait"
              onError={(e) => {
                e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
              }}
            />
            <span className="character-name">{character?.name || 'Champion'}</span>
          </div>
          <div className="activities-resources">
            <span className="resource-badge gold">💰 {gold}</span>
            <span className="resource-badge tokens">🎫 {sponsorTokens}</span>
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
              playClick={sfx.playClick}
            />
          ))}
        </div>
        
        {/* Rest/Heal Option */}
        <div className="activities-footer">
          <button 
            className="rest-heal-btn touch-target"
            onClick={() => {
              sfx.playSuccess();
            }}
          >
            <span className="rest-heal-icon">💤</span>
            <div className="rest-heal-info">
              <span className="rest-heal-title">Short Rest</span>
              <span className="rest-heal-desc">Spend hit dice to recover HP</span>
            </div>
          </button>
        </div>
      </div>
    </HudPopup>
  );
});

RestActivitiesPanel.displayName = 'RestActivitiesPanel';

export default RestActivitiesPanel;
