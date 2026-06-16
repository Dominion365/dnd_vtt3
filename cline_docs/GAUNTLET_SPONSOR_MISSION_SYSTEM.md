# Gauntlet Sponsor & Mission System Design

## Overview

The Sponsor system is a core progression mechanic in the Gauntlet mode where players build relationships with 8 competing factions by completing missions in the arena. Sponsors provide rewards, equipment, stronghold buildings, and access to exclusive missions.

---

## NEW: Standing System (-10 to +10 Scale)

**UPDATED**: Standing now uses a -10 to +10 scale instead of 0-100. All factions start at **0 (Indifferent)**.

### Standing Levels
| Standing | Label | Description |
|----------|-------|-------------|
| +9 to +10 | Champion | Highest honor, special blessings |
| +7 to +8 | Favored | Elite missions, special shop items |
| +5 to +6 | Trusted | Bonus mission choices |
| +3 to +4 | Friendly | Faction-specific missions |
| +1 to +2 | Noticed | Can meet face-to-face |
| 0 | Indifferent | Starting point, faction ignores you |
| -1 to -3 | Dismissed | Won't meet, must regain favor |
| -4 to -6 | Despised | Actively avoids you |
| -7 to -10 | Hostile | Views you as a threat |

### Gaining/Losing Standing
- **Mission Complete**: +1 (easy/medium), +2 (hard)
- **Rival Penalty**: -1 when completing rival faction mission
- **Inquiry Events**: +1 to +2 per successful event
- **Betrayal/Offense**: -3 for major offenses

### Dismissed Factions (Standing ≤ 0)
When a faction's standing drops to 0 or below, they become **dismissed**:
- They will NOT meet with the party face-to-face
- No missions are available from them
- Party must use **Inquiry Events** to regain favor
- Once standing reaches +1, access is restored

### Inquiry Events (Reputation Recovery)
When factions are dismissed, players can attempt these activities:

1. **Research** (📚) - Study the faction's culture/history
2. **Contacts** (🗣️) - Ask around for information/make public statements  
3. **Offerings** (🎁) - Send gifts or tributes
4. **Challenges** (⚔️) - Prove worth through tests

Each inquiry event has:
- Gold cost (0-100 GP)
- Optional item requirement
- Optional skill check (DC 11-16)
- Standing gain (+1 to +2)
- Possible consequences (rival faction penalties, side effects)

### Implementation Files (New)
| File | Purpose |
|------|---------|
| `SponsorDialogueData.js` | Standing constants, thresholds, labels |
| `SponsorEventsData.js` | Faction inquiry events for reputation recovery |
| `FactionInquiryPanel.jsx` | UI for dismissed faction interactions |
| `SponsorHubPanel.jsx` | Updated sponsor hub with dismissal UI |
| `FactionData.js` | Updated DEFAULT_STANDING = 0 |
| `FactionMissions.js` | Updated standing utility functions |

---

## The 8 Sponsor Factions

Each faction has unique themes, rewards, and mission types that appeal to different playstyles:

| Faction | Theme | Icon | Favored Combat Style |
|---------|-------|------|---------------------|
| **House Xil'raen** | Drow noble house, shadows & poison | 🕷️ | Stealth, poison, backstabs |
| **The Gilded Syndicate** | Criminal merchants, profit | 💰 | Efficiency, looting, gold |
| **The Verdant Bloom** | Fungal myconids, nature | 🍄 | Nature magic, healing, decay |
| **The Crystal Court** | Mind flayer aesthetic, perfection | 💎 | Precision, no misses, elegance |
| **The Obsidian Choir** | Death cult, entropy | 💀 | Kills, death, dark magic |
| **House Zauvirr** | Drow entertainers, style | 🎭 | Showboating, flair, crowd favor |
| **Emberbrand Legion** | Honorable warriors, fire | ⚔️ | Honor, no poison, direct combat |
| **The Stone Covenant** | Duergar/stone, endurance | ⛰️ | Defense, tanking, survival |

---

## Sponsor Interaction During Rest Phase

### Access Levels (Based on Faction Standing)

| Standing | Access Level | Available Features |
|----------|--------------|-------------------|
| 0-14 | **Unknown** | Can only observe from afar, generic rumors |
| 15-24 | **Noticed** | Can attempt events to learn about faction |
| 25-49 | **Acquainted** | Face-to-face meetings, basic missions |
| 50-74 | **Favored** | Elite missions, discount equipment |
| 75-100 | **Champion** | Special blessings, stronghold buildings |

### One Event Per Rest Phase Per Sponsor

Players get **ONE attempt per rest phase** to learn about each sponsor. They must choose wisely:
- Events are **not repeatable** within the same gauntlet run
- Used events are marked and unavailable
- Some events are **character-class specific**
- Success/failure affects standing and future options

