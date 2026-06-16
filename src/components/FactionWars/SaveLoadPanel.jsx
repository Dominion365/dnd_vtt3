/**
 * SaveLoadPanel.jsx — Save/Load panel for Faction Wars campaigns
 * 
 * Supports multiple save slots with campaign metadata.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { saveFactionWars, loadFactionWars, listSaves, deleteSave } from './FactionWarsSaveLoad';
import './FactionWars.css';

const SaveLoadPanel = ({ onClose }) => {
    const factionWars = useFactionWars();
    const [saves, setSaves] = useState([]);
    const [saveName, setSaveName] = useState('');
    const [confirmDelete, setConfirmDelete] = useState(null);
    const [confirmLoad, setConfirmLoad] = useState(null);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        setSaves(listSaves());
    }, []);

    const handleSave = useCallback(() => {
        const name = saveName.trim() || `Campaign ${new Date().toLocaleDateString()}`;
        const result = saveFactionWars(name, factionWars.state);
        if (result.success) {
            setMessage({ type: 'success', text: `Saved "${name}" successfully!` });
            setSaves(listSaves());
            setSaveName('');
            factionWars.logActivity({ type: 'system', icon: '💾', text: `Campaign saved as "${name}"` });
        } else {
            setMessage({ type: 'error', text: `Save failed: ${result.error}` });
        }
        setTimeout(() => setMessage(null), 3000);
    }, [saveName, factionWars]);

    const handleLoad = useCallback((save) => {
        const loaded = loadFactionWars(save.slotName);
        if (loaded) {
            factionWars.loadFactionWarsState(loaded);
            setMessage({ type: 'success', text: `Loaded "${save.slotName}"!` });
            setConfirmLoad(null);
        } else {
            setMessage({ type: 'error', text: 'Failed to load save data.' });
        }
        setTimeout(() => setMessage(null), 3000);
    }, [factionWars]);

    const handleDelete = useCallback((save) => {
        deleteSave(save.key);
        setSaves(listSaves());
        setConfirmDelete(null);
        setMessage({ type: 'success', text: `Deleted "${save.slotName}".` });
        setTimeout(() => setMessage(null), 3000);
    }, []);

    return (
        <div className="saveload-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="saveload-panel">
                <div className="saveload-header">
                    <h2>💾 Campaign Save/Load</h2>
                    <button className="pe-close" onClick={onClose}>✕</button>
                </div>

                {/* Status Message */}
                {message && (
                    <div className={`saveload-message ${message.type}`}>
                        {message.text}
                    </div>
                )}

                {/* Save New */}
                <div className="saveload-save-section">
                    <h4>Save Current Campaign</h4>
                    <div className="saveload-save-row">
                        <input
                            type="text"
                            className="saveload-name-input"
                            placeholder="Campaign name..."
                            value={saveName}
                            onChange={(e) => setSaveName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                        />
                        <button className="saveload-save-btn" onClick={handleSave}>
                            💾 Save
                        </button>
                    </div>
                    <div className="saveload-current-info">
                        Day {factionWars.state.daysElapsed + 1} •
                        Phase: {factionWars.state.campaignPhase || 'act1'} •
                        {(factionWars.state.assignedCharacters || []).length} characters
                    </div>
                </div>

                {/* Save Slots */}
                <div className="saveload-slots">
                    <h4>Saved Campaigns ({saves.length})</h4>
                    {saves.length === 0 ? (
                        <div className="saveload-empty">No saved campaigns yet.</div>
                    ) : (
                        saves.map(save => (
                            <div key={save.key} className="saveload-slot">
                                <div className="saveload-slot-info">
                                    <span className="saveload-slot-name">{save.slotName}</span>
                                    <span className="saveload-slot-meta">
                                        Day {save.daysElapsed + 1} •
                                        Phase: {save.campaignPhase || 'act1'} •
                                        {save.assignedCharacterCount} chars •
                                        {new Date(save.savedAt).toLocaleString()}
                                    </span>
                                </div>
                                <div className="saveload-slot-actions">
                                    {confirmLoad === save.key ? (
                                        <>
                                            <span className="saveload-confirm-text">Load this save?</span>
                                            <button className="saveload-yes" onClick={() => handleLoad(save)}>Yes</button>
                                            <button className="saveload-no" onClick={() => setConfirmLoad(null)}>No</button>
                                        </>
                                    ) : confirmDelete === save.key ? (
                                        <>
                                            <span className="saveload-confirm-text">Delete?</span>
                                            <button className="saveload-yes delete" onClick={() => handleDelete(save)}>Yes</button>
                                            <button className="saveload-no" onClick={() => setConfirmDelete(null)}>No</button>
                                        </>
                                    ) : (
                                        <>
                                            <button className="saveload-load-btn" onClick={() => setConfirmLoad(save.key)}>
                                                📂 Load
                                            </button>
                                            <button className="saveload-delete-btn" onClick={() => setConfirmDelete(save.key)}>
                                                🗑️
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default SaveLoadPanel;
