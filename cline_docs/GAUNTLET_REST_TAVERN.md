# 🍺 Gauntlet Rest Screen - Tavern System

## Overview

**The Bloodied Flagon** is the arena's tavern where gladiators gather between fights. Players can perform for tips, gamble, gather rumors, or start bar fights - all activities that can earn gold, provide combat advantages, or reveal story information.

---

## Table of Contents

1. [Tavern Overview](#tavern-overview)
2. [Activities](#activities)
3. [Random Events](#random-events)
4. [Walk the Grounds](#walk-the-grounds)
5. [Implementation](#implementation)

---

## Tavern Overview

### The Bloodied Flagon 🍺

| Property | Value |
|----------|-------|
| **Name** | The Bloodied Flagon |
| **Owner** | Garrak One-Eye (Half-Orc Veteran) |
| **Location** | Northwest corner of the arena grounds |
| **Atmosphere** | Smoky, rowdy, dangerous |
| **Clientele** | Gladiators, guards, gamblers, fans |

**Description:**
> A cavernous stone hall filled with the smell of cheap ale and old blood. Trophies from legendary arena battles line the walls - broken weapons, severed monster heads, and the occasional gladiator's signature weapon. The One-Eye himself tends bar, his missing eye replaced with a glowing purple gem that "sees things others can't."

**Garrak's Quote:** *"Drink deep, fighter. Every mug might be your last."*

---

## Activities

### 🎭 Perform for Tips (Once per Rest)

Players with musical or performance skills can entertain the crowd for gold.

**Mechanics:**

| Component | Value |
|-----------|-------|
| **Skill Check** | Performance vs DC 12 |
| **Reward (Success)** | 2d6 + CHA modifier gold |
| **Reward (Nat 20)** | 4d6 gold + 5 Crowd Favor |
| **Reward (Failure)** | 1d4 gold (pity coins) |
| **Reward (Nat 1)** | 0 gold, -2 Crowd Favor (booed off stage) |
| **Limit** | Once per character per rest phase |

**Performance Options:**
```javascript
const PERFORMANCE_OPTIONS = [
  { 
    id: 'song', 
    name: 'Sing a Battle Ballad', 
    skill: 'performance',
    description: 'Regale the crowd with tales of arena glory',
    bonusFor: ['Bard'], // +2 bonus if Bard
    crowdFavorBonus: 2 // Extra favor on success
  },
  {
    id: 'acrobatics',
    name: 'Acrobatic Display',
    skill: 'acrobatics',
    description: 'Flip, tumble, and impress with agility',
    bonusFor: ['Monk', 'Rogue'],
    crowdFavorBonus: 1
  },
  {
    id: 'intimidation',
    name: 'Flex and Roar',
    skill: 'intimidation',
    description: 'Show off your muscles and ferocity',
    bonusFor: ['Barbarian', 'Fighter'],
    crowdFavorBonus: 3 // Crowd loves intimidation
  },
  {
    id: 'magic',
    name: 'Minor Magical Display',
    skill: 'arcana',
    description: 'Create dazzling magical effects (minor illusions, lights)',
    bonusFor: ['Wizard', 'Sorcerer', 'Warlock'],
    crowdFavorBonus: 2
  },
  {
    id: 'storytelling',
    name: 'Tell a Tale',
    skill: 'persuasion',
    description: 'Spin a captivating story of adventure',
    bonusFor: ['Bard', 'Warlock'],
    crowdFavorBonus: 1
  }
];
```

---

### 🎲 Gamble (Twice per Rest)

Players can try their luck at games of chance. The house always has an edge, but clever players can spot cheaters.

**Games Available:**

| Game | Bet Range | Win Chance | Win Multiplier |
|------|-----------|------------|----------------|
| **Three Dragon Ante** | 5-50 gp | 45% | 2x |
| **Dice (Highest Wins)** | 1-20 gp | 50% | 2x |
| **Knucklebones** | 10-100 gp | 40% | 2.5x |

**Cheating Detection:**

Before each game, players can attempt an Insight check (DC 10) to notice if the house is cheating:
- **Success:** +5% win chance for this game
- **Nat 20:** Catch them cheating, they refund your bet + match it (free money!)
- **Failure:** Normal game
- **Nat 1:** You look suspicious, -10% win chance

**Implementation:**
```javascript
const GAMBLING_CONFIG = {
  maxBetsPerRest: 2,
  
  games: {
    threeDragonAnte: {
      name: 'Three Dragon Ante',
      minBet: 5,
      maxBet: 50,
      baseWinChance: 0.45,
      winMultiplier: 2,
      insightDC: 12,
      description: 'A classic card game of the Realms'
    },
    dice: {
      name: 'Highest Roll',
      minBet: 1,
      maxBet: 20,
      baseWinChance: 0.50,
      winMultiplier: 2,
      insightDC: 10,
      description: 'Roll d20s. Highest wins.'
    },
    knucklebones: {
      name: 'Knucklebones',
      minBet: 10,
      maxBet: 100,
      baseWinChance: 0.40,
      winMultiplier: 2.5,
      insightDC: 14,
      description: 'Ancient duergar game of chance'
    }
  }
};

const resolveGamble = (characterId, game, bet, insightRoll) => {
  let winChance = game.baseWinChance;
  let bonusWinnings = 0;
  
  // Apply insight result
  if (insightRoll === 20) {
    // Caught cheating!
    return {
      result: 'caught_cheating',
      goldChange: bet, // Get your bet back + match
      message: 'You catch the dealer palming dice! They hastily pay you off to keep quiet.'
    };
  } else if (insightRoll >= game.insightDC) {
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
      goldChange: winnings - bet, // Net gain
      message: `Fortune favors you! You win ${winnings} gp!`
    };
  } else {
    return {
      result: 'lose',
      goldChange: -bet,
      message: 'The dice turn against you. Better luck next time.'
    };
  }
};
```

---

### 🗣️ Gather Rumors (Once per Rest)

Spend time listening to conversations and asking questions to learn useful information.

**Mechanics:**

| Check | Result |
|-------|--------|
| **Persuasion/Investigation DC 12** | Learn one minor rumor |
| **DC 15** | Learn one major rumor |
| **DC 18** | Learn one secret |
| **Nat 20** | Learn a secret + gain advantage on next initiative |
| **Nat 1** | Wrong information (misleading rumor) |

**Rumor Categories:**

```javascript
const RUMORS = {
  minor: [
    { id: 'enemy_weakness', text: "I heard the spider queen is vulnerable to fire...", 
      effect: { type: 'knowledge', tag: 'spider', weakness: 'fire' } },
    { id: 'crowd_favorite', text: "The crowd loves a good shield bash!",
      effect: { type: 'crowdFavorHint', action: 'shield_bash', bonus: 2 } },
    { id: 'merchant_tip', text: "Velindra has a rare scroll in stock today...",
      effect: { type: 'merchantHint', merchant: 'velindra', hasRare: true } },
    { id: 'faction_gossip', text: "House Xil'raen and Zauvirr are at each other's throats lately.",
      effect: { type: 'lore', factions: ['xilraen', 'zauvirr'] } },
  ],
  
  major: [
    { id: 'enemy_count', text: "Word is tomorrow's fight has more enemies than usual.",
      effect: { type: 'encounterHint', moreEnemies: true } },
    { id: 'arena_hazard', text: "Watch out - I heard they're activating the floor traps.",
      effect: { type: 'hazardWarning', hazard: 'floor_traps' } },
    { id: 'sponsor_mission', text: "The Obsidian Choir is looking for fighters who can last 10 rounds.",
      effect: { type: 'missionHint', faction: 'obsidian_choir', mission: 'long_battle' } },
  ],
  
  secret: [
    { id: 'enemy_leader', text: "The arena master is saving a champion for tomorrow. Drow elite.",
      effect: { type: 'bossWarning', enemy: 'drow_elite_warrior' } },
    { id: 'escape_route', text: "There's a hidden passage behind the north gate...",
      effect: { type: 'lore', escapeHint: true } },
    { id: 'faction_betrayal', text: "One of the sponsors is planning to sabotage the fights.",
      effect: { type: 'plotHint', betrayal: true } },
  ]
};
```

---

### 👊 Start a Bar Fight (Once per Rest, Risky!)

Sometimes gladiators need to blow off steam. Starting a bar fight is risky but can impress the crowd.

**Mechanics:**

1. **Initiation:** Athletics or Intimidation check (DC 12) to start the fight
2. **Combat:** 3 rounds of opposed checks (Athletics/Acrobatics vs opponents)
3. **Resolution:** Win 2/3 rounds to win the fight

**Outcomes:**

| Result | Effect |
|--------|--------|
| **Win** | +8 Crowd Favor, "Tavern Champion" title (1 rest phase) |
| **Lose** | -3 Crowd Favor, 1d6 bludgeoning damage (hangover included) |
| **Nat 20 Finish** | +12 Crowd Favor, 20 gp in bets collected |
| **Nat 1 Knockout** | -5 Crowd Favor, 2d6 damage, disadvantage on first combat roll next fight |

**Bar Fight Opponents:**
```javascript
const BAR_FIGHT_OPPONENTS = [
  { name: 'Drunken Guard', difficulty: 'easy', bonusMod: 2 },
  { name: 'Rival Gladiator', difficulty: 'medium', bonusMod: 4 },
  { name: 'Duergar Miner', difficulty: 'medium', bonusMod: 5 },
  { name: 'Arena Veteran', difficulty: 'hard', bonusMod: 7 },
  { name: 'Ogre Bouncer', difficulty: 'hard', bonusMod: 8 }
];
```

---

## Random Events

While at the tavern, random events can occur. These are triggered automatically (10% chance per visit).

### Tavern Event Table

```javascript
const TAVERN_EVENTS = [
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
      { text: 'Break it up', effect: { type: 'skill_check', skill: 'intimidation', dc: 14, 
          success: { crowdFavor: 5 }, failure: { damage: '1d4' } } }
    ]
  },
  {
    id: 'gambling_invite',
    name: 'High Stakes Game',
    weight: 7,
    description: "A wealthy-looking drow invites you to a private game.",
    requirement: { minGold: 50 },
    choices: [
      { text: 'Join (50 gp buy-in)', effect: { type: 'gamble', special: true, bet: 50, winChance: 0.35, winAmount: 200 } },
      { text: 'Decline politely', effect: { type: 'nothing' } }
    ]
  }
];
```

---

## Walk the Grounds

Players can choose to walk around the arena grounds, triggering character-specific random encounters.

### Character-Specific Events

Events are weighted based on the character's race, class, and background. Each character can walk the grounds **once per rest phase**.

### Event Structure

```javascript
const WALK_EVENTS = {
  // Story events (no check required)
  story: [
    {
      id: 'memory_trigger',
      name: 'Familiar Sight',
      weight: 10,
      triggers: { background: ['soldier', 'gladiator', 'criminal'] },
      description: "You pass a cell that reminds you of your past...",
      effect: { type: 'story', lore: 'personal_backstory' }
    },
    {
      id: 'fellow_prisoner',
      name: 'Fellow Prisoner',
      weight: 12,
      triggers: { race: ['elf', 'half-elf'] },
      description: "An elf prisoner catches your eye. They gesture subtly.",
      effect: { type: 'story', hint: 'escape_route' }
    }
  ],
  
  // Skill challenge events
  challenge: [
    {
      id: 'hidden_cache',
      name: 'Hidden Cache',
      weight: 8,
      triggers: { class: ['Rogue', 'Ranger'] },
      check: { skill: 'investigation', dc: 14 },
      description: "You notice a loose stone in the wall...",
      success: { gold: '2d10', item: 'random_consumable' },
      failure: { damage: '1d4', source: 'trap' },
      critSuccess: { gold: '4d10', item: 'rare_consumable' },
      critFailure: { damage: '2d6', condition: 'poisoned', duration: 1 }
    },
    {
      id: 'guard_patrol',
      name: 'Guard Patrol',
      weight: 10,
      triggers: { class: ['Rogue', 'Monk'] },
      check: { skill: 'stealth', dc: 13 },
      description: "Guards approach. You could slip past or hide.",
      success: { effect: 'overheard_intel', initiativeBonus: 2, duration: 1 },
      failure: { effect: 'suspicion', crowdFavor: -1 }
    },
    {
      id: 'wounded_gladiator',
      name: 'Wounded Gladiator',
      weight: 12,
      triggers: { class: ['Cleric', 'Paladin', 'Druid'] },
      check: { skill: 'medicine', dc: 12 },
      description: "A wounded fighter lies in a corner. They could use help.",
      success: { crowdFavor: 3, ally: 'grateful_gladiator' },
      failure: { effect: 'nothing', message: "You do what you can, but they're beyond help." }
    },
    {
      id: 'training_dummy',
      name: 'Training Area',
      weight: 15,
      triggers: { class: ['Fighter', 'Barbarian', 'Paladin'] },
      check: { skill: 'athletics', dc: 10 },
      description: "An empty training area. Time to practice?",
      success: { effect: 'trained', attackBonus: 1, duration: 1 },
      failure: { effect: 'strained', damage: '1d4', source: 'pulled muscle' }
    },
    {
      id: 'ancient_inscription',
      name: 'Ancient Inscription',
      weight: 8,
      triggers: { class: ['Wizard', 'Warlock', 'Sorcerer'] },
      check: { skill: 'arcana', dc: 15 },
      description: "Strange symbols carved into the wall glow faintly.",
      success: { effect: 'arcane_insight', spellBonus: true },
      failure: { effect: 'confusion', disadvantage: 'arcana', duration: 1 }
    },
    {
      id: 'shrine_discovery',
      name: 'Hidden Shrine',
      weight: 6,
      triggers: { class: ['Cleric', 'Paladin'] },
      check: { skill: 'religion', dc: 14 },
      description: "A hidden alcove contains a small shrine.",
      success: { effect: 'blessed', savingThrowBonus: 1, duration: 1 },
      failure: { effect: 'nothing' }
    }
  ],
  
  // Risk/Reward events
  risk: [
    {
      id: 'steal_from_guard',
      name: 'Tempting Target',
      weight: 5,
      triggers: { class: ['Rogue'], background: ['criminal', 'urchin'] },
      description: "A drunk guard passes by, coin purse dangling loosely.",
      check: { skill: 'sleightOfHand', dc: 15 },
      success: { gold: '3d10', message: "Clean getaway!" },
      failure: { damage: '2d6', crowdFavor: -5, message: "They catch you and beat you senseless." },
      critSuccess: { gold: '5d10', item: 'guard_key' },
      critFailure: { damage: '3d6', condition: 'disadvantage_first_round', message: "They break your hand." }
    },
    {
      id: 'monster_pit',
      name: 'The Monster Pit',
      weight: 4,
      triggers: { class: ['Ranger', 'Druid'] },
      description: "You find where they keep the arena beasts. One seems calmer.",
      check: { skill: 'animalHandling', dc: 16 },
      success: { effect: 'beast_ally', description: "It won't attack you first in battle." },
      failure: { damage: '1d8', message: "It snaps at you through the bars." }
    }
  ],
  
  // Blessing events (rare, powerful)
  blessing: [
    {
      id: 'lolth_vision',
      name: 'Dark Vision',
      weight: 2,
      triggers: { race: ['drow'] },
      description: "A spider descends before you, and Lolth's whisper fills your mind.",
      effect: { 
        type: 'blessing',
        bonus: { darkvision: 120, poisonResistance: true },
        duration: 1,
        message: "Lolth grants her favor to those who entertain her."
      }
    },
    {
      id: 'ancestors_strength',
      name: "Ancestor's Strength",
      weight: 2,
      triggers: { race: ['dwarf', 'half-orc'] },
      description: "The spirits of your ancestors surge within you.",
      effect: {
        type: 'blessing',
        bonus: { tempHP: 10, strengthBonus: 1 },
        duration: 1
      }
    }
  ],
  
  // Curse events (rare, negative)
  curse: [
    {
      id: 'bad_omen',
      name: 'Bad Omen',
      weight: 3,
      triggers: {}, // Can happen to anyone
      description: "A black spider crawls across your path. An ill omen.",
      effect: {
        type: 'curse',
        penalty: { acPenalty: -1 },
        duration: 1,
        saveableBy: 'religion',
        saveDC: 12
      }
    },
    {
      id: 'disturbed_spirit',
      name: 'Disturbed Spirit',
      weight: 2,
      triggers: { class: ['Cleric', 'Paladin', 'Warlock'] },
      description: "An ancient spirit attached to these stones lashes out.",
      effect: {
        type: 'curse',
        penalty: { frightened: true },
        duration: 1,
        saveableBy: 'wisdom',
        saveDC: 14
      }
    }
  ],
  
  // Team bonus events
  teamBonus: [
    {
      id: 'rally_prisoners',
      name: 'Rally the Prisoners',
      weight: 5,
      triggers: { charisma: 14 },
      check: { skill: 'persuasion', dc: 15 },
      description: "Other prisoners look to you for hope.",
      success: { 
        effect: 'team_buff',
        bonus: { allPlayersHP: 1, type: 'temp' },
        message: "Your words inspire everyone. +1 temp HP to all party members!"
      },
      failure: { effect: 'nothing' }
    }
  ]
};
```

### Event Selection Algorithm

```javascript
const selectWalkEvent = (character) => {
  const eligibleEvents = [];
  
  // Collect all event categories
  const allCategories = ['story', 'challenge', 'risk', 'blessing', 'curse', 'teamBonus'];
  
  allCategories.forEach(category => {
    const events = WALK_EVENTS[category] || [];
    
    events.forEach(event => {
      // Check triggers
      if (eventMatchesCharacter(event.triggers, character)) {
        // Add weight based on category
        const categoryWeight = getCategoryWeight(category);
        eligibleEvents.push({
          ...event,
          category,
          effectiveWeight: event.weight * categoryWeight
        });
      }
    });
  });
  
  // Weighted random selection
  const totalWeight = eligibleEvents.reduce((sum, e) => sum + e.effectiveWeight, 0);
  let roll = Math.random() * totalWeight;
  
  for (const event of eligibleEvents) {
    roll -= event.effectiveWeight;
    if (roll <= 0) {
      return event;
    }
  }
  
  // Fallback to generic story event
  return WALK_EVENTS.story[0];
};

const getCategoryWeight = (category) => {
  const weights = {
    story: 1.5,      // Most common
    challenge: 1.2,  // Common
    risk: 0.8,       // Less common
    blessing: 0.3,   // Rare
    curse: 0.4,      // Rare
    teamBonus: 0.7   // Uncommon
  };
  return weights[category] || 1;
};

const eventMatchesCharacter = (triggers, character) => {
  if (!triggers || Object.keys(triggers).length === 0) return true;
  
  if (triggers.race && !triggers.race.includes(character.race?.toLowerCase())) return false;
  if (triggers.class && !triggers.class.includes(character.class)) return false;
  if (triggers.background && !triggers.background.includes(character.background?.toLowerCase())) return false;
  if (triggers.charisma && (character.abilityScores?.charisma?.base || 10) < triggers.charisma) return false;
  
  return true;
};
```

---

## Implementation

### TavernPanel Component

```jsx
// TavernPanel.jsx

const TavernPanel = ({ character, corner, onClose }) => {
  const [activeActivity, setActiveActivity] = useState(null);
  const [activityResult, setActivityResult] = useState(null);
  const { dispatch } = useGame();
  const activities = useRestActivitiesUsed(character.id);
  
  const handlePerform = (performanceOption) => {
    if (activities.performance) {
      showNotification('Already performed this rest phase!');
      return;
    }
    
    const roll = rollD20();
    const skillBonus = calculateSkillModifier(character, performanceOption.skill);
    const classBonus = performanceOption.bonusFor?.includes(character.class) ? 2 : 0;
    const total = roll + skillBonus + classBonus;
    
    let result;
    if (roll === 20) {
      const gold = rollDice('4d6');
      result = {
        success: true,
        critical: true,
        roll, total,
        gold,
        crowdFavor: 5 + performanceOption.crowdFavorBonus,
        message: "The crowd goes WILD! They shower you with coins!"
      };
    } else if (roll === 1) {
      result = {
        success: false,
        critical: true,
        roll, total,
        gold: 0,
        crowdFavor: -2,
        message: "Boos and thrown vegetables! A humiliating performance."
      };
    } else if (total >= 12) {
      const gold = rollDice('2d6') + getModifier(character.abilityScores.charisma);
      result = {
        success: true,
        roll, total,
        gold,
        crowdFavor: performanceOption.crowdFavorBonus,
        message: "The crowd applauds! A solid performance."
      };
    } else {
      const gold = rollDice('1d4');
      result = {
        success: false,
        roll, total,
        gold,
        crowdFavor: 0,
        message: "A lukewarm reception. Some pity coins are tossed."
      };
    }
    
    // Apply results
    dispatch({ type: 'ADD_GOLD', payload: { characterId: character.id, amount: result.gold } });
    dispatch({ type: 'UPDATE_CROWD_FAVOR', payload: { amount: result.crowdFavor } });
    dispatch({ type: 'USE_REST_ACTIVITY', payload: { characterId: character.id, activity: 'performance' } });
    
    setActivityResult({ type: 'performance', ...result });
  };
  
  return (
    <div className="tavern-panel">
      <div className="tavern-header">
        <h2>🍺 The Bloodied Flagon</h2>
        <p className="tavern-quote">"Drink deep, fighter. Every mug might be your last."</p>
      </div>
      
      <div className="tavern-activities">
        {/* Perform */}
        <div className={`activity-card ${activities.performance ? 'used' : ''}`}>
          <h3>🎭 Perform for Tips</h3>
          <p>Entertain the crowd for gold and favor</p>
          {!activities.performance ? (
            <div className="performance-options">
              {PERFORMANCE_OPTIONS.map(opt => (
                <button 
                  key={opt.id}
                  onClick={() => handlePerform(opt)}
                  className={opt.bonusFor?.includes(character.class) ? 'class-bonus' : ''}
                >
                  {opt.name}
                  {opt.bonusFor?.includes(character.class) && <span className="bonus">+2</span>}
                </button>
              ))}
            </div>
          ) : (
            <span className="used-label">Already performed</span>
          )}
        </div>
        
        {/* Gamble */}
        <div className={`activity-card ${activities.gambling >= 2 ? 'used' : ''}`}>
          <h3>🎲 Gamble</h3>
          <p>Try your luck ({2 - activities.gambling} attempts left)</p>
          {activities.gambling < 2 ? (
            <button onClick={() => setActiveActivity('gamble')}>
              Find a Game
            </button>
          ) : (
            <span className="used-label">No more bets today</span>
          )}
        </div>
        
        {/* Rumors */}
        <div className={`activity-card ${activities.rumors ? 'used' : ''}`}>
          <h3>🗣️ Gather Rumors</h3>
          <p>Listen for useful information</p>
          {!activities.rumors ? (
            <button onClick={() => setActiveActivity('rumors')}>
              Listen In
            </button>
          ) : (
            <span className="used-label">Already gathered rumors</span>
          )}
        </div>
        
        {/* Bar Fight */}
        <div className={`activity-card ${activities.barFight ? 'used' : ''}`}>
          <h3>👊 Start a Fight</h3>
          <p>Risky, but the crowd loves it</p>
          {!activities.barFight ? (
            <button onClick={() => setActiveActivity('barFight')} className="risky">
              Pick a Fight
            </button>
          ) : (
            <span className="used-label">Already fought</span>
          )}
        </div>
      </div>
      
      {/* Activity Modals */}
      {activeActivity === 'gamble' && (
        <GamblingMinigame 
          character={character}
          onComplete={(result) => {
            setActivityResult(result);
            setActiveActivity(null);
          }}
          onCancel={() => setActiveActivity(null)}
        />
      )}
      
      {/* Result Display */}
      {activityResult && (
        <ActivityResultModal
          result={activityResult}
          onClose={() => setActivityResult(null)}
        />
      )}
    </div>
  );
};
```

### Walk the Grounds Panel

```jsx
// WalkTheGroundsPanel.jsx

const WalkTheGroundsPanel = ({ character, onClose }) => {
  const [event, setEvent] = useState(null);
  const [result, setResult] = useState(null);
  const { dispatch } = useGame();
  const hasWalked = useRestActivityUsed(character.id, 'walk');
  
  const handleWalk = () => {
    if (hasWalked) return;
    
    // Select random event
    const selectedEvent = selectWalkEvent(character);
    setEvent(selectedEvent);
    
    // Mark as used
    dispatch({ type: 'USE_REST_ACTIVITY', payload: { characterId: character.id, activity: 'walk' } });
  };
  
  const handleEventChoice = (choice) => {
    if (!event) return;
    
    // If event has a skill check
    if (event.check) {
      const roll = rollD20();
      const skillBonus = calculateSkillModifier(character, event.check.skill);
      const total = roll + skillBonus;
      
      let outcome;
      if (roll === 20) {
        outcome = event.critSuccess || event.success;
        outcome.critical = true;
      } else if (roll === 1) {
        outcome = event.critFailure || event.failure;
        outcome.critical = true;
      } else if (total >= event.check.dc) {
        outcome = event.success;
      } else {
        outcome = event.failure;
      }
      
      setResult({
        event,
        roll,
        total,
        dc: event.check.dc,
        outcome
      });
      
      // Apply outcome effects
      applyEventOutcome(character.id, outcome, dispatch);
    } else {
      // Story event with choice
      setResult({
        event,
        outcome: choice.effect
      });
      
      applyEventOutcome(character.id, choice.effect, dispatch);
    }
  };
  
  return (
    <div className="walk-panel">
      <h2>🚶 Walk the Grounds</h2>
      
      {!hasWalked && !event && (
        <div className="walk-prompt">
          <p>Explore the arena grounds. You never know what you might find...</p>
          <button onClick={handleWalk}>Begin Walking</button>
        </div>
      )}
      
      {event && !result && (
        <div className="event-display">
          <h3>{event.name}</h3>
          <p className="event-description">{event.description}</p>
          
          {event.check ? (
            <div className="skill-check-prompt">
              <p>Requires: <strong>{event.check.skill}</strong> (DC {event.check.dc})</p>
              <button onClick={() => handleEventChoice(null)}>
                Make the Check
              </button>
              <button onClick={() => setEvent(null)} className="cancel">
                Walk Away
              </button>
            </div>
          ) : event.choices ? (
            <div className="choices">
              {event.choices.map((choice, i) => (
                <button key={i} onClick={() => handleEventChoice(choice)}>
                  {choice.text}
                </button>
              ))}
            </div>
          ) : (
            <button onClick={() => handleEventChoice({ effect: event.effect })}>
              Continue
            </button>
          )}
        </div>
      )}
      
      {result && (
        <div className={`result-display ${result.outcome.type}`}>
          {result.roll && (
            <div className="roll-result">
              🎲 [{result.roll}] + bonus = {result.total} vs DC {result.dc}
              {result.outcome.critical && <span className="crit">CRITICAL!</span>}
            </div>
          )}
          <p className="outcome-message">{result.outcome.message || formatOutcome(result.outcome)}</p>
          <button onClick={onClose}>Done</button>
        </div>
      )}
      
      {hasWalked && !event && (
        <p className="already-walked">You've already explored the grounds this rest phase.</p>
      )}
    </div>
  );
};
```

---

*Last Updated: December 2025*
