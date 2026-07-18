/**
 * GauntletContext.jsx - Dedicated Context for Gauntlet Mode
 * 
 * Separates all Gauntlet "The Dark" campaign logic from the main GameContext.
 * Handles faction standings, mission tracking, crowd favor, sponsor boons,
 * and all gauntlet-specific game rules.
 */

import React, { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react';
import { useGame } from './GameContext';
import { initializeFactionStandings, initializePlayerMissionState, createCombatMissionTracker } from '../components/Gauntlet/FactionMissions';
import {
    FACTIONS,
    getAllFactions,
    getFaction,
    getFactionRival,
    GROUP_STANDING_BOUNDS,
    INDIVIDUAL_STANDING_BOUNDS,
    INDIVIDUAL_TO_GROUP_RATIO,
    DEFAULT_GROUP_STANDING,
    DEFAULT_INDIVIDUAL_STANDING
} from '../components/Gauntlet/FactionData';
import { SPONSORS, CROWD_THRESHOLDS, SECRET_GOALS, checkGauntletGoal, getRandomGoal } from '../components/Gauntlet/GauntletLogic';
import {
    SAVE_SLOTS,
    createSaveData,
    saveGame,
    loadGame,
    autoSave,
    deleteSave,
    getSaveMetadata,
    getAllSaves,
    hasSave,
    createGauntletRestoreActions,
    mergeLifetimeStats,
    addCharacterEvent,
    createDefaultLifetimeStats
} from '../systems/GauntletSaveManager';

// ═══════════════════════════════════════════════════════════════════════════════
// GAUNTLET CONTEXT
// ═══════════════════════════════════════════════════════════════════════════════

const GauntletContext = createContext();

const normalizeSponsorTokens = (tokens) => {
    if (typeof tokens === 'number') {
        return { green: 0, blue: Math.max(0, tokens), red: 0 };
    }

    if (!tokens || typeof tokens !== 'object') {
        return { green: 0, blue: 0, red: 0 };
    }

    return {
        green: Math.max(0, tokens.green || 0),
        blue: Math.max(0, tokens.blue || 0),
        red: Math.max(0, tokens.red || 0)
    };
};

const addSponsorTokenValues = (current, added) => {
    const currentTokens = normalizeSponsorTokens(current);
    const addedTokens = normalizeSponsorTokens(added);

    return {
        green: currentTokens.green + addedTokens.green,
        blue: currentTokens.blue + addedTokens.blue,
        red: currentTokens.red + addedTokens.red
    };
};

const canSpendSponsorTokens = (current, cost) => {
    const currentTokens = normalizeSponsorTokens(current);
    const costTokens = normalizeSponsorTokens(cost);

    return (
        currentTokens.green >= costTokens.green &&
        currentTokens.blue >= costTokens.blue &&
        currentTokens.red >= costTokens.red
    );
};

const spendSponsorTokenValues = (current, cost) => {
    const currentTokens = normalizeSponsorTokens(current);
    const costTokens = normalizeSponsorTokens(cost);

    return {
        green: currentTokens.green - costTokens.green,
        blue: currentTokens.blue - costTokens.blue,
        red: currentTokens.red - costTokens.red
    };
};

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

    // Save/Load state
    saveState: {
        isSaving: false,
        isLoading: false,
        lastSaveTime: null,
        lastAutoSaveTime: null,
        saveError: null,
        loadError: null,
        pendingLoad: null  // Save data waiting to be restored
    },

    // Play time tracking
    playTimeSeconds: 0,
    playTimeStarted: null,

    // Completed encounters history
    completedEncounters: [],

    // Wave progression
    wave: 1,
    maxWave: 10, // Victory condition
    nextWaveTheme: null,

    // Economy
    partyGold: 50, // Starting gold
    sponsorTokens: {
        green: 0,
        blue: 0,
        red: 0
    },

    // ═══════════════════════════════════════════════════════════════════
    // REST PHASE STATE (Arena Preparation Hall)
    // ═══════════════════════════════════════════════════════════════════

    // Merchant inventories keyed by merchant ID (regenerated each rest phase)
    // Structure: { [merchantId]: { ...config, inventory: [...] } }
    merchantInventories: {},

    // Track purchased limited items across waves (prevents re-appearing)
    merchantPreviousPurchases: [],

    // Per-player merchant inventories (randomized per player per rest phase)
    // Structure: { [characterId]: { [merchantId]: inventory[] } }
    playerMerchantInventories: {},

    // Per-merchant relationship (persists across phases)
    // Enhanced with haggle tracking per player
    merchantRelations: {
        'zyraxis': { priceModifier: 1.0, lockedUntilWave: null },
        'velindra': { priceModifier: 1.0, lockedUntilWave: null },
        'brom': { priceModifier: 1.0, lockedUntilWave: null }
    },

    // Per-player haggle results for current rest phase
    // Structure: { [characterId]: { [merchantId]: { priceModifier, haggledThisPhase, haggleResult } } }
    playerHaggleResults: {},

    // Player storage (4 slots per player)
    playerStorage: {},

    // ═══════════════════════════════════════════════════════════════════
    // STRONGHOLD/BASE SYSTEM
    // ═══════════════════════════════════════════════════════════════════

    // Built buildings with their tiers
    // Structure: { [buildingId]: { tier, builtAt } }
    builtBuildings: {},

    // Active build proposals
    // Structure: Array of { proposalId, buildingId, contributions, votes, status, createdAt }
    buildProposals: [],

    // Max buildings per run
    maxBuildings: 10,

    // Active proposal being contributed to (shared across all HUDs)
    // Structure: { buildingId, contributions: { [charId]: { gold, green, blue, red } }, confirmedPlayers: [], phase: 'contributing' | 'voting' }
    activeProposal: null,

    // Track battle statistics for unlock conditions
    battlesWonWithoutFleeing: 0,
    completedSecretGoals: [],
    completedRestEncounters: {},

    // Building random events (temporary buffs/debuffs)
    activeBuildingEvents: [],

    // Player and party choices made through stronghold activities.
    strongholdActivities: {
        training: {},
        pactBlessing: 'bless',
        boundHeroId: null,
        masterElixir: 'fortitude',
        brewedConsumables: [],
        quartermasterSupplies: [],
        requisition: null,
        gongResonance: 'war',
        studiedScroll: null,
        placementStyle: 'corners'
    },

    // Shared and personal charges for the current battle.
    strongholdBattleUsage: {},

    // ═══════════════════════════════════════════════════════════════════
    // HALL OF FAME & BETTING SYSTEM
    // ═══════════════════════════════════════════════════════════════════

    // Building contribution records (competitive betting results)
    // Structure: { [buildingId]: { contributors: [{charId, contribution, rank}], signature, builtAt } }
    buildingRecords: {},

    // Accumulated points from building contributions (Gold=4, Silver=2, Bronze=1)
    // Structure: { [charId]: totalPoints }
    hallOfFamePoints: {},

    // Track milestones awarded
    milestonesAwarded: {
        five: false,
        ten: false
    },

    // Pending skill point awards from building (top 3 get +2 skill points)
    // Structure: { [charId]: { points: 2, source: 'building_contribution' } }
    pendingSkillPoints: {},

    // Pending ability point awards from milestones
    // Structure: { [charId]: { points: X, source: 'milestone_5' | 'milestone_10' } }
    pendingAbilityPoints: {},

    // Active signing ceremony (when overbid >= 100 gold)
    // Structure: { buildingId, winnerId, signature: null }
    activeSigningCeremony: null,

    // Track which activities have been used this rest phase
    restActivitiesUsed: {},
    // Per-character time available during the current rest phase.
    restTime: {},
    restTimeCarryover: {},
    restRecoveryFlags: {},

    // Liar's Dice active lobbies (multiplayer joining)
    // Structure: { [lobbyId]: { hostId, hostName, betAmount, diceCount, gameMode, enableSpotOn, players: [{ id, name, avatar, ready }], phase: 'lobby' | 'playing', createdAt } }
    liarsDiceLobbies: {},

    // Tavern state
    tavernEvents: [],

    // Last encounter result (for display)
    lastEncounterResult: null,

    // Rest phase rotation state for central screen
    restScreenRotated: false,

    // Crowd Favor (0-100)
    crowdFavor: 50,
    favorThresholds: CROWD_THRESHOLDS,

    // Faction System - DUAL STANDING SYSTEM
    // Group standings (party-wide, -10 to 100 scale) - determines sponsor ACCESS
    groupFactionStandings: initializeFactionStandings(), // Start at 0 for all factions
    // Individual standings (per player per faction, -10 to +12 scale)
    individualFactionStandings: {}, // Structure: { [playerId]: { [factionId]: standing } }
    // Legacy factionStandings kept for compatibility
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
    gauntletLogs: [],

    // ═══════════════════════════════════════════════════════════════════
    // FACTION QUEST STATE
    // ═══════════════════════════════════════════════════════════════════

    factionQuest: {
        // Active quest being played
        active: null,
        // { questId, factionId, tier, startedAt, currentSceneIndex, currentSceneId }

        // Progress tracking
        progress: {
            successPoints: 0,
            totalChallenges: 0,
            passedChallenges: 0,
            meter: {
                type: null,
                current: 0,
                max: 10
            },
            choices: [],
            revealedInfo: [],
            triggeredBanter: [],
            characterContributions: {}
        },

        // Scene-specific state
        sceneState: {
            participantsSelected: [],
            challengeResults: {},
            awaitingInput: null,
            currentCharacterTurn: null
        },

        // Completed quests history
        completedQuests: []
    }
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
            // Legacy action - now updates group standing
            const { factionId, change } = action.payload;
            const currentStanding = state.groupFactionStandings[factionId] ?? DEFAULT_GROUP_STANDING;
            const newStanding = Math.max(
                GROUP_STANDING_BOUNDS.MIN,
                Math.min(GROUP_STANDING_BOUNDS.MAX, currentStanding + change)
            );

            return {
                ...state,
                groupFactionStandings: {
                    ...state.groupFactionStandings,
                    [factionId]: newStanding
                },
                // Also update legacy factionStandings for compatibility
                factionStandings: {
                    ...state.factionStandings,
                    [factionId]: newStanding
                }
            };
        }

        case 'SET_FACTION_STANDINGS':
            return {
                ...state,
                factionStandings: action.payload,
                groupFactionStandings: action.payload
            };

        // ═══════════════════════════════════════════════════════════════════
        // DUAL STANDING SYSTEM - NEW ACTIONS
        // ═══════════════════════════════════════════════════════════════════

        case 'UPDATE_GROUP_STANDING': {
            // Updates the party-wide group standing with a faction
            const { factionId, change } = action.payload;
            const currentStanding = state.groupFactionStandings[factionId] ?? DEFAULT_GROUP_STANDING;
            const newStanding = Math.max(
                GROUP_STANDING_BOUNDS.MIN,
                Math.min(GROUP_STANDING_BOUNDS.MAX, currentStanding + change)
            );

            return {
                ...state,
                groupFactionStandings: {
                    ...state.groupFactionStandings,
                    [factionId]: newStanding
                }
            };
        }

        case 'UPDATE_INDIVIDUAL_STANDING': {
            // Updates a specific player's individual standing with a faction
            const { characterId, factionId, change } = action.payload;
            const playerStandings = state.individualFactionStandings[characterId] || {};
            const currentStanding = playerStandings[factionId] ?? DEFAULT_INDIVIDUAL_STANDING;
            const newStanding = Math.max(
                INDIVIDUAL_STANDING_BOUNDS.MIN,
                Math.min(INDIVIDUAL_STANDING_BOUNDS.MAX, currentStanding + change)
            );

            return {
                ...state,
                individualFactionStandings: {
                    ...state.individualFactionStandings,
                    [characterId]: {
                        ...playerStandings,
                        [factionId]: newStanding
                    }
                }
            };
        }

        case 'DUAL_STANDING_UPDATE': {
            // Updates BOTH individual standing AND contributes to group standing
            // Individual gains full amount, group gains a fraction (INDIVIDUAL_TO_GROUP_RATIO)
            const { characterId, factionId, individualChange, groupChange } = action.payload;

            // Calculate individual standing change
            const playerStandings = state.individualFactionStandings[characterId] || {};
            const currentIndividual = playerStandings[factionId] ?? DEFAULT_INDIVIDUAL_STANDING;
            const newIndividual = Math.max(
                INDIVIDUAL_STANDING_BOUNDS.MIN,
                Math.min(INDIVIDUAL_STANDING_BOUNDS.MAX, currentIndividual + individualChange)
            );

            // Calculate group standing change (fraction of individual or explicit groupChange)
            const groupDelta = groupChange !== undefined
                ? groupChange
                : Math.floor(individualChange * INDIVIDUAL_TO_GROUP_RATIO);
            const currentGroup = state.groupFactionStandings[factionId] ?? DEFAULT_GROUP_STANDING;
            const newGroup = Math.max(
                GROUP_STANDING_BOUNDS.MIN,
                Math.min(GROUP_STANDING_BOUNDS.MAX, currentGroup + groupDelta)
            );

            return {
                ...state,
                individualFactionStandings: {
                    ...state.individualFactionStandings,
                    [characterId]: {
                        ...playerStandings,
                        [factionId]: newIndividual
                    }
                },
                groupFactionStandings: {
                    ...state.groupFactionStandings,
                    [factionId]: newGroup
                }
            };
        }

        case 'SET_GROUP_FACTION_STANDINGS':
            return {
                ...state,
                groupFactionStandings: action.payload
            };

        case 'SET_INDIVIDUAL_FACTION_STANDINGS':
            return {
                ...state,
                individualFactionStandings: action.payload
            };

        case 'INITIALIZE_PLAYER_STANDINGS': {
            // Initialize individual standings for a new player
            const { characterId } = action.payload;
            const initialStandings = {};
            Object.keys(FACTIONS).forEach(factionId => {
                initialStandings[factionId] = DEFAULT_INDIVIDUAL_STANDING;
            });

            return {
                ...state,
                individualFactionStandings: {
                    ...state.individualFactionStandings,
                    [characterId]: initialStandings
                }
            };
        }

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
            const restTimeCarryover = Object.fromEntries(
                Object.entries(state.restTime || {}).map(([characterId, entry]) => [characterId, Math.min(2, Math.max(0, entry.available || 0))])
            );
            return {
                ...state,
                wave: newWave,
                phase: newWave > state.maxWave ? 'victory' : 'hub',
                shopRefreshed: false,
                // Reset haggle results and merchant inventories for new rest phase
                playerHaggleResults: {},
                playerMerchantInventories: {},
                restTimeCarryover,
                restTime: {},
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

        case 'SET_PARTY_GOLD':
            return {
                ...state,
                partyGold: Math.max(0, action.payload || 0)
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
                sponsorTokens: addSponsorTokenValues(state.sponsorTokens, action.payload)
            };

        case 'SET_SPONSOR_TOKENS':
            return {
                ...state,
                sponsorTokens: normalizeSponsorTokens(action.payload)
            };

        case 'SPEND_SPONSOR_TOKENS':
            if (!canSpendSponsorTokens(state.sponsorTokens, action.payload)) return state;
            return {
                ...state,
                sponsorTokens: spendSponsorTokenValues(state.sponsorTokens, action.payload)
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

            let newTokens = normalizeSponsorTokens(state.sponsorTokens);
            if (justCompleted) {
                newTokens = addSponsorTokenValues(newTokens, { blue: 1 });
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

        // Track limited item purchases to prevent reappearing across waves
        case 'TRACK_MERCHANT_PURCHASE':
            return {
                ...state,
                merchantPreviousPurchases: [
                    ...(state.merchantPreviousPurchases || []),
                    ...(Array.isArray(action.payload) ? action.payload : [action.payload])
                ].filter((id, idx, arr) => arr.indexOf(id) === idx) // deduplicate
            };

        // Per-player merchant inventory (randomized per player)
        case 'SET_PLAYER_MERCHANT_INVENTORY': {
            const { characterId, merchantId, inventory } = action.payload;
            return {
                ...state,
                playerMerchantInventories: {
                    ...state.playerMerchantInventories,
                    [characterId]: {
                        ...state.playerMerchantInventories[characterId],
                        [merchantId]: inventory
                    }
                }
            };
        }

        // Update haggle result for a specific player and merchant
        case 'UPDATE_HAGGLE_RESULT': {
            const { characterId, merchantId, priceModifier, haggleResult, cannotShopThisRound } = action.payload;
            return {
                ...state,
                playerHaggleResults: {
                    ...state.playerHaggleResults,
                    [characterId]: {
                        ...state.playerHaggleResults[characterId],
                        [merchantId]: {
                            priceModifier,
                            haggledThisPhase: true,
                            haggleResult,
                            cannotShopThisRound: cannotShopThisRound || false
                        }
                    }
                }
            };
        }

        // Reset all haggle results (called when starting next mission)
        case 'RESET_HAGGLE_RESULTS':
            return {
                ...state,
                playerHaggleResults: {},
                playerMerchantInventories: {} // Also reset inventories for new rest phase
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
            const { characterId, item, merchantId, price, depositPaid = 0, depositRate = 0, depositBreakdown = [], reservationTotal } = action.payload;
            const currentStorage = state.playerStorage[characterId] || [];
            if (currentStorage.length >= 4) return state; // Max 4 slots
            if (currentStorage.some(slot => slot.item?.id === item?.id && slot.merchantId === merchantId)) return state;

            const reservedQuantity = Math.max(1, Math.floor(Number(item?.quantity) || 1));

            return {
                ...state,
                playerStorage: {
                    ...state.playerStorage,
                    [characterId]: [...currentStorage, {
                        item: { ...item, quantity: reservedQuantity },
                        merchantId,
                        reservedPrice: price,
                        reservedQuantity,
                        depositPaid,
                        depositRate,
                        depositBreakdown,
                        reservationTotal: reservationTotal ?? price * reservedQuantity
                    }]
                }
            };
        }

        case 'UPDATE_STORAGE_QUANTITY': {
            const { characterId, slotIndex, quantity, depositPaid } = action.payload;
            const currentStorage = state.playerStorage[characterId] || [];
            const remainingQuantity = Math.max(0, Math.floor(Number(quantity) || 0));

            return {
                ...state,
                playerStorage: {
                    ...state.playerStorage,
                    [characterId]: remainingQuantity === 0
                        ? currentStorage.filter((_, index) => index !== slotIndex)
                        : currentStorage.map((slot, index) => index === slotIndex
                            ? {
                                ...slot,
                                reservedQuantity: remainingQuantity,
                                ...(depositPaid !== undefined && { depositPaid }),
                                item: { ...slot.item, quantity: remainingQuantity }
                            }
                            : slot)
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

        // ═══════════════════════════════════════════════════════════════════
        // LIAR'S DICE LOBBIES
        // ═══════════════════════════════════════════════════════════════════

        case 'CREATE_LIARS_DICE_LOBBY': {
            const { lobbyId, hostId, hostName, hostAvatar, betAmount, diceCount, gameMode, enableSpotOn } = action.payload;
            return {
                ...state,
                liarsDiceLobbies: {
                    ...state.liarsDiceLobbies,
                    [lobbyId]: {
                        hostId,
                        hostName,
                        betAmount,
                        diceCount,
                        gameMode,
                        enableSpotOn,
                        players: [{ id: hostId, name: hostName, avatar: hostAvatar || '⚔️', ready: true, isHost: true }],
                        phase: 'lobby',
                        createdAt: Date.now()
                    }
                }
            };
        }

        case 'JOIN_LIARS_DICE_LOBBY': {
            const { lobbyId, playerId, playerName, playerAvatar } = action.payload;
            const lobby = state.liarsDiceLobbies[lobbyId];
            if (!lobby || lobby.phase !== 'lobby') return state;
            if (lobby.players.length >= 4) return state; // Max 4 human players
            if (lobby.players.some(p => p.id === playerId)) return state; // Already joined

            return {
                ...state,
                liarsDiceLobbies: {
                    ...state.liarsDiceLobbies,
                    [lobbyId]: {
                        ...lobby,
                        players: [...lobby.players, { id: playerId, name: playerName, avatar: playerAvatar || '👤', ready: false, isHost: false }]
                    }
                }
            };
        }

        case 'LEAVE_LIARS_DICE_LOBBY': {
            const { lobbyId, playerId } = action.payload;
            const lobby = state.liarsDiceLobbies[lobbyId];
            if (!lobby) return state;

            // If host leaves, close the lobby
            if (lobby.hostId === playerId) {
                const { [lobbyId]: removed, ...remaining } = state.liarsDiceLobbies;
                return { ...state, liarsDiceLobbies: remaining };
            }

            return {
                ...state,
                liarsDiceLobbies: {
                    ...state.liarsDiceLobbies,
                    [lobbyId]: {
                        ...lobby,
                        players: lobby.players.filter(p => p.id !== playerId)
                    }
                }
            };
        }

        case 'SET_PLAYER_READY_LIARS_DICE':
        case 'UPDATE_LIARS_DICE_PLAYER_READY': {
            const { lobbyId, playerId, ready } = action.payload;
            const lobby = state.liarsDiceLobbies[lobbyId];
            if (!lobby) return state;

            return {
                ...state,
                liarsDiceLobbies: {
                    ...state.liarsDiceLobbies,
                    [lobbyId]: {
                        ...lobby,
                        players: lobby.players.map(p => p.id === playerId ? { ...p, ready } : p)
                    }
                }
            };
        }

        case 'KICK_LIARS_DICE_PLAYER': {
            const { lobbyId, playerId } = action.payload;
            const lobby = state.liarsDiceLobbies[lobbyId];
            if (!lobby) return state;

            // Remove the player from the lobby
            return {
                ...state,
                liarsDiceLobbies: {
                    ...state.liarsDiceLobbies,
                    [lobbyId]: {
                        ...lobby,
                        players: lobby.players.filter(p => p.id !== playerId)
                    }
                }
            };
        }

        case 'UPDATE_LIARS_DICE_SETTINGS': {
            const { lobbyId, settings } = action.payload;
            const lobby = state.liarsDiceLobbies[lobbyId];
            if (!lobby) return state;

            // Reset all non-host players' ready state when settings change
            const updatedPlayers = lobby.players.map(p =>
                p.isHost ? p : { ...p, ready: false }
            );

            return {
                ...state,
                liarsDiceLobbies: {
                    ...state.liarsDiceLobbies,
                    [lobbyId]: {
                        ...lobby,
                        ...settings,
                        players: updatedPlayers
                    }
                }
            };
        }

        case 'START_LIARS_DICE_GAME': {
            const { lobbyId } = action.payload;
            const lobby = state.liarsDiceLobbies[lobbyId];
            if (!lobby) return state;

            return {
                ...state,
                liarsDiceLobbies: {
                    ...state.liarsDiceLobbies,
                    [lobbyId]: {
                        ...lobby,
                        phase: 'playing'
                    }
                }
            };
        }

        case 'CLOSE_LIARS_DICE_LOBBY': {
            const { lobbyId } = action.payload;
            const { [lobbyId]: removed, ...remaining } = state.liarsDiceLobbies;
            return { ...state, liarsDiceLobbies: remaining };
        }

        // ═══════════════════════════════════════════════════════════════════
        // SAVE/LOAD ACTIONS
        // ═══════════════════════════════════════════════════════════════════

        case 'SAVE_STARTED':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    isSaving: true,
                    saveError: null
                }
            };

        case 'SAVE_COMPLETED':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    isSaving: false,
                    lastSaveTime: Date.now(),
                    saveError: null
                }
            };

        case 'SAVE_FAILED':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    isSaving: false,
                    saveError: action.payload
                }
            };

        case 'AUTOSAVE_COMPLETED':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    lastAutoSaveTime: Date.now()
                }
            };

        case 'LOAD_STARTED':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    isLoading: true,
                    loadError: null
                }
            };

        case 'LOAD_COMPLETED':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    isLoading: false,
                    loadError: null
                }
            };

        case 'LOAD_FAILED':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    isLoading: false,
                    loadError: action.payload
                }
            };

        case 'SET_PENDING_LOAD':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    pendingLoad: action.payload
                }
            };

        case 'CLEAR_PENDING_LOAD':
            return {
                ...state,
                saveState: {
                    ...state.saveState,
                    pendingLoad: null
                }
            };

        // ═══════════════════════════════════════════════════════════════════
        // PLAY TIME TRACKING
        // ═══════════════════════════════════════════════════════════════════

        case 'START_PLAY_TIMER':
            return {
                ...state,
                playTimeStarted: Date.now()
            };

        case 'STOP_PLAY_TIMER': {
            const elapsed = state.playTimeStarted
                ? Math.floor((Date.now() - state.playTimeStarted) / 1000)
                : 0;
            return {
                ...state,
                playTimeSeconds: state.playTimeSeconds + elapsed,
                playTimeStarted: null
            };
        }

        case 'SET_PLAY_TIME':
            return {
                ...state,
                playTimeSeconds: action.payload
            };

        // ═══════════════════════════════════════════════════════════════════
        // ENCOUNTER HISTORY
        // ═══════════════════════════════════════════════════════════════════

        case 'ADD_COMPLETED_ENCOUNTER':
            return {
                ...state,
                completedEncounters: [
                    ...state.completedEncounters,
                    {
                        ...action.payload,
                        completedAt: Date.now()
                    }
                ]
            };

        case 'CLEAR_COMPLETED_ENCOUNTERS':
            return {
                ...state,
                completedEncounters: []
            };

        // ═══════════════════════════════════════════════════════════════════
        // STRONGHOLD SYSTEM
        // ═══════════════════════════════════════════════════════════════════

        case 'PROPOSE_BUILD': {
            const { proposalId, buildingId, bypassLimit = false } = action.payload;

            // Check if max buildings reached
            if (!bypassLimit && Object.keys(state.builtBuildings).length >= state.maxBuildings) {
                return state;
            }

            return {
                ...state,
                buildProposals: [
                    ...state.buildProposals,
                    {
                        proposalId,
                        buildingId,
                        contributions: {},
                        votes: {},
                        status: 'pending',
                        createdAt: Date.now()
                    }
                ]
            };
        }

        case 'CONTRIBUTE_TO_BUILD': {
            const { proposalId, characterId, contribution } = action.payload;
            const proposal = state.buildProposals.find(p => p.proposalId === proposalId);

            if (!proposal || proposal.status !== 'pending') return state;

            return {
                ...state,
                buildProposals: state.buildProposals.map(p => {
                    if (p.proposalId === proposalId) {
                        const existingContribution = p.contributions[characterId] || { gold: 0, green: 0, blue: 0, red: 0 };
                        return {
                            ...p,
                            contributions: {
                                ...p.contributions,
                                [characterId]: {
                                    gold: existingContribution.gold + (contribution.gold || 0),
                                    green: existingContribution.green + (contribution.green || 0),
                                    blue: existingContribution.blue + (contribution.blue || 0),
                                    red: existingContribution.red + (contribution.red || 0)
                                }
                            }
                        };
                    }
                    return p;
                })
            };
        }

        case 'VOTE_ON_BUILD': {
            const { proposalId, characterId, vote } = action.payload;
            const proposal = state.buildProposals.find(p => p.proposalId === proposalId);

            if (!proposal || proposal.status !== 'pending') return state;

            return {
                ...state,
                buildProposals: state.buildProposals.map(p => {
                    if (p.proposalId === proposalId) {
                        return {
                            ...p,
                            votes: {
                                ...p.votes,
                                [characterId]: vote
                            },
                            status: 'voting'
                        };
                    }
                    return p;
                })
            };
        }

        case 'COMPLETE_BUILD': {
            const { proposalId, tier = 1 } = action.payload;
            const proposal = state.buildProposals.find(p => p.proposalId === proposalId);

            if (!proposal) return state;

            return {
                ...state,
                builtBuildings: {
                    ...state.builtBuildings,
                    [proposal.buildingId]: {
                        tier,
                        builtAt: Date.now()
                    }
                },
                buildProposals: state.buildProposals.filter(p => p.proposalId !== proposalId)
            };
        }

        case 'CANCEL_BUILD_PROPOSAL': {
            const { proposalId } = action.payload;
            return {
                ...state,
                buildProposals: state.buildProposals.filter(p => p.proposalId !== proposalId)
            };
        }

        case 'UPGRADE_BUILDING': {
            const { buildingId, newTier } = action.payload;

            return {
                ...state,
                builtBuildings: {
                    ...state.builtBuildings,
                    [buildingId]: {
                        tier: newTier,
                        builtAt: state.builtBuildings[buildingId].builtAt
                    }
                }
            };
        }

        case 'INITIALIZE_REST_TIME':
            return {
                ...state,
                restTime: action.payload || {},
                restRecoveryFlags: {}
            };

        case 'SPEND_REST_TIME': {
            const { characterId, amount = 1, reason = 'Rest activity' } = action.payload;
            const current = state.restTime?.[characterId];
            if (!current || amount <= 0 || current.available < amount) return state;
            return {
                ...state,
                restTime: {
                    ...state.restTime,
                    [characterId]: {
                        ...current,
                        available: current.available - amount,
                        spent: (current.spent || 0) + amount,
                        history: [...(current.history || []), { change: -amount, reason, timestamp: Date.now() }]
                    }
                }
            };
        }

        case 'ADJUST_REST_TIME': {
            const { characterId, amount = 0, reason = 'Rest event' } = action.payload;
            const current = state.restTime?.[characterId];
            if (!current || !amount) return state;
            const available = Math.max(0, Math.min(8, current.available + amount));
            return {
                ...state,
                restTime: {
                    ...state.restTime,
                    [characterId]: {
                        ...current,
                        available,
                        maximum: amount > 0 ? Math.max(current.maximum, available) : current.maximum,
                        history: [...(current.history || []), { change: available - current.available, reason, timestamp: Date.now() }]
                    }
                }
            };
        }

        case 'RECORD_REST_RECOVERY_FLAG': {
            const { characterId, flag, value = true } = action.payload;
            return {
                ...state,
                restRecoveryFlags: {
                    ...state.restRecoveryFlags,
                    [characterId]: { ...(state.restRecoveryFlags?.[characterId] || {}), [flag]: value }
                }
            };
        }

        case 'SET_STRONGHOLD_ACTIVITY': {
            const { key, value } = action.payload;
            return {
                ...state,
                strongholdActivities: {
                    ...state.strongholdActivities,
                    [key]: value
                }
            };
        }

        case 'SET_CHARACTER_STRONGHOLD_ACTIVITY': {
            const { key, characterId, value } = action.payload;
            return {
                ...state,
                strongholdActivities: {
                    ...state.strongholdActivities,
                    [key]: {
                        ...(state.strongholdActivities?.[key] || {}),
                        [characterId]: value
                    }
                }
            };
        }

        case 'RESET_STRONGHOLD_BATTLE_USAGE':
            return {
                ...state,
                strongholdBattleUsage: action.payload || {}
            };

        case 'USE_STRONGHOLD_CHARGE': {
            const { key, amount = 1 } = action.payload;
            const current = state.strongholdBattleUsage?.[key] || 0;
            if (current < amount) return state;
            return {
                ...state,
                strongholdBattleUsage: {
                    ...state.strongholdBattleUsage,
                    [key]: current - amount
                }
            };
        }

        case 'TRACK_BATTLE_WIN': {
            const { withoutFleeing = true } = action.payload || {};
            return {
                ...state,
                battlesWonWithoutFleeing: withoutFleeing
                    ? state.battlesWonWithoutFleeing + 1
                    : state.battlesWonWithoutFleeing
            };
        }

        case 'COMPLETE_SECRET_GOAL': {
            const { goalId } = action.payload;

            return {
                ...state,
                completedSecretGoals: [
                    ...state.completedSecretGoals,
                    goalId
                ]
            };
        }

        case 'COMPLETE_REST_ENCOUNTER': {
            const { encounterId, success } = action.payload;

            return {
                ...state,
                completedRestEncounters: {
                    ...state.completedRestEncounters,
                    [encounterId]: {
                        success,
                        completedAt: Date.now()
                    }
                }
            };
        }

        case 'ADD_BUILDING_EVENT': {
            return {
                ...state,
                activeBuildingEvents: [
                    ...state.activeBuildingEvents,
                    {
                        eventId: `event_${Date.now()}`,
                        ...action.payload,
                        createdAt: Date.now()
                    }
                ]
            };
        }

        case 'REMOVE_BUILDING_EVENT': {
            const { eventId } = action.payload;
            return {
                ...state,
                activeBuildingEvents: state.activeBuildingEvents.filter(e => e.eventId !== eventId)
            };
        }

        // ═══════════════════════════════════════════════════════════════════
        // ACTIVE PROPOSAL SYSTEM (Real-time contribution across HUDs)
        // ═══════════════════════════════════════════════════════════════════

        case 'START_ACTIVE_PROPOSAL': {
            const { buildingId } = action.payload;
            return {
                ...state,
                activeProposal: {
                    buildingId,
                    contributions: {},
                    confirmedPlayers: [],
                    votes: {},
                    phase: 'contributing',
                    startedAt: Date.now()
                }
            };
        }

        case 'UPDATE_ACTIVE_PROPOSAL_CONTRIBUTION': {
            const { characterId, resourceType, amount } = action.payload;
            if (!state.activeProposal) return state;

            const currentContrib = state.activeProposal.contributions[characterId] || { gold: 0, green: 0, blue: 0, red: 0 };

            return {
                ...state,
                activeProposal: {
                    ...state.activeProposal,
                    contributions: {
                        ...state.activeProposal.contributions,
                        [characterId]: {
                            ...currentContrib,
                            [resourceType]: amount
                        }
                    }
                }
            };
        }

        case 'CONFIRM_PLAYER_CONTRIBUTION': {
            const { characterId } = action.payload;
            if (!state.activeProposal) return state;

            const alreadyConfirmed = state.activeProposal.confirmedPlayers.includes(characterId);
            if (alreadyConfirmed) return state;

            return {
                ...state,
                activeProposal: {
                    ...state.activeProposal,
                    confirmedPlayers: [...state.activeProposal.confirmedPlayers, characterId]
                }
            };
        }

        case 'START_ACTIVE_PROPOSAL_VOTING': {
            if (!state.activeProposal) return state;

            return {
                ...state,
                activeProposal: {
                    ...state.activeProposal,
                    phase: 'voting',
                    votes: {}
                }
            };
        }

        case 'CAST_ACTIVE_PROPOSAL_VOTE': {
            const { characterId, vote } = action.payload;
            if (!state.activeProposal || state.activeProposal.phase !== 'voting') return state;

            return {
                ...state,
                activeProposal: {
                    ...state.activeProposal,
                    votes: {
                        ...state.activeProposal.votes,
                        [characterId]: vote // 'yes' | 'no'
                    }
                }
            };
        }

        case 'CLEAR_ACTIVE_PROPOSAL': {
            return {
                ...state,
                activeProposal: null
            };
        }

        // ═══════════════════════════════════════════════════════════════════
        // HALL OF FAME & BETTING SYSTEM
        // ═══════════════════════════════════════════════════════════════════

        case 'RECORD_BUILDING_CONTRIBUTION': {
            // Called when a building is successfully built
            // Calculates top 3 contributors, awards points, triggers ceremonies
            const { buildingId, contributions, buildingCost } = action.payload;

            // Calculate contribution value for each character (tokens = 4 gold)
            const contributorValues = Object.entries(contributions).map(([charId, contrib]) => ({
                charId,
                contribution: (contrib.gold || 0) +
                    ((contrib.green || 0) * 4) +
                    ((contrib.blue || 0) * 4) +
                    ((contrib.red || 0) * 4)
            })).sort((a, b) => b.contribution - a.contribution);

            // Assign ranks
            const rankedContributors = contributorValues.map((c, i) => ({
                ...c,
                rank: i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : null
            })).filter(c => c.rank !== null && c.contribution > 0);

            // Calculate total contribution and overbid
            const totalContribution = contributorValues.reduce((sum, c) => sum + c.contribution, 0);
            const overbid = totalContribution - buildingCost;

            // Update Hall of Fame points
            const newPoints = { ...state.hallOfFamePoints };
            rankedContributors.forEach(c => {
                const pointValue = c.rank === 'gold' ? 4 : c.rank === 'silver' ? 2 : 1;
                newPoints[c.charId] = (newPoints[c.charId] || 0) + pointValue;
            });

            // Award skill points to top 3 (+2 each)
            const newSkillPoints = { ...state.pendingSkillPoints };
            rankedContributors.forEach(c => {
                newSkillPoints[c.charId] = {
                    points: 2,
                    source: 'building_contribution',
                    buildingId
                };
            });

            // Check for signing ceremony (overbid >= 100)
            let signingCeremony = null;
            if (overbid >= 100 && rankedContributors.length > 0) {
                signingCeremony = {
                    buildingId,
                    winnerId: rankedContributors[0].charId,
                    signature: null
                };
            }

            return {
                ...state,
                buildingRecords: {
                    ...state.buildingRecords,
                    [buildingId]: {
                        contributors: rankedContributors,
                        signature: null,
                        overbid,
                        totalContribution,
                        builtAt: Date.now()
                    }
                },
                hallOfFamePoints: newPoints,
                pendingSkillPoints: newSkillPoints,
                activeSigningCeremony: signingCeremony
            };
        }

        case 'COMPLETE_SIGNING_CEREMONY': {
            const { buildingId, signatureDataUrl } = action.payload;

            if (!state.buildingRecords[buildingId]) return state;

            return {
                ...state,
                buildingRecords: {
                    ...state.buildingRecords,
                    [buildingId]: {
                        ...state.buildingRecords[buildingId],
                        signature: signatureDataUrl
                    }
                },
                activeSigningCeremony: null
            };
        }

        case 'CANCEL_SIGNING_CEREMONY': {
            return {
                ...state,
                activeSigningCeremony: null
            };
        }

        case 'CONSUME_SKILL_POINTS': {
            const { characterId } = action.payload;
            const { [characterId]: consumed, ...remaining } = state.pendingSkillPoints;
            return {
                ...state,
                pendingSkillPoints: remaining
            };
        }

        case 'CONSUME_ABILITY_POINTS': {
            const { characterId } = action.payload;
            const { [characterId]: consumed, ...remaining } = state.pendingAbilityPoints;
            return {
                ...state,
                pendingAbilityPoints: remaining
            };
        }

        case 'CHECK_MILESTONE_REWARDS': {
            const buildingCount = Object.keys(state.builtBuildings).length;
            let newState = { ...state };

            // Check 5 building milestone
            if (buildingCount >= 5 && !state.milestonesAwarded.five) {
                // Calculate rankings by total points
                const rankings = Object.entries(state.hallOfFamePoints)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3);

                const abilityRewards = {};
                if (rankings[0]) abilityRewards[rankings[0][0]] = { points: 2, source: 'milestone_5' };
                if (rankings[1]) abilityRewards[rankings[1][0]] = { points: 1, source: 'milestone_5' };
                if (rankings[2]) abilityRewards[rankings[2][0]] = { points: 1, source: 'milestone_5' };

                newState = {
                    ...newState,
                    milestonesAwarded: { ...newState.milestonesAwarded, five: true },
                    pendingAbilityPoints: { ...newState.pendingAbilityPoints, ...abilityRewards }
                };
            }

            // Check 10 building milestone
            if (buildingCount >= 10 && !state.milestonesAwarded.ten) {
                const rankings = Object.entries(state.hallOfFamePoints)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3);

                const abilityRewards = {};
                if (rankings[0]) abilityRewards[rankings[0][0]] = { points: 3, source: 'milestone_10' };
                if (rankings[1]) abilityRewards[rankings[1][0]] = { points: 2, source: 'milestone_10' };
                if (rankings[2]) abilityRewards[rankings[2][0]] = { points: 2, source: 'milestone_10' };

                newState = {
                    ...newState,
                    milestonesAwarded: { ...newState.milestonesAwarded, ten: true },
                    pendingAbilityPoints: { ...newState.pendingAbilityPoints, ...abilityRewards }
                };
            }

            return newState;
        }

        // ═══════════════════════════════════════════════════════════════════
        // FULL STATE RESTORATION (from save)
        // ═══════════════════════════════════════════════════════════════════

        // ═══════════════════════════════════════════════════════════════════
        // FACTION QUEST ACTIONS
        // ═══════════════════════════════════════════════════════════════════

        case 'START_FACTION_QUEST': {
            const { questId, factionId, tier, quest } = action.payload;
            const firstScene = quest.scenes[0];

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    active: {
                        questId,
                        factionId,
                        tier,
                        name: quest.name,
                        startedAt: Date.now(),
                        currentSceneIndex: 0,
                        currentSceneId: firstScene?.id || null
                    },
                    progress: {
                        successPoints: 0,
                        totalChallenges: 0,
                        passedChallenges: 0,
                        meter: {
                            type: quest.metadata?.centralMeter?.type || null,
                            current: quest.metadata?.centralMeter?.startAt || 0,
                            max: quest.metadata?.centralMeter?.max || 10,
                            failAt: quest.metadata?.centralMeter?.failAt || 10
                        },
                        choices: [],
                        revealedInfo: [],
                        triggeredBanter: [],
                        characterContributions: {}
                    },
                    sceneState: {
                        participantsSelected: [],
                        challengeResults: {},
                        awaitingInput: null,
                        currentCharacterTurn: null
                    }
                }
            };
        }

        case 'ADVANCE_QUEST_SCENE': {
            const { sceneId, sceneIndex } = action.payload;
            if (!state.factionQuest.active) return state;

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    active: {
                        ...state.factionQuest.active,
                        currentSceneIndex: sceneIndex,
                        currentSceneId: sceneId
                    },
                    sceneState: {
                        participantsSelected: [],
                        challengeResults: {},
                        awaitingInput: null,
                        currentCharacterTurn: null
                    }
                }
            };
        }

        case 'UPDATE_QUEST_METER': {
            const { change, setTo } = action.payload;
            if (!state.factionQuest.active) return state;

            const currentMeter = state.factionQuest.progress.meter;
            const newValue = setTo !== undefined
                ? setTo
                : Math.max(0, Math.min(currentMeter.max, currentMeter.current + change));

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    progress: {
                        ...state.factionQuest.progress,
                        meter: {
                            ...currentMeter,
                            current: newValue
                        }
                    }
                }
            };
        }

        case 'ADD_QUEST_SUCCESS_POINTS': {
            const { points, characterId } = action.payload;
            if (!state.factionQuest.active) return state;

            const contributions = { ...state.factionQuest.progress.characterContributions };
            if (characterId) {
                contributions[characterId] = (contributions[characterId] || 0) + points;
            }

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    progress: {
                        ...state.factionQuest.progress,
                        successPoints: state.factionQuest.progress.successPoints + points,
                        characterContributions: contributions
                    }
                }
            };
        }

        case 'RECORD_QUEST_CHALLENGE': {
            const { challengeId, passed, characterId } = action.payload;
            if (!state.factionQuest.active) return state;

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    progress: {
                        ...state.factionQuest.progress,
                        totalChallenges: state.factionQuest.progress.totalChallenges + 1,
                        passedChallenges: state.factionQuest.progress.passedChallenges + (passed ? 1 : 0)
                    },
                    sceneState: {
                        ...state.factionQuest.sceneState,
                        challengeResults: {
                            ...state.factionQuest.sceneState.challengeResults,
                            [challengeId || `challenge_${Date.now()}`]: { passed, characterId }
                        }
                    }
                }
            };
        }

        case 'RECORD_QUEST_CHOICE': {
            const { choiceId, characterId } = action.payload;
            if (!state.factionQuest.active) return state;

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    progress: {
                        ...state.factionQuest.progress,
                        choices: [
                            ...state.factionQuest.progress.choices,
                            { choiceId, characterId, timestamp: Date.now() }
                        ]
                    }
                }
            };
        }

        case 'SET_QUEST_AWAITING_INPUT': {
            const { inputType, characterId, data } = action.payload;
            if (!state.factionQuest.active) return state;

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    sceneState: {
                        ...state.factionQuest.sceneState,
                        awaitingInput: { inputType, characterId, data },
                        currentCharacterTurn: characterId
                    }
                }
            };
        }

        case 'CLEAR_QUEST_AWAITING_INPUT': {
            if (!state.factionQuest.active) return state;

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    sceneState: {
                        ...state.factionQuest.sceneState,
                        awaitingInput: null,
                        currentCharacterTurn: null
                    }
                }
            };
        }

        case 'TRIGGER_QUEST_BANTER': {
            const { banterId } = action.payload;
            if (!state.factionQuest.active) return state;

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    progress: {
                        ...state.factionQuest.progress,
                        triggeredBanter: [
                            ...state.factionQuest.progress.triggeredBanter,
                            banterId
                        ]
                    }
                }
            };
        }

        case 'COMPLETE_FACTION_QUEST': {
            const { outcome, rewards } = action.payload;
            if (!state.factionQuest.active) return state;

            const completedQuest = {
                ...state.factionQuest.active,
                completedAt: Date.now(),
                outcome,
                rewards,
                progress: { ...state.factionQuest.progress }
            };

            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    active: null,
                    progress: {
                        successPoints: 0,
                        totalChallenges: 0,
                        passedChallenges: 0,
                        meter: { type: null, current: 0, max: 10 },
                        choices: [],
                        revealedInfo: [],
                        triggeredBanter: [],
                        characterContributions: {}
                    },
                    sceneState: {
                        participantsSelected: [],
                        challengeResults: {},
                        awaitingInput: null,
                        currentCharacterTurn: null
                    },
                    completedQuests: [
                        ...state.factionQuest.completedQuests,
                        completedQuest
                    ]
                }
            };
        }

        case 'ABORT_FACTION_QUEST': {
            return {
                ...state,
                factionQuest: {
                    ...state.factionQuest,
                    active: null,
                    progress: {
                        successPoints: 0,
                        totalChallenges: 0,
                        passedChallenges: 0,
                        meter: { type: null, current: 0, max: 10 },
                        choices: [],
                        revealedInfo: [],
                        triggeredBanter: [],
                        characterContributions: {}
                    },
                    sceneState: {
                        participantsSelected: [],
                        challengeResults: {},
                        awaitingInput: null,
                        currentCharacterTurn: null
                    }
                }
            };
        }

        case 'RESTORE_GAUNTLET_STATE': {
            const saveData = action.payload;
            const gauntlet = saveData.gauntlet || {};

            return {
                ...state,
                isActive: true,
                phase: gauntlet.phase || 'hub',
                wave: gauntlet.wave || 1,
                maxWave: gauntlet.maxWave || 10,
                partyGold: gauntlet.partyGold || 0,
                sponsorTokens: normalizeSponsorTokens(gauntlet.sponsorTokens),
                crowdFavor: gauntlet.crowdFavor || 50,
                selectedModifiers: gauntlet.selectedModifiers || [],
                rewardMultiplier: gauntlet.rewardMultiplier || 1.0,
                factionStandings: gauntlet.factionStandings || initializeFactionStandings(),
                groupFactionStandings: gauntlet.groupFactionStandings || gauntlet.factionStandings || initializeFactionStandings(),
                individualFactionStandings: gauntlet.individualFactionStandings || {},
                playerMissions: gauntlet.playerMissions || {},
                activeSponsor: gauntlet.activeSponsor || null,
                sponsorBoons: gauntlet.sponsorBoons || [],
                secretGoals: gauntlet.secretGoals || {},
                merchantInventories: gauntlet.merchantInventories || {},
                merchantPreviousPurchases: gauntlet.merchantPreviousPurchases || [],
                merchantRelations: gauntlet.merchantRelations || {},
                playerMerchantInventories: gauntlet.playerMerchantInventories || {},
                playerHaggleResults: gauntlet.playerHaggleResults || {},
                playerStorage: gauntlet.playerStorage || {},
                builtBuildings: gauntlet.builtBuildings || {},
                buildProposals: gauntlet.buildProposals || [],
                activeProposal: gauntlet.activeProposal || null,
                maxBuildings: gauntlet.maxBuildings || 10,
                battlesWonWithoutFleeing: gauntlet.battlesWonWithoutFleeing || 0,
                completedSecretGoals: gauntlet.completedSecretGoals || [],
                completedRestEncounters: gauntlet.completedRestEncounters || {},
                activeBuildingEvents: gauntlet.activeBuildingEvents || [],
                buildingRecords: gauntlet.buildingRecords || {},
                hallOfFamePoints: gauntlet.hallOfFamePoints || {},
                milestonesAwarded: gauntlet.milestonesAwarded || {},
                pendingSkillPoints: gauntlet.pendingSkillPoints || gauntlet.pendingSkillPointAwards || {},
                pendingAbilityPoints: gauntlet.pendingAbilityPoints || gauntlet.pendingAbilityPointAwards || {},
                activeSigningCeremony: gauntlet.activeSigningCeremony || gauntlet.signingCeremony || null,
                restActivitiesUsed: gauntlet.restActivitiesUsed || {},
                restTime: gauntlet.restTime || {},
                restTimeCarryover: gauntlet.restTimeCarryover || {},
                restRecoveryFlags: gauntlet.restRecoveryFlags || {},
                liarsDiceLobbies: gauntlet.liarsDiceLobbies || {},
                tavernEvents: gauntlet.tavernEvents || [],
                shopInventory: gauntlet.shopInventory || [],
                shopRefreshed: gauntlet.shopRefreshed || false,
                showShop: gauntlet.showShop || false,
                showFactionSelector: gauntlet.showFactionSelector || false,
                selectorCharacterId: gauntlet.selectorCharacterId || null,
                announcerMessage: gauntlet.announcerMessage || null,
                announcerType: gauntlet.announcerType || null,
                factionQuest: gauntlet.factionQuest || state.factionQuest,
                completedEncounters: gauntlet.completedEncounters || [],
                lastEncounterResult: gauntlet.lastEncounterResult || null,
                gauntletLogs: gauntlet.gauntletLogs || [],
                partyCharacterIds: gauntlet.partyCharacterIds || [],
                playTimeSeconds: saveData.playTime || 0,
                saveState: {
                    ...state.saveState,
                    isLoading: false,
                    loadError: null
                }
            };
        }

        default:
            return state;
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROVIDER COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export const GauntletProvider = ({ children }) => {
    const [state, dispatch] = useReducer(gauntletReducer, getInitialState());
    const { state: gameState, dispatch: gameDispatch } = useGame();
    const playTimeIntervalRef = useRef(null);
    const kKeyPressedRef = useRef(false);

    // ═══════════════════════════════════════════════════════════════════
    // CHEAT CODE: Hold K + Up/Down Arrow to modify faction standings
    // K + Up Arrow: +5 to all faction standings (group standings)
    // K + Down Arrow: -5 to all faction standings
    // ═══════════════════════════════════════════════════════════════════

    // Map between FactionData.js IDs and SponsorDialogueData.js IDs
    // FactionData uses long IDs, SponsorDialogueData uses short IDs
    const FACTION_ID_MAP = {
        // FactionData.js ID -> SponsorDialogueData.js ID
        'house_xilraen': 'xilraen',
        'house_zauvirr': 'zauvirr',
        'gloomforged_syndicate': 'gloomforged',
        'emberbrand_legion': 'emberbrand',
        'deep_bloom': 'deepbloom',
        'obsidian_choir': 'obsidian',
        'crystal_court': 'crystal',
        'veins_of_stone': 'veins'
    };

    const stateRef = useRef(state);
    useEffect(() => {
        stateRef.current = state;
    }, [state]);

    // Personal missions live in GameContext because combat events originate there.
    // Bridge only their faction rewards into the current dual-standing system.
    useEffect(() => {
        const pending = gameState.gauntletState?.pendingGauntletMissionRewards || [];
        if (pending.length === 0) return;

        pending.forEach(reward => {
            dispatch({
                type: 'DUAL_STANDING_UPDATE',
                payload: {
                    characterId: reward.characterId,
                    factionId: reward.factionId,
                    individualChange: reward.amount,
                    groupChange: Math.trunc(reward.amount * INDIVIDUAL_TO_GROUP_RATIO)
                }
            });
        });

        gameDispatch({
            type: 'MARK_GAUNTLET_MISSION_REWARDS_APPLIED',
            payload: { ids: pending.map(reward => reward.id) }
        });
    }, [gameState.gauntletState?.pendingGauntletMissionRewards, gameDispatch]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            // Track K key state
            if (e.key === 'k' || e.key === 'K') {
                kKeyPressedRef.current = true;
            }

            // Check for cheat code combo
            if (kKeyPressedRef.current) {
                if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    // Add +5 to all faction GROUP standings (using BOTH ID formats)
                    const currentStandings = { ...stateRef.current.groupFactionStandings };

                    // Update using BOTH long IDs (FactionData.js) and short IDs (SponsorDialogueData.js)
                    Object.entries(FACTION_ID_MAP).forEach(([longId, shortId]) => {
                        // Get current value from either ID format
                        const currentLong = currentStandings[longId] ?? 0;
                        const currentShort = currentStandings[shortId] ?? 0;
                        const current = Math.max(currentLong, currentShort);
                        const newValue = Math.min(GROUP_STANDING_BOUNDS.MAX, current + 5);

                        // Set BOTH ID formats to the new value
                        currentStandings[longId] = newValue;
                        currentStandings[shortId] = newValue;
                    });

                    // Update BOTH group standings and legacy factionStandings
                    dispatch({
                        type: 'SET_GROUP_FACTION_STANDINGS',
                        payload: currentStandings
                    });
                    dispatch({
                        type: 'SET_FACTION_STANDINGS',
                        payload: currentStandings
                    });
                    console.log('[CHEAT] Added +5 to all GROUP faction standings (SHORT+LONG IDs):', {
                        shortIds: { xilraen: currentStandings.xilraen, crystal: currentStandings.crystal, deepbloom: currentStandings.deepbloom },
                        longIds: { house_xilraen: currentStandings.house_xilraen, crystal_court: currentStandings.crystal_court, deep_bloom: currentStandings.deep_bloom },
                        fullObject: currentStandings
                    });
                } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    // Subtract -5 from all faction GROUP standings (using BOTH ID formats)
                    const currentStandings = { ...stateRef.current.groupFactionStandings };

                    // Update using BOTH long IDs (FactionData.js) and short IDs (SponsorDialogueData.js)
                    Object.entries(FACTION_ID_MAP).forEach(([longId, shortId]) => {
                        // Get current value from either ID format
                        const currentLong = currentStandings[longId] ?? 0;
                        const currentShort = currentStandings[shortId] ?? 0;
                        const current = Math.max(currentLong, currentShort);
                        const newValue = Math.max(GROUP_STANDING_BOUNDS.MIN, current - 5);

                        // Set BOTH ID formats to the new value
                        currentStandings[longId] = newValue;
                        currentStandings[shortId] = newValue;
                    });

                    // Update BOTH group standings and legacy factionStandings
                    dispatch({
                        type: 'SET_GROUP_FACTION_STANDINGS',
                        payload: currentStandings
                    });
                    dispatch({
                        type: 'SET_FACTION_STANDINGS',
                        payload: currentStandings
                    });
                    console.log('[CHEAT] Subtracted -5 from all GROUP faction standings:', currentStandings);
                }
            }
        };

        const handleKeyUp = (e) => {
            if (e.key === 'k' || e.key === 'K') {
                kKeyPressedRef.current = false;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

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

    // ═══════════════════════════════════════════════════════════════════
    // DUAL STANDING SYSTEM ACTION CREATORS
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Update group standing directly (party-wide, 0-100 scale)
     */
    const updateGroupStanding = useCallback((factionId, change) => {
        dispatch({
            type: 'UPDATE_GROUP_STANDING',
            payload: { factionId, change }
        });
    }, []);

    /**
     * Update individual standing for a specific player
     */
    const updateIndividualStanding = useCallback((characterId, factionId, change) => {
        dispatch({
            type: 'UPDATE_INDIVIDUAL_STANDING',
            payload: { characterId, factionId, change }
        });
    }, []);

    /**
     * Update BOTH individual AND group standings (used for player activities)
     * Individual gets full change, group gets a fraction (INDIVIDUAL_TO_GROUP_RATIO)
     */
    const updateDualStanding = useCallback((characterId, factionId, individualChange, groupChange = undefined) => {
        dispatch({
            type: 'DUAL_STANDING_UPDATE',
            payload: { characterId, factionId, individualChange, groupChange }
        });

        // Also update rival faction (group only, at reduced rate)
        const faction = getFaction(factionId);
        if (faction && faction.rival && individualChange > 0) {
            const rivalGroupChange = -Math.floor(individualChange * INDIVIDUAL_TO_GROUP_RATIO * 0.5);
            if (rivalGroupChange !== 0) {
                dispatch({
                    type: 'UPDATE_GROUP_STANDING',
                    payload: { factionId: faction.rival, change: rivalGroupChange }
                });
            }
        }
    }, []);

    /**
     * Initialize individual standings for a new player joining the party
     */
    const initializePlayerStandings = useCallback((characterId) => {
        dispatch({
            type: 'INITIALIZE_PLAYER_STANDINGS',
            payload: { characterId }
        });
    }, []);

    /**
     * Get the group standing tier for a faction
     */
    const getGroupStandingTier = useCallback((factionId) => {
        const standing = state.groupFactionStandings[factionId] ?? 0;
        if (standing >= 80) return 'CHAMPIONS';
        if (standing >= 50) return 'RESPECTED';
        if (standing >= 25) return 'INTERESTED';
        if (standing >= 10) return 'COLD';
        if (standing >= 0) return 'LOCKED';
        return 'HOSTILE';
    }, [state.groupFactionStandings]);

    /**
     * Check if group can access a faction (group standing >= 10)
     */
    const canAccessFaction = useCallback((factionId) => {
        const standing = state.groupFactionStandings[factionId] ?? 0;
        return standing >= 10;
    }, [state.groupFactionStandings]);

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

    const assignRandomGoal = useCallback((characterId, character = null) => {
        const goal = getRandomGoal(character);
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

    const addToStorage = useCallback((characterId, item, merchantId, price, reservationData = {}) => {
        dispatch({
            type: 'ADD_TO_STORAGE',
            payload: { characterId, item, merchantId, price, ...reservationData }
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

    const spendRestTime = useCallback((characterId, amount = 1, reason = 'Rest activity') => {
        const entry = state.restTime?.[characterId];
        if (!entry || entry.available < amount) return false;
        dispatch({ type: 'SPEND_REST_TIME', payload: { characterId, amount, reason } });
        return true;
    }, [state.restTime]);

    const adjustRestTime = useCallback((characterId, amount, reason = 'Rest event') => {
        dispatch({ type: 'ADJUST_REST_TIME', payload: { characterId, amount, reason } });
    }, []);

    const recordRestRecoveryFlag = useCallback((characterId, flag) => {
        dispatch({ type: 'RECORD_REST_RECOVERY_FLAG', payload: { characterId, flag } });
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

    // Per-player merchant inventory actions
    const setPlayerMerchantInventory = useCallback((characterId, merchantId, inventory) => {
        dispatch({
            type: 'SET_PLAYER_MERCHANT_INVENTORY',
            payload: { characterId, merchantId, inventory }
        });
    }, []);

    const updateHaggleResult = useCallback((characterId, merchantId, priceModifier, haggleResult, cannotShopThisRound = false) => {
        dispatch({
            type: 'UPDATE_HAGGLE_RESULT',
            payload: { characterId, merchantId, priceModifier, haggleResult, cannotShopThisRound }
        });
    }, []);

    const resetHaggleResults = useCallback(() => {
        dispatch({ type: 'RESET_HAGGLE_RESULTS' });
    }, []);

    // ═══════════════════════════════════════════════════════════════════
    // ACTIVE PROPOSAL ACTION CREATORS
    // ═══════════════════════════════════════════════════════════════════

    const startActiveProposal = useCallback((buildingId) => {
        dispatch({ type: 'START_ACTIVE_PROPOSAL', payload: { buildingId } });
    }, []);

    const updateActiveProposalContribution = useCallback((characterId, resourceType, amount) => {
        dispatch({
            type: 'UPDATE_ACTIVE_PROPOSAL_CONTRIBUTION',
            payload: { characterId, resourceType, amount }
        });
    }, []);

    const confirmPlayerContribution = useCallback((characterId) => {
        dispatch({ type: 'CONFIRM_PLAYER_CONTRIBUTION', payload: { characterId } });
    }, []);

    const startActiveProposalVoting = useCallback(() => {
        dispatch({ type: 'START_ACTIVE_PROPOSAL_VOTING' });
    }, []);

    const castActiveProposalVote = useCallback((characterId, vote) => {
        dispatch({ type: 'CAST_ACTIVE_PROPOSAL_VOTE', payload: { characterId, vote } });
    }, []);

    const clearActiveProposal = useCallback(() => {
        dispatch({ type: 'CLEAR_ACTIVE_PROPOSAL' });
    }, []);

    // ═══════════════════════════════════════════════════════════════════
    // HALL OF FAME ACTION CREATORS
    // ═══════════════════════════════════════════════════════════════════

    const recordBuildingContribution = useCallback((buildingId, contributions, buildingCost) => {
        dispatch({
            type: 'RECORD_BUILDING_CONTRIBUTION',
            payload: { buildingId, contributions, buildingCost }
        });
        // Also check for milestone rewards
        dispatch({ type: 'CHECK_MILESTONE_REWARDS' });
    }, []);

    const completeSigningCeremony = useCallback((buildingId, signatureDataUrl) => {
        dispatch({
            type: 'COMPLETE_SIGNING_CEREMONY',
            payload: { buildingId, signatureDataUrl }
        });
    }, []);

    const cancelSigningCeremony = useCallback(() => {
        dispatch({ type: 'CANCEL_SIGNING_CEREMONY' });
    }, []);

    const consumeSkillPoints = useCallback((characterId) => {
        dispatch({ type: 'CONSUME_SKILL_POINTS', payload: { characterId } });
    }, []);

    const consumeAbilityPoints = useCallback((characterId) => {
        dispatch({ type: 'CONSUME_ABILITY_POINTS', payload: { characterId } });
    }, []);

    const checkMilestoneRewards = useCallback(() => {
        dispatch({ type: 'CHECK_MILESTONE_REWARDS' });
    }, []);

    // ═══════════════════════════════════════════════════════════════════
    // SAVE/LOAD ACTION CREATORS
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Save the current game state to a slot
     * @param {string} slot - Save slot (SAVE_SLOTS.SLOT_1, etc.)
     * @param {Object} gameState - Full game state from GameContext
     * @param {Object} localGauntletState - Local state from GauntletManager (wave, etc.)
     * @param {Object} combatStats - Combat stats tracker data
     * @param {string} saveName - Optional custom save name
     */
    const saveGameToSlot = useCallback(async (slot, gameState, localGauntletState = {}, combatStats = null, saveName = '') => {
        dispatch({ type: 'SAVE_STARTED' });

        try {
            // Calculate current play time
            const currentPlayTime = state.playTimeStarted
                ? state.playTimeSeconds + Math.floor((Date.now() - state.playTimeStarted) / 1000)
                : state.playTimeSeconds;

            const saveData = createSaveData({
                gameState,
                gauntletContextState: state,
                localGauntletState,
                combatStats,
                saveName,
                playTime: currentPlayTime
            });

            const success = await saveGame(slot, saveData);

            if (success) {
                dispatch({ type: 'SAVE_COMPLETED' });
                return true;
            } else {
                dispatch({ type: 'SAVE_FAILED', payload: 'Save operation failed' });
                return false;
            }
        } catch (error) {
            console.error('[GauntletContext] Save error:', error);
            dispatch({ type: 'SAVE_FAILED', payload: error.message });
            return false;
        }
    }, [state]);

    /**
     * Trigger auto-save
     * @param {Object} gameState - Full game state from GameContext
     * @param {Object} localGauntletState - Local state from GauntletManager
     * @param {Object} combatStats - Combat stats tracker data
     */
    const triggerAutoSave = useCallback(async (gameState, localGauntletState = {}, combatStats = null) => {
        try {
            // Calculate current play time
            const currentPlayTime = state.playTimeStarted
                ? state.playTimeSeconds + Math.floor((Date.now() - state.playTimeStarted) / 1000)
                : state.playTimeSeconds;

            const saveData = createSaveData({
                gameState,
                gauntletContextState: state,
                localGauntletState,
                combatStats,
                saveName: '',
                playTime: currentPlayTime
            });

            const success = await autoSave(saveData);

            if (success) {
                dispatch({ type: 'AUTOSAVE_COMPLETED' });
            }

            return success;
        } catch (error) {
            console.error('[GauntletContext] Auto-save error:', error);
            return false;
        }
    }, [state]);

    /**
     * Load a game from a slot
     * @param {string} slot - Save slot to load from
     * @returns {Object|null} The loaded save data, or null on failure
     */
    const loadGameFromSlot = useCallback(async (slot) => {
        dispatch({ type: 'LOAD_STARTED' });

        try {
            const saveData = await loadGame(slot);

            if (!saveData) {
                dispatch({ type: 'LOAD_FAILED', payload: 'Save not found' });
                return null;
            }

            // Store the save data for restoration
            dispatch({ type: 'SET_PENDING_LOAD', payload: saveData });
            dispatch({ type: 'LOAD_COMPLETED' });

            return saveData;
        } catch (error) {
            console.error('[GauntletContext] Load error:', error);
            dispatch({ type: 'LOAD_FAILED', payload: error.message });
            return null;
        }
    }, []);

    /**
     * Restore gauntlet state from loaded save data
     * @param {Object} saveData - Loaded save data
     */
    const restoreFromSave = useCallback((saveData) => {
        if (!saveData) return;

        // Restore gauntlet state
        dispatch({ type: 'RESTORE_GAUNTLET_STATE', payload: saveData });

        // Clear the pending load
        dispatch({ type: 'CLEAR_PENDING_LOAD' });

        // Start play timer
        dispatch({ type: 'START_PLAY_TIMER' });
    }, []);

    /**
     * Delete a save from a slot
     * @param {string} slot - Save slot to delete
     */
    const deleteGameSave = useCallback(async (slot) => {
        try {
            return await deleteSave(slot);
        } catch (error) {
            console.error('[GauntletContext] Delete error:', error);
            return false;
        }
    }, []);

    /**
     * Get metadata for all saves
     */
    const getSavesMetadata = useCallback(async () => {
        return await getSaveMetadata();
    }, []);

    /**
     * Get all saves with full metadata
     */
    const getAllSavesInfo = useCallback(async () => {
        return await getAllSaves();
    }, []);

    /**
     * Check if a save slot has data
     */
    const checkHasSave = useCallback(async (slot) => {
        return await hasSave(slot);
    }, []);

    // ═══════════════════════════════════════════════════════════════════
    // PLAY TIME TRACKING
    // ═══════════════════════════════════════════════════════════════════

    const startPlayTimer = useCallback(() => {
        dispatch({ type: 'START_PLAY_TIMER' });
    }, []);

    const stopPlayTimer = useCallback(() => {
        dispatch({ type: 'STOP_PLAY_TIMER' });
    }, []);

    const getPlayTime = useCallback(() => {
        if (state.playTimeStarted) {
            return state.playTimeSeconds + Math.floor((Date.now() - state.playTimeStarted) / 1000);
        }
        return state.playTimeSeconds;
    }, [state.playTimeSeconds, state.playTimeStarted]);

    // ═══════════════════════════════════════════════════════════════════
    // ENCOUNTER HISTORY
    // ═══════════════════════════════════════════════════════════════════

    const addCompletedEncounter = useCallback((encounterData) => {
        dispatch({ type: 'ADD_COMPLETED_ENCOUNTER', payload: encounterData });
    }, []);

    const clearCompletedEncounters = useCallback(() => {
        dispatch({ type: 'CLEAR_COMPLETED_ENCOUNTERS' });
    }, []);

    // ═══════════════════════════════════════════════════════════════════
    // FACTION QUEST ACTION CREATORS
    // ═══════════════════════════════════════════════════════════════════

    /**
     * Start a faction quest
     */
    const startFactionQuest = useCallback((questId, factionId, tier, quest) => {
        dispatch({
            type: 'START_FACTION_QUEST',
            payload: { questId, factionId, tier, quest }
        });
    }, []);

    /**
     * Advance to the next scene
     */
    const advanceQuestScene = useCallback((sceneId, sceneIndex) => {
        dispatch({
            type: 'ADVANCE_QUEST_SCENE',
            payload: { sceneId, sceneIndex }
        });
    }, []);

    /**
     * Update the central meter
     */
    const updateQuestMeter = useCallback((change, setTo = undefined) => {
        dispatch({
            type: 'UPDATE_QUEST_METER',
            payload: { change, setTo }
        });
    }, []);

    /**
     * Add success points
     */
    const addQuestSuccessPoints = useCallback((points, characterId = null) => {
        dispatch({
            type: 'ADD_QUEST_SUCCESS_POINTS',
            payload: { points, characterId }
        });
    }, []);

    /**
     * Record a challenge result
     */
    const recordQuestChallenge = useCallback((challengeId, passed, characterId) => {
        dispatch({
            type: 'RECORD_QUEST_CHALLENGE',
            payload: { challengeId, passed, characterId }
        });
    }, []);

    /**
     * Record a choice made
     */
    const recordQuestChoice = useCallback((choiceId, characterId) => {
        dispatch({
            type: 'RECORD_QUEST_CHOICE',
            payload: { choiceId, characterId }
        });
    }, []);

    /**
     * Set awaiting input state
     */
    const setQuestAwaitingInput = useCallback((inputType, characterId, data = {}) => {
        dispatch({
            type: 'SET_QUEST_AWAITING_INPUT',
            payload: { inputType, characterId, data }
        });
    }, []);

    /**
     * Clear awaiting input state
     */
    const clearQuestAwaitingInput = useCallback(() => {
        dispatch({ type: 'CLEAR_QUEST_AWAITING_INPUT' });
    }, []);

    /**
     * Trigger banter
     */
    const triggerQuestBanter = useCallback((banterId) => {
        dispatch({
            type: 'TRIGGER_QUEST_BANTER',
            payload: { banterId }
        });
    }, []);

    /**
     * Complete the quest
     */
    const completeFactionQuest = useCallback((outcome, rewards) => {
        dispatch({
            type: 'COMPLETE_FACTION_QUEST',
            payload: { outcome, rewards }
        });
    }, []);

    /**
     * Abort the quest without completing
     */
    const abortFactionQuest = useCallback(() => {
        dispatch({ type: 'ABORT_FACTION_QUEST' });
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
        standing: state.factionStandings[faction.id] || 0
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

        // Actions - Dual Standing System
        updateGroupStanding,
        updateIndividualStanding,
        updateDualStanding,
        initializePlayerStandings,
        getGroupStandingTier,
        canAccessFaction,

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
        spendRestTime,
        adjustRestTime,
        recordRestRecoveryFlag,
        resetRestActivities,
        setLastEncounterResult,
        toggleRestScreenRotation,
        addTavernEvent,
        clearTavernEvents,

        // Actions - Per-Player Merchant System
        setPlayerMerchantInventory,
        updateHaggleResult,
        resetHaggleResults,

        // Actions - Active Proposal (Stronghold contributions)
        startActiveProposal,
        updateActiveProposalContribution,
        confirmPlayerContribution,
        startActiveProposalVoting,
        castActiveProposalVote,
        clearActiveProposal,

        // Actions - Hall of Fame & Betting
        recordBuildingContribution,
        completeSigningCeremony,
        cancelSigningCeremony,
        consumeSkillPoints,
        consumeAbilityPoints,
        checkMilestoneRewards,

        // Actions - Save/Load
        saveGameToSlot,
        triggerAutoSave,
        loadGameFromSlot,
        restoreFromSave,
        deleteGameSave,
        getSavesMetadata,
        getAllSavesInfo,
        checkHasSave,

        // Actions - Play Time
        startPlayTimer,
        stopPlayTimer,
        getPlayTime,

        // Actions - Encounter History
        addCompletedEncounter,
        clearCompletedEncounters,

        // Actions - Faction Quest System
        startFactionQuest,
        advanceQuestScene,
        updateQuestMeter,
        addQuestSuccessPoints,
        recordQuestChallenge,
        recordQuestChoice,
        setQuestAwaitingInput,
        clearQuestAwaitingInput,
        triggerQuestBanter,
        completeFactionQuest,
        abortFactionQuest,

        // Save slot constants
        SAVE_SLOTS,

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
