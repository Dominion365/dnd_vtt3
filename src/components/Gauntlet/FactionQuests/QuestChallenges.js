/**
 * QuestChallenges.js - Challenge Resolution System
 * 
 * Handles the resolution of all challenge types in faction quests,
 * including skill checks, saving throws, contests, and special abilities.
 */

import { CHALLENGE_TYPES, JOINT_EFFORT_TYPES, getDC, getClassProfile } from './QuestTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// SKILL MAPPINGS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Skill to ability mapping
 */
const SKILL_ABILITIES = {
    acrobatics: 'dexterity',
    animal_handling: 'wisdom',
    arcana: 'intelligence',
    athletics: 'strength',
    deception: 'charisma',
    history: 'intelligence',
    insight: 'wisdom',
    intimidation: 'charisma',
    investigation: 'intelligence',
    medicine: 'wisdom',
    nature: 'intelligence',
    perception: 'wisdom',
    performance: 'charisma',
    persuasion: 'charisma',
    religion: 'intelligence',
    sleight_of_hand: 'dexterity',
    stealth: 'dexterity',
    survival: 'wisdom',
    thieves_tools: 'dexterity'
};

/**
 * Tool proficiencies to ability mapping
 */
const TOOL_ABILITIES = {
    thieves_tools: 'dexterity',
    smith_tools: 'strength',
    alchemist_supplies: 'intelligence',
    disguise_kit: 'charisma',
    forgery_kit: 'dexterity',
    herbalism_kit: 'wisdom',
    navigator_tools: 'wisdom',
    poisoner_kit: 'intelligence'
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHALLENGE RESOLUTION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Main class for handling challenge resolution
 */
export class QuestChallenges {
    /**
     * Calculate the modifier for a skill check
     * @param {Object} character - Character data
     * @param {string} skill - Skill name
     * @returns {number} The total modifier
     */
    static getSkillModifier(character, skill) {
        const ability = SKILL_ABILITIES[skill] || 'dexterity';
        const abilityScore = character.abilities?.[ability] || 10;
        const abilityMod = Math.floor((abilityScore - 10) / 2);
        
        // Check proficiency
        const proficiencyBonus = character.proficiencyBonus || 2;
        const isProficient = character.skillProficiencies?.includes(skill);
        const hasExpertise = character.expertise?.includes(skill);
        
        let totalMod = abilityMod;
        if (isProficient) {
            totalMod += proficiencyBonus;
        }
        if (hasExpertise) {
            totalMod += proficiencyBonus; // Double proficiency
        }
        
        // Jack of All Trades (Bards)
        if (!isProficient && character.features?.includes('jack_of_all_trades')) {
            totalMod += Math.floor(proficiencyBonus / 2);
        }
        
        return totalMod;
    }

    /**
     * Calculate the modifier for a saving throw
     * @param {Object} character - Character data
     * @param {string} ability - Ability name
     * @returns {number} The total modifier
     */
    static getSaveModifier(character, ability) {
        const abilityScore = character.abilities?.[ability] || 10;
        const abilityMod = Math.floor((abilityScore - 10) / 2);
        
        const proficiencyBonus = character.proficiencyBonus || 2;
        const isProficient = character.saveProficiencies?.includes(ability);
        
        let totalMod = abilityMod;
        if (isProficient) {
            totalMod += proficiencyBonus;
        }
        
        return totalMod;
    }

    /**
     * Calculate the modifier for an ability check (no skill)
     * @param {Object} character - Character data
     * @param {string} ability - Ability name
     * @returns {number} The modifier
     */
    static getAbilityModifier(character, ability) {
        const abilityScore = character.abilities?.[ability] || 10;
        return Math.floor((abilityScore - 10) / 2);
    }

    /**
     * Calculate attack bonus
     * @param {Object} character - Character data
     * @param {string} statType - 'strength', 'dexterity', or 'best'
     * @returns {number} The attack bonus
     */
    static getAttackBonus(character, statType = 'best') {
        const strMod = this.getAbilityModifier(character, 'strength');
        const dexMod = this.getAbilityModifier(character, 'dexterity');
        const proficiencyBonus = character.proficiencyBonus || 2;
        
        let abilityMod;
        if (statType === 'strength') {
            abilityMod = strMod;
        } else if (statType === 'dexterity') {
            abilityMod = dexMod;
        } else {
            abilityMod = Math.max(strMod, dexMod);
        }
        
        return abilityMod + proficiencyBonus;
    }

    /**
     * Get the modifier for a tool proficiency check
     * @param {Object} character - Character data
     * @param {string} tool - Tool name
     * @returns {number} The modifier
     */
    static getToolModifier(character, tool) {
        const ability = TOOL_ABILITIES[tool] || 'dexterity';
        const abilityMod = this.getAbilityModifier(character, ability);
        const proficiencyBonus = character.proficiencyBonus || 2;
        const isProficient = character.toolProficiencies?.includes(tool);
        
        return abilityMod + (isProficient ? proficiencyBonus : 0);
    }

    /**
     * Check if character has a specific feature
     * @param {Object} character - Character data
     * @param {string} featureName - Feature to check for
     * @returns {boolean}
     */
    static hasFeature(character, featureName) {
        const normalizedFeature = featureName.toLowerCase().replace(/[_\s]/g, '');
        const features = character.features || [];
        
        return features.some(f => {
            const normalizedF = (typeof f === 'string' ? f : f.name || '')
                .toLowerCase()
                .replace(/[_\s]/g, '');
            return normalizedF.includes(normalizedFeature);
        });
    }

    /**
     * Check if character can cast spells of a certain school
     * @param {Object} character - Character data
     * @param {string} school - Spell school (optional)
     * @returns {boolean}
     */
    static canCastSpells(character, school = null) {
        const casterClasses = ['wizard', 'sorcerer', 'warlock', 'bard', 'cleric', 'druid', 'paladin', 'ranger'];
        const charClass = (character.class || character.className || '').toLowerCase();
        
        return casterClasses.some(c => charClass.includes(c));
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// CHALLENGE RESOLUTION FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Resolve a challenge and return the result
 * @param {Object} challenge - Challenge definition
 * @param {Object} character - Character attempting the challenge
 * @param {number} dieRoll - The d20 roll result (1-20)
 * @param {Object} options - Additional options (advantage, disadvantage, bonuses)
 * @returns {Object} Result object with success, total, and details
 */
export function resolveChallenge(challenge, character, dieRoll, options = {}) {
    const { advantage = false, disadvantage = false, bonusModifier = 0 } = options;
    
    let modifier = 0;
    let checkType = '';
    let dc = challenge.dc || 12;
    
    switch (challenge.type) {
        case CHALLENGE_TYPES.SKILL_CHECK:
            modifier = QuestChallenges.getSkillModifier(character, challenge.skill);
            checkType = `${formatSkillName(challenge.skill)} check`;
            break;
            
        case CHALLENGE_TYPES.ABILITY_CHECK:
            modifier = QuestChallenges.getAbilityModifier(character, challenge.ability);
            checkType = `${formatAbilityName(challenge.ability)} check`;
            break;
            
        case CHALLENGE_TYPES.SAVING_THROW:
            modifier = QuestChallenges.getSaveModifier(character, challenge.save);
            checkType = `${formatAbilityName(challenge.save)} saving throw`;
            break;
            
        case CHALLENGE_TYPES.TOOL_PROFICIENCY:
            modifier = QuestChallenges.getToolModifier(character, challenge.tool);
            checkType = `${formatToolName(challenge.tool)} check`;
            break;
            
        case CHALLENGE_TYPES.CLASS_FEATURE:
            // Class features are usually automatic if you have them
            const hasFeature = QuestChallenges.hasFeature(character, challenge.feature);
            return {
                success: hasFeature,
                automatic: true,
                checkType: challenge.feature,
                message: hasFeature 
                    ? `Used ${formatFeatureName(challenge.feature)}`
                    : `Missing ${formatFeatureName(challenge.feature)}`
            };
            
        case CHALLENGE_TYPES.SPELL_CHECK:
            const canCast = QuestChallenges.canCastSpells(character, challenge.spellSchool);
            if (canCast) {
                return {
                    success: true,
                    automatic: true,
                    checkType: 'spell',
                    message: 'Used magical ability'
                };
            }
            // Fallback to Arcana check
            modifier = QuestChallenges.getSkillModifier(character, 'arcana');
            dc = challenge.altDC || challenge.dc || 14;
            checkType = 'Arcana check (alternative)';
            break;
            
        default:
            modifier = 0;
            checkType = 'Unknown check';
    }
    
    // Apply bonus modifier (from previous successes, boons, etc.)
    modifier += bonusModifier;
    
    // Calculate total
    const total = dieRoll + modifier;
    const success = total >= dc;
    
    // Check for critical success/failure
    const isCriticalSuccess = dieRoll === 20;
    const isCriticalFailure = dieRoll === 1;
    
    return {
        success: isCriticalSuccess || (success && !isCriticalFailure),
        total,
        dieRoll,
        modifier,
        dc,
        checkType,
        isCriticalSuccess,
        isCriticalFailure,
        advantage,
        disadvantage,
        message: generateResultMessage(success, isCriticalSuccess, isCriticalFailure, checkType, total, dc)
    };
}

/**
 * Resolve a mini combat challenge
 * @param {Object} challenge - Combat challenge definition
 * @param {Object} character - Character making the attack
 * @param {number} attackRoll - The d20 roll for attack
 * @param {number} damageRoll - The damage roll result
 * @returns {Object} Combat result
 */
export function resolveCombatChallenge(challenge, character, attackRoll, damageRoll) {
    const attackBonus = QuestChallenges.getAttackBonus(character, challenge.stat || 'best');
    const totalAttack = attackRoll + attackBonus;
    const targetAC = challenge.vsAC || 15;
    
    const hit = attackRoll === 20 || (attackRoll !== 1 && totalAttack >= targetAC);
    const isCritical = attackRoll === 20;
    const isCriticalMiss = attackRoll === 1;
    
    return {
        hit,
        totalAttack,
        attackRoll,
        attackBonus,
        targetAC,
        damage: hit ? (isCritical ? damageRoll * 2 : damageRoll) : 0,
        isCritical,
        isCriticalMiss,
        message: hit 
            ? (isCritical ? 'Critical hit!' : `Hit! (${totalAttack} vs AC ${targetAC})`)
            : (isCriticalMiss ? 'Critical miss!' : `Missed (${totalAttack} vs AC ${targetAC})`)
    };
}

/**
 * Resolve a contest between character and NPC
 * @param {Object} challenge - Contest definition
 * @param {Object} character - Player character
 * @param {number} playerRoll - Player's d20 roll
 * @param {number} npcRoll - NPC's d20 roll (or use npcMod to generate)
 * @returns {Object} Contest result
 */
export function resolveContest(challenge, character, playerRoll, npcRoll = null) {
    const playerMod = QuestChallenges.getSkillModifier(character, challenge.skill);
    const npcMod = challenge.npcMod || 3;
    
    // If no NPC roll provided, generate one
    if (npcRoll === null) {
        npcRoll = Math.floor(Math.random() * 20) + 1;
    }
    
    const playerTotal = playerRoll + playerMod;
    const npcTotal = npcRoll + npcMod;
    
    const playerWins = playerTotal > npcTotal;
    const tie = playerTotal === npcTotal;
    
    return {
        playerWins,
        tie,
        playerTotal,
        playerRoll,
        playerMod,
        npcTotal,
        npcRoll,
        npcMod,
        message: playerWins 
            ? `Won the contest! (${playerTotal} vs ${npcTotal})`
            : (tie ? `Tie! (${playerTotal} each)` : `Lost the contest (${playerTotal} vs ${npcTotal})`)
    };
}

// ═══════════════════════════════════════════════════════════════════════════════
// JOINT EFFORT RESOLUTION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Resolve a combined check (two characters, take best)
 * @param {Object} challenge - Challenge definition
 * @param {Object} char1 - First character
 * @param {Object} char2 - Second character
 * @param {number} roll1 - First character's roll
 * @param {number} roll2 - Second character's roll
 * @returns {Object} Combined result
 */
export function resolveCombinedCheck(challenge, char1, char2, roll1, roll2) {
    const mod1 = QuestChallenges.getSkillModifier(char1, challenge.skill);
    const mod2 = QuestChallenges.getSkillModifier(char2, challenge.skill);
    
    const total1 = roll1 + mod1;
    const total2 = roll2 + mod2;
    
    const bestTotal = Math.max(total1, total2);
    const dc = challenge.dc || 12;
    
    // Check for synergy bonus
    const synergy = challenge.synergy;
    let hasAdvantage = false;
    if (synergy && synergy.threshold) {
        // Both beat threshold = synergy bonus
        const thresholdDC = synergy.threshold;
        if (total1 >= thresholdDC && total2 >= thresholdDC) {
            hasAdvantage = synergy.bonus === 'advantage';
        }
    }
    
    const success = bestTotal >= dc;
    
    return {
        success,
        bestTotal,
        char1Result: { roll: roll1, modifier: mod1, total: total1 },
        char2Result: { roll: roll2, modifier: mod2, total: total2 },
        dc,
        hasAdvantage,
        message: success 
            ? `Combined effort succeeded! (Best: ${bestTotal} vs DC ${dc})`
            : `Combined effort failed (Best: ${bestTotal} vs DC ${dc})`
    };
}

/**
 * Resolve a relay check (each success helps the next)
 * @param {Object} challenge - Challenge definition
 * @param {Array} characters - Array of characters in order
 * @param {Array} rolls - Array of rolls in order
 * @returns {Object} Relay result
 */
export function resolveRelayCheck(challenge, characters, rolls) {
    const baseDC = challenge.baseDC || 14;
    const successBonus = challenge.relay?.successBonus || 2;
    const failurePenalty = challenge.relay?.failurePenalty || -1;
    
    let currentBonus = 0;
    const results = [];
    let totalSuccesses = 0;
    
    for (let i = 0; i < characters.length; i++) {
        const char = characters[i];
        const roll = rolls[i];
        const modifier = QuestChallenges.getSkillModifier(char, challenge.skill);
        const total = roll + modifier + currentBonus;
        const dc = baseDC;
        const success = total >= dc;
        
        results.push({
            characterId: char.id,
            characterName: char.name,
            roll,
            modifier,
            bonus: currentBonus,
            total,
            dc,
            success
        });
        
        if (success) {
            totalSuccesses++;
            currentBonus += successBonus;
        } else {
            currentBonus += failurePenalty;
        }
    }
    
    return {
        success: totalSuccesses >= Math.ceil(characters.length / 2),
        totalSuccesses,
        totalAttempts: characters.length,
        results,
        message: `Relay complete: ${totalSuccesses}/${characters.length} succeeded`
    };
}

/**
 * Resolve a complementary check (different skills needed)
 * @param {Object} challenge - Challenge definition with primary/secondary
 * @param {Object} primaryChar - Character doing primary task
 * @param {Object} secondaryChar - Character doing secondary task
 * @param {number} primaryRoll - Primary character's roll
 * @param {number} secondaryRoll - Secondary character's roll
 * @returns {Object} Complementary result
 */
export function resolveComplementaryCheck(challenge, primaryChar, secondaryChar, primaryRoll, secondaryRoll) {
    const primaryMod = QuestChallenges.getSkillModifier(primaryChar, challenge.primary.skill);
    const secondaryMod = QuestChallenges.getSkillModifier(secondaryChar, challenge.secondary.skill);
    
    const primaryTotal = primaryRoll + primaryMod;
    const secondaryTotal = secondaryRoll + secondaryMod;
    
    const primarySuccess = primaryTotal >= (challenge.primary.dc || 14);
    const secondarySuccess = secondaryTotal >= (challenge.secondary.dc || 12);
    
    let outcomeKey;
    if (primarySuccess && secondarySuccess) {
        outcomeKey = 'bothSucceed';
    } else if (primarySuccess) {
        outcomeKey = 'primaryOnly';
    } else if (secondarySuccess) {
        outcomeKey = 'secondaryOnly';
    } else {
        outcomeKey = 'bothFail';
    }
    
    return {
        outcomeKey,
        primarySuccess,
        secondarySuccess,
        primary: {
            characterId: primaryChar.id,
            roll: primaryRoll,
            modifier: primaryMod,
            total: primaryTotal,
            dc: challenge.primary.dc || 14,
            success: primarySuccess,
            role: challenge.primary.role
        },
        secondary: {
            characterId: secondaryChar.id,
            roll: secondaryRoll,
            modifier: secondaryMod,
            total: secondaryTotal,
            dc: challenge.secondary.dc || 12,
            success: secondarySuccess,
            role: challenge.secondary.role
        }
    };
}

/**
 * Resolve an assist chain (others help lower the DC)
 * @param {Object} challenge - Challenge definition
 * @param {Object} primaryChar - Main character making the check
 * @param {Array} assistants - Array of assisting characters
 * @param {number} primaryRoll - Primary character's roll
 * @param {Array} assistRolls - Array of assist rolls
 * @returns {Object} Assist chain result
 */
export function resolveAssistChain(challenge, primaryChar, assistants, primaryRoll, assistRolls) {
    const assistDC = challenge.assistants?.dc || 10;
    const dcReduction = challenge.assistants?.bonus || -2;
    
    let totalReduction = 0;
    const assistResults = [];
    
    for (let i = 0; i < assistants.length; i++) {
        const assistant = assistants[i];
        const roll = assistRolls[i];
        const modifier = QuestChallenges.getSkillModifier(assistant, challenge.assistants.skill);
        const total = roll + modifier;
        const success = total >= assistDC;
        
        assistResults.push({
            characterId: assistant.id,
            characterName: assistant.name,
            roll,
            modifier,
            total,
            dc: assistDC,
            success
        });
        
        if (success) {
            totalReduction += dcReduction;
        }
    }
    
    // Calculate primary check with reduced DC
    const baseDC = challenge.primary?.dc || 18;
    const adjustedDC = Math.max(5, baseDC + totalReduction);
    const primaryMod = QuestChallenges.getSkillModifier(primaryChar, challenge.primary.skill);
    const primaryTotal = primaryRoll + primaryMod;
    const success = primaryTotal >= adjustedDC;
    
    return {
        success,
        primary: {
            characterId: primaryChar.id,
            roll: primaryRoll,
            modifier: primaryMod,
            total: primaryTotal,
            baseDC,
            adjustedDC,
            dcReduction: totalReduction
        },
        assists: assistResults,
        message: success
            ? `Success with ${assistResults.filter(a => a.success).length} assists! (${primaryTotal} vs DC ${adjustedDC})`
            : `Failed despite ${assistResults.filter(a => a.success).length} assists (${primaryTotal} vs DC ${adjustedDC})`
    };
}

// ═══════════════════════════════════════════════════════════════════════════════
// GROUP CHALLENGE RESOLUTION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Resolve a group cumulative check (all rolls added together)
 * @param {Object} challenge - Challenge definition
 * @param {Array} characters - All participating characters
 * @param {Array} rolls - All d20 rolls
 * @returns {Object} Group result
 */
export function resolveGroupCumulative(challenge, characters, rolls) {
    const cumulativeDC = challenge.cumulativeDC || 50;
    
    let totalSum = 0;
    const results = [];
    
    for (let i = 0; i < characters.length; i++) {
        const char = characters[i];
        const roll = rolls[i];
        const modifier = QuestChallenges.getSkillModifier(char, challenge.skill);
        const total = roll + modifier;
        
        results.push({
            characterId: char.id,
            characterName: char.name,
            roll,
            modifier,
            total
        });
        
        totalSum += total;
    }
    
    const success = totalSum >= cumulativeDC;
    
    return {
        success,
        totalSum,
        cumulativeDC,
        results,
        margin: totalSum - cumulativeDC,
        message: success
            ? `Group effort succeeded! (Total: ${totalSum} vs DC ${cumulativeDC})`
            : `Group effort failed (Total: ${totalSum} vs DC ${cumulativeDC})`
    };
}

/**
 * Resolve a group threshold check (X of Y must succeed)
 * @param {Object} challenge - Challenge definition
 * @param {Array} characters - All participating characters
 * @param {Array} rolls - All d20 rolls
 * @returns {Object} Threshold result
 */
export function resolveGroupThreshold(challenge, characters, rolls) {
    const dc = challenge.dc || 12;
    const requiredSuccesses = challenge.requiredSuccesses || Math.ceil(characters.length / 2);
    
    let successCount = 0;
    const results = [];
    
    for (let i = 0; i < characters.length; i++) {
        const char = characters[i];
        const roll = rolls[i];
        const modifier = QuestChallenges.getSkillModifier(char, challenge.skill);
        const total = roll + modifier;
        const success = total >= dc;
        
        results.push({
            characterId: char.id,
            characterName: char.name,
            roll,
            modifier,
            total,
            dc,
            success
        });
        
        if (success) successCount++;
    }
    
    const success = successCount >= requiredSuccesses;
    
    return {
        success,
        successCount,
        requiredSuccesses,
        totalAttempts: characters.length,
        results,
        message: success
            ? `${successCount}/${characters.length} succeeded (needed ${requiredSuccesses})`
            : `Only ${successCount}/${characters.length} succeeded (needed ${requiredSuccesses})`
    };
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

function formatSkillName(skill) {
    return skill
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function formatAbilityName(ability) {
    return ability.charAt(0).toUpperCase() + ability.slice(1);
}

function formatToolName(tool) {
    return tool
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function formatFeatureName(feature) {
    return feature
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function generateResultMessage(success, isCritical, isCriticalFail, checkType, total, dc) {
    if (isCritical) {
        return `Critical Success on ${checkType}! (Natural 20)`;
    }
    if (isCriticalFail) {
        return `Critical Failure on ${checkType}... (Natural 1)`;
    }
    if (success) {
        return `Succeeded on ${checkType} (${total} vs DC ${dc})`;
    }
    return `Failed ${checkType} (${total} vs DC ${dc})`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export default {
    QuestChallenges,
    resolveChallenge,
    resolveCombatChallenge,
    resolveContest,
    resolveCombinedCheck,
    resolveRelayCheck,
    resolveComplementaryCheck,
    resolveAssistChain,
    resolveGroupCumulative,
    resolveGroupThreshold
};
