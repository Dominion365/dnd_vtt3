/**
 * GauntletContext.jsx - Dedicated Context for Gauntlet Mode
 * 
 * Separates all Gauntlet "The Dark" campaign logic from the main GameContext.
 * Handles faction standings, mission tracking, crowd favor, sponsor boons,
 * and all gauntlet-specific game rules.
 */

import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { initializeFactionStandings, initializePlayerMissionState, createCombatMissionTracker } from '../components/Gauntlet/FactionMissions';
import { FACTIONS, getAllFactions, getFaction, getFactionRival } from '../components/Gauntlet/FactionData';
import { SPONSORS, CROWD_THRESHOLDS, SECRET_GOALS, checkGauntletGoal, getRandomGoal } from '../components/Gauntlet/GauntletLogic';

// ═══════════════════════════════════════════════════════════════════════════════
// GAUNTLET CONTEXT
// ═══════════════════════════════════════════════════════════════════════════════

const GauntletContext = createContext();

export const useGauntlet = () => {
    const context = useContext(GauntletContext);
    if (!context) {
        throw new Error('useGauntlet must be used within a GauntletProvider');
    }
    return context;
};

/**
 * Optional hook that returns null instead of throwing when GauntletProvider is not available
 * Use this when the component should work both with and without GauntletProvider
 */
export const useGauntletOptional = () => {
    const context = useContext(GauntletContext);
    return context || null;
};

// ═══════════════════════════════════════════════════════════════════════════════
// INITIAL STATE
// ═══════════════════════════════════════════════════════════════════════════════

const getInitialState = () => ({
    // Core mode state
    isActive: false,
    phase: 'inactive', // 'inactive' | 'intro' | 'character_select' | 'hub' | 'combat' | 'victory' | 'defeat'
    
    // Wave progression
    wave: 1,
    maxWave: 10, // Victory condition
    nextWaveTheme: null,
    
    // Economy
    partyGold: 50, // Starting gold
    sponsorTokens: 0,
    
    // ═══════════════════════════════════════════════════════════════════
    // REST PHASE STATE (Arena Preparation Hall)
    // ═══════════════════════════════════════════════════════════════════
    
    // Merchant inventories (regenerated each rest phase)
    merchantInventories: {
        alchemy: [],
        magic: [],
        general: []
    },
    
    // Per-merchant relationship (persists across phases)
    merchantRelations: {
        'zyraxis': { priceModifier: 1.0, lockedUntilWave: null },
        'velindra': { priceModifier: 1.0, lockedUntilWave: null },
        'brom': { priceModifier: 1.0, lockedUntilWave: null }
    },
    
    // Player storage (4 slots per player)
    playerStorage: {},
    
    // Track which activities have been used this rest phase
    restActivitiesUsed: {},
    
    // Tavern state
    tavernEvents: [],
    
    // Last encounter result (for display)
    lastEncounterResult: null,
    
    // Rest phase rotation state for central screen
    restScreenRotated: false,
    
    // Crowd Favor (0-100)
    crowdFavor: 50,
    favorThresholds: CROWD_THRESHOLDS,
    
    // Faction System (NEW)
    factionStandings: initializeFactionStandings(),
    playerMissions: {}, // Map of playerId -> { selectedFaction, selectedMission, combatStats, etc. }
    combatTracker: null, // Active combat mission tracker
    
    // Legacy Sponsor System (for backwards compatibility)
    activeSponsor: null,
    sponsorBoons: [],
    
    // Secret Goals (legacy - per character)
    secretGoals: {}, // characterId -> { goalId, progress, completed }
    
    // Modifiers
    selectedModifiers: [],
    rewardMultiplier: 1.0,
    
    // Party characters (IDs only - actual data in GameContext)
    partyCharacterIds: [],
    
    // Combat state
    combatActive: false,
    currentEnemies: [],
    
    // Shop state
    shopInventory: [],
    shopRefreshed: false,
    
    // UI state
    showShop: false,
    showFactionSelector: false,
    selectorCharacterId: null,
    
    // Announcer
    announcerMessage: null,
    announcerType: null, // 'normal' | 'warning' | 'victory'
    
    // Chat/narrative logs specific to gauntlet
    gauntletLogs: []
});

