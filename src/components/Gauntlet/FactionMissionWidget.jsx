/**
 * FactionMissionWidget.jsx - Per-Player Faction Mission Selection
 * 
 * A private widget displayed in each player's HUD for selecting
 * faction missions before combat. Players can choose to keep
 * their selection secret from other players.
 */

import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { getAllFactions, getFaction, getFactionMissions } from './FactionData';
import { 
    getStandingLabel, 
    getStandingColor, 
    formatMissionRewards,
    getMissionDifficultyColor 
} from './FactionMissions';
import './Gauntlet.css';

/**
 * Compact widget shown in player HUD during gauntlet mode
 */
const FactionMissionWidget = ({ characterId, onOpenSelector }) => {
    const { state } = useGame();
    const [isExpanded, setIsExpanded] = useState(false);
    
    // Get player's current mission selection
    const playerMissionState = state.gauntletState?.playerMissions?.[characterId];
    const selectedFaction = playerMissionState?.selectedFaction;
    const selectedMission = playerMissionState?.selectedMission;
    const missionStatus = playerMissionState?.missionStatus || 'pending';
    
    // Get faction and mission details
    const faction = selectedFaction ? getFaction(selectedFaction) : null;
    const mission = faction?.missions.find(m => m.id === selectedMission);
    
    if (!state.gauntletModeActive) return null;
    
    return (
        <div className="faction-mission-widget">
            <div className="mission-widget-header">
                <span className="mission-widget-title">Faction Mission</span>
                <span 
                    className="mission-widget-toggle"
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    {isExpanded ? '▼' : '▶'}
                </span>
            </div>
            
            {selectedFaction && mission ? (
                <div className="mission-widget-content">
                    <div className="mission-faction-name" style={{ color: faction.colors.secondary }}>
                        {faction.shortName}
                    </div>
                    <div className="mission-name">{mission.name}</div>
                    
                    {isExpanded && (
                        <>
                            <div className="mission-description">{mission.description}</div>
                            <div className="mission-status">
                                <span className={`mission-status-indicator ${missionStatus}`}></span>
                                <span className="mission-status-text">
                                    {missionStatus === 'pending' && 'In Progress'}
                                    {missionStatus === 'complete' && 'Complete!'}
                                    {missionStatus === 'failed' && 'Failed'}
                                </span>
                            </div>
                        </>
                    )}
                </div>
            ) : (
                <div className="no-mission-selected">
                    <div>No mission selected</div>
                    <button 
                        className="select-mission-btn"
                        onClick={() => onOpenSelector && onOpenSelector(characterId)}
                    >
                        Choose Mission
                    </button>
                </div>
            )}
        </div>
    );
};

/**
 * Full-screen mission selector modal
 * Opens when player clicks "Choose Mission" in the widget
 */
