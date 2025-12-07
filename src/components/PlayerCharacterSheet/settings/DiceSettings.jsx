import React from 'react';

/**
 * DiceSettings - Dice rolling preferences for character sheet
 * Phase 14: Settings Panel
 */
const DiceSettings = ({ settings, onChange }) => {
  return (
    <div className="settings-section">
      <h3>Dice Settings</h3>
      
      {/* Auto-Roll */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.autoRoll || false}
            onChange={(e) => onChange('autoRoll', e.target.checked)}
          />
          <span>Auto-Roll</span>
        </label>
        <p className="settings-help-text">
          Automatically roll dice on action click without confirmation
        </p>
      </div>
      
      {/* Show Results */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.showResults !== false}
            onChange={(e) => onChange('showResults', e.target.checked)}
          />
          <span>Show Dice Results</span>
        </label>
        <p className="settings-help-text">
          Display detailed breakdown of dice rolls
        </p>
      </div>
      
      {/* Critical Notifications */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.critNotifications !== false}
            onChange={(e) => onChange('critNotifications', e.target.checked)}
          />
          <span>Critical Hit/Miss Notifications</span>
        </label>
        <p className="settings-help-text">
          Show visual feedback on natural 1s and 20s
        </p>
      </div>
      
      {/* Advantage Quick Toggle */}
      <div className="settings-group">
        <label className="settings-checkbox-label">
          <input
            type="checkbox"
            checked={settings.advantageQuickToggle !== false}
            onChange={(e) => onChange('advantageQuickToggle', e.target.checked)}
          />
          <span>Quick Advantage/Disadvantage Toggle</span>
        </label>
        <p className="settings-help-text">
          Enable quick access buttons for advantage/disadvantage rolls
        </p>
      </div>
    </div>
  );
};

export default DiceSettings;