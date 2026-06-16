// Tooltip data for keywords and tags in character info modal

// General keyword tooltips (explain gameplay mechanics)
export const KEYWORD_TOOLTIPS = {
    'Spellcaster': 'This character can cast magical spells, providing versatile options in combat and exploration. They have access to various spell effects like damage, healing, and utility.',
    'Level': 'Character level determines overall power, hit points, and ability progression. Higher levels grant access to stronger features and spells.',
    'Expertise': 'Double proficiency bonus for this skill, making the character exceptionally skilled in this area.',

    // Common D&D Features
    'Rage': 'Enter a battle fury to deal extra damage and resist physical harm. Powerful but limited uses.',
    'Sneak Attack': 'Deal extra damage when you have advantage or an ally is nearby. Rogues excel at precision strikes.',
    'Extra Attack': 'Attack twice when you take the Attack action, significantly increasing damage output.',
    'Action Surge': 'Take an additional action on your turn. Tactical flexibility at critical moments.',
    'Spellcasting': 'Access to magical spells from a specific class spell list.',
    'Wild Shape': 'Transform into beasts for combat or utility. Druids become versatile shapeshifters.',
    'Channel Divinity': 'Invoke divine power for special effects. Varies by deity and domain.',
    'Divine Smite': 'Expend spell slots to deal extra radiant damage on weapon hits.',
    'Bardic Inspiration': 'Grant allies bonus dice to their rolls. Support through magical encouragement.',
    'Cunning Action': 'Use bonus action to Dash, Disengage, or Hide. Exceptional mobility and stealth.',
    'Ki': 'Spend ki points for special martial arts techniques and supernatural abilities.',
    'Metamagic': 'Modify spell effects by spending sorcery points. Customize magic on the fly.',
    'Eldritch Invocations': 'Magical abilities granted by your patron. Warlock-specific customizations.',
    'Fighting Style': 'Specialized combat technique that enhances specific weapon use.',
    'Spellstrike': 'Combine weapon attacks with spell delivery for devastating combos.',
};

