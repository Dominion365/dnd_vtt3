/**
 * QuestRegistry.js - Quest Data Registry and Loader
 * 
 * Central registry for all faction quests. Provides lookup functions
 * for quests by faction, tier, and ID.
 */

import { QUEST_STATUS } from './QuestTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// QUEST REGISTRY
// ═══════════════════════════════════════════════════════════════════════════════

const QUEST_REGISTRY = {};

/**
 * Register a quest in the registry
 */
export function registerQuest(quest) {
    if (!quest.id || !quest.factionId || !quest.tier) {
        console.error('[QuestRegistry] Invalid quest - missing id, factionId, or tier:', quest);
        return;
    }
    QUEST_REGISTRY[quest.id] = quest;
}

/**
 * Get a quest by ID
 */
export function getQuest(questId) {
    return QUEST_REGISTRY[questId] || null;
}

/**
 * Get all quests for a faction
 */
export function getQuestsByFaction(factionId) {
    return Object.values(QUEST_REGISTRY).filter(q => q.factionId === factionId);
}

/**
 * Get all quests for a tier
 */
export function getQuestsByTier(tier) {
    const tierKey = typeof tier === 'number' ? `tier${tier}` : tier;
    return Object.values(QUEST_REGISTRY).filter(q => q.tier === tierKey);
}

/**
 * Get quests available to a player based on faction standing
 */
export function getAvailableQuests(factionId, standing) {
    return getQuestsByFaction(factionId).filter(quest => {
        const tierNum = parseInt(quest.tier.replace('tier', ''));
        const requiredStanding = tierNum === 1 ? 25 : tierNum === 2 ? 50 : 80;
        return standing >= requiredStanding;
    });
}

/**
 * Get all quests
 */
export function getAllQuests() {
    return Object.values(QUEST_REGISTRY);
}

// ═══════════════════════════════════════════════════════════════════════════════
// HOUSE XIL'RAEN - TIER 1: SHADOW'S WHISPER
// ═══════════════════════════════════════════════════════════════════════════════

