/**
 * FactionQuestPanel.jsx — Quest management UI for Faction Wars
 * 
 * Shows available, active, and completed quests organized by faction.
 */

import React, { useState, useCallback, useMemo } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { FACTIONS, FACTION_IDS } from './FactionWarsData';
import { FACTION_QUESTS, getAvailableQuests } from './FactionQuests';
import './FactionWars.css';

const FactionQuestPanel = ({ onClose }) => {
    const factionWars = useFactionWars();
    const [selectedFaction, setSelectedFaction] = useState(null);
    const [viewingQuest, setViewingQuest] = useState(null);

    const handleAcceptQuest = useCallback((quest, factionId) => {
        factionWars.acceptQuest(factionId, quest.id, quest.tier);
        factionWars.logActivity({
            type: 'quest',
            icon: '📜',
            text: `Accepted quest: "${quest.title}" for the ${FACTIONS[factionId].shortName}`,
        });
        setViewingQuest(null);
    }, [factionWars]);

    const handleAbandonQuest = useCallback((factionId) => {
        factionWars.abandonQuest(factionId);
        factionWars.logActivity({
            type: 'quest',
            icon: '❌',
            text: `Abandoned quest for the ${FACTIONS[factionId].shortName}`,
        });
    }, [factionWars]);

    // Detail view of a specific quest
    if (viewingQuest) {
        const quest = viewingQuest.quest;
        const factionId = viewingQuest.factionId;
        const faction = FACTIONS[factionId];
        const activeQuest = factionWars.state.activeQuests?.[factionId];
        const isActive = activeQuest?.questId === quest.id;

        return (
            <div className="quest-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
                <div className="quest-panel">
                    <div className="quest-detail-header">
                        <button className="quest-back-btn" onClick={() => setViewingQuest(null)}>← Back</button>
                        <h2>{quest.icon} {quest.title}</h2>
                        <button className="pe-close" onClick={onClose}>✕</button>
                    </div>

                    <div className="quest-detail-body">
                        <div className="quest-faction-badge">
                            <img src={faction.icon} alt={faction.shortName} className="quest-faction-icon" />
                            <span>{faction.shortName} — Tier {quest.tier}</span>
                        </div>

                        <p className="quest-briefing">{quest.briefing}</p>

                        <h4>Objectives</h4>
                        <div className="quest-objectives">
                            {quest.objectives.map(obj => {
                                const completed = isActive && activeQuest.progress?.[obj.id];
                                return (
                                    <div key={obj.id} className={`quest-objective ${completed ? 'completed' : ''}`}>
                                        <span className="quest-obj-check">{completed ? '✅' : '⬜'}</span>
                                        <span className="quest-obj-label">{obj.label}</span>
                                        {obj.skill && (
                                            <span className="quest-obj-skill">🎲 {obj.skill} DC {obj.dc}</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <h4>Rewards</h4>
                        <div className="quest-rewards-detail">
                            {quest.rewards.gold && <span className="pe-reward-tag gold">💰 {quest.rewards.gold}g</span>}
                            {quest.rewards.factionStanding && Object.entries(quest.rewards.factionStanding).map(([fid, val]) => (
                                <span key={fid} className={`pe-reward-tag ${val > 0 ? 'positive' : 'negative'}`}>
                                    {FACTIONS[fid]?.shortName} {val > 0 ? `+${val}` : val}
                                </span>
                            ))}
                            {quest.rewards.reputation && Object.entries(quest.rewards.reputation).map(([key, val]) => (
                                <span key={key} className="pe-reward-tag positive">
                                    {key}: +{val}
                                </span>
                            ))}
                            {quest.rewards.special && <span className="pe-reward-tag special">✨ {quest.rewards.special}</span>}
                        </div>

                        {quest.status === 'available' && !isActive && (
                            <button
                                className="pe-proceed-btn"
                                onClick={() => handleAcceptQuest(quest, factionId)}
                            >
                                📜 Accept Quest
                            </button>
                        )}

                        {isActive && (
                            <button
                                className="pe-proceed-btn execute"
                                onClick={() => handleAbandonQuest(factionId)}
                            >
                                ❌ Abandon Quest
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="quest-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="quest-panel">
                <div className="quest-header">
                    <h2>📜 Faction Quests</h2>
                    <button className="pe-close" onClick={onClose}>✕</button>
                </div>

                {/* Faction Tabs */}
                <div className="quest-faction-tabs">
                    {FACTION_IDS.map(fid => {
                        const faction = FACTIONS[fid];
                        const standing = factionWars.state.factionStandings[fid] || 0;
                        const activeQuest = factionWars.state.activeQuests?.[fid];
                        return (
                            <button
                                key={fid}
                                className={`quest-faction-tab ${selectedFaction === fid ? 'active' : ''} ${activeQuest ? 'has-active' : ''}`}
                                onClick={() => setSelectedFaction(selectedFaction === fid ? null : fid)}
                            >
                                <img src={faction.icon} alt={faction.shortName} className="quest-tab-icon" />
                                <span className="quest-tab-name">{faction.shortName}</span>
                                <span className={`quest-tab-standing ${standing > 0 ? 'positive' : standing < 0 ? 'negative' : ''}`}>
                                    {standing > 0 ? `+${standing}` : standing}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Quest List for selected faction */}
                {selectedFaction ? (
                    <div className="quest-list">
                        {(() => {
                            const quests = getAvailableQuests(
                                selectedFaction,
                                factionWars.state.factionStandings[selectedFaction] || 0,
                                factionWars.state.completedQuests,
                                factionWars.state.activeQuests
                            );

                            return quests.map(quest => (
                                <button
                                    key={quest.id}
                                    className={`quest-card ${quest.status}`}
                                    onClick={() => quest.status !== 'locked' && setViewingQuest({ quest, factionId: selectedFaction })}
                                    disabled={quest.status === 'locked'}
                                >
                                    <span className="quest-card-icon">{quest.icon}</span>
                                    <div className="quest-card-info">
                                        <span className="quest-card-title">{quest.title}</span>
                                        <span className="quest-card-meta">
                                            Tier {quest.tier} •
                                            {quest.status === 'completed' ? ' ✅ Completed' :
                                                quest.status === 'active' ? ' 🔶 Active' :
                                                    quest.status === 'available' ? ' ✨ Available' :
                                                        ` 🔒 Requires standing ${quest.requiredStanding}+`}
                                        </span>
                                    </div>
                                    {quest.rewards.gold && (
                                        <span className="quest-card-gold">💰 {quest.rewards.gold}g</span>
                                    )}
                                </button>
                            ));
                        })()}
                    </div>
                ) : (
                    <div className="quest-empty">
                        Select a faction to view available quests.
                    </div>
                )}
            </div>
        </div>
    );
};

export default FactionQuestPanel;
