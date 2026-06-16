/**
 * FactionQuests.js — Quest chain data for all 6 Calimport factions
 * 
 * 6 factions × 3 tiers = 18 quests. Each tier unlocks at a minimum faction standing.
 * Quests have 2-3 objectives, narrative, and rewards.
 */

export const FACTION_QUESTS = {
    merchants: [
        {
            id: 'merchants_t1',
            tier: 1,
            requiredStanding: 0,
            title: 'Protect the Caravan',
            icon: '🐪',
            briefing: 'A valuable spice caravan from Memnon has been targeted by bandits on the road to Calimport. The Merchant Consortium needs escorts to ensure the cargo arrives safely.',
            objectives: [
                { id: 'scout_route', label: 'Scout the caravan route for ambush points', skill: 'Survival', dc: 13 },
                { id: 'escort_caravan', label: 'Escort the caravan through the badlands', skill: 'Athletics', dc: 14 },
                { id: 'negotiate_toll', label: 'Negotiate past a bandit toll checkpoint', skill: 'Persuasion', dc: 15 },
            ],
            rewards: { gold: 150, factionStanding: { merchants: 1 }, reputation: { merchantTrust: 2 } },
            failurePenalty: { factionStanding: { merchants: -1 }, gold: -50 },
        },
        {
            id: 'merchants_t2',
            tier: 2,
            requiredStanding: 1,
            title: 'Break the Trade Embargo',
            icon: '🚢',
            briefing: 'The Noble Houses have enacted an illegal embargo on harbor imports. The Consortium needs agents to smuggle key supplies past the blockade and expose the embargo to the public.',
            objectives: [
                { id: 'forge_manifest', label: 'Forge shipping manifests to disguise the cargo', skill: 'Deception', dc: 15 },
                { id: 'bribe_inspector', label: 'Bribe or evade the harbor inspector', skill: 'Persuasion', dc: 16 },
                { id: 'expose_embargo', label: 'Leak evidence of the illegal embargo to the public', skill: 'Investigation', dc: 14 },
            ],
            rewards: { gold: 300, factionStanding: { merchants: 1, nobles: -1 }, reputation: { merchantTrust: 3 }, stabilityChange: -1 },
            failurePenalty: { factionStanding: { merchants: -1 }, reputation: { nobleSuspicion: 2 } },
        },
        {
            id: 'merchants_t3',
            tier: 3,
            requiredStanding: 2,
            title: 'Hostile Takeover of the Bazaar',
            icon: '🏛️',
            briefing: 'The Consortium is ready to make its power play. By acquiring the controlling deeds to the Golden Bazaar\'s prime stalls, they can lock out the Underworld\'s fence operations and establish total mercantile dominance.',
            objectives: [
                { id: 'acquire_deeds', label: 'Acquire majority ownership deeds through legal grey areas', skill: 'Persuasion', dc: 17 },
                { id: 'intimidate_holdouts', label: 'Convince holdout vendors to sell', skill: 'Intimidation', dc: 16 },
            ],
            rewards: { gold: 500, factionStanding: { merchants: 2, underworld: -2 }, reputation: { merchantTrust: 4 }, stabilityChange: -2, special: 'Bazaar under Merchant control' },
            failurePenalty: { factionStanding: { merchants: -2 }, reputation: { underworldAttention: 3 } },
        },
    ],
    nobles: [
        {
            id: 'nobles_t1',
            tier: 1,
            requiredStanding: 0,
            title: 'Deliver a Sealed Message',
            icon: '📜',
            briefing: 'A minor noble house needs a discrete courier to deliver a politically sensitive letter to an ally in Noble Heights. The message must arrive unopened and unintercepted.',
            objectives: [
                { id: 'avoid_spies', label: 'Navigate the city avoiding faction spies', skill: 'Stealth', dc: 13 },
                { id: 'deliver_letter', label: 'Deliver the letter to the correct recipient', skill: 'Insight', dc: 12 },
            ],
            rewards: { gold: 100, factionStanding: { nobles: 1 }, reputation: { nobleSuspicion: -1 } },
            failurePenalty: { factionStanding: { nobles: -1 } },
        },
        {
            id: 'nobles_t2',
            tier: 2,
            requiredStanding: 1,
            title: 'Discredit a Rival House',
            icon: '🎭',
            briefing: 'House Valmoran seeks to weaken House Dareth by exposing their secret dealings with the Underworld. Gather evidence and present it at the next council session.',
            objectives: [
                { id: 'gather_evidence', label: 'Infiltrate House Dareth\'s records', skill: 'Stealth', dc: 16 },
                { id: 'verify_documents', label: 'Verify the authenticity of the evidence', skill: 'Investigation', dc: 15 },
                { id: 'present_council', label: 'Present evidence at the noble council', skill: 'Performance', dc: 16 },
            ],
            rewards: { gold: 250, factionStanding: { nobles: 1, underworld: -1 }, reputation: { nobleSuspicion: -2 } },
            failurePenalty: { factionStanding: { nobles: -1 }, reputation: { nobleSuspicion: 3 } },
        },
        {
            id: 'nobles_t3',
            tier: 3,
            requiredStanding: 2,
            title: 'Install a Puppet Pasha',
            icon: '👑',
            briefing: 'The noble houses are ready for their masterstroke: placing a malleable figurehead on the Pasha\'s throne. This requires neutralizing the current Pasha\'s bodyguard and forging documents of succession.',
            objectives: [
                { id: 'forge_succession', label: 'Forge legal succession documents', skill: 'Deception', dc: 18 },
                { id: 'win_guard_captain', label: 'Turn the palace guard captain', skill: 'Persuasion', dc: 17 },
            ],
            rewards: { gold: 500, factionStanding: { nobles: 2 }, reputation: { nobleSuspicion: -3 }, stabilityChange: -3, special: 'Noble puppet Pasha installed' },
            failurePenalty: { factionStanding: { nobles: -2 }, stabilityChange: -1 },
        },
    ],
    temple: [
        {
            id: 'temple_t1',
            tier: 1,
            requiredStanding: 0,
            title: 'Cleanse the Corrupted Shrine',
            icon: '🕯️',
            briefing: 'A minor shrine in the Old City has been desecrated by unknown agents. The Temple Concordance asks the faithful to cleanse the site and identify the perpetrators.',
            objectives: [
                { id: 'investigate_shrine', label: 'Investigate the desecration for clues', skill: 'Investigation', dc: 13 },
                { id: 'perform_ritual', label: 'Perform the cleansing ritual', skill: 'Religion', dc: 14 },
            ],
            rewards: { gold: 80, factionStanding: { temple: 1 }, reputation: { religiousFavor: 2 } },
            failurePenalty: { factionStanding: { temple: -1 } },
        },
        {
            id: 'temple_t2',
            tier: 2,
            requiredStanding: 1,
            title: 'Root Out Heresy',
            icon: '⚖️',
            briefing: 'A heretical cult has been spreading blasphemous teachings in the Bazaar district. The Concordance needs agents to infiltrate the cult, identify its leaders, and dismantle it.',
            objectives: [
                { id: 'infiltrate_cult', label: 'Infiltrate the heretical gatherings', skill: 'Deception', dc: 15 },
                { id: 'identify_leader', label: 'Identify the cult leader', skill: 'Insight', dc: 15 },
                { id: 'arrest_heretics', label: 'Lead temple guards to arrest the heretics', skill: 'Persuasion', dc: 14 },
            ],
            rewards: { gold: 200, factionStanding: { temple: 1, underworld: -1 }, reputation: { religiousFavor: 3 } },
            failurePenalty: { factionStanding: { temple: -1 }, reputation: { underworldAttention: 2 } },
        },
        {
            id: 'temple_t3',
            tier: 3,
            requiredStanding: 2,
            title: 'Sanctify the City',
            icon: '☀️',
            briefing: 'The Temple Concordance is ready to declare Calimport a holy city, establishing religious courts and banning arcane commerce. This requires a series of public proclamations and the blessing of the Grand Temple.',
            objectives: [
                { id: 'sacred_procession', label: 'Lead a sacred procession through all districts', skill: 'Performance', dc: 17 },
                { id: 'divine_mandate', label: 'Present the divine mandate to the Pasha', skill: 'Religion', dc: 18 },
            ],
            rewards: { gold: 400, factionStanding: { temple: 2, archive: -1 }, reputation: { religiousFavor: 5 }, stabilityChange: -2, special: 'Calimport declared Holy City' },
            failurePenalty: { factionStanding: { temple: -2 }, stabilityChange: -1 },
        },
    ],
    underworld: [
        {
            id: 'underworld_t1',
            tier: 1,
            requiredStanding: 0,
            title: 'Smuggle the Package',
            icon: '📦',
            briefing: 'The Veiled Market needs a package delivered to a contact in the Harbor district without drawing attention from the guards. Don\'t ask what\'s inside.',
            objectives: [
                { id: 'pick_up', label: 'Pick up the package from the dead drop', skill: 'Perception', dc: 12 },
                { id: 'evade_patrols', label: 'Navigate past guard patrols', skill: 'Stealth', dc: 14 },
            ],
            rewards: { gold: 120, factionStanding: { underworld: 1 }, reputation: { underworldAttention: 1, streetRep: 1 } },
            failurePenalty: { factionStanding: { underworld: -1 }, reputation: { underworldAttention: 2 } },
        },
        {
            id: 'underworld_t2',
            tier: 2,
            requiredStanding: 1,
            title: 'Blackmail a Noble',
            icon: '🕵️',
            briefing: 'The Veiled Market has obtained compromising information about Lord Valmoran\'s secret debts. Use this leverage to extract concessions for the underworld\'s operations.',
            objectives: [
                { id: 'verify_intel', label: 'Verify the blackmail material is authentic', skill: 'Investigation', dc: 15 },
                { id: 'make_approach', label: 'Approach the noble with the evidence', skill: 'Intimidation', dc: 16 },
                { id: 'extract_concession', label: 'Negotiate the terms of silence', skill: 'Persuasion', dc: 15 },
            ],
            rewards: { gold: 350, factionStanding: { underworld: 1, nobles: -1 }, reputation: { streetRep: 2 } },
            failurePenalty: { factionStanding: { underworld: -1 }, reputation: { nobleSuspicion: 3 } },
        },
        {
            id: 'underworld_t3',
            tier: 3,
            requiredStanding: 2,
            title: 'Take Over the Docks',
            icon: '⚓',
            briefing: 'It\'s time for the Veiled Market to seize control of the harbor\'s smuggling operations. Eliminate the Merchant Consortium\'s dock bosses and install your own people.',
            objectives: [
                { id: 'eliminate_bosses', label: 'Remove the Consortium\'s dock enforcers', skill: 'Athletics', dc: 17 },
                { id: 'install_operatives', label: 'Place Veiled Market operatives in key positions', skill: 'Deception', dc: 16 },
            ],
            rewards: { gold: 500, factionStanding: { underworld: 2, merchants: -2 }, reputation: { streetRep: 4, underworldAttention: 2 }, stabilityChange: -2, special: 'Docks under Underworld control' },
            failurePenalty: { factionStanding: { underworld: -2 }, reputation: { underworldAttention: 3 } },
        },
    ],
    archive: [
        {
            id: 'archive_t1',
            tier: 1,
            requiredStanding: 0,
            title: 'Retrieve the Lost Text',
            icon: '📕',
            briefing: 'A crucial historical text about Calimport\'s founding has been stolen from the Archive. It was last seen in the Old City\'s underground market.',
            objectives: [
                { id: 'trace_manuscript', label: 'Trace the manuscript to its current holder', skill: 'Investigation', dc: 13 },
                { id: 'acquire_text', label: 'Acquire the text through negotiation or stealth', skill: 'Persuasion', dc: 14 },
            ],
            rewards: { gold: 100, factionStanding: { archive: 1 }, reputation: { streetRep: 1 } },
            failurePenalty: { factionStanding: { archive: -1 } },
        },
        {
            id: 'archive_t2',
            tier: 2,
            requiredStanding: 1,
            title: 'Decode the Star Map',
            icon: '🌟',
            briefing: 'The Archive has uncovered fragments of an ancient Netherese star map. Decoding it requires visiting the old observatory in the ruins beneath Noble Heights and cross-referencing with records from the Temple Quarter.',
            objectives: [
                { id: 'access_observatory', label: 'Gain access to the hidden observatory', skill: 'History', dc: 15 },
                { id: 'decode_star_chart', label: 'Decode the celestial patterns', skill: 'Arcana', dc: 16 },
                { id: 'cross_reference', label: 'Cross-reference with temple astronomical records', skill: 'Investigation', dc: 15 },
            ],
            rewards: { gold: 250, factionStanding: { archive: 1, temple: -1 }, reputation: { streetRep: 2 }, special: 'Ancient location revealed' },
            failurePenalty: { factionStanding: { archive: -1 } },
        },
        {
            id: 'archive_t3',
            tier: 3,
            requiredStanding: 2,
            title: 'Seal the Netherese Vault',
            icon: '🔮',
            briefing: 'The decoded star map reveals a Netherese vault beneath the Old City containing dangerous artifacts. The Archive must seal it before the Iron Serpents or the Temple discover its location.',
            objectives: [
                { id: 'navigate_vault', label: 'Navigate the trapped corridors of the vault', skill: 'Perception', dc: 17 },
                { id: 'seal_ward', label: 'Activate the sealing wards using Netherese rituals', skill: 'Arcana', dc: 18 },
            ],
            rewards: { gold: 500, factionStanding: { archive: 2 }, reputation: { streetRep: 3 }, special: 'Netherese artifact recovered' },
            failurePenalty: { factionStanding: { archive: -2 }, stabilityChange: -2 },
        },
    ],
    iron_serpents: [
        {
            id: 'iron_serpents_t1',
            tier: 1,
            requiredStanding: 0,
            title: 'Sabotage a Supply Line',
            icon: '🔥',
            briefing: 'The Iron Serpents demand a show of alliance: sabotage a Merchant Consortium supply depot that\'s been arming the city guard against their forces.',
            objectives: [
                { id: 'scout_depot', label: 'Locate and scout the supply depot', skill: 'Stealth', dc: 13 },
                { id: 'sabotage_supplies', label: 'Sabotage the weapons and armor cache', skill: 'Sleight of Hand', dc: 14 },
            ],
            rewards: { gold: 130, factionStanding: { iron_serpents: 1, merchants: -1 }, reputation: { streetRep: 1 } },
            failurePenalty: { factionStanding: { iron_serpents: -1 } },
        },
        {
            id: 'iron_serpents_t2',
            tier: 2,
            requiredStanding: 1,
            title: 'Free Prisoners of War',
            icon: '⛓️',
            briefing: 'Several Iron Serpent officers are being held in the Noble Heights dungeon. Break them out before they\'re executed at dawn.',
            objectives: [
                { id: 'acquire_keys', label: 'Acquire dungeon keys from a corrupt guard', skill: 'Persuasion', dc: 16 },
                { id: 'breach_dungeon', label: 'Breach the dungeon defenses', skill: 'Athletics', dc: 16 },
                { id: 'escape_route', label: 'Lead the prisoners through the escape route', skill: 'Survival', dc: 15 },
            ],
            rewards: { gold: 300, factionStanding: { iron_serpents: 1, nobles: -1 }, reputation: { streetRep: 2 }, stabilityChange: -1 },
            failurePenalty: { factionStanding: { iron_serpents: -1 }, reputation: { nobleSuspicion: 2 } },
        },
        {
            id: 'iron_serpents_t3',
            tier: 3,
            requiredStanding: 2,
            title: 'Assassinate the Warlord',
            icon: '💀',
            briefing: 'The greatest threat to a reformed Iron Serpents is their own rogue warlord, Commander Kazik the Butcher. He must be eliminated before he can launch a devastating attack on the Harbor.',
            objectives: [
                { id: 'locate_warlord', label: 'Track the warlord to his hidden camp', skill: 'Survival', dc: 17 },
                { id: 'eliminate_target', label: 'Confront and eliminate Commander Kazik', skill: 'Athletics', dc: 18 },
            ],
            rewards: { gold: 500, factionStanding: { iron_serpents: 2 }, reputation: { streetRep: 4 }, stabilityChange: 2, special: 'Iron Serpents reformed' },
            failurePenalty: { factionStanding: { iron_serpents: -2 }, stabilityChange: -3 },
        },
    ],
};

/**
 * Get available quests for a faction based on current standing and completed quests.
 */
export function getAvailableQuests(factionId, standing, completedQuests, activeQuests) {
    const chain = FACTION_QUESTS[factionId] || [];
    const completed = (completedQuests || []).filter(cq => cq.factionId === factionId).map(cq => cq.questId);
    const active = activeQuests?.[factionId];

    return chain.map(quest => {
        const isCompleted = completed.includes(quest.id);
        const isActive = active?.questId === quest.id;
        const isUnlocked = (standing || 0) >= quest.requiredStanding;
        // Check if previous tier is completed
        const prevTier = chain.find(q => q.tier === quest.tier - 1);
        const prevCompleted = !prevTier || completed.includes(prevTier.id);

        return {
            ...quest,
            status: isCompleted ? 'completed' : isActive ? 'active' : (isUnlocked && prevCompleted) ? 'available' : 'locked',
        };
    });
}
