/**
 * RandomEncounterData.js - Random Encounter Events and Configuration
 * 
 * "Walking the Grounds" - Players can explore the arena complex between fights,
 * encountering NPCs, finding items, facing skill challenges, and uncovering secrets.
 * The arena grounds include training pits, prayer shrines, back alleys, and more.
 */

import { calculateSkillModifier } from '../../../../models/PlayerCharacter';

// ============================================================================
// GROUNDS LOCATIONS
// ============================================================================

export const ARENA_LOCATIONS = {
  training_pits: {
    id: 'training_pits',
    name: 'The Training Pits',
    icon: '⚔️',
    description: 'Sandy pits where gladiators practice between fights. Wooden dummies and sparring partners available.',
    atmosphere: 'The clang of steel and grunts of exertion fill the air.',
    skills: ['athletics', 'acrobatics', 'insight']
  },
  prayer_shrines: {
    id: 'prayer_shrines',
    name: 'The Prayer Shrines',
    icon: '🙏',
    description: 'Small alcoves dedicated to various gods where fighters seek divine favor.',
    atmosphere: 'Incense smoke curls upward as whispered prayers echo off stone walls.',
    skills: ['religion', 'persuasion', 'insight']
  },
  back_alleys: {
    id: 'back_alleys',
    name: 'The Back Alleys',
    icon: '🌑',
    description: 'Dark passages behind the arena where deals are made in shadows.',
    atmosphere: 'Torches flicker weakly. Eyes watch from darkened doorways.',
    skills: ['stealth', 'perception', 'investigation']
  },
  beast_pens: {
    id: 'beast_pens',
    name: 'The Beast Pens',
    icon: '🐺',
    description: 'Where arena monsters are kept between fights. Dangerous but informative.',
    atmosphere: 'Growls and shrieks from caged creatures. The smell of predators.',
    skills: ['animal_handling', 'nature', 'survival']
  },
  armory_wing: {
    id: 'armory_wing',
    name: 'The Armory Wing',
    icon: '🛡️',
    description: 'Where gladiator equipment is stored and maintained by arena staff.',
    atmosphere: 'Rows of weapons gleam under magical lights. Smiths hammer nearby.',
    skills: ['investigation', 'history', 'sleight_of_hand']
  },
  champions_gallery: {
    id: 'champions_gallery',
    name: "Champion's Gallery",
    icon: '🏆',
    description: 'Hall of fame displaying trophies and portraits of legendary arena champions.',
    atmosphere: 'Silent reverence hangs in the air. Spectral echoes of past glory.',
    skills: ['history', 'perception', 'arcana']
  }
};

// ============================================================================
// ENCOUNTER CATEGORIES
// ============================================================================

export const ENCOUNTER_TYPES = {
  npc_meeting: 'npc_meeting',           // Meet an interesting NPC
  skill_challenge: 'skill_challenge',   // Face a skill-based challenge
  discovery: 'discovery',               // Find something interesting
  danger: 'danger',                     // Risky situation
  opportunity: 'opportunity',           // Time-limited chance
  class_specific: 'class_specific'      // Class-targeted encounter
};

// ============================================================================
// ENCOUNTER OUTCOMES
// ============================================================================

export const OUTCOME_TYPES = {
  gold: 'gold',
  item: 'item',
  buff: 'buff',
  debuff: 'debuff',
  crowdFavor: 'crowdFavor',
  healing: 'healing',
  damage: 'damage',
  knowledge: 'knowledge',
  reputation: 'reputation',
  restTime: 'restTime',
  nothing: 'nothing'
};