// ═══════════════════════════════════════════════════════════════════════════════
// REDUCER
// ═══════════════════════════════════════════════════════════════════════════════

function gauntletReducer(state, action) {
    switch (action.type) {
        // ═══════════════════════════════════════════════════════════════════
        // MODE LIFECYCLE
        // ═══════════════════════════════════════════════════════════════════
        
        case 'START_GAUNTLET':
            return {
                ...getInitialState(),
                isActive: true,
                phase: 'intro'
            };
        
        case 'END_GAUNTLET':
            return getInitialState();
        
        case 'SET_PHASE':
            return {
                ...state,
                phase: action.payload
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // PARTY MANAGEMENT
        // ═══════════════════════════════════════════════════════════════════
        
        case 'SET_PARTY':
            // Initialize mission state for each party member
            const playerMissions = {};
            action.payload.forEach(charId => {
                playerMissions[charId] = initializePlayerMissionState();
            });
            
            return {
                ...state,
                partyCharacterIds: action.payload,
                playerMissions
            };
        
        case 'ADD_PARTY_MEMBER':
            if (state.partyCharacterIds.includes(action.payload)) {
                return state;
            }
            return {
                ...state,
                partyCharacterIds: [...state.partyCharacterIds, action.payload],
                playerMissions: {
                    ...state.playerMissions,
                    [action.payload]: initializePlayerMissionState()
                }
            };
        
        case 'REMOVE_PARTY_MEMBER':
            const { [action.payload]: removed, ...remainingMissions } = state.playerMissions;
            return {
                ...state,
                partyCharacterIds: state.partyCharacterIds.filter(id => id !== action.payload),
                playerMissions: remainingMissions
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // FACTION SYSTEM
        // ═══════════════════════════════════════════════════════════════════
        
        case 'SELECT_FACTION_MISSION': {
            const { characterId, factionId, missionId } = action.payload;
            const playerState = state.playerMissions[characterId];
            
            if (!playerState) return state;
            
            return {
                ...state,
                playerMissions: {
                    ...state.playerMissions,
                    [characterId]: {
                        ...playerState,
                        selectedFaction: factionId,
                        selectedMission: missionId,
                        missionStatus: 'pending'
                    }
                }
            };
        }
        
        case 'CLEAR_MISSION': {
            const { characterId } = action.payload;
            const playerState = state.playerMissions[characterId];
            
            if (!playerState) return state;
            
            return {
                ...state,
                playerMissions: {
                    ...state.playerMissions,
                    [characterId]: {
                        ...playerState,
                        selectedFaction: null,
                        selectedMission: null,
                        missionStatus: null
                    }
                }
            };
        }
        
        case 'UPDATE_MISSION_STATUS': {
            const { characterId, status } = action.payload;
            const playerState = state.playerMissions[characterId];
            
            if (!playerState) return state;
            
            return {
                ...state,
                playerMissions: {
                    ...state.playerMissions,
                    [characterId]: {
                        ...playerState,
                        missionStatus: status // 'pending' | 'complete' | 'failed'
                    }
                }
            };
        }
        
        case 'UPDATE_FACTION_STANDING': {
            const { factionId, change } = action.payload;
            const currentStanding = state.factionStandings[factionId] || 10;
            
            return {
                ...state,
                factionStandings: {
                    ...state.factionStandings,
                    [factionId]: currentStanding + change
                }
            };
        }
        
        case 'SET_FACTION_STANDINGS':
            return {
                ...state,
                factionStandings: action.payload
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // COMBAT TRACKING
        // ═══════════════════════════════════════════════════════════════════
        
        case 'START_COMBAT':
            return {
                ...state,
                combatActive: true,
                phase: 'combat',
                combatTracker: createCombatMissionTracker(),
                currentEnemies: action.payload.enemies || []
            };
        
        case 'END_COMBAT':
            return {
                ...state,
                combatActive: false,
                phase: 'hub',
                combatTracker: null,
                currentEnemies: []
            };
        
        case 'UPDATE_COMBAT_TRACKER':
            return {
                ...state,
                combatTracker: {
                    ...state.combatTracker,
                    ...action.payload
                }
            };
        
        case 'UPDATE_PLAYER_COMBAT_STATS': {
            const { characterId, stats } = action.payload;
            const playerState = state.playerMissions[characterId];
            
            if (!playerState) return state;
            
            return {
                ...state,
                playerMissions: {
                    ...state.playerMissions,
                    [characterId]: {
                        ...playerState,
                        combatStats: {
                            ...playerState.combatStats,
                            ...stats
                        }
                    }
                }
            };
        }
        
        // ═══════════════════════════════════════════════════════════════════
        // WAVE PROGRESSION
        // ═══════════════════════════════════════════════════════════════════
        
        case 'ADVANCE_WAVE':
            const newWave = state.wave + 1;
            return {
                ...state,
                wave: newWave,
                phase: newWave > state.maxWave ? 'victory' : 'hub',
                shopRefreshed: false,
                // Reset mission selections for new wave
                playerMissions: Object.fromEntries(
                    Object.entries(state.playerMissions).map(([id, mission]) => [
                        id,
                        {
                            ...initializePlayerMissionState(),
                            completedMissions: mission.completedMissions,
                            earnedRewards: mission.earnedRewards
                        }
                    ])
                )
            };
        
        case 'SET_NEXT_WAVE_THEME':
            return {
                ...state,
                nextWaveTheme: action.payload
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // ECONOMY
        // ═══════════════════════════════════════════════════════════════════
        
        case 'ADD_GOLD':
            return {
                ...state,
                partyGold: Math.max(0, state.partyGold + action.payload)
            };
        
        case 'SPEND_GOLD':
            if (state.partyGold < action.payload) return state;
            return {
                ...state,
                partyGold: state.partyGold - action.payload
            };
        
        case 'ADD_SPONSOR_TOKENS':
            return {
                ...state,
                sponsorTokens: Math.max(0, state.sponsorTokens + action.payload)
            };
        
        case 'SPEND_SPONSOR_TOKENS':
            if (state.sponsorTokens < action.payload) return state;
            return {
                ...state,
                sponsorTokens: state.sponsorTokens - action.payload
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // CROWD FAVOR
        // ═══════════════════════════════════════════════════════════════════
        
        case 'ADD_CROWD_FAVOR': {
            const oldFavor = state.crowdFavor;
            const newFavor = Math.min(100, Math.max(0, oldFavor + action.payload));
            
            // Check threshold crossings
            const thresholds = [20, 40, 60, 80, 100];
            let crossedThreshold = null;
            
            thresholds.forEach(t => {
                if (oldFavor < t && newFavor >= t) {
                    crossedThreshold = t;
                }
            });
            
            let newState = {
                ...state,
                crowdFavor: newFavor
            };
            
            // Add announcement for threshold crossing
            if (crossedThreshold) {
                newState.announcerMessage = `Crowd Favor: ${crossedThreshold}%! The audience loves you!`;
                newState.announcerType = 'normal';
                newState.gauntletLogs = [
                    ...state.gauntletLogs,
                    {
                        type: 'favor',
                        text: `Crowd favor reached ${crossedThreshold}%!`,
                        timestamp: Date.now()
                    }
                ];
            }
            
            return newState;
        }
        
        case 'SET_CROWD_FAVOR':
            return {
                ...state,
                crowdFavor: Math.min(100, Math.max(0, action.payload))
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // LEGACY SPONSOR SYSTEM
        // ═══════════════════════════════════════════════════════════════════
        
        case 'SET_ACTIVE_SPONSOR':
            return {
                ...state,
                activeSponsor: action.payload
            };
        
        case 'CLEAR_SPONSOR':
            return {
                ...state,
                activeSponsor: null,
                sponsorBoons: []
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // SECRET GOALS (LEGACY)
        // ═══════════════════════════════════════════════════════════════════
        
        case 'ASSIGN_SECRET_GOAL':
            return {
                ...state,
                secretGoals: {
                    ...state.secretGoals,
                    [action.payload.characterId]: {
                        ...action.payload.goal,
                        progress: 0,
                        completed: false
                    }
                }
            };
        
        case 'UPDATE_GOAL_PROGRESS': {
            const currentGoal = state.secretGoals[action.payload.characterId];
            if (!currentGoal) return state;
            
            const wasCompleted = currentGoal.completed;
            const isNowCompleted = action.payload.completed;
            const justCompleted = !wasCompleted && isNowCompleted;
            
            let newTokens = state.sponsorTokens;
            if (justCompleted) {
                newTokens += 1;
            }
            
            return {
                ...state,
                sponsorTokens: newTokens,
                secretGoals: {
                    ...state.secretGoals,
                    [action.payload.characterId]: {
                        ...currentGoal,
                        progress: action.payload.progress,
                        completed: action.payload.completed
                    }
                }
            };
        }
        
        // ═══════════════════════════════════════════════════════════════════
        // MODIFIERS
        // ═══════════════════════════════════════════════════════════════════
        
        case 'TOGGLE_MODIFIER': {
            const modId = action.payload;
            const isSelected = state.selectedModifiers.includes(modId);
            
            return {
                ...state,
                selectedModifiers: isSelected
                    ? state.selectedModifiers.filter(id => id !== modId)
                    : [...state.selectedModifiers, modId]
            };
        }
        
        case 'SET_MODIFIERS':
            return {
                ...state,
                selectedModifiers: action.payload
            };
        
        case 'SET_REWARD_MULTIPLIER':
            return {
                ...state,
                rewardMultiplier: action.payload
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // SHOP
        // ═══════════════════════════════════════════════════════════════════
        
        case 'SET_SHOP_INVENTORY':
            return {
                ...state,
                shopInventory: action.payload,
                shopRefreshed: true
            };
        
        case 'TOGGLE_SHOP':
            return {
                ...state,
                showShop: action.payload !== undefined ? action.payload : !state.showShop
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // UI STATE
        // ═══════════════════════════════════════════════════════════════════
        
        case 'SHOW_FACTION_SELECTOR':
            return {
                ...state,
                showFactionSelector: true,
                selectorCharacterId: action.payload
            };
        
        case 'HIDE_FACTION_SELECTOR':
            return {
                ...state,
                showFactionSelector: false,
                selectorCharacterId: null
            };
        
        case 'SET_ANNOUNCER':
            return {
                ...state,
                announcerMessage: action.payload.message,
                announcerType: action.payload.type || 'normal'
            };
        
        case 'CLEAR_ANNOUNCER':
            return {
                ...state,
                announcerMessage: null,
                announcerType: null
            };
        
        case 'ADD_GAUNTLET_LOG':
            return {
                ...state,
                gauntletLogs: [
                    ...state.gauntletLogs,
                    {
                        ...action.payload,
                        timestamp: Date.now()
                    }
                ]
            };
        
        case 'CLEAR_GAUNTLET_LOGS':
            return {
                ...state,
                gauntletLogs: []
            };
        
        // ═══════════════════════════════════════════════════════════════════
        // REST PHASE ACTIONS (Arena Preparation Hall)
        // ═══════════════════════════════════════════════════════════════════
        
        case 'SET_MERCHANT_INVENTORIES':
            return {
                ...state,
                merchantInventories: action.payload
            };
        
        case 'UPDATE_MERCHANT_RELATION': {
            const { merchantId, changes } = action.payload;
            return {
                ...state,
                merchantRelations: {
                    ...state.merchantRelations,
                    [merchantId]: {
                        ...state.merchantRelations[merchantId],
                        ...changes
                    }
                }
            };
        }
        
        case 'ADD_TO_STORAGE': {
            const { characterId, item, merchantId, price } = action.payload;
            const currentStorage = state.playerStorage[characterId] || [];
            if (currentStorage.length >= 4) return state; // Max 4 slots
            
            return {
                ...state,
                playerStorage: {
                    ...state.playerStorage,
                    [characterId]: [...currentStorage, { item, merchantId, reservedPrice: price }]
                }
            };
        }
        
        case 'REMOVE_FROM_STORAGE': {
            const { characterId, slotIndex } = action.payload;
            const currentStorage = state.playerStorage[characterId] || [];
            
            return {
                ...state,
                playerStorage: {
                    ...state.playerStorage,
                    [characterId]: currentStorage.filter((_, i) => i !== slotIndex)
                }
            };
        }
        
        case 'USE_REST_ACTIVITY': {
            const { characterId, activity } = action.payload;
            return {
                ...state,
                restActivitiesUsed: {
                    ...state.restActivitiesUsed,
                    [characterId]: {
                        ...state.restActivitiesUsed[characterId],
                        [activity]: true
                    }
                }
            };
        }
        
        case 'RESET_REST_ACTIVITIES':
            return {
                ...state,
                restActivitiesUsed: {}
            };
        
        case 'SET_LAST_ENCOUNTER_RESULT':
            return {
                ...state,
                lastEncounterResult: action.payload
            };
        
        case 'TOGGLE_REST_SCREEN_ROTATION':
            return {
                ...state,
                restScreenRotated: !state.restScreenRotated
            };
        
        case 'ADD_TAVERN_EVENT':
            return {
                ...state,
                tavernEvents: [...state.tavernEvents, action.payload]
            };
        
        case 'CLEAR_TAVERN_EVENTS':
            return {
                ...state,
                tavernEvents: []
            };
        
        default:
            return state;
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROVIDER COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export const GauntletProvider = ({ children }) => {
    const [state, dispatch] = useReducer(gauntletReducer, getInitialState());
    
    // ═══════════════════════════════════════════════════════════════════
    // ACTION CREATORS
    // ═══════════════════════════════════════════════════════════════════
    
    const startGauntlet = useCallback(() => {
        dispatch({ type: 'START_GAUNTLET' });
    }, []);
    
    const endGauntlet = useCallback(() => {
        dispatch({ type: 'END_GAUNTLET' });
    }, []);
    
    const setPhase = useCallback((phase) => {
        dispatch({ type: 'SET_PHASE', payload: phase });
    }, []);
    
    const setParty = useCallback((characterIds) => {
        dispatch({ type: 'SET_PARTY', payload: characterIds });
    }, []);
    
    const selectFactionMission = useCallback((characterId, factionId, missionId) => {
        dispatch({
            type: 'SELECT_FACTION_MISSION',
            payload: { characterId, factionId, missionId }
        });
    }, []);
    
    const updateMissionStatus = useCallback((characterId, status) => {
        dispatch({
            type: 'UPDATE_MISSION_STATUS',
            payload: { characterId, status }
        });
    }, []);
    
    const updateFactionStanding = useCallback((factionId, change) => {
        dispatch({
            type: 'UPDATE_FACTION_STANDING',
            payload: { factionId, change }
        });
        
        // Also update rival faction
        const faction = getFaction(factionId);
        if (faction && faction.rival) {
            const rivalChange = change > 0 ? -Math.floor(change / 2) : Math.floor(Math.abs(change) / 2);
            dispatch({
                type: 'UPDATE_FACTION_STANDING',
                payload: { factionId: faction.rival, change: rivalChange }
            });
        }
    }, []);
    
    const startCombat = useCallback((enemies = []) => {
        dispatch({ type: 'START_COMBAT', payload: { enemies } });
    }, []);
    
    const endCombat = useCallback(() => {
        dispatch({ type: 'END_COMBAT' });
    }, []);
    
    const advanceWave = useCallback(() => {
        dispatch({ type: 'ADVANCE_WAVE' });
    }, []);
    
    const setNextWaveTheme = useCallback((theme) => {
        dispatch({ type: 'SET_NEXT_WAVE_THEME', payload: theme });
    }, []);
    
    const addGold = useCallback((amount) => {
        dispatch({ type: 'ADD_GOLD', payload: amount });
    }, []);
    
    const spendGold = useCallback((amount) => {
        if (state.partyGold >= amount) {
            dispatch({ type: 'SPEND_GOLD', payload: amount });
            return true;
        }
        return false;
    }, [state.partyGold]);
    
    const addCrowdFavor = useCallback((amount) => {
        dispatch({ type: 'ADD_CROWD_FAVOR', payload: amount });
    }, []);
    
    const setCrowdFavor = useCallback((amount) => {
        dispatch({ type: 'SET_CROWD_FAVOR', payload: amount });
    }, []);
    
    const toggleModifier = useCallback((modId) => {
        dispatch({ type: 'TOGGLE_MODIFIER', payload: modId });
    }, []);
    
    const setActiveSponsor = useCallback((sponsorId) => {
        dispatch({ type: 'SET_ACTIVE_SPONSOR', payload: sponsorId });
    }, []);
    
    const assignSecretGoal = useCallback((characterId, goal) => {
        dispatch({ type: 'ASSIGN_SECRET_GOAL', payload: { characterId, goal } });
    }, []);
    
    const assignRandomGoal = useCallback((characterId) => {
        const goal = getRandomGoal();
        dispatch({ type: 'ASSIGN_SECRET_GOAL', payload: { characterId, goal } });
        return goal;
    }, []);
    
    const updateGoalProgress = useCallback((characterId, progress, completed) => {
        dispatch({
            type: 'UPDATE_GOAL_PROGRESS',
            payload: { characterId, progress, completed }
        });
    }, []);
    
    const showFactionSelector = useCallback((characterId) => {
        dispatch({ type: 'SHOW_FACTION_SELECTOR', payload: characterId });
    }, []);
    
    const hideFactionSelector = useCallback(() => {
        dispatch({ type: 'HIDE_FACTION_SELECTOR' });
    }, []);
    
    const setAnnouncer = useCallback((message, type = 'normal') => {
        dispatch({ type: 'SET_ANNOUNCER', payload: { message, type } });
        
        // Auto-clear after 4 seconds
        setTimeout(() => {
            dispatch({ type: 'CLEAR_ANNOUNCER' });
        }, 4000);
    }, []);
    
    const addLog = useCallback((type, text) => {
        dispatch({ type: 'ADD_GAUNTLET_LOG', payload: { type, text } });
    }, []);
    
    const toggleShop = useCallback((show) => {
        dispatch({ type: 'TOGGLE_SHOP', payload: show });
    }, []);
    
    const addSponsorTokens = useCallback((amount) => {
        dispatch({ type: 'ADD_SPONSOR_TOKENS', payload: amount });
    }, []);
    
    const updatePlayerCombatStats = useCallback((characterId, stats) => {
        dispatch({
            type: 'UPDATE_PLAYER_COMBAT_STATS',
            payload: { characterId, stats }
        });
    }, []);
    
    // ═══════════════════════════════════════════════════════════════════
    // REST PHASE / MERCHANT ACTION CREATORS
    // ═══════════════════════════════════════════════════════════════════
    
    const setMerchantInventories = useCallback((inventories) => {
        dispatch({ type: 'SET_MERCHANT_INVENTORIES', payload: inventories });
    }, []);
    
    const updateMerchantRelation = useCallback((merchantId, changes) => {
        dispatch({
            type: 'UPDATE_MERCHANT_RELATION',
            payload: { merchantId, changes }
        });
    }, []);
    
    const addToStorage = useCallback((characterId, item, merchantId, price) => {
        dispatch({
            type: 'ADD_TO_STORAGE',
            payload: { characterId, item, merchantId, price }
        });
    }, []);
    
    const removeFromStorage = useCallback((characterId, slotIndex) => {
        dispatch({
            type: 'REMOVE_FROM_STORAGE',
            payload: { characterId, slotIndex }
        });
    }, []);
    
    const useRestActivity = useCallback((characterId, activity) => {
        dispatch({
            type: 'USE_REST_ACTIVITY',
            payload: { characterId, activity }
        });
    }, []);
    
    const resetRestActivities = useCallback(() => {
        dispatch({ type: 'RESET_REST_ACTIVITIES' });
    }, []);
    
    const setLastEncounterResult = useCallback((result) => {
        dispatch({ type: 'SET_LAST_ENCOUNTER_RESULT', payload: result });
    }, []);
    
    const toggleRestScreenRotation = useCallback(() => {
        dispatch({ type: 'TOGGLE_REST_SCREEN_ROTATION' });
    }, []);
    
    const addTavernEvent = useCallback((event) => {
        dispatch({ type: 'ADD_TAVERN_EVENT', payload: event });
    }, []);
    
    const clearTavernEvents = useCallback(() => {
        dispatch({ type: 'CLEAR_TAVERN_EVENTS' });
    }, []);
    
    // ═══════════════════════════════════════════════════════════════════
    // COMPUTED VALUES
    // ═══════════════════════════════════════════════════════════════════
    
    const isVictory = state.wave > state.maxWave;
    const isDefeat = state.phase === 'defeat';
    const canStartCombat = state.phase === 'hub' && !state.combatActive;
    
    // Get faction data for all factions
    const factionsWithStandings = getAllFactions().map(faction => ({
        ...faction,
        standing: state.factionStandings[faction.id] || 10
    }));
    
    // ═══════════════════════════════════════════════════════════════════
    // CONTEXT VALUE
    // ═══════════════════════════════════════════════════════════════════
    
    const value = {
        // State
        state,
        dispatch,
        
        // Computed
        isVictory,
        isDefeat,
        canStartCombat,
        factionsWithStandings,
        
        // Actions - Core
        startGauntlet,
        endGauntlet,
        setPhase,
        setParty,
        
        // Actions - Faction System
        selectFactionMission,
        updateMissionStatus,
        updateFactionStanding,
        showFactionSelector,
        hideFactionSelector,
        
        // Actions - Combat
        startCombat,
        endCombat,
        updatePlayerCombatStats,
        
        // Actions - Progression
        advanceWave,
        setNextWaveTheme,
        
        // Actions - Economy
        addGold,
        spendGold,
        addSponsorTokens,
        
        // Actions - Crowd Favor
        addCrowdFavor,
        setCrowdFavor,
        
        // Actions - Modifiers
        toggleModifier,
        
        // Actions - Legacy Sponsors
        setActiveSponsor,
        
        // Actions - Secret Goals
        assignSecretGoal,
        assignRandomGoal,
        updateGoalProgress,
        
        // Actions - UI
        setAnnouncer,
        addLog,
        toggleShop,
        
        // Actions - Rest Phase / Merchants (Phase 2)
        setMerchantInventories,
        updateMerchantRelation,
        addToStorage,
        removeFromStorage,
        useRestActivity,
        resetRestActivities,
        setLastEncounterResult,
        toggleRestScreenRotation,
        addTavernEvent,
        clearTavernEvents,
        
        // Data exports for components
        SPONSORS,
        FACTIONS,
        SECRET_GOALS,
        CROWD_THRESHOLDS
    };
    
    return (
        <GauntletContext.Provider value={value}>
            {children}
        </GauntletContext.Provider>
    );
};

export default GauntletContext;
