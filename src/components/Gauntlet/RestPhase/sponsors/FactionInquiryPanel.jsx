/**
 * FactionInquiryPanel.jsx - Reputation Recovery for Dismissed Factions
 * 
 * When a faction has dismissed the party (standing <= 0), this panel
 * shows available inquiry events to regain favor.
 */

import React, { memo, useState, useCallback } from 'react';
import { FACTION_DATA, getStandingColor, getStandingLabel } from './SponsorDialogueData';
import SponsorIcon from './SponsorIcon';
import { 
  getAvailableInquiryEvents, 
  getFactionLore, 
  getDismissalFlavorText,
  INQUIRY_TYPES 
} from './SponsorEventsData';
import './FactionInquiryPanel.css';

const InquiryTypeIcon = ({ type }) => {
  switch (type) {
    case INQUIRY_TYPES.RESEARCH:
      return <span className="inquiry-type-icon">📚</span>;
    case INQUIRY_TYPES.CONTACTS:
      return <span className="inquiry-type-icon">🗣️</span>;
    case INQUIRY_TYPES.OFFERING:
      return <span className="inquiry-type-icon">🎁</span>;
    case INQUIRY_TYPES.CHALLENGE:
      return <span className="inquiry-type-icon">⚔️</span>;
    default:
      return <span className="inquiry-type-icon">❓</span>;
  }
};

const EventCard = memo(({ 
  event, 
  faction, 
  playerGold = 0, 
  onAttempt, 
  disabled = false 
}) => {
  const canAfford = !event.cost?.gold || playerGold >= event.cost.gold;
  const hasRequiredItem = !event.cost?.item; // Simplified - would check inventory
  const canAttempt = canAfford && hasRequiredItem && !disabled;
  
  const handleAttempt = useCallback(() => {
    if (canAttempt && onAttempt) {
      onAttempt(event);
    }
  }, [canAttempt, event, onAttempt]);
  
  return (
    <div 
      className={`inquiry-event-card ${canAttempt ? '' : 'disabled'} ${event.type}`}
      style={{ 
        '--faction-color': faction.colors.primary,
        '--faction-secondary': faction.colors.secondary 
      }}
    >
      <div className="event-header">
        <InquiryTypeIcon type={event.type} />
        <h4 className="event-name">{event.name}</h4>
        <span className="event-gain">+{event.standingGain} 🤝</span>
      </div>
      
      <p className="event-description">{event.description}</p>
      
      <div className="event-details">
        {/* Cost */}
        {(event.cost?.gold > 0 || event.cost?.item) && (
          <div className="event-cost">
            <span className="cost-label">Cost:</span>
            {event.cost?.gold > 0 && (
              <span className={`cost-gold ${canAfford ? '' : 'insufficient'}`}>
                {event.cost.gold} GP
              </span>
            )}
            {event.cost?.item && (
              <span className="cost-item">+ {event.cost.item.replace(/_/g, ' ')}</span>
            )}
          </div>
        )}
        
        {/* Skill Check */}
        {event.skillCheck && (
          <div className="event-skill-check">
            <span className="skill-label">
              {event.skillCheck.savingThrow ? 'Save:' : 'Check:'} 
            </span>
            <span className="skill-name">
              {event.skillCheck.skill.charAt(0).toUpperCase() + event.skillCheck.skill.slice(1)}
            </span>
            <span className="skill-dc">DC {event.skillCheck.dc}</span>
          </div>
        )}
        
        {/* Risk */}
        {event.risk && (
          <div className="event-risk">
            <span className="risk-icon">⚠️</span>
            <span className="risk-text">
              Risk: {event.risk.damage} {event.risk.damageType} damage
            </span>
          </div>
        )}
        
        {/* Side Effects */}
        {event.sideEffect && (
          <div className="event-side-effect">
            <span className="side-effect-icon">💫</span>
            <span className="side-effect-text">
              {event.sideEffect.condition && `May cause: ${event.sideEffect.condition}`}
              {event.sideEffect.temporaryHP && `Temporary HP change: ${event.sideEffect.temporaryHP}`}
            </span>
          </div>
        )}
        
        {/* Consequences */}
        {event.consequences && (
          <div className="event-consequences">
            <span className="consequences-icon">⚖️</span>
            <span className="consequences-text">
              Rival penalty: {event.consequences.rivalPenalty} with {event.consequences.rivalFaction.replace(/_/g, ' ')}
            </span>
          </div>
        )}
      </div>
      
      <button 
        className="attempt-btn"
        onClick={handleAttempt}
        disabled={!canAttempt}
      >
        {!canAfford ? 'Not Enough Gold' : 
         !hasRequiredItem ? 'Missing Item' : 
         disabled ? 'Already Attempted' :
         event.skillCheck ? 'Attempt Check' : 'Make Offering'}
      </button>
    </div>
  );
});

EventCard.displayName = 'EventCard';

