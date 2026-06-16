/**
 * QuestRewards.js - Reward Generation and Distribution
 * 
 * Handles the generation and distribution of rewards based on
 * quest tier, outcome, and success points.
 */

import { REWARD_TABLES, getTierConfig, QUEST_OUTCOMES } from './QuestTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// REWARD GENERATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Generate rewards for a completed quest
 * @param {string} tier - Quest tier (tier1, tier2, tier3)
 * @param {string} outcome - Quest outcome (great, good, poor, failed)
 * @param {number} successPoints - Total success points earned
 * @param {string} factionId - Faction that issued the quest
 * @returns {Object} Generated rewards
 */
export function generateRewards(tier, outcome, successPoints, factionId) {
    const tierKey = typeof tier === 'number' ? `tier${tier}` : tier;
    const rewardTable = REWARD_TABLES[tierKey];
    const tierConfig = getTierConfig(tier);
    
    if (!rewardTable || outcome === QUEST_OUTCOMES.FAILED) {
        return {
            gold: 0,
            standing: 0,
            tokens: 0,
            items: [],
            boons: [],
            factionTax: 0
        };
    }
    
    // Calculate gold
    const goldConfig = rewardTable.gold;
    let baseGold = randomInRange(goldConfig.base.min, goldConfig.base.max);
    let bonusGold = 0;
    
    if (goldConfig.perSuccess) {
        bonusGold = successPoints * randomInRange(goldConfig.perSuccess.min, goldConfig.perSuccess.max);
    }
    
    if (outcome === 'great' && goldConfig.greatBonus) {
        bonusGold += goldConfig.greatBonus;
    }
    
    const totalGold = baseGold + bonusGold;
    const factionTax = Math.floor(totalGold * tierConfig.factionTax);
    const playerGold = totalGold - factionTax;
    
    // Calculate standing
    const standingConfig = rewardTable.standing[outcome] || rewardTable.standing.poor;
    const standing = randomInRange(standingConfig.min, standingConfig.max);
    
    // Calculate tokens
    let tokens = rewardTable.tokens.base;
    if (outcome === 'great' && rewardTable.tokens.bonus) {
        tokens += rewardTable.tokens.bonus.count;
    }
    
    // Generate items
    const items = generateItems(rewardTable.items, outcome);
    
    // Generate boons (tier 3 only)
    const boons = [];
    if (tierKey === 'tier3' && outcome === 'great' && rewardTable.boons) {
        boons.push(generateFactionBoon(factionId));
    }
    
    return {
        gold: playerGold,
        goldTotal: totalGold,
        factionTax,
        standing,
        tokens,
        items,
        boons,
        breakdown: {
            baseGold,
            bonusGold,
            successPoints,
            outcome
        }
    };
}

/**
 * Generate items based on reward table configuration
 */
function generateItems(itemConfig, outcome) {
    const items = [];
    
    if (!itemConfig) return items;
    
    // Guaranteed items
    const guaranteedCount = itemConfig.guaranteed || 0;
    for (let i = 0; i < guaranteedCount; i++) {
        items.push(rollItemRarity(itemConfig.rarity, itemConfig.rarityWeights));
    }
    
    // Bonus items for great outcome
    if (outcome === 'great' && itemConfig.bonus) {
        const bonusCount = itemConfig.bonus.count || 0;
        for (let i = 0; i < bonusCount; i++) {
            items.push(rollItemRarity(itemConfig.rarity, itemConfig.rarityWeights));
        }
    }
    
    return items;
}

/**
 * Roll for item rarity based on weights
 */
function rollItemRarity(rarityPool, weights) {
    if (!rarityPool || rarityPool.length === 0) {
        return { rarity: 'common', type: 'consumable' };
    }
    
    const roll = Math.random();
    let cumulative = 0;
    
    for (const rarity of rarityPool) {
        cumulative += weights?.[rarity] || (1 / rarityPool.length);
        if (roll < cumulative) {
            return {
                rarity,
                type: getItemTypeForRarity(rarity),
                placeholder: true // Will be replaced with actual item
            };
        }
    }
    
    // Fallback
    return {
        rarity: rarityPool[0],
        type: getItemTypeForRarity(rarityPool[0]),
        placeholder: true
    };
}

/**
 * Get appropriate item type for rarity
 */
function getItemTypeForRarity(rarity) {
    switch (rarity) {
        case 'common':
            return Math.random() > 0.5 ? 'consumable' : 'mundane';
        case 'uncommon':
            return Math.random() > 0.6 ? 'equipment' : 'consumable';
        case 'rare':
            return Math.random() > 0.4 ? 'equipment' : 'wondrous';
        case 'very_rare':
            return Math.random() > 0.5 ? 'wondrous' : 'equipment';
        default:
            return 'consumable';
    }
}

