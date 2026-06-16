/**
 * NPCRelationships.js — NPC attitude tracking for Calimport Faction Wars
 * 
 * Each NPC has a base attitude that shifts based on player actions.
 * Attitude affects dialogue, available quests, and information sharing.
 */

/**
 * Attitude scale: -5 (Hostile) to +5 (Devoted)
 * -5 to -3: Hostile (will attack/betray)
 * -2 to -1: Unfriendly (won't help, may hinder)
 *  0:       Indifferent
 * +1 to +2: Friendly (will share info, offer deals)
 * +3 to +5: Devoted (ally, will take risks for you)
 */
export const ATTITUDE_LABELS = {
    hostile: { min: -5, max: -3, label: 'Hostile', color: '#f44336', icon: '😡' },
    unfriendly: { min: -2, max: -1, label: 'Unfriendly', color: '#ff9800', icon: '😒' },
    indifferent: { min: 0, max: 0, label: 'Indifferent', color: '#888', icon: '😐' },
    friendly: { min: 1, max: 2, label: 'Friendly', color: '#4CAF50', icon: '😊' },
    devoted: { min: 3, max: 5, label: 'Devoted', color: '#2196F3', icon: '🤝' },
};

export function getAttitudeInfo(value) {
    if (value <= -3) return ATTITUDE_LABELS.hostile;
    if (value <= -1) return ATTITUDE_LABELS.unfriendly;
    if (value === 0) return ATTITUDE_LABELS.indifferent;
    if (value <= 2) return ATTITUDE_LABELS.friendly;
    return ATTITUDE_LABELS.devoted;
}

/**
 * NPCs with their faction affiliation, home district, and special traits.
 */
export const NPC_DATA = {
    // Harbor
    sahim_al_razid: {
        id: 'sahim_al_razid', name: 'Sahim al-Razid',
        title: 'Shipmaster & Trade Magnate', faction: 'merchants', district: 'harbor',
        baseAttitude: 0,
        traits: ['shrewd', 'calculating', 'opportunistic'],
        info: { friendly: 'Reveals trade route disruptions', devoted: 'Offers smuggling ship access' },
    },
    captain_dara: {
        id: 'captain_dara', name: 'Captain Dara Stormwind',
        title: 'Harbor Guard Captain', faction: null, district: 'harbor',
        baseAttitude: 1,
        traits: ['honorable', 'overworked', 'suspicious_of_outsiders'],
        info: { friendly: 'Warns of incoming raids', devoted: 'Looks the other way during operations' },
    },
    // Bazaar
    old_mother_zafira: {
        id: 'old_mother_zafira', name: 'Old Mother Zafira',
        title: 'Fortune Teller & Information Broker', faction: 'underworld', district: 'bazaar',
        baseAttitude: 0,
        traits: ['mysterious', 'all-knowing', 'expensive'],
        info: { friendly: 'Reveals NPC secrets for gold', devoted: 'Free weekly prophecy about upcoming events' },
    },
    kalim_the_fence: {
        id: 'kalim_the_fence', name: 'Kalim the Fence',
        title: 'Black Market Dealer', faction: 'underworld', district: 'bazaar',
        baseAttitude: -1,
        traits: ['paranoid', 'greedy', 'well-connected'],
        info: { friendly: 'Offers stolen goods at discount', devoted: 'Shares underworld movement intel' },
    },
    // Temple Quarter
    amara_el_keth: {
        id: 'amara_el_keth', name: 'High Priestess Amara el-Keth',
        title: 'Leader of the Temple Concordance', faction: 'temple', district: 'temple_quarter',
        baseAttitude: 0,
        traits: ['charismatic', 'zealous', 'manipulative'],
        info: { friendly: 'Offers temple healing services', devoted: 'Shares divine visions about threats' },
    },
    brother_malik: {
        id: 'brother_malik', name: 'Brother Malik',
        title: 'Humble Monk', faction: 'temple', district: 'temple_quarter',
        baseAttitude: 1,
        traits: ['kind', 'observant', 'secretly_rebellious'],
        info: { friendly: 'Hints at temple corruption', devoted: 'Actively helps sabotage temple extremism' },
    },
    // Noble Heights
    lord_basir: {
        id: 'lord_basir', name: 'Lord Basir Valmoran',
        title: 'Trade Prince & Noble Patriarch', faction: 'nobles', district: 'noble_heights',
        baseAttitude: -1,
        traits: ['arrogant', 'cunning', 'ambitious'],
        info: { friendly: 'Discusses political alliances', devoted: 'Shares house secrets and weaknesses' },
    },
    lady_yasmine: {
        id: 'lady_yasmine', name: 'Lady Yasmine Dareth',
        title: 'Social Manipulator', faction: 'nobles', district: 'noble_heights',
        baseAttitude: 0,
        traits: ['charming', 'ruthless', 'patient'],
        info: { friendly: 'Invites to noble gatherings', devoted: 'Provides blackmail material on rivals' },
    },
    advisor_malreth: {
        id: 'advisor_malreth', name: 'Advisor Malreth',
        title: 'Pasha\'s Chief Advisor', faction: 'nobles', district: 'noble_heights',
        baseAttitude: -1,
        traits: ['secretive', 'powerful', 'paranoid'],
        info: { friendly: 'Discusses city policy changes', devoted: 'Reveals the Pasha\'s true plans' },
    },
    // Old City
    rasha_archivist: {
        id: 'rasha_archivist', name: 'Rasha the Archivist',
        title: 'Keeper of Forbidden Knowledge', faction: 'archive', district: 'old_city',
        baseAttitude: 0,
        traits: ['eccentric', 'brilliant', 'obsessive'],
        info: { friendly: 'Shares historical clues', devoted: 'Grants access to restricted archive sections' },
    },
    blind_samir: {
        id: 'blind_samir', name: 'Blind Beggar Samir',
        title: 'The All-Seeing Beggar', faction: null, district: 'old_city',
        baseAttitude: 1,
        traits: ['wise', 'cryptic', 'everywhere'],
        info: { friendly: 'Warns of danger in nearby districts', devoted: 'Reveals secret passages and traps' },
    },
    cell_leader: {
        id: 'cell_leader', name: 'Shadow (Unknown Name)',
        title: 'Underground Cell Leader', faction: 'archive', district: 'old_city',
        baseAttitude: -2,
        traits: ['paranoid', 'idealistic', 'dangerous'],
        info: { friendly: 'Shares resistance plans', devoted: 'Offers armed support for missions' },
    },
};

export const NPC_IDS = Object.keys(NPC_DATA);

/**
 * Get NPCs for a given district.
 */
export function getNPCsForDistrict(districtId) {
    return NPC_IDS.filter(id => NPC_DATA[id].district === districtId).map(id => NPC_DATA[id]);
}

/**
 * Get NPCs for a given faction.
 */
export function getNPCsForFaction(factionId) {
    return NPC_IDS.filter(id => NPC_DATA[id].faction === factionId).map(id => NPC_DATA[id]);
}

/**
 * Get what info an NPC is willing to share based on current attitude.
 */
export function getNPCInfo(npcId, currentAttitude) {
    const npc = NPC_DATA[npcId];
    if (!npc || !npc.info) return null;

    const attitude = getAttitudeInfo(currentAttitude);
    if (attitude.label === 'Devoted') return npc.info.devoted || npc.info.friendly;
    if (attitude.label === 'Friendly') return npc.info.friendly;
    return null;
}