const FactionInquiryPanel = memo(({ 
  factionId,
  standing,
  playerGold = 0,
  playerCharacter = null,
  onAttemptEvent,
  onClose,
  isRotated = false
}) => {
  const [selectedType, setSelectedType] = useState(null);
  const [attemptedEvents, setAttemptedEvents] = useState(new Set());
  
  const faction = FACTION_DATA[factionId];
  const lore = getFactionLore(factionId);
  const availableEvents = getAvailableInquiryEvents(factionId, standing);
  const dismissalMessage = getDismissalFlavorText(factionId, standing);
  
  const standingColor = getStandingColor(standing);
  const standingLabel = getStandingLabel(standing);
  
  // Filter events by type if selected
  const filteredEvents = selectedType 
    ? availableEvents.filter(e => e.type === selectedType)
    : availableEvents;
  
  // Calculate standing needed to regain access
  const standingToAccess = Math.max(0, 1 - standing);
  
  const handleAttemptEvent = useCallback((event) => {
    if (onAttemptEvent) {
      onAttemptEvent(event);
      setAttemptedEvents(prev => new Set([...prev, event.id]));
    }
  }, [onAttemptEvent]);
  
  if (!faction) {
    return (
      <div className="faction-inquiry-panel error">
        <p>Unknown faction</p>
        <button onClick={onClose}>Close</button>
      </div>
    );
  }
  
  return (
    <div 
      className={`faction-inquiry-panel ${isRotated ? 'rotated' : ''}`}
      style={{ 
        '--faction-color': faction.colors.primary,
        '--faction-secondary': faction.colors.secondary,
        '--faction-glow': faction.colors.glow
      }}
    >
      {/* Header */}
      <div className="inquiry-header">
        <div className="faction-identity">
          <SponsorIcon faction={faction} className="faction-icon" />
          <div className="faction-info">
            <h2 className="faction-name">{faction.shortName}</h2>
            <span className="faction-theme">{faction.theme}</span>
          </div>
        </div>
        
        <div className="standing-display">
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
            {standingLabel}
          </span>
        </div>
        
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>
      
      {/* Dismissal Notice */}
      <div className="dismissal-notice">
        <div className="dismissal-icon">
          {standing <= -7 ? '💀' : standing <= -4 ? '😤' : '🚫'}
        </div>
        <div className="dismissal-content">
          <p className="dismissal-message">{dismissalMessage}</p>
          <p className="access-requirement">
            Need <strong>+{standingToAccess}</strong> standing to regain access
          </p>
        </div>
      </div>
      
      {/* Lore Section */}
      {lore && (
        <div className="lore-section">
          <h3 className="lore-title">{lore.title}</h3>
          <p className="lore-description">{lore.description}</p>
          <div className="lore-hints">
            <span className="hints-label">💡 Hints:</span>
            <ul className="hints-list">
              {lore.hints.map((hint, idx) => (
                <li key={idx}>{hint}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
      
      {/* Type Filter */}
      <div className="type-filter">
        <button 
          className={`filter-btn ${selectedType === null ? 'active' : ''}`}
          onClick={() => setSelectedType(null)}
        >
          All
        </button>
        <button 
          className={`filter-btn ${selectedType === INQUIRY_TYPES.OFFERING ? 'active' : ''}`}
          onClick={() => setSelectedType(INQUIRY_TYPES.OFFERING)}
        >
          🎁 Offerings
        </button>
        <button 
          className={`filter-btn ${selectedType === INQUIRY_TYPES.CHALLENGE ? 'active' : ''}`}
          onClick={() => setSelectedType(INQUIRY_TYPES.CHALLENGE)}
        >
          ⚔️ Challenges
        </button>
        <button 
          className={`filter-btn ${selectedType === INQUIRY_TYPES.RESEARCH ? 'active' : ''}`}
          onClick={() => setSelectedType(INQUIRY_TYPES.RESEARCH)}
        >
          📚 Research
        </button>
        <button 
          className={`filter-btn ${selectedType === INQUIRY_TYPES.CONTACTS ? 'active' : ''}`}
          onClick={() => setSelectedType(INQUIRY_TYPES.CONTACTS)}
        >
          🗣️ Contacts
        </button>
      </div>
      
      {/* Events List */}
      <div className="events-container">
        {filteredEvents.length === 0 ? (
          <div className="no-events">
            <span className="no-events-icon">😔</span>
            <p>No inquiry options available at your current standing.</p>
            <p className="no-events-hint">
              Your standing is too low for any available reconciliation attempts.
            </p>
          </div>
        ) : (
          <div className="events-grid">
            {filteredEvents.map(event => (
              <EventCard
                key={event.id}
                event={event}
                faction={faction}
                playerGold={playerGold}
                onAttempt={handleAttemptEvent}
                disabled={attemptedEvents.has(event.id)}
              />
            ))}
          </div>
        )}
      </div>
      
      {/* Footer */}
      <div className="inquiry-footer">
        <div className="gold-display">
          <span className="gold-icon">💰</span>
          <span className="gold-amount">{playerGold} GP</span>
        </div>
        <button className="back-btn" onClick={onClose}>
          ← Back to Sponsors
        </button>
      </div>
    </div>
  );
});

FactionInquiryPanel.displayName = 'FactionInquiryPanel';

export default FactionInquiryPanel;