---

## Generic Events (Available to All Characters)

These events can be attempted by any character:

### Information Gathering Events

```javascript
GENERIC_SPONSOR_EVENTS = {
  // === OBSERVATION EVENTS (Low Risk, Low Reward) ===
  observe_from_shadows: {
    id: 'observe_from_shadows',
    name: 'Observe from the Shadows',
    description: 'Watch the sponsor\'s representatives from a distance, noting their behaviors and preferences.',
    skillCheck: null, // Auto-success
    standingGain: 2,
    standingRequired: 0,
    cooldown: 'once_per_run',
    loreUnlock: 'basic_preferences',
    resultText: {
      success: 'You observe their mannerisms and learn what they value in gladiators.'
    }
  },

  listen_to_rumors: {
    id: 'listen_to_rumors',
    name: 'Listen to Arena Rumors',
    description: 'Eavesdrop on conversations about this sponsor in the common areas.',
    skillCheck: { skill: 'perception', dc: 10 },
    standingGain: { success: 3, failure: 0 },
    standingRequired: 0,
    cooldown: 'once_per_run',
    loreUnlock: 'faction_rumors',
    resultText: {
      success: 'You overhear valuable gossip about the sponsor\'s current interests.',
      failure: 'The noise of the crowd drowns out any useful information.'
    }
  },

  // === SOCIAL EVENTS (Medium Risk, Medium Reward) ===
  approach_representative: {
    id: 'approach_representative',
    name: 'Approach a Representative',
    description: 'Boldly approach one of the sponsor\'s lesser agents to introduce yourself.',
    skillCheck: { skill: 'persuasion', dc: 12 },
    standingGain: { success: 5, failure: -2 },
    standingRequired: 10,
    cooldown: 'once_per_run',
    loreUnlock: 'representative_contact',
    resultText: {
      success: 'The representative seems impressed by your confidence. They mention you to their superiors.',
      failure: 'The representative dismisses you as another desperate gladiator.'
    }
  },

  bribe_servant: {
    id: 'bribe_servant',
    name: 'Bribe a Servant',
    description: 'Slip some gold to a faction servant for insider information.',
    skillCheck: null, // Gold cost instead
    goldCost: 25,
    standingGain: 4,
    standingRequired: 5,
    cooldown: 'once_per_run',
    loreUnlock: 'insider_info',
    resultText: {
      success: 'The servant pockets the gold and whispers useful information about what the sponsor seeks.'
    }
  },

  // === RISKY EVENTS (High Risk, High Reward) ===
  sneak_into_booth: {
    id: 'sneak_into_booth',
    name: 'Sneak into Sponsor Booth',
    description: 'Attempt to infiltrate the sponsor\'s private viewing booth during the rest period.',
    skillCheck: { skill: 'stealth', dc: 15 },
    standingGain: { success: 8, failure: -5 },
    standingRequired: 15,
    cooldown: 'once_per_run',
    loreUnlock: 'private_documents',
    resultText: {
      success: 'You slip into the booth unnoticed and glimpse their mission contracts.',
      failure: 'Guards spot you! Your reputation with the faction suffers.'
    }
  },

  challenge_champion: {
    id: 'challenge_champion',
    name: 'Challenge Their Champion',
    description: 'Publicly challenge the sponsor\'s current favored gladiator to a friendly bout.',
    skillCheck: { skill: 'athletics', dc: 14, alternative: { skill: 'acrobatics', dc: 14 } },
    standingGain: { success: 10, failure: -3 },
    standingRequired: 20,
    cooldown: 'once_per_run',
    loreUnlock: 'champion_respect',
    resultText: {
      success: 'You hold your own against their champion! The sponsor takes notice of your skill.',
      failure: 'The champion bests you easily. The sponsor seems unimpressed.'
    }
  },

  // === GOLD INVESTMENT EVENTS ===
  send_gift: {
    id: 'send_gift',
    name: 'Send a Gift',
    description: 'Purchase and send an appropriate gift to curry favor.',
    skillCheck: null,
    goldCost: 50,
    standingGain: 6,
    standingRequired: 10,
    cooldown: 'once_per_run',
    loreUnlock: 'gift_received',
    resultText: {
      success: 'Your gift is well-received. The sponsor sends a token of acknowledgment.'
    }
  },

  sponsor_feast: {
    id: 'sponsor_feast',
    name: 'Host a Feast in Their Honor',
    description: 'Throw a small feast and invite the sponsor\'s representatives.',
    skillCheck: { skill: 'persuasion', dc: 13 },
    goldCost: 100,
    standingGain: { success: 12, failure: 5 }, // Still some gain even on failure
    standingRequired: 25,
    cooldown: 'once_per_run',
    loreUnlock: 'feast_contact',
    resultText: {
      success: 'The feast is a success! The sponsor\'s agents speak highly of you.',
      failure: 'The feast was enjoyable but didn\'t make a lasting impression.'
    }
  }
}
```