const SHADOWS_WHISPER = {
    id: 'xilraen_shadows_whisper',
    factionId: 'xilraen',  // Must match FACTION_DATA key
    tier: 'tier1',
    name: "Shadow's Whisper",
    subtitle: "Prove your worth to the Matron's eyes",
    description: "The drow spy network requires new assets. Infiltrate the merchant district archives and retrieve documents detailing rival house movements. Avoid detection - the Matron values subtlety.",
    estimatedDuration: '15-20 minutes',
    
    metadata: {
        centralMeter: {
            type: 'noise',
            label: 'Suspicion',
            max: 10,
            startAt: 0,
            failAt: 10
        },
        themes: ['stealth', 'infiltration', 'information'],
        recommendedClasses: ['rogue', 'monk', 'ranger']
    },
    
    scenes: [
        // Scene 1: Briefing
        {
            id: 'briefing',
            type: 'BRIEFING',
            title: 'The Matron\'s Summons',
            speaker: {
                name: 'Handmaiden Vexris',
                portrait: 'xilraen_handmaiden',
                role: 'House Xil\'raen Spymaster'
            },
            dialogue: [
                "The Matron has taken notice of your... potential. A rare honor.",
                "We require documents from the surface merchant archives. Trade agreements that reveal enemy house movements.",
                "The archives are guarded but poorly. Slip in, retrieve the documents, slip out. Simple.",
                "However... if you are caught, House Xil'raen knows nothing of you. Understood?"
            ],
            playerResponses: [
                { text: "We'll get it done. Silently.", effect: null },
                { text: "What's our reward?", nextDialogue: "reward_query" },
                { text: "What if we're forced to fight?", nextDialogue: "combat_query" }
            ],
            nextScene: 'approach_choice'
        },
        
        // Scene 2: Approach Choice
        {
            id: 'approach_choice',
            type: 'CHOICE_BRANCH',
            title: 'The Archives',
            narration: "The merchant archives stand before you - a squat stone building with a single guard at the front entrance. You observe patrol patterns and note a side window partially obscured by crates.",
            choices: [
                {
                    id: 'front_entrance',
                    label: 'Front Entrance',
                    description: 'Talk your way past the guard (Deception/Persuasion)',
                    icon: '🗣️',
                    requires: null,
                    leadsTo: 'front_entrance_challenge'
                },
                {
                    id: 'side_window',
                    label: 'Side Window',
                    description: 'Climb through the window (Stealth/Acrobatics)',
                    icon: '🪟',
                    requires: null,
                    leadsTo: 'window_challenge'
                },
                {
                    id: 'create_distraction',
                    label: 'Create Distraction',
                    description: 'Draw the guard away (Performance/Deception)',
                    icon: '🎭',
                    requires: { anyClass: ['bard', 'sorcerer'] },
                    leadsTo: 'distraction_challenge'
                }
            ]
        },
        
        // Scene 3a: Front Entrance Challenge
        {
            id: 'front_entrance_challenge',
            type: 'CHALLENGE_INDIVIDUAL',
            title: 'Convincing the Guard',
            narration: "A bored guard eyes you suspiciously. 'Archives are closed. Come back tomorrow.'",
            challenge: {
                type: 'SKILL_CHECK',
                skill: 'deception',
                dc: 12,
                alternatives: [
                    { skill: 'persuasion', dc: 14 },
                    { feature: 'bardic_inspiration', dc: 10 }
                ]
            },
            outcomes: {
                success: {
                    description: "The guard shrugs and steps aside. 'Fine, make it quick.'",
                    successPoints: 1,
                    meterEffect: 0,
                    nextScene: 'inside_archives'
                },
                failure: {
                    description: "The guard narrows his eyes. 'Actually, wait here. I'm calling my supervisor.'",
                    successPoints: 0,
                    meterEffect: { add: 2 },
                    nextScene: 'inside_archives'
                }
            }
        },
        
        // Scene 3b: Window Challenge
        {
            id: 'window_challenge',
            type: 'CHALLENGE_INDIVIDUAL',
            title: 'Silent Entry',
            narration: "The window is small but accessible. The crates provide cover, but one wrong move could send them clattering.",
            challenge: {
                type: 'SKILL_CHECK',
                skill: 'stealth',
                dc: 11,
                alternatives: [
                    { skill: 'acrobatics', dc: 13 },
                    { feature: 'cunning_action', dc: 8 }
                ]
            },
            outcomes: {
                success: {
                    description: "You slip through like a shadow. No one noticed a thing.",
                    successPoints: 2,
                    meterEffect: 0,
                    triggerBanter: 'stealth_success',
                    nextScene: 'inside_archives'
                },
                failure: {
                    description: "A crate tips, thudding against the wall. Inside, someone calls out 'What was that?'",
                    successPoints: 0,
                    meterEffect: { add: 3 },
                    nextScene: 'inside_archives'
                }
            }
        },
        
        // Scene 3c: Distraction Challenge
        {
            id: 'distraction_challenge',
            type: 'JOINT_EFFORT',
            title: 'The Diversion',
            narration: "One of you needs to draw the guard's attention while another slips inside.",
            participantCount: 2,
            roles: ['Distractor', 'Infiltrator'],
            jointCheck: {
                primary: {
                    skill: 'performance',
                    dc: 12,
                    role: 'Distractor'
                },
                secondary: {
                    skill: 'stealth',
                    dc: 10,
                    role: 'Infiltrator'
                },
                outcomes: {
                    bothSucceed: {
                        description: "A masterful distraction! The guard is completely engrossed while your partner vanishes inside.",
                        successPoints: 2,
                        meterEffect: 0,
                        triggerBanter: true,
                        nextScene: 'inside_archives'
                    },
                    primaryOnly: {
                        description: "Great performance, but the infiltration was a bit clumsy. Still, you're in.",
                        successPoints: 1,
                        meterEffect: { add: 1 },
                        nextScene: 'inside_archives'
                    },
                    secondaryOnly: {
                        description: "The distraction flopped, but quick thinking got you inside anyway.",
                        successPoints: 1,
                        meterEffect: { add: 2 },
                        nextScene: 'inside_archives'
                    },
                    bothFail: {
                        description: "A disaster. The guard is suspicious and following you inside.",
                        successPoints: 0,
                        meterEffect: { add: 4 },
                        nextScene: 'inside_archives'
                    }
                }
            }
        },
        
        // Scene 4: Inside Archives
        {
            id: 'inside_archives',
            type: 'CHALLENGE_GROUP',
            title: 'Searching the Archives',
            narration: "Rows of shelves stretch into darkness. The documents could be anywhere. Work quickly - every moment increases the risk of discovery.",
            challenge: {
                type: 'GROUP_CUMULATIVE',
                skill: 'investigation',
                cumulativeDC: 35,
                timeLimit: 3,
                alternatives: [
                    { skill: 'perception', dc: 'same' },
                    { skill: 'history', bonus: 2 }
                ]
            },
            outcomes: {
                success: {
                    description: "Found them! Trade manifests detailing House Baenre's merchant contacts.",
                    successPoints: 2,
                    meterEffect: 0,
                    nextScene: 'documents_found'
                },
                failure: {
                    description: "The search takes too long. You find the documents, but hear footsteps approaching.",
                    successPoints: 1,
                    meterEffect: { add: 2 },
                    nextScene: 'documents_found'
                }
            }
        },
        
        // Scene 5: Documents Found - Banter
        {
            id: 'documents_found',
            type: 'BANTER',
            title: 'A Moment\'s Respite',
            narration: "With documents in hand, you catch your breath. A moment of calm before the escape.",
            banterTrigger: 'infiltration_success',
            nextScene: 'escape_choice'
        },
        
        // Scene 6: Escape Choice
        {
            id: 'escape_choice',
            type: 'CHOICE_BRANCH',
            title: 'The Escape',
            narration: "Documents secured. Now to get out. The front seems clear, but you notice a cellar door that might lead to the sewers.",
            choices: [
                {
                    id: 'front_exit',
                    label: 'Walk Out Front',
                    description: 'Act natural and leave through the front (Deception)',
                    icon: '🚪',
                    leadsTo: 'front_exit_challenge'
                },
                {
                    id: 'cellar_escape',
                    label: 'Cellar Exit',
                    description: 'Escape through the sewers (Survival/Constitution)',
                    icon: '🕳️',
                    leadsTo: 'cellar_challenge'
                }
            ]
        },
        
        // Scene 7a: Front Exit
        {
            id: 'front_exit_challenge',
            type: 'CHALLENGE_INDIVIDUAL',
            title: 'Casual Exit',
            narration: "You straighten your clothes and head for the door. Just act like you belong here.",
            challenge: {
                type: 'SKILL_CHECK',
                skill: 'deception',
                dc: 13
            },
            outcomes: {
                success: {
                    description: "You stroll out without a second glance. Perfect.",
                    successPoints: 1,
                    meterEffect: 0,
                    nextScene: 'resolution'
                },
                failure: {
                    description: "'Hey! Those documents!' A guard spots the papers under your arm.",
                    successPoints: 0,
                    meterEffect: { add: 3 },
                    nextScene: 'resolution'
                }
            }
        },
        
        // Scene 7b: Cellar Escape
        {
            id: 'cellar_challenge',
            type: 'CHALLENGE_GROUP',
            title: 'Through the Sewers',
            narration: "The cellar leads to old tunnels. Dark, damp, and disorienting - but no guards down here.",
            challenge: {
                type: 'GROUP_THRESHOLD',
                skill: 'survival',
                dc: 11,
                requiredSuccesses: 2,
                alternatives: [
                    { save: 'constitution', dc: 10 }
                ]
            },
            outcomes: {
                success: {
                    description: "You emerge in an alley several blocks away. Clean getaway.",
                    successPoints: 2,
                    meterEffect: 0,
                    nextScene: 'resolution'
                },
                failure: {
                    description: "Lost in the dark, you eventually find your way out - but you're late to the rendezvous.",
                    successPoints: 0,
                    meterEffect: { add: 1 },
                    nextScene: 'resolution'
                }
            }
        },
        
        // Scene 8: Resolution
        {
            id: 'resolution',
            type: 'RESOLUTION',
            title: 'The Handmaiden\'s Assessment',
            speaker: {
                name: 'Handmaiden Vexris',
                portrait: 'xilraen_handmaiden'
            },
            dialogueByOutcome: {
                great: [
                    "Impressive. Not a whisper of your presence. The Matron will be pleased.",
                    "These documents are exactly what we needed. House Baenre's network is exposed.",
                    "You have proven yourselves useful. Further... opportunities may arise."
                ],
                good: [
                    "The mission is complete. Some... noise, but acceptable for newcomers.",
                    "The documents will serve our purposes. You have potential.",
                    "Return when called. There may be more work for those willing to learn."
                ],
                poor: [
                    "You retrieved the documents. Barely. Your methods leave much to be desired.",
                    "The information is useful, though your approach nearly cost us more than we gained.",
                    "Consider this a warning. House Xil'raen does not tolerate repeated failures."
                ]
            }
        }
    ],
    
    rewards: {
        great: {
            gold: { base: 75, perSuccess: 8 },
            standing: { amount: 12 },
            tokens: 2,
            items: ['uncommon_consumable']
        },
        good: {
            gold: { base: 50, perSuccess: 5 },
            standing: { amount: 8 },
            tokens: 1,
            items: ['common_consumable']
        },
        poor: {
            gold: { base: 30 },
            standing: { amount: 3 },
            tokens: 0,
            items: []
        }
    }
};

// ═══════════════════════════════════════════════════════════════════════════════
// REGISTER ALL QUESTS
// ═══════════════════════════════════════════════════════════════════════════════

registerQuest(SHADOWS_WHISPER);

// Export individual quests for direct import if needed
export const Quests = {
    SHADOWS_WHISPER
};

export default {
    getQuest,
    getQuestsByFaction,
    getQuestsByTier,
    getAvailableQuests,
    getAllQuests,
    registerQuest,
    Quests
};
