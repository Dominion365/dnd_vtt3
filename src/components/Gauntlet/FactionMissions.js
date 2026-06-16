/**
 * FactionMissions.js - Mission Tracking & Reward System
 * 
 * Handles mission progress tracking, completion checking, and reward distribution
 * for the Gauntlet faction system.
 */

import {
    FACTIONS,
    getFaction,
    getFactionRival,
    STANDING_CHANGES,
    DEFAULT_STANDING,
    BOONS,
    FACTION_ITEMS
} from './FactionData';

/**
 * Initialize faction standings for a new game
 * Each faction starts at DEFAULT_STANDING (10)
 */
export const initializeFactionStandings = () => {
    const standings = {};
    Object.keys(FACTIONS).forEach(factionId => {
        standings[factionId] = DEFAULT_STANDING;
    });
    return standings;
};

/**
 * Initialize player mission state
 * Called for each player at the start of gauntlet
 */
export const initializePlayerMissionState = () => ({
    selectedFaction: null,
    selectedMission: null,
    missionProgress: {},
    combatStats: {
        damageDealt: 0,
        damageTaken: 0,
        kills: 0,
        crits: 0,
        misses: 0,
        attacks: 0,
        roundsWithDamage: new Set(),
        roundsTargeted: new Set(),
        usedHide: false,
        usedShowboat: false,
        dealtFireDamage: false,
        dealtNecroticDamage: false,
        dealtThunderDamage: false,
        enemiesHitThisTurn: new Set(),
        opportunityAttacksTaken: 0,
        grappleSuccesses: 0,
        shoveSuccesses: 0,
        startingHpPercent: 100,
        tookCondition: false,
        killedRevivedEnemy: false,
        interruptedSpell: false,
        attackedStrongestFirst: false,
        endedAdjacentToAlly: false,
        tauntedLastEnemy: false
    },
    completedMissions: [],
    earnedRewards: []
});

/**
 * Create a mission tracker for a combat encounter
 */
export const createCombatMissionTracker = () => ({
    currentRound: 0,
    totalRounds: 0,
    playerStats: {}, // Map of playerId -> combatStats
    enemyData: {
        strongestEnemyId: null,
        strongestEnemyCR: 0,
        revivedEnemies: new Set(),
        lastEnemyId: null
    }
});

/**
 * Check if a specific mission trigger condition is met
 * @param {string} trigger - The mission trigger type
 * @param {object} combatStats - Player's combat statistics
 * @param {object} combatTracker - Overall combat tracker
 * @returns {boolean} Whether the mission is complete
 */