// Character-specific skill proficiency tooltips
// These explain WHY a character has certain skills based on their lore
export const CHARACTER_SKILL_TOOLTIPS = {
    'thorin-ironfaith': {
        'insight': 'Reads people like omens, understanding motivations through his divine perspective as a temple healer.',
        'religion': 'Deep knowledge of divine traditions and sacred rites from years of service to Moradin.',
        'medicine': 'Skilled at stabilizing and treating wounds from tending to the injured at his temple.',
        'history': 'Knows ancient temple lore and dwarven religious traditions passed down through generations.',
    },
    'elara-moonwhisper': {
        'arcana': 'Mastery of magical theory from decades studying at the Arcaneum. She knows the underlying principles of all spellcraft.',
        'history': 'Research into ancient civilizations and lost magical empires. Academic expertise in arcane history.',
        'investigation': 'Methodical researcher trained to analyze clues and piece together mysteries from fragmentary evidence.',
        'insight': 'Years of academic politics taught her to read intentions and detect deception among rival scholars.',
        'perception': 'Keen observer trained to notice details that others miss, essential for reading ancient texts and spotting magical anomalies.',
    },
    'sylvaris-greenleaf': {
        'nature': 'Intimate knowledge of plants, animals, and natural phenomena from years as a circle guardian.',
        'survival': 'Expert at tracking, foraging, and wilderness navigation. Can thrive in any natural environment.',
        'perception': 'Heightened awareness from protecting his grove, noticing subtle changes in the environment.',
        'medicine': 'Knows herbal remedies and natural healing techniques learned from druidic traditions.',
        'athletics': 'Physically capable from years of outdoor life, climbing cliffs, swimming rivers, and traversing wilderness.',
    },
    'lila-tealeaf': {
        'sleight of hand': 'Master pickpocket and lockpick from years of high-stakes thievery across the Sword Coast.',
        'sleightofhand': 'Master pickpocket and lockpick from years of high-stakes thievery across the Sword Coast.',
        'stealth': 'Legendary ability to move unseen and unheard, essential for impossible heists.',
        'acrobatics': 'Agile infiltrator skilled at climbing, jumping, and escaping through narrow spaces.',
        'deception': 'Forged identities and credentials to gain access to vaults. Expert liar and con artist.',
        'investigation': 'Cases security systems, finds weaknesses, and plans escapes with meticulous detail.',
        'perception': 'Always watching for guards, traps, and opportunities. Situational awareness kept her alive through countless heists.',
    },
    'zaris-darkstride': {
        'acrobatics': 'Trained in monastery to perform incredible aerial maneuvers and maintain perfect balance.',
        'stealth': 'Moves silently despite heavy training, a skill cultivated by his monastery teachings.',
        'insight': 'Monk training taught him to read opponents through subtle body language and breathing patterns.',
        'athletics': 'Exceptional physical conditioning from rigorous martial arts training and meditation practices.',
        'sleight of hand': 'Precise hand movements from martial forms translate to nimble fingers and quick reflexes.',
        'sleightofhand': 'Precise hand movements from martial forms translate to nimble fingers and quick reflexes.',
        'perception': 'Monk awareness training makes him alert to every sight, sound, and movement around him.',
    },
    'fizwick-sparklefingers': {
        'performance': 'Theatrical illusionist who treats every spell as part of a grand show. Natural entertainer.',
        'deception': 'Uses illusions and misdirection to fool audiences and enemies alike. Reality is negotiable.',
        'arcana': 'Deep understanding of illusion magic theory, specializing in sensory manipulation.',
        'sleight of hand': 'Stage magician tricks translated to real magic. Can palm objects while casting spells.',
        'sleightofhand': 'Stage magician tricks translated to real magic. Can palm objects while casting spells.',
        'acrobatics': 'Showman\'s flair includes tumbles, flips, and dramatic flourishes that dazzle and distract.',
        'investigation': 'Observes how audiences react to determine what tricks will work best. Studies environments for staging opportunities.',
    },
    'kaelen-shadowwalker': {
        'survival': 'Expert tracker who has hunted bounties across wilderness and cities for years.',
        'perception': 'Notices hidden threats and reads environments for danger. Never caught off-guard.',
        'stealth': 'Stalks prey silently, essential for bounty hunting and ambushes.',
        'nature': 'Understands animal behavior and terrain to track quarry through any environment.',
        'investigation': 'Gathers information about targets, follows leads, and pieces together their movements.',
        'insight': 'Bounty hunter experience taught him to predict targets\' next moves and read desperate lies.',
    },
    'garrok-the-breaker': {
        'athletics': 'Undefeated gladiator champion with incredible strength and physical prowess.',
        'intimidation': 'Seventeen victories made him legendary. His reputation and presence terrify opponents.',
        'survival': 'Learned to endure harsh conditions and push through pain during gladiatorial training.',
        'perception': 'Arena combat taught him to read opponents and anticipate their moves.',
        'acrobatics': 'Despite his size, Garrok moves with surprising agility, dodging and repositioning in combat.',
        'performance': 'Seventeen arena victories taught him how to work the crowd and make every fight a spectacle.',
    },
    'vorjurn-lightningcaller': {
        'persuasion': 'Noble training in diplomacy and rhetoric. Accustomed to commanding respect through words.',
        'arcana': 'Studied draconic bloodmagic and ancestral lightning techniques in his family library.',
        'history': 'Educated in clan histories, noble lineages, and ancient draconic lore.',
        'insight': 'Court politics required reading intentions and detecting plots among rivals.',
        'intimidation': 'Noble bearing and draconic heritage make him naturally imposing when he wishes to be.',
    },
    'darius-steelheart': {
        'athletics': 'Battle-hardened soldier capable of fighting in heavy armor for extended periods.',
        'intimidation': 'Commands respect through martial bearing and reputation from Dragonspear.',
        'survival': 'Military campaigns taught him to endure harsh conditions and lead troops through adversity.',
        'perception': 'Tactical awareness from battlefield experience, constantly scanning for threats.',
    },
    'seraphina-lightbringer': {
        'religion': 'Devoted paladin with deep knowledge of sacred texts and divine doctrine.',
        'insight': 'Judges moral character and detects evil intentions through divine intuition.',
        'persuasion': 'Inspires others through faith and conviction. Natural leader blessed by celestial heritage.',
        'intimidation': 'Radiates divine authority that makes evildoers cower. Aasimar presence is overwhelming.',
        'athletics': 'Paladin training in martial combat and endurance. Fights effectively in heavy plate armor.',
    },
};

// Helper function to get character ID from hero object
export function getCharacterSkillTooltipKey(heroName) {
    return heroName.toLowerCase().replace(/\s+/g, '-');
}