// Extra time-economy encounters. Each location gets a distinct event that can
// return precious time or consume more of the evening when things go poorly.
const REST_TIME_ENCOUNTERS = {
  training_pits: [{
    id: 'training_pits_fast_drill', name: 'The Bell-Ringer Drill', type: ENCOUNTER_TYPES.skill_challenge, weight: 9,
    description: 'A drillmaster claims efficient footwork can win back an hour of preparation.',
    skillCheck: { skills: ['athletics', 'acrobatics'], dc: 13 },
    outcomes: {
      success: { message: 'You master the compact drill and finish ahead of schedule.', effects: [{ type: 'restTime', amount: 1, reason: 'Efficient training drill' }] },
      failure: { message: 'The punishing repetitions run long.', effects: [{ type: 'restTime', amount: -1, reason: 'Training ran long' }] }
    }
  }],
  prayer_shrines: [{
    id: 'prayer_shrines_vigil', name: 'The Keeper’s Vigil', type: ENCOUNTER_TYPES.opportunity, weight: 9,
    description: 'A shrine keeper offers a brief rite of clarity before the lamps gutter.',
    skillCheck: { skills: ['religion', 'insight'], dc: 12 },
    outcomes: {
      success: { message: 'The rite leaves your thoughts ordered and your plans swift.', effects: [{ type: 'restTime', amount: 1, reason: 'Shrine keeper’s clarity' }] },
      failure: { message: 'The unfamiliar liturgy stretches far longer than promised.', effects: [{ type: 'restTime', amount: -1, reason: 'Lengthy shrine vigil' }] }
    }
  }],
  back_alleys: [{
    id: 'back_alleys_clockrunner', name: 'The Clockrunner', type: ENCOUNTER_TYPES.npc_meeting, weight: 9,
    description: 'A courier sells shortcuts through the servants’ passages—for those who can tell truth from bait.',
    skillCheck: { skills: ['insight', 'investigation'], dc: 13 },
    outcomes: {
      success: { message: 'The route is genuine and cuts across the whole arena.', effects: [{ type: 'restTime', amount: 1, reason: 'Clockrunner shortcut' }] },
      failure: { message: 'The route circles back after wasting precious time.', effects: [{ type: 'restTime', amount: -1, reason: 'False Clockrunner route' }] }
    }
  }],
  beast_pens: [{
    id: 'beast_pens_loose_hound', name: 'The Loose Arena Hound', type: ENCOUNTER_TYPES.danger, weight: 8,
    description: 'A frightened arena hound blocks the quickest route back.',
    skillCheck: { skills: ['animal_handling', 'nature'], dc: 13 },
    outcomes: {
      success: { message: 'You calm it quickly and the grateful keeper shows you a shortcut.', effects: [{ type: 'restTime', amount: 1, reason: 'Beast keeper shortcut' }] },
      failure: { message: 'Coaxing the hound back into its pen takes longer than expected.', effects: [{ type: 'restTime', amount: -1, reason: 'Loose arena hound' }] }
    }
  }],
  armory_wing: [{
    id: 'armory_wing_queue', name: 'The Quartermaster’s Queue', type: ENCOUNTER_TYPES.opportunity, weight: 9,
    description: 'A snarled requisition line can be reorganized—if you understand the quartermaster’s system.',
    skillCheck: { skills: ['investigation', 'history'], dc: 12 },
    outcomes: {
      success: { message: 'You untangle the queue and the grateful staff wave you through early.', effects: [{ type: 'restTime', amount: 1, reason: 'Reorganized armory queue' }] },
      failure: { message: 'A missing seal sends you to the back of the line.', effects: [{ type: 'restTime', amount: -1, reason: 'Armory paperwork delay' }] }
    }
  }],
  champions_gallery: [{
    id: 'champions_gallery_echo', name: 'Echo of the Last Bell', type: ENCOUNTER_TYPES.discovery, weight: 8,
    description: 'A spectral champion repeats a route through the old arena that no living steward remembers.',
    skillCheck: { skills: ['history', 'arcana', 'perception'], dc: 14 },
    outcomes: {
      success: { message: 'You trace the forgotten route and return far ahead of the bell.', effects: [{ type: 'restTime', amount: 1, reason: 'Forgotten champion’s route' }] },
      failure: { message: 'The echo leads you through halls that no longer connect.', effects: [{ type: 'restTime', amount: -1, reason: 'Lost in the old gallery' }] }
    }
  }]
};

// ============================================================================
// RANDOM ENCOUNTERS - BY LOCATION
// ============================================================================

