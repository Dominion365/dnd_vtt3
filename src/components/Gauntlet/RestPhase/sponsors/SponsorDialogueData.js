/**
 * SponsorDialogueData.js - Complete Faction and Dialogue Data for Sponsor System
 * 
 * Contains all faction definitions, dialogue trees, missions, and rewards
 * for the Gauntlet arena sponsor system.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// FACTION DATA
// ═══════════════════════════════════════════════════════════════════════════════

export const FACTION_DATA = {
  xilraen: {
    id: 'xilraen',
    name: "House Xil'raen",
    shortName: "Xil'raen",
    theme: 'Shadows & Forbidden Magic',
    colors: {
      primary: '#4a0080',
      secondary: '#9b59b6',
      glow: 'rgba(155, 89, 182, 0.6)',
      gradient: 'linear-gradient(135deg, #4a0080 0%, #9b59b6 100%)'
    },
    leader: {
      name: "Nalyth Xil'raen",
      title: 'Matron',
      race: 'Drow',
      personality: ['calculating', 'patient', 'venomous'],
      portrait: '/assets/campaign/gauntlet/story/webp/gauntlet_xilraen_1.webp'
    },
    rival: 'zauvirr',
    affiliatedMerchant: 'velindra',
    icon: '🕷️',
    iconPath: '/assets/campaign/gauntlet/sponsors/icons/xilraen.webp',
    image: '/assets/campaign/gauntlet/story/webp/gauntlet_xilraen_1.webp',
    description: 'Masters of shadow magic and political intrigue. House Xil\'raen has ruled the underground arenas for centuries through cunning and forbidden arts.'
  },
  
  zauvirr: {
    id: 'zauvirr',
    name: 'House Zauvirr',
    shortName: 'Zauvirr',
    theme: 'Prestige & Perfection',
    colors: {
      primary: '#c0c0c0',
      secondary: '#7b68ee',
      glow: 'rgba(192, 192, 192, 0.6)',
      gradient: 'linear-gradient(135deg, #c0c0c0 0%, #7b68ee 100%)'
    },
    leader: {
      name: 'Valas Zauvirr',
      title: 'Lord',
      race: 'Drow',
      personality: ['arrogant', 'perfectionist', 'theatrical'],
      portrait: '/assets/campaign/gauntlet/story/webp/gauntlet_Zauvirr_1.webp'
    },
    rival: 'xilraen',
    affiliatedMerchant: 'zyraxis',
    icon: '⚔️',
    iconPath: '/assets/campaign/gauntlet/sponsors/icons/zauvirr.webp',
    image: '/assets/campaign/gauntlet/story/webp/gauntlet_Zauvirr_1.webp',
    description: 'The epitome of martial perfection. House Zauvirr believes combat is an art form, and only flawless execution deserves recognition.'
  },
  
  gloomforged: {
    id: 'gloomforged',
    name: 'Gloomforged Syndicate',
    shortName: 'Gloomforged',
    theme: 'Pragmatic Commerce',
    colors: {
      primary: '#4a4a4a',
      secondary: '#ff6b35',
      glow: 'rgba(255, 107, 53, 0.6)',
      gradient: 'linear-gradient(135deg, #4a4a4a 0%, #ff6b35 100%)'
    },
    leader: {
      name: 'Dranvek',
      title: 'Forge-Boss',
      race: 'Duergar',
      personality: ['pragmatic', 'shrewd', 'gruff'],
      portrait: '/assets/campaign/gauntlet/story/webp/gauntlet_gloomforged_syndicate_1.webp'
    },
    rival: 'emberbrand',
    affiliatedMerchant: 'brom',
    icon: '🔨',
    iconPath: '/assets/campaign/gauntlet/sponsors/icons/gloomforged.webp',
    image: '/assets/campaign/gauntlet/story/webp/gauntlet_gloomforged_syndicate_1.webp',
    description: 'A merchant guild that supplies the arena. The Gloomforged care only for profit and practical results, not glory.'
  },
  
  emberbrand: {
    id: 'emberbrand',
    name: 'Emberbrand Legion',
    shortName: 'Emberbrand',
    theme: 'Honor & Flame',
    colors: {
      primary: '#dc143c',
      secondary: '#ffd700',
      glow: 'rgba(220, 20, 60, 0.6)',
      gradient: 'linear-gradient(135deg, #dc143c 0%, #ffd700 100%)'
    },
    leader: {
      name: 'Ignivar Emberbrand',
      title: 'Commander',
      race: 'Fire Genasi',
      personality: ['honorable', 'fierce', 'direct'],
      portrait: '/assets/campaign/gauntlet/story/webp/gauntlet_emberbrand_legion_1.webp'
    },
    rival: 'gloomforged',
    affiliatedMerchant: null,
    icon: '🔥',
    iconPath: '/assets/campaign/gauntlet/sponsors/icons/emberbrand.webp',
    image: '/assets/campaign/gauntlet/story/webp/gauntlet_emberbrand_legion_1.webp',
    description: 'Warriors who fight with honor and flame. The Emberbrand Legion despises underhanded tactics and respects only honorable combat.'
  },
  
  deepbloom: {
    id: 'deepbloom',
    name: 'Deep Bloom Consortium',
    shortName: 'Deep Bloom',
    theme: 'Myconid Mysticism',
    colors: {
      primary: '#228b22',
      secondary: '#9932cc',
      glow: 'rgba(34, 139, 34, 0.6)',
      gradient: 'linear-gradient(135deg, #228b22 0%, #9932cc 100%)'
    },
    leader: {
      name: "Lyu'thaea",
      title: 'Sporemother',
      race: 'Myconid Sovereign',
      personality: ['serene', 'cryptic', 'patient'],
      portrait: '/assets/campaign/gauntlet/story/webp/gauntlet_deep_bloom_1.webp'
    },
    rival: 'obsidian',
    affiliatedMerchant: null,
    icon: '🍄',
    iconPath: '/assets/campaign/gauntlet/sponsors/icons/deepbloom.webp',
    image: '/assets/campaign/gauntlet/story/webp/gauntlet_deep_bloom_1.webp',
    description: 'A collective of myconid cultivators and druids. The Deep Bloom seeks harmony through the cycle of life and decay.'
  },
  
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Choir',
    shortName: 'Obsidian Choir',
    theme: 'Necrotic Liturgy',
    colors: {
      primary: '#1a1a2e',
      secondary: '#9b59b6',
      glow: 'rgba(155, 89, 182, 0.4)',
      gradient: 'linear-gradient(135deg, #1a1a2e 0%, #9b59b6 100%)'
    },
    leader: {
      name: 'Arruvien',
      title: 'Cantor-Prime',
      race: 'Undead Elf',
      personality: ['solemn', 'philosophical', 'morbid'],
      portrait: '/assets/campaign/gauntlet/story/webp/gauntlet_obsidian_choir_1.webp'
    },
    rival: 'deepbloom',
    affiliatedMerchant: null,
    icon: '💀',
    iconPath: '/assets/campaign/gauntlet/sponsors/icons/obsidian.webp',
    image: '/assets/campaign/gauntlet/story/webp/gauntlet_obsidian_choir_1.webp',
    description: 'Death cultists who see the arena as a sacred rite. The Obsidian Choir celebrates every kill as a hymn to entropy.'
  },
  
  crystal: {
    id: 'crystal',
    name: 'Crystal Court',
    shortName: 'Crystal Court',
    theme: 'Psionic Nobility',
    colors: {
      primary: '#00ced1',
      secondary: '#e6e6fa',
      glow: 'rgba(0, 206, 209, 0.6)',
      gradient: 'linear-gradient(135deg, #00ced1 0%, #e6e6fa 100%)'
    },
    leader: {
      name: 'Thaelynn',
      title: 'Arch-Crystallier',
      race: 'Mind Flayer Arcanist',
      personality: ['aloof', 'intellectual', 'condescending'],
      portrait: '/assets/campaign/gauntlet/story/webp/gauntlet_visit_mindflayer.webp'
    },
    rival: 'veins',
    affiliatedMerchant: null,
    icon: '💎',
    iconPath: '/assets/campaign/gauntlet/sponsors/icons/crystal.webp',
    image: '/assets/campaign/gauntlet/story/webp/gauntlet_crystalcourt_1.webp',
    description: 'Psionic aristocrats who view combat as beneath them, yet sponsor gladiators for political games. The Crystal Court judges harshly.'
  },
  
  veins: {
    id: 'veins',
    name: 'Veins of Stone',
    shortName: 'Veins of Stone',
    theme: 'Earth Patience',
    colors: {
      primary: '#8b4513',
      secondary: '#696969',
      glow: 'rgba(139, 69, 19, 0.6)',
      gradient: 'linear-gradient(135deg, #8b4513 0%, #696969 100%)'
    },
    leader: {
      name: 'Haruum',
      title: 'Boulder-Sage',
      race: 'Stone Giant Elder',
      personality: ['stoic', 'wise', 'immovable'],
      portrait: '/assets/campaign/gauntlet/story/webp/gauntlet_veins_of_stone_1.webp'
    },
    rival: 'crystal',
    affiliatedMerchant: null,
    icon: '🪨',
    iconPath: '/assets/campaign/gauntlet/sponsors/icons/veins.webp',
    image: '/assets/campaign/gauntlet/story/webp/gauntlet_veins_of_stone_1.webp',
    description: 'Ancient earth elementalists and stone giants. The Veins of Stone value endurance and resilience above all else.'
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// MISSION TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export const MISSION_TYPES = {
  // Kill-based missions
  kill: [
    {
      id: 'marked_target',
      name: 'The Marked Target',
      description: 'Land the killing blow on the strongest enemy',
      trigger: 'kill_highest_cr',
      difficulty: 'medium',
      rewards: { standing: 15, gold: 25 }
    },
    {
      id: 'first_blood',
      name: 'First Blood',
      description: 'Deal the first damage in combat',
      trigger: 'first_damage',
      difficulty: 'easy',
      rewards: { standing: 8, gold: 10 }
    },
    {
      id: 'executioner',
      name: 'The Executioner',
      description: 'Kill 3 or more enemies personally',
      trigger: 'kill_count_3',
      difficulty: 'hard',
      rewards: { standing: 20, gold: 40 }
    },
    {
      id: 'monster_slayer',
      name: 'Monster Slayer',
      description: 'Slay a creature with CR higher than your level',
      trigger: 'kill_higher_cr',
      difficulty: 'hard',
      rewards: { standing: 18, gold: 35 }
    }
  ],
  
  // Survival-based missions
  survival: [
    {
      id: 'blood_offering',
      name: 'Blood Offering',
      description: 'Take 50% or more of your max HP in damage and survive',
      trigger: 'damage_taken_50_percent',
      difficulty: 'medium',
      rewards: { standing: 12, item: 'potion_healing' }
    },
    {
      id: 'untouchable',
      name: 'The Untouchable',
      description: 'Finish combat without taking any damage',
      trigger: 'no_damage_taken',
      difficulty: 'very_hard',
      rewards: { standing: 25, gold: 60 }
    },
    {
      id: 'last_standing',
      name: 'Last One Standing',
      description: 'Be the last party member conscious at any point',
      trigger: 'last_conscious',
      difficulty: 'situational',
      rewards: { standing: 10, crowdFavor: 5 }
    },
    {
      id: 'death_defied',
      name: 'Death Defied',
      description: 'Drop to 0 HP and be revived during combat',
      trigger: 'revived_from_zero',
      difficulty: 'risky',
      rewards: { standing: 15, gold: 30 }
    }
  ],
  
  // Style-based missions
  style: [
    {
      id: 'showman',
      name: 'The Showman',
      description: 'Use the Showboat action 3 times during combat',
      trigger: 'showboat_count_3',
      difficulty: 'easy',
      rewards: { standing: 10, crowdFavor: 10 }
    },
    {
      id: 'critical_moment',
      name: 'Critical Moment',
      description: 'Land a critical hit on an attack',
      trigger: 'critical_hit',
      difficulty: 'luck',
      rewards: { standing: 8, gold: 15 }
    },
    {
      id: 'flawless_form',
      name: 'Flawless Form',
      description: 'Never miss an attack roll during combat',
      trigger: 'no_missed_attacks',
      difficulty: 'hard',
      rewards: { standing: 18, gold: 30 }
    },
    {
      id: 'crowd_pleaser',
      name: 'Crowd Pleaser',
      description: 'End combat with crowd favor above 75',
      trigger: 'high_crowd_favor',
      difficulty: 'medium',
      rewards: { standing: 12, crowdFavor: 8 }
    }
  ],
  
  // Tactical missions
  tactical: [
    {
      id: 'long_battle',
      name: 'The Long Watch',
      description: 'Extend combat to 10 or more rounds',
      trigger: 'combat_rounds_10',
      difficulty: 'team_dependent',
      rewards: { standing: 15, item: 'resistance_potion' }
    },
    {
      id: 'quick_victory',
      name: 'Swift Justice',
      description: 'End combat in 3 rounds or fewer',
      trigger: 'combat_rounds_max_3',
      difficulty: 'team_dependent',
      rewards: { standing: 15, gold: 35 }
    },
    {
      id: 'protector',
      name: 'The Protector',
      description: 'Use Help, Dodge, or healing on an ally',
      trigger: 'support_action',
      difficulty: 'easy',
      rewards: { standing: 8, crowdFavor: 3 }
    },
    {
      id: 'spell_master',
      name: 'Spell Master',
      description: 'Cast 5 or more spells during combat',
      trigger: 'spells_cast_5',
      difficulty: 'medium',
      rewards: { standing: 12, gold: 20 }
    }
  ]
};

// Faction-specific missions
export const FACTION_SPECIFIC_MISSIONS = {
  xilraen: [
    {
      id: 'shadows_grace',
      name: "Shadow's Grace",
      description: 'Win without taking any opportunity attacks',
      trigger: 'no_opportunity_attacks_taken',
      rewards: { standing: 15, gold: 25, item: 'boots_elvenkind' }
    },
    {
      id: 'poison_master',
      name: 'Venomous Victory',
      description: 'Kill an enemy with poison damage',
      trigger: 'poison_kill',
      rewards: { standing: 12, gold: 20 }
    }
  ],
  zauvirr: [
    {
      id: 'perfect_duel',
      name: 'Perfect Duel',
      description: 'Defeat an enemy in single combat (no ally damage to that enemy)',
      trigger: 'solo_kill',
      rewards: { standing: 18, gold: 30 }
    },
    {
      id: 'graceful_victory',
      name: 'Graceful Victory',
      description: 'Win without using any consumables',
      trigger: 'no_consumables',
      rewards: { standing: 12, gold: 20 }
    }
  ],
  emberbrand: [
    {
      id: 'blazing_oath',
      name: 'Blazing Oath',
      description: 'Deal fire damage at least once during combat',
      trigger: 'fire_damage_dealt',
      rewards: { standing: 12, gold: 20, item: 'alchemist_fire' }
    },
    {
      id: 'honorable_combat',
      name: 'Honorable Combat',
      description: 'Win without attacking any flanked or prone enemies',
      trigger: 'no_advantage_attacks',
      rewards: { standing: 20, gold: 40 }
    }
  ],
  gloomforged: [
    {
      id: 'efficient_victory',
      name: 'Efficient Victory',
      description: 'Win while spending less than 20 gold worth of resources',
      trigger: 'low_resource_usage',
      rewards: { standing: 15, gold: 50 }
    },
    {
      id: 'salvage_expert',
      name: 'Salvage Expert',
      description: 'Loot 3 or more items from enemies',
      trigger: 'items_looted_3',
      rewards: { standing: 10, gold: 25 }
    }
  ],
  deepbloom: [
    {
      id: 'natures_wrath',
      name: "Nature's Wrath",
      description: 'Deal poison or acid damage',
      trigger: 'nature_damage',
      rewards: { standing: 12, item: 'antitoxin' }
    },
    {
      id: 'peaceful_resolution',
      name: 'Peaceful Resolution',
      description: 'Cause an enemy to flee or surrender',
      trigger: 'enemy_fled',
      rewards: { standing: 18, gold: 30 }
    }
  ],
  obsidian: [
    {
      id: 'deaths_harvest',
      name: "Death's Harvest",
      description: 'Be present when 5 or more creatures die',
      trigger: 'witness_deaths_5',
      rewards: { standing: 15, gold: 25 }
    },
    {
      id: 'necrotic_touch',
      name: 'Necrotic Touch',
      description: 'Deal necrotic damage to an enemy',
      trigger: 'necrotic_damage',
      rewards: { standing: 12, gold: 20 }
    }
  ],
  crystal: [
    {
      id: 'psychic_dominance',
      name: 'Psychic Dominance',
      description: 'Deal psychic damage or impose a mental condition',
      trigger: 'psychic_effect',
      rewards: { standing: 15, gold: 30 }
    },
    {
      id: 'tactical_genius',
      name: 'Tactical Genius',
      description: 'Win combat without any party member falling unconscious',
      trigger: 'flawless_victory',
      rewards: { standing: 20, gold: 45 }
    }
  ],
  veins: [
    {
      id: 'immovable_object',
      name: 'Immovable Object',
      description: 'End combat in the same position you started',
      trigger: 'no_movement',
      rewards: { standing: 15, gold: 25 }
    },
    {
      id: 'endurance_test',
      name: 'Endurance Test',
      description: 'Take more than 100 total damage and survive',
      trigger: 'damage_taken_100',
      rewards: { standing: 18, gold: 35 }
    }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════
// DIALOGUE TREES
// ═══════════════════════════════════════════════════════════════════════════════

export const DIALOGUE_TREES = {
  xilraen: {
    greetings: {
      hostile: {
        text: "You dare approach House Xil'raen after your... failures? Lolth has little patience for the weak.",
        options: [
          { text: "I seek to make amends.", next: 'amends' },
          { text: "Your loss, spider-queen.", action: 'leave' }
        ]
      },
      neutral: {
        text: "Ah, the surfacers. Still breathing. How... unexpected.",
        options: [
          { text: "We're tougher than we look.", next: 'impressed' },
          { text: "Tell me about House Xil'raen.", next: 'lore_house' },
          { text: "I have a gift for you.", next: 'gift' },
          { text: "What missions do you have?", next: 'missions' },
          { text: "Farewell.", action: 'leave' }
        ]
      },
      friendly: {
        text: "My favorite gladiators return! Lolth's web draws you ever closer to our embrace.",
        options: [
          { text: "What can you tell me about the other sponsors?", next: 'lore_rivals' },
          { text: "I bring tribute.", next: 'gift' },
          { text: "Any special missions?", next: 'special_missions' },
          { text: "Until next time, Matron.", action: 'leave' }
        ]
      },
      favored: {
        text: "You honor our house with your presence, champion. Lolth herself takes notice of your victories.",
        options: [
          { text: "I seek access to your special wares.", next: 'exclusive_shop' },
          { text: "Information on our enemies.", next: 'enemy_intel' },
          { text: "Grant me your blessing for the next battle.", next: 'blessing' },
          { text: "I bring a worthy gift.", next: 'gift' },
          { text: "Nothing for now.", action: 'leave' }
        ]
      }
    },
    
    nodes: {
      amends: {
        text: "Amends? Words are wind in the Underdark. Only actions speak. Complete a mission for us, and perhaps... perhaps we may forget your transgressions.",
        options: [
          { text: "Show me what you need done.", next: 'missions' },
          { text: "I'll prove myself.", action: 'leave' }
        ]
      },
      
      impressed: {
        text: "Tough? Perhaps. But strength alone won't save you here. In the arena, cunning is the blade that finds the gap in armor.",
        effects: [{ type: 'standing', amount: 1 }],
        options: [
          { text: "I'm listening.", next: 'advice' },
          { text: "We'll see about that.", action: 'leave' }
        ]
      },
      
      lore_house: {
        text: "House Xil'raen has ruled these games for three centuries. Our mastery of shadow magic ensures our champions fight with advantages... others lack. We see in darkness, strike from shadow, and vanish before retaliation.",
        options: [
          { text: "What kind of advantages?", next: 'house_benefits' },
          { text: "Who are your rivals?", next: 'lore_rivals' },
          { text: "Interesting. Thank you.", action: 'leave' }
        ]
      },
      
      house_benefits: {
        text: "Those who serve us well receive potions that let you see in magical darkness. Poisons that silence screaming victims. Cloaks that drink in light itself. But such gifts are earned, not given.",
        options: [
          { text: "How do I earn them?", next: 'missions' },
          { text: "I understand.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "House Zauvirr. Peacocks preening for the crowd. They care more about looking good than winning. Their 'perfection' is a facade hiding weakness. Strike their pride, and they crumble.",
        effects: [{ type: 'knowledge', tag: 'zauvirr_weakness' }],
        options: [
          { text: "How can I exploit that?", next: 'rival_tactics' },
          { text: "What about the other factions?", next: 'other_factions' },
          { text: "Good to know.", action: 'leave' }
        ]
      },
      
      rival_tactics: {
        text: "Zauvirr champions hate to look foolish. Trip them, disarm them, knock them prone before the crowd. Their shame will break them faster than any blade.",
        effects: [{ type: 'knowledge', tag: 'combat_tip_zauvirr' }],
        options: [
          { text: "Useful advice. Thank you.", action: 'leave' }
        ]
      },
      
      other_factions: {
        text: "The Emberbrand are honorable fools - predictable. The Gloomforged care only for coin. The Deep Bloom are cryptic mushroom worshippers. The Obsidian Choir... they worship death itself. Dangerous fanatics. And the Crystal Court looks down on everyone from their psionic towers.",
        options: [
          { text: "Thank you for the insight.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "You bring tribute? How... thoughtful. Show me what you offer to House Xil'raen.",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "Prove your worth to House Xil'raen. Complete these tasks in the arena, and our favor grows. Fail, and... well, failure is its own punishment.",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "For our trusted allies, I have... special assignments. Tasks that require both skill and discretion. The rewards match the risk.",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "You've earned access to our private collection. Items the common merchants could never offer. Shadow-touched equipment for shadow-touched warriors.",
        action: 'open_faction_shop'
      },
      
      enemy_intel: {
        requirement: { standing: 50 },
        text: "You wish to know your enemies? Our spies have watched the other gladiators. I can tell you their weaknesses... for a price.",
        options: [
          { text: "What's the price?", next: 'intel_price' },
          { text: "Perhaps another time.", action: 'leave' }
        ]
      },
      
      intel_price: {
        text: "10 gold per enemy. A bargain for the difference between life and death, wouldn't you say?",
        options: [
          { text: "Worth every coin. (Pay 10 gold)", action: 'buy_intel', cost: 10 },
          { text: "Too rich for my blood.", action: 'leave' }
        ]
      },
      
      blessing: {
        requirement: { standing: 50 },
        text: "Kneel before me, and receive Lolth's blessing through her humble servant. The shadows will favor you in your next battle.",
        effects: [
          { type: 'standing', amount: -5 }
        ],
        options: [
          { text: "*Kneel and accept the blessing*", action: 'receive_blessing', blessing: 'shadow_blessing' },
          { text: "Perhaps another time.", action: 'leave' }
        ]
      },
      
      advice: {
        text: "Strike from shadow. Never let them see you coming. And if you must fight House Zauvirr's champions... aim for their pride first. It's their weakest point.",
        effects: [{ type: 'knowledge', tag: 'combat_tip' }],
        options: [
          { text: "Wise counsel. Thank you.", action: 'leave' }
        ]
      }
    }
  },
  
  emberbrand: {
    greetings: {
      hostile: {
        text: "You show your face here after dishonoring yourself? The Legion does not forgive cowardice easily.",
        options: [
          { text: "I'll prove my honor in the arena.", next: 'prove_honor' },
          { text: "Your approval means nothing to me.", action: 'leave' }
        ]
      },
      neutral: {
        text: "Hail, warrior. The flames of battle burn in your eyes. What brings you to the Emberbrand Legion?",
        options: [
          { text: "I seek glory in honorable combat.", next: 'honor_talk' },
          { text: "Tell me about the Legion.", next: 'lore_legion' },
          { text: "I have a gift for the Legion.", next: 'gift' },
          { text: "What missions do you have?", next: 'missions' },
          { text: "Until we meet in battle.", action: 'leave' }
        ]
      },
      friendly: {
        text: "Brother in arms! Your victories honor us all. The flames of your spirit burn bright!",
        options: [
          { text: "What do you know of our rivals?", next: 'lore_rivals' },
          { text: "I bring a worthy tribute.", next: 'gift' },
          { text: "Any special challenges?", next: 'special_missions' },
          { text: "Fight well, Commander.", action: 'leave' }
        ]
      },
      favored: {
        text: "Champion of flame! Your name is sung in our halls. You bring honor to all who fight alongside you.",
        options: [
          { text: "I wish to browse your armory.", next: 'exclusive_shop' },
          { text: "Bless my weapons for battle.", next: 'blessing' },
          { text: "I bring tribute worthy of heroes.", next: 'gift' },
          { text: "The honor is mine, Commander.", action: 'leave' }
        ]
      }
    },
    
    nodes: {
      prove_honor: {
        text: "Actions speak louder than words. Complete a mission with honor - no poison, no backstabbing, no cowardice - and we shall see.",
        options: [
          { text: "Show me what you need.", next: 'missions' },
          { text: "I will return victorious.", action: 'leave' }
        ]
      },
      
      honor_talk: {
        text: "Then you understand what we value! Meet your enemy face to face. No tricks, no poison, no striking from shadow. Let skill and courage decide the victor!",
        effects: [{ type: 'standing', amount: 2 }],
        options: [
          { text: "That is how I fight.", next: 'missions' },
          { text: "A noble philosophy.", action: 'leave' }
        ]
      },
      
      lore_legion: {
        text: "The Emberbrand Legion was forged in the Elemental Plane of Fire. We brought that flame to these dark caverns. We fight with honor, die with glory, and despise those who rely on tricks and shadows.",
        options: [
          { text: "Who are your rivals?", next: 'lore_rivals' },
          { text: "What rewards do you offer?", next: 'rewards_talk' },
          { text: "A proud tradition.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "The Gloomforged Syndicate. Merchants and cowards who would sell their own mothers for profit. They equip assassins and backstabbers. No honor among those grey-skinned schemers.",
        effects: [{ type: 'knowledge', tag: 'gloomforged_weakness' }],
        options: [
          { text: "How do I defeat their champions?", next: 'rival_tactics' },
          { text: "Noted. Thank you.", action: 'leave' }
        ]
      },
      
      rival_tactics: {
        text: "Gloomforged fighters rely on gear and tricks. Disarm them, destroy their gadgets, and they're helpless. Also, they're cowards - press hard and they'll flee.",
        effects: [{ type: 'knowledge', tag: 'combat_tip_gloomforged' }],
        options: [
          { text: "I'll remember that.", action: 'leave' }
        ]
      },
      
      rewards_talk: {
        text: "Weapons kissed by flame. Armor forged in elemental fire. Potions that let you breathe flames like a dragon. All these and more for those who fight with honor.",
        options: [
          { text: "How do I earn them?", next: 'missions' },
          { text: "Impressive.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "A tribute to the Legion? Show me what you bring. We value weapons, trophies of honorable battle, and items of fire.",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "The Legion offers missions to those who would prove their honor. Complete them, and our favor grows. But remember - HOW you complete them matters as much as completing them at all.",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "For true warriors, we have challenges that would break lesser fighters. Feats of honor that will be remembered for generations.",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "The Legion's armory is open to you. Weapons and armor forged in elemental fire, meant for heroes.",
        action: 'open_faction_shop'
      },
      
      blessing: {
        requirement: { standing: 50 },
        text: "Hold forth your weapon. I shall speak the words of flame, and your blade will burn with righteous fire for one battle.",
        effects: [
          { type: 'standing', amount: -5 }
        ],
        options: [
          { text: "*Present your weapon*", action: 'receive_blessing', blessing: 'flame_blessing' },
          { text: "Perhaps later.", action: 'leave' }
        ]
      }
    }
  },
  
  zauvirr: {
    greetings: {
      hostile: {
        text: "Your presence offends my senses. Your technique is sloppy, your form is abysmal. Why do you waste my time?",
        options: [
          { text: "I'll prove my worth in the arena.", next: 'prove_worth' },
          { text: "Your standards mean nothing to me.", action: 'leave' }
        ]
      },
      neutral: {
        text: "Ah, another gladiator seeking perfection. Your form could use... considerable work, but perhaps there is potential.",
        options: [
          { text: "Teach me to fight with grace.", next: 'style_talk' },
          { text: "Tell me about House Zauvirr.", next: 'lore_house' },
          { text: "I have a gift worthy of your house.", next: 'gift' },
          { text: "What missions do you have?", next: 'missions' },
          { text: "Farewell.", action: 'leave' }
        ]
      },
      friendly: {
        text: "Welcome, promising one! Your technique improves with each battle. House Zauvirr sees greatness in you.",
        options: [
          { text: "What do you know of our rivals?", next: 'lore_rivals' },
          { text: "I bring a tribute of artistry.", next: 'gift' },
          { text: "Any elite challenges?", next: 'special_missions' },
          { text: "Until next we meet, Lord.", action: 'leave' }
        ]
      },
      favored: {
        text: "My champion returns! Every movement you make in the arena is poetry. You bring honor to House Zauvirr.",
        options: [
          { text: "I wish to view your private collection.", next: 'exclusive_shop' },
          { text: "Grant me your blessing of perfection.", next: 'blessing' },
          { text: "I bring a masterwork offering.", next: 'gift' },
          { text: "The honor is mine, Lord.", action: 'leave' }
        ]
      }
    },
    
    nodes: {
      prove_worth: {
        text: "Words are meaningless. Beauty is found in action. Complete a mission with flawless execution, and I may reconsider my assessment.",
        options: [
          { text: "Show me the mission.", next: 'missions' },
          { text: "I will not disappoint.", action: 'leave' }
        ]
      },
      
      style_talk: {
        text: "Grace under pressure. Economy of motion. Every strike should be both lethal and beautiful. That is the Zauvirr way.",
        effects: [{ type: 'standing', amount: 1 }],
        options: [
          { text: "What techniques do you favor?", next: 'techniques' },
          { text: "I understand. Thank you.", action: 'leave' }
        ]
      },
      
      techniques: {
        text: "Precision over power. Target weak points. Never waste a movement. And above all - never look desperate or sloppy, even when wounded.",
        effects: [{ type: 'knowledge', tag: 'combat_tip_precision' }],
        options: [
          { text: "Wisdom I will apply.", action: 'leave' }
        ]
      },
      
      lore_house: {
        text: "House Zauvirr has produced more arena champions than any other house. We believe combat is an art form. Every kill should be a masterpiece, every dodge a dance.",
        options: [
          { text: "Who are your rivals?", next: 'lore_rivals' },
          { text: "What rewards do you offer?", next: 'rewards_talk' },
          { text: "An impressive legacy.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "House Xil'raen. Shadow-lurking cowards who strike from behind. They have no honor, no artistry. Their victories are hollow tricks. A true warrior faces their opponent.",
        effects: [{ type: 'knowledge', tag: 'xilraen_weakness' }],
        options: [
          { text: "How do I counter their tactics?", next: 'rival_tactics' },
          { text: "Noted. Thank you.", action: 'leave' }
        ]
      },
      
      rival_tactics: {
        text: "Xil'raen fighters rely on surprise and darkness. Force them into the light. Make them fight you directly. They crumble when they cannot hide.",
        effects: [{ type: 'knowledge', tag: 'combat_tip_xilraen' }],
        options: [
          { text: "Excellent advice.", action: 'leave' }
        ]
      },
      
      rewards_talk: {
        text: "Elegant weapons, balanced perfectly. Armor that enhances your form rather than hindering it. And training that will make you a true artist of death.",
        options: [
          { text: "How do I earn them?", next: 'missions' },
          { text: "Impressive.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "An offering? Let me see if it meets our standards of beauty and craftsmanship.",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "Prove your artistry in the arena. Complete these challenges with grace and precision, and House Zauvirr shall recognize your worth.",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "For those who have demonstrated true elegance, we have challenges that will test the limits of your art.",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "You have earned access to our finest creations. Weapons and armor crafted by master artisans for true champions.",
        action: 'open_faction_shop'
      },
      
      blessing: {
        requirement: { standing: 50 },
        text: "Kneel, champion. Let the spirit of perfection flow through you. Your next battle shall be a masterwork.",
        effects: [
          { type: 'standing', amount: -5 }
        ],
        options: [
          { text: "*Accept the blessing*", action: 'receive_blessing', blessing: 'perfection_blessing' },
          { text: "Perhaps later.", action: 'leave' }
        ]
      }
    }
  },
  
  deepbloom: {
    greetings: {
      hostile: {
        text: "...the spores remember your transgressions... the cycle was disrupted... return when harmony is restored...",
        options: [
          { text: "I seek to restore balance.", next: 'restore_balance' },
          { text: "I care nothing for your cycles.", action: 'leave' }
        ]
      },
      neutral: {
        text: "...welcome, creature of flesh... the mycelium network has observed you... you carry the scent of potential...",
        options: [
          { text: "What is the Deep Bloom?", next: 'lore_bloom' },
          { text: "I bring an offering to the network.", next: 'gift' },
          { text: "What missions do you have?", next: 'missions' },
          { text: "Farewell, Sporemother.", action: 'leave' }
        ]
      },
      friendly: {
        text: "...the roots whisper your name... you have nurtured the cycle... the Bloom is pleased...",
        options: [
          { text: "Tell me of your rivals.", next: 'lore_rivals' },
          { text: "I bring nutrients for the network.", next: 'gift' },
          { text: "Are there greater challenges?", next: 'special_missions' },
          { text: "May the cycle continue.", action: 'leave' }
        ]
      },
      favored: {
        text: "...champion of decay and renewal... you understand the sacred truth... all ends become new beginnings...",
        options: [
          { text: "I seek your sacred gifts.", next: 'exclusive_shop' },
          { text: "Grant me the Sporemother's blessing.", next: 'blessing' },
          { text: "I bring a rare offering.", next: 'gift' },
          { text: "The cycle turns eternal.", action: 'leave' }
        ]
      }
    },
    
    nodes: {
      restore_balance: {
        text: "...the cycle demands action, not words... prove you understand decay breeds renewal... complete a task for the Bloom...",
        options: [
          { text: "What must I do?", next: 'missions' },
          { text: "I will prove myself.", action: 'leave' }
        ]
      },
      
      lore_bloom: {
        text: "...we are the Deep Bloom Consortium... cultivators of sacred fungi... we see death not as ending, but as transformation... the arena feeds the cycle...",
        options: [
          { text: "Who opposes the cycle?", next: 'lore_rivals' },
          { text: "What blessings do you offer?", next: 'rewards_talk' },
          { text: "A profound philosophy.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "...the Obsidian Choir... they worship death as finality... they do not understand... death is not the end, but a doorway... their vision is incomplete...",
        effects: [{ type: 'knowledge', tag: 'obsidian_weakness' }],
        options: [
          { text: "How do I defeat them?", next: 'rival_tactics' },
          { text: "An interesting perspective.", action: 'leave' }
        ]
      },
      
      rival_tactics: {
        text: "...the Choir fears true renewal... their undead cannot regenerate, cannot grow... use nature's power... poison, acid, the living forces they have abandoned...",
        effects: [{ type: 'knowledge', tag: 'combat_tip_obsidian' }],
        options: [
          { text: "The cycle will triumph.", action: 'leave' }
        ]
      },
      
      rewards_talk: {
        text: "...healing salves grown from sacred spores... potions that grant regeneration... armor woven from living fungi that mends itself...",
        options: [
          { text: "How do I earn them?", next: 'missions' },
          { text: "Fascinating.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "...the network accepts your offering... let us see what nutrients you bring to the cycle...",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "...serve the cycle... complete these tasks and the Bloom shall recognize your worth...",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "...the deep roots have greater tasks... challenges that require true understanding of decay and renewal...",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "...the inner garden opens to you... sacred spores and regenerative gifts await...",
        action: 'open_faction_shop'
      },
      
      blessing: {
        requirement: { standing: 50 },
        text: "...breathe deep, champion... let the spores enter you... feel the cycle's power flow through your flesh...",
        effects: [
          { type: 'standing', amount: -5 }
        ],
        options: [
          { text: "*Inhale the sacred spores*", action: 'receive_blessing', blessing: 'spore_blessing' },
          { text: "Perhaps another time.", action: 'leave' }
        ]
      }
    }
  },
  
  obsidian: {
    greetings: {
      hostile: {
        text: "You have offended the Choir. Death shall not be mocked. Leave, or become our next hymn.",
        options: [
          { text: "I wish to atone.", next: 'atone' },
          { text: "I fear not your death cult.", action: 'leave' }
        ]
      },
      neutral: {
        text: "Welcome to the Obsidian Choir. We sing the songs of endings. Every death in the arena is a verse in our eternal hymn.",
        options: [
          { text: "Tell me of your faith.", next: 'lore_choir' },
          { text: "I bring an offering to entropy.", next: 'gift' },
          { text: "What missions do you have?", next: 'missions' },
          { text: "Farewell, Cantor.", action: 'leave' }
        ]
      },
      friendly: {
        text: "The faithful returns. You have added many verses to our hymn. Death smiles upon your work.",
        options: [
          { text: "Who are your rivals?", next: 'lore_rivals' },
          { text: "I bring tribute to entropy.", next: 'gift' },
          { text: "Any greater challenges?", next: 'special_missions' },
          { text: "May death be swift.", action: 'leave' }
        ]
      },
      favored: {
        text: "Our dark champion! Your kills echo through eternity. The Choir sings your praises in every dirge.",
        options: [
          { text: "I seek your necrotic gifts.", next: 'exclusive_shop' },
          { text: "Grant me death's blessing.", next: 'blessing' },
          { text: "I bring a worthy sacrifice.", next: 'gift' },
          { text: "Until death unites us all.", action: 'leave' }
        ]
      }
    },
    
    nodes: {
      atone: {
        text: "Atonement is simple. Kill. Every death you deliver is a prayer. Fill the arena with corpses, and we shall forgive.",
        options: [
          { text: "What must I do?", next: 'missions' },
          { text: "Death shall be delivered.", action: 'leave' }
        ]
      },
      
      lore_choir: {
        text: "We are the Obsidian Choir. We understand the universe's ultimate truth: all things end. We celebrate that ending. The arena is our cathedral, and every death is sacred.",
        options: [
          { text: "Who opposes your faith?", next: 'lore_rivals' },
          { text: "What gifts does death offer?", next: 'rewards_talk' },
          { text: "A dark philosophy.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "The Deep Bloom Consortium. They believe in 'renewal' and 'cycles.' Fools. Death is not a doorway - it is the destination. Their regeneration is an affront to entropy.",
        effects: [{ type: 'knowledge', tag: 'deepbloom_weakness' }],
        options: [
          { text: "How do I defeat them?", next: 'rival_tactics' },
          { text: "Understood.", action: 'leave' }
        ]
      },
      
      rival_tactics: {
        text: "Burn them. Necrotic energy. Cold damage. Anything that prevents their obscene regeneration. Stop the cycle permanently.",
        effects: [{ type: 'knowledge', tag: 'combat_tip_deepbloom' }],
        options: [
          { text: "Death shall be final.", action: 'leave' }
        ]
      },
      
      rewards_talk: {
        text: "Weapons that drain life. Armor that feeds on dying souls. Scrolls of death magic. And for the truly devoted... glimpses beyond the veil.",
        options: [
          { text: "How do I earn them?", next: 'missions' },
          { text: "Intriguing.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "An offering to entropy? Show me what you sacrifice to the great darkness.",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "Deliver death in our name. Each kill is a prayer. Complete these tasks, and the Choir shall reward you.",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "For the truly devoted, we have sacred tasks. Challenges that will write your name in the book of endings.",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "The reliquary opens to you. Artifacts touched by death itself await.",
        action: 'open_faction_shop'
      },
      
      blessing: {
        requirement: { standing: 50 },
        text: "Kneel before the altar. Let the cold touch of death flow through you. In your next battle, your kills shall feed your soul.",
        effects: [
          { type: 'standing', amount: -5 }
        ],
        options: [
          { text: "*Accept death's embrace*", action: 'receive_blessing', blessing: 'death_blessing' },
          { text: "Not yet.", action: 'leave' }
        ]
      }
    }
  },
  
  crystal: {
    greetings: {
      hostile: {
        text: "*A telepathic pulse of cold disdain* Your mind is chaotic. Undisciplined. You are beneath our notice.",
        options: [
          { text: "I will prove my mental discipline.", next: 'prove_discipline' },
          { text: "I need nothing from mind-flayers.", action: 'leave' }
        ]
      },
      neutral: {
        text: "*A measured telepathic voice* We observe you, gladiator. Your thoughts betray... potential. Perhaps worth cultivating.",
        options: [
          { text: "Tell me of the Crystal Court.", next: 'lore_court' },
          { text: "I bring a gift of intellect.", next: 'gift' },
          { text: "What missions do you have?", next: 'missions' },
          { text: "Farewell, Arch-Crystallier.", action: 'leave' }
        ]
      },
      friendly: {
        text: "*Warm telepathic acknowledgment* Your tactical brilliance pleases us. The Court finds your mind... intriguing.",
        options: [
          { text: "Who are your rivals?", next: 'lore_rivals' },
          { text: "I bring mental tribute.", next: 'gift' },
          { text: "Any greater challenges?", next: 'special_missions' },
          { text: "May your thoughts remain clear.", action: 'leave' }
        ]
      },
      favored: {
        text: "*A symphony of telepathic approval* Champion of the intellect! Your tactical genius echoes through our crystal halls.",
        options: [
          { text: "I seek psionic artifacts.", next: 'exclusive_shop' },
          { text: "Grant me your mental blessing.", next: 'blessing' },
          { text: "I bring a worthy mental offering.", next: 'gift' },
          { text: "The pleasure is mine, Arch-Crystallier.", action: 'leave' }
        ]
      }
    },
    
    nodes: {
      prove_discipline: {
        text: "*Cold telepathic probe* Discipline is proven through action, not words. Complete a tactical challenge perfectly. Then we shall reassess.",
        options: [
          { text: "What must I do?", next: 'missions' },
          { text: "I will prove myself.", action: 'leave' }
        ]
      },
      
      lore_court: {
        text: "*Information streams into your mind* The Crystal Court represents psionic nobility. We find physical combat beneath us, yet sponsor gladiators for political influence. We seek those with mental strength.",
        options: [
          { text: "Who opposes the Court?", next: 'lore_rivals' },
          { text: "What rewards do you offer?", next: 'rewards_talk' },
          { text: "Fascinating.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "*Disdainful telepathic pulse* The Veins of Stone. Brutes who think with their muscles. They value endurance over intelligence. Predictable. Boring. Easily outmaneuvered.",
        effects: [{ type: 'knowledge', tag: 'veins_weakness' }],
        options: [
          { text: "How do I defeat them?", next: 'rival_tactics' },
          { text: "Good to know.", action: 'leave' }
        ]
      },
      
      rival_tactics: {
        text: "*Tactical data floods your mind* The stone-lovers are slow. Use mobility, ranged attacks, and mental assaults. They cannot resist what they cannot touch or comprehend.",
        effects: [{ type: 'knowledge', tag: 'combat_tip_veins' }],
        options: [
          { text: "Superior tactics win.", action: 'leave' }
        ]
      },
      
      rewards_talk: {
        text: "*Images of power* Psionic focus crystals. Circlets that ward the mind. Weapons that cut with thought as well as steel. Mental superiority made manifest.",
        options: [
          { text: "How do I earn them?", next: 'missions' },
          { text: "Impressive.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "*Curious telepathic probe* An offering to the Court? Let us examine what you bring to our collection.",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "*Mission parameters download* Demonstrate tactical superiority. Complete these challenges, and the Court shall reward your intellect.",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "*Complex strategic scenarios form in your mind* For the mentally gifted, we have challenges that require true tactical genius.",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "*The crystal vault opens in your mind* Our most powerful psionic artifacts await those with the mental fortitude to wield them.",
        action: 'open_faction_shop'
      },
      
      blessing: {
        requirement: { standing: 50 },
        text: "*Psionic energy gathers* Open your mind, champion. Let the crystalline clarity flow through you. Your next battle shall be fought on two fronts - physical and mental.",
        effects: [
          { type: 'standing', amount: -5 }
        ],
        options: [
          { text: "*Open your mind to the psionic blessing*", action: 'receive_blessing', blessing: 'crystal_blessing' },
          { text: "Perhaps later.", action: 'leave' }
        ]
      }
    }
  },
  
  veins: {
    greetings: {
      hostile: {
        text: "...you showed weakness... the mountain does not forgive... prove your endurance, or be crushed...",
        options: [
          { text: "I will prove my strength.", next: 'prove_endurance' },
          { text: "I fear no stone.", action: 'leave' }
        ]
      },
      neutral: {
        text: "...welcome, small one... I am Haruum... the mountain watches all who enter the arena... do you have the patience of stone?",
        options: [
          { text: "Tell me of the Veins of Stone.", next: 'lore_veins' },
          { text: "I bring a gift from the earth.", next: 'gift' },
          { text: "What missions do you have?", next: 'missions' },
          { text: "Farewell, Boulder-Sage.", action: 'leave' }
        ]
      },
      friendly: {
        text: "...you return... like water that shapes stone over centuries... your persistence honors us...",
        options: [
          { text: "Who are your rivals?", next: 'lore_rivals' },
          { text: "I bring tribute from deep earth.", next: 'gift' },
          { text: "Any greater challenges?", next: 'special_missions' },
          { text: "May the stone endure.", action: 'leave' }
        ]
      },
      favored: {
        text: "...champion of patience... you have the heart of the mountain... immovable, eternal...",
        options: [
          { text: "I seek your earthen gifts.", next: 'exclusive_shop' },
          { text: "Grant me the mountain's blessing.", next: 'blessing' },
          { text: "I bring a worthy stone tribute.", next: 'gift' },
          { text: "The mountain stands forever.", action: 'leave' }
        ]
      }
    },
    
    nodes: {
      prove_endurance: {
        text: "...endurance is proven in the arena... stand fast... take the blows... survive... that is the way of stone...",
        options: [
          { text: "What must I do?", next: 'missions' },
          { text: "I will not break.", action: 'leave' }
        ]
      },
      
      lore_veins: {
        text: "...we are the Veins of Stone... earth elementalists and stone giants... we have watched the arena for ten thousand years... patience and endurance are our virtues...",
        options: [
          { text: "Who opposes you?", next: 'lore_rivals' },
          { text: "What rewards do you offer?", next: 'rewards_talk' },
          { text: "A patient philosophy.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "...the Crystal Court... they think too quickly... act before thinking... their psionics are impressive but brittle... one solid blow shatters their focus...",
        effects: [{ type: 'knowledge', tag: 'crystal_weakness' }],
        options: [
          { text: "How do I defeat them?", next: 'rival_tactics' },
          { text: "Interesting.", action: 'leave' }
        ]
      },
      
      rival_tactics: {
        text: "...close the distance... they fear melee... once in range, their mental tricks falter... be the unstoppable force that crushes their concentration...",
        effects: [{ type: 'knowledge', tag: 'combat_tip_crystal' }],
        options: [
          { text: "Solid advice.", action: 'leave' }
        ]
      },
      
      rewards_talk: {
        text: "...armor heavy as the mountain... potions that harden skin to granite... shields that have never been broken... the gifts of patience and protection...",
        options: [
          { text: "How do I earn them?", next: 'missions' },
          { text: "Impressive.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "...you bring tribute?... let us see what the earth has provided...",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "...prove your endurance... stand fast, survive, protect... complete these tasks and the mountain shall reward you...",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "...for those with true patience... greater trials await... tests that would break lesser warriors...",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "...the deep vaults open... armor and weapons forged in the heart of the mountain...",
        action: 'open_faction_shop'
      },
      
      blessing: {
        requirement: { standing: 50 },
        text: "...place your hand upon the stone... feel the mountain's eternal strength flow through you... in your next battle, you shall be immovable...",
        effects: [
          { type: 'standing', amount: -5 }
        ],
        options: [
          { text: "*Touch the sacred stone*", action: 'receive_blessing', blessing: 'stone_blessing' },
          { text: "Another time.", action: 'leave' }
        ]
      }
    }
  },
  
  gloomforged: {
    greetings: {
      hostile: {
        text: "Bah. You cost us money last time. What do you want?",
        options: [
          { text: "I have gold to make up for it.", next: 'pay_debt' },
          { text: "Your loss.", action: 'leave' }
        ]
      },
      neutral: {
        text: "Another customer. Good. What do you need? We've got weapons, armor, potions... everything has a price.",
        options: [
          { text: "Tell me about the Syndicate.", next: 'lore_syndicate' },
          { text: "I have something valuable for you.", next: 'gift' },
          { text: "What jobs are available?", next: 'missions' },
          { text: "Just browsing.", action: 'leave' }
        ]
      },
      friendly: {
        text: "Ah, a reliable customer! Your gold spends well here. What can we do for you?",
        options: [
          { text: "Any tips on the competition?", next: 'lore_rivals' },
          { text: "I've got goods to sell.", next: 'gift' },
          { text: "Special contracts available?", next: 'special_missions' },
          { text: "Good doing business.", action: 'leave' }
        ]
      },
      favored: {
        text: "Our best customer! We've set aside some special merchandise just for you. Premium quality, premium prices... well, discounted for you.",
        options: [
          { text: "Show me the good stuff.", next: 'exclusive_shop' },
          { text: "I need information.", next: 'buy_info' },
          { text: "I've brought valuable trade goods.", next: 'gift' },
          { text: "Maybe later.", action: 'leave' }
        ]
      }
    },
    
    nodes: {
      pay_debt: {
        text: "Gold talks. 25 gold and we'll call it even.",
        options: [
          { text: "Here's 25 gold. (Pay 25gp)", action: 'pay_debt', cost: 25 },
          { text: "Too steep.", action: 'leave' }
        ]
      },
      
      lore_syndicate: {
        text: "We're merchants. We make weapons, we sell weapons, we don't care who uses them. Arena needs equipment, we provide it. Simple commerce, nothing personal.",
        options: [
          { text: "Who are your competitors?", next: 'lore_rivals' },
          { text: "What can you offer me?", next: 'rewards_talk' },
          { text: "Fair enough.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "Emberbrand Legion. Idiots who think 'honor' is worth more than gold. They refuse to sell to anyone they deem 'dishonorable'. Bad for business. Their loss is our profit.",
        effects: [{ type: 'knowledge', tag: 'emberbrand_weakness' }],
        options: [
          { text: "How do I beat their fighters?", next: 'rival_tactics' },
          { text: "Interesting.", action: 'leave' }
        ]
      },
      
      rival_tactics: {
        text: "Emberbrand warriors are predictable. They'll always attack head-on, never use poison or flanking. Exploit that. Also, insult their honor mid-fight - they'll make mistakes when angry.",
        effects: [{ type: 'knowledge', tag: 'combat_tip_emberbrand' }],
        options: [
          { text: "Useful. Thanks.", action: 'leave' }
        ]
      },
      
      rewards_talk: {
        text: "Quality equipment at fair prices. Work with us, and those prices get even better. Plus access to... special inventory. Things you won't find anywhere else.",
        options: [
          { text: "What kind of work?", next: 'missions' },
          { text: "I'll keep that in mind.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "Selling something? Let me see the merchandise. We pay fair prices for quality goods.",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "We've got contracts. Complete them, earn coin and credit. Efficiency matters - waste less resources, bigger bonus.",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "Got some high-value contracts. Bigger risk, bigger payout. Interested?",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "Premium inventory, just for you. Best equipment we make.",
        action: 'open_faction_shop'
      },
      
      buy_info: {
        requirement: { standing: 50 },
        text: "Information costs. 15 gold for intel on the next wave's monsters.",
        options: [
          { text: "Pay 15 gold for intel", action: 'buy_intel', cost: 15 },
          { text: "Too expensive.", action: 'leave' }
        ]
      }
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// STANDING THRESHOLDS & REWARDS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Standing System (0-100 Scale):
 * - Range: 0 (minimum, locked) to 100 (maximum, champion)
 * - Starting value: 10 (Cold)
 * - Face-to-face access: 10+ standing required
 * - Below 10: faction dismisses/ignores the party (Locked)
 * 
 * At locked standing (0-9):
 * - Faction won't accept meetings
 * - Party is viewed as unknown or threat
 * - Must regain favor through events/research before meeting again
 */
