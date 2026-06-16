/**
 * DistrictPanel.jsx — Popup showing district details and available activities
 */

import React from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { DISTRICTS, FACTIONS } from './FactionWarsData';
import { CALIMPORT_MERCHANTS, MERCHANT_IDS } from './CalimportMerchantData';

const DistrictPanel = ({ districtId, onClose }) => {
    const factionWars = useFactionWars();
    const district = DISTRICTS[districtId];

    if (!district) return null;

    const dominantFaction = FACTIONS[district.dominantFaction];

    const handleActivitySelect = (activity) => {
        // Create an event from the activity
        const event = {
            id: `activity_${activity.id}_${Date.now()}`,
            title: activity.name,
            narrative: activity.description,
            districtId: districtId,
            factionId: district.dominantFaction,
            choices: activity.skill ? [
                {
                    text: `Attempt (${activity.skill} DC ${activity.dc})`,
                    skill: activity.skill,
                    dc: activity.dc,
                    successText: `You succeeded! ${activity.rewards?.gold ? `Earned ${activity.rewards.gold} gold.` : ''}`,
                    failureText: 'You failed, but live to try another day.',
                    successConsequences: {
                        factionChanges: activity.consequences,
                        reputationChanges: (() => {
                            const rep = {};
                            if (activity.rewards?.streetRep) rep.streetRep = activity.rewards.streetRep;
                            if (activity.rewards?.merchantTrust) rep.merchantTrust = activity.rewards.merchantTrust;
                            if (activity.rewards?.religiousFavor) rep.religiousFavor = activity.rewards.religiousFavor;
                            if (activity.rewards?.underworldAttention) rep.underworldAttention = activity.rewards.underworldAttention;
                            if (activity.rewards?.nobleSuspicion) rep.nobleSuspicion = activity.rewards.nobleSuspicion;
                            return rep;
                        })(),
                    },
                    failureConsequences: {},
                },
            ] : [
                {
                    text: 'Proceed',
                    successText: `Done. ${activity.rewards?.gold ? `Spent ${Math.abs(activity.rewards.gold)} gold.` : ''}`,
                    successConsequences: {
                        factionChanges: activity.consequences,
                        reputationChanges: (() => {
                            const rep = {};
                            if (activity.rewards?.streetRep) rep.streetRep = activity.rewards.streetRep;
                            if (activity.rewards?.merchantTrust) rep.merchantTrust = activity.rewards.merchantTrust;
                            if (activity.rewards?.religiousFavor) rep.religiousFavor = activity.rewards.religiousFavor;
                            if (activity.rewards?.underworldAttention) rep.underworldAttention = activity.rewards.underworldAttention;
                            if (activity.rewards?.nobleSuspicion) rep.nobleSuspicion = activity.rewards.nobleSuspicion;
                            return rep;
                        })(),
                    },
                },
            ],
        };

        factionWars.setActiveEvent(event);
        onClose();
    };

    return (
        <div className="district-panel-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="district-panel">
                {/* Header */}
                <div className="district-panel-header">
                    <span className="district-panel-icon">{district.icon}</span>
                    <div className="district-panel-title-area">
                        <h2>{district.name}</h2>
                        <span className="district-panel-tone">{district.tone}</span>
                    </div>
                    <button className="district-close-btn" onClick={onClose}>✕</button>
                </div>

                {/* Dominant Faction */}
                <div className="district-faction-badge">
                    <img src={dominantFaction.icon} alt={dominantFaction.shortName} className="district-faction-icon" />
                    <span>Controlled by: <strong>{dominantFaction.shortName}</strong></span>
                    <span className="faction-influence-val">
                        ⚡{factionWars.state.factionInfluence[district.dominantFaction] || 0}
                    </span>
                </div>

                {/* Key NPCs */}
                <div className="district-npcs">
                    <h4>Key Figures</h4>
                    <div className="npc-list">
                        {district.npcs.map((npc, i) => (
                            <span key={i} className="npc-tag">{npc}</span>
                        ))}
                    </div>
                </div>

                {/* District Merchant */}
                {(() => {
                    const districtMerchant = MERCHANT_IDS
                        .map(id => CALIMPORT_MERCHANTS[id])
                        .find(m => m.districtId === districtId);
                    if (!districtMerchant) return null;
                    return (
                        <div className="district-merchant">
                            <h4>🛒 District Merchant</h4>
                            <button
                                className="merchant-visit-btn"
                                onClick={() => {
                                    factionWars.openMerchant(districtMerchant.id);
                                    onClose();
                                }}
                            >
                                <img src={districtMerchant.portrait} alt={districtMerchant.name} className="merchant-visit-portrait" />
                                <div className="merchant-visit-info">
                                    <span className="merchant-visit-name">{districtMerchant.icon} {districtMerchant.name}</span>
                                    <span className="merchant-visit-specialty">{districtMerchant.specialty}</span>
                                </div>
                            </button>
                        </div>
                    );
                })()}

                {/* Research / Investigate */}
                <div className="district-research">
                    <h4>🔍 Investigate District</h4>
                    <p className="research-desc">Spend time gathering intelligence about this district. Research can unlock special missions.</p>
                    {(factionWars.state.researchProgress?.[districtId] || 0) > 0 && (
                        <span className="research-progress">
                            📋 Research level: {factionWars.state.researchProgress[districtId]}
                        </span>
                    )}
                    <button
                        className="research-btn"
                        onClick={() => {
                            factionWars.doResearch(districtId);
                            factionWars.dispatch({
                                type: 'SPEND_ACTION',
                                payload: {
                                    charId: 'party',
                                    cost: 1,
                                    actionType: 'research',
                                    label: `Research ${district.name}`,
                                },
                            });
                        }}
                    >
                        🔍 Investigate (⚡1 action)
                    </button>
                </div>
                {/* Activities */}
                <div className="district-activities">
                    <h4>Available Activities</h4>
                    {district.activities.map(activity => (
                        <button
                            key={activity.id}
                            className="activity-card"
                            onClick={() => handleActivitySelect(activity)}
                        >
                            <div className="activity-name">{activity.name}</div>
                            <div className="activity-desc">{activity.description}</div>
                            {activity.skill && (
                                <div className="activity-check">
                                    🎲 {activity.skill} DC {activity.dc}
                                    {activity.secondarySkill && ` + ${activity.secondarySkill} DC ${activity.secondaryDc}`}
                                </div>
                            )}
                            <div className="activity-rewards">
                                {activity.rewards?.gold > 0 && <span className="reward-tag gold">💰 +{activity.rewards.gold}g</span>}
                                {activity.rewards?.gold < 0 && <span className="reward-tag cost">💰 {activity.rewards.gold}g</span>}
                                {Object.entries(activity.consequences || {}).map(([fid, val]) => (
                                    <span key={fid} className={`reward-tag ${val > 0 ? 'positive' : 'negative'}`}>
                                        {FACTIONS[fid]?.shortName} {val > 0 ? `+${val}` : val}
                                    </span>
                                ))}
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default DistrictPanel;
