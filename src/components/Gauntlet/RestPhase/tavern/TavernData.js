/**
 * TavernData.js - Tavern Activities, Rewards, and Configuration
 * 
 * The Bloodied Flagon - Arena tavern where gladiators gather between fights.
 * Players can perform for tips, gamble, gather rumors, or start bar fights.
 */

import { calculateSkillModifier } from '../../../../models/PlayerCharacter';

// ============================================================================
// TAVERN CONFIGURATION
// ============================================================================

export const TAVERN_INFO = {
  name: 'The Bloodied Flagon',
  owner: 'Garrak One-Eye',
  ownerRace: 'Half-Orc Veteran',
  location: 'Northwest corner of the arena grounds',
  atmosphere: 'Smoky, rowdy, dangerous',
  quote: "Drink deep, fighter. Every mug might be your last.",
  description: `A cavernous stone hall filled with the smell of cheap ale and old blood. 
    Trophies from legendary arena battles line the walls - broken weapons, severed monster heads, 
    and the occasional gladiator's signature weapon. The One-Eye himself tends bar, his missing 
    eye replaced with a glowing purple gem that "sees things others can't."`
};

// ============================================================================
// PERFORMANCE OPTIONS
// ============================================================================

export const PERFORMANCE_OPTIONS = [
  { 
    id: 'song', 
    name: 'Sing a Battle Ballad', 
    skill: 'performance',
    icon: '🎵',
    description: 'Regale the crowd with tales of arena glory',
    bonusFor: ['Bard'],
    classBonus: 2,
    crowdFavorBonus: 2
  },
  {
    id: 'acrobatics',
    name: 'Acrobatic Display',
    skill: 'acrobatics',
    icon: '🤸',
    description: 'Flip, tumble, and impress with agility',
    bonusFor: ['Monk', 'Rogue'],
    classBonus: 2,
    crowdFavorBonus: 1
  },
  {
    id: 'intimidation',
    name: 'Flex and Roar',
    skill: 'intimidation',
    icon: '💪',
    description: 'Show off your muscles and ferocity',
    bonusFor: ['Barbarian', 'Fighter'],
    classBonus: 2,
    crowdFavorBonus: 3
  },
  {
    id: 'magic',
    name: 'Minor Magical Display',
    skill: 'arcana',
    icon: '✨',
    description: 'Create dazzling magical effects (minor illusions, lights)',
    bonusFor: ['Wizard', 'Sorcerer', 'Warlock'],
    classBonus: 2,
    crowdFavorBonus: 2
  },
  {
    id: 'storytelling',
    name: 'Tell a Tale',
    skill: 'persuasion',
    icon: '📖',
    description: 'Spin a captivating story of adventure',
    bonusFor: ['Bard', 'Warlock'],
    classBonus: 2,
    crowdFavorBonus: 1
  }
];

// Export alias for backwards compatibility
export const TAVERN_ACTIVITIES = PERFORMANCE_OPTIONS;

// Performance DC and rewards
export const PERFORMANCE_CONFIG = {
  baseDC: 12,
  rewards: {
    criticalSuccess: { gold: '4d6', crowdFavor: 5, message: 'The crowd goes WILD! They shower you with coins!' },
    success: { gold: '2d6', crowdFavorMultiplier: 1, message: 'The crowd applauds! A solid performance.' },
    failure: { gold: '1d4', crowdFavor: 0, message: 'A lukewarm reception. Some pity coins are tossed.' },
    criticalFailure: { gold: 0, crowdFavor: -2, message: 'Boos and thrown vegetables! A humiliating performance.' }
  }
};

// ============================================================================
// GAMBLING CONFIGURATION
// ============================================================================

export const GAMBLING_CONFIG = {
  maxBetsPerRest: 2,
  
  games: {
    threeDragonAnte: {
      id: 'threeDragonAnte',
      name: 'Three Dragon Ante',
      icon: '🐉',
      minBet: 5,
      maxBet: 50,
      baseWinChance: 0.45,
      winMultiplier: 2,
      insightDC: 12,
      description: 'A classic card game of the Realms. Requires strategy and luck.'
    },
    dice: {
      id: 'dice',
      name: 'Highest Roll',
      icon: '🎲',
      minBet: 1,
      maxBet: 20,
      baseWinChance: 0.50,
      winMultiplier: 2,
      insightDC: 10,
      description: 'Roll d20s. Highest wins. Simple but exciting.'
    },
    knucklebones: {
      id: 'knucklebones',
      name: 'Knucklebones',
      icon: '🦴',
      minBet: 10,
      maxBet: 100,
      baseWinChance: 0.40,
      winMultiplier: 2.5,
      insightDC: 14,
      description: 'Ancient duergar game of chance. High risk, high reward.'
    }
  }
};

