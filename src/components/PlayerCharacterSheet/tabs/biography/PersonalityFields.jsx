import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';
import { BiographyStyles } from '../BiographyTab';

/**
 * PersonalityFields - D&D 5e Personality Traits, Ideals, Bonds, and Flaws
 * Phase 12: Biography Tab
 */
const PersonalityFields = ({ character }) => {
  const { dispatch } = useGame();
  const [editingField, setEditingField] = useState(null);

  const handleFieldUpdate = (field, value) => {
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: `background.${field}`,
        value
      }
    });
  };

  const handleBlur = () => {
    setEditingField(null);
  };

  const renderField = (fieldKey, label, placeholder) => {
    // Handle both object and string formats for background data
    let value = '';
    if (character.background) {
      if (typeof character.background === 'object') {
        // If background is an object, get the specific field
        value = character.background[fieldKey] || '';
        // Ensure we only render strings
        if (typeof value !== 'string') {
          value = '';
        }
      } else if (typeof character.background === 'string') {
        // If background is a string, use it for all fields
        value = '';
      }
    }
    
    const isEditing = editingField === fieldKey;

    return (
      <div className="pc-bio-personality-field">
        <label className="pc-bio-field-label" style={BiographyStyles.fieldLabel}>{label}</label>
        <textarea
          className="pc-bio-textarea"
          style={BiographyStyles.textarea}
          value={value}
          onChange={(e) => handleFieldUpdate(fieldKey, e.target.value)}
          onFocus={() => setEditingField(fieldKey)}
          onBlur={handleBlur}
          placeholder={placeholder}
          rows={3}
        />
      </div>
    );
  };

  return (
    <div className="pc-bio-personality-section" style={BiographyStyles.section}>
      <h3 className="pc-bio-section-title" style={BiographyStyles.sectionTitle}>Personality</h3>
      
      {renderField(
        'trait',
        'Personality Traits',
        'Describe your character\'s personality traits...'
      )}
      
      {renderField(
        'ideal',
        'Ideals',
        'What does your character believe in?'
      )}
      
      {renderField(
        'bond',
        'Bonds',
        'Who or what is your character connected to?'
      )}
      
      {renderField(
        'flaw',
        'Flaws',
        'What are your character\'s weaknesses?'
      )}
    </div>
  );
};

export default PersonalityFields;