export const STANDING_CONSTANTS = {
  MINIMUM: 0,
  MAXIMUM: 100,
  STARTING: 0,
  ACCESS_THRESHOLD: 10,           // Face-to-face meetings unlocked (Cold or above)
  DISMISSED_THRESHOLD: 9,         // At or below 9 = dismissed (Locked)
  FACTION_MISSIONS_THRESHOLD: 25, // Faction-specific missions (Interested)
  BONUS_MISSION_THRESHOLD: 50,    // +1 bonus mission choice (Respected)
  ELITE_MISSIONS_THRESHOLD: 65,   // Tier 2 elite missions (Honored)
  CHAMPION_THRESHOLD: 80          // Champion status with blessings
};

export const STANDING_THRESHOLDS = {
  hostile: { min: -10, max: -1, label: 'Hostile', color: '#dc143c', icon: '⚔️', description: 'Faction opposes you' },
  unknown: { min: 0, max: 9, label: 'Unknown', color: '#808080', icon: '❓', description: 'Build reputation' },
  cold: { min: 10, max: 24, label: 'Cold', color: '#94a3b8', icon: '❄️', description: 'Basic access only' },
  interested: { min: 25, max: 49, label: 'Interested', color: '#4169e1', icon: '👁', description: 'Offers basic missions' },
  respected: { min: 50, max: 64, label: 'Respected', color: '#49a', icon: '⭐', description: 'Trusted ally' },
  honored: { min: 65, max: 79, label: 'Honored', color: '#9b59b6', icon: '💜', description: 'Elite access granted' },
  champion: { min: 80, max: 100, label: 'Champion', color: '#ffd700', icon: '👑', description: 'Faction champion' }
};