---

## Class-Specific Events

Certain classes have unique ways to interact with sponsors:

### Rogue-Specific Events

```javascript
ROGUE_SPONSOR_EVENTS = {
  pickpocket_intel: {
    id: 'pickpocket_intel',
    name: 'Pickpocket Intelligence',
    description: 'Use your nimble fingers to lift documents from a sponsor\'s agent.',
    classRequired: ['rogue'],
    skillCheck: { skill: 'sleight_of_hand', dc: 14 },
    standingGain: { success: 8, failure: -8 },
    standingRequired: 10,
    cooldown: 'once_per_run',
    loreUnlock: 'stolen_documents',
    resultText: {
      success: 'You slip away with valuable mission contracts!',
      failure: 'You\'re caught! The sponsor is furious at the attempted theft.'
    }
  },

  case_the_booth: {
    id: 'case_the_booth',
    name: 'Case the Sponsor Booth',
    description: 'Scout the sponsor\'s booth layout, guard rotations, and valuables.',
    classRequired: ['rogue'],
    skillCheck: { skill: 'investigation', dc: 12 },
    standingGain: { success: 5, failure: 0 },
    standingRequired: 5,
    cooldown: 'once_per_run',
    loreUnlock: 'booth_layout',
    specialUnlock: 'sneak_into_booth_advantage', // Grants advantage on sneak_into_booth
    resultText: {
      success: 'You memorize the guard patterns. Future infiltration will be easier.',
      failure: 'The booth is too chaotic to get a good read on.'
    }
  }
}
```

### Bard-Specific Events

```javascript
BARD_SPONSOR_EVENTS = {
  perform_for_sponsor: {
    id: 'perform_for_sponsor',
    name: 'Perform for the Sponsor',
    description: 'Use your artistic talents to entertain the sponsor during rest.',
    classRequired: ['bard'],
    skillCheck: { skill: 'performance', dc: 13 },
    standingGain: { success: 10, failure: 2 },
    standingRequired: 15,
    cooldown: 'once_per_run',
    loreUnlock: 'personal_audience',
    resultText: {
      success: 'Your performance delights the sponsor! They request a personal meeting.',
      failure: 'The performance was adequate but not memorable.'
    }
  },

  compose_tribute: {
    id: 'compose_tribute',
    name: 'Compose a Tribute Song',
    description: 'Write and perform a song celebrating the sponsor\'s achievements.',
    classRequired: ['bard'],
    skillCheck: null, // Auto-success but takes time
    standingGain: 8,
    standingRequired: 20,
    cooldown: 'once_per_run',
    loreUnlock: 'artistic_connection',
    resultText: {
      success: 'Your tribute song spreads through the arena. The sponsor is pleased.'
    }
  },

  spread_favorable_rumors: {
    id: 'spread_favorable_rumors',
    name: 'Spread Favorable Rumors',
    description: 'Use your network to spread positive rumors about the sponsor.',
    classRequired: ['bard'],
    skillCheck: { skill: 'deception', dc: 11 },
    standingGain: { success: 6, failure: 0 },
    standingRequired: 10,
    cooldown: 'once_per_run',
    resultText: {
      success: 'The rumors take hold. The sponsor\'s reputation improves, and they notice your efforts.',
      failure: 'Your rumors fall flat.'
    }
  }
}
```

### Cleric/Paladin-Specific Events

```javascript
DIVINE_SPONSOR_EVENTS = {
  offer_blessing: {
    id: 'offer_blessing',
    name: 'Offer a Divine Blessing',
    description: 'Offer to bless the sponsor\'s endeavors in exchange for their consideration.',
    classRequired: ['cleric', 'paladin'],
    skillCheck: { skill: 'religion', dc: 12 },
    standingGain: { success: 7, failure: 1 },
    standingRequired: 15,
    cooldown: 'once_per_run',
    factionAffinity: ['emberbrand_legion', 'stone_covenant'], // Extra effective
    resultText: {
      success: 'Your blessing is well-received. The sponsor sees you as a person of faith.',
      failure: 'Your blessing falls on deaf ears.'
    }
  },

  heal_sponsor_agent: {
    id: 'heal_sponsor_agent',
    name: 'Heal an Injured Agent',
    description: 'Offer healing to an injured member of the sponsor\'s retinue.',
    classRequired: ['cleric', 'paladin', 'druid'],
    skillCheck: null, // Auto-success, costs spell slot
    resourceCost: { spellSlot: 1 },
    standingGain: 8,
    standingRequired: 10,
    cooldown: 'once_per_run',
    loreUnlock: 'grateful_contact',
    resultText: {
      success: 'The agent is grateful. They speak well of you to their superiors.'
    }
  }
}
```