// Gambling result messages
export const GAMBLING_MESSAGES = {
  caughtCheating: 'You catch the dealer palming dice! They hastily pay you off to keep quiet.',
  win: 'Fortune favors you! You win {amount} gp!',
  lose: 'The dice turn against you. Better luck next time.',
  bigWin: 'A spectacular win! The crowd cheers as you rake in {amount} gp!',
  suspiciousLook: 'You look around suspiciously... the dealer notices and seems offended.'
};

// ============================================================================
// RUMORS SYSTEM
// ============================================================================

export const RUMOR_CONFIG = {
  baseDC: 12,
  dcMinor: 12,
  dcMajor: 15,
  dcSecret: 18,
  skills: ['persuasion', 'investigation', 'insight']
};

export const RUMORS = {
  minor: [
    { 
      id: 'enemy_weakness', 
      text: "I heard the spider queen is vulnerable to fire...", 
      effect: { type: 'knowledge', tag: 'spider', weakness: 'fire' } 
    },
    { 
      id: 'crowd_favorite', 
      text: "The crowd loves a good shield bash!",
      effect: { type: 'crowdFavorHint', action: 'shield_bash', bonus: 2 } 
    },
    { 
      id: 'merchant_tip', 
      text: "Velindra has a rare scroll in stock today...",
      effect: { type: 'merchantHint', merchant: 'velindra', hasRare: true } 
    },
    { 
      id: 'faction_gossip', 
      text: "House Xil'raen and Zauvirr are at each other's throats lately.",
      effect: { type: 'lore', factions: ['xilraen', 'zauvirr'] } 
    },
    {
      id: 'healing_potions',
      text: "Zyraxis the alchemist just got a fresh batch of healing potions.",
      effect: { type: 'merchantHint', merchant: 'zyraxis', item: 'healing_potion' }
    },
    {
      id: 'arena_favorite',
      text: "The crowd has been cheering for underdogs lately. Dramatic comebacks earn double favor!",
      effect: { type: 'crowdFavorHint', mechanic: 'comeback', bonus: 2 }
    }
  ],
  
  major: [
    { 
      id: 'enemy_count', 
      text: "Word is tomorrow's fight has more enemies than usual.",
      effect: { type: 'encounterHint', moreEnemies: true } 
    },
    { 
      id: 'arena_hazard', 
      text: "Watch out - I heard they're activating the floor traps.",
      effect: { type: 'hazardWarning', hazard: 'floor_traps' } 
    },
    { 
      id: 'sponsor_mission', 
      text: "The Obsidian Choir is looking for fighters who can last 10 rounds.",
      effect: { type: 'missionHint', faction: 'obsidian_choir', mission: 'long_battle' } 
    },
    {
      id: 'elite_enemy',
      text: "They're bringing in a champion from the northern pits. Be ready for a real fight.",
      effect: { type: 'encounterHint', elite: true }
    },
    {
      id: 'terrain_change',
      text: "The arena master is planning to flood the center pit. Hope you can swim!",
      effect: { type: 'hazardWarning', hazard: 'water', terrain: 'flooded' }
    }
  ],
  
  secret: [
    { 
      id: 'enemy_leader', 
      text: "The arena master is saving a champion for tomorrow. Drow elite.",
      effect: { type: 'bossWarning', enemy: 'drow_elite_warrior' } 
    },
    { 
      id: 'escape_route', 
      text: "There's a hidden passage behind the north gate...",
      effect: { type: 'lore', escapeHint: true } 
    },
    { 
      id: 'faction_betrayal', 
      text: "One of the sponsors is planning to sabotage the fights.",
      effect: { type: 'plotHint', betrayal: true } 
    },
    {
      id: 'arena_weakness',
      text: "The arena's magical wards have a weakness. Lightning disrupts them...",
      effect: { type: 'arenaSecret', weakness: 'lightning' }
    },
    {
      id: 'hidden_ally',
      text: "There's a guard who owes a debt to gladiators. He might look the other way...",
      effect: { type: 'lore', ally: 'sympathetic_guard' }
    }
  ],
  
  misleading: [
    {
      id: 'false_weakness',
      text: "The troll is vulnerable to acid, I hear...",
      effect: { type: 'misleading', actual: 'fire', claimed: 'acid' }
    },
    {
      id: 'false_count',
      text: "Easy fight tomorrow, just a few goblins.",
      effect: { type: 'misleading', reality: 'hard_encounter' }
    },
    {
      id: 'false_treasure',
      text: "There's treasure hidden in the arena's south corner!",
      effect: { type: 'misleading', trap: true }
    }
  ]
};