export const getStandingLevel = (standing) => {
  if (standing < 0) return 'hostile';
  if (standing < 10) return 'unknown';
  if (standing < 25) return 'cold';
  if (standing < 50) return 'interested';
  if (standing < 65) return 'respected';
  if (standing < 80) return 'honored';
  return 'champion';
};

/**
 * Check if a player has face-to-face access to a faction
 * Requires positive standing (>= 1)
 */
export const hasFactionAccess = (standing) => {
  return standing >= STANDING_CONSTANTS.ACCESS_THRESHOLD;
};

/**
 * Check if a faction dismisses/ignores the party
 * Standing <= 0 means dismissed
 */
export const isFactionDismissive = (standing) => {
  return standing <= STANDING_CONSTANTS.DISMISSED_THRESHOLD;
};

/**
 * Get the dismissal message based on standing level
 */
export const getDismissalMessage = (standing, factionId) => {
  const level = getStandingLevel(standing);
  const faction = FACTION_DATA[factionId];
  const name = faction?.shortName || 'This faction';
  
  switch (level) {
    case 'hostile':
      return `${name} considers you a threat. Guards block your approach.`;
    case 'despised':
      return `${name} refuses all contact. You are not welcome here.`;
    case 'dismissed':
      return `${name} dismisses you with a wave. Prove your worth elsewhere first.`;
    case 'indifferent':
      return `${name} has no interest in you. Complete events to gain their attention.`;
    default:
      return null;
  }
};

