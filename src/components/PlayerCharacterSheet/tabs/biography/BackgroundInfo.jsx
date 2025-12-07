import React from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';
import { BiographyStyles } from '../BiographyTab';

/**
 * BackgroundInfo - Character background and alignment
 * Phase 12: Biography Tab
 */
const BackgroundInfo = ({ character }) => {
  const { dispatch } = useGame();

  const handleBackgroundUpdate = (field, value) => {
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: `background.${field}`,
        value
      }
    });
  };

  const alignments = [
    { value: 'LG', label: 'Lawful Good' },
    { value: 'NG', label: 'Neutral Good' },
    { value: 'CG', label: 'Chaotic Good' },
    { value: 'LN', label: 'Lawful Neutral' },
    { value: 'N', label: 'True Neutral' },
    { value: 'CN', label: 'Chaotic Neutral' },
    { value: 'LE', label: 'Lawful Evil' },
    { value: 'NE', label: 'Neutral Evil' },
    { value: 'CE', label: 'Chaotic Evil' }
  ];

  const commonBackgrounds = [
    'Acolyte', 'Charlatan', 'Criminal', 'Entertainer', 'Folk Hero',
    'Guild Artisan', 'Hermit', 'Noble', 'Outlander', 'Sage',
    'Sailor', 'Soldier', 'Urchin', 'Custom'
  ];

  const backgroundName = character.background?.name || '';
  const alignment = character.alignment || 'N';

  return (
    <div className="pc-bio-background-section" style={BiographyStyles.section}>
      <h3 className="pc-bio-section-title" style={BiographyStyles.sectionTitle}>Background & Alignment</h3>
      
      <div className="pc-bio-background-grid">
        <div className="pc-bio-field-group">
          <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Background</label>
          <input
            type="text"
            className="pc-bio-input"
            style={BiographyStyles.input}
            list="backgrounds-list"
            value={backgroundName}
            onChange={(e) => handleBackgroundUpdate('name', e.target.value)}
            placeholder="Select or enter background..."
          />
          <datalist id="backgrounds-list">
            {commonBackgrounds.map(bg => (
              <option key={bg} value={bg} />
            ))}
          </datalist>
        </div>

        <div className="pc-bio-field-group">
          <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>Alignment</label>
          <select
            className="pc-bio-select"
            style={BiographyStyles.select}
            value={alignment}
            onChange={(e) => dispatch({
              type: 'UPDATE_PC_FIELD',
              payload: {
                characterId: character.id,
                path: 'alignment',
                value: e.target.value
              }
            })}
          >
            {alignments.map(a => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default BackgroundInfo;