export const ENCOUNTERS = {
  // ========== TRAINING PITS ENCOUNTERS ==========
  training_pits: [
    {
      id: 'sparring_veteran',
      name: 'Veteran Offers Sparring',
      type: ENCOUNTER_TYPES.skill_challenge,
      weight: 15,
      description: 'A scarred veteran gladiator approaches and offers to spar with you.',
      flavorText: '"Let\'s see what you\'ve got, newcomer."',
      npc: { name: 'Krothgar the Scarred', race: 'Half-Orc', role: 'Arena Veteran' },
      skillCheck: {
        skills: ['athletics', 'acrobatics'],
        dc: 12,
        advantage: ['Fighter', 'Barbarian', 'Monk'],
        disadvantage: ['Wizard', 'Sorcerer']
      },
      outcomes: {
        criticalSuccess: {
          message: 'You impress Krothgar with a brilliant maneuver! He shares a combat secret.',
          effects: [
            { type: 'buff', id: 'combat_insight', name: 'Combat Insight', duration: 1, bonus: 1, to: 'attack' },
            { type: 'crowdFavor', amount: 3 }
          ]
        },
        success: {
          message: 'A good bout! Krothgar nods approvingly and tosses you some coin.',
          effects: [
            { type: 'gold', amount: '2d6' },
            { type: 'crowdFavor', amount: 1 }
          ]
        },
        failure: {
          message: 'Krothgar defeats you soundly, but you learn from the experience.',
          effects: [
            { type: 'knowledge', hint: 'Watch for feints' }
          ]
        },
        criticalFailure: {
          message: 'A humiliating defeat. Krothgar walks away shaking his head.',
          effects: [
            { type: 'damage', amount: '1d4' },
            { type: 'crowdFavor', amount: -2 }
          ]
        }
      }
    },
    {
      id: 'dropped_coin_pouch',
      name: 'Dropped Coin Pouch',
      type: ENCOUNTER_TYPES.discovery,
      weight: 10,
      description: 'You spot a coin pouch lying in the sand near the training dummies.',
      choices: [
        {
          text: 'Keep it',
          effect: { type: 'gold', amount: '3d6', risk: { chance: 0.2, consequence: 'crowdFavor', amount: -3 } }
        },
        {
          text: 'Return it to the owner',
          effect: { type: 'crowdFavor', amount: 2, bonus: { type: 'reputation', faction: 'gladiators' } }
        },
        {
          text: 'Leave it',
          effect: { type: 'nothing' }
        }
      ]
    },
    {
      id: 'training_tip',
      name: 'Observing Masters',
      type: ENCOUNTER_TYPES.opportunity,
      weight: 12,
      description: 'You notice two champion-level fighters demonstrating advanced techniques.',
      skillCheck: {
        skills: ['perception', 'insight'],
        dc: 14,
        advantage: ['Fighter', 'Monk', 'Ranger']
      },
      outcomes: {
        success: {
          message: 'You pick up valuable insights from their movements.',
          effects: [
            { type: 'buff', id: 'technique_observed', name: 'Technique Observed', duration: 1, bonus: 1, to: 'ac' }
          ]
        },
        failure: {
          message: 'Their techniques are too advanced for you to follow.',
          effects: []
        }
      }
    },
    {
      id: 'weapon_maintenance',
      name: 'Weapon Care Station',
      type: ENCOUNTER_TYPES.discovery,
      weight: 8,
      description: 'An unattended weapon maintenance station with quality oils and whetstones.',
      skillCheck: {
        skills: ['sleight_of_hand'],
        dc: 10
      },
      outcomes: {
        success: {
          message: 'You sharpen and oil your weapons using the premium supplies.',
          effects: [
            { type: 'buff', id: 'sharpened_weapons', name: 'Well-Maintained Gear', duration: 1, bonus: 1, to: 'damage' }
          ]
        },
        failure: {
          message: 'The station keeper returns before you finish.',
          effects: []
        }
      }
    }
  ],

  // ========== PRAYER SHRINES ENCOUNTERS ==========
  prayer_shrines: [
    {
      id: 'divine_blessing',
      name: 'Shrine of the Warrior God',
      type: ENCOUNTER_TYPES.skill_challenge,
      weight: 15,
      description: 'A shrine to Tempus glows faintly. You feel drawn to pray.',
      flavorText: 'The warrior god judges those who kneel before him.',
      skillCheck: {
        skills: ['religion'],
        dc: 13,
        advantage: ['Cleric', 'Paladin'],
        classBonus: { classes: ['Cleric', 'Paladin'], bonus: 3 }
      },
      outcomes: {
        criticalSuccess: {
          message: 'Divine energy flows through you! Tempus has blessed your blade!',
          effects: [
            { type: 'buff', id: 'tempus_blessing', name: "Tempus' Blessing", duration: 1, bonus: 2, to: 'damage' },
            { type: 'healing', amount: '2d6' }
          ]
        },
        success: {
          message: 'You feel strengthened by your prayers.',
          effects: [
            { type: 'healing', amount: '1d6' },
            { type: 'buff', id: 'divine_favor', name: 'Minor Divine Favor', duration: 1, bonus: 1, to: 'saves' }
          ]
        },
        failure: {
          message: 'The god does not answer, but you feel at peace.',
          effects: [
            { type: 'healing', amount: '1d4' }
          ]
        },
        criticalFailure: {
          message: 'You feel judged and found wanting...',
          effects: [
            { type: 'debuff', id: 'divine_disfavor', name: 'Momentary Doubt', duration: 1, penalty: -1, to: 'saves' }
          ]
        }
      }
    },
    {
      id: 'mysterious_priest',
      name: 'Mysterious Priest',
      type: ENCOUNTER_TYPES.npc_meeting,
      weight: 10,
      description: 'A hooded priest tends a dark shrine in a shadowed corner.',
      npc: { name: 'Unknown', race: '???', role: 'Mysterious Priest' },
      flavorText: '"Interested in... alternative blessings, gladiator?"',
      choices: [
        {
          text: 'Accept the dark blessing (Risky)',
          skillCheck: { skill: 'insight', dc: 14 },
          successEffect: { 
            type: 'buff', 
            id: 'dark_blessing', 
            name: 'Shadow Blessing', 
            duration: 1, 
            bonus: 2, 
            to: 'damage',
            description: 'Your attacks deal shadow damage'
          },
          failureEffect: { type: 'damage', amount: '2d6', description: 'The blessing backfires!' }
        },
        {
          text: 'Politely decline',
          effect: { type: 'nothing' }
        },
        {
          text: 'Report them to guards',
          effect: { type: 'crowdFavor', amount: 3, description: 'The authorities are grateful' }
        }
      ]
    },
    {
      id: 'offering_bowl',
      name: 'Offering Bowl',
      type: ENCOUNTER_TYPES.opportunity,
      weight: 8,
      description: 'A golden offering bowl sits unattended, coins glittering within.',
      choices: [
        {
          text: 'Make an offering (5 gp)',
          cost: { gold: 5 },
          effect: { type: 'buff', id: 'blessed_offering', name: 'Blessed', duration: 1, bonus: 1, to: 'all_saves' }
        },
        {
          text: 'Take from the bowl',
          effect: { type: 'gold', amount: '2d6' },
          risk: { 
            chance: 0.4, 
            consequence: 'debuff', 
            id: 'divine_curse', 
            name: 'Minor Curse', 
            duration: 1, 
            penalty: -2, 
            to: 'attack' 
          }
        },
        {
          text: 'Leave it alone',
          effect: { type: 'nothing' }
        }
      ]
    }
  ],

  // ========== BACK ALLEYS ENCOUNTERS ==========
  back_alleys: [
    {
      id: 'shady_dealer',
      name: 'Shady Dealer',
      type: ENCOUNTER_TYPES.npc_meeting,
      weight: 15,
      description: 'A cloaked figure beckons from the shadows, holding a vial.',
      npc: { name: 'Whisper', race: 'Unknown', role: 'Black Market Dealer' },
      flavorText: '"Psst... need an edge for your next fight?"',
      choices: [
        {
          text: 'Buy a suspicious potion (15 gp)',
          cost: { gold: 15 },
          effect: { 
            type: 'item', 
            item: { id: 'mystery_potion', name: 'Suspicious Potion', type: 'consumable', 
                    description: 'Could be helpful... or harmful' }
          }
        },
        {
          text: 'Ask what they have (Persuasion DC 12)',
          skillCheck: { skill: 'persuasion', dc: 12 },
          successEffect: { type: 'knowledge', hint: 'Dealer has poison, healing potions, and performance enhancers' },
          failureEffect: { type: 'nothing', description: 'They don\'t trust you enough to share' }
        },
        {
          text: 'Walk away',
          effect: { type: 'nothing' }
        }
      ]
    },
    {
      id: 'ambush_attempt',
      name: 'Ambush!',
      type: ENCOUNTER_TYPES.danger,
      weight: 8,
      description: 'You notice shadows moving behind you - someone is following!',
      skillCheck: {
        skills: ['perception', 'stealth'],
        dc: 14
      },
      outcomes: {
        criticalSuccess: {
          message: 'You turn the tables and catch the would-be muggers off guard!',
          effects: [
            { type: 'gold', amount: '4d6' },
            { type: 'crowdFavor', amount: 2, description: 'Word spreads of your prowess' }
          ]
        },
        success: {
          message: 'You spot the ambush and slip away through a side passage.',
          effects: []
        },
        failure: {
          message: 'They get the jump on you! A brief scuffle ensues.',
          effects: [
            { type: 'damage', amount: '2d4' }
          ]
        },
        criticalFailure: {
          message: 'Knocked unconscious briefly. When you wake, your pouch is lighter.',
          effects: [
            { type: 'damage', amount: '3d4' },
            { type: 'gold', amount: '-2d6' }
          ]
        }
      }
    },
    {
      id: 'secret_passage',
      name: 'Hidden Door',
      type: ENCOUNTER_TYPES.discovery,
      weight: 6,
      description: 'A loose brick in the wall reveals a hidden door.',
      skillCheck: {
        skills: ['investigation'],
        dc: 15
      },
      outcomes: {
        success: {
          message: 'The passage leads to a hidden cache! Previous gladiator\'s stash.',
          effects: [
            { type: 'gold', amount: '5d6' },
            { type: 'item', item: { id: 'lucky_charm', name: 'Lucky Charm', type: 'trinket', 
                          effect: 'Reroll one d20 per combat' }}
          ]
        },
        failure: {
          message: 'The mechanism is too complex. The door remains sealed.',
          effects: []
        }
      }
    },
    {
      id: 'gambling_den',
      name: 'Underground Gambling Den',
      type: ENCOUNTER_TYPES.opportunity,
      weight: 10,
      description: 'A hidden door leads to an underground gambling den. High stakes.',
      flavorText: '"Fresh meat! Care to try your luck at Knucklebones?"',
      choices: [
        {
          text: 'Play high stakes (50 gp buy-in)',
          cost: { gold: 50 },
          skillCheck: { skill: 'insight', dc: 15 },
          successEffect: { type: 'gold', amount: 150, description: 'Triple your money!' },
          failureEffect: { type: 'gold', amount: -50, description: 'House wins.' }
        },
        {
          text: 'Just watch and learn',
          effect: { type: 'knowledge', hint: 'You learn the house cheats - useful info' }
        },
        {
          text: 'Leave quietly',
          effect: { type: 'nothing' }
        }
      ]
    }
  ],

  // ========== BEAST PENS ENCOUNTERS ==========
  beast_pens: [
    {
      id: 'beast_bond',
      name: 'Caged Beast',
      type: ENCOUNTER_TYPES.skill_challenge,
      weight: 12,
      description: 'A magnificent dire wolf watches you from its cage with intelligent eyes.',
      flavorText: 'It seems to recognize something in you.',
      skillCheck: {
        skills: ['animal_handling', 'nature'],
        dc: 14,
        advantage: ['Ranger', 'Druid'],
        classBonus: { classes: ['Ranger', 'Druid'], bonus: 4 }
      },
      outcomes: {
        criticalSuccess: {
          message: 'The beast bonds with you! If you face it in the arena, it may hesitate...',
          effects: [
            { type: 'buff', id: 'beast_bond', name: 'Beast Bond', special: 'Beasts hesitate first round' },
            { type: 'crowdFavor', amount: 2 }
          ]
        },
        success: {
          message: 'You calm the beast and learn its weaknesses from observation.',
          effects: [
            { type: 'knowledge', hint: 'Beast vulnerabilities noted' }
          ]
        },
        failure: {
          message: 'The beast snaps at you through the bars. You back away.',
          effects: []
        },
        criticalFailure: {
          message: 'The beast\'s roar attracts a guard who chases you off.',
          effects: [
            { type: 'crowdFavor', amount: -1 }
          ]
        }
      }
    },
    {
      id: 'beastmaster_info',
      name: 'Chatty Beastmaster',
      type: ENCOUNTER_TYPES.npc_meeting,
      weight: 15,
      description: 'The arena\'s beastmaster is feeding the creatures and seems talkative.',
      npc: { name: 'Old Grimshaw', race: 'Human', role: 'Beastmaster' },
      flavorText: '"Thirty years I\'ve kept these beasts. Want to know what\'s coming up?"',
      skillCheck: {
        skills: ['persuasion', 'animal_handling'],
        dc: 12
      },
      outcomes: {
        success: {
          message: 'Grimshaw tells you what beasts are scheduled for upcoming fights!',
          effects: [
            { type: 'knowledge', hint: 'Next wave includes [random beast type]', important: true }
          ]
        },
        failure: {
          message: '"Eh, you seem alright, but I can\'t risk my job. Sorry."',
          effects: []
        }
      }
    },
    {
      id: 'loose_beast',
      name: 'Escaped Creature!',
      type: ENCOUNTER_TYPES.danger,
      weight: 5,
      description: 'A cage door is open and something dangerous is loose in the pens!',
      skillCheck: {
        skills: ['stealth', 'animal_handling'],
        dc: 16
      },
      outcomes: {
        criticalSuccess: {
          message: 'You single-handedly capture the beast! The arena master is grateful.',
          effects: [
            { type: 'gold', amount: '6d6' },
            { type: 'crowdFavor', amount: 5 },
            { type: 'reputation', faction: 'arena_staff', amount: 3 }
          ]
        },
        success: {
          message: 'You avoid the creature and alert the guards.',
          effects: [
            { type: 'crowdFavor', amount: 1 }
          ]
        },
        failure: {
          message: 'The creature finds you! A brief, painful encounter.',
          effects: [
            { type: 'damage', amount: '2d6' }
          ]
        },
        criticalFailure: {
          message: 'Mauled badly. The guards find you unconscious.',
          effects: [
            { type: 'damage', amount: '4d6' },
            { type: 'debuff', id: 'injured', name: 'Badly Wounded', duration: 1, penalty: -1, to: 'all' }
          ]
        }
      }
    }
  ],

  // ========== ARMORY WING ENCOUNTERS ==========
  armory_wing: [
    {
      id: 'friendly_smith',
      name: 'Helpful Blacksmith',
      type: ENCOUNTER_TYPES.npc_meeting,
      weight: 15,
      description: 'The arena blacksmith notices you examining the weapons.',
      npc: { name: 'Hilda Ironbrow', race: 'Dwarf', role: 'Arena Blacksmith' },
      flavorText: '"Your gear could use some work. For a small fee..."',
      choices: [
        {
          text: 'Pay for weapon enhancement (10 gp)',
          cost: { gold: 10 },
          effect: { type: 'buff', id: 'enhanced_weapon', name: 'Masterwork Edge', duration: 2, bonus: 1, to: 'damage' }
        },
        {
          text: 'Pay for armor repair (10 gp)',
          cost: { gold: 10 },
          effect: { type: 'buff', id: 'repaired_armor', name: 'Reinforced Armor', duration: 2, bonus: 1, to: 'ac' }
        },
        {
          text: 'Just browse',
          effect: { type: 'nothing' }
        }
      ]
    },
    {
      id: 'experimental_weapon',
      name: 'Experimental Weapon',
      type: ENCOUNTER_TYPES.discovery,
      weight: 8,
      description: 'You notice a strange weapon marked "TESTING - DO NOT TOUCH"',
      skillCheck: {
        skills: ['investigation', 'arcana'],
        dc: 14
      },
      outcomes: {
        success: {
          message: 'You examine it carefully and understand its mechanism.',
          effects: [
            { type: 'knowledge', hint: 'The weapon has a hidden mechanism that...' }
          ]
        },
        failure: {
          message: 'A guard spots you and shoos you away.',
          effects: []
        }
      }
    },
    {
      id: 'poison_vials',
      name: 'Unguarded Poisons',
      type: ENCOUNTER_TYPES.opportunity,
      weight: 6,
      description: 'A shelf of weapon poisons sits unattended. Officially banned in the arena...',
      choices: [
        {
          text: 'Take one (Sleight of Hand DC 14)',
          skillCheck: { skill: 'sleight_of_hand', dc: 14 },
          successEffect: { 
            type: 'item', 
            item: { id: 'blade_poison', name: 'Blade Poison', type: 'consumable',
                    effect: '+1d6 poison damage for 3 attacks' }
          },
          failureEffect: { 
            type: 'debuff', 
            id: 'caught_stealing', 
            name: 'Watched', 
            description: 'Guards are suspicious of you',
            crowdFavorPenalty: -3
          }
        },
        {
          text: 'Leave it alone',
          effect: { type: 'nothing' }
        }
      ]
    },
    {
      id: 'legendary_weapon',
      name: 'Legend\'s Display',
      type: ENCOUNTER_TYPES.discovery,
      weight: 10,
      description: 'A legendary champion\'s weapon is displayed behind glass.',
      skillCheck: {
        skills: ['history'],
        dc: 13
      },
      outcomes: {
        success: {
          message: 'You recall the legend of this weapon and its wielder. Inspiring!',
          effects: [
            { type: 'buff', id: 'inspired', name: 'Inspired by Legends', duration: 1, bonus: 1, to: 'attack' },
            { type: 'crowdFavor', amount: 1 }
          ]
        },
        failure: {
          message: 'Just an old weapon to you.',
          effects: []
        }
      }
    }
  ],

  // ========== CHAMPION'S GALLERY ENCOUNTERS ==========
  champions_gallery: [
    {
      id: 'ghostly_champion',
      name: 'Spectral Visitor',
      type: ENCOUNTER_TYPES.npc_meeting,
      weight: 8,
      description: 'The portrait of a long-dead champion seems to shimmer... then speaks!',
      npc: { name: 'The Crimson Duke', race: 'Spectral Human', role: 'Legendary Champion' },
      flavorText: '"Another warrior walks these halls. Tell me, do you seek glory or survival?"',
      skillCheck: {
        skills: ['persuasion', 'history'],
        dc: 15
      },
      outcomes: {
        criticalSuccess: {
          message: 'The ghost shares ancient combat secrets with you!',
          effects: [
            { type: 'buff', id: 'ghost_wisdom', name: "Champion's Wisdom", duration: 2, bonus: 2, to: 'attack' },
            { type: 'knowledge', hint: 'An ancient technique that...' }
          ]
        },
        success: {
          message: 'The ghost offers a brief blessing before fading.',
          effects: [
            { type: 'buff', id: 'ghost_blessing', name: "Spirit's Touch", duration: 1, bonus: 1, to: 'saves' }
          ]
        },
        failure: {
          message: 'The ghost deems you unworthy and fades without a word.',
          effects: []
        },
        criticalFailure: {
          message: 'The ghost is offended by your words and curses you!',
          effects: [
            { type: 'debuff', id: 'ghost_curse', name: "Spirit's Disdain", duration: 1, penalty: -1, to: 'attack' }
          ]
        }
      }
    },
    {
      id: 'hidden_message',
      name: 'Hidden Message',
      type: ENCOUNTER_TYPES.discovery,
      weight: 12,
      description: 'You notice strange markings beneath one of the portraits.',
      skillCheck: {
        skills: ['investigation', 'perception'],
        dc: 14
      },
      outcomes: {
        success: {
          message: 'A message from a past champion reveals a secret about the arena!',
          effects: [
            { type: 'knowledge', hint: 'There is a secret exit behind the north gate...', important: true }
          ]
        },
        failure: {
          message: 'Just scratches. Probably nothing.',
          effects: []
        }
      }
    },
    {
      id: 'fan_encounter',
      name: 'Arena Historian',
      type: ENCOUNTER_TYPES.npc_meeting,
      weight: 15,
      description: 'An elderly scholar is documenting the portraits.',
      npc: { name: 'Chronicler Maevis', race: 'Elf', role: 'Arena Historian' },
      flavorText: '"Ah, a fighter! Might I document your exploits for posterity?"',
      choices: [
        {
          text: 'Share your story (Persuasion DC 10)',
          skillCheck: { skill: 'persuasion', dc: 10 },
          successEffect: { type: 'crowdFavor', amount: 3, description: 'Your story will spread!' },
          failureEffect: { type: 'crowdFavor', amount: 1, description: 'A modest account is recorded' }
        },
        {
          text: 'Ask about past champions',
          effect: { type: 'knowledge', hint: 'Learn fighting styles of legendary champions' }
        },
        {
          text: 'Decline politely',
          effect: { type: 'nothing' }
        }
      ]
    },
    {
      id: 'trophy_room',
      name: 'Trophy Alcove',
      type: ENCOUNTER_TYPES.discovery,
      weight: 10,
      description: 'A side alcove contains trophies from legendary arena battles.',
      skillCheck: {
        skills: ['history', 'arcana'],
        dc: 13
      },
      outcomes: {
        success: {
          message: 'One trophy resonates with you - a fragment of its power transfers!',
          effects: [
            { type: 'buff', id: 'trophy_power', name: 'Echo of Glory', duration: 1, bonus: 5, to: 'temp_hp' }
          ]
        },
        failure: {
          message: 'Interesting relics, but they hold no special meaning for you.',
          effects: []
        }
      }
    }
  ]
};