/**
 * Get the progress toward face-to-face access (0-100%)
 * For dismissed factions, shows progress from current standing to 1
 */
export const getAccessProgress = (standing) => {
  if (standing >= STANDING_CONSTANTS.ACCESS_THRESHOLD) return 100;
  // Progress from -10 to 1 (11 steps total)
  const normalized = standing + 10; // Convert -10..0 to 0..10
  return Math.round((normalized / 11) * 100);
};

/**
 * Get what standing is needed to regain access
 */
export const getStandingToRegainAccess = (standing) => {
  if (standing >= STANDING_CONSTANTS.ACCESS_THRESHOLD) return 0;
  return STANDING_CONSTANTS.ACCESS_THRESHOLD - standing;
};

export const getStandingLabel = (standing) => {
  const level = getStandingLevel(standing);
  return STANDING_THRESHOLDS[level].label;
};

export const getStandingColor = (standing) => {
  const level = getStandingLevel(standing);
  return STANDING_THRESHOLDS[level].color;
};

export const getStandingIcon = (standing) => {
  const level = getStandingLevel(standing);
  return STANDING_THRESHOLDS[level].icon;
};

/**
 * Get what's unlocked at current standing
 */
export const getUnlockedFeatures = (standing) => {
  return {
    faceToFace: standing >= STANDING_CONSTANTS.ACCESS_THRESHOLD,
    factionMissions: standing >= STANDING_CONSTANTS.FACTION_MISSIONS_THRESHOLD,
    bonusMission: standing >= STANDING_CONSTANTS.BONUS_MISSION_THRESHOLD,
    eliteMissions: standing >= STANDING_CONSTANTS.ELITE_MISSIONS_THRESHOLD,
    champion: standing >= STANDING_CONSTANTS.CHAMPION_THRESHOLD
  };
};