export const checkMissionTrigger = (trigger, combatStats, combatTracker) => {
    switch (trigger) {
        // ═══════════════════════════════════════════════════════════════
        // HOUSE XIL'RAEN MISSIONS
        // ═══════════════════════════════════════════════════════════════
        case 'no_opportunity_attacks':
            return combatStats.opportunityAttacksTaken === 0;

        case 'interrupt_spell':
            return combatStats.interruptedSpell;

        case 'use_stealth':
            return combatStats.usedHide;

        case 'kill_marked_target':
            // Check if player killed the strongest enemy
            return combatStats.killedStrongestEnemy || false;

        // ═══════════════════════════════════════════════════════════════
        // GLOOMFORGED SYNDICATE MISSIONS
        // ═══════════════════════════════════════════════════════════════
        case 'destroy_equipment':
            return combatStats.destroyedEquipment || false;

        case 'survive_heavy_damage':
            // Took 50%+ HP damage but survived
            const hpLostPercent = (combatStats.maxHp - combatStats.currentHp) / combatStats.maxHp * 100;
            return hpLostPercent >= 50 && combatStats.currentHp > 0;

        case 'exploit_vulnerability':
            return combatStats.exploitedVulnerability || false;

        case 'collect_item':
            return combatStats.lootedEnemy || false;

        // ═══════════════════════════════════════════════════════════════
        // DEEP BLOOM MISSIONS
        // ═══════════════════════════════════════════════════════════════
        case 'unconventional_tactic':
            // This requires GM/system discretion - we'll track improvised weapons or environment use
            return combatStats.usedUnconventionalTactic || false;

        case 'fungal_symbiosis':
            // This is checked before combat - player must accept the buff
            return combatStats.hasFungalBuff || false;

        case 'win_while_afflicted':
            // Must win while poisoned, diseased, or exhausted
            return combatStats.wonWhileAfflicted || false;

        case 'defeat_revived_enemy':
            return combatStats.killedRevivedEnemy;

        // ═══════════════════════════════════════════════════════════════
        // CRYSTAL COURT MISSIONS
        // ═══════════════════════════════════════════════════════════════
        case 'hit_three_enemies_one_turn':
            return combatStats.maxEnemiesHitOneTurn >= 3;

        case 'dodge_all_attacks_round':
            // Avoided all attacks in a round where at least 2 targeted you
            return combatStats.dodgedAllInRound || false;

        case 'attack_strongest_first':
            return combatStats.attackedStrongestFirst;

        case 'stylish_gambit':
            // GM discretion - tracked manually
            return combatStats.performedStylishGambit || false;

        // ═══════════════════════════════════════════════════════════════
        // OBSIDIAN CHOIR MISSIONS
        // ═══════════════════════════════════════════════════════════════
        case 'kill_on_round_three':
            return combatStats.killOnRoundThree || false;

        case 'win_with_condition':
            return combatStats.tookCondition;

        case 'kill_with_necrotic_thunder':
            return combatStats.lastKillDamageType === 'necrotic' ||
                combatStats.lastKillDamageType === 'thunder';

        case 'performance_check':
            return combatStats.usedShowboat;

        // ═══════════════════════════════════════════════════════════════
        // HOUSE ZAUVIRR MISSIONS
        // ═══════════════════════════════════════════════════════════════
        case 'kill_with_crit':
            return combatStats.critKills > 0;

        case 'no_missed_attacks':
            return combatStats.attacks > 0 && combatStats.misses === 0;

        case 'taunt_last_enemy':
            return combatStats.tauntedLastEnemy;

        case 'end_adjacent_to_ally':
            return combatStats.endedAdjacentToAlly;

        // ═══════════════════════════════════════════════════════════════
        // EMBERBRAND LEGION MISSIONS
        // ═══════════════════════════════════════════════════════════════
        case 'deal_fire_damage':
            return combatStats.dealtFireDamage;

        case 'damage_every_round':
            // Must have dealt damage in every round
            return combatTracker.totalRounds > 0 &&
                combatStats.roundsWithDamage.size >= combatTracker.totalRounds;

        case 'exploit_fire_vulnerability':
            return combatStats.exploitedFireVulnerability || false;

        case 'start_wounded':
            return combatStats.startingHpPercent < 75;

        // ═══════════════════════════════════════════════════════════════
        // VEINS OF STONE MISSIONS
        // ═══════════════════════════════════════════════════════════════
        case 'survive_focused_attacks':
            // Targeted for 3+ rounds and survived
            return combatStats.roundsTargeted.size >= 3 && combatStats.currentHp > 0;

        case 'grapple_enemy':
            return combatStats.grappleSuccesses > 0;

        case 'shove_into_hazard':
            return combatStats.shovedIntoHazard || false;

        case 'battle_10_rounds':
            return combatTracker.totalRounds >= 10;

        default:
            console.warn(`Unknown mission trigger: ${trigger}`);
            return false;
    }
};

/**
 * Process combat event and update player stats
 * @param {string} eventType - Type of combat event
 * @param {object} eventData - Event-specific data
 * @param {object} playerStats - Player's combat statistics to update
 * @param {object} combatTracker - Overall combat tracker
 */
