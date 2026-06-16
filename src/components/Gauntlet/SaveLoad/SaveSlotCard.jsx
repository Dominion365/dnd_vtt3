/**
 * SaveSlotCard.jsx
 * 
 * Individual save slot display card showing save metadata
 */

import React from 'react';
import { formatPlayTime, formatTimestamp } from './SaveLoadMenu';
import './SaveSlotCard.css';

const SaveSlotCard = ({
  slot,
  label,
  saveData,
  isSelected,
  isAutoSave,
  mode,
  onClick,
  onDelete,
  confirmDelete,
  onCancelDelete
}) => {
  const isEmpty = !saveData;
  
  // Get class icons for display
  const getClassIcon = (className) => {
    const classIcons = {
      'Fighter': '⚔️',
      'Wizard': '🔮',
      'Cleric': '✝️',
      'Rogue': '🗡️',
      'Ranger': '🏹',
      'Paladin': '🛡️',
      'Barbarian': '🪓',
      'Bard': '🎵',
      'Druid': '🌿',
      'Monk': '👊',
      'Sorcerer': '✨',
      'Warlock': '👁️'
    };
    return classIcons[className] || '👤';
  };
  
  return (
    <div 
      className={`save-slot-card ${isSelected ? 'selected' : ''} ${isEmpty ? 'empty' : ''} ${isAutoSave ? 'autosave' : ''}`}
      onClick={onClick}
    >
      {/* Slot Label */}
      <div className="slot-label">
        {isAutoSave && <span className="autosave-icon">🔄</span>}
        {label}
      </div>
      
      {isEmpty ? (
        /* Empty Slot */
        <div className="empty-slot-content">
          <div className="empty-icon">📁</div>
          <div className="empty-text">
            {mode === 'save' ? 'Empty Slot' : 'No Save Data'}
          </div>
        </div>
      ) : (
        /* Filled Slot */
        <div className="slot-content">
          {/* Save Name */}
          <div className="save-name" title={saveData.saveName}>
            {saveData.saveName}
          </div>
          
          {/* Wave & Gold Info */}
          <div className="save-info-row">
            <span className="wave-info">
              ⚔️ Wave {saveData.wave}
            </span>
            <span className="gold-info">
              💰 {saveData.partyGold || 0} GP
            </span>
          </div>
          
          {/* Character List */}
          <div className="character-list">
            {saveData.characterNames?.map((name, index) => (
              <span key={index} className="character-tag" title={`${name} (${saveData.characterClasses?.[index]})`}>
                {getClassIcon(saveData.characterClasses?.[index])} {name}
              </span>
            ))}
          </div>
          
          {/* Time Info */}
          <div className="save-time-row">
            <span className="play-time" title="Play time">
              ⏱️ {formatPlayTime(saveData.playTime || 0)}
            </span>
            <span className="save-date" title={new Date(saveData.timestamp).toLocaleString()}>
              {formatTimestamp(saveData.timestamp)}
            </span>
          </div>
          
          {/* Delete Button */}
          {!isAutoSave && (
            <div className="delete-section">
              {confirmDelete ? (
                <div className="delete-confirm">
                  <span>Delete?</span>
                  <button 
                    className="confirm-yes"
                    onClick={(e) => { e.stopPropagation(); onDelete(); }}
                  >
                    Yes
                  </button>
                  <button 
                    className="confirm-no"
                    onClick={(e) => { e.stopPropagation(); onCancelDelete(); }}
                  >
                    No
                  </button>
                </div>
              ) : (
                <button 
                  className="delete-btn"
                  onClick={(e) => { e.stopPropagation(); onDelete(); }}
                  title="Delete save"
                >
                  🗑️
                </button>
              )}
            </div>
          )}
        </div>
      )}
      
      {/* Selection Indicator */}
      {isSelected && (
        <div className="selection-indicator">
          ✓
        </div>
      )}
    </div>
  );
};

export default SaveSlotCard;