### Wizard-Specific Events

```javascript
WIZARD_SPONSOR_EVENTS = {
  demonstrate_arcane_knowledge: {
    id: 'demonstrate_arcane_knowledge',
    name: 'Demonstrate Arcane Knowledge',
    description: 'Impress the sponsor with your scholarly understanding of magic.',
    classRequired: ['wizard'],
    skillCheck: { skill: 'arcana', dc: 14 },
    standingGain: { success: 8, failure: 2 },
    standingRequired: 15,
    factionAffinity: ['crystal_court', 'verdant_bloom'],
    cooldown: 'once_per_run',
    resultText: {
      success: 'Your arcane insights fascinate the sponsor. They see potential in you.',
      failure: 'Your knowledge, while sound, doesn\'t particularly impress them.'
    }
  },

  identify_magic_item: {
    id: 'identify_magic_item',
    name: 'Offer to Identify Items',
    description: 'Offer your services to identify a mysterious item the sponsor acquired.',
    classRequired: ['wizard'],
    skillCheck: { skill: 'arcana', dc: 15 },
    standingGain: { success: 10, failure: -2 },
    standingRequired: 20,
    cooldown: 'once_per_run',
    loreUnlock: 'trusted_advisor',
    resultText: {
      success: 'You successfully identify the item! The sponsor values your expertise.',
      failure: 'Your identification proves incorrect. The sponsor is disappointed.'
    }
  }
}
```

### Fighter/Barbarian-Specific Events

```javascript
WARRIOR_SPONSOR_EVENTS = {
  training_demonstration: {
    id: 'training_demonstration',
    name: 'Training Demonstration',
    description: 'Show off your combat prowess in a public training session.',
    classRequired: ['fighter', 'barbarian', 'paladin', 'ranger'],
    skillCheck: { skill: 'athletics', dc: 12 },
    standingGain: { success: 7, failure: 2 },
    standingRequired: 10,
    factionAffinity: ['emberbrand_legion'],
    cooldown: 'once_per_run',
    resultText: {
      success: 'Your martial skill draws a crowd. The sponsor takes note of your prowess.',
      failure: 'Your demonstration is solid but unremarkable.'
    }
  },

  arm_wrestle_champion: {
    id: 'arm_wrestle_champion',
    name: 'Arm Wrestle Their Champion',
    description: 'Challenge the sponsor\'s champion to a friendly test of strength.',
    classRequired: ['fighter', 'barbarian'],
    skillCheck: { skill: 'athletics', dc: 16 },
    standingGain: { success: 12, failure: 3 },
    standingRequired: 15,
    cooldown: 'once_per_run',
    resultText: {
      success: 'You win! The champion is impressed, and so is the sponsor.',
      failure: 'You lose, but your effort earns some respect.'
    }
  }
}
```

### Warlock-Specific Events

```javascript
WARLOCK_SPONSOR_EVENTS = {
  dark_bargain: {
    id: 'dark_bargain',
    name: 'Offer a Dark Bargain',
    description: 'Propose a mutually beneficial arrangement with undertones of your pact.',
    classRequired: ['warlock'],
    skillCheck: { skill: 'persuasion', dc: 14, alternative: { skill: 'intimidation', dc: 14 } },
    standingGain: { success: 10, failure: -3 },
    standingRequired: 20,
    factionAffinity: ['house_xilraen', 'obsidian_choir'],
    cooldown: 'once_per_run',
    resultText: {
      success: 'The sponsor recognizes the power behind your words. A deal is struck.',
      failure: 'Your approach is seen as threatening. The sponsor is wary.'
    }
  },

  channel_patron_influence: {
    id: 'channel_patron_influence',
    name: 'Channel Patron\'s Influence',
    description: 'Let your patron\'s presence be felt to impress or intimidate.',
    classRequired: ['warlock'],
    skillCheck: { skill: 'intimidation', dc: 13 },
    standingGain: { success: 8, failure: -5 },
    standingRequired: 15,
    factionAffinity: ['obsidian_choir'],
    factionAntipathy: ['emberbrand_legion'], // Negative modifier
    cooldown: 'once_per_run',
    resultText: {
      success: 'The otherworldly aura impresses the sponsor with your connection to power.',
      failure: 'Your display is seen as unseemly. The sponsor is disturbed.'
    }
  }
}
```

### Druid/Ranger-Specific Events