export const processCombatEvent = (eventType, eventData, playerStats, combatTracker) => {
    switch (eventType) {
        case 'ATTACK_ROLL':
            playerStats.attacks++;
            if (eventData.hit) {
                playerStats.enemiesHitThisTurn.add(eventData.targetId);
                if (eventData.isCrit) {
                    playerStats.crits++;
                }
                // Check if attacking strongest enemy first
                if (playerStats.attacks === 1 && eventData.targetId === combatTracker.enemyData.strongestEnemyId) {
                    playerStats.attackedStrongestFirst = true;
                }
            } else {
                playerStats.misses++;
            }
            break;

        case 'DAMAGE_DEALT':
            playerStats.damageDealt += eventData.amount;
            playerStats.roundsWithDamage.add(combatTracker.currentRound);

            // Track damage types
            if (eventData.damageType === 'fire') playerStats.dealtFireDamage = true;
            if (eventData.damageType === 'necrotic') playerStats.dealtNecroticDamage = true;
            if (eventData.damageType === 'thunder') playerStats.dealtThunderDamage = true;

            // Check for vulnerability exploitation
            if (eventData.targetVulnerable) {
                playerStats.exploitedVulnerability = true;
                if (eventData.damageType === 'fire') {
                    playerStats.exploitedFireVulnerability = true;
                }
            }
            break;

        case 'DAMAGE_TAKEN':
            playerStats.damageTaken += eventData.amount;
            playerStats.currentHp = eventData.newHp;
            playerStats.roundsTargeted.add(combatTracker.currentRound);
            break;

        case 'OPPORTUNITY_ATTACK_TAKEN':
            playerStats.opportunityAttacksTaken++;
            break;

        case 'KILL':
            playerStats.kills++;
            playerStats.lastKillDamageType = eventData.damageType;

            // Check if killed on round 3
            if (combatTracker.currentRound === 3) {
                playerStats.killOnRoundThree = true;
            }

            // Check if killed with crit
            if (eventData.wasCrit) {
                playerStats.critKills = (playerStats.critKills || 0) + 1;
            }

            // Check if killed strongest enemy
            if (eventData.targetId === combatTracker.enemyData.strongestEnemyId) {
                playerStats.killedStrongestEnemy = true;
            }

            // Check if killed a revived enemy
            if (combatTracker.enemyData.revivedEnemies.has(eventData.targetId)) {
                playerStats.killedRevivedEnemy = true;
            }
            break;

        case 'ENEMY_REVIVED':
            combatTracker.enemyData.revivedEnemies.add(eventData.enemyId);
            break;

        case 'HIDE_ACTION':
            playerStats.usedHide = true;
            break;

        case 'SHOWBOAT_ACTION':
            playerStats.usedShowboat = true;
            break;

        case 'GRAPPLE_SUCCESS':
            playerStats.grappleSuccesses++;
            break;

        case 'SHOVE_SUCCESS':
            playerStats.shoveSuccesses++;
            if (eventData.intoHazard) {
                playerStats.shovedIntoHazard = true;
            }
            break;

        case 'COUNTERSPELL_SUCCESS':
        case 'INTERRUPT_SPELL':
            playerStats.interruptedSpell = true;
            break;

        case 'CONDITION_APPLIED':
            if (['frightened', 'blinded', 'charmed', 'stunned', 'paralyzed', 'poisoned'].includes(eventData.condition)) {
                playerStats.tookCondition = true;
            }
            break;

        case 'TURN_END':
            // Update max enemies hit this turn
            const enemiesHit = playerStats.enemiesHitThisTurn.size;
            playerStats.maxEnemiesHitOneTurn = Math.max(
                playerStats.maxEnemiesHitOneTurn || 0,
                enemiesHit
            );
            playerStats.enemiesHitThisTurn.clear();
            break;

        case 'ROUND_END':
            combatTracker.currentRound++;
            combatTracker.totalRounds = combatTracker.currentRound;
            break;

        case 'LOOT_ENEMY':
            playerStats.lootedEnemy = true;
            break;

        case 'TAUNT_LAST_ENEMY':
            playerStats.tauntedLastEnemy = true;
            break;

        case 'COMBAT_END':
            playerStats.endedAdjacentToAlly = eventData.adjacentToAlly || false;
            break;

        default:
            // Unknown event type - ignore
            break;
    }
};

/**
 * Check if a player has completed their selected mission
 * @param {object} playerMissionState - Player's mission state
 * @param {object} combatTracker - Combat tracker with overall stats
 * @returns {object} { completed: boolean, mission: object|null }
 */
export const checkMissionCompletion = (playerMissionState, combatTracker) => {
    const { selectedFaction, selectedMission, combatStats } = playerMissionState;

    if (!selectedFaction || !selectedMission) {
        return { completed: false, mission: null };
    }

    const faction = getFaction(selectedFaction);
    if (!faction) return { completed: false, mission: null };

    const mission = faction.missions.find(m => m.id === selectedMission);
    if (!mission) return { completed: false, mission: null };

    const completed = checkMissionTrigger(mission.trigger, combatStats, combatTracker);

    return { completed, mission };
};

/**
 * Calculate and award mission rewards
 * @param {object} mission - The completed mission
 * @param {object} factionStandings - Current faction standings
 * @returns {object} { rewards, newStandings }
 */
export const awardMissionRewards = (mission, factionStandings) => {
    const faction = Object.values(FACTIONS).find(f =>
        f.missions.some(m => m.id === mission.id)
    );

    if (!faction) return { rewards: null, newStandings: factionStandings };

    const rival = getFactionRival(faction.id);

    // Calculate rewards
    const rewards = {
        gold: mission.rewards.gold || 0,
        tokens: mission.rewards.tokens || 0,
        boon: mission.rewards.boon ? BOONS[mission.rewards.boon] : null,
        item: mission.rewards.item ? FACTION_ITEMS[mission.rewards.item] : null,
        factionId: faction.id,
        factionName: faction.name
    };

    // Update standings
    const newStandings = { ...factionStandings };
    newStandings[faction.id] = (newStandings[faction.id] || DEFAULT_STANDING) + STANDING_CHANGES.MISSION_COMPLETE;

    if (rival) {
        newStandings[rival.id] = (newStandings[rival.id] || DEFAULT_STANDING) + STANDING_CHANGES.RIVAL_PENALTY;
    }

    return { rewards, newStandings };
};

