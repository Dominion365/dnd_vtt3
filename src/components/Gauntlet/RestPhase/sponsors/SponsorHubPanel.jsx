/**
 * SponsorHubPanel.jsx - Main Sponsor Navigation Hub
 * 
 * Shows all 8 faction sponsors as cards that players can select to visit.
 * Displays current standing with each faction.
 * 
 * Standing System (0-100 scale):
 * - 0-9: Locked (faction dismisses/ignores the party)
 * - 10: Starting point (Cold)
 * - 10+: Can meet face-to-face
 * - 25+: Faction missions unlock
 * - 50+: Bonus mission
 * - 65+: Elite missions
 * - 80+: Champion status
 */

import React, { memo, useCallback, useState } from 'react';
import { 
  FACTION_DATA, 
  STANDING_CONSTANTS,
  STANDING_THRESHOLDS,
  getStandingLabel, 
  getStandingColor,
  getStandingLevel,
  isFactionDismissive,
  hasFactionAccess,
  getDismissalMessage,
  getStandingToRegainAccess
} from './SponsorDialogueData';
import { 
  getAvailableInquiryEvents, 
  getFactionLore, 
  getDismissalFlavorText,
  INQUIRY_TYPES 
} from './SponsorEventsData';
import SponsorIcon from './SponsorIcon';
import './SponsorHubPanel.css';