/**
 * Generate a faction-specific boon
 */
function generateFactionBoon(factionId) {
    const boonPools = {
        house_xilraen: [
            { id: 'shadow_blessing', name: 'Shadow Blessing', effect: 'Advantage on Stealth checks for next 3 fights' },
            { id: 'matrons_favor', name: "Matron's Favor", effect: 'One free reroll per session' },
            { id: 'webwalker', name: 'Webwalker', effect: 'Ignore difficult terrain from webs' }
        ],
        gloomforged_syndicate: [
            { id: 'black_market_access', name: 'Black Market Access', effect: 'Access to rare illegal goods' },
            { id: 'escape_route', name: 'Escape Route', effect: 'Auto-succeed one escape attempt' },
            { id: 'information_network', name: 'Information Network', effect: 'Learn enemy weak points before fights' }
        ],
        iron_covenant: [
            { id: 'battle_hardened', name: 'Battle Hardened', effect: '+2 to initiative for next 3 fights' },
            { id: 'veterans_instinct', name: "Veteran's Instinct", effect: 'Sense ambushes before they happen' },
            { id: 'combat_drill', name: 'Combat Drill', effect: 'Party gains +1 AC first round of combat' }
        ],
        gilded_serpent: [
            { id: 'merchant_discount', name: 'Merchant Discount', effect: '15% off all purchases' },
            { id: 'quick_sale', name: 'Quick Sale', effect: 'Sell items for 10% more' },
            { id: 'information_broker', name: 'Information Broker', effect: 'Learn one secret about any NPC' }
        ],
        // Default pool for unknown factions
        default: [
            { id: 'faction_favor', name: 'Faction Favor', effect: 'General goodwill from this faction' }
        ]
    };
    
    const pool = boonPools[factionId] || boonPools.default;
    return pool[Math.floor(Math.random() * pool.length)];
}

// ═══════════════════════════════════════════════════════════════════════════════
// REWARD DISTRIBUTION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Distribute rewards among party members
 * @param {Object} rewards - Generated rewards
 * @param {Array} partyMembers - Array of party member objects
 * @param {Object} contributions - Per-character contribution data
 * @returns {Object} Distribution details for each party member
 */
export function distributeRewards(rewards, partyMembers, contributions = {}) {
    const partySize = partyMembers.length;
    
    // Split gold evenly
    const goldPerMember = Math.floor(rewards.gold / partySize);
    const goldRemainder = rewards.gold % partySize;
    
    // Standing goes to all members equally
    const standingPerMember = rewards.standing;
    
    // Tokens split evenly
    const tokensPerMember = Math.floor(rewards.tokens / partySize);
    const tokensRemainder = rewards.tokens % partySize;
    
    // Items distributed based on contribution or randomly
    const itemDistribution = distributeItems(rewards.items, partyMembers, contributions);
    
    // Build distribution object
    const distribution = {};
    
    partyMembers.forEach((member, index) => {
        // Remainder gold goes to highest contributors
        const extraGold = index < goldRemainder ? 1 : 0;
        const extraTokens = index < tokensRemainder ? 1 : 0;
        
        distribution[member.id] = {
            gold: goldPerMember + extraGold,
            standing: standingPerMember,
            tokens: tokensPerMember + extraTokens,
            items: itemDistribution[member.id] || [],
            boons: rewards.boons // Boons go to whole party
        };
    });
    
    return distribution;
}

/**
 * Distribute items among party members based on contribution
 */
function distributeItems(items, partyMembers, contributions) {
    const distribution = {};
    partyMembers.forEach(m => distribution[m.id] = []);
    
    if (!items || items.length === 0) return distribution;
    
    // Sort members by contribution (successes - failures)
    const sortedMembers = [...partyMembers].sort((a, b) => {
        const aScore = (contributions[a.id]?.successes || 0) - (contributions[a.id]?.failures || 0);
        const bScore = (contributions[b.id]?.successes || 0) - (contributions[b.id]?.failures || 0);
        return bScore - aScore;
    });
    
    // Distribute items round-robin starting with top contributors
    items.forEach((item, index) => {
        const recipient = sortedMembers[index % sortedMembers.length];
        distribution[recipient.id].push(item);
    });
    
    return distribution;
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

function randomInRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export const QuestRewards = {
    generateRewards,
    distributeRewards
};

export default {
    generateRewards,
    distributeRewards,
    QuestRewards
};
