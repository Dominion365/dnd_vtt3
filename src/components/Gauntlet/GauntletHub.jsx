import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { GAUNTLET_MODIFIERS } from './GauntletModifiers';
import { getAllFactions, getRivalryPairs } from './FactionData';
import { getStandingLabel, getStandingColor, getHostileFactions } from './FactionMissions';
import './Gauntlet.css';

const GauntletHub = ({ wave, selectedModifiers, onToggleModifier, onStartCombat, onShop, onRest, nextWaveTheme, activeSponsor, onPledge }) => {
    const { state } = useGame();
    const [showFactionDetails, setShowFactionDetails] = useState(null);

    const sponsorTokens = state.gauntletState?.sponsorTokens || 0;
    const factionStandings = state.gauntletState?.factionStandings || {};
    const factions = getAllFactions();
    const hostileFactions = getHostileFactions(factionStandings);

    const totalGold = Array.from(state.playerCharacters.values()).reduce((sum, pc) => {
        const currentGold = pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0;
        return sum + currentGold;
    }, 0);

    // Calculate total reward multiplier
    const rewardBonus = selectedModifiers.reduce((sum, modId) => {
        const mod = GAUNTLET_MODIFIERS.find(m => m.id === modId);
        return sum + (mod ? mod.rewardMult : 0);
    }, 0);

    return (
        <div className="gauntlet-hub">
            <div className="gauntlet-hub-header">
                <h2>Arena Preparation Hall</h2>
                <div className="gauntlet-hub-stats">
                    <span className="gauntlet-stat-badge">Wave: {wave}</span>
                    <span className="gauntlet-stat-badge gold">💰 {totalGold} GP</span>
                    <span className="gauntlet-stat-badge token">🎫 {sponsorTokens} Tokens</span>
                    <span className="gauntlet-stat-badge">📈 +{(rewardBonus * 100).toFixed(0)}%</span>
                </div>
            </div>

            {nextWaveTheme && (
                <div className="gauntlet-hub-alert">
                    <span className="alert-icon">⚠️</span>
                    <span className="alert-text">Next Encounter: <strong>{nextWaveTheme}</strong></span>
                </div>
            )}

            {hostileFactions.length > 0 && (
                <div className="gauntlet-hub-alert" style={{ borderColor: 'rgba(239, 68, 68, 0.5)', background: 'rgba(239, 68, 68, 0.1)' }}>
                    <span className="alert-icon">⚔️</span>
                    <span className="alert-text" style={{ color: '#ff6b6b' }}>
                        <strong>Warning:</strong> {hostileFactions.length} faction(s) are hostile! Champions may appear.
                    </span>
                </div>
            )}

            <div className="gauntlet-hub-content">
                <div className="gauntlet-hub-section">
                    <h3>Challenge Modifiers</h3>
                    <p className="section-desc">Select modifiers to increase difficulty and rewards.</p>
                    <div className="modifiers-grid">
                        {GAUNTLET_MODIFIERS.map(mod => {
                            const isSelected = selectedModifiers.includes(mod.id);
                            return (
                                <div
                                    key={mod.id}
                                    className={`modifier-card ${isSelected ? 'selected' : ''}`}
                                    onClick={() => onToggleModifier(mod.id)}
                                >
                                    <div className="mod-header">
                                        <span className="mod-name">{mod.name}</span>
                                        <span className="mod-bonus">+{mod.rewardMult * 100}%</span>
                                    </div>
                                    <div className="mod-desc">{mod.description}</div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="gauntlet-hub-section">
                    <h3>Faction Standings</h3>
                    <p className="section-desc">Your reputation with the arena's powerful factions. Select missions in your HUD.</p>
                    <div className="sponsors-grid">
                        {factions.map(faction => {
                            const standing = factionStandings[faction.id] || 10;
                            const standingLabel = getStandingLabel(standing);
                            const standingColor = getStandingColor(standing);
                            const isHostile = standing <= -50;

                            return (
                                <div
                                    key={faction.id}
                                    className={`faction-card ${isHostile ? 'hostile' : ''}`}
                                    onClick={() => setShowFactionDetails(showFactionDetails === faction.id ? null : faction.id)}
                                    style={{
                                        '--faction-glow': faction.colors.glow,
                                        borderColor: showFactionDetails === faction.id ? faction.colors.secondary : undefined
                                    }}
                                >
                                    <img
                                        src={faction.image}
                                        alt={faction.name}
                                        className="faction-card-image"
                                        onError={(e) => {
                                            e.target.style.display = 'none';
                                        }}
                                    />
                                    <div className="faction-card-content">
                                        <div className="faction-card-name">{faction.shortName}</div>
                                        <div className="faction-card-theme">{faction.theme}</div>
                                        <div className="faction-card-standing">
                                            <span
                                                className="standing-label"
                                                style={{
                                                    backgroundColor: `${standingColor}20`,
                                                    color: standingColor,
                                                    border: `1px solid ${standingColor}40`
                                                }}
                                            >
                                                {standingLabel}
                                            </span>
                                            <span className="standing-value">{standing}</span>
                                        </div>
                                    </div>

                                    {/* Expanded details */}
                                    {showFactionDetails === faction.id && (
                                        <div className="faction-details-expanded" style={{ padding: '0 1rem 1rem' }}>
                                            <div style={{
                                                fontSize: '0.8rem',
                                                color: 'var(--gauntlet-text-muted)',
                                                marginBottom: '8px',
                                                fontStyle: 'italic'
                                            }}>
                                                {faction.leader.title} {faction.leader.name}
                                            </div>
                                            <div style={{
                                                fontSize: '0.75rem',
                                                color: 'var(--gauntlet-text-primary)',
                                                opacity: 0.8,
                                                lineHeight: 1.4
                                            }}>
                                                "{faction.dialogue.greeting}"
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="gauntlet-hub-actions">
                    <button className="gauntlet-btn primary big" onClick={onStartCombat}>
                        ⚔️ Begin Fight
                    </button>
                    <button className="gauntlet-btn secondary" onClick={onShop}>
                        💰 Shop / Gear
                    </button>
                    <button className="gauntlet-btn secondary" onClick={onRest}>
                        💤 Rest / Heal
                    </button>
                    <button className="gauntlet-btn secondary">
                        👏 Crowd Favor
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GauntletHub;
