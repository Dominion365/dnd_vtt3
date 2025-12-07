import React from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';
import { BiographyStyles } from '../BiographyTab';

/**
 * AppearanceSection - Character appearance details
 * Phase 12: Biography Tab
 */
const AppearanceSection = ({ character }) => {
  const { dispatch } = useGame();

  const handleFieldUpdate = (field, value) => {
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: `appearance.${field}`,
        value
      }
    });
  };

  const appearance = character.appearance || {};

  return (
    <div className="pc-bio-appearance-section" style={BiographyStyles.section}>
      <h3 className="pc-bio-section-title" style={BiographyStyles.sectionTitle}>Appearance</h3>
      
      <div className="pc-bio-appearance-grid">
        <div className="pc-bio-field-group">
          <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Age</label>
          <input
            type="text"
            className="pc-bio-input pc-bio-input-small"
            style={BiographyStyles.input}
            value={appearance.age || ''}
            onChange={(e) => handleFieldUpdate('age', e.target.value)}
            placeholder="28"
          />
        </div>

        <div className="pc-bio-field-group">
          <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Height</label>
          <input
            type="text"
            className="pc-bio-input pc-bio-input-small"
            style={BiographyStyles.input}
            value={appearance.height || ''}
            onChange={(e) => handleFieldUpdate('height', e.target.value)}
            placeholder="6'2&quot;"
          />
        </div>

        <div className="pc-bio-field-group">
          <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Weight</label>
          <input
            type="text"
            className="pc-bio-input pc-bio-input-small"
            style={BiographyStyles.input}
            value={appearance.weight || ''}
            onChange={(e) => handleFieldUpdate('weight', e.target.value)}
            placeholder="190 lbs"
          />
        </div>

        <div className="pc-bio-field-group">
          <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Eyes</label>
          <input
            type="text"
            className="pc-bio-input pc-bio-input-small"
            style={BiographyStyles.input}
            value={appearance.eyes || ''}
            onChange={(e) => handleFieldUpdate('eyes', e.target.value)}
            placeholder="Brown"
          />
        </div>

        <div className="pc-bio-field-group">
          <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Skin</label>
          <input
            type="text"
            className="pc-bio-input pc-bio-input-small"
            style={BiographyStyles.input}
            value={appearance.skin || ''}
            onChange={(e) => handleFieldUpdate('skin', e.target.value)}
            placeholder="Tan"
          />
        </div>

        <div className="pc-bio-field-group">
          <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Hair</label>
          <input
            type="text"
            className="pc-bio-input pc-bio-input-small"
            style={BiographyStyles.input}
            value={appearance.hair || ''}
            onChange={(e) => handleFieldUpdate('hair', e.target.value)}
            placeholder="Black"
          />
        </div>
      </div>

      <div className="pc-bio-field-group pc-bio-field-full">
        <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Physical Description</label>
        <textarea
          className="pc-bio-textarea"
          style={BiographyStyles.textarea}
          value={appearance.description || ''}
          onChange={(e) => handleFieldUpdate('description', e.target.value)}
          placeholder="Describe your character's physical appearance..."
          rows={4}
        />
      </div>
    </div>
  );
};

export default AppearanceSection;