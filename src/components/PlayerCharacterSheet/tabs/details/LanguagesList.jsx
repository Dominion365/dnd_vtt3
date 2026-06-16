import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';

/**
 * LanguagesList - Display and manage known languages
 * Phase 5-6: Details Tab
 */
const LanguagesList = ({ character, isEditMode = false }) => {
  const { dispatch } = useGame();
  const [isAdding, setIsAdding] = useState(false);
  const [newLanguage, setNewLanguage] = useState('');

  const languages = character.proficiencies?.languages || [];

  const addLanguage = () => {
    if (newLanguage.trim()) {
      dispatch({
        type: 'ADD_LANGUAGE',
        payload: { characterId: character.id, language: newLanguage.trim() }
      });
      setNewLanguage('');
      setIsAdding(false);
    }
  };

  const removeLanguage = (language) => {
    dispatch({
      type: 'REMOVE_LANGUAGE',
      payload: { characterId: character.id, language }
    });
  };

  return (
    <div className="pc-languages-list">
      <div className="pc-languages-header">
        <h3>Languages</h3>
        {isEditMode && (
          <button
            className="pc-languages-add-btn"
            onClick={() => setIsAdding(true)}
            title="Add Language"
          >
            +
          </button>
        )}
      </div>
      <div className="pc-languages-items">
        {languages.length === 0 && !isAdding && (
          <div className="pc-languages-empty">No languages known</div>
        )}
        {languages.map((language, index) => {
          // Handle both string and object formats for languages
          const languageName = typeof language === 'string'
            ? language
            : (typeof language === 'object' && language !== null)
              ? Object.keys(language)[0] || 'Unknown Language'
              : String(language);
          
          return (
            <div key={index} className="pc-language-row">
              <span className="pc-language-name">{languageName}</span>
              {isEditMode && (
                <button
                  className="pc-language-remove-btn"
                  onClick={() => removeLanguage(language)}
                  title="Remove"
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
        {isAdding && (
          <div className="pc-language-add-row">
            <input
              type="text"
              className="pc-language-input"
              placeholder="Language name..."
              value={newLanguage}
              onChange={(e) => setNewLanguage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addLanguage()}
              autoFocus
            />
            <button
              className="pc-language-add-confirm-btn"
              onClick={addLanguage}
              title="Add"
            >
              ✓
            </button>
            <button
              className="pc-language-add-cancel-btn"
              onClick={() => {
                setIsAdding(false);
                setNewLanguage('');
              }}
              title="Cancel"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LanguagesList;