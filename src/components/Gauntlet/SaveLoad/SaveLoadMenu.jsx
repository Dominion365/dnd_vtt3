/**
 * SaveLoadMenu.jsx
 * 
 * Modal component for saving and loading Gauntlet games
 * Displays save slots with metadata and allows save/load/delete operations
 * Supports 10 manual save slots + 2 alternating autosave slots
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useGauntlet } from '../../../context/GauntletContext';
import { useGame } from '../../../context/GameContext';
import { SAVE_SLOTS } from '../../../systems/GauntletSaveManager';
import SaveSlotCard from './SaveSlotCard';
import './SaveLoadMenu.css';

/**
 * Format play time in HH:MM:SS
 * @param {number} seconds - Total seconds
 * @returns {string} Formatted time string
 */
export function formatPlayTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format timestamp as relative or absolute date
 * @param {number} timestamp - Unix timestamp in ms
 * @returns {string} Formatted date string
 */
export function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays < 7) return `${diffDays} days ago`;
  
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}

const SaveLoadMenu = ({ 
  isOpen, 
  onClose, 
  mode = 'save', // 'save' | 'load'
  localGauntletState = {},
  combatStats = null,
  onLoadComplete = null
}) => {
  const { state } = useGame();
  const { 
    saveGameToSlot, 
    loadGameFromSlot, 
    deleteGameSave,
    getAllSavesInfo,
    restoreFromSave
  } = useGauntlet();
  
  const [saves, setSaves] = useState({});
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saveName, setSaveName] = useState('');
  
  // Load save metadata when menu opens
  useEffect(() => {
    if (isOpen) {
      loadSaveMetadata();
    }
  }, [isOpen]);
  
  const loadSaveMetadata = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const allSaves = await getAllSavesInfo();
      const savesMap = {};
      allSaves.forEach(save => {
        savesMap[save.slot] = save;
      });
      setSaves(savesMap);
    } catch (err) {
      setError('Failed to load saves');
      console.error('[SaveLoadMenu] Error loading saves:', err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleSlotClick = useCallback((slot) => {
    setSelectedSlot(slot);
    setConfirmDelete(null);
    
    // Pre-fill save name for save mode
    if (mode === 'save' && saves[slot]) {
      setSaveName(saves[slot].saveName?.replace(/Auto-Save [AB] - /, '') || '');
    } else {
      setSaveName('');
    }
  }, [mode, saves]);
  
  const handleSave = async () => {
    if (!selectedSlot) return;
    
    setIsSaving(true);
    setError(null);
    
    try {
      const success = await saveGameToSlot(
        selectedSlot,
        state,
        localGauntletState,
        combatStats,
        saveName
      );
      
      if (success) {
        await loadSaveMetadata(); // Refresh the list
        setSelectedSlot(null);
        onClose();
      } else {
        setError('Save failed');
      }
    } catch (err) {
      setError(err.message || 'Save failed');
      console.error('[SaveLoadMenu] Save error:', err);
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleLoad = async () => {
    if (!selectedSlot || !saves[selectedSlot]) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const saveData = await loadGameFromSlot(selectedSlot);
      
      if (saveData) {
        // Restore the gauntlet state
        restoreFromSave(saveData);
        
        // Notify parent component
        if (onLoadComplete) {
          onLoadComplete(saveData);
        }
        
        onClose();
      } else {
        setError('Failed to load save');
      }
    } catch (err) {
      setError(err.message || 'Load failed');
      console.error('[SaveLoadMenu] Load error:', err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleDelete = async (slot) => {
    if (confirmDelete !== slot) {
      setConfirmDelete(slot);
      return;
    }
    
    try {
      const success = await deleteGameSave(slot);
      if (success) {
        await loadSaveMetadata();
        setConfirmDelete(null);
        if (selectedSlot === slot) {
          setSelectedSlot(null);
        }
      }
    } catch (err) {
      setError('Delete failed');
      console.error('[SaveLoadMenu] Delete error:', err);
    }
  };
  
  if (!isOpen) return null;
  
  // 10 manual save slots
  const manualSlots = [
    { id: SAVE_SLOTS.SLOT_1, label: 'Slot 1' },
    { id: SAVE_SLOTS.SLOT_2, label: 'Slot 2' },
    { id: SAVE_SLOTS.SLOT_3, label: 'Slot 3' },
    { id: SAVE_SLOTS.SLOT_4, label: 'Slot 4' },
    { id: SAVE_SLOTS.SLOT_5, label: 'Slot 5' },
    { id: SAVE_SLOTS.SLOT_6, label: 'Slot 6' },
    { id: SAVE_SLOTS.SLOT_7, label: 'Slot 7' },
    { id: SAVE_SLOTS.SLOT_8, label: 'Slot 8' },
    { id: SAVE_SLOTS.SLOT_9, label: 'Slot 9' },
    { id: SAVE_SLOTS.SLOT_10, label: 'Slot 10' }
  ];
  
  // 2 alternating autosave slots
  const autosaveSlots = [
    { id: SAVE_SLOTS.AUTOSAVE_A, label: 'Auto-Save A', isAutoSave: true },
    { id: SAVE_SLOTS.AUTOSAVE_B, label: 'Auto-Save B', isAutoSave: true }
  ];
  
  const isAutosaveSlot = selectedSlot?.startsWith('autosave');
  
  return (
    <div className="save-load-menu-overlay" onClick={onClose}>
      <div className="save-load-menu" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="save-load-header">
          <h2>{mode === 'save' ? '💾 Save Game' : '📂 Load Game'}</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        
        {/* Error Display */}
        {error && (
          <div className="save-load-error">
            ⚠️ {error}
          </div>
        )}
        
        {/* Loading State */}
        {isLoading && Object.keys(saves).length === 0 && (
          <div className="save-load-loading">
            <div className="loading-spinner" />
            Loading saves...
          </div>
        )}
        
        {/* Autosave Slots */}
        <div className="save-slots-section">
          <h3 className="section-label">🔄 Auto-Saves</h3>
          <div className="save-slots-container autosaves">
            {autosaveSlots.map(slot => (
              <SaveSlotCard
                key={slot.id}
                slot={slot.id}
                label={slot.label}
                saveData={saves[slot.id]}
                isSelected={selectedSlot === slot.id}
                isAutoSave={true}
                mode={mode}
                onClick={() => handleSlotClick(slot.id)}
                onDelete={() => handleDelete(slot.id)}
                confirmDelete={confirmDelete === slot.id}
                onCancelDelete={() => setConfirmDelete(null)}
              />
            ))}
          </div>
        </div>
        
        {/* Manual Save Slots */}
        <div className="save-slots-section">
          <h3 className="section-label">💾 Manual Saves</h3>
          <div className="save-slots-container manual-saves">
            {manualSlots.map(slot => (
              <SaveSlotCard
                key={slot.id}
                slot={slot.id}
                label={slot.label}
                saveData={saves[slot.id]}
                isSelected={selectedSlot === slot.id}
                isAutoSave={false}
                mode={mode}
                onClick={() => handleSlotClick(slot.id)}
                onDelete={() => handleDelete(slot.id)}
                confirmDelete={confirmDelete === slot.id}
                onCancelDelete={() => setConfirmDelete(null)}
              />
            ))}
          </div>
        </div>
        
        {/* Save Name Input (for save mode) */}
        {mode === 'save' && selectedSlot && !isAutosaveSlot && (
          <div className="save-name-input-container">
            <label htmlFor="save-name">Save Name:</label>
            <input
              id="save-name"
              type="text"
              value={saveName}
              onChange={e => setSaveName(e.target.value)}
              placeholder="Enter save name (optional)"
              maxLength={50}
            />
          </div>
        )}
        
        {/* Action Buttons */}
        <div className="save-load-actions">
          <button 
            className="cancel-btn"
            onClick={onClose}
          >
            Cancel
          </button>
          
          {mode === 'save' ? (
            <button 
              className="save-btn"
              onClick={handleSave}
              disabled={!selectedSlot || isSaving || isAutosaveSlot}
            >
              {isSaving ? 'Saving...' : 'Save Game'}
            </button>
          ) : (
            <button 
              className="load-btn"
              onClick={handleLoad}
              disabled={!selectedSlot || !saves[selectedSlot] || isLoading}
            >
              {isLoading ? 'Loading...' : 'Load Game'}
            </button>
          )}
        </div>
        
        {/* Warning for overwrite */}
        {mode === 'save' && selectedSlot && saves[selectedSlot] && !isAutosaveSlot && (
          <div className="overwrite-warning">
            ⚠️ This will overwrite the existing save
          </div>
        )}
        
        {/* Auto-save notice */}
        {mode === 'save' && isAutosaveSlot && (
          <div className="autosave-notice">
            ℹ️ Auto-save slots cannot be manually overwritten
          </div>
        )}
      </div>
    </div>
  );
};

export default SaveLoadMenu;
