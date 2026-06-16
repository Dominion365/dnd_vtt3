/**
 * EndGameConditions.js — Win/Lose campaign evaluation for Calimport Faction Wars
 * 
 * Checks on day advance whether the campaign has reached a resolution.
 */

/**
 * End-game condition types:
 * - FACTION_DOMINANCE: One faction's influence reaches 10 (total control)
 * - STABILITY_COLLAPSE: City stability hits 0 (complete chaos)
 * - QUEST_VICTORY: All tier 3 quests for an allied faction completed
 * - PARTY_WIPE: All characters have 0 actions for 3 consecutive days (exhaustion)
 * - GOLDEN_AGE: Stability at 20 + all factions at standing >= 0 (peaceful resolution)
 */

export const END_CONDITIONS = {
    faction_dominance: {
        id: 'faction_dominance',
        type: 'partial_victory',
        title: 'Faction Dominance',
        icon: '⚔️',
        check: (state) => {
            const { factionInfluence } = state;
            for (const [factionId, influence] of Object.entries(factionInfluence || {})) {
                if (influence >= 10) {
                    return { triggered: true, factionId, influence };
                }
            }
            return { triggered: false };
        },
        getText: (data) => `The ${data.factionId} has achieved total dominance over Calimport with influence ${data.influence}. The city bends to their will.`,
    },
    stability_collapse: {
        id: 'stability_collapse',
        type: 'defeat',
        title: 'The City Falls',
        icon: '🔥',
        check: (state) => {
            return { triggered: (state.cityStability || 0) <= 0 };
        },
        getText: () => 'Calimport has descended into total chaos. The streets run red, the markets burn, and the Pasha\'s throne lies empty. The city is lost.',
    },
    quest_victory: {
        id: 'quest_victory',
        type: 'victory',
        title: 'Quest Champion',
        icon: '🏆',
        check: (state) => {
            const completed = state.completedQuests || [];
            // Check if any faction has all 3 tiers completed
            const factionTiers = {};
            for (const quest of completed) {
                if (!factionTiers[quest.factionId]) factionTiers[quest.factionId] = new Set();
                factionTiers[quest.factionId].add(quest.tier);
            }
            for (const [factionId, tiers] of Object.entries(factionTiers)) {
                if (tiers.has(1) && tiers.has(2) && tiers.has(3)) {
                    return { triggered: true, factionId };
                }
            }
            return { triggered: false };
        },
        getText: (data) => `You have completed the entire quest chain for the ${data.factionId}. Their cause advances with your dedicated support, reshaping Calimport\'s future.`,
    },
    golden_age: {
        id: 'golden_age',
        type: 'perfect_victory',
        title: 'Golden Age of Calimport',
        icon: '🌟',
        check: (state) => {
            if ((state.cityStability || 0) < 18) return { triggered: false };
            const standings = state.factionStandings || {};
            const allPositive = Object.values(standings).every(s => s >= 0);
            return { triggered: allPositive && Object.keys(standings).length >= 5 };
        },
        getText: () => 'Through masterful diplomacy, you have brought peace to Calimport. All factions coexist, stability reigns, and the city enters a golden age of prosperity. A perfect ending.',
    },
    long_campaign: {
        id: 'long_campaign',
        type: 'milestone',
        title: 'The Long Game',
        icon: '📅',
        check: (state) => {
            return { triggered: (state.daysElapsed || 0) >= 100 };
        },
        getText: () => 'One hundred days in Calimport. The city has changed — and so have you. Time to evaluate your legacy.',
    },
};

/**
 * Check all end-game conditions. Returns the first triggered condition, or null.
 */
export function checkEndGameConditions(state, alreadyTriggered = []) {
    for (const condition of Object.values(END_CONDITIONS)) {
        if (alreadyTriggered.includes(condition.id)) continue;

        const result = condition.check(state);
        if (result.triggered) {
            return {
                ...condition,
                data: result,
                text: condition.getText(result),
            };
        }
    }
    return null;
}
