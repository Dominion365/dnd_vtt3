import React from 'react';
import { useGame } from '../../../context/GameContext';
import { CharacterCalculator } from '../../../utils/characterCalculator';

/**
 * CharacterSettings - Character-specific preferences
 * Phase 14: Settings Panel
 */
const CharacterSettings = ({ settings, onChange, characterId }) => {
  const { dispatch } = useGame();
  
  // Handle manual recalculation
  const handleRecalculate = () => {
    dispatch({
      type: 'RECALCULATE_CHARACTER',
      payload: { characterId }
    });
  };
  return (
    <div className="settings-section">
      <h3>Character Settings</h3>
      
      {/* Default Rest Type */}
      <div className="settings-group">
        <label>Default Rest Type:</label>
        <div className="settings-button-group">
          <button
            className={`settings-rest-btn ${settings.defaultRestType === 'short' ? 'active' : ''}`}
            onClick={() => onChange('defaultRestType', 'short')}
          >
            Short Rest
          </button>
          <button
            className={`settings-rest-btn ${settings.defaultRestType === 'long' ? 'active' : ''}`}
            onClick={() => onChange('defaultRestType', 'long')}
          >
            Long Rest
          </button>
        </div>
        <p className="settings-help-text">
          Preferred rest type for quick rest button
        </p>
      </div>
      
      {/* Auto-Track Resources */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.autoTrackResources !== false}
            onChange={(e) => onChange('autoTrackResources', e.target.checked)}
          />
          <span>Auto-Track Resources</span>
        </label>
        <p className="settings-help-text">
          Automatically decrement spell slots, feature uses, etc.
        </p>
      </div>
      
      {/* Auto-Calculate */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.autoCalculate !== false}
            onChange={(e) => onChange('autoCalculate', e.target.checked)}
          />
          <span>Auto-Calculate Stats</span>
        </label>
        <p className="settings-help-text">
          Recalculate modifiers and derived stats when abilities change
        </p>
        <button
          className="settings-recalculate-btn"
          onClick={handleRecalculate}
          title="Manually recalculate all character stats"
        >
          🔄 Recalculate Now
        </button>
      </div>
      
      {/* Confirm Actions */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.confirmActions || false}
            onChange={(e) => onChange('confirmActions', e.target.checked)}
          />
          <span>Confirm Resource-Consuming Actions</span>
        </label>
        <p className="settings-help-text">
          Ask for confirmation before using spell slots, features, or items
        </p>
      </div>
    </div>
  );
};

export default CharacterSettings;