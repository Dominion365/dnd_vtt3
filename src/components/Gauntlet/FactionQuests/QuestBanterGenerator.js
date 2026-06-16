/**
 * QuestBanterGenerator.js - Cross-Party Character Banter System
 * 
 * Provides dynamic dialogue between party members based on their classes,
 * the current quest situation, and trigger events.
 */

import { getClassPairKey, BANTER_TRIGGERS } from './QuestTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// BANTER DATABASE - All 55 Class Pairs
// ═══════════════════════════════════════════════════════════════════════════════

const BANTER_DATABASE = {
    // ═══════════════════════════════════════════════════════════════════════════
    // BARBARIAN PAIRS (11 pairs)
    // ═══════════════════════════════════════════════════════════════════════════
    barbarian_bard: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "THAT was fighting!", speaker2: "And THAT was a ballad in the making!" },
            { speaker1: "You talk too much.", speaker2: "And you growl too much. We're even." },
            { speaker1: "Why do you keep singing?", speaker2: "Why do you keep hitting things? Same answer: it works." }
        ],
        [BANTER_TRIGGERS.VICTORY]: [
            { speaker1: "We crushed them!", speaker2: "We certainly did... though with more style on my end." },
            { speaker1: "Good fight.", speaker2: "Great fight! Epic, even! I'm composing a verse already." }
        ]
    },
    barbarian_cleric: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Your god... approves of this?", speaker2: "Divine wrath takes many forms. Yours is quite... direct." },
            { speaker1: "I don't need healing.", speaker2: "I'll decide that. Hold still." }
        ],
        [BANTER_TRIGGERS.POST_SUCCESS]: [
            { speaker1: "Strength won the day.", speaker2: "Faith guided that strength. You're welcome." }
        ]
    },
    barbarian_druid: {
        [BANTER_TRIGGERS.NATURE_SUCCESS]: [
            { speaker1: "The wild... I feel it too.", speaker2: "You ARE the wild. Uncaged and free." },
            { speaker1: "Good beast.", speaker2: "That's what I was going to say about you." }
        ],
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Nature is red in tooth and claw.", speaker2: "So I've noticed. Repeatedly." }
        ]
    },
    barbarian_fighter: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "You fight like you think.", speaker2: "You fight like you don't. Yet somehow it works." },
            { speaker1: "RAAH!", speaker2: "Indeed. That was a solid 'RAAH' there." },
            { speaker1: "Good battle.", speaker2: "Disciplined battle. But yes, good." }
        ],
        [BANTER_TRIGGERS.VICTORY]: [
            { speaker1: "Warriors both!", speaker2: "Different methods, same results. Respect." }
        ]
    },
    barbarian_monk: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "All that flipping seems unnecessary.", speaker2: "All that screaming seems unnecessary. Yet here we are." },
            { speaker1: "You're fast.", speaker2: "You're strong. Together, unstoppable." }
        ],
        [BANTER_TRIGGERS.POST_SUCCESS]: [
            { speaker1: "Inner peace?", speaker2: "Sometimes. Outer violence? When needed." }
        ]
    },
    barbarian_paladin: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Your oath... allows this?", speaker2: "My oath DEMANDS this. Justice is not gentle." },
            { speaker1: "We killed them all.", speaker2: "We brought them justice. There's a difference... technically." }
        ],
        [BANTER_TRIGGERS.MORAL_CHOICE]: [
            { speaker1: "Just crush it.", speaker2: "There are rules. Even in war." }
        ]
    },
    barbarian_ranger: {
        [BANTER_TRIGGERS.STEALTH_SUCCESS]: [
            { speaker1: "Sneaking feels wrong.", speaker2: "Surviving feels right. Trust me on this." },
            { speaker1: "I could have just charged.", speaker2: "Into twenty guards? Bold. Stupid, but bold." }
        ],
        [BANTER_TRIGGERS.NATURE_SUCCESS]: [
            { speaker1: "The wilds speak to you too.", speaker2: "In whispers. They scream at you." }
        ]
    },
    barbarian_rogue: {
        [BANTER_TRIGGERS.STEALTH_SUCCESS]: [
            { speaker1: "Hiding is cowardice.", speaker2: "Dying is stupidity. I prefer living." },
            { speaker1: "I don't sneak.", speaker2: "I've noticed. Everyone's noticed." }
        ],
        [BANTER_TRIGGERS.INFILTRATION_SUCCESS]: [
            { speaker1: "Why didn't we just break down the door?", speaker2: "Because there were thirty guards behind it." }
        ]
    },
    barbarian_sorcerer: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Magic... useful, I suppose.", speaker2: "High praise from someone who punches dragons." },
            { speaker1: "That fire came from... you?", speaker2: "It's in my blood. Literally." }
        ],
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Less talking, more burning.", speaker2: "Finally, a request I can honor!" }
        ]
    },
    barbarian_warlock: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Your power... it feels wrong.", speaker2: "It IS wrong. But it's effective." },
            { speaker1: "What did you sell for this?", speaker2: "Let's focus on the mission, shall we?" }
        ],
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Dark magic.", speaker2: "Practical magic. Results speak." }
        ]
    },
    barbarian_wizard: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "More books? In a fight?", speaker2: "More axes? In a library? We all have our methods." },
            { speaker1: "Your magic is... complicated.", speaker2: "And your rage is remarkably simple. Both effective." }
        ],
        [BANTER_TRIGGERS.LORE_REVELATION]: [
            { speaker1: "I don't understand.", speaker2: "You don't need to. Just hit what I point at." }
        ]
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // BARD PAIRS (10 remaining pairs)
    // ═══════════════════════════════════════════════════════════════════════════
    bard_cleric: {
        [BANTER_TRIGGERS.POST_SUCCESS]: [
            { speaker1: "Inspiration and divine guidance - quite the team!", speaker2: "The gods appreciate a good hymn." },
            { speaker1: "Was that a miracle or my music?", speaker2: "Why not both?" }
        ],
        [BANTER_TRIGGERS.VICTORY]: [
            { speaker1: "A blessed victory!", speaker2: "And a memorable one. This will make a fine verse." }
        ]
    },
    bard_druid: {
        [BANTER_TRIGGERS.NATURE_SUCCESS]: [
            { speaker1: "Nature provides the best acoustics.", speaker2: "Nature provides everything. Acoustics are a bonus." },
            { speaker1: "Your animal friends are great backup singers!", speaker2: "They are NOT... actually, that wolf does have range." }
        ]
    },
    bard_fighter: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Your technique is poetry in motion!", speaker2: "It's... practical sword work.", speaker1_reply: "Same thing!" },
            { speaker1: "That was dramatic!", speaker2: "That was efficient. But thank you?" }
        ]
    },
    bard_monk: {
        [BANTER_TRIGGERS.POST_SUCCESS]: [
            { speaker1: "Such grace! Such poise!", speaker2: "Such... volume. You are very loud." },
            { speaker1: "We should choreograph something!", speaker2: "Combat is not a performance.", speaker1_reply: "Everything is a performance!" }
        ]
    },
    bard_paladin: {
        [BANTER_TRIGGERS.MORAL_CHOICE]: [
            { speaker1: "A rousing speech might help here!", speaker2: "Or perhaps sincere conviction. Novel concept." },
            { speaker1: "Your oath is very inspiring, you know.", speaker2: "It's not meant to inspire. It's meant to bind." }
        ],
        [BANTER_TRIGGERS.VICTORY]: [
            { speaker1: "Righteousness AND entertainment!", speaker2: "The cause is not entertainment.", speaker1_reply: "Not with that attitude!" }
        ]
    },
    bard_ranger: {
        [BANTER_TRIGGERS.STEALTH_SUCCESS]: [
            { speaker1: "Sneaking is like a quiet song...", speaker2: "It's nothing like a song. Please stop comparing." },
            { speaker1: "The forest loves a good tune!", speaker2: "The forest loves silence. Take notes." }
        ]
    },
    bard_rogue: {
        [BANTER_TRIGGERS.INFILTRATION_SUCCESS]: [
            { speaker1: "Partners in crime!", speaker2: "Partners in 'justice.' Watch the wording." },
            { speaker1: "I provide the distraction, you do the deed!", speaker2: "Finally, someone who understands delegation." }
        ],
        [BANTER_TRIGGERS.STEALTH_JOINT_SUCCESS]: [
            { speaker1: "We make quite the duo!", speaker2: "You make noise. I make progress. But yes, it works." }
        ]
    },
    bard_sorcerer: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Magic and music - cut from the same cloth!", speaker2: "Yours is learned. Mine is innate. Different fabrics." },
            { speaker1: "Such raw power!", speaker2: "Such loud commentary!" }
        ]
    },
    bard_warlock: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Your patron must have interesting stories!", speaker2: "Stories I cannot tell. Literally. Contractually." },
            { speaker1: "Dark and mysterious - very marketable!", speaker2: "It's not a brand. It's a curse. Sometimes literally." }
        ]
    },
    bard_wizard: {
        [BANTER_TRIGGERS.LORE_REVELATION]: [
            { speaker1: "Knowledge IS power... and great material!", speaker2: "It's not 'material.' It's arcane understanding." },
            { speaker1: "We're both scholars in our way!", speaker2: "In VERY different ways. But... perhaps." }
        ],
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Your spellwork is masterful!", speaker2: "It's precise. Your bardic magic is... enthusiastic." }
        ]
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // CLERIC PAIRS (9 remaining pairs)
    // ═══════════════════════════════════════════════════════════════════════════
    cleric_druid: {
        [BANTER_TRIGGERS.NATURE_SUCCESS]: [
            { speaker1: "The divine and natural world align here.", speaker2: "All things are connected. Even your gods know this." },
            { speaker1: "Different faiths, similar purposes.", speaker2: "The earth predates your temples. But yes." }
        ]
    },
    cleric_fighter: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "The gods guided your blade.", speaker2: "Training guided my blade. But I'll take the blessing." },
            { speaker1: "Faith and steel together.", speaker2: "A reliable combination." }
        ]
    },
    cleric_monk: {
        [BANTER_TRIGGERS.POST_SUCCESS]: [
            { speaker1: "Your inner peace is admirable.", speaker2: "Your outer faith is... loud. But sincere." },
            { speaker1: "Different paths to enlightenment.", speaker2: "All paths lead somewhere worth going." }
        ]
    },
    cleric_paladin: {
        [BANTER_TRIGGERS.MORAL_CHOICE]: [
            { speaker1: "The divine will is clear.", speaker2: "As is my oath. We are aligned." },
            { speaker1: "Together, we are the light.", speaker2: "Together, we ARE the light." }
        ],
        [BANTER_TRIGGERS.VICTORY]: [
            { speaker1: "A righteous victory!", speaker2: "May there be many more." }
        ]
    },
    cleric_ranger: {
        [BANTER_TRIGGERS.NATURE_SUCCESS]: [
            { speaker1: "Even in the wild, faith endures.", speaker2: "The wild has its own faith. Survival." },
            { speaker1: "Your tracking skills are blessed.", speaker2: "They're practiced. But thank you for the blessing anyway." }
        ]
    },
    cleric_rogue: {
        [BANTER_TRIGGERS.INFILTRATION_SUCCESS]: [
            { speaker1: "Your methods are... unorthodox.", speaker2: "They get results. Isn't that what matters?" },
            { speaker1: "I don't approve of deception.", speaker2: "Your god sent plagues. I just pick locks." }
        ]
    },
    cleric_sorcerer: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Divine and arcane, working together.", speaker2: "Power is power. The source matters less than the outcome." },
            { speaker1: "Your magic... is it blessed?", speaker2: "It's blood. Whether that's a blessing is debatable." }
        ]
    },
    cleric_warlock: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Your patron... I sense darkness.", speaker2: "And I sense judgment. Shall we focus on the mission?" },
            { speaker1: "There is redemption, if you seek it.", speaker2: "I'm not lost. I made a choice. A calculated one." }
        ]
    },
    cleric_wizard: {
        [BANTER_TRIGGERS.LORE_REVELATION]: [
            { speaker1: "Faith and knowledge need not conflict.", speaker2: "Agreed. Though they often do." },
            { speaker1: "Ancient texts speak of this.", speaker2: "Ancient prayers speak of this. Cross-reference?" }
        ]
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // Continue with remaining pairs...
    // ═══════════════════════════════════════════════════════════════════════════
    druid_fighter: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Nature's fury and martial prowess.", speaker2: "An effective combination." }
        ]
    },
    druid_monk: {
        [BANTER_TRIGGERS.POST_SUCCESS]: [
            { speaker1: "Balance in all things.", speaker2: "The natural way." }
        ]
    },
    druid_paladin: {
        [BANTER_TRIGGERS.MORAL_CHOICE]: [
            { speaker1: "Nature has no good or evil.", speaker2: "But I do. And I choose good." }
        ]
    },
    druid_ranger: {
        [BANTER_TRIGGERS.NATURE_SUCCESS]: [
            { speaker1: "You understand the wild.", speaker2: "I live in the wild. Of course I do." }
        ]
    },
    druid_rogue: {
        [BANTER_TRIGGERS.STEALTH_SUCCESS]: [
            { speaker1: "Even predators need stealth.", speaker2: "See? You get it." }
        ]
    },
    druid_sorcerer: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Wild magic and primal magic.", speaker2: "Chaos and nature. Not so different." }
        ]
    },
    druid_warlock: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Your power disrupts natural order.", speaker2: "Order is an illusion. Even you know that." }
        ]
    },
    druid_wizard: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Books cannot teach what the land knows.", speaker2: "Books preserve what the land forgets." }
        ]
    },
    fighter_monk: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Good form.", speaker2: "Good discipline." }
        ]
    },
    fighter_paladin: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Solid tactics.", speaker2: "Righteous tactics." }
        ]
    },
    fighter_ranger: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Battlefield and wilderness.", speaker2: "Different terrains, same principles." }
        ]
    },
    fighter_rogue: {
        [BANTER_TRIGGERS.INFILTRATION_SUCCESS]: [
            { speaker1: "I prefer a straight fight.", speaker2: "And I prefer winning." }
        ]
    },
    fighter_sorcerer: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Steel and sorcery.", speaker2: "A classic combination." }
        ]
    },
    fighter_warlock: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Your power feels... wrong.", speaker2: "But it works. Results matter." }
        ]
    },
    fighter_wizard: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Brains and brawn.", speaker2: "I prefer 'strategy and execution.'" }
        ]
    },
    monk_paladin: {
        [BANTER_TRIGGERS.MORAL_CHOICE]: [
            { speaker1: "Inner peace guides me.", speaker2: "Divine oath guides me." }
        ]
    },
    monk_ranger: {
        [BANTER_TRIGGERS.STEALTH_SUCCESS]: [
            { speaker1: "Silent as shadow.", speaker2: "Silent as the forest." }
        ]
    },
    monk_rogue: {
        [BANTER_TRIGGERS.STEALTH_JOINT_SUCCESS]: [
            { speaker1: "Different paths to silence.", speaker2: "Same destination: behind them." }
        ]
    },
    monk_sorcerer: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Ki and arcane power.", speaker2: "Different energies, similar focus." }
        ]
    },
    monk_warlock: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Your power lacks balance.", speaker2: "Balance is overrated." }
        ]
    },
    monk_wizard: {
        [BANTER_TRIGGERS.LORE_REVELATION]: [
            { speaker1: "Meditation reveals truth.", speaker2: "Study reveals truth. Different methods." }
        ]
    },
    paladin_ranger: {
        [BANTER_TRIGGERS.POST_COMBAT]: [
            { speaker1: "Justice finds all, even in wilderness.", speaker2: "Nature has its own justice." }
        ]
    },
    paladin_rogue: {
        [BANTER_TRIGGERS.MORAL_CHOICE]: [
            { speaker1: "Your methods trouble me.", speaker2: "Your rigidity troubles me." }
        ]
    },
    paladin_sorcerer: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Is your power righteous?", speaker2: "It's mine. That's enough." }
        ]
    },
    paladin_warlock: {
        [BANTER_TRIGGERS.MORAL_CHOICE]: [
            { speaker1: "Your patron is darkness.", speaker2: "My patron is practical. There's a difference." }
        ]
    },
    paladin_wizard: {
        [BANTER_TRIGGERS.LORE_REVELATION]: [
            { speaker1: "Knowledge without faith is empty.", speaker2: "Faith without knowledge is blind." }
        ]
    },
    ranger_rogue: {
        [BANTER_TRIGGERS.STEALTH_JOINT_SUCCESS]: [
            { speaker1: "Wild and shadow.", speaker2: "Urban and rural infiltration." }
        ]
    },
    ranger_sorcerer: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Nature and chaos.", speaker2: "Controlled chaos, thank you." }
        ]
    },
    ranger_warlock: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Your magic feels unnatural.", speaker2: "Everything has its place. Even darkness." }
        ]
    },
    ranger_wizard: {
        [BANTER_TRIGGERS.LORE_REVELATION]: [
            { speaker1: "Books can't track.", speaker2: "Tracks don't explain why." }
        ]
    },
    rogue_sorcerer: {
        [BANTER_TRIGGERS.INFILTRATION_SUCCESS]: [
            { speaker1: "Subtle magic helps.", speaker2: "Subtle? I thought I was being quiet." }
        ]
    },
    rogue_warlock: {
        [BANTER_TRIGGERS.INFILTRATION_SUCCESS]: [
            { speaker1: "Dark powers have their uses.", speaker2: "And dark alleys. We understand each other." }
        ]
    },
    rogue_wizard: {
        [BANTER_TRIGGERS.INFILTRATION_SUCCESS]: [
            { speaker1: "Magic opens doors.", speaker2: "Lockpicks open doors. Magic is backup." }
        ]
    },
    sorcerer_warlock: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Born with power vs bargained power.", speaker2: "Both work. Methods differ." }
        ]
    },
    sorcerer_wizard: {
        [BANTER_TRIGGERS.MAGIC_SUCCESS]: [
            { speaker1: "Natural talent.", speaker2: "Disciplined study.", speaker1_reply: "Same results!" }
        ]
    },
    warlock_wizard: {
        [BANTER_TRIGGERS.LORE_REVELATION]: [
            { speaker1: "Forbidden knowledge.", speaker2: "All knowledge is worth having." }
        ]
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// BANTER GENERATOR CLASS
// ═══════════════════════════════════════════════════════════════════════════════

export class QuestBanterGenerator {
    /**
     * Get banter lines for a specific class pair and trigger
     * @param {string} class1 - First character's class
     * @param {string} class2 - Second character's class
     * @param {string} trigger - The banter trigger type
     * @returns {Object|null} Banter object or null if none available
     */
    static getBanter(class1, class2, trigger) {
        const pairKey = getClassPairKey(class1, class2);
        const pairBanter = BANTER_DATABASE[pairKey];
        
        if (!pairBanter) return null;
        
        const triggerBanter = pairBanter[trigger];
        if (!triggerBanter || triggerBanter.length === 0) return null;
        
        // Pick a random banter from available options
        const banter = triggerBanter[Math.floor(Math.random() * triggerBanter.length)];
        
        // Determine speaker order (alphabetically sorted in key)
        const sorted = [class1.toLowerCase(), class2.toLowerCase()].sort();
        const class1IsFirst = class1.toLowerCase() === sorted[0];
        
        return {
            speaker1Class: class1IsFirst ? class1 : class2,
            speaker2Class: class1IsFirst ? class2 : class1,
            line1: banter.speaker1,
            line2: banter.speaker2,
            reply: banter.speaker1_reply || null,
            trigger,
            pairKey
        };
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get banter for a class pair (convenience function)
 */
export function getBanterForPair(class1, class2, trigger) {
    return QuestBanterGenerator.getBanter(class1, class2, trigger);
}

/**
 * Get a random banter for any trigger
 */
export function getRandomBanter(class1, class2) {
    const triggers = Object.values(BANTER_TRIGGERS);
    
    for (const trigger of triggers.sort(() => Math.random() - 0.5)) {
        const banter = getBanterForPair(class1, class2, trigger);
        if (banter) return banter;
    }
    
    return null;
}

/**
 * Get all available banter triggers for a class pair
 */
export function getAvailableTriggers(class1, class2) {
    const pairKey = getClassPairKey(class1, class2);
    const pairBanter = BANTER_DATABASE[pairKey];
    
    if (!pairBanter) return [];
    
    return Object.keys(pairBanter).filter(trigger => 
        pairBanter[trigger] && pairBanter[trigger].length > 0
    );
}

export default {
    QuestBanterGenerator,
    getBanterForPair,
    getRandomBanter,
    getAvailableTriggers,
    BANTER_DATABASE
};
