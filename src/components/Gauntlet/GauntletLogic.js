// Phase 2: Crowd Favor & Secret Goals Logic

export const CROWD_THRESHOLDS = {
    INTERESTED: 20,
    WATCHING: 40,
    APPLAUDING: 60,
    ROARING: 80,
    FRENZIED: 100
};

export const GAUNTLET_GOALS = {
    BENIGN: [
        { id: 'goal_crit', text: "Score a critical hit", type: 'combat', trigger: 'crit' },
        { id: 'goal_dash', text: "Dash three times", type: 'movement', trigger: 'dash', count: 3 },
        { id: 'goal_corners', text: "Visit every corner of the arena", type: 'movement', trigger: 'position' },
        { id: 'goal_concentration', text: "Maintain a Concentration spell", type: 'spell', trigger: 'concentration' },
        { id: 'goal_kill_one', text: "Deal the killing blow on exactly 1 enemy", type: 'combat', trigger: 'kill', exactCount: 1 },
        { id: 'goal_heal', text: "Heal an ally for at least 1 HP", type: 'spell', trigger: 'heal' },
        { id: 'goal_dodge', text: "Use the Dodge action", type: 'action', trigger: 'dodge' },
        { id: 'goal_shove', text: "Successfully shove an enemy", type: 'combat', trigger: 'shove' },
        { id: 'goal_help', text: "Use the Help action to assist an ally", type: 'action', trigger: 'help' },
        { id: 'goal_prone', text: "Knock an enemy Prone", type: 'combat', trigger: 'prone' }
    ],
    CHAOTIC: [
        { id: 'goal_dmg_ally', text: "Deal damage to an ally (accidentally or otherwise)", type: 'combat', trigger: 'damage_ally' },
        { id: 'goal_skip', text: "Skip an entire turn (do nothing)", type: 'action', trigger: 'skip_turn' },
        { id: 'goal_unarmed', text: "Use only unarmed attacks this wave", type: 'combat', trigger: 'unarmed_only' },
        { id: 'goal_no_range', text: "Avoid using ranged attacks this entire fight", type: 'combat', trigger: 'no_ranged' },
        { id: 'goal_steal_kill', text: "Deal the killing blow on an enemy an ally reduced to < 5HP", type: 'combat', trigger: 'kill_steal' },
        { id: 'goal_insult', text: "Use a Vicious Mockery or similar insult spell", type: 'spell', trigger: 'insult' },
        { id: 'goal_loot', text: "Spend a turn searching a body (Interaction)", type: 'action', trigger: 'loot' },
        { id: 'goal_coward', text: "End your turn at least 60ft away from all enemies", type: 'movement', trigger: 'coward' }
    ]
};

// Export alias for backwards compatibility
export const SECRET_GOALS = GAUNTLET_GOALS;

export const SPONSORS = [
    {
        id: 'house_xalyth',
        name: 'House Xalyth',
        specialty: 'Poisons & Dark Magic',
        effect: {
            name: 'Xalyth\'s Blessing',
            description: 'Attacks deal +1d4 Poison damage. CON saves -1.',
            modifiers: { damageBonus: '1d4', damageType: 'poison', save: { con: -1 } }
        }
    },
    {
        id: 'house_viorna',
        name: 'House Viorna',
        specialty: 'Shadow Arts',
        effect: {
            name: 'Viorna\'s Shroud',
            description: 'Movement Speed +10ft. AC -1.',
            modifiers: { speed: 10, ac: -1 }
        }
    },
    {
        id: 'house_kelryn',
        name: 'House Kel\'Ryn',
        specialty: 'Gladiatorial Combat',
        effect: {
            name: 'Kel\'Ryn\'s Strength',
            description: '+2 to Attack Rolls. Cannot cast spells (Silence).',
            modifiers: { attackBonus: 2, silence: true }
        }
    },
    {
        id: 'lolth_priestesses',
        name: 'Priestesses of Lolth',
        specialty: 'Divine Chaos',
        effect: {
            name: 'Lolth\'s Favor',
            description: 'Regenerate 2 HP start of turn. Disadvantage on Wisdom Saves.',
            modifiers: { regen: 2, saveDisadvantage: 'wis' }
        }
    }
];

// Helper to pick a random goal
export const getRandomGoal = () => {
    const all = [...GAUNTLET_GOALS.BENIGN, ...GAUNTLET_GOALS.CHAOTIC];
    return all[Math.floor(Math.random() * all.length)];
};

export const checkGauntletGoal = (goal, eventData, currentProgress = 0) => {
    // This function returns { completed: boolean, progress: number }
    if (!goal) return { completed: false, progress: currentProgress };

    switch (goal.trigger) {
        case 'crit':
            if (eventData.type === 'attack_roll' && eventData.isCrit) return { completed: true, progress: 1 };
            break;
        case 'dash':
            if (eventData.type === 'action' && eventData.action === 'DASH') {
                const newProgress = currentProgress + 1;
                return { completed: newProgress >= (goal.count || 1), progress: newProgress };
            }
            break;
        case 'damage_ally':
            if (eventData.type === 'damage' && eventData.targetIsAlly) return { completed: true, progress: 1 };
            break;
        case 'kill':
            if (eventData.type === 'kill') {
                 const newProgress = currentProgress + 1;
                 // For "exactly 1", we only know at end of combat, but for now lets mark true if > 0
                 // The logic for "exactly X" usually implies failing if > X.
                 // We'll simplify to "Get a Kill" for MVP or handle failure externally.
                 return { completed: true, progress: newProgress };
            }
            break;
        case 'skip_turn':
             if (eventData.type === 'turn_end' && eventData.actionsTaken === 0) return { completed: true, progress: 1 };
             break;
        case 'heal':
             if (eventData.type === 'heal' && eventData.amount > 0) return { completed: true, progress: 1 };
             break;
        case 'dodge':
             if (eventData.type === 'action' && eventData.action === 'DODGE') return { completed: true, progress: 1 };
             break;
        case 'help':
             if (eventData.type === 'action' && eventData.action === 'HELP') return { completed: true, progress: 1 };
             break;
        // Simple stubs for others - detection logic would need to be deeper in GameContext
        default:
            break;
    }
    return { completed: false, progress: currentProgress };
};
