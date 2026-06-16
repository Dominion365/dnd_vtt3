/**
 * FactionWarsContext.jsx — Dedicated Context for Calimport Faction Wars Mode
 * 
 * Manages faction standings, city stability, calendar, events, reputation,
 * and quest progress. Follows the GauntletContext.jsx pattern.
 */

import React, { createContext, useContext, useReducer, useMemo } from 'react';
import {
    FACTIONS, FACTION_IDS, INITIAL_RELATIONSHIPS,
    DISTRICTS, REPUTATION_METERS,
    getStabilityTier, CAMPAIGN_PHASES,
} from '../components/FactionWars/FactionWarsData';
import {
    DEFAULT_START_DAY, DEFAULT_START_YEAR,
    parseDayOfYear, advanceDate, getDateString,
} from '../components/FactionWars/CalimportCalendar';

// ═══════════════════════════════════════════════════════════════════════════════
// CONTEXT
// ═══════════════════════════════════════════════════════════════════════════════

const FactionWarsContext = createContext();

export function useFactionWars() {
    const context = useContext(FactionWarsContext);
    if (!context) {
        throw new Error('useFactionWars must be used within a FactionWarsProvider');
    }
    return context;
}

export function useFactionWarsOptional() {
    return useContext(FactionWarsContext);
}

// ═══════════════════════════════════════════════════════════════════════════════
// INITIAL STATE
// ═══════════════════════════════════════════════════════════════════════════════

function getInitialState(config = {}) {
    const startDay = config.startDay || DEFAULT_START_DAY;
    const startYear = config.startYear || DEFAULT_START_YEAR;

    // Build initial faction standings
    const factionStandings = {};
    const factionInfluence = {};
    FACTION_IDS.forEach(id => {
        factionStandings[id] = FACTIONS[id].startingStanding;
        factionInfluence[id] = FACTIONS[id].startingInfluence;
    });

    // Build initial reputation
    const reputation = {};
    Object.values(REPUTATION_METERS).forEach(meter => {
        reputation[meter.id] = meter.default;
    });

    return {
        // Calendar
        startDay,
        startYear,
        currentDay: startDay,
        currentYear: startYear,
        daysElapsed: 0,

        // Factions
        factionStandings,      // { merchants: 0, nobles: 0, ... } (−3 to +3)
        factionInfluence,      // { merchants: 5, nobles: 5, ... } (0 to 10)
        relationships: JSON.parse(JSON.stringify(INITIAL_RELATIONSHIPS)),

        // City
        cityStability: 15,     // 0–20

        // Campaign
        campaignPhase: 'act1',

        // Reputation
        reputation,

        // Events
        activeEvent: null,     // Current active story event
        eventHistory: [],      // Completed events
        pendingEvents: [],     // Delayed events (triggers after X days)
        eventCooldowns: {},    // { eventId: dayAvailableAgain }

        // Quests
        activeQuests: {},      // { factionId: { tier, questId, progress } }
        completedQuests: [],

        // Skill Checks
        pendingSkillCheck: null,  // { skill, dc, modifier, character, onSuccess, onFailure }
        lastSkillCheckResult: null,

        // District tracking
        characterDistricts: {},   // { characterId: districtId }

        // Character Management
        assignedCharacters: [],   // character IDs in the faction wars mode
        selectedCharacterForMove: null, // charId being moved
        pendingMove: null,        // { charId, targetDistrictId } awaiting confirmation

        // Action Economy
        characterActions: {},     // { charId: { total, spent, bonus, log } }

        // Research & Party Efforts
        researchProgress: {},     // { districtId: count }
        completedMissions: [],    // [{ id, result, phaseResults }]
        earnedRewards: {},        // lasting buffs/rerolls from missions
        activePartyEffort: null,  // mission id if panel is open
        partyEffortPanelOpen: false,

        // Quests
        activeQuests: {},         // { factionId: { questId, tier, progress: {} } }
        completedQuests: [],      // [{ questId, factionId, tier, result }]

        // Activity Log
        activityLog: [],          // [{ id, type, icon, text, day, timestamp }]

        // NPC Relationships
        npcRelationships: {},     // { npcId: attitude (-5 to +5) }

        // Reputation Consequences & End Game
        triggeredConsequences: [],// consequence IDs already fired
        endGameResult: null,      // { id, type, title, text } if campaign ended
        activeEncounter: null,    // random encounter awaiting resolution

        // Merchants
        activeMerchant: null,

        // City Conditions
        cityConditionImage: null,
        conditionsPanelOpen: false,

        // Tenday tracking
        lastTendayProcessed: -1,
        tendayEventHistory: [],

        // UI
        calendarOpen: true,
        selectedDistrict: null,
        showFactionDetail: null,
        actionTrackerOpen: false,
        saveLoadPanelOpen: false,
        questPanelOpen: false,
        logPanelOpen: false,
    };
}

