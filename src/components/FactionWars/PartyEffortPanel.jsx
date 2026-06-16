/**
 * PartyEffortPanel.jsx — Multi-step cooperative mission UI
 * 
 * Screens: Mission Browser → Briefing → Delegation → Execution (per phase) → Debrief
 */

import React, { useState, useMemo, useCallback } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { useGame } from '../../context/GameContext/index.js';
import { getAvailableMissions, evaluateMissionResult } from './PartyEfforts';
import { getRemainingActions, ACTION_TYPES } from './ActionEconomy';
import './FactionWars.css';

const SCREENS = { BROWSE: 'browse', BRIEFING: 'briefing', DELEGATE: 'delegate', EXECUTE: 'execute', DEBRIEF: 'debrief' };

const PartyEffortPanel = ({ onClose }) => {
    const factionWars = useFactionWars();
    const { state: gameState } = useGame();
    const [screen, setScreen] = useState(SCREENS.BROWSE);
    const [selectedMission, setSelectedMission] = useState(null);
    const [assignedChars, setAssignedChars] = useState({});
    const [currentPhase, setCurrentPhase] = useState(0);
    const [phaseResults, setPhaseResults] = useState([]);
    const [rolling, setRolling] = useState(false);
    const [lastRoll, setLastRoll] = useState(null);
    const [dcEscalation, setDcEscalation] = useState(0);

    const characters = gameState.playerCharacters
        ? Array.from(gameState.playerCharacters.entries())
        : [];
    const charActions = factionWars.state.characterActions || {};
    const { available, locked } = useMemo(() =>
        getAvailableMissions(factionWars.state), [factionWars.state]);

    // Check which characters can afford the mission cost
    const affordableChars = useMemo(() => {
        if (!selectedMission) return [];
        return characters.filter(([id]) =>
            getRemainingActions(charActions[id]) >= selectedMission.actionCost
        );
    }, [selectedMission, characters, charActions]);

    const handleSelectMission = useCallback((mission) => {
        setSelectedMission(mission);
        setScreen(SCREENS.BRIEFING);
        setAssignedChars({});
        setPhaseResults([]);
        setCurrentPhase(0);
        setDcEscalation(0);
    }, []);

    const handleStartDelegation = useCallback(() => {
        setScreen(SCREENS.DELEGATE);
    }, []);

    const handleAssignChar = useCallback((phaseIndex, charId) => {
        setAssignedChars(prev => ({ ...prev, [phaseIndex]: charId }));
    }, []);

    const handleBeginExecution = useCallback(() => {
        if (!selectedMission) return;
        // Spend actions for all participating characters
        const participatingIds = [...new Set(Object.values(assignedChars))];
        for (const charId of participatingIds) {
            factionWars.dispatch({
                type: 'SPEND_ACTION',
                payload: {
                    charId,
                    cost: selectedMission.actionCost,
                    actionType: ACTION_TYPES.PARTY_EFFORT,
                    label: `Party Effort: ${selectedMission.title}`,
                },
            });
        }
        setScreen(SCREENS.EXECUTE);
        setCurrentPhase(0);
        setLastRoll(null);
    }, [selectedMission, assignedChars, factionWars]);

    const handleRollPhase = useCallback(() => {
        if (!selectedMission || rolling) return;
        const phase = selectedMission.phases[currentPhase];
        const charId = assignedChars[currentPhase];
        const charData = characters.find(([id]) => id === charId)?.[1];

        setRolling(true);
        // Simulate a d20 roll
        setTimeout(() => {
            const roll = Math.floor(Math.random() * 20) + 1;
            const dc = phase.dc + dcEscalation;
            const success = roll >= dc;
            const isCritical = roll === 20;
            const isFumble = roll === 1;
            const finalSuccess = isCritical ? true : isFumble ? false : success;

            setLastRoll({
                roll,
                dc,
                skill: phase.skill,
                success: finalSuccess,
                isCritical,
                isFumble,
                charName: charData?.name || 'Character',
                narrative: finalSuccess ? phase.successNarrative : phase.failureNarrative,
            });

            setPhaseResults(prev => [...prev, finalSuccess]);

            if (!finalSuccess && phase.failureEscalation) {
                setDcEscalation(prev => prev + 2);
            }

            setRolling(false);
        }, 1500);
    }, [selectedMission, currentPhase, assignedChars, characters, rolling, dcEscalation]);

    const handleNextPhase = useCallback(() => {
        if (currentPhase + 1 >= selectedMission.phases.length) {
            setScreen(SCREENS.DEBRIEF);
        } else {
            setCurrentPhase(prev => prev + 1);
            setLastRoll(null);
        }
    }, [currentPhase, selectedMission]);

    const handleComplete = useCallback(() => {
        if (!selectedMission) return;
        const result = evaluateMissionResult(phaseResults);
        const rewards = result.overallSuccess
            ? selectedMission.successRewards
            : selectedMission.failureRewards;

        // Apply consequences
        if (rewards.factionChanges) {
            factionWars.applyConsequences({ factionChanges: rewards.factionChanges });
        }
        if (rewards.stabilityChange) {
            factionWars.updateStability(rewards.stabilityChange);
        }
        if (rewards.reputationChanges) {
            for (const [meter, val] of Object.entries(rewards.reputationChanges)) {
                factionWars.updateReputation(meter, val);
            }
        }
        if (rewards.weatherOverride) {
            factionWars.setCityCondition(rewards.weatherOverride);
        }

        // Record completion
        factionWars.dispatch({
            type: 'COMPLETE_PARTY_EFFORT',
            payload: {
                missionId: selectedMission.id,
                result: result.overallSuccess ? 'success' : 'failure',
                phaseResults,
            },
        });

        onClose();
    }, [selectedMission, phaseResults, factionWars, onClose]);

    // ─── RENDER SCREENS ─────────────────────────────────────────────────────

    // BROWSE: Mission list
    if (screen === SCREENS.BROWSE) {
        return (
            <div className="party-effort-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
                <div className="party-effort-panel">
                    <div className="pe-header">
                        <h2>🗡️ Party Efforts</h2>
                        <button className="pe-close" onClick={onClose}>✕</button>
                    </div>

                    <div className="pe-mission-list">
                        <h3 className="pe-section-label">Available Missions</h3>
                        {available.length === 0 && (
                            <div className="pe-empty">No missions available. Complete events or research districts to unlock more.</div>
                        )}
                        {available.map(m => (
                            <button key={m.id} className="pe-mission-card" onClick={() => handleSelectMission(m)}>
                                <span className="pe-mission-icon">{m.icon}</span>
                                <div className="pe-mission-info">
                                    <span className="pe-mission-title">{m.title}</span>
                                    <span className="pe-mission-meta">
                                        {m.type} · ⚡{m.actionCost} actions · 👥{m.minPlayers}-{m.maxPlayers} players · {m.phases.length} phases
                                    </span>
                                </div>
                            </button>
                        ))}

                        {locked.length > 0 && (
                            <>
                                <h3 className="pe-section-label locked-label">🔒 Locked Missions</h3>
                                {locked.map(m => (
                                    <div key={m.id} className="pe-mission-card locked">
                                        <span className="pe-mission-icon">{m.icon}</span>
                                        <div className="pe-mission-info">
                                            <span className="pe-mission-title">{m.title}</span>
                                            <span className="pe-mission-meta">{m.type} · ⚡{m.actionCost}</span>
                                            <div className="pe-lock-reasons">
                                                {m.lockReasons.map((r, i) => (
                                                    <span key={i} className="pe-lock-reason">🔗 {r}</span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // BRIEFING
    if (screen === SCREENS.BRIEFING && selectedMission) {
        return (
            <div className="party-effort-overlay">
                <div className="party-effort-panel">
                    <div className="pe-header">
                        <h2>{selectedMission.icon} {selectedMission.title}</h2>
                        <button className="pe-close" onClick={() => setScreen(SCREENS.BROWSE)}>←</button>
                    </div>

                    <div className="pe-briefing">
                        <div className="pe-briefing-meta">
                            <span className="pe-tag">{selectedMission.type}</span>
                            <span className="pe-tag">⚡ {selectedMission.actionCost} actions/char</span>
                            <span className="pe-tag">👥 {selectedMission.minPlayers}-{selectedMission.maxPlayers} players</span>
                            <span className="pe-tag">📋 {selectedMission.phases.length} phases</span>
                        </div>

                        <div className="pe-briefing-text">
                            <h4>📜 Mission Briefing</h4>
                            <p>{selectedMission.briefing}</p>
                        </div>

                        <div className="pe-phases-preview">
                            <h4>📋 Phases</h4>
                            {selectedMission.phases.map((phase, i) => (
                                <div key={i} className="pe-phase-preview">
                                    <span className="pe-phase-num">{i + 1}</span>
                                    <div>
                                        <span className="pe-phase-title">{phase.phaseTitle}</span>
                                        <span className="pe-phase-role">{phase.requiredRole} — {phase.skill} DC {phase.dc}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {affordableChars.length < selectedMission.minPlayers ? (
                            <div className="pe-warning">
                                ⚠️ Not enough characters with {selectedMission.actionCost}+ actions remaining ({affordableChars.length}/{selectedMission.minPlayers} needed)
                            </div>
                        ) : (
                            <button className="pe-proceed-btn" onClick={handleStartDelegation}>
                                👥 Assign Roles →
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // DELEGATE: Assign characters to phases
    if (screen === SCREENS.DELEGATE && selectedMission) {
        const allAssigned = selectedMission.phases.every((_, i) => assignedChars[i]);

        return (
            <div className="party-effort-overlay">
                <div className="party-effort-panel">
                    <div className="pe-header">
                        <h2>👥 Assign Roles</h2>
                        <button className="pe-close" onClick={() => setScreen(SCREENS.BRIEFING)}>←</button>
                    </div>

                    <div className="pe-delegation">
                        {selectedMission.phases.map((phase, i) => (
                            <div key={i} className="pe-delegate-row">
                                <div className="pe-delegate-phase">
                                    <span className="pe-phase-num">{i + 1}</span>
                                    <div>
                                        <span className="pe-phase-title">{phase.phaseTitle}</span>
                                        <span className="pe-phase-role">{phase.requiredRole}</span>
                                        <span className="pe-phase-skill">
                                            {phase.skill} DC {phase.dc}
                                            {phase.alternateSkill && ` / ${phase.alternateSkill} DC ${phase.alternateDc}`}
                                        </span>
                                    </div>
                                </div>
                                <div className="pe-char-select">
                                    {affordableChars.map(([charId, charData]) => (
                                        <button
                                            key={charId}
                                            className={`pe-char-btn ${assignedChars[i] === charId ? 'selected' : ''}`}
                                            onClick={() => handleAssignChar(i, charId)}
                                        >
                                            {charData?.image ? (
                                                <img src={charData.image} alt={charData.name} className="pe-char-img" />
                                            ) : (
                                                <span className="pe-char-letter">{(charData?.name || '?')[0]}</span>
                                            )}
                                            <span className="pe-char-name">{charData?.name || charId}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}

                        {allAssigned && (
                            <button className="pe-proceed-btn execute" onClick={handleBeginExecution}>
                                ⚔️ Begin Mission →
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // EXECUTE: Phase by phase
    if (screen === SCREENS.EXECUTE && selectedMission) {
        const phase = selectedMission.phases[currentPhase];
        const charId = assignedChars[currentPhase];
        const charData = characters.find(([id]) => id === charId)?.[1];

        return (
            <div className="party-effort-overlay">
                <div className="party-effort-panel execute-panel">
                    <div className="pe-header">
                        <h2>Phase {currentPhase + 1}/{selectedMission.phases.length}</h2>
                        <span className="pe-phase-indicator">
                            {phaseResults.map((r, i) => (
                                <span key={i} className={`phase-dot ${r ? 'success' : 'fail'}`} />
                            ))}
                            <span className="phase-dot current" />
                        </span>
                    </div>

                    <div className="pe-execute-body">
                        <h3 className="pe-exec-title">{phase.phaseTitle}</h3>

                        {/* Character performing */}
                        <div className="pe-exec-char">
                            {charData?.image && (
                                <img src={charData.image} alt={charData.name} className="pe-exec-portrait" />
                            )}
                            <span className="pe-exec-char-name">{charData?.name || 'Character'}</span>
                            <span className="pe-exec-role">as {phase.requiredRole}</span>
                        </div>

                        <p className="pe-exec-narrative">{phase.narrative}</p>

                        <div className="pe-exec-check">
                            <span>🎲 {phase.skill} DC {phase.dc + dcEscalation}</span>
                            {dcEscalation > 0 && <span className="pe-escalation">+{dcEscalation} escalation</span>}
                        </div>

                        {/* Roll or Result */}
                        {!lastRoll && !rolling && (
                            <button className="pe-roll-btn" onClick={handleRollPhase}>
                                🎲 Roll {phase.skill}
                            </button>
                        )}

                        {rolling && (
                            <div className="pe-rolling">
                                <span className="dice-spin">🎲</span>
                                <span>Rolling...</span>
                            </div>
                        )}

                        {lastRoll && (
                            <div className={`pe-roll-result ${lastRoll.success ? 'success' : 'failure'} ${lastRoll.isCritical ? 'critical' : ''} ${lastRoll.isFumble ? 'fumble' : ''}`}>
                                <div className="pe-roll-header">
                                    <span className="pe-roll-dice">{lastRoll.roll}</span>
                                    <span className="pe-roll-vs">vs DC {lastRoll.dc}</span>
                                    <span className={`pe-roll-verdict ${lastRoll.success ? 'pass' : 'fail'}`}>
                                        {lastRoll.isCritical ? '⭐ CRITICAL!' : lastRoll.isFumble ? '💀 FUMBLE!' : lastRoll.success ? '✅ Success!' : '❌ Failure'}
                                    </span>
                                </div>
                                <p className="pe-roll-narrative">{lastRoll.narrative}</p>

                                <button className="pe-proceed-btn" onClick={handleNextPhase}>
                                    {currentPhase + 1 < selectedMission.phases.length ? 'Next Phase →' : 'View Results →'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // DEBRIEF
    if (screen === SCREENS.DEBRIEF && selectedMission) {
        const result = evaluateMissionResult(phaseResults);
        const rewards = result.overallSuccess
            ? selectedMission.successRewards
            : selectedMission.failureRewards;
        const debriefText = result.overallSuccess
            ? selectedMission.debriefSuccess
            : selectedMission.debriefFailure;

        return (
            <div className="party-effort-overlay">
                <div className="party-effort-panel">
                    <div className="pe-header">
                        <h2>{selectedMission.icon} Mission {result.overallSuccess ? 'Success!' : 'Partial Failure'}</h2>
                    </div>

                    <div className="pe-debrief">
                        <div className={`pe-debrief-banner ${result.overallSuccess ? 'success' : 'failure'}`}>
                            <span className="pe-debrief-icon">{result.overallSuccess ? '🏆' : '⚔️'}</span>
                            <span className="pe-debrief-title">{selectedMission.title}</span>
                            <span className="pe-debrief-score">
                                {result.totalSuccesses}/{result.totalPhases} phases succeeded
                            </span>
                        </div>

                        <p className="pe-debrief-text">{debriefText}</p>

                        <div className="pe-debrief-rewards">
                            <h4>Consequences</h4>
                            {rewards.factionChanges && Object.entries(rewards.factionChanges).map(([fid, val]) => (
                                <span key={fid} className={`pe-reward-tag ${val > 0 ? 'positive' : 'negative'}`}>
                                    {fid}: {val > 0 ? `+${val}` : val}
                                </span>
                            ))}
                            {rewards.stabilityChange && (
                                <span className={`pe-reward-tag ${rewards.stabilityChange > 0 ? 'positive' : 'negative'}`}>
                                    Stability: {rewards.stabilityChange > 0 ? `+${rewards.stabilityChange}` : rewards.stabilityChange}
                                </span>
                            )}
                            {rewards.gold && (
                                <span className="pe-reward-tag gold">💰 +{rewards.gold} gold</span>
                            )}
                            {rewards.specialReward && (
                                <span className="pe-reward-tag special">✨ {rewards.specialReward.replace(/_/g, ' ')}</span>
                            )}
                        </div>

                        {/* Phase recap */}
                        <div className="pe-phase-recap">
                            {selectedMission.phases.map((phase, i) => (
                                <div key={i} className={`pe-recap-row ${phaseResults[i] ? 'success' : 'failure'}`}>
                                    <span className="pe-recap-status">{phaseResults[i] ? '✅' : '❌'}</span>
                                    <span>{phase.phaseTitle}</span>
                                </div>
                            ))}
                        </div>

                        <button className="pe-proceed-btn complete" onClick={handleComplete}>
                            ✅ Complete Mission
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return null;
};

export default PartyEffortPanel;
