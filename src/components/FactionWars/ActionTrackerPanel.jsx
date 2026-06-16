/**
 * ActionTrackerPanel.jsx — Menu panel showing each character's daily action budget
 * 
 * Features:
 * - Add/remove characters to the faction wars mode
 * - Click portrait to open character sheet
 * - Action pips (available/bonus/spent) per character
 * - Expandable action log
 * - GM bonus action controls
 */

import React, { useState, useCallback, useMemo } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { useGame } from '../../context/GameContext/index.js';
import { getRemainingActions, BASE_ACTIONS_PER_DAY } from './ActionEconomy';
import './FactionWars.css';

const ActionTrackerPanel = () => {
    const factionWars = useFactionWars();
    const { state: gameState, openPCSheet } = useGame();
    const [expanded, setExpanded] = useState(false);
    const [expandedChar, setExpandedChar] = useState(null);
    const [bonusAmount, setBonusAmount] = useState(1);
    const [showAddPicker, setShowAddPicker] = useState(false);

    const assignedIds = factionWars.state.assignedCharacters || [];
    const characterActions = factionWars.state.characterActions || {};

    // All player characters from the game
    const allCharacters = useMemo(() => {
        if (!gameState.playerCharacters) return [];
        return Array.from(gameState.playerCharacters.entries());
    }, [gameState.playerCharacters]);

    // Characters assigned to faction wars
    const assignedCharacters = useMemo(() => {
        return allCharacters.filter(([id]) => assignedIds.includes(id));
    }, [allCharacters, assignedIds]);

    // Characters available to add (not yet assigned)
    const availableToAdd = useMemo(() => {
        return allCharacters.filter(([id]) => !assignedIds.includes(id));
    }, [allCharacters, assignedIds]);

    const handleAddCharacter = useCallback((charId) => {
        factionWars.assignCharacter(charId);
        factionWars.logActivity({
            type: 'system',
            icon: '➕',
            text: `${gameState.playerCharacters?.get?.(charId)?.name || 'Character'} joined the faction wars`,
        });
        setShowAddPicker(false);
    }, [factionWars, gameState.playerCharacters]);

    const handleRemoveCharacter = useCallback((charId) => {
        const name = gameState.playerCharacters?.get?.(charId)?.name || 'Character';
        factionWars.removeCharacter(charId);
        factionWars.logActivity({
            type: 'system',
            icon: '➖',
            text: `${name} left the faction wars`,
        });
    }, [factionWars, gameState.playerCharacters]);

    const handleGrantBonus = useCallback((charId) => {
        factionWars.grantBonusActions(charId, bonusAmount, 'GM granted');
        factionWars.logActivity({
            type: 'bonus',
            icon: '✨',
            text: `GM granted +${bonusAmount} action${bonusAmount > 1 ? 's' : ''} to ${gameState.playerCharacters?.get?.(charId)?.name || 'Character'}`,
        });
    }, [factionWars, bonusAmount, gameState.playerCharacters]);

    const handleOpenSheet = useCallback((charId) => {
        if (openPCSheet) {
            openPCSheet(charId);
        }
    }, [openPCSheet]);

    const totalActions = assignedCharacters.reduce((sum, [id]) => {
        return sum + getRemainingActions(characterActions[id]);
    }, 0);

    const totalMax = assignedCharacters.reduce((sum, [id]) => {
        const a = characterActions[id];
        return sum + (a ? a.total + a.bonus : BASE_ACTIONS_PER_DAY);
    }, 0);

    return (
        <div className={`action-tracker ${expanded ? 'expanded' : ''}`}>
            {/* Toggle Button */}
            <button
                className="action-tracker-toggle"
                onClick={() => setExpanded(!expanded)}
                title="Action Tracker"
            >
                <span className="action-tracker-icon">⚡</span>
                {!expanded && assignedCharacters.length > 0 && (
                    <span className="action-tracker-summary">
                        {totalActions}/{totalMax}
                    </span>
                )}
            </button>

            {/* Expanded Panel */}
            {expanded && (
                <div className="action-tracker-body">
                    <div className="action-tracker-header">
                        <h3>⚡ Daily Actions</h3>
                        <span className="action-day-label">Day {factionWars.state.daysElapsed + 1}</span>
                    </div>

                    {assignedCharacters.length === 0 ? (
                        <div className="action-tracker-empty">
                            No characters assigned. Click "+" to add characters to the faction wars.
                        </div>
                    ) : (
                        <div className="action-tracker-list">
                            {assignedCharacters.map(([charId, charData]) => {
                                const actions = characterActions[charId] || {
                                    total: BASE_ACTIONS_PER_DAY, spent: 0, bonus: 0, log: [],
                                };
                                const remaining = getRemainingActions(actions);
                                const isExpanded = expandedChar === charId;
                                const totalAvailable = actions.total + actions.bonus;

                                return (
                                    <div key={charId} className="action-char-row">
                                        <div className="action-char-main">
                                            {/* Portrait — click to open sheet */}
                                            <div
                                                className="action-char-portrait clickable"
                                                onClick={() => handleOpenSheet(charId)}
                                                title={`Open ${charData?.name || 'Character'}'s sheet`}
                                            >
                                                {charData?.image ? (
                                                    <img src={charData.image} alt={charData.name || 'Character'} />
                                                ) : (
                                                    <div className="action-char-placeholder">
                                                        {(charData?.name || '?')[0]}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Name + Pips — click to expand log */}
                                            <div
                                                className="action-char-info"
                                                onClick={() => setExpandedChar(isExpanded ? null : charId)}
                                            >
                                                <span className="action-char-name">
                                                    {charData?.name || `Character ${charId}`}
                                                </span>
                                                <div className="action-pips">
                                                    {Array.from({ length: actions.total }, (_, i) => (
                                                        <span
                                                            key={`base-${i}`}
                                                            className={`action-pip ${i < actions.spent ? 'spent' : 'available'}`}
                                                        />
                                                    ))}
                                                    {Array.from({ length: actions.bonus }, (_, i) => {
                                                        const bonusSpent = Math.max(0, actions.spent - actions.total);
                                                        return (
                                                            <span
                                                                key={`bonus-${i}`}
                                                                className={`action-pip bonus ${i < bonusSpent ? 'spent' : ''}`}
                                                            />
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Remaining count */}
                                            <span className={`action-remaining ${remaining === 0 ? 'depleted' : ''}`}>
                                                {remaining}/{totalAvailable}
                                            </span>

                                            {/* Remove button */}
                                            <button
                                                className="action-remove-btn"
                                                onClick={() => handleRemoveCharacter(charId)}
                                                title="Remove from faction wars"
                                            >✕</button>
                                        </div>

                                        {/* Expanded: Action Log + GM Controls */}
                                        {isExpanded && (
                                            <div className="action-char-detail">
                                                {actions.log.length > 0 ? (
                                                    <div className="action-log">
                                                        {actions.log.map((entry, i) => (
                                                            <div key={i} className={`action-log-entry ${entry.cost < 0 ? 'bonus-entry' : ''}`}>
                                                                <span className="log-cost">
                                                                    {entry.cost < 0 ? `+${Math.abs(entry.cost)}` : `-${entry.cost}`}
                                                                </span>
                                                                <span className="log-label">{entry.label}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="action-log-empty">No actions taken today</div>
                                                )}

                                                <div className="action-gm-bonus">
                                                    <label>Grant bonus:</label>
                                                    <select
                                                        value={bonusAmount}
                                                        onChange={e => setBonusAmount(Number(e.target.value))}
                                                    >
                                                        <option value={1}>+1</option>
                                                        <option value={2}>+2</option>
                                                    </select>
                                                    <button
                                                        className="action-grant-btn"
                                                        onClick={() => handleGrantBonus(charId)}
                                                    >
                                                        ✨ Grant
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Add Character Button / Picker */}
                    <div className="action-add-section">
                        {showAddPicker ? (
                            <div className="action-add-picker">
                                {availableToAdd.length === 0 ? (
                                    <span className="action-add-empty">All characters assigned</span>
                                ) : (
                                    availableToAdd.map(([charId, charData]) => (
                                        <button
                                            key={charId}
                                            className="action-add-char-btn"
                                            onClick={() => handleAddCharacter(charId)}
                                        >
                                            {charData?.image ? (
                                                <img src={charData.image} alt={charData.name} className="action-add-portrait" />
                                            ) : (
                                                <span className="action-add-letter">{(charData?.name || '?')[0]}</span>
                                            )}
                                            <span>{charData?.name || charId}</span>
                                        </button>
                                    ))
                                )}
                                <button className="action-add-close" onClick={() => setShowAddPicker(false)}>Cancel</button>
                            </div>
                        ) : (
                            <button
                                className="action-add-btn"
                                onClick={() => setShowAddPicker(true)}
                            >
                                ➕ Add Character
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ActionTrackerPanel;