/**
 * Get standing level label (-10 to +10 scale)
 * @param {number} standing - Current standing value
 * @returns {string} Standing level label
 */
export const getStandingLabel = (standing) => {
    if (standing >= 9) return 'Champion';
    if (standing >= 7) return 'Favored';
    if (standing >= 5) return 'Trusted';
    if (standing >= 3) return 'Friendly';
    if (standing >= 1) return 'Noticed';
    if (standing >= 0) return 'Indifferent';
    if (standing >= -3) return 'Dismissed';
    if (standing >= -6) return 'Despised';
    return 'Hostile';
};

/**
 * Get standing color for UI (-10 to +10 scale)
 * @param {number} standing - Current standing value
 * @returns {string} CSS color value
 */
export const getStandingColor = (standing) => {
    if (standing >= 9) return '#ffd700';   // Gold (Champion)
    if (standing >= 7) return '#4ade80';   // Green (Favored)
    if (standing >= 5) return '#a3e635';   // Lime (Trusted)
    if (standing >= 3) return '#60a5fa';   // Blue (Friendly)
    if (standing >= 1) return '#93c5fd';   // Light blue (Noticed)
    if (standing >= 0) return '#808080';   // Gray (Indifferent)
    if (standing >= -3) return '#fb923c';  // Orange (Dismissed)
    if (standing >= -6) return '#f87171';  // Red (Despised)
    return '#dc143c';                       // Crimson (Hostile)
};

/**
 * Check if any faction is hostile to the party
 * @param {object} factionStandings - Current faction standings
 * @returns {array} Array of hostile faction IDs
 */
export const getHostileFactions = (factionStandings) => {
    return Object.entries(factionStandings)
        .filter(([_, standing]) => standing <= -7)
        .map(([factionId]) => factionId);
};

/**
 * Check if any faction is dismissive (won't meet)
 * @param {object} factionStandings - Current faction standings
 * @returns {array} Array of dismissed faction IDs
 */
export const getDismissedFactions = (factionStandings) => {
    return Object.entries(factionStandings)
        .filter(([_, standing]) => standing <= 0)
        .map(([factionId]) => factionId);
};

/**
 * Get available missions for a faction based on standing
 * @param {string} factionId - Faction ID
 * @param {number} standing - Current standing with faction
 * @returns {array} Available missions
 */
export const getAvailableMissions = (factionId, standing) => {
    const faction = getFaction(factionId);
    if (!faction) return [];

    // Must have positive standing to get missions
    if (standing <= 0) {
        return []; // Dismissed - no missions
    }

    // Filter missions by standing requirements
    let missions = faction.missions;

    // Only hard missions available at low standing
    if (standing < 3) {
        missions = missions.filter(m => m.difficulty === 'easy');
    }

    // All missions available at friendly+ standing
    return missions;
};

/**
 * Format mission rewards for display
 * @param {object} rewards - Mission rewards object
 * @returns {array} Array of reward strings for display
 */
export const formatMissionRewards = (rewards) => {
    const display = [];

    if (rewards.gold) display.push(`${rewards.gold} GP`);
    if (rewards.tokens) display.push(`${rewards.tokens} Token${rewards.tokens > 1 ? 's' : ''}`);
    if (rewards.boon) display.push(`Boon: ${BOONS[rewards.boon]?.name || rewards.boon}`);
    if (rewards.item) display.push(`Item: ${FACTION_ITEMS[rewards.item]?.name || rewards.item}`);

    return display;
};

/**
 * Get mission difficulty color
 * @param {string} difficulty - 'easy', 'medium', or 'hard'
 * @returns {string} CSS color value
 */
export const getMissionDifficultyColor = (difficulty) => {
    switch (difficulty) {
        case 'easy': return '#4ade80';    // Green
        case 'medium': return '#facc15';  // Yellow
        case 'hard': return '#ef4444';    // Red
        default: return '#a1a1aa';        // Gray
    }
};

export default {
    initializeFactionStandings,
    initializePlayerMissionState,
    createCombatMissionTracker,
    checkMissionTrigger,
    processCombatEvent,
    checkMissionCompletion,
    awardMissionRewards,
    getStandingLabel,
    getStandingColor,
    getHostileFactions,
    getAvailableMissions,
    formatMissionRewards,
    getMissionDifficultyColor
};