```javascript
NATURE_SPONSOR_EVENTS = {
  commune_with_nature: {
    id: 'commune_with_nature',
    name: 'Commune with Arena Nature',
    description: 'Attune to the natural elements within the arena to gain insight.',
    classRequired: ['druid', 'ranger'],
    skillCheck: { skill: 'nature', dc: 12 },
    standingGain: { success: 6, failure: 1 },
    standingRequired: 10,
    factionAffinity: ['verdant_bloom'],
    cooldown: 'once_per_run',
    loreUnlock: 'nature_connection',
    resultText: {
      success: 'The natural world whispers secrets about the sponsor\'s true nature.',
      failure: 'The arena\'s corruption dulls your connection.'
    }
  },

  offer_rare_herbs: {
    id: 'offer_rare_herbs',
    name: 'Offer Rare Herbs',
    description: 'Present foraged rare herbs as a gift to the sponsor.',
    classRequired: ['druid', 'ranger'],
    skillCheck: { skill: 'survival', dc: 14 },
    standingGain: { success: 9, failure: 3 },
    standingRequired: 15,
    factionAffinity: ['verdant_bloom', 'stone_covenant'],
    cooldown: 'once_per_run',
    resultText: {
      success: 'The sponsor is delighted by the rare specimens you\'ve collected.',
      failure: 'Your herbs are common. The gesture is appreciated but not impressive.'
    }
  }
}
```

### Sorcerer-Specific Events

```javascript
SORCERER_SPONSOR_EVENTS = {
  display_innate_power: {
    id: 'display_innate_power',
    name: 'Display Innate Power',
    description: 'Let your raw magical essence manifest briefly to draw attention.',
    classRequired: ['sorcerer'],
    skillCheck: null, // Costs sorcery points
    resourceCost: { sorceryPoints: 2 },
    standingGain: 8,
    standingRequired: 15,
    factionAffinity: ['crystal_court', 'house_zauvirr'],
    cooldown: 'once_per_run',
    resultText: {
      success: 'Your natural magic flares beautifully. The sponsor is intrigued by your bloodline.'
    }
  },

  bloodline_revelation: {
    id: 'bloodline_revelation',
    name: 'Reveal Your Bloodline',
    description: 'Speak of your sorcerous origin to gain the sponsor\'s interest.',
    classRequired: ['sorcerer'],
    skillCheck: { skill: 'persuasion', dc: 13 },
    standingGain: { success: 10, failure: 2 },
    standingRequired: 20,
    cooldown: 'once_per_run',
    loreUnlock: 'bloodline_connection',
    resultText: {
      success: 'Your lineage impresses the sponsor. They see potential in your blood.',
      failure: 'The sponsor is unimpressed by lineage alone.'
    }
  }
}
```

### Monk-Specific Events

```javascript
MONK_SPONSOR_EVENTS = {
  meditation_display: {
    id: 'meditation_display',
    name: 'Public Meditation Display',
    description: 'Demonstrate your inner discipline through a public meditation.',
    classRequired: ['monk'],
    skillCheck: { skill: 'insight', dc: 11 }, // Representing focus
    standingGain: { success: 6, failure: 2 },
    standingRequired: 10,
    factionAffinity: ['stone_covenant', 'crystal_court'],
    cooldown: 'once_per_run',
    resultText: {
      success: 'Your serene focus draws admiring gazes. The sponsor respects your discipline.',
      failure: 'Your meditation is interrupted. The display is cut short.'
    }
  },

  offer_teachings: {
    id: 'offer_teachings',
    name: 'Offer Combat Teachings',
    description: 'Offer to teach unarmed combat techniques to the sponsor\'s guards.',
    classRequired: ['monk'],
    skillCheck: { skill: 'athletics', dc: 13, alternative: { skill: 'acrobatics', dc: 13 } },
    standingGain: { success: 9, failure: 3 },
    standingRequired: 20,
    cooldown: 'once_per_run',
    loreUnlock: 'training_connection',
    resultText: {
      success: 'Your teachings are valued. The guards speak well of you to their masters.',
      failure: 'Your techniques don\'t translate well to armored fighters.'
    }
  }
}
```

---

## Faction-Specific Events

Some events are only available when interacting with specific factions:

### House Xil'raen Events

