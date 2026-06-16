/**
 * FactionWarsManager.jsx — Mode Lifecycle Manager for Calimport Faction Wars
 * 
 * Manages the Faction Wars game mode when factionWarsModeActive is true.
 * Renders the map overlay with faction icons, calendar widget, status bar,
 * event popups, merchant panels, city conditions, and handles district interactions.
 */

import React, { useEffect, useCallback, useRef } from 'react';
import { useGame } from '../../context/GameContext/index.js';
import { useFactionWars } from '../../context/FactionWarsContext';
import CalimportMapOverlay from './CalimportMapOverlay';
import FactionStatusBar from './FactionStatusBar';
import CalendarWidget from './CalendarWidget';
import StoryEventPopup from './StoryEventPopup';
import DistrictPanel from './DistrictPanel';
import CalimportMerchantPanel from './CalimportMerchantPanel';
import CityConditionsPanel from './CityConditionsPanel';
import ActionTrackerPanel from './ActionTrackerPanel';
import PartyEffortPanel from './PartyEffortPanel';
import MoveConfirmDialog from './MoveConfirmDialog';
import SaveLoadPanel from './SaveLoadPanel';
import ActivityLog from './ActivityLog';
import FactionQuestPanel from './FactionQuestPanel';
import { CITY_CONDITIONS, selectTendayEvent } from './TendayEvents';
import { checkStandingConsequences, checkReputationConsequences } from './ReputationConsequences';
import { checkEndGameConditions } from './EndGameConditions';
import EncounterPopup from './EncounterPopup';
import './FactionWars.css';

const CALIMPORT_MAP_PATH = '/assets/campaign/Calimshan_adventure/calimshan_faction_wars/calimport-map.webp';

