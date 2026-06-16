/**
 * PartyEfforts.js — Cooperative multi-character missions for Faction Wars
 * 
 * 16 missions total: 8 always available, 8 unlockable via prerequisites.
 * Each mission has multiple phases with skill checks, delegation, and consequences.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// PREREQUISITE CHECKER
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Check if a mission's prerequisites are met.
 * @param {Object} mission 
 * @param {Object} gameState - factionWars state
 * @returns {{ met: boolean, reasons: string[] }}
 */
export function checkPrerequisites(mission, gameState) {
    if (!mission.prerequisites) return { met: true, reasons: [] };
    const reasons = [];
    const p = mission.prerequisites;

    if (p.eventRequired) {
        for (const eid of p.eventRequired) {
            if (!(gameState.tendayEventHistory || []).includes(eid) &&
                !(gameState.eventHistory || []).some(e => e.id === eid)) {
                reasons.push(`Requires event: ${eid.replace(/_/g, ' ')}`);
            }
        }
    }
    if (p.researchRequired) {
        for (const [districtId, count] of Object.entries(p.researchRequired)) {
            const current = (gameState.researchProgress || {})[districtId] || 0;
            if (current < count) {
                reasons.push(`Research ${districtId.replace(/_/g, ' ')}: ${current}/${count}`);
            }
        }
    }
    if (p.factionStanding) {
        for (const [fid, min] of Object.entries(p.factionStanding)) {
            const current = (gameState.factionStandings || {})[fid] || 0;
            if (current < min) {
                reasons.push(`${fid} standing: ${current}/${min}`);
            }
        }
    }
    if (p.reputationRequired) {
        for (const [meter, min] of Object.entries(p.reputationRequired)) {
            const current = (gameState.reputation || {})[meter] || 0;
            if (current < min) {
                reasons.push(`${meter.replace(/([A-Z])/g, ' $1')}: ${current}/${min}`);
            }
        }
    }
    return { met: reasons.length === 0, reasons };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CORE MISSIONS (Always Available)
// ═══════════════════════════════════════════════════════════════════════════════

export const CORE_MISSIONS = [
    {
        id: 'gilded_vault_heist',
        title: 'The Gilded Vault Heist',
        icon: '🏴',
        type: 'Heist',
        actionCost: 3,
        minPlayers: 2,
        maxPlayers: 4,
        districtId: 'noble_heights',
        briefing: 'The Noble Houses store their most precious treasures in the Gilded Vault beneath Noble Heights. A former vault guard has shared the rotation schedule. With the right team, you could pull off the biggest heist Calimport has seen in a decade.',
        debriefSuccess: 'The vault lies empty behind you. Chests of gold, gemstones, and noble heirlooms fill your bags. The Noble Houses will be furious — but first, they have to figure out it was you.',
        debriefFailure: 'The heist went sideways. While you escaped, the take was minimal and the nobles are on high alert. Still, the attempt itself sent a message.',
        successRewards: { factionChanges: { nobles: -2 }, gold: 500, stabilityChange: -1 },
        failureRewards: { factionChanges: { nobles: -1 }, stabilityChange: -1 },
        phases: [
            {
                phaseTitle: 'Scout the Vault',
                narrative: 'The Gilded Vault is protected by magical wards and rotating guard patrols. Someone needs to map the patrol routes and identify the ward triggers without being noticed.',
                requiredRole: 'Scout / Observer',
                skill: 'Perception',
                dc: 14,
                alternateSkill: 'Investigation',
                alternateDc: 15,
                successNarrative: 'You map every patrol route and identify three ward trigger points. The plan is coming together.',
                failureNarrative: 'You miss a hidden patrol route. The guards will be tighter than expected.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Infiltrate the Perimeter',
                narrative: 'The outer wall has one weakness: a service tunnel used by servants. But the tunnel is locked, trapped, and monitored. Getting in clean requires finesse.',
                requiredRole: 'Infiltrator',
                skill: 'Stealth',
                dc: 15,
                alternateSkill: 'Sleight of Hand',
                alternateDc: 16,
                successNarrative: 'You slip through the tunnel like a ghost. The guards see nothing.',
                failureNarrative: 'A noise alerts a guard. You hide in time but the patrols double.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Crack the Vault',
                narrative: 'The vault door is protected by both a mechanical lock and an arcane seal. Bypassing both simultaneously requires extraordinary skill — or brute magical force.',
                requiredRole: 'Lockpick / Spellcaster',
                skill: 'Sleight of Hand',
                dc: 16,
                alternateSkill: 'Arcana',
                alternateDc: 17,
                successNarrative: 'The vault door swings open silently. Mountains of gold glitter in the torchlight.',
                failureNarrative: 'The lock triggers a silent alarm. You have minutes before reinforcements arrive.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'The Escape',
                narrative: 'Load the take and get out before the guards close in. Every second counts — and someone is pounding on the vault room door.',
                requiredRole: 'The Muscle / Driver',
                skill: 'Athletics',
                dc: 14,
                alternateSkill: 'Acrobatics',
                alternateDc: 15,
                successNarrative: 'You escape through the servants\' passage and vanish into the night, laden with treasure.',
                failureNarrative: 'You escape but drop half the loot. Still, you got away clean.',
                failureEscalation: false,
            },
        ],
    },
    {
        id: 'spice_king_murder',
        title: 'Who Killed the Spice King?',
        icon: '🔍',
        type: 'Whodunit',
        actionCost: 2,
        minPlayers: 2,
        maxPlayers: 4,
        districtId: 'bazaar',
        briefing: 'Rashim al-Hazar, the Spice King of the Bazaar, was found dead in his warehouse — surrounded by his most valuable inventory, untouched. No signs of forced entry. Zareen hinted that the answer lies in his ledger, but three suspects all had motive.',
        debriefSuccess: 'The murderer is exposed, the evidence irrefutable. The Merchant Consortium thanks you for bringing justice. The secrets you uncovered along the way could prove... useful.',
        debriefFailure: 'Your investigation muddied the waters more than it cleared them. The murder remains unsolved, but at least you learned something.',
        successRewards: { factionChanges: { merchants: 2 }, reputationChanges: { merchantTrust: 1, streetRep: 1 } },
        failureRewards: { reputationChanges: { streetRep: 1 } },
        phases: [
            {
                phaseTitle: 'Interview the Witnesses',
                narrative: 'Three witnesses saw different things that night: the warehouse guard, a street urchin, and Rashim\'s business rival. Each has a reason to lie.',
                requiredRole: 'Interrogator',
                skill: 'Insight',
                dc: 13,
                alternateSkill: 'Intimidation',
                alternateDc: 14,
                successNarrative: 'You catch the guard in a contradiction and the urchin reveals a valuable detail: someone left through the roof.',
                failureNarrative: 'They all stick to rehearsed stories. Something is off, but you can\'t crack them yet.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Examine the Body & Scene',
                narrative: 'The body was moved too quickly — but Talif preserved some evidence. Careful examination might reveal the murder method and narrow the suspects.',
                requiredRole: 'Forensic Examiner',
                skill: 'Medicine',
                dc: 14,
                alternateSkill: 'Investigation',
                alternateDc: 13,
                successNarrative: 'Contact poison on the spice jars — only someone who knew Rashim\'s habits would know which jar he always tested first.',
                failureNarrative: 'The evidence is degraded. You determine poison, but not the specific type.',
                failureEscalation: false,
            },
            {
                phaseTitle: 'Confront the Suspect',
                narrative: 'One suspect stands out. Confronting them requires either charm to lure a confession or deception to bluff one out. Wrong approach and they bolt.',
                requiredRole: 'Face / Negotiator',
                skill: 'Persuasion',
                dc: 15,
                alternateSkill: 'Deception',
                alternateDc: 14,
                successNarrative: '"Fine! Yes, it was me! He was going to ruin everything!" The confession spills out.',
                failureNarrative: 'They deny everything and lawyer up. You\'ll need harder evidence.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Present the Case',
                narrative: 'Before the Merchant Consortium tribunal, you must present your evidence convincingly. A weak case lets the killer walk.',
                requiredRole: 'Presenter',
                skill: 'Performance',
                dc: 13,
                alternateSkill: 'Persuasion',
                alternateDc: 14,
                successNarrative: 'The tribunal delivers a guilty verdict. Justice is served.',
                failureNarrative: 'The verdict is "insufficient evidence." The killer walks — for now.',
                failureEscalation: false,
            },
        ],
    },
    {
        id: 'crimson_ledger',
        title: 'The Crimson Ledger',
        icon: '🕵️',
        type: 'Spy Mission',
        actionCost: 3,
        minPlayers: 2,
        maxPlayers: 3,
        districtId: 'bazaar',
        briefing: 'Nura\'s Crimson Ledger contains the names and debts of every underworld player in Calimport. Getting it would give you leverage over half the criminal enterprises in the city. But Nura\'s headquarters is a fortress of paranoia.',
        debriefSuccess: 'The Crimson Ledger is in your hands. Names, debts, secrets — everything. The underworld doesn\'t know yet. When they do, this ledger is your trump card.',
        debriefFailure: 'You gathered fragments of intel but the Ledger itself remained out of reach. At least Nura doesn\'t know you tried — probably.',
        successRewards: { factionChanges: { underworld: -1 }, reputationChanges: { underworldAttention: 2 }, specialReward: 'reroll_token' },
        failureRewards: { reputationChanges: { underworldAttention: 1 } },
        phases: [
            {
                phaseTitle: 'Establish Cover',
                narrative: 'You need a reason to be in Nura\'s territory without suspicion. A fake identity, a convincing cover story, and the right outfit.',
                requiredRole: 'Master of Disguise',
                skill: 'Deception',
                dc: 15,
                alternateSkill: 'Performance',
                alternateDc: 14,
                successNarrative: 'Your cover is airtight. Nura\'s people accept you without a second glance.',
                failureNarrative: 'Your cover is thin. You feel eyes following you.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Plant the Listener',
                narrative: 'A magical listening device must be planted in Nura\'s meeting room. The room is swept for magic every evening — you have one window.',
                requiredRole: 'Infiltrator',
                skill: 'Stealth',
                dc: 16,
                alternateSkill: 'Arcana',
                alternateDc: 17,
                successNarrative: 'The listener is placed inside a mundane candle holder. It goes undetected.',
                failureNarrative: 'The device is found during the evening sweep. Nura\'s guard doubles.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Steal the Ledger',
                narrative: 'The Ledger is in Nura\'s personal safe. While she meets with clients, you have five minutes to crack the safe and replace the Ledger with a forgery.',
                requiredRole: 'Thief',
                skill: 'Sleight of Hand',
                dc: 17,
                alternateSkill: 'Investigation',
                alternateDc: 16,
                successNarrative: 'The safe opens. The Ledger is thick with names and numbers. The forgery takes its place.',
                failureNarrative: 'The safe\'s secondary trap triggers a noise. You grab what pages you can.',
                failureEscalation: false,
            },
        ],
    },
    {
        id: 'fire_on_serpent',
        title: 'Fire on the Serpent',
        icon: '💥',
        type: 'Sabotage',
        actionCost: 4,
        minPlayers: 3,
        maxPlayers: 4,
        districtId: 'harbor',
        briefing: 'The Iron Serpent galleon sits in harbor, bristling with weapons that could level half of Calimport. A coalition of resistance fighters needs your help in a daring operation: plant explosive charges on the ship and destroy its arsenal before Krell can use it.',
        debriefSuccess: 'The galleon erupts in flame! The sky above the harbor glows orange as the Iron Serpent\'s arsenal is destroyed. Krell has lost his trump card.',
        debriefFailure: 'The charges detonated early or were discovered. Damage was minimal, but the message was sent: the Iron Serpent is not invincible.',
        successRewards: { factionChanges: { iron_serpents: -3, merchants: 1 }, stabilityChange: -1, weatherOverride: 'galleon_burning' },
        failureRewards: { factionChanges: { iron_serpents: -1 }, stabilityChange: -2 },
        phases: [
            {
                phaseTitle: 'Gather Explosives',
                narrative: 'Alchemist fire, black powder, and fuse cord — the ingredients for ship-killing charges. The bazaar has what you need, but buying it discreetly is the challenge.',
                requiredRole: 'Procurer',
                skill: 'Persuasion',
                dc: 14,
                alternateSkill: 'Deception',
                alternateDc: 13,
                successNarrative: 'You acquire military-grade charges from a sympathetic alchemist. No questions asked.',
                failureNarrative: 'You get civilian-grade materials. They\'ll work, but the blast will be smaller.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Infiltrate the Galleon',
                narrative: 'During the midnight watch change, there\'s a 90-second gap in patrols. You need to get aboard, get below decks, and reach the magazine.',
                requiredRole: 'Shadow Operative',
                skill: 'Stealth',
                dc: 16,
                alternateSkill: 'Athletics',
                alternateDc: 17,
                successNarrative: 'You slip aboard during the watch change. The deck is empty. Below you go.',
                failureNarrative: 'A sailor spots movement. You hide but time is ticking.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Plant the Charges',
                narrative: 'The magazine is packed with powder kegs and iron shot. Place the charges where they\'ll cause maximum damage — and set the fuses for exactly three minutes.',
                requiredRole: 'Demolitions Expert',
                skill: 'Sleight of Hand',
                dc: 15,
                alternateSkill: 'Arcana',
                alternateDc: 16,
                successNarrative: 'Charges set. Fuses lit. Three minutes. Go.',
                failureNarrative: 'One fuse is shorter than planned. You have less time than you thought.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Escape the Blast',
                narrative: 'Run. Swim. Climb. Whatever it takes — the ship is about to become the biggest firework Calimport has ever seen.',
                requiredRole: 'The Survivor',
                skill: 'Athletics',
                dc: 14,
                alternateSkill: 'Acrobatics',
                alternateDc: 15,
                successNarrative: 'You dive into the harbor moments before the sky turns to fire. The shockwave pushes you under, but you surface alive.',
                failureNarrative: 'The blast catches you. Burns and bruises, but you crawl to shore alive. Barely.',
                failureEscalation: false,
            },
        ],
    },
    {
        id: 'masked_ball',
        title: 'The Masked Ball',
        icon: '🎭',
        type: 'Social Infiltration',
        actionCost: 2,
        minPlayers: 2,
        maxPlayers: 4,
        districtId: 'noble_heights',
        briefing: 'The Noble Houses are hosting the annual Masked Ball — the most exclusive social event in Calimport. Behind the silk masks and champagne, deals are made and secrets are traded. If you can get in, the intel would be invaluable.',
        debriefSuccess: 'The ball was a masterful performance. You danced with nobles, charmed merchants, and overheard plans that could reshape the city. And nobody suspects a thing.',
        debriefFailure: 'You blended in well enough to learn a few things, but the high table conversations remained out of reach.',
        successRewards: { factionChanges: { nobles: 1 }, reputationChanges: { nobleSuspicion: -1 }, specialReward: 'learn_correct_choice' },
        failureRewards: { reputationChanges: { nobleSuspicion: 1 } },
        phases: [
            {
                phaseTitle: 'Acquire Invitations',
                narrative: 'Invitations are hand-delivered and magically sealed. You need to forge one, steal one, or charm one out of a guest who wasn\'t planning to attend.',
                requiredRole: 'Social Engineer',
                skill: 'Persuasion',
                dc: 14,
                alternateSkill: 'Forgery (Sleight of Hand)',
                alternateDc: 16,
                successNarrative: 'You secure invitations. The magical seals pass inspection. You\'re in.',
                failureNarrative: 'Your invitation raises an eyebrow, but the doorman lets you through.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Blend In',
                narrative: 'The ballroom glitters with Calimport\'s elite. You need to drink, dance, and small-talk your way to the inner circle without drawing suspicion.',
                requiredRole: 'Socialite',
                skill: 'Performance',
                dc: 13,
                alternateSkill: 'Deception',
                alternateDc: 14,
                successNarrative: 'You\'re the life of the party. A countess asks for a second dance. A trade prince pours you wine.',
                failureNarrative: 'You stumble through a toast. People are polite, but the inner circle remains closed.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Extract Intelligence',
                narrative: 'Near the balcony, noble leaders huddle in quiet conversation about military alliances and trade routes. Listening without being caught requires precision.',
                requiredRole: 'Listener',
                skill: 'Perception',
                dc: 15,
                alternateSkill: 'Insight',
                alternateDc: 14,
                successNarrative: 'You catch every word: troop movements, trade embargoes, and a shocking betrayal being planned.',
                failureNarrative: 'You catch fragments. Enough to be useful, but not the full picture.',
                failureEscalation: false,
            },
            {
                phaseTitle: 'Graceful Exit',
                narrative: 'Time to leave before anyone connects the dots. A dramatic exit would draw attention — you need to vanish like morning mist.',
                requiredRole: 'Ghost',
                skill: 'Stealth',
                dc: 12,
                alternateSkill: 'Performance',
                alternateDc: 13,
                successNarrative: 'You slip out during the fireworks. Nobody remembers your face — only your charm.',
                failureNarrative: 'A guard notes your departure. They\'ll remember your mask.',
                failureEscalation: false,
            },
        ],
    },
    {
        id: 'undercity_relics',
        title: 'Relics of the Undercity',
        icon: '⚔️',
        type: 'Dungeon Crawl',
        actionCost: 3,
        minPlayers: 2,
        maxPlayers: 4,
        districtId: 'old_city',
        briefing: 'Rasha the Archivist has located an ancient Netherese vault deep beneath the Old City. Inside: artifacts of tremendous power, sealed by wards that require both brawn and brains to overcome. But the vault has guardians that predate the city itself.',
        debriefSuccess: 'The Netherese vault yields its treasure — a genuine artifact of the Arcane Age. The Archive is ecstatic, and you\'ve proven yourself worthy of the Undercity\'s deepest secrets.',
        debriefFailure: 'The vault\'s guardians proved formidable. You retreated with valuable research notes, but the main treasure remains sealed.',
        successRewards: { factionChanges: { archive: 2 }, specialReward: 'magic_item' },
        failureRewards: { factionChanges: { archive: 1 } },
        phases: [
            {
                phaseTitle: 'Navigate the Tunnels',
                narrative: 'The Undercity is a maze of collapsed passages, ancient sewers, and Netherese construction. Without a guide or extraordinary sense of direction, parties have been lost for days.',
                requiredRole: 'Navigator',
                skill: 'Survival',
                dc: 14,
                alternateSkill: 'History',
                alternateDc: 15,
                successNarrative: 'Your keen sense leads the party through the labyrinth to the vault antechamber.',
                failureNarrative: 'You take a wrong turn into a flooded section. Time and energy lost.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Solve the Ward Puzzle',
                narrative: 'The vault door is sealed with a three-layer Netherese ward puzzle — symbols that shift and rearrange. Brute force would trigger a collapse.',
                requiredRole: 'Puzzle Solver',
                skill: 'Arcana',
                dc: 16,
                alternateSkill: 'Investigation',
                alternateDc: 17,
                successNarrative: 'The ward symbols lock into place. The ancient door groans open for the first time in millennia.',
                failureNarrative: 'You partially solve the ward. The door opens — but a secondary trap activates.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Face the Guardian',
                narrative: 'A construct of living stone and arcane fire guards the vault\'s inner chamber. It speaks in Netherese: "Prove your worth or perish."',
                requiredRole: 'Champion',
                skill: 'Athletics',
                dc: 15,
                alternateSkill: 'Arcana',
                alternateDc: 16,
                successNarrative: 'You defeat the guardian in a battle of strength and will. It crumbles, whispering "Worthy."',
                failureNarrative: 'The guardian drives you back. You barely survive, but the inner chamber remains accessible.',
                failureEscalation: false,
            },
        ],
    },
    {
        id: 'sermon_of_chains',
        title: 'The Sermon of Chains',
        icon: '📣',
        type: 'Political Rally',
        actionCost: 2,
        minPlayers: 2,
        maxPlayers: 4,
        districtId: 'temple_quarter',
        briefing: 'High Priestess Amara has asked you to help organize a massive public sermon denouncing the exploitation of Calimport\'s poor. If successful, it could shift public opinion and strengthen the Temple\'s moral authority. But powerful interests want it silenced.',
        debriefSuccess: 'The sermon echoes through the streets! Citizens weep, chant, and rally behind the Temple\'s message. The city feels the shift in its bones.',
        debriefFailure: 'The sermon was delivered but hecklers and disruptions diluted the message. Still, some hearts were touched.',
        successRewards: { factionChanges: { temple: 2 }, stabilityChange: 2, reputationChanges: { religiousFavor: 2 } },
        failureRewards: { factionChanges: { temple: 1 }, reputationChanges: { religiousFavor: 1 } },
        phases: [
            {
                phaseTitle: 'Rally the Crowd',
                narrative: 'Spread the word through the districts. The bigger the crowd, the bigger the impact. Use contacts, favors, and spectacle to draw thousands.',
                requiredRole: 'Promoter',
                skill: 'Persuasion',
                dc: 13,
                alternateSkill: 'Performance',
                alternateDc: 12,
                successNarrative: 'The square is packed. Thousands have come. The energy is electric.',
                failureNarrative: 'The crowd is modest. Enough to make a statement, but not a movement.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Deliver the Speech',
                narrative: 'Amara speaks — but she needs a powerful introduction from someone the common people trust. Your words will set the tone.',
                requiredRole: 'Orator',
                skill: 'Performance',
                dc: 14,
                alternateSkill: 'Religion',
                alternateDc: 13,
                successNarrative: 'Your words ring like a bell. The crowd erupts. Amara\'s sermon lands like a thunderbolt.',
                failureNarrative: 'Your introduction falls flat. Amara salvages it, but the fire is dimmer.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Counter the Hecklers',
                narrative: 'Hired agitators from the Noble Houses begin disrupting the sermon. They need to be silenced — with words, wit, or well-placed muscle.',
                requiredRole: 'Enforcer / Wit',
                skill: 'Intimidation',
                dc: 14,
                alternateSkill: 'Persuasion',
                alternateDc: 15,
                successNarrative: 'The hecklers are shut down — some leave, some join the sermon. The crowd roars approval.',
                failureNarrative: 'The heckling continues. The message gets muddled for some in the audience.',
                failureEscalation: false,
            },
        ],
    },
    {
        id: 'smugglers_run',
        title: 'Smuggler\'s Run',
        icon: '📦',
        type: 'Trade Run',
        actionCost: 3,
        minPlayers: 2,
        maxPlayers: 3,
        districtId: 'harbor',
        briefing: 'A fortune in untaxed exotic goods needs to move from the harbor to the Bazaar through noble-controlled checkpoints. The Underworld will pay handsomely for delivery — and the route goes through some of the most dangerous streets in Calimport.',
        debriefSuccess: 'The cargo is delivered without a scratch. The Underworld counts the crates with satisfaction and slides you a heavy purse of gold.',
        debriefFailure: 'You delivered part of the cargo but lost some to confiscation or damage. Still, the Underworld respects the attempt.',
        successRewards: { factionChanges: { underworld: 2 }, gold: 300, reputationChanges: { underworldAttention: 1, streetRep: 1 } },
        failureRewards: { factionChanges: { underworld: 1 }, gold: 100 },
        phases: [
            {
                phaseTitle: 'Load the Cargo',
                narrative: 'The crates are heavy and fragile. Load them onto the cart without drawing attention from harbor patrols.',
                requiredRole: 'Muscle',
                skill: 'Athletics',
                dc: 12,
                alternateSkill: 'Stealth',
                alternateDc: 14,
                successNarrative: 'The cart is loaded and disguised as a spice delivery. Clean.',
                failureNarrative: 'A crate cracks open, revealing contraband. You reseal it but a dockworker noticed.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Navigate the Patrols',
                narrative: 'Noble checkpoints dot the route. You need to find gaps in the patrols, use back alleys, or create diversions.',
                requiredRole: 'Navigator / Scout',
                skill: 'Stealth',
                dc: 15,
                alternateSkill: 'Perception',
                alternateDc: 14,
                successNarrative: 'You thread the needle through three checkpoints without stopping once.',
                failureNarrative: 'A checkpoint stops you. You lose time talking your way through.',
                failureEscalation: true,
            },
            {
                phaseTitle: 'Handle the Shakedown',
                narrative: 'A local gang demands a "toll" for passing through their turf. Pay, fight, or talk your way out.',
                requiredRole: 'Negotiator / Fighter',
                skill: 'Intimidation',
                dc: 14,
                alternateSkill: 'Persuasion',
                alternateDc: 15,
                successNarrative: 'The gang backs down. They won\'t forget your face — that might be useful later.',
                failureNarrative: 'You pay the toll. It cuts into the profits but the cargo is intact.',
                failureEscalation: false,
            },
        ],
    },
];

// ═══════════════════════════════════════════════════════════════════════════════
// UNLOCKABLE MISSIONS (Require Prerequisites)
// ═══════════════════════════════════════════════════════════════════════════════

export const UNLOCKABLE_MISSIONS = [
    {
        id: 'pashas_double',
        title: 'The Pasha\'s Double',
        icon: '👤',
        type: 'Impersonation',
        actionCost: 3,
        minPlayers: 2,
        maxPlayers: 3,
        districtId: 'noble_heights',
        prerequisites: { eventRequired: ['noble_duel', 'cormyr_envoy'], requireAny: true },
        briefing: 'During recent political upheaval, you learned about a body double the Pasha uses for dangerous public appearances. What if you could replace the double — and issue a decree of your own choosing before anyone notices?',
        debriefSuccess: 'The false decree throws the political landscape into chaos — exactly the chaos you wanted. By the time the real Pasha corrects the record, the damage is done.',
        debriefFailure: 'The impersonation was discovered before the decree could take full effect. But the confusion created an opening.',
        successRewards: { stabilityChange: -3, factionChanges: { nobles: -1, merchants: 1 } },
        failureRewards: { stabilityChange: -1, factionChanges: { nobles: -1 } },
        phases: [
            { phaseTitle: 'Study the Target', narrative: 'You need to learn the Pasha\'s mannerisms, speech patterns, and daily routine. This requires observation and research.', requiredRole: 'Observer', skill: 'Insight', dc: 15, alternateSkill: 'Perception', alternateDc: 14, successNarrative: 'You can mimic the Pasha\'s walk, voice, and hand gestures perfectly.', failureNarrative: 'You have the broad strokes but the details are fuzzy.', failureEscalation: true },
            { phaseTitle: 'Acquire the Disguise', narrative: 'The Pasha\'s ceremonial robes, signet ring, and magical pendant must be replicated or stolen.', requiredRole: 'Forger', skill: 'Sleight of Hand', dc: 16, alternateSkill: 'Deception', alternateDc: 15, successNarrative: 'A perfect replica. Even the pendant\'s glow is right.', failureNarrative: 'Close enough — in dim light, nobody will notice.', failureEscalation: true },
            { phaseTitle: 'Infiltrate the Court', narrative: 'Walk into the Pasha\'s own court as the Pasha. The guards, the viziers, the scribes — they must all believe.', requiredRole: 'Actor', skill: 'Performance', dc: 17, alternateSkill: 'Deception', alternateDc: 16, successNarrative: '"My Pasha," the vizier bows. They completely believe it.', failureNarrative: 'A vizier squints. "Are you feeling well, my lord?" Close call.', failureEscalation: true },
            { phaseTitle: 'Issue the False Decree', narrative: 'With the court\'s attention, issue the decree — then make your exit before the real Pasha arrives.', requiredRole: 'Commander', skill: 'Persuasion', dc: 15, alternateSkill: 'Intimidation', alternateDc: 16, successNarrative: 'The decree is signed, stamped, and distributed before anyone questions it.', failureNarrative: 'The decree goes out but with caveats. Partial impact.', failureEscalation: false },
        ],
    },
    {
        id: 'poison_in_well',
        title: 'Poison in the Well',
        icon: '☠️',
        type: 'Investigation',
        actionCost: 2,
        minPlayers: 2,
        maxPlayers: 4,
        districtId: 'temple_quarter',
        prerequisites: { researchRequired: { temple_quarter: 1 } },
        briefing: 'Your research uncovered something sinister: someone is slowly poisoning the Temple Quarter\'s main cistern. The symptoms match a rare alchemical compound. Find the poisoner before hundreds die.',
        debriefSuccess: 'The poisoner is caught — an agent of the Underworld trying to destabilize the Temple\'s influence. You\'ve saved hundreds and earned the Temple\'s eternal gratitude.',
        debriefFailure: 'You narrowed down the source but the poisoner slipped away. At least the cistern has been purified.',
        successRewards: { factionChanges: { temple: 2, underworld: -2 }, reputationChanges: { religiousFavor: 2 }, specialReward: 'antidote_recipe' },
        failureRewards: { factionChanges: { temple: 1 }, reputationChanges: { religiousFavor: 1 } },
        phases: [
            { phaseTitle: 'Gather Samples', narrative: 'Collect water from different points in the cistern network. Chemical analysis will reveal the entry point.', requiredRole: 'Alchemist', skill: 'Nature', dc: 13, alternateSkill: 'Medicine', alternateDc: 14, successNarrative: 'You identify the contamination point: a specific inlet near the Temple gardens.', failureNarrative: 'Samples are inconclusive. You\'ll need to search more broadly.', failureEscalation: true },
            { phaseTitle: 'Interview the Alchemists', narrative: 'The poison compound is rare. Only a few alchemists in Calimport could produce it.', requiredRole: 'Interrogator', skill: 'Persuasion', dc: 14, alternateSkill: 'Intimidation', alternateDc: 13, successNarrative: 'An alchemist confesses: someone bought the compound a tenday ago, paid in Underworld coin.', failureNarrative: 'Nobody talks. But you notice one alchemist was especially nervous.', failureEscalation: true },
            { phaseTitle: 'Trace the Supply Chain', narrative: 'Follow the money and the materials back to the source.', requiredRole: 'Investigator', skill: 'Investigation', dc: 15, alternateSkill: 'Insight', alternateDc: 14, successNarrative: 'The trail leads to a safehouse in the Bazaar. You\'ve found the poisoner\'s base.', failureNarrative: 'The trail is cold. But you have a description of the buyer.', failureEscalation: true },
            { phaseTitle: 'Confront the Poisoner', narrative: 'Corner the poisoner before they can flee or destroy evidence.', requiredRole: 'Enforcer', skill: 'Athletics', dc: 14, alternateSkill: 'Intimidation', alternateDc: 15, successNarrative: 'The poisoner is subdued and confesses. Justice is served.', failureNarrative: 'The poisoner escapes but drops their equipment. The evidence is enough.', failureEscalation: false },
        ],
    },
    {
        id: 'archive_cipher',
        title: 'The Archive Cipher',
        icon: '📚',
        type: 'Puzzle / Research',
        actionCost: 3,
        minPlayers: 2,
        maxPlayers: 3,
        districtId: 'old_city',
        prerequisites: { eventRequired: ['ancient_discovery'], researchRequired: { old_city: 2 }, requireAny: true },
        briefing: 'Your excavations and research have revealed a sealed section of the Silent Archive containing forbidden knowledge. The entrance is locked behind a three-layer cipher of ancient Netherese design. Cracking it would grant access to knowledge lost for millennia.',
        debriefSuccess: 'The forbidden archive opens. The knowledge within is staggering — spell formulae, historical truths, and a map to even deeper secrets.',
        debriefFailure: 'You cracked two of three cipher layers. The knowledge you gained is fragmentary but valuable.',
        successRewards: { factionChanges: { archive: 2 }, specialReward: 'skill_bonus' },
        failureRewards: { factionChanges: { archive: 1 } },
        phases: [
            { phaseTitle: 'Decode the Outer Cipher', narrative: 'The first layer is mathematical — a shifting grid of Netherese numerals that must be solved in sequence.', requiredRole: 'Mathematician', skill: 'Investigation', dc: 15, alternateSkill: 'Arcana', alternateDc: 14, successNarrative: 'The number sequence clicks into place. The first seal dissolves.', failureNarrative: 'A false solution triggers a minor ward. You lose time recovering.', failureEscalation: true },
            { phaseTitle: 'Cross-Reference the Texts', narrative: 'The second layer requires knowledge of three different ancient languages used simultaneously. The Archive has fragmented dictionaries.', requiredRole: 'Scholar', skill: 'History', dc: 16, alternateSkill: 'Religion', alternateDc: 17, successNarrative: 'You piece together the polyglot cipher. The second seal fades.', failureNarrative: 'One language eludes you. You work around it, but gaps remain.', failureEscalation: true },
            { phaseTitle: 'Navigate the Trapped Archive', narrative: 'The inner archive is physically trapped — pressure plates, illusion walls, and a guardian spell. One wrong step could seal the entrance forever.', requiredRole: 'Trap Specialist', skill: 'Perception', dc: 16, alternateSkill: 'Sleight of Hand', alternateDc: 15, successNarrative: 'You navigate the traps flawlessly and reach the inner sanctum.', failureNarrative: 'A trap triggers. You survive but the archive\'s inner chamber is partially collapsed.', failureEscalation: false },
        ],
    },
    {
        id: 'red_moon_ritual',
        title: 'Red Moon Ritual',
        icon: '🌑',
        type: 'Occult / Horror',
        actionCost: 4,
        minPlayers: 3,
        maxPlayers: 4,
        districtId: 'temple_quarter',
        prerequisites: { eventRequired: ['red_moon_omen'] },
        briefing: 'The Red Moon has awakened something beneath the Temple Quarter — an ancient entity bound by Netherese wards. With each passing night, the bindings weaken. You must gather the ritual components, breach the ward chamber, and choose: rebind the entity or harness its power.',
        debriefSuccess: 'The ritual is complete. The entity is dealt with — bound or bargained with, the power you gained will shape the city\'s future.',
        debriefFailure: 'The ritual went wrong. The entity remains partially unbound, casting a shadow over the Temple Quarter.',
        successRewards: { factionChanges: { temple: 3 }, specialReward: 'major_magic_item', stabilityChange: 2 },
        failureRewards: { factionChanges: { temple: -1 }, stabilityChange: -2 },
        phases: [
            { phaseTitle: 'Gather Components', narrative: 'The ritual needs moonstone dust, sanctified silver, and the blood of a willing participant. Each is difficult to obtain.', requiredRole: 'Procurer', skill: 'Persuasion', dc: 14, alternateSkill: 'Religion', alternateDc: 15, successNarrative: 'All components gathered. The silver glows with divine energy.', failureNarrative: 'The moonstone is impure. The ritual will be harder.', failureEscalation: true },
            { phaseTitle: 'Breach the Ward', narrative: 'The ancient ward chamber lies beneath the oldest temple. Breaking through without destabilizing the entire structure requires surgical precision.', requiredRole: 'Ward Specialist', skill: 'Arcana', dc: 17, alternateSkill: 'Religion', alternateDc: 16, successNarrative: 'The ward parts like a curtain. Beyond it, darkness breathes.', failureNarrative: 'The ward fractures unevenly. Psychic feedback hammers the party.', failureEscalation: true },
            { phaseTitle: 'Survive the Visions', narrative: 'The entity assaults your minds with visions of the world\'s end — civilizations burning, gods dying, reality folding. Only iron will can endure.', requiredRole: 'Mental Fortress', skill: 'Wisdom Save', dc: 16, alternateSkill: 'Religion', alternateDc: 17, successNarrative: 'You endure the nightmares. Your mind is tested but unbroken.', failureNarrative: 'One of you screams. The visions leave lasting marks — but you push through.', failureEscalation: true },
            { phaseTitle: 'Bind or Banish', narrative: 'The entity manifests. You can attempt to rebind it with the ritual — or bargain for its power. Choose wisely.', requiredRole: 'Ritualist', skill: 'Religion', dc: 16, alternateSkill: 'Arcana', alternateDc: 18, successNarrative: 'The ritual succeeds! The entity is dealt with on your terms.', failureNarrative: 'The binding holds — barely. The entity screams its fury as it\'s sealed away, weaker but not destroyed.', failureEscalation: false },
        ],
    },
    {
        id: 'harbor_blockade',
        title: 'Harbor Blockade',
        icon: '⛵',
        type: 'Naval / Tactical',
        actionCost: 3,
        minPlayers: 2,
        maxPlayers: 4,
        districtId: 'harbor',
        prerequisites: { factionStanding: { merchants: 1 }, eventRequired: ['galleon_sighting'] },
        briefing: 'The Iron Serpent galleon has been taxing merchant vessels entering Calimport. The Merchant Consortium has finally had enough — they\'re assembling a blockade fleet. With your reputation, they want you to help lead the operation.',
        debriefSuccess: 'The blockade is a success! The Iron Serpent galleon is forced to withdraw. Trade routes reopen and merchants celebrate in the streets.',
        debriefFailure: 'The blockade was partially effective. Some merchant ships got through, but the Iron Serpent maintains its dominance.',
        successRewards: { factionChanges: { merchants: 3, iron_serpents: -2 }, reputationChanges: { merchantTrust: 2 }, specialReward: 'trade_route' },
        failureRewards: { factionChanges: { merchants: 1, iron_serpents: -1 } },
        phases: [
            { phaseTitle: 'Recruit the Sailors', narrative: 'You need captains, crews, and ships willing to stand against the Iron Serpent. The harbor taverns are the place to start.', requiredRole: 'Recruiter', skill: 'Persuasion', dc: 14, alternateSkill: 'Intimidation', alternateDc: 15, successNarrative: 'A fleet of twelve ships rallies to the cause. Captains you\'ve never met salute you.', failureNarrative: 'Seven ships. Fewer than hoped, but enough to make a stand.', failureEscalation: true },
            { phaseTitle: 'Position the Fleet', narrative: 'The blockade formation must cover the harbor mouth while leaving an escape route. Naval tactics are essential.', requiredRole: 'Tactician', skill: 'History', dc: 15, alternateSkill: 'Perception', alternateDc: 16, successNarrative: 'Your formation is textbook. The Iron Serpent has no gaps to exploit.', failureNarrative: 'Your left flank is weak. The Iron Serpent will see it.', failureEscalation: true },
            { phaseTitle: 'Naval Engagement', narrative: 'The Iron Serpent galleon moves to break the blockade. Fire, steel, and seamanship will decide the outcome.', requiredRole: 'Captain', skill: 'Athletics', dc: 15, alternateSkill: 'Intimidation', alternateDc: 16, successNarrative: 'Your ships hold the line! The galleon takes damage and begins to retreat.', failureNarrative: 'Two of your ships are sunk. But the galleon is hurt too.', failureEscalation: true },
            { phaseTitle: 'Boarding Action', narrative: 'As the galleon retreats, a boarding team could seize strategic materials or prisoners. Risk versus reward.', requiredRole: 'Boarding Leader', skill: 'Athletics', dc: 14, alternateSkill: 'Acrobatics', alternateDc: 15, successNarrative: 'You board the galleon and seize maps and intelligence. A War Prize!', failureNarrative: 'The boarding is repelled but you escape with minor wounds.', failureEscalation: false },
        ],
    },
    {
        id: 'informant_network',
        title: 'The Informant Network',
        icon: '🕸️',
        type: 'Espionage',
        actionCost: 2,
        minPlayers: 2,
        maxPlayers: 3,
        districtId: 'bazaar',
        prerequisites: { researchRequired: { harbor: 1, bazaar: 1 } },
        briefing: 'Your research across the districts has identifed potential informants — people who see everything but say nothing. If you can recruit, organize, and protect them, you\'ll have eyes and ears in every corner of Calimport.',
        debriefSuccess: 'The network is operational. Dead drops, coded messages, and paid informants across the city. Information is now your weapon.',
        debriefFailure: 'The network is partially established. A few reliable contacts, but not the web you envisioned.',
        successRewards: { reputationChanges: { streetRep: 2 }, specialReward: 'reroll_tokens_2' },
        failureRewards: { reputationChanges: { streetRep: 1 }, specialReward: 'reroll_token' },
        phases: [
            { phaseTitle: 'Recruit Contacts', narrative: 'Street urchins, tavern barkeeps, dock workers — people who blend into the background. Approach them carefully.', requiredRole: 'Handler', skill: 'Persuasion', dc: 13, alternateSkill: 'Insight', alternateDc: 14, successNarrative: 'You recruit a baker, two dock hands, and a temple acolyte. Eyes everywhere.', failureNarrative: 'Two recruits are skittish but one is solid. It\'s a start.', failureEscalation: true },
            { phaseTitle: 'Establish Dead Drops', narrative: 'Create secret message drop points across the city. Locations must be discreet, accessible, and unknown to any faction.', requiredRole: 'Planner', skill: 'Stealth', dc: 14, alternateSkill: 'Investigation', alternateDc: 13, successNarrative: 'Five dead drop locations established — hidden in plain sight.', failureNarrative: 'Three drops set up, but one location is risky.', failureEscalation: true },
            { phaseTitle: 'Feed Disinformation', narrative: 'Test the network by feeding different false information to each contact. If any false intel leaks, you know who can\'t be trusted.', requiredRole: 'Spymaster', skill: 'Deception', dc: 15, alternateSkill: 'Insight', alternateDc: 16, successNarrative: 'All information channels hold. The network is secure.', failureNarrative: 'One channel leaks. You cut the compromised contact.', failureEscalation: false },
        ],
    },
    {
        id: 'trial_five_sands',
        title: 'Trial of the Five Sands',
        icon: '🏟️',
        type: 'Arena / Combat',
        actionCost: 3,
        minPlayers: 2,
        maxPlayers: 4,
        districtId: 'bazaar',
        prerequisites: { reputationRequired: { streetRep: 3 }, eventRequired: ['gang_war'], requireAny: true },
        briefing: 'The underground fighting pits of Calimport hold the Trial of the Five Sands — a legendary tournament that has crowned champions for centuries. Victory means fame, gold, and a boon from the fighting guilds.',
        debriefSuccess: 'Champions of the Five Sands! The crowd chants your name as the pit master presents the Victor\'s Crown. Your reputation in the streets is now legendary.',
        debriefFailure: 'You fought bravely but fell short of the championship. Still, your performance earned respect.',
        successRewards: { reputationChanges: { streetRep: 3 }, gold: 400, specialReward: 'combat_buff' },
        failureRewards: { reputationChanges: { streetRep: 1 }, gold: 100 },
        phases: [
            { phaseTitle: 'Enter the Tournament', narrative: 'Registration requires a sponsor or a fighting reputation. Impress the pit master with your credentials.', requiredRole: 'Fighter', skill: 'Intimidation', dc: 13, alternateSkill: 'Performance', alternateDc: 14, successNarrative: 'The pit master grins. "Welcome to the Sands."', failureNarrative: 'He lets you in, but puts you against the toughest bracket.', failureEscalation: true },
            { phaseTitle: 'Survive the Rounds', narrative: 'Three rounds of escalating combat against seasoned fighters. Strength, speed, and endurance are all tested.', requiredRole: 'Champion', skill: 'Athletics', dc: 15, alternateSkill: 'Acrobatics', alternateDc: 14, successNarrative: 'You tear through the rounds. The crowd is on its feet.', failureNarrative: 'You win two of three. Bruised but advancing.', failureEscalation: true },
            { phaseTitle: 'The Final Duel', narrative: 'The reigning champion awaits: Gorath the Unbroken, a scarred half-orc who hasn\'t lost in forty bouts. This is it.', requiredRole: 'Duelist', skill: 'Athletics', dc: 17, alternateSkill: 'Acrobatics', alternateDc: 16, successNarrative: 'You crack Gorath\'s guard and send him to the sand. The crowd erupts.', failureNarrative: 'Gorath is too strong. You fall with honor.', failureEscalation: false },
        ],
    },
    {
        id: 'cormyr_conspiracy',
        title: 'The Cormyr Conspiracy',
        icon: '🏰',
        type: 'Political Thriller',
        actionCost: 4,
        minPlayers: 3,
        maxPlayers: 4,
        districtId: 'noble_heights',
        prerequisites: { eventRequired: ['cormyr_envoy', 'assassination_attempt'] },
        briefing: 'The Cormyr delegation and the Noble Heights assassination are connected. A War Wizard is pulling strings from inside the delegation, manipulating Calimport\'s factions to destabilize the city for Cormyr\'s benefit. Exposing the conspiracy could reshape the political landscape — or make you very powerful enemies.',
        debriefSuccess: 'The conspiracy is exposed! The War Wizard is expelled, and every faction owes you a debt. You\'ve become one of the most important players in Calimport.',
        debriefFailure: 'You uncovered pieces of the conspiracy but couldn\'t prove the Cormyr connection definitively. The War Wizard remains, but he knows you\'re watching.',
        successRewards: { factionChanges: { nobles: 1, merchants: 1, archive: 1, temple: 1 }, stabilityChange: 3, specialReward: 'permanent_ally' },
        failureRewards: { factionChanges: { archive: 1 }, reputationChanges: { nobleSuspicion: 1 } },
        phases: [
            { phaseTitle: 'Decode the Diplomatic Pouch', narrative: 'Intercepted Cormyrean messages are encoded with military ciphers. Breaking them requires linguistic and magical expertise.', requiredRole: 'Codebreaker', skill: 'Investigation', dc: 16, alternateSkill: 'Arcana', alternateDc: 17, successNarrative: 'The cipher breaks. The messages reveal orders from Cormyr\'s Crown to destabilize Calimport.', failureNarrative: 'Partial decryption. You get names but not the full plan.', failureEscalation: true },
            { phaseTitle: 'Shadow the War Wizard', narrative: 'The War Wizard moves through the city under magical concealment. Following him without detection requires extraordinary stealth.', requiredRole: 'Shadow', skill: 'Stealth', dc: 18, alternateSkill: 'Arcana', alternateDc: 16, successNarrative: 'You follow the wizard to a secret meeting with a Noble House traitor. Proof.', failureNarrative: 'The wizard detects you and teleports away. But you saw enough.', failureEscalation: true },
            { phaseTitle: 'Expose the Plot', narrative: 'Present your evidence before a council of faction leaders. The War Wizard will try to discredit you.', requiredRole: 'Prosecutor', skill: 'Persuasion', dc: 17, alternateSkill: 'Performance', alternateDc: 16, successNarrative: 'Your evidence is irrefutable. The council erupts. The War Wizard is seized.', failureNarrative: 'The War Wizard sows doubt. Some believe you, others don\'t.', failureEscalation: true },
            { phaseTitle: 'Choose Your Allegiance', narrative: 'With the conspiracy revealed, every faction wants your loyalty. This moment defines your future in Calimport.', requiredRole: 'Leader', skill: 'Insight', dc: 14, alternateSkill: 'Persuasion', alternateDc: 13, successNarrative: 'You play the factions masterfully, emerging as a trusted neutral power.', failureNarrative: 'You choose a side — gaining one powerful ally but making others wary.', failureEscalation: false },
        ],
    },
];

// ═══════════════════════════════════════════════════════════════════════════════
// COMBINED & HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

export const ALL_MISSIONS = [...CORE_MISSIONS, ...UNLOCKABLE_MISSIONS];

/**
 * Get missions available to the player given current game state.
 * Core missions are always available; unlockable missions check prerequisites.
 * @param {Object} gameState - factionWars state
 * @returns {{ available: Object[], locked: Object[] }}
 */
export function getAvailableMissions(gameState) {
    const completedIds = (gameState.completedMissions || []).map(m => m.id);
    const available = [];
    const locked = [];

    for (const mission of ALL_MISSIONS) {
        if (completedIds.includes(mission.id)) continue;
        const prereq = checkPrerequisites(mission, gameState);
        if (prereq.met) {
            available.push(mission);
        } else {
            locked.push({ ...mission, lockReasons: prereq.reasons });
        }
    }
    return { available, locked };
}

/**
 * Calculate the total success rate for a completed mission.
 * @param {boolean[]} phaseResults - true for success, false for failure
 * @returns {{ totalSuccesses: number, totalPhases: number, overallSuccess: boolean }}
 */
export function evaluateMissionResult(phaseResults) {
    const totalPhases = phaseResults.length;
    const totalSuccesses = phaseResults.filter(Boolean).length;
    const overallSuccess = totalSuccesses >= Math.ceil(totalPhases / 2);
    return { totalSuccesses, totalPhases, overallSuccess };
}