/**
 * Get the next milestone and progress toward it
 */
export const getNextMilestone = (standing) => {
  const milestones = [
    { threshold: STANDING_CONSTANTS.ACCESS_THRESHOLD, label: 'Face-to-Face Access', icon: '🤝' },
    { threshold: STANDING_CONSTANTS.FACTION_MISSIONS_THRESHOLD, label: 'Faction Missions', icon: '📜' },
    { threshold: STANDING_CONSTANTS.BONUS_MISSION_THRESHOLD, label: 'Bonus Mission', icon: '➕' },
    { threshold: STANDING_CONSTANTS.ELITE_MISSIONS_THRESHOLD, label: 'Elite Missions', icon: '⭐' },
    { threshold: STANDING_CONSTANTS.CHAMPION_THRESHOLD, label: 'Champion Status', icon: '👑' }
  ];
  
  for (const milestone of milestones) {
    if (standing < milestone.threshold) {
      return {
        ...milestone,
        current: standing,
        progress: Math.round((standing / milestone.threshold) * 100)
      };
    }
  }
  
  // Already at max
  return {
    threshold: STANDING_CONSTANTS.MAXIMUM,
    label: 'Maximum Standing',
    icon: '🏆',
    current: standing,
    progress: 100
  };
};

// ═══════════════════════════════════════════════════════════════════════════════
// FACTION REWARDS
// ═══════════════════════════════════════════════════════════════════════════════