// ═══════════════════════════════════════════════════════════════════════════════
// REDUCER
// ═══════════════════════════════════════════════════════════════════════════════

function factionWarsReducer(state, action) {
    switch (action.type) {

        // ─── CALENDAR ──────────────────────────────────────────────────────────────
        case 'ADVANCE_DAY': {
            const days = action.payload?.days || 1;
            const { dayOfYear, year } = advanceDate(state.currentDay, state.currentYear, days);

            // Check for pending events that should trigger
            const now = state.daysElapsed + days;
            const triggered = state.pendingEvents.filter(e => e.triggerDay <= now);
            const remaining = state.pendingEvents.filter(e => e.triggerDay > now);

            // Detect tenday boundary crossing
            const prevTenday = Math.floor(state.daysElapsed / 10);
            const newTenday = Math.floor(now / 10);
            const crossedTenday = newTenday > prevTenday;

            // Reset daily actions on day advance
            const resetActions = {};
            for (const charId of Object.keys(state.characterActions)) {
                resetActions[charId] = {
                    total: 5,
                    spent: 0,
                    bonus: 0,
                    log: [],
                };
            }

            return {
                ...state,
                currentDay: dayOfYear,
                currentYear: year,
                daysElapsed: now,
                pendingEvents: remaining,
                activeEvent: triggered.length > 0 ? triggered[0].event : state.activeEvent,
                _tendayCrossed: crossedTenday ? newTenday : null,
                characterActions: resetActions,
            };
        }

        case 'SET_DATE': {
            const { dayOfYear, year } = action.payload;
            return {
                ...state,
                currentDay: dayOfYear,
                currentYear: year,
            };
        }

        // ─── FACTIONS ──────────────────────────────────────────────────────────────
        case 'UPDATE_FACTION_STANDING': {
            const { factionId, amount } = action.payload;
            const current = state.factionStandings[factionId] || 0;
            const newValue = Math.max(-3, Math.min(3, current + amount));

            return {
                ...state,
                factionStandings: {
                    ...state.factionStandings,
                    [factionId]: newValue,
                },
            };
        }

        case 'UPDATE_FACTION_INFLUENCE': {
            const { factionId, amount } = action.payload;
            const current = state.factionInfluence[factionId] || 0;
            const newValue = Math.max(0, Math.min(10, current + amount));

            return {
                ...state,
                factionInfluence: {
                    ...state.factionInfluence,
                    [factionId]: newValue,
                },
            };
        }

        case 'UPDATE_RELATIONSHIP': {
            const { factionA, factionB, amount } = action.payload;
            const currentAB = state.relationships[factionA]?.[factionB] || 0;
            const currentBA = state.relationships[factionB]?.[factionA] || 0;
            const newAB = Math.max(-2, Math.min(2, currentAB + amount));
            const newBA = Math.max(-2, Math.min(2, currentBA + amount));

            return {
                ...state,
                relationships: {
                    ...state.relationships,
                    [factionA]: { ...state.relationships[factionA], [factionB]: newAB },
                    [factionB]: { ...state.relationships[factionB], [factionA]: newBA },
                },
            };
        }

        // ─── CITY STABILITY ────────────────────────────────────────────────────────
        case 'UPDATE_STABILITY': {
            const amount = action.payload?.amount || action.payload;
            const newStability = Math.max(0, Math.min(20, state.cityStability + amount));

            // Auto-detect campaign phase based on stability
            let newPhase = state.campaignPhase;
            if (newStability <= 5) newPhase = 'act3';
            else if (newStability <= 13) newPhase = 'act2';
            else newPhase = 'act1';

            return {
                ...state,
                cityStability: newStability,
                campaignPhase: newPhase,
            };
        }

        // ─── REPUTATION ────────────────────────────────────────────────────────────
        case 'UPDATE_REPUTATION': {
            const { meterId, amount } = action.payload;
            const meter = REPUTATION_METERS[meterId];
            if (!meter) return state;
            const current = state.reputation[meterId] || 0;
            const newValue = Math.max(meter.min, Math.min(meter.max, current + amount));

            return {
                ...state,
                reputation: {
                    ...state.reputation,
                    [meterId]: newValue,
                },
            };
        }

        // ─── EVENTS ────────────────────────────────────────────────────────────────
        case 'SET_ACTIVE_EVENT': {
            return { ...state, activeEvent: action.payload };
        }

        case 'RESOLVE_EVENT': {
            const { event, choice, result } = action.payload;
            return {
                ...state,
                activeEvent: null,
                eventHistory: [...state.eventHistory, { event, choice, result, day: state.daysElapsed }],
                eventCooldowns: {
                    ...state.eventCooldowns,
                    [event.id]: state.daysElapsed + (event.cooldown || 30),
                },
            };
        }

        case 'QUEUE_DELAYED_EVENT': {
            const { event, delayDays } = action.payload;
            return {
                ...state,
                pendingEvents: [
                    ...state.pendingEvents,
                    { event, triggerDay: state.daysElapsed + delayDays },
                ],
            };
        }

        case 'CLEAR_ACTIVE_EVENT': {
            return { ...state, activeEvent: null };
        }

        // ─── SKILL CHECKS ──────────────────────────────────────────────────────────
        case 'SET_PENDING_SKILL_CHECK': {
            return { ...state, pendingSkillCheck: action.payload };
        }

        case 'RESOLVE_SKILL_CHECK': {
            return {
                ...state,
                pendingSkillCheck: null,
                lastSkillCheckResult: action.payload,
            };
        }

        case 'CLEAR_SKILL_CHECK': {
            return { ...state, pendingSkillCheck: null, lastSkillCheckResult: null };
        }

        // ─── DISTRICT TRACKING ─────────────────────────────────────────────────────
        case 'SET_CHARACTER_DISTRICT': {
            const { characterId, districtId } = action.payload;
            return {
                ...state,
                characterDistricts: {
                    ...state.characterDistricts,
                    [characterId]: districtId,
                },
            };
        }

        // ─── QUESTS ────────────────────────────────────────────────────────────────
        case 'START_QUEST': {
            const { factionId, questId, tier } = action.payload;
            return {
                ...state,
                activeQuests: {
                    ...state.activeQuests,
                    [factionId]: { questId, tier, progress: 0 },
                },
            };
        }

        case 'COMPLETE_QUEST': {
            const { factionId, questId } = action.payload;
            const { [factionId]: completed, ...remainingQuests } = state.activeQuests;
            return {
                ...state,
                activeQuests: remainingQuests,
                completedQuests: [...state.completedQuests, { factionId, questId, day: state.daysElapsed }],
            };
        }

        // ─── UI ────────────────────────────────────────────────────────────────────
        case 'TOGGLE_CALENDAR': {
            return { ...state, calendarOpen: !state.calendarOpen };
        }

        case 'SET_SELECTED_DISTRICT': {
            return { ...state, selectedDistrict: action.payload };
        }

        case 'SHOW_FACTION_DETAIL': {
            return { ...state, showFactionDetail: action.payload };
        }

        case 'RESET_FACTION_WARS': {
            return getInitialState(action.payload);
        }

        // ─── BATCH: Apply multiple consequences at once ────────────────────────────
        case 'APPLY_CONSEQUENCES': {
            let newState = { ...state };
            const consequences = action.payload;

            // Faction standing changes
            if (consequences.factionChanges) {
                const newStandings = { ...newState.factionStandings };
                Object.entries(consequences.factionChanges).forEach(([factionId, amount]) => {
                    const current = newStandings[factionId] || 0;
                    newStandings[factionId] = Math.max(-3, Math.min(3, current + amount));
                });
                newState.factionStandings = newStandings;
            }

            // Stability change
            if (consequences.stabilityChange) {
                newState.cityStability = Math.max(0, Math.min(20, newState.cityStability + consequences.stabilityChange));
            }

            // Reputation changes
            if (consequences.reputationChanges) {
                const newRep = { ...newState.reputation };
                Object.entries(consequences.reputationChanges).forEach(([meterId, amount]) => {
                    const meter = REPUTATION_METERS[meterId];
                    if (meter) {
                        const current = newRep[meterId] || 0;
                        newRep[meterId] = Math.max(meter.min, Math.min(meter.max, current + amount));
                    }
                });
                newState.reputation = newRep;
            }

            // Gold change (pass through to parent context)
            // This will be handled by the FactionWarsManager dispatching to GameContext

            return newState;
        }

        // ─── MERCHANTS ─────────────────────────────────────────────────────────────
        case 'OPEN_MERCHANT': {
            return { ...state, activeMerchant: action.payload };
        }

        case 'CLOSE_MERCHANT': {
            return { ...state, activeMerchant: null };
        }

        // ─── CITY CONDITIONS ──────────────────────────────────────────────────────
        case 'SET_CITY_CONDITION': {
            return { ...state, cityConditionImage: action.payload };
        }

        case 'TOGGLE_CONDITIONS_PANEL': {
            return { ...state, conditionsPanelOpen: !state.conditionsPanelOpen };
        }

        // ─── TENDAY EVENT TRACKING ─────────────────────────────────────────────────
        case 'RECORD_TENDAY_EVENT': {
            const { tendayNumber, eventId } = action.payload;
            return {
                ...state,
                lastTendayProcessed: tendayNumber,
                tendayEventHistory: [...state.tendayEventHistory, eventId],
                _tendayCrossed: null,
            };
        }

        case 'CLEAR_TENDAY_FLAG': {
            return { ...state, _tendayCrossed: null };
        }

        // ─── ACTION ECONOMY ──────────────────────────────────────────────────────
        case 'INIT_CHARACTER_ACTIONS': {
            const charIds = action.payload; // array of character ids
            const actions = {};
            for (const id of charIds) {
                actions[id] = { total: 5, spent: 0, bonus: 0, log: [] };
            }
            return { ...state, characterActions: { ...state.characterActions, ...actions } };
        }

        case 'SPEND_ACTION': {
            const { charId, cost, actionType, label } = action.payload;
            const charAct = state.characterActions[charId];
            if (!charAct) return state;
            return {
                ...state,
                characterActions: {
                    ...state.characterActions,
                    [charId]: {
                        ...charAct,
                        spent: charAct.spent + cost,
                        log: [...charAct.log, { type: actionType, label, cost, timestamp: Date.now() }],
                    },
                },
            };
        }

        case 'GRANT_BONUS_ACTIONS': {
            const { charId: bonusCharId, amount, reason } = action.payload;
            const bCharAct = state.characterActions[bonusCharId];
            if (!bCharAct) return state;
            return {
                ...state,
                characterActions: {
                    ...state.characterActions,
                    [bonusCharId]: {
                        ...bCharAct,
                        bonus: bCharAct.bonus + amount,
                        log: [...bCharAct.log, { type: 'bonus_granted', label: reason || `+${amount} bonus`, cost: -amount, timestamp: Date.now() }],
                    },
                },
            };
        }

        case 'TOGGLE_ACTION_TRACKER': {
            return { ...state, actionTrackerOpen: !state.actionTrackerOpen };
        }

        // ─── RESEARCH ────────────────────────────────────────────────────────────
        case 'DO_RESEARCH': {
            const districtId = action.payload;
            const current = state.researchProgress[districtId] || 0;
            return {
                ...state,
                researchProgress: { ...state.researchProgress, [districtId]: current + 1 },
            };
        }

        // ─── PARTY EFFORTS ───────────────────────────────────────────────────────
        case 'TOGGLE_PARTY_EFFORT_PANEL': {
            return { ...state, partyEffortPanelOpen: !state.partyEffortPanelOpen };
        }

        case 'COMPLETE_PARTY_EFFORT': {
            const { missionId, result, phaseResults } = action.payload;
            return {
                ...state,
                completedMissions: [...state.completedMissions, { id: missionId, result, phaseResults }],
                activePartyEffort: null,
            };
        }

        // ─── CHARACTER MANAGEMENT ───────────────────────────────────────────────
        case 'ASSIGN_CHARACTER_TO_FACTION_WARS': {
            const charId = action.payload;
            if (state.assignedCharacters.includes(charId)) return state;
            return {
                ...state,
                assignedCharacters: [...state.assignedCharacters, charId],
                characterDistricts: { ...state.characterDistricts, [charId]: 'harbor' },
                characterActions: {
                    ...state.characterActions,
                    [charId]: { total: 5, spent: 0, bonus: 0, log: [] },
                },
            };
        }

        case 'REMOVE_CHARACTER_FROM_FACTION_WARS': {
            const removeId = action.payload;
            const newAssigned = state.assignedCharacters.filter(id => id !== removeId);
            const newDistricts = { ...state.characterDistricts };
            delete newDistricts[removeId];
            const newActions = { ...state.characterActions };
            delete newActions[removeId];
            return {
                ...state,
                assignedCharacters: newAssigned,
                characterDistricts: newDistricts,
                characterActions: newActions,
                selectedCharacterForMove: state.selectedCharacterForMove === removeId ? null : state.selectedCharacterForMove,
            };
        }

        case 'SELECT_CHARACTER_FOR_MOVE': {
            return { ...state, selectedCharacterForMove: action.payload };
        }

        case 'REQUEST_MOVE': {
            return { ...state, pendingMove: action.payload }; // { charId, targetDistrictId }
        }

        case 'CONFIRM_MOVE': {
            if (!state.pendingMove) return state;
            const { charId: moveCharId, targetDistrictId } = state.pendingMove;
            return {
                ...state,
                characterDistricts: { ...state.characterDistricts, [moveCharId]: targetDistrictId },
                pendingMove: null,
                selectedCharacterForMove: null,
            };
        }

        case 'CANCEL_MOVE': {
            return { ...state, pendingMove: null };
        }

        case 'MOVE_CHARACTER_TO_DISTRICT': {
            const { charId: mvCharId, districtId: mvDistId } = action.payload;
            return {
                ...state,
                characterDistricts: { ...state.characterDistricts, [mvCharId]: mvDistId },
            };
        }

        // ─── ACTIVITY LOG ─────────────────────────────────────────────────────
        case 'LOG_ACTIVITY': {
            const entry = {
                id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                ...action.payload,
                day: state.daysElapsed,
                timestamp: Date.now(),
            };
            const newLog = [entry, ...state.activityLog].slice(0, 200);
            return { ...state, activityLog: newLog };
        }

        case 'TOGGLE_LOG_PANEL': {
            return { ...state, logPanelOpen: !state.logPanelOpen };
        }

        // ─── QUESTS ─────────────────────────────────────────────────────────
        case 'ACCEPT_QUEST': {
            const { factionId: qFactionId, questId, tier } = action.payload;
            return {
                ...state,
                activeQuests: {
                    ...state.activeQuests,
                    [qFactionId]: { questId, tier, progress: {} },
                },
            };
        }

        case 'UPDATE_QUEST_PROGRESS': {
            const { factionId: qpFaction, objectiveId, completed } = action.payload;
            const quest = state.activeQuests[qpFaction];
            if (!quest) return state;
            return {
                ...state,
                activeQuests: {
                    ...state.activeQuests,
                    [qpFaction]: {
                        ...quest,
                        progress: { ...quest.progress, [objectiveId]: completed },
                    },
                },
            };
        }

        case 'COMPLETE_QUEST': {
            const { factionId: cqFaction, questId: cqId, tier: cqTier, result: cqResult } = action.payload;
            const newActiveQuests = { ...state.activeQuests };
            delete newActiveQuests[cqFaction];
            return {
                ...state,
                activeQuests: newActiveQuests,
                completedQuests: [...state.completedQuests, { questId: cqId, factionId: cqFaction, tier: cqTier, result: cqResult }],
            };
        }

        case 'ABANDON_QUEST': {
            const newAQ = { ...state.activeQuests };
            delete newAQ[action.payload];
            return { ...state, activeQuests: newAQ };
        }

        case 'TOGGLE_QUEST_PANEL': {
            return { ...state, questPanelOpen: !state.questPanelOpen };
        }

        // ─── SAVE/LOAD ──────────────────────────────────────────────────────
        case 'LOAD_FACTION_WARS_STATE': {
            return { ...action.payload };
        }

        case 'TOGGLE_SAVE_LOAD_PANEL': {
            return { ...state, saveLoadPanelOpen: !state.saveLoadPanelOpen };
        }

        // ─── NPC RELATIONSHIPS ──────────────────────────────────────────────
        case 'UPDATE_NPC_RELATIONSHIP': {
            const { npcId, amount } = action.payload;
            const current = state.npcRelationships[npcId] || 0;
            const newValue = Math.max(-5, Math.min(5, current + amount));
            return {
                ...state,
                npcRelationships: { ...state.npcRelationships, [npcId]: newValue },
            };
        }

        case 'SET_NPC_RELATIONSHIP': {
            const { npcId: setNpcId, value: setValue } = action.payload;
            return {
                ...state,
                npcRelationships: { ...state.npcRelationships, [setNpcId]: Math.max(-5, Math.min(5, setValue)) },
            };
        }

        // ─── RANDOM ENCOUNTERS ──────────────────────────────────────────────
        case 'SET_ACTIVE_ENCOUNTER': {
            return { ...state, activeEncounter: action.payload };
        }

        case 'RESOLVE_ENCOUNTER': {
            return { ...state, activeEncounter: null };
        }

        // ─── REPUTATION CONSEQUENCES ────────────────────────────────────────
        case 'TRIGGER_CONSEQUENCE': {
            const consequenceId = action.payload;
            if (state.triggeredConsequences.includes(consequenceId)) return state;
            return {
                ...state,
                triggeredConsequences: [...state.triggeredConsequences, consequenceId],
            };
        }

        // ─── END GAME ──────────────────────────────────────────────────────
        case 'SET_END_GAME': {
            return { ...state, endGameResult: action.payload };
        }

        case 'CLEAR_END_GAME': {
            return { ...state, endGameResult: null };
        }

        default:
            return state;
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROVIDER
// ═══════════════════════════════════════════════════════════════════════════════

export function FactionWarsProvider({ children }) {
    const [state, dispatch] = useReducer(factionWarsReducer, getInitialState());

    // Memoize computed values
    const computed = useMemo(() => ({
        currentDate: parseDayOfYear(state.currentDay),
        dateString: getDateString(state.currentDay, state.currentYear),
        stabilityTier: getStabilityTier(state.cityStability),
        campaignPhase: CAMPAIGN_PHASES.find(p => p.id === state.campaignPhase) || CAMPAIGN_PHASES[0],
        // Find the dominant faction (highest influence)
        dominantFaction: FACTION_IDS.reduce((best, id) =>
            (state.factionInfluence[id] || 0) > (state.factionInfluence[best] || 0) ? id : best,
            FACTION_IDS[0]
        ),
        // Check if any faction hit critical thresholds
        factionsAtCritical: FACTION_IDS.filter(id => (state.factionInfluence[id] || 0) >= 8),
    }), [state.currentDay, state.currentYear, state.cityStability, state.campaignPhase, state.factionInfluence]);

    const value = useMemo(() => ({
        state,
        dispatch,
        computed,
        // Helper functions
        advanceDay: (days = 1) => dispatch({ type: 'ADVANCE_DAY', payload: { days } }),
        setDate: (dayOfYear, year) => dispatch({ type: 'SET_DATE', payload: { dayOfYear, year } }),
        updateFactionStanding: (factionId, amount) =>
            dispatch({ type: 'UPDATE_FACTION_STANDING', payload: { factionId, amount } }),
        updateStability: (amount) =>
            dispatch({ type: 'UPDATE_STABILITY', payload: { amount } }),
        updateReputation: (meterId, amount) =>
            dispatch({ type: 'UPDATE_REPUTATION', payload: { meterId, amount } }),
        setActiveEvent: (event) =>
            dispatch({ type: 'SET_ACTIVE_EVENT', payload: event }),
        resolveEvent: (event, choice, result) =>
            dispatch({ type: 'RESOLVE_EVENT', payload: { event, choice, result } }),
        applyConsequences: (consequences) =>
            dispatch({ type: 'APPLY_CONSEQUENCES', payload: consequences }),
        resetFactionWars: (config) =>
            dispatch({ type: 'RESET_FACTION_WARS', payload: config }),
        // Merchant helpers
        openMerchant: (merchantId) =>
            dispatch({ type: 'OPEN_MERCHANT', payload: merchantId }),
        closeMerchant: () =>
            dispatch({ type: 'CLOSE_MERCHANT' }),
        // City conditions
        setCityCondition: (conditionId) =>
            dispatch({ type: 'SET_CITY_CONDITION', payload: conditionId }),
        toggleConditionsPanel: () =>
            dispatch({ type: 'TOGGLE_CONDITIONS_PANEL' }),
        // Tenday tracking
        recordTendayEvent: (tendayNumber, eventId) =>
            dispatch({ type: 'RECORD_TENDAY_EVENT', payload: { tendayNumber, eventId } }),
        clearTendayFlag: () =>
            dispatch({ type: 'CLEAR_TENDAY_FLAG' }),
        // Action economy
        initCharacterActions: (charIds) =>
            dispatch({ type: 'INIT_CHARACTER_ACTIONS', payload: charIds }),
        spendAction: (charId, cost, actionType, label) =>
            dispatch({ type: 'SPEND_ACTION', payload: { charId, cost, actionType, label } }),
        grantBonusActions: (charId, amount, reason) =>
            dispatch({ type: 'GRANT_BONUS_ACTIONS', payload: { charId, amount, reason } }),
        toggleActionTracker: () =>
            dispatch({ type: 'TOGGLE_ACTION_TRACKER' }),
        // Research
        doResearch: (districtId) =>
            dispatch({ type: 'DO_RESEARCH', payload: districtId }),
        // Party efforts
        togglePartyEffortPanel: () =>
            dispatch({ type: 'TOGGLE_PARTY_EFFORT_PANEL' }),
        // Character management
        assignCharacter: (charId) =>
            dispatch({ type: 'ASSIGN_CHARACTER_TO_FACTION_WARS', payload: charId }),
        removeCharacter: (charId) =>
            dispatch({ type: 'REMOVE_CHARACTER_FROM_FACTION_WARS', payload: charId }),
        selectCharacterForMove: (charId) =>
            dispatch({ type: 'SELECT_CHARACTER_FOR_MOVE', payload: charId }),
        requestMove: (charId, targetDistrictId) =>
            dispatch({ type: 'REQUEST_MOVE', payload: { charId, targetDistrictId } }),
        confirmMove: () =>
            dispatch({ type: 'CONFIRM_MOVE' }),
        cancelMove: () =>
            dispatch({ type: 'CANCEL_MOVE' }),
        // Activity log
        logActivity: (entry) =>
            dispatch({ type: 'LOG_ACTIVITY', payload: entry }),
        toggleLogPanel: () =>
            dispatch({ type: 'TOGGLE_LOG_PANEL' }),
        // Quests
        acceptQuest: (factionId, questId, tier) =>
            dispatch({ type: 'ACCEPT_QUEST', payload: { factionId, questId, tier } }),
        updateQuestProgress: (factionId, objectiveId, completed) =>
            dispatch({ type: 'UPDATE_QUEST_PROGRESS', payload: { factionId, objectiveId, completed } }),
        completeQuest: (factionId, questId, tier, result) =>
            dispatch({ type: 'COMPLETE_QUEST', payload: { factionId, questId, tier, result } }),
        abandonQuest: (factionId) =>
            dispatch({ type: 'ABANDON_QUEST', payload: factionId }),
        toggleQuestPanel: () =>
            dispatch({ type: 'TOGGLE_QUEST_PANEL' }),
        // Save/Load
        loadFactionWarsState: (savedState) =>
            dispatch({ type: 'LOAD_FACTION_WARS_STATE', payload: savedState }),
        toggleSaveLoadPanel: () =>
            dispatch({ type: 'TOGGLE_SAVE_LOAD_PANEL' }),
        // NPC relationships
        updateNpcRelationship: (npcId, amount) =>
            dispatch({ type: 'UPDATE_NPC_RELATIONSHIP', payload: { npcId, amount } }),
        setNpcRelationship: (npcId, value) =>
            dispatch({ type: 'SET_NPC_RELATIONSHIP', payload: { npcId, value } }),
        // Random encounters
        setActiveEncounter: (encounter) =>
            dispatch({ type: 'SET_ACTIVE_ENCOUNTER', payload: encounter }),
        resolveEncounter: () =>
            dispatch({ type: 'RESOLVE_ENCOUNTER' }),
        // Reputation consequences
        triggerConsequence: (consequenceId) =>
            dispatch({ type: 'TRIGGER_CONSEQUENCE', payload: consequenceId }),
        // End game
        setEndGame: (result) =>
            dispatch({ type: 'SET_END_GAME', payload: result }),
        clearEndGame: () =>
            dispatch({ type: 'CLEAR_END_GAME' }),
    }), [state, dispatch, computed]);

    return (
        <FactionWarsContext.Provider value={value}>
            {children}
        </FactionWarsContext.Provider>
    );
}

export default FactionWarsContext;