const SponsorCard = memo(({ 
  faction, 
  standing, 
  onClick, 
  onInquire,
  hasActiveMission = false,
  isDismissed = false,
  isHostile = false 
}) => {
  const standingLabel = getStandingLabel(standing);
  const standingColor = getStandingColor(standing);
  const standingLevel = getStandingLevel(standing);
  const standingThreshold = STANDING_THRESHOLDS[standingLevel];
  const standingToAccess = getStandingToRegainAccess(standing);
  
  const handleClick = useCallback(() => {
    // If dismissed, clicking opens inquiry panel instead
    if (isDismissed) {
      if (onInquire) {
        onInquire(faction.id);
      }
      return;
    }
    if (onClick) {
      onClick(faction.id);
    }
  }, [faction.id, isDismissed, onClick, onInquire]);
  
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  }, [handleClick]);
  
  // Calculate progress bar position (0-100 scale)
  const progressPercent = standing;
  
  return (
    <div 
      className={`sponsor-card ${isHostile ? 'hostile' : ''} ${isDismissed ? 'dismissed' : ''} ${hasActiveMission ? 'has-mission' : ''}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      style={{ 
        '--faction-color': faction.colors.primary,
        '--faction-secondary': faction.colors.secondary,
        '--faction-glow': faction.colors.glow
      }}
    >
      {/* Faction Icon */}
      <div className="sponsor-icon-container">
        <SponsorIcon faction={faction} className="sponsor-icon" />
        {hasActiveMission && (
          <span className="mission-indicator">🎯</span>
        )}
        {isDismissed && (
          <span className="dismissed-indicator">🚫</span>
        )}
      </div>
      
      {/* Faction Info */}
      <div className="sponsor-info">
        <h4 className="sponsor-name">{faction.shortName}</h4>
        <span className="sponsor-theme">{faction.theme}</span>
      </div>
      
      {/* Standing Display */}
      <div className="sponsor-standing">
        <span 
          className="standing-value"
          style={{ color: standingColor }}
        >
          {standing > 0 ? `+${standing}` : standing}
        </span>
        <span 
          className="standing-label"
          style={{ color: standingColor }}
        >
          {standingThreshold.icon} {standingLabel}
        </span>
        {standingThreshold.description && (
          <span className="standing-description">
            {standingThreshold.description}
          </span>
        )}
      </div>
      
      {/* Dismissed Overlay - Shows inquiry prompt */}
      {isDismissed && (
        <div className="dismissed-overlay">
          <span className="dismissed-icon">{isHostile ? '💀' : '😤'}</span>
          <span className="dismissed-text">
            {isHostile ? 'Hostile' : 'Dismissed'}
          </span>
          <span className="dismissed-hint">
            +{standingToAccess} to regain access
          </span>
          <span className="inquiry-prompt">
            Tap to inquire about this faction
          </span>
        </div>
      )}
      
      {/* Standing Progress Bar - New scale */}
      <div className="standing-bar-container">
        <div 
          className="standing-bar"
          style={{ 
            width: `${Math.min(100, Math.max(0, progressPercent))}%`,
            background: standing < 0 
              ? 'linear-gradient(90deg, #dc143c, #ff6b35)' 
              : faction.colors.gradient
          }}
        />
        {/* Zero threshold marker (access point) */}
        <div 
          className="threshold-marker zero-marker" 
          style={{ left: '50%' }} 
          title="0 = Neutral / Access threshold at +1" 
        />
        {/* Positive threshold markers */}
        <div className="threshold-marker" style={{ left: '65%' }} title="+3 = Friendly" />
        <div className="threshold-marker" style={{ left: '85%' }} title="+7 = Favored" />
        <div className="threshold-marker champion" style={{ left: '95%' }} title="+9 = Champion" />
      </div>
      
      {/* Unlock indicators - Updated for new scale */}
      <div className="unlock-indicators">
        {standing >= STANDING_CONSTANTS.FACTION_MISSIONS_THRESHOLD && (
          <span className="unlock-badge faction">Faction Missions</span>
        )}
        {standing >= STANDING_CONSTANTS.BONUS_MISSION_THRESHOLD && (
          <span className="unlock-badge bonus">+1 Mission</span>
        )}
        {standing >= STANDING_CONSTANTS.ELITE_MISSIONS_THRESHOLD && (
          <span className="unlock-badge elite">Elite</span>
        )}
        {standing >= STANDING_CONSTANTS.CHAMPION_THRESHOLD && (
          <span className="unlock-badge champion">👑 Champion</span>
        )}
      </div>
    </div>
  );
});

SponsorCard.displayName = 'SponsorCard';

/**
 * Compact sponsor row for list view
 */
const CompactSponsorRow = memo(({ 
  faction, 
  standing, 
  onClick, 
  hasActiveMission = false,
  isDismissed = false
}) => {
  const standingColor = getStandingColor(standing);
  
  const handleClick = useCallback(() => {
    // Always call onClick - we handle both dismissed and non-dismissed in same view now
    if (onClick) onClick(faction.id);
  }, [faction.id, onClick]);
  
  return (
    <button
      className={`sponsor-row-compact ${isDismissed ? 'dismissed' : ''} ${hasActiveMission ? 'has-mission' : ''}`}
      onClick={handleClick}
      style={{ 
        '--faction-color': faction.colors.primary,
        '--faction-glow': faction.colors.glow
      }}
    >
      <SponsorIcon faction={faction} className="row-icon" />
      <span className="row-name">{faction.shortName}</span>
      <span className="row-standing" style={{ color: standingColor }}>
        {standing > 0 ? `+${standing}` : standing}
      </span>
      {hasActiveMission && <span className="row-mission">🎯</span>}
      {isDismissed && <span className="row-dismissed">🚫</span>}
    </button>
  );
});

CompactSponsorRow.displayName = 'CompactSponsorRow';

/**
 * Compact faction detail view with activities (offerings, challenges, research, contacts)
 * Shown in the SAME panel as the faction list - no separate popup
 */
const CompactFactionDetail = memo(({
  faction,
  standing,
  playerGold = 0,
  availableTime = 0,
  onBack,
  onAttemptEvent,
  onTalkToSponsor,
  isRotated = false
}) => {
  const [selectedType, setSelectedType] = useState(null);
  const [attemptedEvents, setAttemptedEvents] = useState(new Set());
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventResult, setEventResult] = useState(null);
  const [isAttemptingEvent, setIsAttemptingEvent] = useState(false);
  
  const standingColor = getStandingColor(standing);
  const standingLabel = getStandingLabel(standing);
  const isDismissed = isFactionDismissive(standing);
  const dismissalMessage = isDismissed ? getDismissalFlavorText(faction.id, standing) : null;
  const lore = getFactionLore(faction.id);
  
  // Get ALL available events regardless of standing (players can always try to improve relations)
  const availableEvents = getAvailableInquiryEvents(faction.id, standing);
  
  // Filter events by type if selected
  const filteredEvents = selectedType 
    ? availableEvents.filter(e => e.type === selectedType)
    : availableEvents;
  
  const handleAttemptEvent = useCallback(async (event) => {
    if (!onAttemptEvent) return;
    setIsAttemptingEvent(true);
    const result = await onAttemptEvent(event, faction.id);
    if (result?.blocked) {
      setIsAttemptingEvent(false);
      return;
    }
    setAttemptedEvents(prev => new Set([...prev, event.id]));
    setEventResult({
      event,
      success: result?.success !== false,
      goldSpent: result?.goldSpent ?? (event.cost?.gold || 0),
      personalStandingGain: result?.personalStandingGain ?? event.standingGain,
      groupStandingGain: result?.groupStandingGain ?? 0,
      rollResult: result?.rollResult || null
    });
    setIsAttemptingEvent(false);
  }, [onAttemptEvent, faction.id]);

  const closeEventDetails = useCallback(() => {
    setSelectedEvent(null);
    setEventResult(null);
  }, []);
  
  return (
    <div 
      className={`faction-detail-compact ${isRotated ? 'rotated' : ''}`}
      style={{ 
        '--faction-color': faction.colors.primary,
        '--faction-secondary': faction.colors.secondary,
        '--faction-glow': faction.colors.glow
      }}
    >
      {/* Header with back button */}
      <div className="detail-header-compact">
        <button className="back-btn-compact" onClick={onBack}>
          ← Back
        </button>
        <div className="faction-identity-compact">
          <SponsorIcon faction={faction} className="faction-icon-compact" />
          <div className="faction-info-compact">
            <span className="faction-name-compact">{faction.shortName}</span>
            <span 
              className="faction-standing-compact"
              style={{ color: standingColor }}
            >
              {standing > 0 ? `+${standing}` : standing} {standingLabel}
            </span>
          </div>
        </div>
      </div>
      
      {/* Dismissal Notice (if low standing) */}
      {isDismissed && (
        <div className="dismissal-notice-detail">
          <span className="dismissal-icon-detail">
            {standing <= -7 ? '💀' : '😤'}
          </span>
          <span className="dismissal-text-detail">
            {dismissalMessage || "This faction has dismissed you."}
          </span>
        </div>
      )}
      
      {/* Talk to Sponsor button (opens dialogue) */}
      {!isDismissed && (
        <button 
          className="talk-sponsor-btn-compact"
          onClick={() => onTalkToSponsor && onTalkToSponsor(faction.id)}
        >
          🗣️ Talk to {faction.leader?.name || 'Sponsor'}
        </button>
      )}
      
      {/* Activities Section */}
      <div className="activities-section-compact">
        <h4 className="activities-title-compact">
          {isDismissed ? '🔄 Regain Favor' : '⭐ Build Rapport'}
        </h4>

        <div className="activity-explainer-compact">
          Choose an activity to review it first. Gold is spent only when you confirm.
          Checks award Favor only when the roll succeeds.
        </div>
        
        {/* Type Filter */}
        <div className="type-filter-compact">
          <button 
            className={`filter-btn-compact ${selectedType === null ? 'active' : ''}`}
            onClick={() => setSelectedType(null)}
          >
            All
          </button>
          <button 
            className={`filter-btn-compact ${selectedType === INQUIRY_TYPES.OFFERING ? 'active' : ''}`}
            onClick={() => setSelectedType(INQUIRY_TYPES.OFFERING)}
            title="Offerings"
          >
            🎁
          </button>
          <button 
            className={`filter-btn-compact ${selectedType === INQUIRY_TYPES.CHALLENGE ? 'active' : ''}`}
            onClick={() => setSelectedType(INQUIRY_TYPES.CHALLENGE)}
            title="Challenges"
          >
            ⚔️
          </button>
          <button 
            className={`filter-btn-compact ${selectedType === INQUIRY_TYPES.RESEARCH ? 'active' : ''}`}
            onClick={() => setSelectedType(INQUIRY_TYPES.RESEARCH)}
            title="Research"
          >
            📚
          </button>
          <button 
            className={`filter-btn-compact ${selectedType === INQUIRY_TYPES.CONTACTS ? 'active' : ''}`}
            onClick={() => setSelectedType(INQUIRY_TYPES.CONTACTS)}
            title="Contacts"
          >
            🗣️
          </button>
        </div>
        
        {/* Events List / confirmation / result */}
        {eventResult ? (
          <div className={`event-outcome-compact ${eventResult.success ? 'success' : 'failure'}`} role="status">
            <span className="event-outcome-label">
              {eventResult.success ? '✓ Activity completed' : '✕ Check failed'}
            </span>
            <strong>{eventResult.event.name}</strong>
            {eventResult.rollResult && (
              <div className="event-outcome-roll">
                {eventResult.rollResult.skill} check: {eventResult.rollResult.roll}
                {' '}{eventResult.rollResult.modifier >= 0 ? '+' : '−'}{' '}
                {Math.abs(eventResult.rollResult.modifier)} = {eventResult.rollResult.total}
                {' '}(DC {eventResult.rollResult.dc})
              </div>
            )}
            <div className="event-outcome-changes">
              {eventResult.goldSpent > 0 && <span>−{eventResult.goldSpent} GP paid</span>}
              <span className={eventResult.personalStandingGain > 0 ? 'positive' : ''}>
                {eventResult.personalStandingGain > 0 ? '+' : ''}{eventResult.personalStandingGain} personal Favor
              </span>
              <span className={eventResult.groupStandingGain > 0 ? 'positive' : ''}>
                {eventResult.groupStandingGain > 0 ? '+' : ''}{eventResult.groupStandingGain} party Favor
              </span>
            </div>
            {eventResult.success && eventResult.groupStandingGain === 0 && eventResult.personalStandingGain > 0 && (
              <small>Small personal gains may not increase the party's shared standing.</small>
            )}
            <button className="event-primary-btn-compact" onClick={closeEventDetails}>Done</button>
          </div>
        ) : selectedEvent ? (
          <div className="event-confirm-compact">
            <div className="event-confirm-heading">
              <span className="event-type-icon-compact">
                {selectedEvent.type === INQUIRY_TYPES.OFFERING && '🎁'}
                {selectedEvent.type === INQUIRY_TYPES.CHALLENGE && '⚔️'}
                {selectedEvent.type === INQUIRY_TYPES.RESEARCH && '📚'}
                {selectedEvent.type === INQUIRY_TYPES.CONTACTS && '🗣️'}
              </span>
              <strong>{selectedEvent.name}</strong>
            </div>
            <p>{selectedEvent.description}</p>
            <div className="event-confirm-effects">
              <span>Time: ● 1</span>
              {selectedEvent.cost?.gold > 0 && <span>Cost: {selectedEvent.cost.gold} GP</span>}
              {selectedEvent.skillCheck && (
                <span>
                  {selectedEvent.skillCheck.skill.charAt(0).toUpperCase() + selectedEvent.skillCheck.skill.slice(1)} check, DC {selectedEvent.skillCheck.dc}
                </span>
              )}
              <span>Reward on success: +{selectedEvent.standingGain} personal Favor</span>
            </div>
            <div className="event-confirm-actions">
              <button className="event-secondary-btn-compact" onClick={closeEventDetails}>Back</button>
              <button className="event-primary-btn-compact" onClick={() => handleAttemptEvent(selectedEvent)} disabled={isAttemptingEvent || availableTime < 1}>
                {availableTime < 1 ? 'No Time Available' : isAttemptingEvent ? 'Rolling…' : selectedEvent.skillCheck ? 'Make Check' : 'Confirm Offering'}
              </button>
            </div>
          </div>
        ) : (
        <div className="events-list-compact">
          {filteredEvents.length === 0 ? (
            <div className="no-events-compact">
              No activities available for this filter.
            </div>
          ) : (
            filteredEvents.map(event => {
              const canAfford = !event.cost?.gold || playerGold >= event.cost.gold;
              const isAttempted = attemptedEvents.has(event.id);
              
              return (
                <button
                  key={event.id}
                  className={`event-row-compact ${isAttempted ? 'attempted' : ''} ${!canAfford ? 'unaffordable' : ''}`}
                  onClick={() => !isAttempted && canAfford && setSelectedEvent(event)}
                  disabled={isAttempted || !canAfford}
                >
                  <span className="event-type-icon-compact">
                    {event.type === INQUIRY_TYPES.OFFERING && '🎁'}
                    {event.type === INQUIRY_TYPES.CHALLENGE && '⚔️'}
                    {event.type === INQUIRY_TYPES.RESEARCH && '📚'}
                    {event.type === INQUIRY_TYPES.CONTACTS && '🗣️'}
                  </span>
                  <div className="event-info-compact">
                    <span className="event-name-compact">{event.name}</span>
                    <span className="event-desc-compact">{event.description}</span>
                  </div>
                  <div className="event-rewards-compact">
                    <span className="event-standing-gain">+{event.standingGain} 🤝</span>
                    {event.cost?.gold > 0 && (
                      <span className={`event-cost-compact ${canAfford ? '' : 'insufficient'}`}>
                        -{event.cost.gold} GP
                      </span>
                    )}
                    <span className="event-status-compact">
                      {isAttempted ? 'Completed' : !canAfford ? `Need ${event.cost.gold} GP` : 'Review →'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
        )}
      </div>
      
      {/* Lore hint (collapsed) */}
      {lore && (
        <details className="lore-details-compact">
          <summary className="lore-summary-compact">💡 Faction Hints</summary>
          <ul className="lore-hints-compact">
            {lore.hints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
});

CompactFactionDetail.displayName = 'CompactFactionDetail';

const SponsorHubPanel = memo(({ 
  factionStandings = {},
  playerMissions = {},
  characterId,
  playerGold = 0,
  availableTime = 0,
  onSelectSponsor,
  onInquireSponsor,
  onAttemptEvent,
  onClose,
  isRotated = false,
  compact = false
}) => {
  const factions = Object.values(FACTION_DATA);
  
  // Internal state for selected faction (shows detail view in same panel)
  const [selectedFactionId, setSelectedFactionId] = useState(null);
  
  // Check if player has an active mission with a faction
  const getActiveMissionFaction = () => {
    const mission = playerMissions[characterId];
    if (mission && mission.missionStatus === 'pending') {
      return mission.selectedFaction;
    }
    return null;
  };
  
  const activeMissionFaction = getActiveMissionFaction();
  
  // Check if faction is dismissed (standing < 0 = Locked status)
  // Starting at 0 means Unknown but accessible, negative means dismissed
  const checkDismissed = (factionId) => {
    const standing = factionStandings[factionId] ?? STANDING_CONSTANTS.STARTING;
    return standing < 0; // Only negative standings are dismissed
  };
  
  // Check if faction is hostile (standing < -5 = actively hostile)
  const checkHostile = (factionId) => {
    const standing = factionStandings[factionId] ?? STANDING_CONSTANTS.STARTING;
    return standing < -5; // Very negative standing = hostile
  };
  
  const handleSelectSponsor = useCallback((factionId) => {
    if (onSelectSponsor) {
      onSelectSponsor(factionId);
    }
  }, [onSelectSponsor]);
  
  const handleInquireSponsor = useCallback((factionId) => {
    if (onInquireSponsor) {
      onInquireSponsor(factionId);
    }
  }, [onInquireSponsor]);
  
  // Handle selecting a faction in compact mode (shows detail in same panel)
  const handleSelectFactionCompact = useCallback((factionId) => {
    setSelectedFactionId(factionId);
  }, []);
  
  // Handle going back to faction list
  const handleBackToList = useCallback(() => {
    setSelectedFactionId(null);
  }, []);
  
  // Handle talking to sponsor (opens dialogue panel)
  const handleTalkToSponsor = useCallback((factionId) => {
    if (onSelectSponsor) {
      onSelectSponsor(factionId);
    }
  }, [onSelectSponsor]);
  
  // Count dismissed factions
  const dismissedCount = factions.filter(f => checkDismissed(f.id)).length;
  
  // Compact mode: show faction list OR faction detail (same panel)
  if (compact) {
    const selectedFaction = selectedFactionId ? FACTION_DATA[selectedFactionId] : null;
    
    // Show faction detail view
    if (selectedFaction) {
      return (
        <CompactFactionDetail
          faction={selectedFaction}
          standing={factionStandings[selectedFactionId] ?? STANDING_CONSTANTS.STARTING}
          playerGold={playerGold}
          availableTime={availableTime}
          onBack={handleBackToList}
          onAttemptEvent={onAttemptEvent}
          onTalkToSponsor={handleTalkToSponsor}
          isRotated={isRotated}
        />
      );
    }
    
    // Show faction list
    return (
      <div className={`sponsor-hub-compact ${isRotated ? 'rotated' : ''}`}>
        <p className="compact-subtitle">
          Select a sponsor to visit
        </p>
        
        <div className="sponsor-list-compact">
          {factions.map(faction => (
            <CompactSponsorRow
              key={faction.id}
              faction={faction}
              standing={factionStandings[faction.id] ?? STANDING_CONSTANTS.STARTING}
              onClick={handleSelectFactionCompact}
              hasActiveMission={activeMissionFaction === faction.id}
              isDismissed={checkDismissed(faction.id)}
            />
          ))}
        </div>
        
        {dismissedCount > 0 && (
          <div className="dismissed-notice-compact">
            ⚠️ {dismissedCount} faction{dismissedCount > 1 ? 's' : ''} dismissed - tap to regain favor
          </div>
        )}
      </div>
    );
  }
  
  // Full mode: show grid with large cards
  return (
    <div className={`sponsor-hub-panel ${isRotated ? 'rotated' : ''}`}>
      <div className="sponsor-hub-header">
        <h2 className="sponsor-hub-title">🏛️ Arena Sponsors</h2>
        <p className="sponsor-hub-subtitle">
          Select a faction to visit and choose missions
        </p>
        {dismissedCount > 0 && (
          <div className="dismissed-notice">
            <span className="notice-icon">⚠️</span>
            <span className="notice-text">
              {dismissedCount} faction{dismissedCount > 1 ? 's' : ''} dismissed - inquire to regain favor
            </span>
          </div>
        )}
        {activeMissionFaction && (
          <div className="active-mission-notice">
            <span className="notice-icon">🎯</span>
            <span className="notice-text">
              Active mission with {FACTION_DATA[activeMissionFaction]?.shortName}
            </span>
          </div>
        )}
      </div>
      
      <div className="sponsor-grid">
        {factions.map(faction => (
          <SponsorCard
            key={faction.id}
            faction={faction}
            standing={factionStandings[faction.id] ?? STANDING_CONSTANTS.STARTING}
            onClick={handleSelectSponsor}
            onInquire={handleInquireSponsor}
            hasActiveMission={activeMissionFaction === faction.id}
            isDismissed={checkDismissed(faction.id)}
            isHostile={checkHostile(faction.id)}
          />
        ))}
      </div>
      
      <div className="sponsor-hub-footer">
        <button className="close-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
});

SponsorHubPanel.displayName = 'SponsorHubPanel';

export default SponsorHubPanel;
