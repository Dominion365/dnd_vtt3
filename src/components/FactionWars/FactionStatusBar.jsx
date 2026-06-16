/**
 * FactionStatusBar.jsx — Sidebar showing faction standings, city stability, and campaign phase
 */

import React, { useState } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { FACTIONS, FACTION_IDS, REPUTATION_METERS } from './FactionWarsData';

const FactionStatusBar = () => {
    const { state, computed } = useFactionWars();
    const [collapsed, setCollapsed] = useState(false);

    return (
        <div className={`faction-status-bar ${collapsed ? 'collapsed' : ''}`}>
            {/* Toggle */}
            <button
                className="faction-bar-toggle"
                onClick={() => setCollapsed(!collapsed)}
                title={collapsed ? 'Expand faction bar' : 'Collapse faction bar'}
            >
                {collapsed ? '◂' : '▸'}
            </button>

            {!collapsed && (
                <>
                    {/* Campaign Phase */}
                    <div className="campaign-phase-badge">
                        <span className="phase-label">{computed.campaignPhase.name}</span>
                    </div>

                    {/* City Stability */}
                    <div className="stability-meter">
                        <div className="stability-label">
                            <span className="stability-icon">🏛️</span>
                            <span>{computed.stabilityTier.name}</span>
                        </div>
                        <div className="stability-bar-track">
                            <div
                                className="stability-bar-fill"
                                style={{
                                    width: `${(state.cityStability / 20) * 100}%`,
                                    backgroundColor: computed.stabilityTier.color,
                                }}
                            />
                        </div>
                        <span className="stability-value">{state.cityStability}/20</span>
                    </div>

                    <div className="faction-divider" />

                    {/* Faction Standings */}
                    {FACTION_IDS.map(id => {
                        const faction = FACTIONS[id];
                        const standing = state.factionStandings[id] || 0;
                        const influence = state.factionInfluence[id] || 0;
                        // Map −3 to +3 → 0% to 100%
                        const standingPercent = ((standing + 3) / 6) * 100;

                        return (
                            <div key={id} className="faction-standing-row">
                                <img
                                    src={faction.icon}
                                    alt={faction.shortName}
                                    className="faction-bar-icon"
                                />
                                <div className="faction-standing-info">
                                    <span className="faction-bar-name">{faction.shortName}</span>
                                    <div className="standing-bar-track">
                                        <div className="standing-bar-center" />
                                        <div
                                            className={`standing-bar-fill ${standing >= 0 ? 'positive' : 'negative'}`}
                                            style={{
                                                width: `${Math.abs(standing) / 3 * 50}%`,
                                                [standing >= 0 ? 'left' : 'right']: '50%',
                                                backgroundColor: standing >= 0 ? '#4CAF50' : '#f44336',
                                            }}
                                        />
                                    </div>
                                    <span className="influence-badge" style={{ color: faction.color }}>
                                        ⚡{influence}
                                    </span>
                                </div>
                            </div>
                        );
                    })}

                    <div className="faction-divider" />

                    {/* Reputation Meters */}
                    <div className="reputation-section">
                        <span className="reputation-title">Reputation</span>
                        {Object.values(REPUTATION_METERS).map(meter => {
                            const value = state.reputation[meter.id] || 0;
                            return (
                                <div key={meter.id} className="reputation-row">
                                    <span className="rep-icon">{meter.icon}</span>
                                    <span className="rep-name">{meter.name}</span>
                                    <div className="rep-pips">
                                        {Array.from({ length: meter.max }, (_, i) => (
                                            <span
                                                key={i}
                                                className={`rep-pip ${i < value ? 'filled' : ''}`}
                                            />
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
};

export default FactionStatusBar;