// ============================================================================
// LIAR'S DICE CONFIGURATION
// ============================================================================

export const LIARS_DICE_CONFIG = {
  minPlayers: 2,
  maxPlayers: 6,
  maxHumanPlayers: 4,  // Up to 4 player characters
  maxNPCs: 2,          // Up to 2 NPCs to fill slots
  
  // Dice configuration
  dicePerPlayer: {
    min: 3,
    max: 6,
    default: 5
  },
  
  // Betting
  minBet: 5,
  maxBet: 100,
  
  // Timing
  lobbyTimeoutSeconds: 60,
  turnTimeoutSeconds: 30,
  
  // Game modes
  gameModes: {
    singleRound: {
      id: 'singleRound',
      name: 'Winner Takes All',
      description: 'One round, winner gets the entire pot',
      icon: '💰'
    },
    elimination: {
      id: 'elimination',
      name: 'Elimination',
      description: 'Losers lose a die each round until one remains',
      icon: '⚔️'
    }
  },
  
  // Optional rules
  enableSpotOnDefault: true,
  
  // Face value names for display
  faceNames: ['', 'Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes']
};

// Liar's Dice result messages
export const LIARS_DICE_MESSAGES = {
  bluffCalledCorrect: 'LIAR! The bid was a bluff!',
  bluffCalledWrong: 'The bid was true! Challenger loses!',
  spotOnCorrect: 'SPOT ON! The bid was exactly correct!',
  spotOnWrong: 'Not quite! The spot-on call was wrong!',
  npcWins: 'The tavern regulars take the pot!',
  playerWins: '{name} wins the pot of {gold} gold!'
};

// ============================================================================
// BAR FIGHT SYSTEM
// ============================================================================

export const BAR_FIGHT_CONFIG = {
  initiationDC: 12,
  initiationSkills: ['athletics', 'intimidation'],
  rounds: 3,
  roundsToWin: 2,
  combatSkills: ['athletics', 'acrobatics']
};

export const BAR_FIGHT_OPPONENTS = [
  { 
    id: 'drunk_guard',
    name: 'Drunken Guard', 
    difficulty: 'easy', 
    bonusMod: 2,
    description: 'A guard three sheets to the wind',
    avatar: '👮'
  },
  { 
    id: 'rival_gladiator',
    name: 'Rival Gladiator', 
    difficulty: 'medium', 
    bonusMod: 4,
    description: 'A fighter with a grudge',
    avatar: '⚔️'
  },
  { 
    id: 'duergar_miner',
    name: 'Duergar Miner', 
    difficulty: 'medium', 
    bonusMod: 5,
    description: 'Strong, stubborn, and spoiling for a fight',
    avatar: '⛏️'
  },
  { 
    id: 'arena_veteran',
    name: 'Arena Veteran', 
    difficulty: 'hard', 
    bonusMod: 7,
    description: 'A grizzled survivor of countless battles',
    avatar: '🏆'
  },
  { 
    id: 'ogre_bouncer',
    name: 'Ogre Bouncer', 
    difficulty: 'hard', 
    bonusMod: 8,
    description: 'Garrak\'s personal enforcer. Good luck.',
    avatar: '👹'
  }
];

