// Banter Lines Database
// Categories: CRIT, MISS, KILL, FRIENDLY_FIRE, HEAL, LOW_HP, VICTORY

const BANTER_DB = {
    GENERIC: {
        CRIT: ["Take that!", "BOOM!", "Precision strike!", "Too easy!"],
        MISS: ["Curse my luck!", "Stand still!", "I meant to do that...", "Slippery target!"],
        KILL: ["Another one bites the dust!", "Stay down!", "Next!", "For glory!"],
        FRIENDLY_FIRE: ["Watch it!", "I'm on your side!", "Hey! Careful!", "Traitor!"],
        HEAL: ["Thanks!", "Much better.", "I owe you one.", "Back in the fight!"],
        LOW_HP: ["I need help!", "I'm fading...", "Cover me!", "This looks bad..."],
        VICTORY: ["We did it!", "Is that all?", "Victory is ours!", "Drinks on me!"]
    },
    FIGHTER: {
        CRIT: ["My blade sings!", "Feel steel!", "Tactical superiority!"],
        KILL: ["Combat resolved.", "Target neutralized.", "Strength prevails!"],
        LOW_HP: ["I can do this all day...", "Just a scratch...", "Hold the line!"]
    },
    ROGUE: {
        CRIT: ["Never saw me coming.", "Right between the ribs!", "Messy."],
        MISS: ["Just testing your reflexes.", "Shadows played tricks.", "Calculated miss."],
        KILL: ["Clean kill.", "Silence falls.", "Nothing personal."],
        FRIENDLY_FIRE: ["Ouch! Watch the merchandise!", "Hey, I'm squishy!"]
    },
    CLERIC: {
        CRIT: ["Divine judgment!", "The gods strike!", "Repent!"],
        HEAL: ["The gods provide.", "Be whole again.", "Light mend you."],
        LOW_HP: ["My faith is tested...", "Gods protect me...", "I require aid!"]
    },
    WIZARD: {
        CRIT: ["Calculated perfectly.", "Arcane devastation!", "Variables aligned."],
        MISS: ["Miscalculation...", "Aetheric interference!", "I need to recalibrate."],
        KILL: ["Disintegrated.", "Fascinating result.", "Magic is power."],
        FRIENDLY_FIRE: ["Do not interrupt my concentration!", "Mind the area of effect!"]
    },
    BARBARIAN: {
        CRIT: ["SMASH!", "CRUSH THEM!", "RAAAAAH!"],
        MISS: ["STOP MOVING!", "COWARD!", "FIGHT ME!"],
        KILL: ["PUNY!", "BROKEN!", "MORE!"],
        LOW_HP: ["GOOD PAIN!", "IS THAT ALL?", "I'M STILL STANDING!"]
    },
    BARD: {
        CRIT: ["A performance for the ages!", "Encore!", "Did you see that?!"],
        MISS: ["Tough crowd...", "Just building tension.", "Improvised move!"],
        KILL: ["And scene!", "Tragic ending.", "That's a wrap!"],
        HEAL: ["A soothing melody.", "Feel the rhythm.", "Back on beat."]
    }
};

/**
 * Get a random banter line based on category and character class
 * @param {string} category - Event category (CRIT, MISS, etc.)
 * @param {string} characterClass - Character class (e.g., 'Fighter')
 * @returns {string} - Banter text
 */
export const getBanterLine = (category, characterClass) => {
    // Normalize class
    let cleanClass = 'GENERIC';
    if (characterClass) {
        const upperClass = characterClass.toUpperCase();
        // Simple partial match
        if (upperClass.includes('FIGHTER')) cleanClass = 'FIGHTER';
        else if (upperClass.includes('ROGUE')) cleanClass = 'ROGUE';
        else if (upperClass.includes('CLERIC')) cleanClass = 'CLERIC';
        else if (upperClass.includes('WIZARD') || upperClass.includes('SORCERER')) cleanClass = 'WIZARD';
        else if (upperClass.includes('BARBARIAN')) cleanClass = 'BARBARIAN';
        else if (upperClass.includes('BARD')) cleanClass = 'BARD';
    }

    // Get pool
    let pool = BANTER_DB[cleanClass]?.[category] || [];

    // Fallback to generic if class pool empty or small chance
    if (pool.length === 0 || Math.random() > 0.7) {
        pool = BANTER_DB.GENERIC[category] || ["..."];
    }

    return pool[Math.floor(Math.random() * pool.length)];
};