```javascript
XILRAEN_EVENTS = {
  spider_communion: {
    id: 'spider_communion',
    name: 'Spider Communion',
    description: 'Demonstrate respect for spiders by allowing them to crawl on you.',
    factionId: 'house_xilraen',
    skillCheck: { skill: 'constitution_save', dc: 12 }, // Nerve check
    standingGain: { success: 8, failure: -3 },
    standingRequired: 20,
    cooldown: 'once_per_run',
    resultText: {
      success: 'The spiders accept you. The Matron Mother is intrigued.',
      failure: 'You flinch. The drow see weakness in you.'
    }
  },

  shadow_veil_test: {
    id: 'shadow_veil_test',
    name: 'Shadow Veil Test',
    description: 'Prove your comfort in darkness by navigating a lightless maze.',
    factionId: 'house_xilraen',
    skillCheck: { skill: 'perception', dc: 14, condition: 'blindsight_or_darkvision' },
    standingGain: { success: 10, failure: -2 },
    standingRequired: 30,
    cooldown: 'once_per_run',
    resultText: {
      success: 'You navigate the darkness with ease. The drow approve.',
      failure: 'You stumble in the dark. Surface dweller weakness shows.'
    }
  }
}
```

### Emberbrand Legion Events

```javascript
EMBERBRAND_EVENTS = {
  oath_of_honor: {
    id: 'oath_of_honor',
    name: 'Swear an Oath of Honor',
    description: 'Publicly swear to fight with honor in your next arena bout.',
    factionId: 'emberbrand_legion',
    skillCheck: null, // Auto-success, but creates obligation
    standingGain: 8,
    standingRequired: 20,
    cooldown: 'once_per_run',
    obligation: 'no_poison_no_backstab_next_combat',
    resultText: {
      success: 'Your oath is witnessed and recorded. The Legion watches to see if you keep it.'
    }
  },

  fire_trial: {
    id: 'fire_trial',
    name: 'Trial by Fire',
    description: 'Prove your courage by walking through ceremonial flames.',
    factionId: 'emberbrand_legion',
    skillCheck: { skill: 'constitution_save', dc: 13 },
    standingGain: { success: 12, failure: 2 },
    standingRequired: 35,
    hpCost: { success: 0, failure: '1d6' },
    cooldown: 'once_per_run',
    resultText: {
      success: 'You walk through the flames unscathed! The Legion cheers.',
      failure: 'You endure the flames, earning respect for trying.'
    }
  }
}
```

---

## Event State Tracking

```javascript
// In gauntletState
sponsorEventState: {
  // Track which events each character has attempted
  characterEvents: {
    [characterId]: {
      attemptedEvents: ['observe_from_shadows', 'bribe_servant'],
      completedEvents: ['observe_from_shadows'],
      failedEvents: ['bribe_servant'],
      currentRestPhaseEvent: null // Can only do one per sponsor per rest
    }
  },
  
  // Track per-faction state
  factionState: {
    [factionId]: {
      [characterId]: {
        attemptsThisRest: 0, // Resets each rest phase
        totalAttempts: 0,
        unlockedLore: ['basic_preferences', 'faction_rumors'],
        specialUnlocks: []
      }
    }
  }
}
```

---

## Mission System

### Personal Missions

Each player can select ONE personal mission per combat:

```javascript
PERSONAL_MISSIONS = {
  // === KILL MISSIONS ===
  slay_three: {
    id: 'slay_three',
    name: 'Slay Three Foes',
    description: 'Personally defeat 3 enemies.',
    trigger: { type: 'kill_count', target: 3 },
    rewards: { crowdFavor: 5, gold: 20 },
    penalties: { crowdFavor: -5 },
    difficulty: 'easy',
    factionAffinity: ['obsidian_choir']
  },

  executioner: {
    id: 'executioner',
    name: 'The Executioner',
    description: 'Deliver the killing blow to 5 enemies.',
    trigger: { type: 'kill_count', target: 5 },
    rewards: { crowdFavor: 10, gold: 40 },
    penalties: { crowdFavor: -8 },
    difficulty: 'medium',
    factionAffinity: ['obsidian_choir', 'house_xilraen']
  },

  // === DAMAGE MISSIONS ===
  heavy_hitter: {
    id: 'heavy_hitter',
    name: 'Heavy Hitter',
    description: 'Deal at least 50 damage total.',
    trigger: { type: 'damage_dealt', target: 50 },
    rewards: { crowdFavor: 6, gold: 25 },
    penalties: { crowdFavor: -4 },
    difficulty: 'easy',
    factionAffinity: ['emberbrand_legion']
  },

  devastating_force: {
    id: 'devastating_force',
    name: 'Devastating Force',
    description: 'Deal at least 100 damage total.',
    trigger: { type: 'damage_dealt', target: 100 },
    rewards: { crowdFavor: 12, gold: 50 },
    penalties: { crowdFavor: -8 },
    difficulty: 'medium',
    factionAffinity: ['emberbrand_legion']
  },

  // === SURVIVAL MISSIONS ===
  untouchable: {
    id: 'untouchable',
    name: 'Untouchable',
    description: 'Take no damage during the entire combat.',
    trigger: { type: 'no_damage_taken', target: true },
    rewards: { crowdFavor: 15, gold: 60 },
    penalties: { crowdFavor: -10 },
    difficulty: 'hard',
    factionAffinity: ['crystal_court', 'house_zauvirr']
  },

  last_one_standing: {
    id: 'last_one_standing',
    name: 'Last One Standing',
    description: 'Be conscious when combat ends.',
    trigger: { type: 'conscious_at_end', target: true },
    rewards: { crowdFavor: 4, gold: 15 },
    penalties: { crowdFavor: -3 },
    difficulty: 'easy',
    factionAffinity: ['stone_covenant']
  },

  // === STYLE MISSIONS ===
  critical_master: {
    id: 'critical_master',
    name: 'Critical Master',
    description: 'Land 3 critical hits.',
    trigger: { type: 'critical_hits', target: 3 },
    rewards: { crowdFavor: 12, gold: 45 },
    penalties: { crowdFavor: -7 },
    difficulty: 'medium',
    factionAffinity: ['house_zauvirr', 'crystal_court']
  },

  showman: {
    id: 'showman',
    name: 'The Showman',
    description: 'Successfully perform 2 showboat actions.',
    trigger: { type: 'showboat_success', target: 2 },
    rewards: { crowdFavor: 10, gold: 30 },
    penalties: { crowdFavor: -6 },
    difficulty: 'medium',
    factionAffinity: ['house_zauvirr']
  },

  // === TACTICAL MISSIONS ===
  controller: {
    id: 'controller',
    name: 'Battlefield Controller',
    description: 'Apply conditions (prone, grappled, etc.) to 3 different enemies.',
    trigger: { type: 'conditions_applied', target: 3 },
    rewards: { crowdFavor: 8, gold: 35 },
    penalties: { crowdFavor: -5 },
    difficulty: 'medium',
    factionAffinity: ['crystal_court', 'verdant_bloom']
  },

  protector: {
    id: 'protector',
    name: 'The Protector',
    description: 'No ally falls to 0 HP during combat.',
    trigger: { type: 'no_ally_downed', target: true },
    rewards: { crowdFavor: 10, gold: 40 },
    penalties: { crowdFavor: -8 },
    difficulty: 'hard',
    factionAffinity: ['stone_covenant', 'emberbrand_legion']
  },

  // === MAGIC MISSIONS ===
  arcane_barrage: {
    id: 'arcane_barrage',
    name: 'Arcane Barrage',
    description: 'Cast 5 spells during combat.',
    trigger: { type: 'spells_cast', target: 5 },
    rewards: { crowdFavor: 7, gold: 30 },
    penalties: { crowdFavor: -5 },
    difficulty: 'medium',
    factionAffinity: ['crystal_court', 'verdant_bloom']
  },

  spell_slayer: {
    id: 'spell_slayer',
    name: 'Spell Slayer',
    description: 'Kill 2 enemies using spell damage.',
    trigger: { type: 'spell_kills', target: 2 },
    rewards: { crowdFavor: 9, gold: 35 },
    penalties: { crowdFavor: -6 },
    difficulty: 'medium',
    factionAffinity: ['verdant_bloom', 'obsidian_choir']
  },

  // === STEALTH MISSIONS ===
  silent_killer: {
    id: 'silent_killer',
    name: 'Silent Killer',
    description: 'Kill an enemy while hidden.',
    trigger: { type: 'hidden_kill', target: 1 },
    rewards: { crowdFavor: 8, gold: 30 },
    penalties: { crowdFavor: -5 },
    difficulty: 'medium',
    factionAffinity: ['house_xilraen']
  },

  shadow_dancer: {
    id: 'shadow_dancer',
    name: 'Shadow Dancer',
    description: 'Enter hidden status 3 times during combat.',
    trigger: { type: 'times_hidden', target: 3 },
    rewards: { crowdFavor: 10, gold: 40 },
    penalties: { crowdFavor: -7 },
    difficulty: 'hard',
    factionAffinity: ['house_xilraen', 'gilded_syndicate']
  },

  // === GOLD MISSIONS ===
  treasure_hunter: {
    id: 'treasure_hunter',
    name: 'Treasure Hunter',
    description: 'Collect all gold dropped during combat.',
    trigger: { type: 'gold_collected', target: 'all' },
    rewards: { crowdFavor: 4, gold: 50 },
    penalties: { crowdFavor: -3 },
    difficulty: 'easy',
    factionAffinity: ['gilded_syndicate']
  }
}
```

### Group Missions

The party votes on ONE group mission:

```javascript
GROUP_MISSIONS = {
  total_annihilation: {
    id: 'total_annihilation',
    name: 'Total Annihilation',
    description: 'Defeat all enemies before round 8.',
    trigger: { type: 'all_enemies_dead_by_round', target: 8 },
    rewards: { partyGold: 100, crowdFavorAll: 8 },
    penalties: { crowdFavorAll: -5 },
    difficulty: 'medium',
    factionAffinity: ['emberbrand_legion', 'obsidian_choir']
  },

  endurance_match: {
    id: 'endurance_match',
    name: 'Endurance Match',
    description: 'Survive for 10 rounds.',
    trigger: { type: 'survive_rounds', target: 10 },
    rewards: { partyGold: 80, crowdFavorAll: 10 },
    penalties: { crowdFavorAll: -6 },
    difficulty: 'medium',
    factionAffinity: ['stone_covenant']
  },

  flawless_victory: {
    id: 'flawless_victory',
    name: 'Flawless Victory',
    description: 'Win with no party members going down.',
    trigger: { type: 'no_party_downed', target: true },
    rewards: { partyGold: 150, crowdFavorAll: 15 },
    penalties: { crowdFavorAll: -10 },
    difficulty: 'hard',
    factionAffinity: ['crystal_court', 'house_zauvirr']
  },

  underdog: {
    id: 'underdog',
    name: 'Underdog Victory',
    description: 'Win with at least one party member at 10 HP or less.',
    trigger: { type: 'win_with_low_hp_member', target: 10 },
    rewards: { partyGold: 120, crowdFavorAll: 12 },
    penalties: { crowdFavorAll: -4 },
    difficulty: 'medium',
    factionAffinity: ['house_zauvirr']
  },

  coordinated_assault: {
    id: 'coordinated_assault',
    name: 'Coordinated Assault',
    description: 'Have every party member deal damage to the same enemy in one round.',
    trigger: { type: 'focus_fire_round', target: true },
    rewards: { partyGold: 90, crowdFavorAll: 8 },
    penalties: { crowdFavorAll: -5 },
    difficulty: 'medium',
    factionAffinity: ['crystal_court', 'emberbrand_legion']
  }
}
```

---

## Mission State

```javascript
// In gauntletState
missionState: {
  // Personal missions per character
  personalMissions: {
    [characterId]: {
      selectedMissionId: 'slay_three',
      factionId: 'obsidian_choir',
      status: 'active', // 'active', 'completed', 'failed', 'cancelled'
      progress: {
        current: 2,
        target: 3
      },
      lockedIn: false // Becomes true when combat starts
    }
  },
  
  // Group mission (shared by party)
  groupMission: {
    selectedMissionId: 'total_annihilation',
    factionId: 'emberbrand_legion',
    status: 'active',
    progress: {
      currentRound: 3,
      targetRound: 8
    },
    lockedIn: true // Group missions always locked during combat
  },
  
  // Pending vote for group mission
  pendingGroupVote: {
    missionId: 'endurance_match',
    factionId: 'stone_covenant',
    proposerId: 'char_1',
    votes: {
      char_1: 'yes',
      char_2: 'yes',
      char_3: null, // Not yet voted
      char_4: 'no'
    },
    timestamp: Date.now()
  }
}
```

---

## UI Flow Summary

### Rest Phase - Sponsor Interaction

1. Player opens "Visit Sponsors" from Rest Activities
2. Sees list of 8 sponsors with current standing
3. Selects a sponsor to interact with
4. Sees available events (generic + class-specific + faction-specific)
5. Greyed-out events they've already attempted this run
6. Chooses ONE event for this rest phase
7. Event resolves with skill check (if applicable)
8. Standing and lore updated

### Rest Phase - Mission Selection

1. Player opens "Missions" from inventory or sponsor panel
2. Sees available personal missions (based on standing)
3. Can select/change personal mission freely during rest
4. Can propose group mission for voting
5. Other players see vote popup
6. When combat starts, missions are locked in

### Combat - Mission Display

1. Inventory tab shows compact mission line
2. Long-press opens detail popup with progress
3. Personal mission can be cancelled (with warning during combat)
4. Group mission cannot be cancelled during combat

---

## Implementation Files

| File | Purpose |
|------|---------|
| `SponsorEventData.js` | All event definitions |
| `SponsorEventSystem.js` | Event resolution logic |
| `MissionData.js` | All mission definitions |
| `missionReducer.js` | State management |
| `SponsorDialoguePanel.jsx` | Event selection UI |
| `MissionDetailPopup.jsx` | Mission details on long-press |
| `GroupMissionVotePopup.jsx` | Voting UI |
| `InventoryTab.jsx` | Mission display in HUD |

This design provides a rich progression system where players must strategically build sponsor relationships over multiple rest phases, choose class-appropriate approaches, and coordinate on group missions while maintaining individual goals.
