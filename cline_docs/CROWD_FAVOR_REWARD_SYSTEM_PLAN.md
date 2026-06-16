# Crowd Favor & Reward System - Complete Design Document

## Overview

This document outlines the complete Crowd Favor and Reward system for Gauntlet Mode. The system tracks both individual character favor and group favor, determining rewards at the end of each combat based on dramatic performances, mission completion, and difficulty modifiers.

---

## Table of Contents

1. [Starting Favor Sources](#1-starting-favor-sources)
2. [Favor Gain During Combat](#2-favor-gain-during-combat)
3. [Favor Loss During Combat](#3-favor-loss-during-combat)
4. [Dual Favor System](#4-dual-favor-system-individual--group)
5. [Favor Threshold Tiers](#5-favor-threshold-tiers)
6. [End-of-Combat Reward Flow](#6-end-of-combat-reward-flow)
7. [Heat System (Crowd Memory)](#7-heat-system-crowd-memory)
8. [Reward Pools & Randomization](#8-reward-pools--randomization)
9. [Non-Lethal Strike System](#9-non-lethal-strike-system)
10. [Faction Standing Integration](#10-faction-standing-integration)
11. [Implementation Architecture](#11-implementation-architecture)
12. [Additional Ideas](#12-additional-ideas)

---

## 1. Starting Favor Sources

### Currently Implemented ✅ (in `crowdFavorCalculation.js`)

| Source | Favor Bonus | Notes |
|--------|-------------|-------|
| Equipment bonuses | +2 to +5 | Flashy gear, `crowdFavorBonus` property |
| Previous wave kills | +2 per kill | From `lastWaveStats` |
| Previous wave crits | +3 per crit | From `lastWaveStats` |
| Previous times downed | -5 per down | Penalty |
| High faction standing (50+) | +10 | Any faction |
| Medium faction standing (25+) | +5 | Any faction |
| Rest phase events | ±3 to ±10 | crowd_interaction, publicity_stunt, scandal |
| Entertainer background | +5 | |
| Gladiator background | +8 | |
| Criminal/Charlatan background | -3 | Seen as dishonorable |
| Noble background | +3 | High society fans |
| Folk Hero background | +4 | People's champion |
| Soldier background | +2 | Military discipline |
| Bard class | +3 | Natural performer |
| Paladin class | +2 | Honorable fighter |
| Barbarian class | +2 | Crowd loves berserkers |
| Win streak (5+) | +10 | |
| Win streak (3-4) | +5 | |
| Win streak (1-2) | +2 | |
| Crowd memory carryover | 80% of excess | From previous combat |

### Needs Implementation 🔧

| Source | Favor Change | Description |
|--------|-------------|-------------|
| Chosen Sponsor | +5 to +15 | Based on faction standing tier |
| Group Mission Type | +3 to +8 | Harder missions = more starting favor |
| Difficulty Modifiers | +2 to +10 | Each modifier adds starting favor |
| Individual Missions | +2 to +5 | Taking risky missions impresses crowd |
| Last Fight Events | +3 to +10 | Dramatic finish bonuses carry over |
| Random Pre-Fight Events | -5 to +10 | Events during rest phase |

---

## 2. Favor Gain During Combat

### Currently Implemented ✅ (in `ShowboatSystem.js`)

| Event | Favor | Description |
|-------|-------|-------------|
| KILL_ENEMY | +3 | Base kill bonus |
| CRITICAL_HIT | +5 | Critical hit |
| OVERKILL | +8 | Damage > 50% target HP |
| REVIVE_ALLY | +5 | Revive fallen ally |
| QUICK_COMBAT | +10 | Combat < 3 rounds |
| CREATIVE_ENVIRONMENT | +5 | Environmental use |
| KILL_STEAL | +2 | Kill assist |

### New Combat Events to Add 🔧

| Event | Individual Favor | Group Bonus | Description |
|-------|-----------------|-------------|-------------|
| FIRST_STRIKE | +5 | +2 | Landing the first hit of combat |
| MULTI_STRIKE_TURN | +3 per extra hit | +1 | 3+ successful attacks in one turn |
| FELL_LARGE_CREATURE | +8 to +15 | +5 | Based on size (Large/Huge/Gargantuan) |
| TANK_STANDING | +5 | +2 | Take 50%+ max HP hit and stay standing |
| DRAMATIC_SPELL_LOW | +5 | +2 | Level 1-2 spell with visual flair |
| DRAMATIC_SPELL_MID | +8 | +3 | Level 3-5 spell |
| DRAMATIC_SPELL_HIGH | +12 | +4 | Level 6+ spell |
| COMBO_ATTACK | +4 | +2 | Two+ chars hit same target in round |
| LAST_SECOND_SAVE | +8 | +4 | Kill enemy threatening downed ally |
| PERFECT_DODGE | +4 | +1 | Avoid attack with natural 20 |
| EXECUTE | +6 | +3 | Kill enemy at full HP in one hit |
| SIMULTANEOUS_KILL | +5 each | +3 | Multiple chars kill in same turn |
| NON_LETHAL_TAKEDOWN | +4 | +2 | Knock out instead of kill |
| NON_LETHAL_STRONG | +6 | +3 | Non-lethal on CR 3+ enemy |
| ALL_NON_LETHAL | +15 (group) | - | Win with zero lethal kills |

---

## 3. Favor Loss During Combat

### Currently Implemented ✅

| Event | Penalty | Description |
|-------|---------|-------------|
| CRITICAL_MISS | -2 | Roll natural 1 |
| DROPPED_TO_ZERO | -8 | Fall unconscious |
| LONG_COMBAT | -5 | Combat > 10 rounds |
| FRIENDLY_FIRE | -10 | Hit an ally |
| KILL_STOLEN_FROM | -1 | Someone stole your kill |

### New Favor Loss Events 🔧

| Event | Penalty | Description |
|-------|---------|-------------|
| BORING_ROUND | -2 | No damage dealt by anyone this round |
| CONSECUTIVE_MISSES | -3 | Miss 3+ attacks in a row |
| DEATH | -15 | Character permanently dies |
| RETREAT_WITHOUT_ATTACK | -5 | Move away without attacking |
| STALEMATE_ROUND | -1 per round | Neither side deals damage |
| FAIL_SHOWBOAT | Variable | Based on showboat option |

---

## 4. Dual Favor System (Individual & Group)

### Individual Favor Structure

```javascript
// Per-character crowd favor state
individualFavor: {
  characterId: 'hero-fighter-darius',
  current: 50,           // Current favor value (0-100)
  starting: 45,          // Starting favor for this combat
  history: [             // All changes this combat
    { round: 1, change: 5, reason: 'Kill enemy', source: 'combat_event' },
    { round: 2, change: 8, reason: 'Showboat - Success', source: 'showboat' }
  ],
  combatStats: {         // Stats tracked for rewards/missions
    kills: 2,
    lethalKills: 1,
    nonLethalKills: 1,
    criticalHits: 1,
    criticalMisses: 0,
    timesDown: 0,
    alliesRevived: 1,
    overkills: 0,
    showboatsAttempted: 2,
    showboatsSucceeded: 1,
    friendlyFireIncidents: 0
  },
  heatBonus: 7           // Carryover from previous combat
}
```

### Group Favor Calculation

```javascript
// Group favor = average of all individuals + group bonuses
const calculateGroupFavor = (individualFavors, groupBonuses) => {
  const sum = individualFavors.reduce((acc, f) => acc + f.current, 0);
  const average = sum / individualFavors.length;
  const totalGroupBonus = groupBonuses.reduce((acc, b) => acc + b.amount, 0);
  
  return Math.min(100, Math.max(0, Math.floor(average + totalGroupBonus)));
};

groupFavor: {
  current: 62,           // Calculated average + bonuses
  bonuses: [             // Group-specific bonuses
    { type: 'COMBO_ATTACK', amount: 2, round: 3 },
    { type: 'QUICK_COMBAT', amount: 10, round: 4 }
  ],
  totalBonus: 12
}
```

---

## 5. Favor Threshold Tiers

### Crowd Favor Thresholds (from `ShowboatSystem.js`)

| Range | Label | Emoji | Color | Combat Effects |
|-------|-------|-------|-------|----------------|
| 0-10 | Reviled | 😡 | #8B0000 | Debris damage, no sponsors |
| 11-25 | Disliked | 😠 | #DC143C | Cold treatment |
| 26-40 | Ignored | 😐 | #808080 | No bonuses |
| 41-55 | Noticed | 🙂 | #FFD700 | 5% shop discount |
| 56-70 | Popular | 😊 | #90EE90 | 10% discount, free potion chance |
| 71-85 | Beloved | 🌟 | #32CD32 | 15% discount, +5 HP at wave end |
| 86-100 | Legendary | ⭐ | #FFD700 (glow) | 20% discount, full heal, legendary items |

### Reward Tier Thresholds (New)

| Individual Favor | Tier | Token Bonus | Treasure Pool Access |
|-----------------|------|-------------|----------------------|
| 0-25 | Bronze | None | Common |
| 26-50 | Silver | +1 Blue | Common, Uncommon |
| 51-75 | Gold | +1 Red | Common, Uncommon, Rare |
| 76-100 | Legendary | +1 Red, +1 Blue | All pools including Very Rare |

| Group Favor | Team Bonus |
|-------------|------------|
| 40+ | +10% gold |
| 60+ | +25% gold, +1 Green token |
| 80+ | +50% gold, +2 Green tokens |
| 95+ | +100% gold, +1 of each token |

---

## 6. End-of-Combat Reward Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                        COMBAT ENDS (Victory)                         │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 1: BASE REWARD                                                 │
│  ────────────────────────────────────────────────────────────────── │
│  Gold = 50 + (wave × 20)                                            │
│  Base treasure rolls = 1 + floor(wave / 3)                          │
│                                                                      │
│  Example (Wave 5): 50 + 100 = 150 gold, 2 treasure rolls            │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 2: DIFFICULTY MODIFIERS                                        │
│  ────────────────────────────────────────────────────────────────── │
│  Apply multipliers from selected pre-combat modifiers:              │
│                                                                      │
│  • "Savage Enemies" (enemies +20% HP): ×1.25                        │
│  • "Limited Resources" (no potions): ×1.5                           │
│  • "Boss Rush" (extra boss): ×2.0                                   │
│  • "No Magic Items" (equipment disabled): ×1.75                     │
│  • "Time Pressure" (5 round limit): ×1.5                            │
│                                                                      │
│  Total multiplier = product of all selected                          │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 3: GROUP MISSION REWARDS (Sponsor)                             │
│  ────────────────────────────────────────────────────────────────── │
│  Success:                                                            │
│    • +8 to +12 faction standing (based on mission difficulty)       │
│    • Mission gold reward (typically 50-200 GP)                      │
│    • Mission token reward (1-3 tokens)                              │
│    • Possible unique item                                           │
│                                                                      │
│  Failure:                                                            │
│    • -3 to -5 faction standing                                      │
│    • No mission rewards (base rewards still apply)                  │
│                                                                      │
│  Spectacular Success (all optional objectives):                      │
│    • ×1.5 mission rewards                                           │
│    • Additional +5 faction standing                                 │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 4: INDIVIDUAL REWARDS (Per Character)                          │
│  ────────────────────────────────────────────────────────────────── │
│  Based on final individual crowd favor:                              │
│                                                                      │
│  Token Rewards:                                                      │
│  • 0-25 favor:  No bonus tokens                                     │
│  • 26-50 favor: +1 Blue token                                       │
│  • 51-75 favor: +1 Red token                                        │
│  • 76-100 favor: +1 Red, +1 Blue token                              │
│                                                                      │
│  Individual Mission:                                                 │
│  • Success: +gold, +tokens, +standing per mission                   │
│  • Failure: -standing, no mission rewards                           │
│                                                                      │
│  Treasure Pool Access:                                               │
│  • Higher favor = access to rarer pools for treasure rolls          │
│                                                                      │
│  Heat Calculation:                                                   │
│  • Store heat bonus for next combat starting favor                  │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 5: COMBAT STATS SUMMARY (Display Screen)                       │
│  ────────────────────────────────────────────────────────────────── │
│  Show per-character:                                                 │
│  • Damage dealt / taken                                             │
│  • Kills (lethal/non-lethal breakdown)                              │
│  • Critical hits / misses                                           │
│  • Showboat attempts / successes                                    │
│  • Individual mission result                                        │
│  • Favor change (start → end with breakdown)                        │
│  • Itemized reward list                                             │
│                                                                      │
│  Show for group:                                                     │
│  • Total combat time / rounds                                       │
│  • Group favor achieved                                             │
│  • Group mission result                                             │
│  • Total gold earned (with multiplier breakdown)                    │
│  • Faction standing changes                                         │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  STEP 6: DISTRIBUTE REWARDS                                          │
│  ────────────────────────────────────────────────────────────────── │
│  • Gold → Party gold pool                                           │
│  • Tokens → Per-character token counts (Red, Blue, Green)           │
│  • Items → Per-character inventory                                  │
│  • Faction standing → GauntletContext.factionStandings              │
│  • Heat → Store in gauntletState for next combat                    │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 7. Heat System (Crowd Memory)

The crowd "remembers" exceptional performances, giving characters a starting favor bonus in the next combat.

### Heat Calculation

```javascript
const calculateHeat = (finalFavor, startingFavor, isVictory) => {
  let heat = 0;
  
  // Base heat from high favor
  if (finalFavor >= 86) heat += 10;       // Legendary
  else if (finalFavor >= 71) heat += 7;   // Beloved
  else if (finalFavor >= 56) heat += 4;   // Popular
  else if (finalFavor >= 41) heat += 2;   // Noticed
  // Below 41: No heat bonus
  
  // Bonus for improvement during combat
  const improvement = finalFavor - startingFavor;
  if (improvement >= 30) heat += 5;       // Massive improvement
  else if (improvement >= 20) heat += 3;
  else if (improvement >= 10) heat += 1;
  
  // Victory bonus
  if (isVictory) heat += 3;
  
  // Decay: Heat reduces by 20% each rest phase without combat
  // (handled separately)
  
  return Math.min(heat, 20); // Cap at 20
};

// Applied at next combat start
const applyHeat = (baseStartingFavor, heat) => {
  return Math.min(100, baseStartingFavor + heat);
};
```

### Heat Decay

```javascript
// Called at start of rest phase if no combat since last rest
const decayHeat = (currentHeat) => {
  return Math.floor(currentHeat * 0.8); // 20% decay
};
```

---

## 8. Reward Pools & Randomization

### Token Types

| Token | Color | Emoji | Primary Use |
|-------|-------|-------|-------------|
| Green | 🟢 | 💚 | Common consumables, basic materials |
| Blue | 🔵 | 💙 | Uncommon items, spell scrolls |
| Red | 🔴 | ❤️ | Rare items, equipment upgrades |

### Treasure Pool Tiers

```javascript
const TREASURE_POOLS = {
  common: {
    minCrowdFavor: 0,
    items: [/* Common items, consumables */],
    goldRange: { min: 10, max: 30 }
  },
  uncommon: {
    minCrowdFavor: 26,
    minGroupFavor: 40,
    items: [/* Uncommon items */],
    goldRange: { min: 25, max: 75 }
  },
  rare: {
    minCrowdFavor: 51,
    minGroupFavor: 60,
    items: [/* Rare items */],
    goldRange: { min: 50, max: 150 }
  },
  veryRare: {
    minCrowdFavor: 76,
    minGroupFavor: 80,
    items: [/* Very Rare items */],
    goldRange: { min: 100, max: 300 }
  },
  legendary: {
    minCrowdFavor: 90,
    minGroupFavor: 95,
    items: [/* Legendary items */],
    goldRange: { min: 200, max: 500 }
  }
};

const getAccessiblePools = (individualFavor, groupFavor) => {
  return Object.entries(TREASURE_POOLS)
    .filter(([tier, pool]) => {
      const hasIndividualAccess = individualFavor >= (pool.minCrowdFavor || 0);
      const hasGroupAccess = groupFavor >= (pool.minGroupFavor || 0);
      return hasIndividualAccess || hasGroupAccess;
    })
    .map(([tier]) => tier);
};

const rollTreasure = (accessiblePools) => {
  // Weight higher pools less (rarer finds)
  const poolWeights = {
    common: 40,
    uncommon: 25,
    rare: 20,
    veryRare: 10,
    legendary: 5
  };
  
  // Filter to accessible pools and calculate weighted random
  const validPools = accessiblePools.filter(p => poolWeights[p]);
  const totalWeight = validPools.reduce((sum, p) => sum + poolWeights[p], 0);
  
  let roll = Math.random() * totalWeight;
  for (const pool of validPools) {
    roll -= poolWeights[pool];
    if (roll <= 0) {
      return rollFromPool(pool);
    }
  }
  
  return rollFromPool('common'); // Fallback
};
```

---

## 9. Non-Lethal Strike System

### D&D 5e Rules

- When reducing a creature to 0 HP with a **melee attack**, attacker can choose non-lethal
- Creature falls unconscious and stable (not dying)
- Only works with melee attacks - ranged and most spells cannot be non-lethal
- Unarmed strikes are inherently melee and can be non-lethal

### Attack Type Properties

```javascript
// Weapon/attack properties
weapon: {
  name: "Longsword",
  damage: "1d8",
  damageType: "slashing",
  isMelee: true,           // Required for non-lethal
  canBeNonLethal: true,    // Explicitly allowed
  isUnarmed: false
}

// Unarmed strike (all characters)
const BASE_UNARMED = {
  name: "Unarmed Strike",
  actionType: "action",
  attackType: "melee",
  range: 5,
  damage: "1",             // 1 + STR modifier
  damageType: "bludgeoning",
  isMelee: true,
  canBeNonLethal: true,
  isUnarmed: true
};

// Monk enhanced unarmed
const MONK_UNARMED = {
  ...BASE_UNARMED,
  damage: "1d6",           // Scales with Martial Arts die
  usesDexOrStr: true,      // Can use DEX
  partOfFlurry: true
};
```

### Non-Lethal Decision Flow

```javascript
// When attack would reduce target to 0 HP
const handlePotentialKill = (attacker, target, attack, damage) => {
  const wouldKill = target.hp - damage <= 0;
  
  if (wouldKill && attack.isMelee && attack.canBeNonLethal) {
    // Show choice popup
    dispatch({
      type: 'SHOW_NON_LETHAL_CHOICE',
      payload: {
        attackerId: attacker.id,
        targetId: target.id,
        damage,
        callbacks: {
          onLethal: () => executeLethalKill(target),
          onNonLethal: () => executeNonLethalTakedown(target, attacker)
        }
      }
    });
    return 'PENDING_CHOICE';
  }
  
  // Ranged/spell or cannot be non-lethal - automatic kill
  return executeLethalKill(target);
};

const executeNonLethalTakedown = (target, attacker) => {
  dispatch({
    type: 'SET_TARGET_UNCONSCIOUS',
    payload: {
      targetId: target.id,
      isNonLethal: true,
      knockedOutBy: attacker.id,
      effects: ['unconscious', 'stable']
    }
  });
  
  // Award favor
  dispatch({
    type: 'PROCESS_COMBAT_EVENT_FAVOR',
    payload: {
      characterId: attacker.id,
      eventType: 'NON_LETHAL_TAKEDOWN',
      eventData: { targetCR: target.cr }
    }
  });
};
```

### Crowd Favor Integration

| Action | Individual Favor | Group Bonus |
|--------|-----------------|-------------|
| Non-Lethal Takedown | +4 | +2 |
| Non-Lethal on CR 3+ | +6 | +3 |
| All Non-Lethal Victory | +15 (group) | - |
| Non-Lethal during "Mercy!" event | ×2 favor | ×2 |

### Faction Preferences

| Faction | Non-Lethal Stance | Standing Effect |
|---------|-------------------|-----------------|
| Deep Bloom | ❤️ Loves | +3 standing per non-lethal |
| Crystal Court | 👍 Appreciates | +1 standing per non-lethal |
| House Zauvirr | 😐 Neutral | No effect |
| Veins of Stone | 😐 Neutral | No effect |
| Obsidian Choir | 👎 Dislikes | -2 standing per non-lethal |
| Emberbrand Legion | 👎 Dislikes | -1 standing per non-lethal |
| House Xil'raen | 😐 Conditional | +2 if stylish, -1 if boring |
| Gloomforged Syndicate | 👍 Appreciates | +1 (potential ransom value) |

### Non-Lethal Missions

```javascript
// New mission triggers for FactionMissions.js
case 'no_lethal_kills':
  // Win without killing anyone
  return combatStats.lethalKills === 0 && combatStats.nonLethalKills > 0;

case 'execute_unconscious':
  // Kill an unconscious enemy (dark)
  return combatStats.executedUnconscious > 0;

case 'spare_last_enemy':
  // Knock out the final enemy
  return combatStats.sparedLastEnemy === true;

case 'knockout_spree':
  // Knock out 3+ enemies non-lethally
  return combatStats.nonLethalKills >= 3;
```

---

## 10. Faction Standing Integration

### Standing Changes from Combat

| Event | Standing Change | Notes |
|-------|-----------------|-------|
| Complete faction mission | +8 to +12 | Based on difficulty |
| Fail faction mission | -3 to -5 | |
| Spectacular mission success | +5 additional | All optionals done |
| Group favor 75%+ | +2 | With spectating factions |
| Group favor 85%+ | +3 | With spectating factions |
| Group favor 95%+ | +5 | With spectating factions |
| Legendary favor + victory | +5 | With chosen sponsor |
| Non-lethal (Deep Bloom) | +3 per | |
| Non-lethal (Obsidian Choir) | -2 per | |
| Execute unconscious (Obsidian Choir) | +5 | Dark but they like it |

### Rival Faction Penalties

When completing missions for one faction, their rival loses standing:

```javascript
const applyRivalPenalty = (factionId, standingGain) => {
  const faction = getFaction(factionId);
  if (faction.rival) {
    const rivalPenalty = -Math.floor(standingGain / 2);
    updateFactionStanding(faction.rival, rivalPenalty);
  }
};
```

---

## 11. Implementation Architecture

### New Files to Create

```
src/
├── systems/
│   ├── CrowdFavorRewardSystem.js     # Main reward calculation
│   └── NonLethalSystem.js            # Non-lethal strike handling
├── utils/
│   └── treasurePoolUtils.js          # Treasure pool access & rolls
└── components/
    └── Gauntlet/
        ├── CombatEndScreen/
        │   ├── CombatEndScreen.jsx       # Main results UI
        │   ├── CombatEndScreen.css       # Styling
        │   ├── CombatStatsPanel.jsx      # Per-character stats
        │   ├── RewardBreakdown.jsx       # Itemized rewards
        │   └── FavorTierDisplay.jsx      # Tier achieved display
        └── components/
            └── NonLethalChoicePopup.jsx  # Kill/KO choice UI
```

### Files to Modify

```
src/
├── systems/
│   └── ShowboatSystem.js             # Add new combat events
├── utils/
│   └── crowdFavorCalculation.js      # Add new starting sources
├── context/
│   ├── GauntletContext.jsx           # Add heat, results tracking
│   └── GameContext/reducers/combat/
│       ├── combatCoreReducer.js      # Handle unconscious state
│       └── specialActions/
│           └── crowdFavorReducer.js  # New action types
└── components/
    └── Gauntlet/
        └── FactionMissions.js        # Add non-lethal triggers
```

### State Structure Additions

```javascript
// Add to GauntletContext state
combatResults: {
  lastCombat: {
    duration: 0,           // Rounds
    victory: false,
    waveNumber: 1,
    modifiersUsed: [],
    
    characterResults: {
      [characterId]: {
        startingFavor: 50,
        endingFavor: 75,
        favorHistory: [],
        combatStats: {
          damageDealt: 0,
          damageTaken: 0,
          kills: 0,
          lethalKills: 0,
          nonLethalKills: 0,
          crits: 0,
          misses: 0,
          showboatsAttempted: 0,
          showboatsSucceeded: 0,
          // ... etc
        },
        individualMission: { id, success, rewards },
        tokenRewards: { red: 0, blue: 1, green: 2 },
        treasureRolls: [],
        heatGenerated: 7
      }
    },
    
    groupResults: {
      averageFavor: 68,
      groupFavorBonuses: [],
      groupMission: { id, success, rewards },
      baseGold: 150,
      modifierMultiplier: 1.5,
      totalGold: 225,
      factionStandingChanges: {},
      teamTokens: { green: 2 }
    }
  }
},

// Heat storage (persists between combats)
characterHeat: {
  [characterId]: 7  // Starting favor bonus for next combat
}
```

---

## 12. Crowd Favor Notification Popups

The system needs visual feedback when crowd favor changes occur. Based on the existing `ActionResultPopup.jsx` pattern, we'll create a dedicated popup for favor notifications.

### Reference: ActionResultPopup Pattern

The existing ActionResultPopup has:
- Auto-dismiss with countdown timer (8 seconds)
- Dual display: bottom (normal) + top (rotated 180°)
- Visual timer bar
- Manual dismiss button
- Uses `createPortal` to render at document.body level

### CrowdFavorPopup Component Design

```jsx
// CrowdFavorPopup.jsx - Auto-dismissing favor notification
// Duration: 10 seconds with visible countdown

const CrowdFavorPopup = ({
  favorEvent,      // { characterName, characterToken, eventType, favorChange, newFavor, description }
  onDismiss,
  duration = 10000 // 10 seconds
}) => {
  // Use same timer pattern as ActionResultPopup
  // Show on both top and bottom screens
  // Top popup rotated 180° for opposite player view
};
```

### Favor Event Types & Display

| Event Type | Icon | Color | Example Text |
|------------|------|-------|--------------|
| FIRST_STRIKE | ⚡ | Gold | "FIRST STRIKE! +5 Favor" |
| KILL_ENEMY | ⚔️ | Green | "Enemy Slain! +3 Favor" |
| CRITICAL_HIT | 💥 | Gold | "CRITICAL HIT! +5 Favor" |
| NON_LETHAL_TAKEDOWN | 🤚 | Blue | "Mercy! +4 Favor" |
| OVERKILL | 💀 | Red | "OVERKILL! +8 Favor" |
| SHOWBOAT_SUCCESS | 🎭 | Purple | "The crowd roars! +12 Favor" |
| SHOWBOAT_FAIL | 😬 | Gray | "Awkward silence... -3 Favor" |
| CRITICAL_MISS | 💨 | Gray | "Fumble! -2 Favor" |
| DROPPED_TO_ZERO | 😵 | Red | "Downed! -8 Favor" |
| REVIVE_ALLY | 💚 | Green | "Ally Revived! +5 Favor" |
| COMBO_ATTACK | 🔗 | Cyan | "COMBO! +4 Favor" |
| TANK_STANDING | 🛡️ | Gold | "Still standing! +5 Favor" |
| DRAMATIC_SPELL | ✨ | Purple | "Spectacular! +8 Favor" |

### Popup Queue System

Multiple favor events can happen quickly. Use a queue system:

```javascript
// State in crowdFavorReducer.js
crowdFavorPopupQueue: [
  { id: 1, characterId, eventType, favorChange, description, timestamp },
  { id: 2, characterId, eventType, favorChange, description, timestamp }
]

// Actions
'ADD_TO_FAVOR_POPUP_QUEUE'  // Add event to queue
'SHIFT_FAVOR_POPUP_QUEUE'   // Remove first item after display
'CLEAR_FAVOR_POPUP_QUEUE'   // Clear all (e.g., combat end)
```

### Visual Design

```
┌──────────────────────────────────────────────────┐
│  ⚡ FIRST STRIKE!                                │
│                                                  │
│  [Token]  Darius                                 │
│                                                  │
│  +5 Crowd Favor                                  │
│  ───────────────────────── (Current: 55)        │
│                                                  │
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░  10s                 │
│  [  OK  ]                                        │
└──────────────────────────────────────────────────┘
```

### Key Features

1. **10-Second Auto-Close**: Events auto-dismiss after 10 seconds
2. **Visual Timer Bar**: Shows remaining time
3. **Manual Dismiss**: "OK" button for quick close
4. **Dual Display**: Shows on both top and bottom screens
5. **Queue Processing**: Multiple events shown sequentially
6. **Character Context**: Shows token and name of character receiving favor
7. **Running Total**: Shows new favor value after change

### Implementation Files

```
src/components/GauntletHUD/components/
├── CrowdFavorPopup.jsx       # Main popup component
├── CrowdFavorPopup.css       # Styling with animations
└── FavorPopupManager.jsx     # Queue manager component
```

### CSS Classes (based on ActionResultPopup.css pattern)

```css
.crowd-favor-popup {
  position: fixed;
  z-index: 10000;
  /* Animation similar to ActionResultPopup */
}

.crowd-favor-popup.bottom {
  bottom: 20%;
  left: 50%;
  transform: translateX(-50%);
}

.crowd-favor-popup.top {
  top: 20%;
  left: 50%;
  transform: translateX(-50%) rotate(180deg);
}

.crowd-favor-content.rotated {
  transform: rotate(180deg);
}

.favor-change-positive { color: #4ade80; }
.favor-change-negative { color: #ef4444; }
.favor-timer-bar {
  /* Animated width from 100% to 0% over 10s */
}
```

### Integration with Combat Events

```javascript
// When processing a combat event
dispatch({
  type: 'PROCESS_COMBAT_EVENT_FAVOR',
  payload: { characterId, eventType, eventData }
});

// The reducer should also dispatch to popup queue
dispatch({
  type: 'ADD_TO_FAVOR_POPUP_QUEUE',
  payload: {
    characterId,
    characterName: character.name,
    characterToken: character.tokenUrl,
    eventType,
    favorChange: calculatedChange,
    newFavor: updatedFavor,
    description: getEventDescription(eventType),
    timestamp: Date.now()
  }
});
```

---

## 13. Additional Ideas

### A. Crowd Favorite Mechanic
Each round, the crowd picks a "favorite" based on actions. That character gets +2 favor per round they hold the title. Display as golden highlight on portrait.

### B. Crowd Chants
At 70+ favor, the crowd starts chanting the character's name:
- Advantage on Intimidation checks
- +1 to showboat skill checks
- Visual/audio feedback in UI

### C. Betting Pool
NPCs bet on fights. If party wins AND a "bet condition" is met:
- "Win in under 5 rounds" → +50 gold from betting pool
- "No one goes down" → +75 gold
- "Kill the boss first" → +100 gold

### D. Signature Moves
Characters can register a "signature move" (specific attack + enemy type combination). Successfully performing it grants bonus favor. The crowd loves seeing favorites.

### E. Rivalry System
If one character consistently outperforms another, a friendly "rivalry" develops. Both get bonus favor when one-upping each other.

### F. Crowd Events
Random events during combat:
- **"CHANT!"** - All showboats get +3 favor this round
- **"BLOODLUST!"** - Kills give double favor
- **"MERCY!"** - Non-lethal takedowns give +8 instead of +4
- **"UNDERDOG!"** - Lowest-favor character gets ×2 favor gains
- **"FINALE!"** - On final round, all favor gains ×1.5

---

## Implementation Priority

1. **Phase 1: Core System**
   - [ ] Create `CrowdFavorRewardSystem.js`
   - [ ] Update `ShowboatSystem.js` with new events
   - [ ] Update `crowdFavorCalculation.js` with new sources
   - [ ] Add heat tracking to `GauntletContext.jsx`

2. **Phase 2: Non-Lethal System**
   - [ ] Create `NonLethalSystem.js`
   - [ ] Add unarmed strike action to all characters
   - [ ] Create `NonLethalChoicePopup.jsx`
   - [ ] Update combat reducer for unconscious state

3. **Phase 3: Reward Flow**
   - [ ] Create `CombatEndScreen` component folder
   - [ ] Implement 6-step reward calculation
   - [ ] Create treasure pool utilities
   - [ ] Connect to faction standing system

4. **Phase 4: Polish**
   - [ ] Combat stats display
   - [ ] Favor history breakdown
   - [ ] Visual feedback (crowd favorite, chants)
   - [ ] Crowd events implementation

---

## Files Reference

### Existing Files (Already Read)
- `src/context/GameContext/reducers/combat/specialActions/crowdFavorReducer.js`
- `src/utils/crowdFavorCalculation.js`
- `src/systems/ShowboatSystem.js`
- `cline_docs/GAUNTLET_SPONSOR_MODE_PLAN.md`
- `src/components/Gauntlet/FactionMissions.js`
- `src/context/GauntletContext.jsx`