const FactionWarsManager = () => {
    const { state, dispatch } = useGame();
    const factionWars = useFactionWars();
    const lastTendayRef = useRef(-1);
    const lastStandingsRef = useRef(null);
    const lastDayRef = useRef(-1);

    // Load the Calimport map on mount
    useEffect(() => {
        if (state.factionWarsModeActive) {
            dispatch({ type: 'SET_MAP', payload: CALIMPORT_MAP_PATH });
            console.log('[FactionWarsManager] Faction Wars mode activated, loading Calimport map');
        }
    }, [state.factionWarsModeActive]);

    // Tenday boundary detection — fire tenday events when crossing a tenday
    useEffect(() => {
        if (!state.factionWarsModeActive) return;
        const tendayCrossed = factionWars.state._tendayCrossed;
        if (tendayCrossed != null && tendayCrossed !== lastTendayRef.current) {
            lastTendayRef.current = tendayCrossed;

            // Select a tenday event
            const event = selectTendayEvent(
                tendayCrossed,
                factionWars.state.cityStability,
                factionWars.state.campaignPhase,
                factionWars.state.tendayEventHistory
            );

            if (event) {
                console.log(`[FactionWarsManager] Tenday ${tendayCrossed}: firing event "${event.title}"`);

                // If event has a weather override, apply it
                if (event.weatherOverride) {
                    factionWars.setCityCondition(event.weatherOverride);
                }

                // Set the event as active
                factionWars.setActiveEvent(event);
                // Record it
                factionWars.recordTendayEvent(tendayCrossed, event.id);
            } else {
                // No event available — just clear the flag
                factionWars.clearTendayFlag();
                console.log(`[FactionWarsManager] Tenday ${tendayCrossed}: no eligible events`);
            }
        }
    }, [factionWars.state._tendayCrossed, state.factionWarsModeActive]);

    // Get the city condition overlay image
    const conditionImage = factionWars.state.cityConditionImage
        ? CITY_CONDITIONS.find(c => c.id === factionWars.state.cityConditionImage)?.image
        : null;

    // ═══ Reputation consequence checks ═══
    useEffect(() => {
        if (!state.factionWarsModeActive) return;
        const standings = factionWars.state.factionStandings;
        const standingsKey = JSON.stringify(standings);
        if (standingsKey === lastStandingsRef.current) return;
        lastStandingsRef.current = standingsKey;

        // Check standing thresholds
        const standingConsequences = checkStandingConsequences(
            standings, factionWars.state.triggeredConsequences
        );
        // Check reputation thresholds
        const repConsequences = checkReputationConsequences(
            factionWars.state.reputationMeters || {}, factionWars.state.triggeredConsequences
        );

        const allConsequences = [...standingConsequences, ...repConsequences];
        if (allConsequences.length > 0) {
            const first = allConsequences[0];
            factionWars.triggerConsequence(first.id);
            factionWars.setActiveEvent({
                id: `consequence_${first.id}`,
                title: first.title,
                description: first.description,
                consequences: first.effects,
                type: 'consequence',
            });
            factionWars.logActivity({
                type: 'event', icon: '⚠️',
                text: first.title,
            });
        }
    }, [factionWars.state.factionStandings, state.factionWarsModeActive]);

    // ═══ End-game condition checks ═══
    useEffect(() => {
        if (!state.factionWarsModeActive) return;
        if (factionWars.state.endGameResult) return; // already ended
        const day = factionWars.state.daysElapsed || 0;
        if (day === lastDayRef.current) return;
        lastDayRef.current = day;

        const result = checkEndGameConditions(
            factionWars.state, factionWars.state.triggeredConsequences
        );
        if (result) {
            factionWars.setEndGame(result);
            factionWars.logActivity({
                type: 'system', icon: result.icon || '🏁',
                text: `Campaign ${result.type}: ${result.title}`,
            });
        }
    }, [factionWars.state.daysElapsed, state.factionWarsModeActive]);

    // Handlers
    const handleDistrictClick = useCallback((districtId) => {
        factionWars.dispatch({ type: 'SET_SELECTED_DISTRICT', payload: districtId });
    }, [factionWars]);

    const handleCloseDistrict = useCallback(() => {
        factionWars.dispatch({ type: 'SET_SELECTED_DISTRICT', payload: null });
    }, [factionWars]);

    const handleCloseEvent = useCallback(() => {
        factionWars.dispatch({ type: 'CLEAR_ACTIVE_EVENT' });
    }, [factionWars]);

    const handleCloseMerchant = useCallback(() => {
        factionWars.closeMerchant();
    }, [factionWars]);

    const handleMerchantPurchase = useCallback((item) => {
        console.log('[FactionWarsManager] Purchased:', item.name, 'for', item.price, 'gp');
        // Wire gold deduction to the first assigned character (or active character)
        const assignedChars = factionWars.state.assignedCharacters || [];
        if (assignedChars.length > 0) {
            const buyerId = assignedChars[0]; // first assigned character pays
            const buyer = state.playerCharacters?.get?.(buyerId);
            const currentGold = buyer?.inventory?.gold || buyer?.inventory?.gp || buyer?.gold || 0;
            if (currentGold >= (item.price || 0)) {
                dispatch({ type: 'UPDATE_PC_CURRENCY', payload: { characterId: buyerId, value: currentGold - (item.price || 0) } });
                // Add item to inventory
                dispatch({
                    type: 'ADD_INVENTORY_ITEM', payload: {
                        characterId: buyerId,
                        item: { ...item, id: `fw_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, equipped: false }
                    }
                });
                factionWars.logActivity({
                    type: 'action', icon: '🛒',
                    text: `${buyer?.name || 'Character'} purchased ${item.name} for ${item.price} gp`,
                });
            }
        }
    }, [factionWars, state.playerCharacters, dispatch]);

    const handleSetCondition = useCallback((conditionId) => {
        factionWars.setCityCondition(conditionId);
    }, [factionWars]);

    const handleCloseConditions = useCallback(() => {
        factionWars.toggleConditionsPanel();
    }, [factionWars]);

    // Only render when faction wars mode is active (must be after all hooks)
    if (!state.factionWarsModeActive) return null;

    return (
        <div className="faction-wars-container">
            {/* City Condition Weather Overlay */}
            {conditionImage && (
                <div className="fw-condition-overlay">
                    <img
                        src={conditionImage}
                        alt="City conditions"
                        className="fw-condition-image"
                    />
                </div>
            )}

            {/* Map Overlay: District hotspots and faction icons */}
            <CalimportMapOverlay
                onDistrictClick={handleDistrictClick}
            />

            {/* Faction Status Bar */}
            <FactionStatusBar />

            {/* GM Toolbar - Condition Selector */}
            <div className="fw-gm-toolbar">
                <button
                    className="fw-toolbar-btn"
                    onClick={() => factionWars.toggleConditionsPanel()}
                    title="City Conditions / Weather"
                >
                    🌤️ Conditions
                </button>
                <button
                    className="fw-toolbar-btn"
                    onClick={() => factionWars.togglePartyEffortPanel()}
                    title="Party Effort Missions"
                >
                    🗡️ Missions
                </button>
                <button
                    className="fw-toolbar-btn"
                    onClick={() => factionWars.toggleQuestPanel()}
                    title="Faction Quests"
                >
                    📜 Quests
                </button>
                <button
                    className="fw-toolbar-btn"
                    onClick={() => factionWars.toggleSaveLoadPanel()}
                    title="Save / Load Campaign"
                >
                    💾 Save/Load
                </button>
                <button
                    className="fw-toolbar-btn"
                    onClick={() => factionWars.toggleLogPanel()}
                    title="Activity Log"
                >
                    📝 Log
                </button>
            </div>

            {/* Calendar Widget */}
            <CalendarWidget />

            {/* City Conditions Panel (GM) */}
            {factionWars.state.conditionsPanelOpen && (
                <CityConditionsPanel
                    currentCondition={factionWars.state.cityConditionImage}
                    onSetCondition={handleSetCondition}
                    onClose={handleCloseConditions}
                />
            )}

            {/* District Panel Popup */}
            {factionWars.state.selectedDistrict && (
                <DistrictPanel
                    districtId={factionWars.state.selectedDistrict}
                    onClose={handleCloseDistrict}
                />
            )}

            {/* Merchant Panel */}
            {factionWars.state.activeMerchant && (
                <CalimportMerchantPanel
                    merchantId={factionWars.state.activeMerchant}
                    onClose={handleCloseMerchant}
                    playerGold={(() => {
                        const chars = factionWars.state.assignedCharacters || [];
                        if (chars.length === 0) return 0;
                        const buyer = state.playerCharacters?.get?.(chars[0]);
                        return buyer?.inventory?.gold || buyer?.inventory?.gp || buyer?.gold || 0;
                    })()}
                    onPurchase={handleMerchantPurchase}
                />
            )}

            {/* Story Event Popup */}
            {factionWars.state.activeEvent && (
                <StoryEventPopup
                    event={factionWars.state.activeEvent}
                    onClose={handleCloseEvent}
                />
            )}

            {/* Random Encounter Popup */}
            <EncounterPopup />

            {/* Action Tracker Panel */}
            <ActionTrackerPanel />

            {/* Party Effort Panel */}
            {factionWars.state.partyEffortPanelOpen && (
                <PartyEffortPanel
                    onClose={() => factionWars.togglePartyEffortPanel()}
                />
            )}

            {/* Move Confirmation Dialog */}
            <MoveConfirmDialog />

            {/* Save/Load Panel */}
            {factionWars.state.saveLoadPanelOpen && (
                <SaveLoadPanel
                    onClose={() => factionWars.toggleSaveLoadPanel()}
                />
            )}

            {/* Activity Log */}
            {factionWars.state.logPanelOpen && (
                <ActivityLog
                    onClose={() => factionWars.toggleLogPanel()}
                />
            )}

            {/* Faction Quest Panel */}
            {factionWars.state.questPanelOpen && (
                <FactionQuestPanel
                    onClose={() => factionWars.toggleQuestPanel()}
                />
            )}
        </div>
    );
};

export default FactionWarsManager;
