/**
 * ActionEconomy.js — Daily action budget system for Faction Wars
 * 
 * Each character gets BASE_ACTIONS_PER_DAY actions per day.
 * Actions are spent on movement, activities, shopping, and party efforts.
 * Events/rewards can grant bonus actions.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

export const BASE_ACTIONS_PER_DAY = 5;

export const ACTION_COSTS = {
    MOVE_TO_DISTRICT: 1,
    VISIT_MERCHANT: 1,
    DO_ACTIVITY: 1,
    DO_RESEARCH: 1,
    PARTY_EFFORT_BASE: 2,  // minimum cost (varies by mission)
};

export const ACTION_TYPES = {
    MOVE: 'move',
    MERCHANT: 'merchant',
    ACTIVITY: 'activity',
    RESEARCH: 'research',
    PARTY_EFFORT: 'party_effort',
    BONUS_GRANTED: 'bonus_granted',
};

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Initialize action state for a set of characters.
 * @param {string[]} characterIds 
 * @returns {Object} { charId: { total, spent, bonus, log } }
 */
export function initializeActions(characterIds) {
    const actions = {};
    for (const id of characterIds) {
        actions[id] = {
            total: BASE_ACTIONS_PER_DAY,
            spent: 0,
            bonus: 0,
            log: [],  // [{ type, label, cost, timestamp }]
        };
    }
    return actions;
}

/**
 * Reset all characters' actions for a new day.
 * @param {Object} currentActions 
 * @returns {Object} reset actions state
 */
export function resetDailyActions(currentActions) {
    const reset = {};
    for (const charId of Object.keys(currentActions)) {
        reset[charId] = {
            total: BASE_ACTIONS_PER_DAY,
            spent: 0,
            bonus: 0,
            log: [],
        };
    }
    return reset;
}

/**
 * Get remaining actions for a character.
 * @param {Object} charActions - single character's action state
 * @returns {number}
 */
export function getRemainingActions(charActions) {
    if (!charActions) return 0;
    return (charActions.total + charActions.bonus) - charActions.spent;
}

/**
 * Check if a character can afford an action cost.
 * @param {Object} charActions 
 * @param {number} cost 
 * @returns {boolean}
 */
export function canAffordAction(charActions, cost) {
    return getRemainingActions(charActions) >= cost;
}

/**
 * Spend actions for a character, returning updated state.
 * @param {Object} charActions 
 * @param {number} cost 
 * @param {string} type - ACTION_TYPES
 * @param {string} label - human readable description
 * @returns {Object} updated character action state
 */
export function spendAction(charActions, cost, type, label) {
    return {
        ...charActions,
        spent: charActions.spent + cost,
        log: [...charActions.log, {
            type,
            label,
            cost,
            timestamp: Date.now(),
        }],
    };
}

/**
 * Grant bonus actions to a character.
 * @param {Object} charActions 
 * @param {number} amount 
 * @param {string} reason 
 * @returns {Object} updated character action state
 */
export function grantBonus(charActions, amount, reason) {
    return {
        ...charActions,
        bonus: charActions.bonus + amount,
        log: [...charActions.log, {
            type: ACTION_TYPES.BONUS_GRANTED,
            label: reason || `+${amount} bonus action${amount > 1 ? 's' : ''}`,
            cost: -amount,
            timestamp: Date.now(),
        }],
    };
}
