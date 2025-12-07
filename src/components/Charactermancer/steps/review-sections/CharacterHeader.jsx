import React from 'react';
import { useMemo } from 'react';

const CharacterHeader = ({ state, onEdit }) => {
  const name = state.step7_personalization?.identity?.name || 'Unnamed Hero';
  const race = state.step3_species?.species?.name || 'Unknown';
  const subrace = state.step3_species?.subrace || '';
  const fullRace = subrace ? `${race} (${subrace})` : race;
  const className = state.step5_class?.characterClass?.name || 'Unknown';
  const background = state.step4_background?.background?.name || 'Unknown';
  const alignment = state.step7_personalization?.identity?.alignment || 'Unaligned';
  const portrait = state.step7_personalization?.images?.portrait;
  const level = 1;

  return (
    <div className="review-section character-header">
      <div className="header-content">
        <div className="portrait-section">
          {portrait ? (
            <img src={portrait} alt="Character Portrait" className="character-portrait" />
          ) : (
            <div className="portrait-placeholder">
              No Portrait
            </div>
          )}
        </div>
        <div className="header-info">
          <h2 className="character-name">{name}</h2>
          <div className="character-identity">
            <span className="identity-race">{fullRace}</span>
            <span className="identity-class">{className}</span>
            <span className="identity-level">Level {level}</span>
          </div>
          <div className="character-details">
            <span className="detail-alignment">{alignment}</span>
            <span className="detail-separator">•</span>
            <span className="detail-background">{background}</span>
          </div>
          <button 
            className="review-section-edit" 
            onClick={onEdit}
            aria-label="Edit character identity and personalization"
            title="Edit Personalization (Step 7)"
          >
            ✏️ Edit
          </button>
        </div>
      </div>
    </div>
  );
};

CharacterHeader.displayName = 'CharacterHeader';

export default CharacterHeader;
