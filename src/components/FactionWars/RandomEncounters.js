/**
 * RandomEncounters.js — Random encounter tables per district
 * 
 * When a character moves to a new district, there's a chance (30%) 
 * of triggering a random encounter. Encounters vary by district theme.
 */

// Base encounter chance (30%)
export const ENCOUNTER_CHANCE = 0.30;

/**
 * Random encounters organized by district.
 * Each has: id, title, description, type (combat/social/discovery/merchant), 
 * skill check option, and consequences.
 */
export const DISTRICT_ENCOUNTERS = {
    harbor: [
        {
            id: 'harbor_pickpocket', title: 'Quick Fingers', icon: '🤚', type: 'social',
            description: 'A street urchin bumps into you — your coin pouch feels lighter.',
            skill: 'Perception', dc: 13,
            successText: 'You catch the thief\'s hand and intimidate them into returning your gold — plus a little extra.',
            failText: 'You notice too late. 10 gold pieces gone.',
            successRewards: { gold: 15, reputation: { streetRep: 1 } },
            failConsequences: { gold: -10 }
        },
        {
            id: 'harbor_smuggler', title: 'Dockside Offer', icon: '📦', type: 'merchant',
            description: 'A hooded figure offers you contraband goods at a steep discount. Interested?',
            skill: 'Insight', dc: 14,
            successText: 'The goods are real. You acquire rare supplies at a bargain.',
            failText: 'The goods are fake. You\'ve been swindled out of 20 gold.',
            successRewards: { gold: -15, item: { name: 'Smuggled Goods', type: 'wondrous', weight: 2, value: 50 } },
            failConsequences: { gold: -20, reputation: { underworldAttention: 1 } }
        },
        {
            id: 'harbor_brawl', title: 'Dockworker Brawl', icon: '👊', type: 'combat',
            description: 'Two rival dock crews are fighting. You\'re caught in the middle.',
            skill: 'Athletics', dc: 13,
            successText: 'You break up the fight and earn respect from both crews.',
            failText: 'You catch a stray fist. Your dignity takes a hit.',
            successRewards: { reputation: { streetRep: 1, merchantTrust: 1 } },
            failConsequences: { reputation: { streetRep: -1 } }
        },
        {
            id: 'harbor_rumor', title: 'Sailor\'s Tale', icon: '🗣️', type: 'discovery',
            description: 'An old sailor beckons you over, whispering about treasure hidden under the old lighthouse.',
            skill: 'Persuasion', dc: 12,
            successText: 'The old salt shares a genuine lead.',
            failText: 'Just a drunkard\'s ramblings. Nothing useful.',
            successRewards: { lore: 'An old treasure map scrawled on parchment', reputation: { streetRep: 1 } },
            failConsequences: {}
        },
    ],
    bazaar: [
        {
            id: 'bazaar_con_artist', title: 'The Shell Game', icon: '🎰', type: 'social',
            description: 'A fast-talking con artist beckons — "Come, friend! Three cups, one ball. Easy gold!"',
            skill: 'Sleight of Hand', dc: 15,
            successText: 'You out-cheat the cheater and walk away richer.',
            failText: 'The crowd laughs as your gold disappears with the con artist.',
            successRewards: { gold: 25 },
            failConsequences: { gold: -15 }
        },
        {
            id: 'bazaar_exotic_merchant', title: 'Exotic Wares', icon: '🏺', type: 'merchant',
            description: 'A traveling merchant from Kara-Tur displays wares you\'ve never seen before.',
            skill: 'History', dc: 14,
            successText: 'You recognize the true value and pick up a rare item for cheap.',
            failText: 'You overpay for what turns out to be ordinary goods.',
            successRewards: { gold: -10, item: { name: 'Kara-Turan Incense', type: 'wondrous', weight: 0.5, value: 40 } },
            failConsequences: { gold: -25 }
        },
        {
            id: 'bazaar_protest', title: 'Market Protest', icon: '📢', type: 'social',
            description: 'Angry merchants are protesting the latest tariffs imposed by the nobles.',
            skill: 'Persuasion', dc: 14,
            successText: 'You calm the crowd with reason and gain the merchants\' appreciation.',
            failText: 'The crowd turns hostile. Guards are called.',
            successRewards: { reputation: { merchantTrust: 2 }, factionStanding: { merchants: 1 } },
            failConsequences: { reputation: { nobleSuspicion: 1 } }
        },
    ],
    temple_quarter: [
        {
            id: 'temple_pilgrim', title: 'Lost Pilgrim', icon: '🙏', type: 'social',
            description: 'A foreign pilgrim is lost and desperate, seeking the Grand Temple.',
            skill: 'Religion', dc: 12,
            successText: 'You guide them safely and receive a blessing.',
            failText: 'You send them the wrong way. How embarrassing.',
            successRewards: { reputation: { religiousFavor: 2 } },
            failConsequences: { reputation: { religiousFavor: -1 } }
        },
        {
            id: 'temple_prophecy', title: 'Street Prophet', icon: '🔮', type: 'discovery',
            description: 'A wild-eyed prophet grabs your arm: "The stars speak of you! The serpent coils beneath the golden veil!"',
            skill: 'Insight', dc: 14,
            successText: 'Hidden within the ramblings, you decode a genuine warning about coming danger.',
            failText: 'Just the ravings of a madman... right?',
            successRewards: { lore: 'A cryptic prophecy about the Iron Serpents\' next move' },
            failConsequences: {}
        },
        {
            id: 'temple_offering', title: 'Temple Donation', icon: '💎', type: 'social',
            description: 'A priestess asks for a donation to rebuild a damaged shrine. 25 gold would cover it.',
            skill: null, dc: null,
            successText: 'Your generosity is noted by the Concordance.',
            failText: 'You decline. The priestess frowns.',
            successRewards: { gold: -25, reputation: { religiousFavor: 3 }, factionStanding: { temple: 1 } },
            failConsequences: { reputation: { religiousFavor: -1 } }
        },
    ],
    noble_heights: [
        {
            id: 'noble_gossip', title: 'Noble Gossip', icon: '👂', type: 'discovery',
            description: 'You overhear two nobles discussing a secret meeting about the succession.',
            skill: 'Stealth', dc: 15,
            successText: 'You remain hidden and learn valuable intelligence.',
            failText: 'They notice you eavesdropping. "Guards!"',
            successRewards: { lore: 'House Dareth is planning to challenge the Pasha\'s legitimacy', reputation: { nobleSuspicion: 1 } },
            failConsequences: { reputation: { nobleSuspicion: 2 } }
        },
        {
            id: 'noble_duel', title: 'Honor Duel Challenge', icon: '⚔️', type: 'combat',
            description: 'A young noble insults your heritage and challenges you to a duel of honor.',
            skill: 'Athletics', dc: 15,
            successText: 'You defeat the noble cleanly. Their family takes notice with respect.',
            failText: 'You lose the duel. The noble mocks you publicly.',
            successRewards: { reputation: { nobleSuspicion: -2, streetRep: 1 }, factionStanding: { nobles: 1 } },
            failConsequences: { reputation: { nobleSuspicion: 1 } }
        },
    ],
    old_city: [
        {
            id: 'old_city_ghost', title: 'Restless Spirit', icon: '👻', type: 'discovery',
            description: 'In the crumbling ruins, you feel a cold presence. A ghostly figure points to a hidden passage.',
            skill: 'Arcana', dc: 14,
            successText: 'You follow the spirit and discover a hidden cache of ancient relics.',
            failText: 'The spirit vanishes before you can follow. The passage is lost.',
            successRewards: { gold: 30, lore: 'An ancient passage beneath the Old City' },
            failConsequences: {}
        },
        {
            id: 'old_city_cultist', title: 'Cloaked Figures', icon: '🕯️', type: 'combat',
            description: 'Three cloaked figures emerge from the shadows, demanding you hand over your valuables.',
            skill: 'Intimidation', dc: 14,
            successText: 'Your fierce demeanor sends them fleeing. They drop something interesting.',
            failText: 'They take 15 gold before disappearing into the tunnels.',
            successRewards: { gold: 10, reputation: { streetRep: 1 }, item: { name: 'Cult Medallion', type: 'wondrous', weight: 0.1, value: 25 } },
            failConsequences: { gold: -15 }
        },
        {
            id: 'old_city_beggar', title: 'The Knowing Beggar', icon: '🧓', type: 'social',
            description: 'A blind beggar says: "Spare a coin, and I\'ll spare you a secret. The walls have ears, friend."',
            skill: 'Persuasion', dc: 11,
            successText: 'For 5 gold, the beggar reveals useful information about the district\'s hidden passages.',
            failText: 'The beggar just takes your coin and says nothing useful.',
            successRewards: { gold: -5, lore: 'Secret passage connecting Old City to the Harbor tunnels', reputation: { streetRep: 1 } },
            failConsequences: { gold: -5 }
        },
    ],
};

/**
 * Roll for a random encounter when entering a district.
 * @returns {object|null} An encounter object, or null if no encounter
 */
export function rollForEncounter(districtId) {
    if (Math.random() > ENCOUNTER_CHANCE) return null;

    const encounters = DISTRICT_ENCOUNTERS[districtId];
    if (!encounters || encounters.length === 0) return null;

    const randomIndex = Math.floor(Math.random() * encounters.length);
    return encounters[randomIndex];
}
