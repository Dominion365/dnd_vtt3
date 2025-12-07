import React from 'react';

/**
 * DisplaySettings - Display preferences for character sheet
 * Phase 14: Settings Panel
 */
const DisplaySettings = ({ settings, onChange }) => {
  return (
    <div className="settings-section">
      <h3>Display Settings</h3>
      
      {/* Font Size */}
      <div className="settings-group">
        <label>Font Size:</label>
        <div className="settings-button-group">
          <button
            className={`settings-size-btn ${settings.fontSize === 'small' ? 'active' : ''}`}
            onClick={() => onChange('fontSize', 'small')}
          >
            S
          </button>
          <button
            className={`settings-size-btn ${settings.fontSize === 'medium' ? 'active' : ''}`}
            onClick={() => onChange('fontSize', 'medium')}
          >
            M
          </button>
          <button
            className={`settings-size-btn ${settings.fontSize === 'large' ? 'active' : ''}`}
            onClick={() => onChange('fontSize', 'large')}
          >
            L
          </button>
        </div>
        <p className="settings-help-text">Adjust text size across the entire sheet</p>
      </div>
      
      {/* Portrait Size */}
      <div className="settings-group">
        <label>Portrait Size:</label>
        <div className="settings-button-group">
          <button
            className={`settings-size-btn ${settings.portraitSize === 'small' ? 'active' : ''}`}
            onClick={() => onChange('portraitSize', 'small')}
          >
            S
          </button>
          <button
            className={`settings-size-btn ${settings.portraitSize === 'medium' ? 'active' : ''}`}
            onClick={() => onChange('portraitSize', 'medium')}
          >
            M
          </button>
          <button
            className={`settings-size-btn ${settings.portraitSize === 'large' ? 'active' : ''}`}
            onClick={() => onChange('portraitSize', 'large')}
          >
            L
          </button>
        </div>
        <p className="settings-help-text">Size of character portrait in sidebar</p>
      </div>
      
      {/* Compact Mode */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.compactMode || false}
            onChange={(e) => onChange('compactMode', e.target.checked)}
          />
          <span>Compact Mode</span>
        </label>
        <p className="settings-help-text">Reduce spacing and padding for a denser layout</p>
      </div>
      
      {/* Show Optional Fields */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.showOptionalFields !== false}
            onChange={(e) => onChange('showOptionalFields', e.target.checked)}
          />
          <span>Show Optional Fields</span>
        </label>
        <p className="settings-help-text">Display advanced fields and details</p>
      </div>

      {/* Show Spellcasting Tab */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.showSpellcasting !== false}
            onChange={(e) => onChange('showSpellcasting', e.target.checked)}
          />
          <span>Show Spellcasting Tab</span>
        </label>
        <p className="settings-help-text">Enable spell management and casting</p>
      </div>
    </div>
  );
};

export default DisplaySettings;