export const FACTION_REWARDS = {
  xilraen: {
    friendlyDiscount: 0.10,
    favoredShopItems: [
      { id: 'cloak-shadow', name: 'Cloak of Shadows', price: 600, rarity: 'uncommon' },
      { id: 'dagger-venom', name: 'Venomous Dagger', price: 450, rarity: 'uncommon' },
      { id: 'potion-darkvision', name: 'Potion of Darkvision', price: 150, rarity: 'common' }
    ],
    championBlessing: {
      id: 'shadow_blessing',
      name: "Lolth's Shadow",
      description: 'Advantage on Stealth checks for one combat',
      effect: 'advantage_stealth_1_combat',
      duration: 1,
      icon: '🕷️'
    }
  },
  
  emberbrand: {
    friendlyDiscount: 0.10,
    favoredShopItems: [
      { id: 'flaming-weapon-oil', name: 'Oil of Flame', price: 100, rarity: 'common' },
      { id: 'fire-resist-potion', name: 'Fire Resistance Potion', price: 200, rarity: 'uncommon' },
      { id: 'sword-ember', name: 'Ember Blade', price: 500, rarity: 'uncommon' }
    ],
    championBlessing: {
      id: 'flame_blessing',
      name: "Emberbrand's Fury",
      description: '+1d6 fire damage on your first hit each combat',
      effect: 'bonus_fire_damage_1d6',
      duration: 1,
      icon: '🔥'
    }
  },
  
  gloomforged: {
    friendlyDiscount: 0.15, // Bigger discount - they're merchants
    favoredShopItems: [
      { id: 'trap-kit', name: 'Saboteur\'s Kit', price: 200, rarity: 'common' },
      { id: 'smoke-bomb', name: 'Smoke Bomb (3)', price: 150, rarity: 'common' },
      { id: 'armor-mithral', name: 'Mithral Shirt', price: 800, rarity: 'rare' }
    ],
    championBlessing: {
      id: 'forge_blessing',
      name: "Forge-Boss's Deal",
      description: '25% discount on all purchases for one rest phase',
      effect: 'discount_25_percent',
      duration: 1,
      icon: '🔨'
    }
  },
  
  deepbloom: {
    friendlyDiscount: 0.10,
    favoredShopItems: [
      { id: 'antitoxin-greater', name: 'Greater Antitoxin', price: 100, rarity: 'common' },
      { id: 'healing-salve', name: 'Spore Healing Salve', price: 150, rarity: 'common' },
      { id: 'fungal-armor', name: 'Living Fungal Armor', price: 600, rarity: 'uncommon' }
    ],
    championBlessing: {
      id: 'spore_blessing',
      name: "Sporemother's Gift",
      description: 'Regenerate 1d4 HP at the start of each turn for one combat',
      effect: 'regeneration_1d4',
      duration: 1,
      icon: '🍄'
    }
  },
  
  obsidian: {
    friendlyDiscount: 0.10,
    favoredShopItems: [
      { id: 'death-ward-scroll', name: 'Scroll of Death Ward', price: 500, rarity: 'rare' },
      { id: 'necrotic-blade', name: 'Soul Reaper Dagger', price: 450, rarity: 'uncommon' },
      { id: 'phylactery-token', name: 'Revenant\'s Token', price: 300, rarity: 'uncommon' }
    ],
    championBlessing: {
      id: 'death_blessing',
      name: "Cantor's Requiem",
      description: 'When you kill an enemy, gain temporary HP equal to their CR',
      effect: 'temp_hp_on_kill',
      duration: 1,
      icon: '💀'
    }
  },
  
  crystal: {
    friendlyDiscount: 0.10,
    favoredShopItems: [
      { id: 'mind-shield', name: 'Circlet of Mental Fortitude', price: 700, rarity: 'rare' },
      { id: 'psi-crystal', name: 'Psionic Focus Crystal', price: 400, rarity: 'uncommon' },
      { id: 'telepathy-stone', name: 'Stone of Telepathy', price: 350, rarity: 'uncommon' }
    ],
    championBlessing: {
      id: 'crystal_blessing',
      name: "Crystallier's Insight",
      description: 'Advantage on Intelligence checks and saving throws for one combat',
      effect: 'advantage_int',
      duration: 1,
      icon: '💎'
    }
  },
  
  veins: {
    friendlyDiscount: 0.10,
    favoredShopItems: [
      { id: 'stone-skin-potion', name: 'Potion of Stone Skin', price: 300, rarity: 'uncommon' },
      { id: 'earth-tremor-scroll', name: 'Scroll of Earth Tremor', price: 150, rarity: 'common' },
      { id: 'granite-shield', name: 'Shield of the Mountain', price: 600, rarity: 'uncommon' }
    ],
    championBlessing: {
      id: 'stone_blessing',
      name: "Boulder-Sage's Endurance",
      description: 'Resistance to bludgeoning, piercing, and slashing damage for one combat',
      effect: 'resistance_physical',
      duration: 1,
      icon: '🪨'
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get all available missions for a faction based on standing
 */
export const getAvailableMissions = (factionId, standing = 0) => {
  const allMissions = [];
  
  // Add generic missions from all categories
  Object.values(MISSION_TYPES).forEach(categoryMissions => {
    allMissions.push(...categoryMissions);
  });
  
  // Add faction-specific missions if standing is high enough
  if (standing >= 25 && FACTION_SPECIFIC_MISSIONS[factionId]) {
    allMissions.push(...FACTION_SPECIFIC_MISSIONS[factionId]);
  }
  
  return allMissions;
};

/**
 * Get mission data by ID
 */
export const getMissionById = (missionId) => {
  // Search all mission categories
  for (const category of Object.values(MISSION_TYPES)) {
    const mission = category.find(m => m.id === missionId);
    if (mission) return mission;
  }
  
  // Search faction-specific missions
  for (const factionMissions of Object.values(FACTION_SPECIFIC_MISSIONS)) {
    const mission = factionMissions.find(m => m.id === missionId);
    if (mission) return mission;
  }
  
  return null;
};

/**
 * Get faction data by ID
 */
export const getFactionById = (factionId) => {
  return FACTION_DATA[factionId] || null;
};

/**
 * Get all faction IDs
 */
export const getAllFactionIds = () => Object.keys(FACTION_DATA);

/**
 * Random choice from array
 */
export const randomChoice = (array) => {
  return array[Math.floor(Math.random() * array.length)];
};

export default {
  FACTION_DATA,
  MISSION_TYPES,
  FACTION_SPECIFIC_MISSIONS,
  DIALOGUE_TREES,
  STANDING_THRESHOLDS,
  FACTION_REWARDS,
  getStandingLevel,
  getStandingLabel,
  getStandingColor,
  getAvailableMissions,
  getMissionById,
  getFactionById,
  getAllFactionIds,
  randomChoice
};
