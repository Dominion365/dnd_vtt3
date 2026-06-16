# Faction Quest Mission System - Grand Design Document

## Table of Contents
1. [Overview](#overview)
2. [Quest Tier System](#quest-tier-system)
3. [Quest Structure](#quest-structure)
4. [Challenge Mechanics](#challenge-mechanics)
5. [Party Composition Awareness](#party-composition-awareness)
6. [Central Display Meters](#central-display-meters)
7. [Banter System](#banter-system)
8. [File Structure](#file-structure)
9. [Quest Data Format](#quest-data-format)
10. [All Faction Quests](#all-faction-quests)
11. [Reward System](#reward-system)
12. [UI/UX Design](#uiux-design)
13. [State Management](#state-management)
14. [Implementation Phases](#implementation-phases)

---

## Overview

### What Are Faction Quests?

Faction Quests are **multi-part narrative adventures** that unlock when the party reaches standing thresholds (25, 50, 80) with a faction. Unlike arena combat missions, these are **RPG-style choose-your-own-adventure experiences** where:

1. **All party members participate** - each gets scenes, choices, and tests
2. **Non-combat challenges** - skill checks, ability checks, saves, class features
3. **Cooperative moments** - joint efforts, combined checks, teambuilding
4. **Narrative progression** - branching paths based on successes/failures
5. **Character-specific content** - unique dialogue and options based on who's in the party
6. **Faction world-building** - reveals the faction's schemes beyond the arena

### Design Philosophy

- **Everyone Contributes**: No single character carries the mission
- **Class Identity Matters**: Each class has unique ways to shine
- **Failure is Interesting**: Failed checks create narrative tension, not game-overs
- **Teamwork Builds Bonds**: Cross-party banter reinforces the gladiator team dynamic
- **Faction Schemes**: Missions hint at the grander world and faction politics

---

## Quest Tier System

### Standing Thresholds

| Standing | Quest Tier | Unlock Text | Faction Perspective |
|----------|------------|-------------|---------------------|
| 25+ | **Tier 1: Proving Ground** | "The faction takes notice..." | Testing the party's usefulness |
| 50+ | **Tier 2: Trusted Operative** | "You've earned their trust..." | Party is a valuable asset |
| 80+ | **Tier 3: Champion's Gambit** | "You are their champions..." | Party is essential to faction goals |

### Quest Characteristics by Tier

```javascript
const QUEST_TIERS = {
  tier1: {
    name: 'Proving Ground',
    requiredStanding: 25,
    sceneCount: { min: 3, max: 5 },
    factionTax: 0.50, // 50% of rewards go to faction
    estimatedDuration: '10-20 minutes',
    complexity: 'Low',
    rewardQuality: 'Standard',
    description: 'Simple fetch, scout, or retrieval missions to prove worth'
  },
  tier2: {
    name: 'Trusted Operative',
    requiredStanding: 50,
    sceneCount: { min: 5, max: 8 },
    factionTax: 0.25, // 25% of rewards go to faction
    estimatedDuration: '20-35 minutes',
    complexity: 'Medium',
    rewardQuality: 'Elite',
    description: 'Strategic operations requiring skill and discretion'
  },
  tier3: {
    name: "Champion's Gambit",
    requiredStanding: 80,
    sceneCount: { min: 8, max: 12 },
    factionTax: 0.10, // Only 10% to faction - you're almost equals now
    estimatedDuration: '35-50 minutes',
    complexity: 'High',
    rewardQuality: 'Legendary',
    description: 'Critical missions central to faction schemes'
  }
};
```

### Reward Scaling

| Tier | Gold Range | Magic Items | Standing Gain | Bonus Tokens |
|------|------------|-------------|---------------|--------------|
| 1 | 50-150 | 1-2 (Uncommon) | 5-10 | 1-2 |
| 2 | 150-400 | 2-4 (Uncommon-Rare) | 10-20 | 2-4 |
| 3 | 400-1000 | 3-6 (Rare-Very Rare) | 15-30 | 4-8 |

---

## Quest Structure

### Scene Types

```javascript
const SCENE_TYPES = {
  // ═══════════════════════════════════════════════════════════════
  // NARRATIVE SCENES
  // ═══════════════════════════════════════════════════════════════
  
  BRIEFING: {
    description: 'Mission introduction by faction leader',
    features: [
      'Faction leader dialogue with portrait',
      'Mission context and stakes explained',
      'Party can offer input based on class/skills',
      'Sets the scene and central meter type'
    ]
  },
  
  REVELATION: {
    description: 'Lore/story revelation, world-building',
    features: [
      'Faction secrets revealed',
      'World-building moments',
      'May unlock new dialogue options later',
      'Can trigger character reactions'
    ]
  },
  
  RESOLUTION: {
    description: 'Mission conclusion and rewards',
    features: [
      'Outcome based on success points',
      'Faction leader reaction dialogue',
      'Rewards distributed',
      'Standing changes applied'
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // CHALLENGE SCENES
  // ═══════════════════════════════════════════════════════════════
  
  CHALLENGE_INDIVIDUAL: {
    description: 'One character faces a test',
    features: [
      'Character selected or assigned',
      'Single skill/ability/save check',
      'Class-specific alternatives available',
      'Success/failure affects central meter'
    ]
  },
  
  CHALLENGE_GROUP: {
    description: 'All characters contribute to a shared goal',
    features: [
      'Every party member makes a check',
      'Threshold success (e.g., 3 of 4 must pass)',
      'Or cumulative DC (total must beat target)',
      'Major narrative beat'
    ]
  },
  
  CHALLENGE_SEQUENTIAL: {
    description: 'Characters act in sequence, building on each other',
    features: [
      'Turn order determined by initiative or narrative',
      'Previous success grants bonuses to next character',
      'Chain of events with escalating stakes',
      'Relay-style teamwork'
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // COOPERATIVE SCENES
  // ═══════════════════════════════════════════════════════════════
  
  JOINT_EFFORT: {
    description: 'Two or more characters work together',
    features: [
      'Select 2-3 characters to participate',
      'Combined check mechanics',
      'Banter unlocked on success',
      'Unique interactions between specific class pairs'
    ]
  },
  
  BANTER: {
    description: 'Character interaction and bonding',
    features: [
      'Cross-party dialogue',
      'Class-specific reactions',
      'Builds team cohesion narrative',
      'No mechanical effect, pure roleplay'
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // CHOICE SCENES
  // ═══════════════════════════════════════════════════════════════
  
  CHOICE_BRANCH: {
    description: 'Party chooses between approaches',
    features: [
      'Multiple paths forward',
      'Some options require specific classes',
      'Each path has different challenges',
      'Affects subsequent scenes'
    ]
  },
  
  CHOICE_INDIVIDUAL: {
    description: 'One character makes a decision for the party',
    features: [
      'Moral or tactical dilemma',
      'Character personality matters',
      'May affect faction standing differently',
      'Other characters can react'
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // ACTION SCENES
  // ═══════════════════════════════════════════════════════════════
  
  CLIMAX: {
    description: 'Final challenge, all hands on deck',
    features: [
      'Highest stakes checks',
      'All characters involved',
      'Multiple success paths',
      'Determines mission outcome tier'
    ]
  },
  
  COMBAT_MINI: {
    description: 'Brief combat encounter (not full arena fight)',
    features: [
      'Single round or quick resolution',
      'Attack rolls vs AC',
      'Quick tactical decisions',
      'Can be avoided with prior successes'
    ]
  }
};
```

### Scene Flow Example

```
┌─────────────┐
│  BRIEFING   │ ─── Faction leader explains mission
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  CHOICE_BRANCH  │ ─── Party chooses approach (A, B, or C)
└────────┬────────┘
         │
    ┌────┴────┬────────────┐
    ▼         ▼            ▼
┌───────┐  ┌───────┐  ┌───────┐
│Path A │  │Path B │  │Path C │
└───┬───┘  └───┬───┘  └───┬───┘
    │          │          │
    └────┬─────┴──────────┘
         │
         ▼
┌─────────────────────┐
│ CHALLENGE_INDIVIDUAL│ ─── Each character tests their specialty
└─────────┬───────────┘
          │
          ▼
┌─────────────────┐
│  JOINT_EFFORT   │ ─── Two characters work together
└────────┬────────┘
         │
         ▼
┌─────────────┐
│   BANTER    │ ─── Unlocked if joint effort succeeded
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   CLIMAX    │ ─── Final challenge, stakes highest
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ RESOLUTION  │ ─── Outcome, rewards, faction reaction
└─────────────┘
```

---

## Challenge Mechanics

### Challenge Types

```javascript
const CHALLENGE_TYPES = {
  // ═══════════════════════════════════════════════════════════════
  // CORE D&D CHECKS
  // ═══════════════════════════════════════════════════════════════
  
  SKILL_CHECK: {
    format: { skill: 'stealth', dc: 14 },
    description: 'Standard skill check using proficiency',
    examples: ['Stealth to sneak past guards', 'Persuasion to convince an NPC']
  },
  
  ABILITY_CHECK: {
    format: { ability: 'strength', dc: 15 },
    description: 'Raw ability check without skill',
    examples: ['Strength to break chains', 'Intelligence to solve puzzle']
  },
  
  SAVING_THROW: {
    format: { save: 'wisdom', dc: 13 },
    description: 'Saving throw against effect',
    examples: ['Wisdom save vs fear aura', 'Constitution save vs poison']
  },
  
  CONTEST: {
    format: { skill: 'athletics', vs: 'athletics', npcMod: 5 },
    description: 'Opposed check against NPC',
    examples: ['Grapple attempt', 'Insight vs Deception']
  },
  
  // ═══════════════════════════════════════════════════════════════
  // CLASS-SPECIFIC CHECKS
  // ═══════════════════════════════════════════════════════════════
  
  CLASS_FEATURE: {
    format: { feature: 'sneak_attack', requirement: 'has_feature' },
    description: 'Requires specific class feature',
    examples: ['Use Cunning Action to disengage', 'Channel Divinity to turn undead']
  },
  
  SPELL_CHECK: {
    format: { spellSchool: 'illusion', requirement: 'can_cast', altDC: 14 },
    description: 'Cast a spell or make Arcana check',
    examples: ['Cast Disguise Self or Arcana DC 14', 'Use divine magic or Religion DC 15']
  },
  
  TOOL_PROFICIENCY: {
    format: { tool: 'thieves_tools', dc: 12, altSkill: 'sleight_of_hand', altDC: 15 },
    description: 'Use tool proficiency or alternative',
    examples: ['Pick lock with tools or Sleight of Hand', 'Use Smith tools or Strength']
  },
  
  // ═══════════════════════════════════════════════════════════════
  // SPECIAL CHECKS
  // ═══════════════════════════════════════════════════════════════
  
  COMBAT_MINI: {
    format: { type: 'attack', vsAC: 16, damage: '2d6', stat: 'best_attack' },
    description: 'Quick combat check',
    examples: ['Strike the guard', 'Deflect the arrow']
  },
  
  RESOURCE_SPEND: {
    format: { resource: 'spell_slot', level: 1, effect: 'auto_success' },
    description: 'Spend resource for guaranteed success',
    examples: ['Cast a spell for auto-pass', 'Use Ki point for advantage']
  },
  
  GROUP_CUMULATIVE: {
    format: { skill: 'stealth', cumulativeDC: 50 },
    description: 'All party rolls added together',
    examples: ['Combined stealth to evade', 'Group athletics to push boulder']
  }
};
```

### Joint Effort Mechanics

```javascript
const JOINT_EFFORT_TYPES = {
  // Two characters, both roll
  COMBINED_CHECK: {
    description: 'Both roll, take highest. If both beat DC-5, advantage on result.',
    example: {
      participants: 2,
      primary: { skill: 'athletics', dc: 15 },
      secondary: { skill: 'athletics', dc: 15 },
      synergy: { threshold: 10, bonus: 'advantage' }
    }
  },
  
  // Success chain
  RELAY_CHECK: {
    description: 'Each success grants +2 to the next character.',
    example: {
      participants: 'all',
      check: { skill: 'stealth', baseDC: 14 },
      relay: { successBonus: 2, failurePenalty: -1 }
    }
  },
  
  // Different skills working together
  COMPLEMENTARY_CHECK: {
    description: 'Different skills, both needed for full success.',
    example: {
      primary: { skill: 'thieves_tools', dc: 14, role: 'Pick the lock' },
      secondary: { skill: 'perception', dc: 12, role: 'Watch for guards' },
      outcomes: {
        bothSucceed: 'Clean entry, bonus success points',
        primaryOnly: 'Entry achieved but noise made',
        secondaryOnly: 'Guards spotted but lock jammed',
        bothFail: 'Caught in the act'
      }
    }
  },
  
  // Assist mechanic
  ASSIST_CHAIN: {
    description: 'Others assist, each success lowers DC by 2.',
    example: {
      primary: { character: 'selected', skill: 'persuasion', dc: 18 },
      assistants: { skill: 'insight', dc: 10, bonus: -2 }
    }
  }
};
```

### DC Scaling by Tier

```javascript
const DC_SCALING = {
  tier1: {
    easy: 10,
    medium: 12,
    hard: 14,
    veryHard: 16
  },
  tier2: {
    easy: 12,
    medium: 14,
    hard: 16,
    veryHard: 18
  },
  tier3: {
    easy: 14,
    medium: 16,
    hard: 18,
    veryHard: 20
  }
};
```

---

## Party Composition Awareness

### The 11 Possible Party Members

Each of the 11 D&D classes brings unique strengths to faction quests:

```javascript
const CLASS_PROFILES = {
  barbarian: {
    name: 'Barbarian',
    icon: '⚔️',
    primaryStrengths: ['strength', 'constitution', 'intimidation'],
    questRoles: ['Breaker', 'Tank', 'Intimidator'],
    uniqueContributions: [
      'Break through obstacles with raw strength',
      'Endure environmental hazards',
      'Terrify enemies into submission',
      'Rage through pain'
    ],
    signatureChecks: [
      { skill: 'athletics', bonus: 'high' },
      { skill: 'intimidation', bonus: 'medium' },
      { save: 'strength', bonus: 'high' },
      { save: 'constitution', bonus: 'high' }
    ]
  },
  
  bard: {
    name: 'Bard',
    icon: '🎭',
    primaryStrengths: ['charisma', 'performance', 'deception', 'persuasion'],
    questRoles: ['Face', 'Distraction', 'Inspiration'],
    uniqueContributions: [
      'Talk your way through any situation',
      'Create distractions with performance',
      'Inspire allies with Bardic Inspiration',
      'Jack of all trades flexibility'
    ],
    signatureChecks: [
      { skill: 'performance', bonus: 'high' },
      { skill: 'persuasion', bonus: 'high' },
      { skill: 'deception', bonus: 'high' },
      { feature: 'bardic_inspiration' }
    ]
  },
  
  cleric: {
    name: 'Cleric',
    icon: '✝️',
    primaryStrengths: ['wisdom', 'religion', 'insight', 'medicine'],
    questRoles: ['Healer', 'Divine Authority', 'Undead Expert'],
    uniqueContributions: [
      'Heal and restore allies mid-mission',
      'Divine knowledge and religious authority',
      'Turn or destroy undead',
      'Blessings and protections'
    ],
    signatureChecks: [
      { skill: 'religion', bonus: 'high' },
      { skill: 'medicine', bonus: 'high' },
      { skill: 'insight', bonus: 'medium' },
      { feature: 'channel_divinity' }
    ]
  },
  
  druid: {
    name: 'Druid',
    icon: '🌿',
    primaryStrengths: ['wisdom', 'nature', 'animal_handling', 'survival'],
    questRoles: ['Scout (Wild Shape)', 'Nature Expert', 'Healer'],
    uniqueContributions: [
      'Wild Shape for infiltration and scouting',
      'Communicate with animals and plants',
      'Nature-based problem solving',
      'Healing and restoration'
    ],
    signatureChecks: [
      { skill: 'nature', bonus: 'high' },
      { skill: 'animal_handling', bonus: 'high' },
      { skill: 'survival', bonus: 'medium' },
      { feature: 'wild_shape' }
    ]
  },
  
  fighter: {
    name: 'Fighter',
    icon: '🛡️',
    primaryStrengths: ['strength', 'dexterity', 'athletics', 'combat'],
    questRoles: ['Warrior', 'Tactical Leader', 'Guardian'],
    uniqueContributions: [
      'Superior combat prowess',
      'Tactical assessment and planning',
      'Protect allies in dangerous situations',
      'Physical challenges and endurance'
    ],
    signatureChecks: [
      { skill: 'athletics', bonus: 'high' },
      { skill: 'intimidation', bonus: 'medium' },
      { combat: 'attack_roll', bonus: 'high' },
      { feature: 'action_surge' }
    ]
  },
  
  monk: {
    name: 'Monk',
    icon: '👊',
    primaryStrengths: ['dexterity', 'wisdom', 'acrobatics', 'stealth'],
    questRoles: ['Infiltrator', 'Speed Runner', 'Precision Striker'],
    uniqueContributions: [
      'Unmatched mobility and speed',
      'Stealth and infiltration',
      'Stunning strikes for quick takedowns',
      'Mental discipline and focus'
    ],
    signatureChecks: [
      { skill: 'acrobatics', bonus: 'high' },
      { skill: 'stealth', bonus: 'high' },
      { skill: 'insight', bonus: 'medium' },
      { feature: 'stunning_strike' }
    ]
  },
  
  paladin: {
    name: 'Paladin',
    icon: '⚜️',
    primaryStrengths: ['strength', 'charisma', 'persuasion', 'insight'],
    questRoles: ['Leader', 'Protector', 'Evil Detector'],
    uniqueContributions: [
      'Inspiring leadership presence',
      'Divine Sense to detect evil',
      'Lay on Hands for emergency healing',
      'Aura of protection for allies'
    ],
    signatureChecks: [
      { skill: 'persuasion', bonus: 'high' },
      { skill: 'insight', bonus: 'medium' },
      { feature: 'divine_sense' },
      { feature: 'lay_on_hands' }
    ]
  },
  
  ranger: {
    name: 'Ranger',
    icon: '🏹',
    primaryStrengths: ['dexterity', 'wisdom', 'survival', 'perception'],
    questRoles: ['Scout', 'Tracker', 'Trap Expert'],
    uniqueContributions: [
      'Track enemies and find hidden paths',
      'Spot traps and ambushes',
      'Navigate natural environments',
      'Ranged combat support'
    ],
    signatureChecks: [
      { skill: 'survival', bonus: 'high' },
      { skill: 'perception', bonus: 'high' },
      { skill: 'stealth', bonus: 'medium' },
      { feature: 'favored_enemy' }
    ]
  },
  
  rogue: {
    name: 'Rogue',
    icon: '🗡️',
    primaryStrengths: ['dexterity', 'stealth', 'thieves_tools', 'sleight_of_hand'],
    questRoles: ['Infiltrator', 'Lock Picker', 'Trap Disabler'],
    uniqueContributions: [
      'Master of stealth and shadows',
      'Open any lock, disable any trap',
      'Cunning Action for quick escapes',
      'Expertise in key skills'
    ],
    signatureChecks: [
      { skill: 'stealth', bonus: 'very_high' },
      { skill: 'thieves_tools', bonus: 'very_high' },
      { skill: 'sleight_of_hand', bonus: 'high' },
      { feature: 'cunning_action' }
    ]
  },
  
  sorcerer: {
    name: 'Sorcerer',
    icon: '✨',
    primaryStrengths: ['charisma', 'arcana', 'intimidation', 'metamagic'],
    questRoles: ['Raw Power', 'Magical Problem Solver', 'Blaster'],
    uniqueContributions: [
      'Raw magical power on demand',
      'Metamagic for flexible solutions',
      'Subtle spell for hidden casting',
      'Bloodline-specific abilities'
    ],
    signatureChecks: [
      { skill: 'arcana', bonus: 'high' },
      { skill: 'persuasion', bonus: 'medium' },
      { feature: 'metamagic' },
      { feature: 'sorcery_points' }
    ]
  },
  
  warlock: {
    name: 'Warlock',
    icon: '👁️',
    primaryStrengths: ['charisma', 'intimidation', 'arcana', 'deception'],
    questRoles: ['Dark Bargainer', 'Eldritch Power', 'Forbidden Lore'],
    uniqueContributions: [
      'Eldritch Invocations for unique solutions',
      'Patron connections for forbidden knowledge',
      'Intimidation through dark power',
      'Pact abilities (Tome, Chain, Blade)'
    ],
    signatureChecks: [
      { skill: 'intimidation', bonus: 'high' },
      { skill: 'arcana', bonus: 'high' },
      { skill: 'deception', bonus: 'medium' },
      { feature: 'eldritch_invocations' }
    ]
  },
  
  wizard: {
    name: 'Wizard',
    icon: '📚',
    primaryStrengths: ['intelligence', 'arcana', 'investigation', 'history'],
    questRoles: ['Knowledge', 'Ritual Caster', 'Counter-Magic'],
    uniqueContributions: [
      'Vast spell selection for any situation',
      'Ritual casting without spell slots',
      'Identify magic items and effects',
      'Historical and arcane knowledge'
    ],
    signatureChecks: [
      { skill: 'arcana', bonus: 'very_high' },
      { skill: 'investigation', bonus: 'high' },
      { skill: 'history', bonus: 'high' },
      { feature: 'ritual_casting' }
    ]
  }
};
```

### Dynamic Challenge Generation

When a scene requires individual challenges, the system generates appropriate tests based on party composition:

```javascript
function generatePartyChallenge(scene, partyClasses) {
  const challenges = [];
  
  for (const characterClass of partyClasses) {
    // Find best matching challenge from pool
    const profile = CLASS_PROFILES[characterClass];
    const bestChallenge = scene.challengePool.find(c => 
      c.forClass?.includes(characterClass)
    ) || scene.challengePool.find(c => 
      profile.primaryStrengths.includes(c.skill)
    ) || scene.challengePool[0]; // Fallback
    
    challenges.push({
      ...bestChallenge,
      assignedTo: characterClass,
      dc: adjustDCForClass(bestChallenge.dc, characterClass, bestChallenge.skill)
    });
  }
  
  return challenges;
}
```

---

## Central Display Meters

### Meter Types

Different quests use different central meters to track mission-critical progress:

```javascript
const METER_TYPES = {
  // ═══════════════════════════════════════════════════════════════
  // STEALTH MISSIONS
  // ═══════════════════════════════════════════════════════════════
  
  noise: {
    label: 'Suspicion Level',
    icon: '🔊',
    min: 0,
    max: 10,
    direction: 'up_is_bad',
    failAt: 10,
    visualStyle: 'danger_bar',
    description: 'If suspicion reaches max, alarms trigger',
    thresholds: [
      { value: 3, effect: 'Guards become more alert' },
      { value: 6, effect: 'Patrols double, DC +2' },
      { value: 9, effect: 'One more mistake and alarms sound' }
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // COLLECTION MISSIONS
  // ═══════════════════════════════════════════════════════════════
  
  collected: {
    label: 'Items Retrieved',
    icon: '💎',
    min: 0,
    max: 8,
    direction: 'up_is_good',
    successAt: 8,
    visualStyle: 'progress_bar',
    description: 'Collect all required items for full reward',
    thresholds: [
      { value: 4, effect: 'Halfway there - bonus banter unlocked' },
      { value: 6, effect: 'Almost complete - final push' },
      { value: 8, effect: 'Perfect collection - bonus rewards' }
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // COMBAT/ELIMINATION MISSIONS
  // ═══════════════════════════════════════════════════════════════
  
  eliminated: {
    label: 'Guards Neutralized',
    icon: '💀',
    min: 0,
    max: 6,
    direction: 'up_is_good',
    successAt: 6,
    visualStyle: 'kill_counter',
    description: 'Neutralize all guards before proceeding'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // TIME-PRESSURE MISSIONS
  // ═══════════════════════════════════════════════════════════════
  
  timer: {
    label: 'Time Remaining',
    icon: '⏳',
    min: 0,
    max: 10,
    direction: 'down_is_bad',
    failAt: 0,
    visualStyle: 'countdown',
    description: 'Complete before time runs out',
    decrementOn: ['scene_complete', 'failure']
  },
  
  // ═══════════════════════════════════════════════════════════════
  // RITUAL/PREPARATION MISSIONS
  // ═══════════════════════════════════════════════════════════════
  
  ritual: {
    label: 'Ritual Progress',
    icon: '🔮',
    min: 0,
    max: 100,
    direction: 'up_is_good',
    successAt: 100,
    visualStyle: 'percentage',
    description: 'Complete the ritual before interruption'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // DEFENSE MISSIONS
  // ═══════════════════════════════════════════════════════════════
  
  integrity: {
    label: 'Defenses Holding',
    icon: '🛡️',
    min: 0,
    max: 100,
    direction: 'down_is_bad',
    failAt: 0,
    visualStyle: 'health_bar',
    description: 'Keep defenses intact',
    decrementOn: ['enemy_action', 'failure']
  },
  
  // ═══════════════════════════════════════════════════════════════
  // CHASE/PURSUIT MISSIONS
  // ═══════════════════════════════════════════════════════════════
  
  distance: {
    label: 'Distance to Target',
    icon: '🎯',
    min: 0,
    max: 10,
    direction: 'down_is_good',
    successAt: 0,
    visualStyle: 'chase_bar',
    description: 'Close the gap to catch the target'
  }
};
```

### Meter Display Component

```
┌─────────────────────────────────────────────────────────────────┐
│  SUSPICION LEVEL                                                │
│  ▓▓▓▓▓▓░░░░░░░░░░░░░░ 3/10                                     │
│  ├──────────────┤                                               │
│  "Guards are    "Patrols      "Alarms                          │
│   becoming       doubled"      imminent"                        │
│   alert"                                                        │
└─────────────────────────────────────────────────────────────────┘
```

---

## Banter System

### Overview

Banter is cross-party dialogue that triggers after successful cooperative moments, revealing character personalities and building team bonds.

### Class Pairing Matrix

With 11 classes, there are **55 unique pairs** (11 choose 2). Each pair has themed banter:

```javascript
const BANTER_THEMES = {
  // ═══════════════════════════════════════════════════════════════
  // MARTIAL PAIRS
  // ═══════════════════════════════════════════════════════════════
  
  'barbarian_fighter': {
    theme: 'Warrior Brotherhood',
    tone: 'respectful competition',
    samples: [
      {
        trigger: 'post_combat',
        dialogue: [
          { speaker: 'fighter', text: "Impressive. Raw power, but effective." },
          { speaker: 'barbarian', text: "You fight with too many rules." },
          { speaker: 'fighter', text: "Rules keep you alive." },
          { speaker: 'barbarian', text: "So does breaking skulls." }
        ]
      }
    ]
  },
  
  'barbarian_rogue': {
    theme: 'Brute and Shadow',
    tone: 'mutual bafflement',
    samples: [
      {
        trigger: 'stealth_success',
        dialogue: [
          { speaker: 'rogue', text: "...You're surprisingly quiet for someone your size." },
          { speaker: 'barbarian', text: "I hunt in the wild. Prey hears nothing." },
          { speaker: 'rogue', text: "Remind me never to be your prey." }
        ]
      }
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // CASTER PAIRS
  // ═══════════════════════════════════════════════════════════════
  
  'wizard_sorcerer': {
    theme: 'Study vs Instinct',
    tone: 'academic rivalry',
    samples: [
      {
        trigger: 'magic_success',
        dialogue: [
          { speaker: 'wizard', text: "Interesting technique. Completely theoretically unsound, of course." },
          { speaker: 'sorcerer', text: "And yet it worked." },
          { speaker: 'wizard', text: "Results don't validate methodology!" },
          { speaker: 'sorcerer', text: "*smirks* They do to me." }
        ]
      }
    ]
  },
  
  'warlock_cleric': {
    theme: 'Dark Pact vs Divine Service',
    tone: 'tense disapproval',
    samples: [
      {
        trigger: 'moral_choice',
        dialogue: [
          { speaker: 'cleric', text: "Your... patron. Does it demand much?" },
          { speaker: 'warlock', text: "Less than your god, I imagine." },
          { speaker: 'cleric', text: "My faith is freely given." },
          { speaker: 'warlock', text: "Is it though?" }
        ]
      }
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // CONTRAST PAIRS
  // ═══════════════════════════════════════════════════════════════
  
  'paladin_rogue': {
    theme: 'Honor and Pragmatism',
    tone: 'begrudging respect',
    samples: [
      {
        trigger: 'infiltration_success',
        dialogue: [
          { speaker: 'paladin', text: "I don't approve of these methods." },
          { speaker: 'rogue', text: "And yet you're here." },
          { speaker: 'paladin', text: "The ends justify—" },
          { speaker: 'rogue', text: "Welcome to my world, shiny." }
        ]
      }
    ]
  },
  
  'bard_barbarian': {
    theme: 'Art and Violence',
    tone: 'unlikely friendship',
    samples: [
      {
        trigger: 'victory',
        dialogue: [
          { speaker: 'bard', text: "That was... surprisingly poetic. The way you tore through them." },
          { speaker: 'barbarian', text: "...Poetic?" },
          { speaker: 'bard', text: "Brutal poetry. Like a storm given flesh." },
          { speaker: 'barbarian', text: "...I like that." }
        ]
      }
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // NATURE PAIRS
  // ═══════════════════════════════════════════════════════════════
  
  'druid_ranger': {
    theme: 'Wild Kinship',
    tone: 'easy understanding',
    samples: [
      {
        trigger: 'nature_success',
        dialogue: [
          { speaker: 'ranger', text: "The underdark warps nature. It feels... wrong here." },
          { speaker: 'druid', text: "Not warped. Different. Life adapts." },
          { speaker: 'ranger', text: "Doesn't mean I have to like it." },
          { speaker: 'druid', text: "Give it time. The deep places have their own beauty." }
        ]
      }
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // SKILL SYNERGY PAIRS
  // ═══════════════════════════════════════════════════════════════
  
  'rogue_monk': {
    theme: 'Shadow Dancers',
    tone: 'professional respect',
    samples: [
      {
        trigger: 'stealth_joint_success',
        dialogue: [
          { speaker: 'monk', text: "You move well. Training?" },
          { speaker: 'rogue', text: "Streets. Survival. You?" },
          { speaker: 'monk', text: "Years of meditation and practice." },
          { speaker: 'rogue', text: "Same thing, different teacher." }
        ]
      }
    ]
  },
  
  'wizard_cleric': {
    theme: 'Knowledge Seekers',
    tone: 'scholarly debate',
    samples: [
      {
        trigger: 'lore_revelation',
        dialogue: [
          { speaker: 'wizard', text: "Fascinating. The drow archives mention this ritual." },
          { speaker: 'cleric', text: "As do our temple records, with very different conclusions." },
          { speaker: 'wizard', text: "Perhaps the truth lies between." },
          { speaker: 'cleric', text: "Or perhaps one of us is wrong." }
        ]
      }
    ]
  }
};

// Complete list of all 55 pairs
const ALL_CLASS_PAIRS = [
  'barbarian_bard', 'barbarian_cleric', 'barbarian_druid', 'barbarian_fighter',
  'barbarian_monk', 'barbarian_paladin', 'barbarian_ranger', 'barbarian_rogue',
  'barbarian_sorcerer', 'barbarian_warlock', 'barbarian_wizard',
  'bard_cleric', 'bard_druid', 'bard_fighter', 'bard_monk', 'bard_paladin',
  'bard_ranger', 'bard_rogue', 'bard_sorcerer', 'bard_warlock', 'bard_wizard',
  'cleric_druid', 'cleric_fighter', 'cleric_monk', 'cleric_paladin',
  'cleric_ranger', 'cleric_rogue', 'cleric_sorcerer', 'cleric_warlock', 'cleric_wizard',
  'druid_fighter', 'druid_monk', 'druid_paladin', 'druid_ranger', 'druid_rogue',
  'druid_sorcerer', 'druid_warlock', 'druid_wizard',
  'fighter_monk', 'fighter_paladin', 'fighter_ranger', 'fighter_rogue',
  'fighter_sorcerer', 'fighter_warlock', 'fighter_wizard',
  'monk_paladin', 'monk_ranger', 'monk_rogue', 'monk_sorcerer', 'monk_warlock', 'monk_wizard',
  'paladin_ranger', 'paladin_rogue', 'paladin_sorcerer', 'paladin_warlock', 'paladin_wizard',
  'ranger_rogue', 'ranger_sorcerer', 'ranger_warlock', 'ranger_wizard',
  'rogue_sorcerer', 'rogue_warlock', 'rogue_wizard',
  'sorcerer_warlock', 'sorcerer_wizard',
  'warlock_wizard'
];
```

---

## File Structure

### Directory Organization

```
src/components/Gauntlet/FactionQuests/
│
├── index.js                           # Central registry and exports
├── QuestTypes.js                      # TypeScript-style type definitions
├── QuestEngine.js                     # Core quest execution engine
├── QuestRewards.js                    # Reward generation and distribution
├── QuestChallenges.js                 # Challenge resolution logic
├── BanterGenerator.js                 # Cross-party dialogue system
├── QuestMeterManager.js               # Central meter tracking
│
├── components/
│   ├── QuestCentralDisplay.jsx        # Center screen during quests
│   ├── QuestCentralDisplay.css
│   ├── QuestPlayerHUD.jsx             # Player HUD during quests
│   ├── QuestPlayerHUD.css
│   ├── QuestDialogue.jsx              # Dialogue display with portraits
│   ├── QuestChallenge.jsx             # Challenge UI and dice rolling
│   ├── QuestChoice.jsx                # Choice selection UI
│   ├── QuestBanter.jsx                # Banter dialogue display
│   └── QuestResolution.jsx            # Mission end and rewards
│
├── data/
│   ├── BanterLibrary.js               # All banter content
│   ├── ChallengePool.js               # Generic challenge templates
│   └── RewardTables.js                # Reward generation tables
│
└── factions/
    ├── HouseXilraen/
    │   ├── index.js                   # Faction quest exports
    │   ├── tier1_shadows_whisper.js   # Tier 1 quest
    │   ├── tier2_matrons_gambit.js    # Tier 2 quest
    │   └── tier3_web_of_betrayal.js   # Tier 3 quest
    │
    ├── GloomforgedSyndicate/
    │   ├── index.js
    │   ├── tier1_debt_collection.js
    │   ├── tier2_hostile_takeover.js
    │   └── tier3_black_vault.js
    │
    ├── DeepBloom/
    │   ├── index.js
    │   ├── tier1_spore_gathering.js
    │   ├── tier2_hive_awakening.js
    │   └── tier3_grand_communion.js
    │
    ├── CrystalCourt/
    │   ├── index.js
    │   ├── tier1_perfect_specimen.js
    │   ├── tier2_prismatic_trial.js
    │   └── tier3_mind_diamond.js
    │
    ├── ObsidianChoir/
    │   ├── index.js
    │   ├── tier1_silent_note.js
    │   ├── tier2_requiem_theft.js
    │   └── tier3_death_song.js
    │
    ├── HouseZauvirr/
    │   ├── index.js
    │   ├── tier1_favor_earned.js
    │   ├── tier2_rivals_fall.js
    │   └── tier3_crown_of_thorns.js
    │
    ├── EmberbrandLegion/
    │   ├── index.js
    │   ├── tier1_trial_by_fire.js
    │   ├── tier2_oathbound_rescue.js
    │   └── tier3_dragon_pact.js
    │
    └── VeinsOfStone/
        ├── index.js
        ├── tier1_deep_watch.js
        ├── tier2_quake_warning.js
        └── tier3_heart_of_stone.js
```

---

## Quest Data Format

### Complete Quest Structure

```javascript
/**
 * Quest Definition Schema
 */
const QUEST_SCHEMA = {
  // ═══════════════════════════════════════════════════════════════
  // METADATA
  // ═══════════════════════════════════════════════════════════════
  
  id: 'xilraen_t1_shadows_whisper',        // Unique identifier
  factionId: 'house_xilraen',               // Parent faction
  tier: 1,                                  // 1, 2, or 3
  requiredStanding: 25,                     // Minimum group standing
  
  metadata: {
    name: "The Shadow's Whisper",
    shortName: "Shadow's Whisper",
    description: "Infiltrate a rival house to retrieve a stolen artifact",
    estimatedDuration: '15-25 minutes',
    difficulty: 'Medium',
    themes: ['stealth', 'infiltration', 'rivalry'],
    
    // Central meter configuration
    centralMeter: {
      type: 'noise',
      label: 'Suspicion Level',
      icon: '🔊',
      max: 10,
      startAt: 0,
      failAt: 10
    },
    
    // Success point tracking
    successTracking: {
      max: 10,
      thresholds: {
        great: 8,
        good: 5,
        poor: 0
      }
    }
  },
  
  // ═══════════════════════════════════════════════════════════════
  // SCENES
  // ═══════════════════════════════════════════════════════════════
  
  scenes: [
    // Scene definitions (see below)
  ],
  
  // ═══════════════════════════════════════════════════════════════
  // REWARDS
  // ═══════════════════════════════════════════════════════════════
  
  rewards: {
    great: {
      gold: { base: 100, perSuccess: 10 },
      standing: { faction: 'house_xilraen', amount: 10 },
      items: [
        { pool: 'xilraen_uncommon', count: 2 },
        { specific: 'shadow_cloak' }
      ],
      tokens: 2,
      boons: ['shadow_favor']
    },
    good: {
      gold: { base: 60, perSuccess: 8 },
      standing: { faction: 'house_xilraen', amount: 6 },
      items: [
        { pool: 'xilraen_uncommon', count: 1 }
      ],
      tokens: 1
    },
    poor: {
      gold: { base: 30 },
      standing: { faction: 'house_xilraen', amount: 2 },
      items: [],
      tokens: 0
    }
  }
};
```

### Scene Schema

```javascript
/**
 * Scene Definition Schema
 */
const SCENE_SCHEMA = {
  // ═══════════════════════════════════════════════════════════════
  // BRIEFING SCENE
  // ═══════════════════════════════════════════════════════════════
  
  briefing: {
    id: 'briefing',
    type: 'BRIEFING',
    
    speaker: {
      id: 'matron_nalyth',
      name: "Matron Nalyth Xil'raen",
      portrait: 'xilraen_matron',
      title: 'Matron Mother'
    },
    
    dialogue: [
      {
        text: "Surface dwellers... you have proven useful in the arena.",
        emotion: 'calculating'
      },
      {
        text: "House Veldrin has stolen our sacred spider silk tapestry - the Veil of Shadows.",
        emotion: 'cold_anger'
      },
      {
        text: "Retrieve it. Quietly. If you are discovered, we never met.",
        emotion: 'threatening'
      }
    ],
    
    // Optional: Party can offer input based on composition
    partyInputs: [
      {
        condition: { hasClass: 'rogue' },
        option: {
          text: "I cased their compound last tenday. I know the layout.",
          speaker: 'class:rogue',
          effect: { grantAdvantage: { scene: 'infiltration', skill: 'stealth' } }
        }
      },
      {
        condition: { hasClass: 'wizard' },
        option: {
          text: "I could scry the tapestry's location first.",
          speaker: 'class:wizard',
          effect: { revealInfo: 'tapestry_location', spendSlot: 2 }
        }
      },
      {
        condition: { hasClass: 'bard' },
        option: {
          text: "I've heard rumors about their security. Let me share.",
          speaker: 'class:bard',
          effect: { revealInfo: 'guard_patterns' }
        }
      }
    ],
    
    nextScene: 'approach_choice'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // CHOICE BRANCH SCENE
  // ═══════════════════════════════════════════════════════════════
  
  choiceBranch: {
    id: 'approach_choice',
    type: 'CHOICE_BRANCH',
    
    narrative: "The party reaches House Veldrin's compound. Three approaches present themselves...",
    
    image: 'veldrin_compound_exterior',
    
    choices: [
      {
        id: 'sewers',
        label: "Through the sewers beneath",
        description: "Dark and dangerous, but avoids most guards.",
        icon: '🕳️',
        requires: null,
        difficulty: 'medium',
        leadsTo: 'sewer_entry'
      },
      {
        id: 'rooftops',
        label: "Across the rooftops",
        description: "Requires agility but offers the best vantage.",
        icon: '🏃',
        requires: { anyClass: ['rogue', 'monk', 'ranger'] },
        requiresText: 'Requires Rogue, Monk, or Ranger',
        difficulty: 'hard',
        leadsTo: 'roof_entry'
      },
      {
        id: 'disguise',
        label: "Disguised as servants",
        description: "Talk your way in. Bold, but effective.",
        icon: '🎭',
        requires: { anyClass: ['bard', 'warlock', 'sorcerer'] },
        requiresText: 'Requires Bard, Warlock, or Sorcerer',
        difficulty: 'medium',
        leadsTo: 'disguise_entry'
      }
    ]
  },
  
  // ═══════════════════════════════════════════════════════════════
  // GROUP CHALLENGE SCENE
  // ═══════════════════════════════════════════════════════════════
  
  groupChallenge: {
    id: 'sewer_entry',
    type: 'CHALLENGE_GROUP',
    
    narrative: "The sewers of Menzoberranzan are dark, fetid, and treacherous. Thick sludge threatens to trip the unwary, and the stench could wake the dead.",
    
    image: 'drow_sewers',
    
    challenge: {
      type: 'individual_all',
      description: 'Everyone must navigate the flooded tunnels.',
      
      check: {
        type: 'SAVING_THROW',
        save: 'constitution',
        dc: 12
      },
      
      outcomes: {
        success: {
          text: "{name} pushes through the stench unfazed.",
          successPoints: 1
        },
        failure: {
          text: "{name} retches, the sound echoing off the walls...",
          meterEffect: { add: 1 }
        }
      }
    },
    
    summary: {
      allPass: "The party moves like shadows through the muck.",
      mostPass: "Some struggles, but you make it through.",
      mostFail: "The noise carries. Guards above pause, listening...",
      allFail: "A disastrous passage. Someone definitely heard that."
    },
    
    nextScene: 'vault_approach'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // INDIVIDUAL CHALLENGE SCENE (Dynamic)
  // ═══════════════════════════════════════════════════════════════
  
  individualChallenge: {
    id: 'vault_approach',
    type: 'CHALLENGE_INDIVIDUAL',
    
    narrative: "The vault corridor stretches before you. Each of you must contribute to reach the prize.",
    
    image: 'drow_vault_corridor',
    
    // Dynamic assignment based on party
    dynamicChallenges: true,
    
    challengePool: [
      {
        forClass: ['rogue'],
        priority: 1,
        check: {
          type: 'TOOL_PROFICIENCY',
          tool: 'thieves_tools',
          dc: 14,
          altSkill: 'sleight_of_hand',
          altDC: 16
        },
        narrative: "A magical lock bars the way. {name} examines it with practiced fingers...",
        success: "Click. The lock yields silently.",
        failure: "A ward triggers! The noise echoes.",
        failureEffect: { meterAdd: 2 }
      },
      {
        forClass: ['wizard', 'sorcerer', 'warlock'],
        priority: 1,
        check: {
          type: 'SKILL_CHECK',
          skill: 'arcana',
          dc: 13
        },
        narrative: "Magical wards shimmer across the door. {name} studies the patterns...",
        success: "The wards part like curtains of mist.",
        failure: "A surge of magic! The alarm might have triggered.",
        failureEffect: { meterAdd: 1 }
      },
      {
        forClass: ['barbarian', 'fighter', 'paladin'],
        priority: 1,
        check: {
          type: 'SKILL_CHECK',
          skill: 'athletics',
          dc: 15
        },
        narrative: "A heavy stone slab blocks a side passage. {name} puts their shoulder to it...",
        success: "The slab slides aside with barely a whisper.",
        failure: "Stone grinds on stone. Someone may have heard.",
        failureEffect: { meterAdd: 2 }
      },
      {
        forClass: ['ranger', 'druid'],
        priority: 1,
        check: {
          type: 'SKILL_CHECK',
          skill: 'perception',
          dc: 14
        },
        narrative: "The corridor ahead may be trapped. {name} scans every surface...",
        success: "Hidden pressure plates revealed and avoided.",
        failure: "A trap springs! The noise carries.",
        failureEffect: { meterAdd: 1 }
      },
      {
        forClass: ['monk'],
        priority: 1,
        check: {
          type: 'SKILL_CHECK',
          skill: 'acrobatics',
          dc: 13
        },
        narrative: "A narrow gap requires precise movement. {name} flows through...",
        success: "Grace personified.",
        failure: "A stumble against the wall. Hopefully unnoticed.",
        failureEffect: { meterAdd: 1 }
      },
      {
        forClass: ['bard'],
        priority: 1,
        check: {
          type: 'SKILL_CHECK',
          skill: 'performance',
          dc: 12
        },
        narrative: "A patrolling guard approaches. {name} creates a distraction...",
        success: "The guard investigates away from your path.",
        failure: "The guard seems suspicious but moves on.",
        failureEffect: { meterAdd: 1 }
      },
      {
        forClass: ['cleric'],
        priority: 1,
        check: {
          type: 'SKILL_CHECK',
          skill: 'religion',
          dc: 12
        },
        narrative: "A shrine to Lolth bars the passage. {name} offers the proper respects...",
        success: "The shrine's guardians let you pass.",
        failure: "An awkward moment. The guardians stir but settle.",
        failureEffect: { meterAdd: 1 }
      },
      // Fallback for any class
      {
        forClass: null,
        priority: 0,
        check: {
          type: 'SKILL_CHECK',
          skill: 'stealth',
          dc: 13
        },
        narrative: "{name} moves through the shadows...",
        success: "Unseen and unheard.",
        failure: "A moment of exposure. Hopefully unnoticed.",
        failureEffect: { meterAdd: 1 }
      }
    ],
    
    nextScene: 'heist_joint'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // JOINT EFFORT SCENE
  // ═══════════════════════════════════════════════════════════════
  
  jointEffort: {
    id: 'heist_joint',
    type: 'JOINT_EFFORT',
    
    narrative: "The Veil of Shadows hangs in a trapped display case. This requires careful teamwork.",
    
    image: 'veil_display_case',
    
    participantCount: 2,
    participantSelection: 'player_choice', // or 'auto_best' or 'random'
    
    jointCheck: {
      type: 'complementary',
      
      primary: {
        skill: 'sleight_of_hand',
        dc: 14,
        role: 'Extract the tapestry without triggering the trap'
      },
      
      secondary: {
        skill: 'perception',
        dc: 12,
        role: 'Watch for guards and warn of danger'
      },
      
      outcomes: {
        bothSucceed: {
          text: "Flawlessly executed! The Veil slides free as {secondary} signals the all-clear.",
          successPoints: 3,
          meterEffect: { add: 0 },
          triggerBanter: true
        },
        primaryOnly: {
          text: "{primary} secures the Veil, but a thread catches. {secondary} missed an approaching patrol.",
          successPoints: 2,
          meterEffect: { add: 1 }
        },
        secondaryOnly: {
          text: "{secondary} spots the guards, but {primary} fumbles the extraction. A tense moment.",
          successPoints: 1,
          meterEffect: { add: 2 }
        },
        bothFail: {
          text: "The alarm triggers! Guards rush toward your position!",
          successPoints: 0,
          meterEffect: { add: 4 },
          triggerScene: 'combat_escape'
        }
      }
    },
    
    nextScene: 'escape_banter'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // BANTER SCENE
  // ═══════════════════════════════════════════════════════════════
  
  banter: {
    id: 'escape_banter',
    type: 'BANTER',
    
    condition: { successPoints: { gte: 3 } },
    
    narrative: "As you slip away from House Veldrin, there's a moment to breathe...",
    
    // Uses BanterGenerator to find appropriate dialogue for party composition
    banterType: 'post_success',
    duration: 'short', // 'short' = 1 exchange, 'medium' = 2-3, 'long' = full conversation
    
    // Fallback if no specific banter exists for this pair
    fallbackDialogue: [
      { speaker: 'party', text: "*exchanged glances of relief*" },
      { speaker: 'party', text: "Let's never speak of the sewer smell again." }
    ],
    
    nextScene: 'escape_check'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // CLIMAX SCENE
  // ═══════════════════════════════════════════════════════════════
  
  climax: {
    id: 'escape_check',
    type: 'CLIMAX',
    
    conditional: {
      check: { meter: 'noise', comparison: 'lt', value: 5 },
      ifTrue: 'clean_escape',
      ifFalse: 'hot_pursuit'
    }
  },
  
  cleanEscape: {
    id: 'clean_escape',
    type: 'CHALLENGE_GROUP',
    
    narrative: "You slip out into the darkness of Menzoberranzan. One final check to vanish completely...",
    
    image: 'menzoberranzan_streets',
    
    challenge: {
      type: 'individual_all',
      description: 'Everyone makes one final stealth check.',
      
      check: {
        type: 'SKILL_CHECK',
        skill: 'stealth',
        dc: 10 // Lower DC - reward for keeping noise down
      },
      
      outcomes: {
        success: {
          text: "{name} vanishes into shadow.",
          successPoints: 1
        },
        failure: {
          text: "{name} is spotted! But the others cover for them."
          // No meter effect - this is the final scene
        }
      }
    },
    
    nextScene: 'resolution'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // RESOLUTION SCENE
  // ═══════════════════════════════════════════════════════════════
  
  resolution: {
    id: 'resolution',
    type: 'RESOLUTION',
    
    speaker: {
      id: 'matron_nalyth',
      name: "Matron Nalyth Xil'raen",
      portrait: 'xilraen_matron'
    },
    
    outcomes: {
      great: {
        threshold: { successPoints: { gte: 8 } },
        dialogue: [
          { text: "The Matron's eyes gleam as she receives the Veil.", emotion: 'pleased' },
          { text: '"Impressive. You have earned a measure of trust."', emotion: 'calculating' },
          { text: '"Perhaps you are more than arena fodder after all."', emotion: 'approving' }
        ],
        standingChange: { house_xilraen: 10 },
        rivalryEffect: { house_zauvirr: -3 }
      },
      good: {
        threshold: { successPoints: { gte: 5 } },
        dialogue: [
          { text: "The Matron accepts the Veil with a curt nod.", emotion: 'neutral' },
          { text: '"Adequate. The task is done."', emotion: 'dismissive' },
          { text: '"We shall watch your progress with... interest."', emotion: 'calculating' }
        ],
        standingChange: { house_xilraen: 6 }
      },
      poor: {
        threshold: { successPoints: { lt: 5 } },
        dialogue: [
          { text: "The Matron's expression darkens.", emotion: 'displeased' },
          { text: '"Clumsy. You are fortunate the Veil was recovered at all."', emotion: 'cold' },
          { text: '"Take your coin and go. Speak of this to no one."', emotion: 'threatening' }
        ],
        standingChange: { house_xilraen: 2 }
      }
    },
    
    // Uses rewards defined in quest metadata
    rewardTier: 'calculated' // Uses successPoints to determine tier
  }
};
```

---

## All Faction Quests

### Quest Overview Matrix

| Faction | Tier 1 (25+) | Tier 2 (50+) | Tier 3 (80+) |
|---------|--------------|--------------|--------------|
| **House Xil'raen** | Shadow's Whisper | Matron's Gambit | Web of Betrayal |
| **Gloomforged Syndicate** | Debt Collection | Hostile Takeover | The Black Vault |
| **Deep Bloom** | Spore Gathering | Hive Awakening | Grand Communion |
| **Crystal Court** | Perfect Specimen | Prismatic Trial | The Mind Diamond |
| **Obsidian Choir** | Silent Note | Requiem Theft | The Death Song |
| **House Zauvirr** | Favor Earned | A Rival's Fall | Crown of Thorns |
| **Emberbrand Legion** | Trial by Fire | Oathbound Rescue | Dragon's Pact |
| **Veins of Stone** | Deep Watch | Quake Warning | Heart of Stone |

---

### 🕷️ House Xil'raen Quests

#### Tier 1: Shadow's Whisper
- **Theme**: Stealth infiltration
- **Central Meter**: Suspicion Level
- **Goal**: Retrieve stolen artifact from rival house
- **Key Scenes**: Approach choice, vault infiltration, escape
- **Class Highlights**: Rogues, Monks for stealth; Wizards for wards

#### Tier 2: Matron's Gambit
- **Theme**: Political manipulation
- **Central Meter**: Suspicion Level + Influence Track
- **Goal**: Frame a noble for treason at a gathering
- **Key Scenes**: Social infiltration, evidence planting, assassination cover
- **Class Highlights**: Bards, Warlocks for deception; Rogues for the deed

#### Tier 3: Web of Betrayal
- **Theme**: Faction-ending conspiracy
- **Central Meter**: Multi-thread tracking (3 simultaneous objectives)
- **Goal**: Orchestrate the complete downfall of House Veldrin
- **Key Scenes**: Coordinated strikes, ritual disruption, matron confrontation
- **Class Highlights**: All classes have critical moments

---

### ⚒️ Gloomforged Syndicate Quests

#### Tier 1: Debt Collection
- **Theme**: Enforcement and intimidation
- **Central Meter**: Debts Collected (0/5)
- **Goal**: Collect overdue payments from multiple sources
- **Key Scenes**: Negotiation, intimidation, optional violence
- **Class Highlights**: Fighters, Barbarians for muscle; Bards for negotiation

#### Tier 2: Hostile Takeover
- **Theme**: Business warfare
- **Central Meter**: Market Control (%)
- **Goal**: Sabotage a competitor and seize their operation
- **Key Scenes**: Sabotage, bribery, asset seizure
- **Class Highlights**: Rogues for sabotage; Wizards for record falsification

#### Tier 3: The Black Vault
- **Theme**: Ultimate heist
- **Central Meter**: Vault Security Level
- **Goal**: Rob the most secure vault in the Underdark
- **Key Scenes**: Planning, infiltration layers, escape with loot
- **Class Highlights**: Every class has a specialized role in the heist

---

### 🍄 Deep Bloom Quests

#### Tier 1: Spore Gathering
- **Theme**: Exploration and harvest
- **Central Meter**: Specimens Collected (0/8)
- **Goal**: Gather rare fungal specimens from dangerous caverns
- **Key Scenes**: Cavern navigation, creature avoidance, specimen extraction
- **Class Highlights**: Druids, Rangers for nature; Monks for precision

#### Tier 2: Hive Awakening
- **Theme**: Communion with alien intelligence
- **Central Meter**: Psychic Harmony (%)
- **Goal**: Establish contact with dormant myconid hive mind
- **Key Scenes**: Spore ingestion (CON saves), vision navigation, pact negotiation
- **Class Highlights**: Druids, Clerics for spiritual connection; high WIS saves

#### Tier 3: Grand Communion
- **Theme**: Transformation and sacrifice
- **Central Meter**: Communion Progress + Sanity
- **Goal**: Guide the Sporemother through a reality-altering ritual
- **Key Scenes**: Defense during ritual, psychic challenges, choice of sacrifice
- **Class Highlights**: All contribute to protect and empower the ritual

---

### 💎 Crystal Court Quests

#### Tier 1: Perfect Specimen
- **Theme**: Precision and style
- **Central Meter**: Elegance Score (style points)
- **Goal**: Capture a rare crystal creature without damaging it
- **Key Scenes**: Tracking, non-lethal takedown, transport
- **Class Highlights**: Monks, Rangers for precision; Bards for flair

#### Tier 2: Prismatic Trial
- **Theme**: Test of worthiness
- **Central Meter**: Trial Progress (7 chambers)
- **Goal**: Navigate the Court's trial chambers
- **Key Scenes**: Each chamber tests different attributes, culminating in synthesis
- **Class Highlights**: Each class shines in their specialized chamber

#### Tier 3: The Mind Diamond
- **Theme**: Psionic heist
- **Central Meter**: Psychic Shielding vs Detection
- **Goal**: Steal a legendary psionic artifact from a mind flayer enclave
- **Key Scenes**: Mental defenses, illusion navigation, psychic combat
- **Class Highlights**: INT and WIS saves crucial; Warlocks, Wizards for mental fortitude

---

### 💀 Obsidian Choir Quests

#### Tier 1: Silent Note
- **Theme**: Death rites
- **Central Meter**: Ritual Harmony (%)
- **Goal**: Complete a death ritual requiring precise timing
- **Key Scenes**: Component gathering, synchronized actions, death communion
- **Class Highlights**: Clerics, Warlocks for death magic; timing precision for all

#### Tier 2: Requiem Theft
- **Theme**: Grave robbing for a cause
- **Central Meter**: Undead Alertness
- **Goal**: Retrieve a legendary composer's remains from a necropolis
- **Key Scenes**: Undead navigation, tomb puzzles, guardian combat
- **Class Highlights**: Clerics for Turn Undead; Rogues for traps

#### Tier 3: The Death Song
- **Theme**: Cosmic horror ritual
- **Central Meter**: Song Progression + Corruption
- **Goal**: Perform the Death Song to summon an ancient entity
- **Key Scenes**: Multi-stage ritual, sacrifice decisions, entity negotiation
- **Class Highlights**: All must contribute to the performance

---

### 🎭 House Zauvirr Quests

#### Tier 1: Favor Earned
- **Theme**: Social climbing
- **Central Meter**: Reputation Points
- **Goal**: Impress House Zauvirr at a social event
- **Key Scenes**: Grand entrance, social challenges, rival humiliation
- **Class Highlights**: Bards, Sorcerers for charisma; stylish combat exhibition

#### Tier 2: A Rival's Fall
- **Theme**: Arranged downfall
- **Central Meter**: Scandal Progress
- **Goal**: Orchestrate a rival noble's social destruction
- **Key Scenes**: Evidence gathering, whisper campaign, public exposure
- **Class Highlights**: Rogues, Bards for intrigue; Paladins for moral complications

#### Tier 3: Crown of Thorns
- **Theme**: Ascension through blood
- **Central Meter**: Succession Progress
- **Goal**: Help Lord Valas claim the position of High Arbiter
- **Key Scenes**: Assassination, blackmail, coronation defense
- **Class Highlights**: All contribute to the complex political maneuver

---

### 🔥 Emberbrand Legion Quests

#### Tier 1: Trial by Fire
- **Theme**: Honor and endurance
- **Central Meter**: Honor Points
- **Goal**: Complete the Legion's trial of worthiness
- **Key Scenes**: Combat trials, endurance tests, oath swearing
- **Class Highlights**: Fighters, Paladins for combat; Barbarians for endurance

#### Tier 2: Oathbound Rescue
- **Theme**: Noble rescue mission
- **Central Meter**: Hostage Health + Time
- **Goal**: Rescue Legion commander from enemy fortress
- **Key Scenes**: Fortress assault, prisoner location, fighting retreat
- **Class Highlights**: All combat classes; Clerics for healing under fire

#### Tier 3: Dragon's Pact
- **Theme**: Legendary alliance
- **Central Meter**: Negotiation Progress vs Dragon Patience
- **Goal**: Negotiate alliance with an ancient fire dragon
- **Key Scenes**: Dragon approach, tribute offering, pact negotiation
- **Class Highlights**: CHA for negotiation; bravery tests for all

---

### ⛰️ Veins of Stone Quests

#### Tier 1: Deep Watch
- **Theme**: Vigilance and patience
- **Central Meter**: Threat Detection Progress
- **Goal**: Stand guard and identify an approaching threat
- **Key Scenes**: Long watch, perception challenges, threat identification
- **Class Highlights**: Rangers, Druids for perception; Fighters for endurance

#### Tier 2: Quake Warning
- **Theme**: Disaster prevention
- **Central Meter**: Seismic Stability
- **Goal**: Stabilize collapsing cavern before catastrophe
- **Key Scenes**: Geological assessment, structural reinforcement, evacuation
- **Class Highlights**: STR for physical work; INT for engineering

#### Tier 3: Heart of Stone
- **Theme**: Elemental communion
- **Central Meter**: Elemental Harmony
- **Goal**: Commune with the Heart of the Mountain
- **Key Scenes**: Deep descent, elemental trials, cosmic negotiation
- **Class Highlights**: Endurance for all; Druids, Clerics for elemental connection

---

## Reward System

### Reward Generation

```javascript
const REWARD_TABLES = {
  tier1: {
    gold: {
      base: { min: 40, max: 80 },
      perSuccess: { min: 5, max: 10 },
      greatBonus: 30
    },
    items: {
      guaranteed: 1,
      bonus: { threshold: 'great', count: 1 },
      rarity: ['common', 'uncommon'],
      rarityWeights: { common: 0.6, uncommon: 0.4 }
    },
    tokens: {
      base: 1,
      bonus: { threshold: 'great', count: 1 }
    },
    standing: {
      great: { min: 8, max: 12 },
      good: { min: 5, max: 7 },
      poor: { min: 2, max: 4 }
    }
  },
  
  tier2: {
    gold: {
      base: { min: 100, max: 200 },
      perSuccess: { min: 10, max: 20 },
      greatBonus: 100
    },
    items: {
      guaranteed: 2,
      bonus: { threshold: 'great', count: 2 },
      rarity: ['uncommon', 'rare'],
      rarityWeights: { uncommon: 0.6, rare: 0.4 }
    },
    tokens: {
      base: 2,
      bonus: { threshold: 'great', count: 2 }
    },
    standing: {
      great: { min: 15, max: 20 },
      good: { min: 10, max: 14 },
      poor: { min: 4, max: 8 }
    }
  },
  
  tier3: {
    gold: {
      base: { min: 250, max: 500 },
      perSuccess: { min: 25, max: 50 },
      greatBonus: 300
    },
    items: {
      guaranteed: 3,
      bonus: { threshold: 'great', count: 3 },
      rarity: ['rare', 'very_rare'],
      rarityWeights: { rare: 0.7, very_rare: 0.3 }
    },
    tokens: {
      base: 4,
      bonus: { threshold: 'great', count: 4 }
    },
    standing: {
      great: { min: 25, max: 35 },
      good: { min: 15, max: 24 },
      poor: { min: 8, max: 14 }
    },
    boons: {
      threshold: 'great',
      pool: 'faction_specific'
    }
  }
};
```

### Faction-Specific Items

```javascript
const FACTION_ITEM_POOLS = {
  house_xilraen: {
    uncommon: [
      { id: 'spider_silk_rope', name: 'Spider Silk Rope', type: 'equipment' },
      { id: 'shadow_veil', name: 'Veil of Shadows', type: 'wondrous' },
      { id: 'poison_ring', name: 'Xilraen Poison Ring', type: 'wondrous' }
    ],
    rare: [
      { id: 'cloak_of_arachnida', name: 'Cloak of Arachnida', type: 'wondrous' },
      { id: 'dagger_of_venom', name: 'Dagger of Venom', type: 'weapon' }
    ],
    very_rare: [
      { id: 'staff_of_swarming', name: 'Staff of Swarming Insects', type: 'staff' }
    ]
  },
  
  gloomforged_syndicate: {
    uncommon: [
      { id: 'coin_of_luck', name: 'Syndicate Luck Coin', type: 'wondrous' },
      { id: 'thieves_tools_plus', name: 'Gloomforged Thieves Tools', type: 'tools' }
    ],
    rare: [
      { id: 'bag_of_holding', name: 'Bag of Holding', type: 'wondrous' },
      { id: 'portable_hole', name: 'Portable Hole', type: 'wondrous' }
    ],
    very_rare: [
      { id: 'ring_of_invisibility', name: 'Ring of Invisibility', type: 'ring' }
    ]
  },
  
  // ... more factions
};
```

---

## UI/UX Design

### Central Quest Display

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ╔═══════════════════════════════════════════════════════════════════════╗  │
│  ║  🕷️ THE SHADOW'S WHISPER                           Scene 4 of 8      ║  │
│  ╚═══════════════════════════════════════════════════════════════════════╝  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                                                                       │  │
│  │                                                                       │  │
│  │                    ╔════════════════════════╗                        │  │
│  │                    ║  [ATMOSPHERIC IMAGE]   ║                        │  │
│  │                    ║  House Veldrin Vault   ║                        │  │
│  │                    ╚════════════════════════╝                        │  │
│  │                                                                       │  │
│  │                                                                       │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ┌─────────────────────────────┐     ┌─────────────────────────────────┐   │
│  │  🔊 SUSPICION LEVEL         │     │  ⭐ SUCCESSES                   │   │
│  │  ▓▓▓▓▓▓░░░░░░░░░░░░░░ 3/10 │     │  ★★★★☆☆☆☆☆☆ 4/10              │   │
│  │  ┌──────┬──────┬──────┐    │     │                                 │   │
│  │  │Alert │Double│Alarms│    │     │  Great: 8+  Good: 5+  Poor: <5  │   │
│  │  └──────┴──────┴──────┘    │     └─────────────────────────────────┘   │
│  └─────────────────────────────┘                                           │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │  PARTY STATUS                                                         │  │
│  │                                                                       │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐              │  │
│  │  │[Portrait]│  │[Portrait]│  │[Portrait]│  │[Portrait]│              │  │
│  │  │  ROGUE   │  │  WIZARD  │  │ FIGHTER  │  │   BARD   │              │  │
│  │  │ ✓ Done   │  │ ⏳ Acting │  │ ○ Next   │  │ ○ Next   │              │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘              │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Player Quest HUD

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ┌──────────────────┐                                                       │
│  │                  │   LYRA THE WIZARD                                    │
│  │    [PORTRAIT]    │   ═══════════════════════                            │
│  │                  │   ▶ YOUR TURN                                        │
│  └──────────────────┘                                                       │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                                                                       │  │
│  │  "Magical wards shimmer across the door, their arcane patterns       │  │
│  │   shifting in ways that suggest both danger and opportunity.          │  │
│  │   You study them carefully, searching for a weakness..."             │  │
│  │                                                                       │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │  ╔═════════════════════════════════════════════════════════════════╗  │  │
│  │  ║  ARCANA CHECK                                        DC 13     ║  │  │
│  │  ╚═════════════════════════════════════════════════════════════════╝  │  │
│  │                                                                       │  │
│  │     Your Arcana Modifier: +5                                          │  │
│  │     You need: 8 or higher on the die                                  │  │
│  │                                                                       │  │
│  │     ┌────────────────────────────────────────────────────────────┐   │  │
│  │     │                                                            │   │  │
│  │     │                  🎲 ROLL ARCANA                            │   │  │
│  │     │                                                            │   │  │
│  │     └────────────────────────────────────────────────────────────┘   │  │
│  │                                                                       │  │
│  │     ┌─────────────────────────┐  ┌─────────────────────────────┐    │  │
│  │     │ 📖 Use Portent (14)     │  │ ✨ Cast Guidance (+1d4)     │    │  │
│  │     └─────────────────────────┘  └─────────────────────────────┘    │  │
│  │                                                                       │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Choice Selection UI

```
┌───────────────────────────────────────────────────────────────────────────┐
│                                                                           │
│  ╔═══════════════════════════════════════════════════════════════════╗   │
│  ║  CHOOSE YOUR APPROACH                                              ║   │
│  ╚═══════════════════════════════════════════════════════════════════╝   │
│                                                                           │
│  The party reaches House Veldrin's compound. How do you approach?        │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │  🕳️ THROUGH THE SEWERS                                              │  │
│  │  ───────────────────────────────────────────────────────────────── │  │
│  │  Dark and dangerous, but avoids most guards.                       │  │
│  │  Difficulty: ⭐⭐ Medium                                            │  │
│  │                                                           [SELECT] │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │  🏃 ACROSS THE ROOFTOPS                               ✓ AVAILABLE  │  │
│  │  ───────────────────────────────────────────────────────────────── │  │
│  │  Requires agility but offers the best vantage.                     │  │
│  │  Requires: Rogue, Monk, or Ranger    ✓ Varis (Rogue) can lead     │  │
│  │  Difficulty: ⭐⭐⭐ Hard                                            │  │
│  │                                                           [SELECT] │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │  🎭 DISGUISED AS SERVANTS                            ✓ AVAILABLE  │  │
│  │  ───────────────────────────────────────────────────────────────── │  │
│  │  Talk your way in. Bold, but effective.                            │  │
│  │  Requires: Bard, Warlock, or Sorcerer  ✓ Melody (Bard) can lead   │  │
│  │  Difficulty: ⭐⭐ Medium                                            │  │
│  │                                                           [SELECT] │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## State Management

### GauntletContext Extensions

```javascript
// In GauntletContext.jsx - Add these to initial state

const getInitialState = () => ({
  // ... existing state ...
  
  // ═══════════════════════════════════════════════════════════════
  // FACTION QUEST STATE
  // ═══════════════════════════════════════════════════════════════
  
  factionQuest: {
    // Current quest being played
    active: null,
    /*
    {
      questId: 'xilraen_t1_shadows_whisper',
      factionId: 'house_xilraen',
      tier: 1,
      startedAt: Date.now(),
      currentSceneIndex: 0,
      currentSceneId: 'briefing'
    }
    */
    
    // Progress tracking
    progress: {
      successPoints: 0,
      totalChallenges: 0,
      passedChallenges: 0,
      meter: {
        type: null,
        current: 0,
        max: 10
      },
      choices: [], // Array of choice IDs made
      revealedInfo: [], // Info unlocked by party inputs
      triggeredBanter: [], // Banter scenes that have played
      characterContributions: {} // { charId: { successes, failures, highlights } }
    },
    
    // Scene-specific state
    sceneState: {
      participantsSelected: [],
      challengeResults: {},
      awaitingInput: null, // null, 'choice', 'challenge', 'banter'
      currentCharacterTurn: null
    },
    
    // Completed quests history
    completedQuests: []
    /*
    [{
      questId: 'xilraen_t1_shadows_whisper',
      factionId: 'house_xilraen',
      completedAt: Date.now(),
      outcome: 'great', // 'great', 'good', 'poor', 'failed'
      successPoints: 8,
      rewards: { gold: 100, items: [...], standing: 10 },
      partyComposition: ['rogue', 'wizard', 'fighter', 'bard']
    }]
    */
  }
});
```

### Reducer Actions

```javascript
// Quest lifecycle
case 'START_FACTION_QUEST':
case 'ADVANCE_QUEST_SCENE':
case 'COMPLETE_FACTION_QUEST':
case 'ABORT_FACTION_QUEST':

// Progress tracking
case 'ADD_SUCCESS_POINTS':
case 'UPDATE_QUEST_METER':
case 'RECORD_QUEST_CHOICE':
case 'REVEAL_QUEST_INFO':

// Challenge handling
case 'START_QUEST_CHALLENGE':
case 'RESOLVE_QUEST_CHALLENGE':
case 'SELECT_QUEST_PARTICIPANTS':

// Banter
case 'TRIGGER_QUEST_BANTER':
case 'COMPLETE_QUEST_BANTER':
```

---

## Implementation Phases

### Phase 1: Core Architecture (Week 1-2)
- [ ] Create directory structure
- [ ] Define TypeScript-style types in `QuestTypes.js`
- [ ] Implement `QuestEngine.js` core logic
- [ ] Add quest state to `GauntletContext.jsx`
- [ ] Create reducer actions for quest lifecycle

### Phase 2: Challenge System (Week 2-3)
- [ ] Implement challenge resolution in `QuestChallenges.js`
- [ ] Add dice rolling integration
- [ ] Create class-specific challenge pools
- [ ] Implement joint effort mechanics
- [ ] Add DC scaling and modifier calculations

### Phase 3: UI Components (Week 3-4)
- [ ] `QuestCentralDisplay.jsx` - main screen
- [ ] `QuestPlayerHUD.jsx` - player view
- [ ] `QuestDialogue.jsx` - NPC dialogue
- [ ] `QuestChallenge.jsx` - challenge interface
- [ ] `QuestChoice.jsx` - choice selection
- [ ] `QuestBanter.jsx` - banter display
- [ ] `QuestResolution.jsx` - end screen

### Phase 4: First Faction - House Xil'raen (Week 4-5)
- [ ] Tier 1: Shadow's Whisper (complete quest)
- [ ] Tier 2: Matron's Gambit (complete quest)
- [ ] Tier 3: Web of Betrayal (complete quest)
- [ ] Xil'raen-specific items and boons

### Phase 5: Banter System (Week 5-6)
- [ ] Create `BanterGenerator.js`
- [ ] Implement all 55 class pair dialogues
- [ ] Add trigger conditions for banter
- [ ] Create fallback dialogues

### Phase 6: Remaining Factions (Week 6-10)
- [ ] Gloomforged Syndicate (3 quests)
- [ ] Deep Bloom (3 quests)
- [ ] Crystal Court (3 quests)
- [ ] Obsidian Choir (3 quests)
- [ ] House Zauvirr (3 quests)
- [ ] Emberbrand Legion (3 quests)
- [ ] Veins of Stone (3 quests)

### Phase 7: Rewards & Polish (Week 10-11)
- [ ] Implement `QuestRewards.js`
- [ ] Faction-specific item pools
- [ ] Standing and rivalry effects
- [ ] Boon system for Tier 3

### Phase 8: Save/Load & Testing (Week 11-12)
- [ ] Save quest progress
- [ ] Resume interrupted quests
- [ ] Quest replay system
- [ ] Balance testing
- [ ] Full playthrough testing

---

## Summary

This Faction Quest Mission System transforms the Gauntlet mode from pure arena combat into a rich RPG experience where players:

1. **Build meaningful faction relationships** that unlock narrative content
2. **Experience the world beyond the arena** through faction-specific missions
3. **Use all their class abilities** in creative, non-combat situations
4. **Work together as a team** with joint efforts and banter
5. **Make meaningful choices** that affect outcomes and rewards
6. **Discover faction secrets** and the grander world narrative

The system is designed for **replayability** (11 possible party members × 8 factions × 3 tiers = enormous variety) and **engagement** (everyone participates, no one sits out).

---

*Document Version: 1.0*
*Last Updated: December 2024*
*Author: Gauntlet Development Team*