// ============================================================================
// CLASS-SPECIFIC ENCOUNTERS
// ============================================================================

export const CLASS_SPECIFIC_ENCOUNTERS = {
  Fighter: {
    id: 'fighter_challenge',
    name: 'Weapon Master\'s Challenge',
    type: ENCOUNTER_TYPES.class_specific,
    weight: 20,
    description: 'A renowned weapon master recognizes your martial prowess.',
    npc: { name: 'Blade Dancer Yuki', race: 'Human', role: 'Weapon Master' },
    flavorText: '"Your form is good, but I see room for improvement. Care to learn?"',
    skillCheck: {
      skills: ['athletics'],
      dc: 12,
      classBonus: { classes: ['Fighter'], bonus: 4 }
    },
    outcomes: {
      success: {
        message: 'The weapon master teaches you a new technique!',
        effects: [
          { type: 'buff', id: 'weapon_technique', name: 'Masterful Technique', duration: 2, bonus: 1, to: 'attack' }
        ]
      },
      failure: {
        message: '"Keep practicing. You have potential."',
        effects: []
      }
    }
  },
  Wizard: {
    id: 'wizard_puzzle',
    name: 'Arcane Puzzle',
    type: ENCOUNTER_TYPES.class_specific,
    weight: 20,
    description: 'You discover magical runes that seem to form a puzzle.',
    flavorText: 'The runes pulse with latent energy, waiting to be deciphered.',
    skillCheck: {
      skills: ['arcana'],
      dc: 14,
      classBonus: { classes: ['Wizard'], bonus: 4 }
    },
    outcomes: {
      success: {
        message: 'You solve the puzzle and absorb residual magical energy!',
        effects: [
          { type: 'buff', id: 'arcane_surge', name: 'Arcane Surge', duration: 1, special: '+1 spell slot for next combat' }
        ]
      },
      failure: {
        message: 'The puzzle\'s solution eludes you.',
        effects: []
      }
    }
  },
  Rogue: {
    id: 'rogue_opportunity',
    name: 'Perfect Mark',
    type: ENCOUNTER_TYPES.class_specific,
    weight: 20,
    description: 'You spot a wealthy patron with a bulging coin purse.',
    flavorText: 'They seem distracted and unaware of their surroundings.',
    skillCheck: {
      skills: ['sleight_of_hand', 'stealth'],
      dc: 14,
      classBonus: { classes: ['Rogue'], bonus: 4 }
    },
    outcomes: {
      success: {
        message: 'A clean lift. They never noticed a thing.',
        effects: [
          { type: 'gold', amount: '5d6' }
        ]
      },
      failure: {
        message: 'They catch you! You play it off as an accident.',
        effects: [
          { type: 'crowdFavor', amount: -2 }
        ]
      }
    }
  },
  Cleric: {
    id: 'cleric_healing',
    name: 'Wounded Gladiator',
    type: ENCOUNTER_TYPES.class_specific,
    weight: 20,
    description: 'A badly wounded gladiator lies in an alcove, ignored by others.',
    flavorText: '"Please... the healers won\'t see me until tomorrow..."',
    skillCheck: {
      skills: ['medicine', 'religion'],
      dc: 12,
      classBonus: { classes: ['Cleric', 'Paladin'], bonus: 4 }
    },
    outcomes: {
      success: {
        message: 'You heal the gladiator. They will remember your kindness.',
        effects: [
          { type: 'crowdFavor', amount: 4 },
          { type: 'reputation', faction: 'gladiators', amount: 2 },
          { type: 'buff', id: 'karmic_blessing', name: 'Karmic Blessing', duration: 1, bonus: 1, to: 'saves' }
        ]
      },
      failure: {
        message: 'Your efforts help a little, but they need more than you can provide.',
        effects: [
          { type: 'crowdFavor', amount: 1 }
        ]
      }
    }
  },
  Bard: {
    id: 'bard_performance',
    name: 'Impromptu Audience',
    type: ENCOUNTER_TYPES.class_specific,
    weight: 20,
    description: 'A group of arena workers recognizes you and asks for a performance.',
    flavorText: '"Give us a song! We\'ve had a rough day."',
    skillCheck: {
      skills: ['performance'],
      dc: 11,
      classBonus: { classes: ['Bard'], bonus: 5 }
    },
    outcomes: {
      criticalSuccess: {
        message: 'Your performance draws a crowd! Even nobles stop to listen.',
        effects: [
          { type: 'gold', amount: '4d6' },
          { type: 'crowdFavor', amount: 5 }
        ]
      },
      success: {
        message: 'The workers cheer and toss you some coins.',
        effects: [
          { type: 'gold', amount: '2d6' },
          { type: 'crowdFavor', amount: 2 }
        ]
      },
      failure: {
        message: 'A forgettable performance. The workers wander off.',
        effects: []
      }
    }
  },
  Barbarian: {
    id: 'barbarian_contest',
    name: 'Strength Contest',
    type: ENCOUNTER_TYPES.class_specific,
    weight: 20,
    description: 'A group of gladiators are having an arm-wrestling tournament.',
    flavorText: '"Hey big one! Think you can beat our champion?"',
    skillCheck: {
      skills: ['athletics'],
      dc: 14,
      classBonus: { classes: ['Barbarian'], bonus: 4 }
    },
    outcomes: {
      criticalSuccess: {
        message: 'You slam their champion\'s arm through the table! Legendary!',
        effects: [
          { type: 'gold', amount: '3d6' },
          { type: 'crowdFavor', amount: 4 },
          { type: 'buff', id: 'reputation_strong', name: 'Fearsome Reputation', duration: 1, special: 'Enemies may hesitate' }
        ]
      },
      success: {
        message: 'A hard-fought victory! The gladiators buy you drinks.',
        effects: [
          { type: 'gold', amount: '2d6' },
          { type: 'crowdFavor', amount: 2 }
        ]
      },
      failure: {
        message: 'Their champion is stronger than expected. A close loss.',
        effects: [
          { type: 'crowdFavor', amount: -1 }
        ]
      }
    }
  }
};

