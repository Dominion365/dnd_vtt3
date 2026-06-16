/**
 * ReputationConsequences.js — Automatic events triggered at reputation/standing thresholds
 * 
 * When faction standing or reputation meters cross specific thresholds,
 * automatic story consequences fire.
 */

/**
 * Faction standing thresholds — things that happen when standing reaches certain values.
 * Positive = ally, Negative = hostile
 */
export const STANDING_CONSEQUENCES = {
    merchants: [
        {
            threshold: 3, direction: 'above', id: 'merchants_ally',
            title: '🤝 Merchant Alliance',
            description: 'The Merchant Consortium considers you an honored ally. You receive a 10% discount at all consortium-controlled vendors and access to exclusive trade routes.',
            effects: { shopDiscount: 0.10, lore: 'Access to restricted trade manifests' },
            oneTime: true
        },
        {
            threshold: -3, direction: 'below', id: 'merchants_hostile',
            title: '⚠️ Trade Embargo',
            description: 'The Merchant Consortium has blacklisted you. All consortium merchants refuse to deal with you until your standing improves.',
            effects: { merchantBan: true },
            oneTime: true
        },
    ],
    nobles: [
        {
            threshold: 3, direction: 'above', id: 'nobles_patron',
            title: '👑 Noble Patronage',
            description: 'A powerful noble house has taken you under their wing. You may attend exclusive gatherings and gain political intelligence.',
            effects: { lore: 'Invitation to the Grand Council sessions' },
            oneTime: true
        },
        {
            threshold: -3, direction: 'below', id: 'nobles_assassins',
            title: '🗡️ Noble Assassins',
            description: 'The noble houses have put a bounty on your heads. Hired assassins stalk the streets. Be careful when traveling alone.',
            effects: { encounterModifier: 'assassins', stabilityChange: -1 },
            oneTime: true
        },
    ],
    temple: [
        {
            threshold: 3, direction: 'above', id: 'temple_blessed',
            title: '✨ Temple Blessing',
            description: 'The Temple Concordance has blessed your mission. Once per day, you may receive free healing at any temple shrine.',
            effects: { freeHealing: true },
            oneTime: true
        },
        {
            threshold: -3, direction: 'below', id: 'temple_cursed',
            title: '😈 Temple Condemnation',
            description: 'The Concordance has declared you heretics. Temple services are denied, and the faithful avoid you.',
            effects: { templeBan: true, reputation: { religiousFavor: -2 } },
            oneTime: true
        },
    ],
    underworld: [
        {
            threshold: 3, direction: 'above', id: 'underworld_trusted',
            title: '🕷️ Veiled Market Access',
            description: 'The Veiled Market trusts you. Black market items and smuggling routes are now available.',
            effects: { blackMarketAccess: true, lore: 'Map of smuggling tunnels beneath Calimport' },
            oneTime: true
        },
        {
            threshold: -3, direction: 'below', id: 'underworld_hunted',
            title: '🎯 Criminal Bounty',
            description: 'The Veiled Market has put a price on your heads. Thieves and thugs target you in every district.',
            effects: { encounterModifier: 'thugs', reputation: { streetRep: -2 } },
            oneTime: true
        },
    ],
    archive: [
        {
            threshold: 3, direction: 'above', id: 'archive_scholar',
            title: '📚 Scholar\'s Access',
            description: 'The Archive grants you full access to the restricted library. Ancient knowledge and magical research become available.',
            effects: { libraryAccess: true, lore: 'Full access to Netherese research archives' },
            oneTime: true
        },
        {
            threshold: -3, direction: 'below', id: 'archive_banned',
            title: '📕 Knowledge Denied',
            description: 'The Archive has sealed its doors to you. Research activities in the Old City are no longer available.',
            effects: { researchBan: true },
            oneTime: true
        },
    ],
    iron_serpents: [
        {
            threshold: 3, direction: 'above', id: 'serpents_soldiers',
            title: '⚔️ Iron Serpent Soldiers',
            description: 'The Iron Serpents offer you a squad of soldiers as bodyguards. Your movement through dangerous districts is now safer.',
            effects: { bodyguards: true, encounterModifier: 'protected' },
            oneTime: true
        },
        {
            threshold: -3, direction: 'below', id: 'serpents_war',
            title: '🔥 Iron Serpent Raid',
            description: 'The Iron Serpents launch a raid against your known locations. Stability drops as street fighting erupts.',
            effects: { stabilityChange: -2, encounterModifier: 'serpent_patrols' },
            oneTime: true
        },
    ],
};

/**
 * Reputation meter consequences — events at specific reputation values.
 */
export const REPUTATION_CONSEQUENCES = [
    {
        meter: 'underworldAttention', threshold: 8, direction: 'above', id: 'attention_too_high',
        title: '🕵️ Under Surveillance',
        description: 'Your underworld activities have drawn too much attention. An agent of the Pasha is now watching your every move.',
        effects: { surveillanceActive: true, reputation: { nobleSuspicion: 2 } },
        oneTime: true
    },
    {
        meter: 'nobleSuspicion', threshold: 8, direction: 'above', id: 'suspicion_arrest',
        title: '⚖️ Arrest Warrant',
        description: 'The noble houses have issued an arrest warrant. You must be cautious in Noble Heights and the Temple Quarter.',
        effects: { arrestWarrant: true, districtBan: ['noble_heights'] },
        oneTime: true
    },
    {
        meter: 'streetRep', threshold: 8, direction: 'above', id: 'street_legend',
        title: '🌟 Street Legend',
        description: 'Your reputation on the streets is legendary. Common folk actively help you, providing tips and safe houses.',
        effects: { safeHouses: true, encounterModifier: 'friendly' },
        oneTime: true
    },
    {
        meter: 'religiousFavor', threshold: 8, direction: 'above', id: 'divine_favor',
        title: '🕯️ Divine Favor',
        description: 'The gods smile upon you. You feel a divine presence guiding your path, granting advantage on one skill check per day.',
        effects: { divineFavor: true },
        oneTime: true
    },
];

/**
 * Check for standing consequences that should fire.
 * Returns an array of consequences to trigger.
 */
export function checkStandingConsequences(factionStandings, alreadyTriggered = []) {
    const toTrigger = [];

    for (const [factionId, consequences] of Object.entries(STANDING_CONSEQUENCES)) {
        const standing = factionStandings[factionId] || 0;

        for (const consequence of consequences) {
            if (alreadyTriggered.includes(consequence.id)) continue;

            if (consequence.direction === 'above' && standing >= consequence.threshold) {
                toTrigger.push({ ...consequence, factionId });
            } else if (consequence.direction === 'below' && standing <= consequence.threshold) {
                toTrigger.push({ ...consequence, factionId });
            }
        }
    }

    return toTrigger;
}

/**
 * Check for reputation consequences that should fire.
 */
export function checkReputationConsequences(reputationMeters, alreadyTriggered = []) {
    const toTrigger = [];

    for (const consequence of REPUTATION_CONSEQUENCES) {
        if (alreadyTriggered.includes(consequence.id)) continue;

        const value = reputationMeters[consequence.meter] || 0;

        if (consequence.direction === 'above' && value >= consequence.threshold) {
            toTrigger.push(consequence);
        } else if (consequence.direction === 'below' && value <= consequence.threshold) {
            toTrigger.push(consequence);
        }
    }

    return toTrigger;
}