export const FactionMissionSelector = ({ 
    characterId, 
    isOpen, 
    onClose, 
    onSelectMission 
}) => {
    const { state } = useGame();
    const [selectedFactionId, setSelectedFactionId] = useState(null);
    const [selectedMissionId, setSelectedMissionId] = useState(null);
    const [viewMode, setViewMode] = useState('factions'); // 'factions' or 'missions'
    
    const factions = getAllFactions();
    const factionStandings = state.gauntletState?.factionStandings || {};
    
    if (!isOpen) return null;
    
    const selectedFaction = selectedFactionId ? getFaction(selectedFactionId) : null;
    const missions = selectedFaction ? getFactionMissions(selectedFactionId) : [];
    const standing = factionStandings[selectedFactionId] || 10;
    
    const handleSelectFaction = (factionId) => {
        setSelectedFactionId(factionId);
        setSelectedMissionId(null);
        setViewMode('missions');
    };
    
    const handleSelectMission = (missionId) => {
        setSelectedMissionId(missionId);
    };
    
    const handleConfirm = () => {
        if (selectedFactionId && selectedMissionId) {
            onSelectMission(characterId, selectedFactionId, selectedMissionId);
            onClose();
        }
    };
    
    const handleBack = () => {
        if (viewMode === 'missions') {
            setViewMode('factions');
            setSelectedMissionId(null);
        } else {
            onClose();
        }
    };
    
    return (
        <div className="faction-selector-overlay" onClick={onClose}>
            <div className="faction-selector-container" onClick={e => e.stopPropagation()}>
                <div className="faction-selector-header">
                    <button className="faction-selector-back" onClick={handleBack}>
                        ← {viewMode === 'missions' ? 'Factions' : 'Close'}
                    </button>
                    <h2>{viewMode === 'factions' ? 'Choose Your Patron' : selectedFaction?.name}</h2>
                    <div className="faction-selector-subtitle">
                        {viewMode === 'factions' 
                            ? 'Select a faction to view their missions' 
                            : 'Select a mission to undertake'}
                    </div>
                </div>
                
                <div className="faction-selector-content">
                    {viewMode === 'factions' ? (
                        <div className="faction-grid">
                            {factions.map(faction => {
                                const fStanding = factionStandings[faction.id] || 10;
                                const standingLabel = getStandingLabel(fStanding);
                                const standingColor = getStandingColor(fStanding);
                                const isHostile = fStanding <= -50;
                                
                                return (
                                    <div 
                                        key={faction.id}
                                        className={`faction-selector-card ${isHostile ? 'hostile' : ''}`}
                                        onClick={() => !isHostile && handleSelectFaction(faction.id)}
                                        style={{
                                            '--faction-glow': faction.colors.glow,
                                            '--faction-secondary': faction.colors.secondary
                                        }}
                                    >
                                        <div className="faction-selector-image-wrapper">
                                            <img 
                                                src={faction.image} 
                                                alt={faction.name}
                                                className="faction-selector-image"
                                            />
                                            <div className="faction-selector-overlay-gradient"></div>
                                        </div>
                                        
                                        <div className="faction-selector-info">
                                            <div className="faction-selector-name">{faction.shortName}</div>
                                            <div className="faction-selector-theme">{faction.theme}</div>
                                            <div className="faction-selector-standing">
                                                <span 
                                                    className="standing-badge"
                                                    style={{ 
                                                        backgroundColor: `${standingColor}20`,
                                                        color: standingColor,
                                                        borderColor: `${standingColor}40`
                                                    }}
                                                >
                                                    {standingLabel}
                                                </span>
                                                <span className="standing-number">{fStanding}</span>
                                            </div>
                                            {isHostile && (
                                                <div className="faction-hostile-warning">
                                                    ⚠️ This faction refuses to deal with you
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="mission-selection-view">
                            {/* Faction Info Header */}
                            <div 
                                className="selected-faction-header"
                                style={{ 
                                    '--faction-primary': selectedFaction.colors.primary,
                                    '--faction-secondary': selectedFaction.colors.secondary 
                                }}
                            >
                                <img 
                                    src={selectedFaction.image} 
                                    alt={selectedFaction.name}
                                    className="selected-faction-image"
                                />
                                <div className="selected-faction-info">
                                    <div className="selected-faction-leader">
                                        <span className="leader-title">{selectedFaction.leader.title}</span>
                                        <span className="leader-name">{selectedFaction.leader.name}</span>
                                    </div>
                                    <div className="selected-faction-greeting">
                                        "{selectedFaction.dialogue.greeting}"
                                    </div>
                                </div>
                            </div>
                            
                            {/* Missions Grid */}
                            <div className="missions-grid">
                                {missions.map(mission => {
                                    const isSelected = selectedMissionId === mission.id;
                                    const difficultyColor = getMissionDifficultyColor(mission.difficulty);
                                    const rewardStrings = formatMissionRewards(mission.rewards);
                                    
                                    return (
                                        <div 
                                            key={mission.id}
                                            className={`mission-selector-card ${isSelected ? 'selected' : ''}`}
                                            onClick={() => handleSelectMission(mission.id)}
                                        >
                                            <div className="mission-selector-header">
                                                <span className="mission-selector-name">{mission.name}</span>
                                                <span 
                                                    className="mission-difficulty"
                                                    style={{ 
                                                        backgroundColor: `${difficultyColor}20`,
                                                        color: difficultyColor 
                                                    }}
                                                >
                                                    {mission.difficulty}
                                                </span>
                                            </div>
                                            
                                            <div className="mission-selector-desc">
                                                {mission.description}
                                            </div>
                                            
                                            <div className="mission-selector-rewards">
                                                <span className="rewards-label">Rewards:</span>
                                                <div className="rewards-list">
                                                    {rewardStrings.map((reward, idx) => (
                                                        <span key={idx} className="reward-item">{reward}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            
                                            {isSelected && (
                                                <div className="mission-selected-indicator">
                                                    ✓ Selected
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
                
                {/* Confirm Button */}
                {viewMode === 'missions' && selectedMissionId && (
                    <div className="faction-selector-footer">
                        <button 
                            className="faction-confirm-btn"
                            onClick={handleConfirm}
                        >
                            Accept Mission from {selectedFaction?.shortName}
                        </button>
                        <div className="faction-confirm-warning">
                            Your choice is private. You may reveal it to allies... or not.
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

/**
 * CSS styles for the faction selector (add to Gauntlet.css)
 */
export const FactionSelectorStyles = `
/* These styles should be in Gauntlet.css */
`;

export default FactionMissionWidget;
