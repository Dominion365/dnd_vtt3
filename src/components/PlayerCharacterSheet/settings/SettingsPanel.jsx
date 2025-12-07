import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../../context/GameContext';
import DisplaySettings from './DisplaySettings';
import DiceSettings from './DiceSettings';
import CharacterSettings from './CharacterSettings';
import './SettingsPanel.css';

/**
 * SettingsPanel - Phase 14: Character Settings Modal
 * 
 * Modal panel for configuring character-specific settings including:
 * - Display preferences (font size, compact mode, portrait size)
 * - Dice rolling preferences (auto-roll, notifications, advantage toggle)
 * - Character preferences (rest type, auto-track, confirmations)
 */
const SettingsPanel = ({ character, isOpen, onClose }) => {
  const { dispatch } = useGame();
  const [activeTab, setActiveTab] = useState('display');
  const [localSettings, setLocalSettings] = useState(character.settings || {});
  const [hasChanges, setHasChanges] = useState(false);
  
  if (!isOpen) return null;
  
  // Handle setting updates
  const handleSettingChange = (category, key, value) => {
    setLocalSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
    setHasChanges(true);
  };
  
  // Save settings to character
  const handleSave = () => {
    dispatch({
      type: 'UPDATE_PC_SETTINGS',
      payload: {
        characterId: character.id,
        settings: localSettings
      }
    });
    setHasChanges(false);
    onClose();
  };
  
  // Cancel changes
  const handleCancel = () => {
    setLocalSettings(character.settings || {});
    setHasChanges(false);
    onClose();
  };
  
  // Reset to defaults
  const handleResetDefaults = () => {
    const defaultSettings = {
      display: {
        fontSize: 'medium',
        compactMode: false,
        showOptionalFields: true,
        portraitSize: 'medium'
      },
      dice: {
        autoRoll: false,
        showResults: true,
        critNotifications: true,
        advantageQuickToggle: true
      },
      character: {
        defaultRestType: 'long',
        autoTrackResources: true,
        autoCalculate: true,
        confirmActions: false
      },
      advanced: {
        debugMode: false,
        enableCustomScripts: false
      }
    };
    setLocalSettings(defaultSettings);
    setHasChanges(true);
  };
  
  // Render tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'display':
        return (
          <DisplaySettings
            settings={localSettings.display || {}}
            onChange={(key, value) => handleSettingChange('display', key, value)}
          />
        );
      case 'dice':
        return (
          <DiceSettings
            settings={localSettings.dice || {}}
            onChange={(key, value) => handleSettingChange('dice', key, value)}
          />
        );
      case 'character':
        return (
          <CharacterSettings
            settings={localSettings.character || {}}
            onChange={(key, value) => handleSettingChange('character', key, value)}
            characterId={character.id}
          />
        );
      case 'advanced':
        return (
          <div className="settings-section">
            <h3>Advanced Settings</h3>
            <div className="settings-group">
              <label className="settings-checkbox-label">
                <input
                  type="checkbox"
                  checked={localSettings.advanced?.debugMode || false}
                  onChange={(e) => handleSettingChange('advanced', 'debugMode', e.target.checked)}
                />
                <span>Debug Mode</span>
              </label>
              <p className="settings-help-text">Show internal data and debug information</p>
            </div>
            <div className="settings-group">
              <label className="settings-checkbox-label">
                <input
                  type="checkbox"
                  checked={localSettings.advanced?.enableCustomScripts || false}
                  onChange={(e) => handleSettingChange('advanced', 'enableCustomScripts', e.target.checked)}
                />
                <span>Enable Custom Scripts</span>
              </label>
              <p className="settings-help-text">Allow user-defined macros and automation</p>
            </div>
          </div>
        );
      default:
        return null;
    }
  };
  
  return createPortal(
    <>
      {/* Backdrop */}
      <div className="settings-backdrop" onClick={handleCancel} />
      
      {/* Modal */}
      <div className="settings-panel" style={{ zIndex: 99999 }}>
        {/* Header */}
        <div className="settings-header">
          <h2>⚙️ Character Settings</h2>
          <button
            className="settings-close-btn"
            onClick={handleCancel}
            title="Close"
          >
            ×
          </button>
        </div>
        
        {/* Tab Navigation */}
        <div className="settings-tabs">
          <button
            className={`settings-tab ${activeTab === 'display' ? 'active' : ''}`}
            onClick={() => setActiveTab('display')}
          >
            Display
          </button>
          <button
            className={`settings-tab ${activeTab === 'dice' ? 'active' : ''}`}
            onClick={() => setActiveTab('dice')}
          >
            Dice
          </button>
          <button
            className={`settings-tab ${activeTab === 'character' ? 'active' : ''}`}
            onClick={() => setActiveTab('character')}
          >
            Character
          </button>
          <button
            className={`settings-tab ${activeTab === 'advanced' ? 'active' : ''}`}
            onClick={() => setActiveTab('advanced')}
          >
            Advanced
          </button>
        </div>
        
        {/* Content Area */}
        <div className="settings-content">
          {renderTabContent()}
        </div>
        
        {/* Footer */}
        <div className="settings-footer">
          <button
            className="settings-btn reset"
            onClick={handleResetDefaults}
          >
            Reset Defaults
          </button>
          <div className="settings-footer-right">
            <button
              className="settings-btn cancel"
              onClick={handleCancel}
            >
              Cancel
            </button>
            <button
              className="settings-btn save"
              onClick={handleSave}
              disabled={!hasChanges}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

export default SettingsPanel;