export const BAR_FIGHT_OUTCOMES = {
  win: { 
    crowdFavor: 8, 
    title: 'Tavern Champion', 
    nextFightHeatBonus: true,
    message: "You stand victorious! The crowd roars your name!"
  },
  lose: { 
    crowdFavor: -3, 
    damage: '1d6', 
    message: "You're knocked down. The crowd laughs as you nurse your bruises."
  },
  criticalWin: { 
    crowdFavor: 12, 
    gold: 20, 
    message: "A spectacular knockout! Bets pay out and coins rain down!"
  },
  criticalLose: { 
    crowdFavor: -5, 
    damage: '2d6', 
    disadvantage: true,
    message: "A brutal beatdown. You'll feel this in tomorrow's fight."
  }
};

// ============================================================================
// RANDOM TAVERN EVENTS
// ============================================================================

export const TAVERN_EVENTS = [
  {
    id: 'old_friend',
    name: 'Old Friend',
    weight: 10,
    description: "A familiar face from your past approaches your table.",
    effects: [
      { type: 'story', flavor: "They share news from the surface world." },
      { type: 'gift', gold: '1d10', chance: 0.5 }
    ]
  },
  {
    id: 'arena_fan',
    name: 'Enthusiastic Fan',
    weight: 15,
    description: "An excited fan recognizes you and buys you drinks!",
    effects: [
      { type: 'crowdFavor', amount: 2 },
      { type: 'healing', amount: '1d4', source: 'liquid courage' }
    ]
  },
  {
    id: 'suspicious_offer',
    name: 'Suspicious Offer',
    weight: 8,
    description: "A hooded figure offers you a vial 'for the next fight.'",
    choices: [
      { text: 'Accept the vial', effect: { type: 'item', item: 'unknown_potion' } },
      { text: 'Refuse', effect: { type: 'nothing' } },
      { text: 'Report them', effect: { type: 'crowdFavor', amount: 3 } }
    ]
  },
  {
    id: 'bar_brawl',
    name: 'Brawl Breaks Out!',
    weight: 5,
    description: "A fight erupts near you! Get involved?",
    choices: [
      { text: 'Join the fight', effect: { type: 'trigger', action: 'bar_fight' } },
      { text: 'Stay out of it', effect: { type: 'nothing' } },
      { 
        text: 'Break it up', 
        effect: { 
          type: 'skill_check', 
          skill: 'intimidation', 
          dc: 14, 
          success: { crowdFavor: 5 }, 
          failure: { damage: '1d4' } 
        } 
      }
    ]
  },
  {
    id: 'gambling_invite',
    name: 'High Stakes Game',
    weight: 7,
    description: "A wealthy-looking drow invites you to a private game.",
    requirement: { minGold: 50 },
    choices: [
      { 
        text: 'Join (50 gp buy-in)', 
        effect: { type: 'gamble', special: true, bet: 50, winChance: 0.35, winAmount: 200 } 
      },
      { text: 'Decline politely', effect: { type: 'nothing' } }
    ]
  },
  {
    id: 'bards_song',
    name: "Bard's Tribute",
    weight: 12,
    description: "A bard is singing a song about your arena exploits!",
    effects: [
      { type: 'crowdFavor', amount: 3 },
      { type: 'morale', bonus: 1 }
    ]
  },
  {
    id: 'spilled_drink',
    name: 'Spilled Drink',
    weight: 10,
    description: "Someone bumps into you, spilling ale all over your gear.",
    choices: [
      { 
        text: 'Demand an apology', 
        effect: { type: 'skill_check', skill: 'intimidation', dc: 10, success: { gold: 5 }, failure: { crowdFavor: -1 } } 
      },
      { text: 'Laugh it off', effect: { type: 'crowdFavor', amount: 1 } },
      { text: 'Start a fight', effect: { type: 'trigger', action: 'bar_fight' } }
    ]
  },
  {
    id: 'arena_page_shortcut', name: "The Arena Page's Shortcut", weight: 9,
    description: 'A breathless arena page knows a service tunnel that could save you precious time.',
    choices: [
      { text: 'Follow the shortcut', effect: { type: 'restTime', amount: 1, reason: 'Arena page shortcut' } },
      { text: 'Keep to the known halls', effect: { type: 'nothing' } }
    ]
  },
  {
    id: 'overlong_toast', name: 'The Overlong Toast', weight: 9,
    description: 'A retired champion corners you with a story that shows no sign of ending.',
    choices: [
      { text: 'Slip away politely', effect: { type: 'skill_check', skill: 'deception', dc: 12, success: { restTime: 1, reason: 'Escaped an overlong toast' }, failure: { restTime: -1, reason: 'Trapped in an overlong toast' } } },
      { text: 'Hear every glorious detail', effect: { type: 'restTime', amount: -1, reason: 'Heard the champion’s full tale' } }
    ]
  },
  {
    id: 'quiet_physicker', name: "The Physicker's Corner", weight: 8,
    description: 'A discreet healer offers a tonic that may put some strength back into your evening.',
    choices: [
      { text: 'Accept the restorative tonic', effect: { type: 'restTime', amount: 1, reason: 'Restorative tonic' } },
      { text: 'Save it for someone worse off', effect: { type: 'crowdFavor', amount: 2 } }
    ]
  },
  {
    id: 'sponsor_errand', name: "A Sponsor's Little Errand", weight: 7,
    description: 'A well-dressed agent asks you to deliver a sealed message before the bell.',
    choices: [
      { text: 'Run the errand', effect: { type: 'restTime', amount: -1, reason: 'Sponsor’s errand' } },
      { text: 'Refuse without apology', effect: { type: 'crowdFavor', amount: -1 } }
    ]
  },
  {
    id: 'stolen_schedule', name: 'The Stolen Schedule', weight: 7,
    description: 'A crumpled staff roster may reveal when the quiet corridors are unguarded.',
    choices: [
      { text: 'Decode the roster', effect: { type: 'skill_check', skill: 'investigation', dc: 13, success: { restTime: 1, reason: 'Decoded the arena schedule' }, failure: { restTime: -1, reason: 'Lost time decoding a false schedule' } } },
      { text: 'Leave it where it lies', effect: { type: 'nothing' } }
    ]
  },
  {
    id: 'closing_bell', name: 'An Early Closing Bell', weight: 6,
    description: 'The staff begin shuttering passages early. You can hurry or lose part of the evening.',
    choices: [
      { text: 'Race the closing gates', effect: { type: 'skill_check', skill: 'athletics', dc: 11, success: { crowdFavor: 1 }, failure: { restTime: -1, reason: 'Caught behind the closing gates' } } },
      { text: 'Wait for the next patrol', effect: { type: 'restTime', amount: -1, reason: 'Waited for the next patrol' } }
    ]
  },
  {
    id: 'stewards_favor', name: "The Night Steward's Favor", weight: 3,
    description: 'The night steward quietly offers to rearrange two appointments after you helped their staff.',
    choices: [
      { text: 'Accept the rearranged schedule', effect: { type: 'restTime', amount: 2, reason: 'Night steward’s favor' } },
      { text: 'Give the favor to another champion', effect: { type: 'crowdFavor', amount: 3 } }
    ]
  }
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Roll dice notation (e.g., "2d6", "1d4+2")
 */
export const rollDice = (notation) => {
  if (typeof notation === 'number') return notation;
  
  const match = notation.match(/(\d+)d(\d+)([+-]\d+)?/);
  if (!match) return 0;
  
  const [, count, sides, modifier] = match;
  let total = 0;
  
  for (let i = 0; i < parseInt(count); i++) {
    total += Math.floor(Math.random() * parseInt(sides)) + 1;
  }
  
  if (modifier) {
    total += parseInt(modifier);
  }
  
  return Math.max(0, total);
};

/**
 * Roll a d20
 */
export const rollD20 = () => Math.floor(Math.random() * 20) + 1;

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
 * Check if character gets class bonus for an activity
 */
export const hasClassBonus = (character, bonusClasses) => {
  const charClass = getCharacterClass(character);
  return bonusClasses?.some(c => 
    charClass.toLowerCase().includes(c.toLowerCase())
  ) || false;
};

/**
 * Select random event from weighted list
 */
export const selectRandomEvent = (events, character = null, requirements = {}) => {
  const eligible = events.filter(event => {
    // Check requirements
    if (event.requirement) {
      if (event.requirement.minGold && (requirements.gold || 0) < event.requirement.minGold) {
        return false;
      }
    }
    return true;
  });
  
  const totalWeight = eligible.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * totalWeight;
  
  for (const event of eligible) {
    roll -= event.weight;
    if (roll <= 0) {
      return event;
    }
  }
  
  return eligible[0] || null;
};

/**
 * Select random rumor based on roll
 */
export const selectRumor = (roll, total, dc = RUMOR_CONFIG.baseDC) => {
  if (roll === 1) {
    // Critical failure - misleading rumor
    const rumors = RUMORS.misleading;
    return {
      type: 'misleading',
      rumor: rumors[Math.floor(Math.random() * rumors.length)]
    };
  }
  
  if (roll === 20) {
    // Critical success - secret + initiative bonus
    const rumors = RUMORS.secret;
    return {
      type: 'secret',
      critical: true,
      rumor: rumors[Math.floor(Math.random() * rumors.length)],
      bonus: { initiativeAdvantage: true }
    };
  }
  
  if (total >= RUMOR_CONFIG.dcSecret) {
    const rumors = RUMORS.secret;
    return {
      type: 'secret',
      rumor: rumors[Math.floor(Math.random() * rumors.length)]
    };
  }
  
  if (total >= RUMOR_CONFIG.dcMajor) {
    const rumors = RUMORS.major;
    return {
      type: 'major',
      rumor: rumors[Math.floor(Math.random() * rumors.length)]
    };
  }
  
  if (total >= RUMOR_CONFIG.dcMinor) {
    const rumors = RUMORS.minor;
    return {
      type: 'minor',
      rumor: rumors[Math.floor(Math.random() * rumors.length)]
    };
  }
  
  // Below DC - no useful rumor
  return {
    type: 'nothing',
    message: "You overhear some gossip, but nothing useful."
  };
};

/**
 * Resolve performance outcome
 */
export const resolvePerformance = (performanceOption, roll, total) => {
  const config = PERFORMANCE_CONFIG;
  
  // Critical success
  if (roll === 20) {
    const goldEarned = rollDice(config.rewards.criticalSuccess.gold);
    return {
      result: 'criticalSuccess',
      goldEarned,
      crowdFavor: config.rewards.criticalSuccess.crowdFavor + (performanceOption.crowdFavorBonus || 0),
      message: config.rewards.criticalSuccess.message
    };
  }
  
  // Critical failure
  if (roll === 1) {
    return {
      result: 'criticalFailure',
      goldEarned: 0,
      crowdFavor: config.rewards.criticalFailure.crowdFavor,
      message: config.rewards.criticalFailure.message
    };
  }
  
  // Success
  if (total >= config.baseDC) {
    const goldEarned = rollDice(config.rewards.success.gold);
    const crowdFavorBonus = performanceOption.crowdFavorBonus || 0;
    return {
      result: 'success',
      goldEarned,
      crowdFavor: crowdFavorBonus,
      message: config.rewards.success.message
    };
  }
  
  // Failure
  const goldEarned = rollDice(config.rewards.failure.gold);
  return {
    result: 'failure',
    goldEarned,
    crowdFavor: 0,
    message: config.rewards.failure.message
  };
};

/**
 * Resolve gambling outcome
 */
export const resolveGamble = (game, bet, insightRoll, insightTotal) => {
  let winChance = game.baseWinChance;
  
  // Apply insight result
  if (insightRoll === 20) {
    // Caught cheating!
    return {
      result: 'caught_cheating',
      goldChange: bet,
      message: GAMBLING_MESSAGES.caughtCheating
    };
  } else if (insightTotal >= game.insightDC) {
    winChance += 0.05;
  } else if (insightRoll === 1) {
    winChance -= 0.10;
  }
  
  // Roll for win
  const roll = Math.random();
  const won = roll < winChance;
  
  if (won) {
    const winnings = Math.floor(bet * game.winMultiplier);
    return {
      result: 'win',
      goldChange: winnings - bet,
      totalWinnings: winnings,
      message: GAMBLING_MESSAGES.win.replace('{amount}', winnings)
    };
  } else {
    return {
      result: 'lose',
      goldChange: -bet,
      message: GAMBLING_MESSAGES.lose
    };
  }
};

/**
 * Select bar fight opponent
 */
export const selectBarFightOpponent = () => {
  // Weighted random selection favoring easier opponents
  const weights = {
    easy: 3,
    medium: 2,
    hard: 1
  };
  
  const weightedOpponents = BAR_FIGHT_OPPONENTS.flatMap(op => 
    Array(weights[op.difficulty] || 1).fill(op)
  );
  
  return weightedOpponents[Math.floor(Math.random() * weightedOpponents.length)];
};