Object.entries(REST_TIME_ENCOUNTERS).forEach(([locationId, encounters]) => {
  ENCOUNTERS[locationId]?.push(...encounters);
});

// ============================================================================
// CONFIGURATION
// ============================================================================

export const WALK_CONFIG = {
  maxWalksPerRest: 1,
  encounterChance: 0.85, // 85% chance to have an encounter
  classEncounterChance: 0.3, // 30% chance encounter is class-specific
  dangerModifier: { // Modifies danger encounters based on wave
    wave1_3: -2, // Easier early on
    wave4_6: 0,
    wave7_plus: 2 // Harder later
  }
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Roll dice notation (e.g., "2d6", "1d4+2")
 */
export const rollDice = (notation) => {
  if (typeof notation === 'number') return notation;
  
  // Handle negative notation like "-2d6"
  const isNegative = notation.toString().startsWith('-');
  const cleanNotation = notation.toString().replace('-', '');
  
  const match = cleanNotation.match(/(\d+)d(\d+)([+-]\d+)?/);
  if (!match) return parseInt(notation) || 0;
  
  const [, count, sides, modifier] = match;
  let total = 0;
  
  for (let i = 0; i < parseInt(count); i++) {
    total += Math.floor(Math.random() * parseInt(sides)) + 1;
  }
  
  if (modifier) {
    total += parseInt(modifier);
  }
  
  return isNegative ? -Math.max(0, total) : Math.max(0, total);
};

/**
 * Roll a d20
 */
export const rollD20 = () => Math.floor(Math.random() * 20) + 1;

const EFFECT_TARGET_LABELS = {
  attack: 'attack rolls',
  damage: 'damage rolls',
  ac: 'Armor Class',
  saves: 'saving throws',
  all_saves: 'all saving throws',
  all: 'all checks and rolls',
  temp_hp: 'temporary hit points'
};

export const formatEncounterEffectDuration = (duration) => {
  const fights = Number(duration);
  if (!Number.isFinite(fights) || fights <= 0) return 'Permanent';
  return fights === 1 ? 'Next fight' : `Next ${fights} fights`;
};

/** Always provide readable rules text, even for data-only effects. */
export const getEncounterEffectDescription = (effect) => {
  if (!effect) return 'No additional rules information is available.';

  const authoredDescription = effect.description
    || effect.item?.description
    || effect.item?.effect
    || effect.special;
  if (authoredDescription) return authoredDescription;

  const duration = formatEncounterEffectDuration(effect.duration).toLowerCase();
  const target = EFFECT_TARGET_LABELS[effect.to] || effect.to?.replace?.(/_/g, ' ');

  if (effect.type === 'buff') {
    if (effect.bonus && target) {
      return effect.to === 'temp_hp'
        ? `Gain ${effect.bonus} temporary hit points during the ${duration}.`
        : `Gain +${effect.bonus} to ${target} for the ${duration}.`;
    }
    return `A beneficial effect that lasts for the ${duration}.`;
  }

  if (effect.type === 'debuff') {
    if (effect.penalty && target) return `Suffer ${effect.penalty} to ${target} for the ${duration}.`;
    if (effect.crowdFavorPenalty) {
      return `Lose ${Math.abs(effect.crowdFavorPenalty)} Crowd Favor because of this penalty.`;
    }
    return `A harmful effect that lasts for the ${duration}.`;
  }

  if (effect.type === 'item') {
    const itemType = effect.item?.type?.replace?.(/_/g, ' ') || 'item';
    return `A ${itemType} added to this character's inventory.`;
  }

  if (effect.type === 'reputation') {
    return `Changes your standing with ${effect.faction?.replace?.(/_/g, ' ') || 'this faction'} by ${effect.amount || 0}.`;
  }

  if (effect.type === 'knowledge') {
    return effect.hint || 'Useful knowledge learned while exploring the arena.';
  }

  return 'This result is applied immediately.';
};

/**
 * Get skill modifier from character
 */
export const getSkillModifier = (character, skill) => {
  return calculateSkillModifier(character, skill);
};

/**
 * Get character's class
 */
export const getCharacterClass = (character) => {
  return character?.class || 
         character?.classes?.[0]?.name || 
         character?.classes?.[0]?.class?.name ||
         'Fighter';
};

/**
 * Check if character gets class advantage/bonus
 */
export const getClassBonus = (character, skillCheck) => {
  const charClass = getCharacterClass(character);
  const matchedAdvantageClass = skillCheck.advantage?.find(c =>
    charClass.toLowerCase().includes(c.toLowerCase())
  );
  const matchedDisadvantageClass = skillCheck.disadvantage?.find(c =>
    charClass.toLowerCase().includes(c.toLowerCase())
  );
  
  // Check for advantage
  const hasAdvantage = Boolean(matchedAdvantageClass);
  
  // Check for disadvantage
  const hasDisadvantage = Boolean(matchedDisadvantageClass);
  
  // Check for class bonus
  let bonus = 0;
  const matchedBonusClass = skillCheck.classBonus?.classes?.find(c =>
    charClass.toLowerCase().includes(c.toLowerCase())
  );
  if (matchedBonusClass) {
    bonus = skillCheck.classBonus.bonus || 0;
  }
  
  return {
    hasAdvantage,
    hasDisadvantage,
    bonus,
    advantageReason: hasAdvantage
      ? (skillCheck.advantageReason || `Advantage: ${matchedAdvantageClass} training is especially useful in this challenge.`)
      : null,
    disadvantageReason: hasDisadvantage
      ? (skillCheck.disadvantageReason || `Disadvantage: ${matchedDisadvantageClass} training is poorly suited to this challenge.`)
      : null,
    classBonusReason: bonus
      ? (skillCheck.classBonus.reason || `${matchedBonusClass} challenge bonus`)
      : null
  };
};

/**
 * Select a random encounter for a location
 */
export const selectEncounter = (locationId, character, currentWave = 1) => {
  const locationEncounters = ENCOUNTERS[locationId] || [];
  const charClass = getCharacterClass(character);
  
  // Check for class-specific encounter
  if (Math.random() < WALK_CONFIG.classEncounterChance) {
    const classEncounter = CLASS_SPECIFIC_ENCOUNTERS[charClass];
    if (classEncounter) {
      return classEncounter;
    }
  }
  
  // Weight-based selection from location encounters
  const totalWeight = locationEncounters.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * totalWeight;
  
  for (const encounter of locationEncounters) {
    roll -= encounter.weight;
    if (roll <= 0) {
      return encounter;
    }
  }
  
  return locationEncounters[0] || null;
};

/**
 * Resolve a skill check
 */
export const resolveSkillCheck = (character, skillCheck, chosenSkill = null, suppliedRolls = null) => {
  const skill = chosenSkill || skillCheck.skills[0];
  const modifier = getSkillModifier(character, skill);
  const {
    hasAdvantage,
    hasDisadvantage,
    bonus,
    advantageReason,
    disadvantageReason,
    classBonusReason
  } = getClassBonus(character, skillCheck);
  const rolls = Array.isArray(suppliedRolls) ? suppliedRolls.filter(Number.isFinite) : [];
  const roll = rolls[0] ?? rollD20();
  
  let finalRoll = roll;
  let secondRoll = null;
  
  // Handle advantage/disadvantage
  if (hasAdvantage && !hasDisadvantage) {
    secondRoll = rolls[1] ?? rollD20();
    finalRoll = Math.max(roll, secondRoll);
  } else if (hasDisadvantage && !hasAdvantage) {
    secondRoll = rolls[1] ?? rollD20();
    finalRoll = Math.min(roll, secondRoll);
  }
  
  const total = finalRoll + modifier + bonus;
  const dc = skillCheck.dc;
  
  // Determine outcome
  let outcome;
  if (finalRoll === 20) {
    outcome = 'criticalSuccess';
  } else if (finalRoll === 1) {
    outcome = 'criticalFailure';
  } else if (total >= dc) {
    outcome = 'success';
  } else {
    outcome = 'failure';
  }
  
  return {
    roll,
    secondRoll,
    finalRoll,
    modifier,
    classBonus: bonus,
    total,
    dc,
    skill,
    hasAdvantage,
    hasDisadvantage,
    advantageReason,
    disadvantageReason,
    classBonusReason,
    outcome
  };
};
