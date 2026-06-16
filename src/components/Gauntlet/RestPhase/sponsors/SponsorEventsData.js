/**
 * SponsorEventsData.js - Faction Inquiry Events & Reputation Recovery
 * 
 * When a faction has dismissed the party (standing <= 0), players can't meet
 * with them directly. Instead, they must:
 * 1. Research/inquire about the faction
 * 2. Do individual favor-gaining events
 * 3. Complete "apology" missions once standing is positive again
 * 
 * This file contains the events and activities that allow players to
 * regain standing with dismissed factions.
 */

/**
 * Inquiry types - ways to learn about a faction when dismissed
 */
export const INQUIRY_TYPES = {
  RESEARCH: 'research',      // Spend time learning about the faction
  CONTACTS: 'contacts',      // Ask around for information
  OFFERING: 'offering',      // Send a gift or tribute
  CHALLENGE: 'challenge'     // Prove yourself through a test
};

/**
 * Faction-specific inquiry events
 * Each faction has different ways to regain their favor
 */
export const FACTION_INQUIRY_EVENTS = {
  // ═══════════════════════════════════════════════════════════════
  // HOUSE XIL'RAEN
  // ═══════════════════════════════════════════════════════════════
  xilraen: {
    lore: {
      title: "House of Shadows",
      description: "House Xil'raen values subtlety, precision, and forbidden knowledge. They despise those who embarrass them publicly.",
      hints: [
        "They appreciate gifts of rare spell components",
        "Demonstrating stealth prowess impresses them",
        "Public displays of humility may help"
      ]
    },
    events: [
      {
        id: 'xilraen_shadow_tribute',
        name: 'Shadow Tribute',
        type: INQUIRY_TYPES.OFFERING,
        description: "Offer a rare shadow essence or dark spell component to the House.",
        cost: { gold: 50, item: 'shadow_essence' },
        standingGain: 1,
        skillCheck: null,
        available: (standing) => standing >= -3
      },
      {
        id: 'xilraen_stealth_trial',
        name: 'Stealth Trial',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Prove your worth by completing a stealth challenge in their training grounds.",
        cost: { gold: 0 },
        standingGain: 2,
        skillCheck: { skill: 'stealth', dc: 15 },
        available: (standing) => standing >= -5
      },
      {
        id: 'xilraen_public_apology',
        name: 'Public Acknowledgment',
        type: INQUIRY_TYPES.CONTACTS,
        description: "Make a public statement acknowledging the superiority of House Xil'raen.",
        cost: { gold: 20 },
        standingGain: 1,
        skillCheck: { skill: 'persuasion', dc: 12 },
        consequences: { rivalFaction: 'house_zauvirr', rivalPenalty: -1 },
        available: (standing) => standing >= -7
      },
      {
        id: 'xilraen_spy_mission',
        name: 'Information Broker',
        type: INQUIRY_TYPES.RESEARCH,
        description: "Gather intelligence about their rivals and present it to them.",
        cost: { gold: 30 },
        standingGain: 2,
        skillCheck: { skill: 'investigation', dc: 14 },
        available: (standing) => standing >= -4
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // GLOOMFORGED SYNDICATE
  // ═══════════════════════════════════════════════════════════════
  gloomforged: {
    lore: {
      title: "The Business of War",
      description: "The Gloomforged care only about profit and results. To them, you're either an asset or a liability.",
      hints: [
        "Money talks - significant bribes work",
        "Bringing them valuable salvage helps",
        "Proving your combat worth is respected"
      ]
    },
    events: [
      {
        id: 'gloom_gold_tribute',
        name: 'Debt Payment',
        type: INQUIRY_TYPES.OFFERING,
        description: "Pay off your 'debt' to the Syndicate with a significant gold payment.",
        cost: { gold: 100 },
        standingGain: 2,
        skillCheck: null,
        available: (standing) => standing >= -7
      },
      {
        id: 'gloom_salvage_run',
        name: 'Salvage Offering',
        type: INQUIRY_TYPES.OFFERING,
        description: "Bring the Syndicate valuable weapons or materials from the arena.",
        cost: { gold: 0, item: 'valuable_salvage' },
        standingGain: 1,
        skillCheck: null,
        available: (standing) => standing >= -5
      },
      {
        id: 'gloom_fight_pit',
        name: 'Proving Grounds',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Fight in their underground pit to prove you're still worth investing in.",
        cost: { gold: 25 },
        standingGain: 2,
        skillCheck: { skill: 'athletics', dc: 15 },
        available: (standing) => standing >= -4
      },
      {
        id: 'gloom_trade_secrets',
        name: 'Business Intelligence',
        type: INQUIRY_TYPES.RESEARCH,
        description: "Provide information about other factions' dealings.",
        cost: { gold: 0 },
        standingGain: 1,
        skillCheck: { skill: 'insight', dc: 13 },
        available: (standing) => standing >= -3
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // DEEP BLOOM
  // ═══════════════════════════════════════════════════════════════
  deepbloom: {
    lore: {
      title: "The Living Network",
      description: "The Deep Bloom are patient and curious. They view setbacks as part of a greater cycle of growth.",
      hints: [
        "Accepting their 'gifts' (spore buffs) shows trust",
        "Patience and unusual tactics impress them",
        "They're more forgiving than most factions"
      ]
    },
    events: [
      {
        id: 'bloom_spore_communion',
        name: 'Spore Communion',
        type: INQUIRY_TYPES.OFFERING,
        description: "Partake in a ritual spore communion to show openness to their ways.",
        cost: { gold: 0 },
        standingGain: 2,
        skillCheck: { skill: 'constitution', dc: 12, savingThrow: true },
        sideEffect: { condition: 'poisoned', duration: '1 hour' },
        available: (standing) => standing >= -5
      },
      {
        id: 'bloom_mushroom_gift',
        name: 'Fungal Offering',
        type: INQUIRY_TYPES.OFFERING,
        description: "Bring rare mushrooms or organic matter as an offering.",
        cost: { gold: 30, item: 'rare_fungi' },
        standingGain: 1,
        skillCheck: null,
        available: (standing) => standing >= -3
      },
      {
        id: 'bloom_patience_test',
        name: 'Test of Patience',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Remain still in their meditation chamber while spores drift around you.",
        cost: { gold: 0 },
        standingGain: 1,
        skillCheck: { skill: 'wisdom', dc: 13, savingThrow: true },
        available: (standing) => standing >= -6
      },
      {
        id: 'bloom_ecological_study',
        name: 'Ecological Research',
        type: INQUIRY_TYPES.RESEARCH,
        description: "Study the local fungal ecosystem and report your findings.",
        cost: { gold: 15 },
        standingGain: 1,
        skillCheck: { skill: 'nature', dc: 12 },
        available: (standing) => standing >= -4
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // CRYSTAL COURT
  // ═══════════════════════════════════════════════════════════════
  crystal: {
    lore: {
      title: "Perfection in Form",
      description: "The Crystal Court values aesthetic perfection and precise execution. Clumsiness offends them deeply.",
      hints: [
        "Gifts of crystals or gems are appreciated",
        "Demonstrating grace and precision helps",
        "They respect those who study their art forms"
      ]
    },
    events: [
      {
        id: 'crystal_gem_tribute',
        name: 'Crystalline Tribute',
        type: INQUIRY_TYPES.OFFERING,
        description: "Present a flawless gemstone or crystal to the Court.",
        cost: { gold: 75, item: 'flawless_gem' },
        standingGain: 2,
        skillCheck: null,
        available: (standing) => standing >= -5
      },
      {
        id: 'crystal_precision_test',
        name: 'Precision Assessment',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Demonstrate perfect weapon form in their training arena.",
        cost: { gold: 20 },
        standingGain: 2,
        skillCheck: { skill: 'dexterity', dc: 15, savingThrow: true },
        available: (standing) => standing >= -4
      },
      {
        id: 'crystal_art_study',
        name: 'Study of Forms',
        type: INQUIRY_TYPES.RESEARCH,
        description: "Spend time studying their combat art scrolls and techniques.",
        cost: { gold: 40 },
        standingGain: 1,
        skillCheck: { skill: 'history', dc: 13 },
        available: (standing) => standing >= -3
      },
      {
        id: 'crystal_performance',
        name: 'Exhibition Match',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Perform a graceful combat exhibition for their entertainment.",
        cost: { gold: 0 },
        standingGain: 1,
        skillCheck: { skill: 'performance', dc: 14 },
        available: (standing) => standing >= -6
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // OBSIDIAN CHOIR
  // ═══════════════════════════════════════════════════════════════
  obsidian: {
    lore: {
      title: "The Harmony of Death",
      description: "The Obsidian Choir sees death as music and combat as performance. Discord offends their sensibilities.",
      hints: [
        "Musical or theatrical offerings are valued",
        "They appreciate those who embrace mortality",
        "Joining their chants shows respect"
      ]
    },
    events: [
      {
        id: 'choir_harmonic_gift',
        name: 'Harmonic Offering',
        type: INQUIRY_TYPES.OFFERING,
        description: "Offer a magical instrument or obsidian shard tuned to their frequencies.",
        cost: { gold: 60, item: 'obsidian_tuning_fork' },
        standingGain: 2,
        skillCheck: null,
        available: (standing) => standing >= -5
      },
      {
        id: 'choir_death_chant',
        name: 'Join the Chorus',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Participate in one of their death-chant rituals.",
        cost: { gold: 0 },
        standingGain: 2,
        skillCheck: { skill: 'performance', dc: 13 },
        sideEffect: { temporaryHP: -5 },
        available: (standing) => standing >= -4
      },
      {
        id: 'choir_resonance_study',
        name: 'Study the Resonance',
        type: INQUIRY_TYPES.RESEARCH,
        description: "Research their sacred texts about the music of death.",
        cost: { gold: 35 },
        standingGain: 1,
        skillCheck: { skill: 'religion', dc: 14 },
        available: (standing) => standing >= -3
      },
      {
        id: 'choir_near_death',
        name: 'Touch of Mortality',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Allow yourself to be brought to near-death and back as a trust exercise.",
        cost: { gold: 0 },
        standingGain: 2,
        skillCheck: { skill: 'constitution', dc: 14, savingThrow: true },
        risk: { damage: '2d6', damageType: 'necrotic' },
        available: (standing) => standing >= -6
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // HOUSE ZAUVIRR
  // ═══════════════════════════════════════════════════════════════
  zauvirr: {
    lore: {
      title: "Pride Above All",
      description: "House Zauvirr demands respect and style. They remember slights forever but can be won over by flattery.",
      hints: [
        "Expensive gifts show proper respect",
        "Publicly praising them helps greatly",
        "Humiliating their rivals earns favor"
      ]
    },
    events: [
      {
        id: 'zauvirr_luxury_gift',
        name: 'Tribute of Luxury',
        type: INQUIRY_TYPES.OFFERING,
        description: "Present rare silks, jewelry, or other luxury goods to the House.",
        cost: { gold: 80, item: 'luxury_goods' },
        standingGain: 2,
        skillCheck: null,
        available: (standing) => standing >= -5
      },
      {
        id: 'zauvirr_public_praise',
        name: 'Public Adulation',
        type: INQUIRY_TYPES.CONTACTS,
        description: "Publicly declare House Zauvirr's greatness in the arena.",
        cost: { gold: 10 },
        standingGain: 1,
        skillCheck: { skill: 'persuasion', dc: 11 },
        consequences: { rivalFaction: 'house_xilraen', rivalPenalty: -1 },
        available: (standing) => standing >= -7
      },
      {
        id: 'zauvirr_duel_champion',
        name: 'Challenge Their Champion',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Duel one of their lesser champions to prove your worth.",
        cost: { gold: 30 },
        standingGain: 2,
        skillCheck: { skill: 'attack_roll', dc: 16 },
        available: (standing) => standing >= -4
      },
      {
        id: 'zauvirr_fashion_study',
        name: 'Fashion Consultation',
        type: INQUIRY_TYPES.RESEARCH,
        description: "Study their fashion and etiquette, then dress appropriately.",
        cost: { gold: 50 },
        standingGain: 1,
        skillCheck: null,
        available: (standing) => standing >= -3
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // EMBERBRAND LEGION
  // ═══════════════════════════════════════════════════════════════
  emberbrand: {
    lore: {
      title: "Forged in Fire",
      description: "The Emberbrand Legion respects courage, honor, and fire. They despise cowardice and oath-breakers.",
      hints: [
        "Offerings of flame or fire damage impress them",
        "Proving courage in battle earns respect",
        "They value those who fight wounded"
      ]
    },
    events: [
      {
        id: 'ember_fire_tribute',
        name: 'Flame Offering',
        type: INQUIRY_TYPES.OFFERING,
        description: "Offer a vial of Elemental Fire or rare combustible reagents.",
        cost: { gold: 55, item: 'elemental_fire' },
        standingGain: 2,
        skillCheck: null,
        available: (standing) => standing >= -5
      },
      {
        id: 'ember_fire_walk',
        name: 'Walk Through Fire',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Prove your courage by walking through their ritual flames.",
        cost: { gold: 0 },
        standingGain: 2,
        skillCheck: { skill: 'constitution', dc: 14, savingThrow: true },
        risk: { damage: '2d6', damageType: 'fire' },
        available: (standing) => standing >= -4
      },
      {
        id: 'ember_oath_renewal',
        name: 'Oath of Fire',
        type: INQUIRY_TYPES.CONTACTS,
        description: "Swear an oath before their sacred flames to fight with honor.",
        cost: { gold: 20 },
        standingGain: 1,
        skillCheck: { skill: 'charisma', dc: 12, savingThrow: true },
        available: (standing) => standing >= -6
      },
      {
        id: 'ember_combat_study',
        name: 'Study Legion Tactics',
        type: INQUIRY_TYPES.RESEARCH,
        description: "Learn about their military history and tactics.",
        cost: { gold: 25 },
        standingGain: 1,
        skillCheck: { skill: 'history', dc: 12 },
        available: (standing) => standing >= -3
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // VEINS OF STONE
  // ═══════════════════════════════════════════════════════════════
  veins: {
    lore: {
      title: "The Eternal Watch",
      description: "The Veins of Stone are patient and ancient. They respect endurance and steadfastness above all.",
      hints: [
        "Patience and waiting show respect",
        "Offerings of rare minerals are valued",
        "They appreciate those who can endure hardship"
      ]
    },
    events: [
      {
        id: 'stone_mineral_tribute',
        name: 'Mineral Offering',
        type: INQUIRY_TYPES.OFFERING,
        description: "Present rare gems or minerals from the deep earth.",
        cost: { gold: 45, item: 'rare_minerals' },
        standingGain: 1,
        skillCheck: null,
        available: (standing) => standing >= -5
      },
      {
        id: 'stone_patience_vigil',
        name: 'Vigil of Patience',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Stand motionless in their hall for an extended meditation.",
        cost: { gold: 0 },
        standingGain: 2,
        skillCheck: { skill: 'constitution', dc: 13, savingThrow: true },
        available: (standing) => standing >= -6
      },
      {
        id: 'stone_endurance_test',
        name: 'Endurance Trial',
        type: INQUIRY_TYPES.CHALLENGE,
        description: "Carry heavy stones through their mountain paths.",
        cost: { gold: 0 },
        standingGain: 2,
        skillCheck: { skill: 'athletics', dc: 15 },
        available: (standing) => standing >= -4
      },
      {
        id: 'stone_geology_study',
        name: 'Geological Survey',
        type: INQUIRY_TYPES.RESEARCH,
        description: "Study the mineral composition of the local caves.",
        cost: { gold: 20 },
        standingGain: 1,
        skillCheck: { skill: 'nature', dc: 11 },
        available: (standing) => standing >= -3
      }
    ]
  }
};

/**
 * Get available inquiry events for a dismissed faction
 * @param {string} factionId - The faction ID
 * @param {number} standing - Current standing with faction
 * @returns {Array} Available events
 */
export const getAvailableInquiryEvents = (factionId, standing) => {
  const factionData = FACTION_INQUIRY_EVENTS[factionId];
  if (!factionData) return [];
  
  return factionData.events.filter(event => event.available(standing));
};

/**
 * Get faction lore for inquiry panel
 * @param {string} factionId - The faction ID
 * @returns {Object} Lore data
 */
export const getFactionLore = (factionId) => {
  const factionData = FACTION_INQUIRY_EVENTS[factionId];
  return factionData?.lore || null;
};

/**
 * Calculate event result
 * @param {Object} event - The event being attempted
 * @param {number} roll - The d20 roll result (if skill check required)
 * @param {number} modifier - Skill/ability modifier
 * @returns {Object} { success, standingChange, sideEffects }
 */
export const resolveInquiryEvent = (event, roll = null, modifier = 0) => {
  // No skill check - automatic success if cost is paid
  if (!event.skillCheck) {
    return {
      success: true,
      standingChange: event.standingGain,
      sideEffects: event.sideEffect || null,
      risk: null,
      consequences: event.consequences || null
    };
  }
  
  // Skill check required
  const total = roll + modifier;
  const success = total >= event.skillCheck.dc;
  
  return {
    success,
    standingChange: success ? event.standingGain : 0,
    sideEffects: success && event.sideEffect ? event.sideEffect : null,
    risk: success && event.risk ? event.risk : null,
    consequences: success && event.consequences ? event.consequences : null,
    rollResult: {
      roll,
      modifier,
      total,
      dc: event.skillCheck.dc,
      skill: event.skillCheck.skill
    }
  };
};

/**
 * Get dismissal flavor text based on standing level
 * @param {string} factionId - The faction ID
 * @param {number} standing - Current standing
 * @returns {string} Dismissal message
 */
export const getDismissalFlavorText = (factionId, standing) => {
  const factionData = FACTION_INQUIRY_EVENTS[factionId];
  if (!factionData) return "This faction refuses to meet with you.";
  
  if (standing <= -7) {
    return `${factionData.lore.title}: This faction views you as a threat. They will not meet with you under any circumstances without significant reconciliation.`;
  } else if (standing <= -4) {
    return `${factionData.lore.title}: This faction actively avoids you. You'll need to work hard to earn their attention again.`;
  } else if (standing <= 0) {
    return `${factionData.lore.title}: This faction is uninterested in dealing with you. Complete some inquiry tasks to regain their attention.`;
  }
  
  return "This faction is willing to meet with you.";
};

export default {
  INQUIRY_TYPES,
  FACTION_INQUIRY_EVENTS,
  getAvailableInquiryEvents,
  getFactionLore,
  resolveInquiryEvent,
  getDismissalFlavorText
};
