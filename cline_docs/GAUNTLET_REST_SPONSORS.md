# 👑 Gauntlet Rest Screen - Sponsor System

## Overview

The Sponsor system allows players to interact with the eight powerful faction sponsors of the arena. Players can visit sponsors for dialogue, gift them treasure to improve standing, accept secret combat missions, and unlock faction-specific rewards.

---

## Table of Contents

1. [Faction Summary](#faction-summary)
2. [Sponsor Missions](#sponsor-missions)
3. [Dialogue System](#dialogue-system)
4. [Gifting System](#gifting-system)
5. [Standing & Rewards](#standing--rewards)
6. [Implementation](#implementation)

---

## Faction Summary

### The Eight Factions

| Faction | Theme | Leader | Rival | Color |
|---------|-------|--------|-------|-------|
| 🕷️ **House Xil'raen** | Shadows, forbidden magic | Matron Nalyth | House Zauvirr | Purple/Black |
| ⚔️ **House Zauvirr** | Prestige, perfection | Lord Valas | House Xil'raen | Silver/Violet |
| 🔨 **Gloomforged Syndicate** | Pragmatic commerce | Forge-Boss Dranvek | Emberbrand Legion | Gray/Orange |
| 🔥 **Emberbrand Legion** | Honor, flame | Ignivar Emberbrand | Gloomforged Syndicate | Red/Gold |
| 🍄 **Deep Bloom Consortium** | Myconid mysticism | Sporemother Lyu'thaea | Obsidian Choir | Green/Violet |
| 💀 **Obsidian Choir** | Necrotic liturgy | Cantor-Prime Arruvien | Deep Bloom Consortium | Black/Purple |
| 💎 **Crystal Court** | Psionic nobility | Arch-Crystallier Thaelynn | Veins of Stone | Prismatic/Blue |
| 🪨 **Veins of Stone** | Earth patience | Boulder-Sage Haruum | Crystal Court | Brown/Gray |

### Faction Data Structure

```javascript
const FACTION_DATA = {
  xilraen: {
    id: 'xilraen',
    name: 'House Xil\'raen',
    shortName: 'Xil\'raen',
    theme: 'Shadows & Forbidden Magic',
    colors: {
      primary: '#4a0080',
      secondary: '#9b59b6',
      glow: 'rgba(155, 89, 182, 0.6)'
    },
    leader: {
      name: 'Nalyth Xil\'raen',
      title: 'Matron',
      race: 'Drow',
      personality: ['calculating', 'patient', 'venomous']
    },
    rival: 'zauvirr',
    affiliatedMerchant: 'velindra',
    image: '/assets/campaign/gauntlet/factions/gauntlet_xilraen_1.webp',
    dialogue: {
      greeting: "You've survived this long. Impressive... for surface dwellers.",
      friendly: "Lolth smiles upon your victories. Perhaps we could be... allies.",
      hostile: "Disappointing. I expected more from ones who bear our attention."
    }
  },
  // ... other factions defined similarly
};
```

---

## Sponsor Missions

### Mission Selection

Each player can select ONE secret mission from ONE faction before each combat. Missions are private and only revealed on completion or failure.

### Mission Categories

```javascript
const MISSION_TYPES = {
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
    }
  ],
  
  // Faction-specific missions
  factionSpecific: {
    xilraen: [
      {
        id: 'shadows_grace',
        name: "Shadow's Grace",
        description: 'Win without taking any opportunity attacks',
        trigger: 'no_opportunity_attacks_taken',
        rewards: { standing: 15, gold: 25, item: 'boots_elvenkind' }
      }
    ],
    emberbrand: [
      {
        id: 'blazing_oath',
        name: 'Blazing Oath',
        description: 'Deal fire damage at least once during combat',
        trigger: 'fire_damage_dealt',
        rewards: { standing: 12, gold: 20, item: 'alchemist_fire' }
      }
    ],
    // ... other faction-specific missions
  }
};
```

### Mission Selection UI

```javascript
const MISSION_SELECTION_CONFIG = {
  // Players select before combat starts
  selectionPhase: 'rest_phase',
  
  // Each player selects independently
  perPlayer: true,
  
  // One mission per combat
  maxMissionsPerCombat: 1,
  
  // Can choose to not take a mission
  optional: true,
  
  // Missions are hidden from other players
  secret: true,
  
  // Reveal options
  revealOn: ['completion', 'combat_end', 'manual'],
  
  // Available missions are filtered by:
  filterBy: {
    factionStanding: true,   // Must not be hostile with faction
    previousSuccess: true,   // Completed missions may not repeat
    wave: true               // Some missions only available at higher waves
  }
};
```

---

## Dialogue System

### Dialogue Structure

Each faction leader has a dialogue tree with multiple topics and responses.

```javascript
const DIALOGUE_TREES = {
  xilraen: {
    // Initial greeting based on standing
    greetings: {
      hostile: {
        text: "You dare approach House Xil'raen after your... failures?",
        options: [
          { text: "I seek to make amends.", next: 'amends' },
          { text: "Your loss.", action: 'leave' }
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
        text: "My favorite gladiators return! Lolth's web draws you closer.",
        options: [
          { text: "What can you tell me about the other sponsors?", next: 'lore_rivals' },
          { text: "I bring tribute.", next: 'gift' },
          { text: "Any special missions?", next: 'special_missions' },
          { text: "Until next time.", action: 'leave' }
        ]
      },
      favored: {
        text: "You honor our house with your presence, champion. What do you need?",
        options: [
          { text: "Access to your special wares.", next: 'exclusive_shop' },
          { text: "Information on our enemies.", next: 'enemy_intel' },
          { text: "A blessing for the next battle.", next: 'blessing' },
          { text: "I bring a worthy gift.", next: 'gift' },
          { text: "Nothing for now.", action: 'leave' }
        ]
      }
    },
    
    // Conversation nodes
    nodes: {
      impressed: {
        text: "Tough? Perhaps. But strength alone won't save you here. Cunning will.",
        effects: [{ type: 'standing', amount: 1 }],
        options: [
          { text: "I'm listening.", next: 'advice' },
          { text: "We'll see.", action: 'leave' }
        ]
      },
      
      lore_house: {
        text: "House Xil'raen has ruled these games for three centuries. Our mastery of shadow magic ensures our champions fight with advantages... others lack.",
        options: [
          { text: "What kind of advantages?", next: 'house_benefits' },
          { text: "Who are your rivals?", next: 'lore_rivals' },
          { text: "Interesting. Thank you.", action: 'leave' }
        ]
      },
      
      lore_rivals: {
        text: "House Zauvirr. Peacocks preening for the crowd. They care more about looking good than winning. Their 'perfection' is a facade hiding weakness.",
        effects: [{ type: 'knowledge', tag: 'zauvirr_weakness' }],
        options: [
          { text: "How can I exploit that?", next: 'rival_tactics' },
          { text: "What about the other factions?", next: 'other_factions' },
          { text: "Good to know.", action: 'leave' }
        ]
      },
      
      gift: {
        text: "You bring tribute? Show me what you offer.",
        action: 'open_gift_interface'
      },
      
      missions: {
        text: "Prove your worth to House Xil'raen. Complete these tasks and our favor grows.",
        action: 'show_missions'
      },
      
      special_missions: {
        requirement: { standing: 25 },
        text: "For our trusted allies, I have... special assignments. High risk, but the rewards match.",
        action: 'show_elite_missions'
      },
      
      exclusive_shop: {
        requirement: { standing: 50 },
        text: "You've earned access to our private collection. Items the common merchants could never offer.",
        action: 'open_faction_shop'
      },
      
      blessing: {
        requirement: { standing: 50 },
        text: "Kneel. Receive Lolth's blessing through me.",
        effects: [
          { type: 'buff', buff: 'shadow_blessing', duration: 1 },
          { type: 'standing', amount: -5 } // Costs standing
        ],
        options: [
          { text: "*Kneel and accept*", action: 'receive_blessing' },
          { text: "Perhaps another time.", action: 'leave' }
        ]
      },
      
      advice: {
        text: "Strike from shadow. Never let them see you coming. And if you must fight House Zauvirr's champions... aim for their pride first. It's their weakest point.",
        effects: [{ type: 'knowledge', tag: 'combat_tip' }],
        options: [
          { text: "Wise counsel.", action: 'leave' }
        ]
      }
    }
  },
  // ... other faction dialogue trees
};
```

### Dialogue Panel Component

```jsx
// SponsorDialoguePanel.jsx

const SponsorDialoguePanel = ({ factionId, character, onClose }) => {
  const [currentNode, setCurrentNode] = useState('greeting');
  const [dialogueHistory, setDialogueHistory] = useState([]);
  const [showGiftPanel, setShowGiftPanel] = useState(false);
  const { dispatch } = useGame();
  
  const faction = FACTION_DATA[factionId];
  const standing = useFactionStanding(factionId);
  const dialogueTree = DIALOGUE_TREES[factionId];
  
  // Get appropriate greeting based on standing
  const getGreeting = () => {
    if (standing <= -50) return dialogueTree.greetings.hostile;
    if (standing >= 50) return dialogueTree.greetings.favored;
    if (standing >= 25) return dialogueTree.greetings.friendly;
    return dialogueTree.greetings.neutral;
  };
  
  const handleOptionSelect = (option) => {
    // Add to history
    setDialogueHistory(prev => [...prev, {
      speaker: 'player',
      text: option.text
    }]);
    
    // Handle actions
    if (option.action === 'leave') {
      onClose();
      return;
    }
    
    if (option.action === 'open_gift_interface') {
      setShowGiftPanel(true);
      return;
    }
    
    if (option.action === 'show_missions') {
      // Show mission selection
      dispatch({ type: 'OPEN_MISSION_PANEL', payload: { factionId } });
      return;
    }
    
    // Navigate to next node
    if (option.next) {
      const nextNode = dialogueTree.nodes[option.next];
      
      // Check requirements
      if (nextNode.requirement) {
        if (nextNode.requirement.standing && standing < nextNode.requirement.standing) {
          setDialogueHistory(prev => [...prev, {
            speaker: 'npc',
            text: "You haven't earned that privilege yet."
          }]);
          return;
        }
      }
      
      // Apply effects
      if (nextNode.effects) {
        nextNode.effects.forEach(effect => {
          applyDialogueEffect(effect, character.id, factionId, dispatch);
        });
      }
      
      setCurrentNode(option.next);
      setDialogueHistory(prev => [...prev, {
        speaker: 'npc',
        text: nextNode.text
      }]);
    }
  };
  
  const currentDialogue = currentNode === 'greeting' 
    ? getGreeting() 
    : dialogueTree.nodes[currentNode];
  
  return (
    <div className="sponsor-dialogue-panel">
      {/* Fullscreen backdrop with faction image */}
      <div 
        className="dialogue-backdrop"
        style={{ 
          backgroundImage: `url(${faction.image})`,
          '--faction-glow': faction.colors.glow
        }}
      />
      
      {/* Dialogue box */}
      <div className="dialogue-box">
        <div className="dialogue-header">
          <img src={faction.image} alt={faction.leader.name} className="leader-portrait" />
          <div className="leader-info">
            <h2>{faction.leader.title} {faction.leader.name}</h2>
            <span className="faction-name">{faction.name}</span>
            <span className={`standing-badge ${getStandingClass(standing)}`}>
              {getStandingLabel(standing)} ({standing})
            </span>
          </div>
        </div>
        
        <div className="dialogue-history">
          {dialogueHistory.map((entry, i) => (
            <div key={i} className={`dialogue-entry ${entry.speaker}`}>
              {entry.speaker === 'npc' && <span className="speaker-name">{faction.leader.name}:</span>}
              <p>{entry.text}</p>
            </div>
          ))}
          
          <div className="dialogue-entry npc current">
            <span className="speaker-name">{faction.leader.name}:</span>
            <p>{currentDialogue.text}</p>
          </div>
        </div>
        
        <div className="dialogue-options">
          {currentDialogue.options?.map((option, i) => (
            <button 
              key={i}
              onClick={() => handleOptionSelect(option)}
              className={option.action === 'leave' ? 'leave-btn' : ''}
            >
              {option.text}
            </button>
          ))}
        </div>
      </div>
      
      {/* Gift Panel */}
      {showGiftPanel && (
        <GiftPanel
          factionId={factionId}
          character={character}
          onGift={(item) => {
            const standingGain = calculateGiftValue(item);
            dispatch({
              type: 'GIFT_TO_SPONSOR',
              payload: { characterId: character.id, factionId, item }
            });
            setShowGiftPanel(false);
            setDialogueHistory(prev => [...prev, {
              speaker: 'npc',
              text: getGiftResponse(standingGain)
            }]);
          }}
          onClose={() => setShowGiftPanel(false)}
        />
      )}
    </div>
  );
};
```

---

## Gifting System

### Gift Value Calculation

Only **treasure** and **magic items** can be gifted to sponsors. Mundane equipment is rejected.

```javascript
const GIFT_VALUES = {
  // By rarity
  rarity: {
    common: 2,      // Common magic items
    uncommon: 5,    // Uncommon magic items
    rare: 10,       // Rare magic items
    veryRare: 20,   // Very rare (unlikely at player levels)
  },
  
  // Treasure (by gold value)
  treasure: {
    perGold: 25,    // 1 standing per 25 gp value
    gems: 1.2,      // Gems get 20% bonus
    art: 1.1,       // Art objects get 10% bonus
  },
  
  // Special items
  special: {
    'faction_token': 5,        // Tokens from rival factions
    'arena_trophy': 8,         // Trophies from defeated bosses
    'ancient_relic': 15,       // Rare finds from exploration
  }
};

const calculateGiftValue = (item) => {
  // Magic items by rarity
  if (item.rarity && item.type !== 'mundane') {
    return GIFT_VALUES.rarity[item.rarity] || 2;
  }
  
  // Treasure
  if (item.type === 'treasure' || item.type === 'gem' || item.type === 'art') {
    const baseValue = Math.floor((item.value || item.price || 0) / GIFT_VALUES.treasure.perGold);
    if (item.type === 'gem') return Math.floor(baseValue * GIFT_VALUES.treasure.gems);
    if (item.type === 'art') return Math.floor(baseValue * GIFT_VALUES.treasure.art);
    return baseValue;
  }
  
  // Special items
  if (GIFT_VALUES.special[item.id]) {
    return GIFT_VALUES.special[item.id];
  }
  
  // Mundane items = no value
  return 0;
};

const isGiftable = (item) => {
  // Can't gift equipped items
  if (item.equipped) return false;
  
  // Can't gift quest items
  if (item.quest) return false;
  
  // Must have gift value
  return calculateGiftValue(item) > 0;
};
```

### Gift Responses

```javascript
const GIFT_RESPONSES = {
  rejected: [
    "This? You insult me with... mundane garbage?",
    "Do I look like a merchant? Take this worthless trinket away.",
    "A broken weapon? Is this a joke?"
  ],
  
  poor: [ // 1-3 standing
    "A modest offering. Noted.",
    "Hmm. It will do... barely.",
    "The gesture is... acknowledged."
  ],
  
  adequate: [ // 4-7 standing
    "Acceptable. You understand the game.",
    "A worthy tribute. Our ledger reflects your generosity.",
    "You have taste. Perhaps there's hope for you."
  ],
  
  impressive: [ // 8-12 standing
    "Now THIS is a gift befitting our house!",
    "Excellent! You climb higher in our esteem.",
    "Such generosity deserves recognition. You have it."
  ],
  
  magnificent: [ // 13+ standing
    "MAGNIFICENT! You honor us beyond measure!",
    "A kingly gift! Our house is in your debt.",
    "Few have offered such tribute. You will not be forgotten."
  ]
};

const getGiftResponse = (standingGain) => {
  if (standingGain <= 0) return randomChoice(GIFT_RESPONSES.rejected);
  if (standingGain <= 3) return randomChoice(GIFT_RESPONSES.poor);
  if (standingGain <= 7) return randomChoice(GIFT_RESPONSES.adequate);
  if (standingGain <= 12) return randomChoice(GIFT_RESPONSES.impressive);
  return randomChoice(GIFT_RESPONSES.magnificent);
};
```

### Gift Panel UI

```jsx
// GiftPanel.jsx

const GiftPanel = ({ factionId, character, onGift, onClose }) => {
  const [selectedItem, setSelectedItem] = useState(null);
  const inventory = character?.inventory?.items || [];
  
  const giftableItems = inventory.filter(isGiftable);
  
  return (
    <div className="gift-panel-overlay" onClick={onClose}>
      <div className="gift-panel" onClick={e => e.stopPropagation()}>
        <h3>Select a Gift</h3>
        <p className="gift-hint">
          Magic items and treasure impress sponsors. Mundane items do not.
        </p>
        
        {giftableItems.length === 0 ? (
          <p className="no-gifts">You have nothing worthy to offer.</p>
        ) : (
          <div className="gift-item-grid">
            {giftableItems.map(item => {
              const value = calculateGiftValue(item);
              return (
                <div 
                  key={item.id}
                  className={`gift-item ${selectedItem?.id === item.id ? 'selected' : ''} ${item.rarity || ''}`}
                  onClick={() => setSelectedItem(item)}
                >
                  <div className="item-icon">{item.icon || '📦'}</div>
                  <div className="item-info">
                    <span className="item-name">{item.name}</span>
                    <span className="item-value">+{value} Standing</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        <div className="gift-actions">
          <button onClick={onClose}>Cancel</button>
          <button 
            onClick={() => selectedItem && onGift(selectedItem)}
            disabled={!selectedItem}
            className="gift-btn"
          >
            Offer Gift
          </button>
        </div>
      </div>
    </div>
  );
};
```

---

## Standing & Rewards

### Standing Thresholds

| Standing | Label | Effects |
|----------|-------|---------|
| **-50 or below** | Hostile | Faction may send champions against you |
| **-25 to -49** | Unfriendly | 10% price increase at affiliated merchant |
| **0 to 24** | Neutral | Standard interactions |
| **25 to 49** | Friendly | 10% discount at affiliated merchant |
| **50 to 74** | Favored | Access to exclusive shop, special missions |
| **75+** | Champion | Faction blessing available, elite rewards |

### Standing Changes

```javascript
const STANDING_MODIFIERS = {
  missionComplete: 10,        // Base mission reward (modified by mission)
  missionFail: -5,            // Failed public mission
  giftBase: 1,                // Per gift value point
  rivalMissionComplete: -5,   // Completing rival's mission
  dialogueBonus: 1,           // Some dialogue choices
  combatImpress: 2,           // Impressive combat moments
};
```

### Faction Rewards

```javascript
const FACTION_REWARDS = {
  xilraen: {
    friendlyDiscount: 0.10,   // 10% off at Velindra
    favoredShopItems: [
      { id: 'cloak-shadow', name: 'Cloak of Shadows', price: 600 },
      { id: 'dagger-venom', name: 'Venomous Dagger', price: 450 }
    ],
    championBlessing: {
      name: "Lolth's Shadow",
      effect: 'advantage_stealth_1_combat',
      duration: 1
    }
  },
  
  emberbrand: {
    friendlyDiscount: 0.10,
    favoredShopItems: [
      { id: 'flaming-weapon-oil', name: 'Oil of Flame', price: 100 },
      { id: 'fire-resist-potion', name: 'Fire Resistance Potion', price: 200 }
    ],
    championBlessing: {
      name: "Emberbrand's Fury",
      effect: 'bonus_fire_damage_1d6',
      duration: 1
    }
  },
  
  // ... other faction rewards
};
```

---

## Implementation

### Mission Selection Component

```jsx
// SponsorMissionPanel.jsx

const SponsorMissionPanel = ({ character, onClose }) => {
  const [selectedFaction, setSelectedFaction] = useState(null);
  const [selectedMission, setSelectedMission] = useState(null);
  const { dispatch } = useGame();
  
  const factionStandings = useFactionStandings();
  const currentMission = useSecretMission(character.id);
  
  // Get available factions (not hostile)
  const availableFactions = Object.keys(FACTION_DATA).filter(
    factionId => (factionStandings[factionId] || 10) > -50
  );
  
  const handleSelectMission = () => {
    if (!selectedFaction || !selectedMission) return;
    
    dispatch({
      type: 'SELECT_SECRET_MISSION',
      payload: {
        characterId: character.id,
        factionId: selectedFaction,
        missionId: selectedMission.id
      }
    });
    
    onClose();
  };
  
  return (
    <div className="mission-panel">
      <h2>🎯 Sponsor Mission</h2>
      
      {currentMission ? (
        <div className="current-mission">
          <h3>Active Mission</h3>
          <div className="mission-card active">
            <span className="faction-badge">{FACTION_DATA[currentMission.factionId].shortName}</span>
            <span className="mission-name">{getMissionData(currentMission.missionId).name}</span>
            <span className="mission-status">In Progress</span>
          </div>
          <p>Complete your current mission first, or abandon it (standing penalty).</p>
          <button onClick={() => {
            dispatch({ type: 'ABANDON_MISSION', payload: { characterId: character.id } });
          }}>
            Abandon Mission (-5 standing)
          </button>
        </div>
      ) : (
        <>
          {/* Faction Selection */}
          <div className="faction-selection">
            <h3>Choose a Sponsor</h3>
            <div className="faction-grid">
              {availableFactions.map(factionId => {
                const faction = FACTION_DATA[factionId];
                const standing = factionStandings[factionId] || 10;
                
                return (
                  <div 
                    key={factionId}
                    className={`faction-card ${selectedFaction === factionId ? 'selected' : ''}`}
                    onClick={() => setSelectedFaction(factionId)}
                    style={{ '--faction-color': faction.colors.primary }}
                  >
                    <img src={faction.image} alt={faction.name} />
                    <span className="faction-name">{faction.shortName}</span>
                    <span className="faction-standing">{standing}</span>
                  </div>
                );
              })}
            </div>
          </div>
          
          {/* Mission Selection */}
          {selectedFaction && (
            <div className="mission-selection">
              <h3>Available Missions</h3>
              <div className="mission-list">
                {getAvailableMissions(selectedFaction, factionStandings[selectedFaction]).map(mission => (
                  <div 
                    key={mission.id}
                    className={`mission-card ${selectedMission?.id === mission.id ? 'selected' : ''}`}
                    onClick={() => setSelectedMission(mission)}
                  >
                    <div className="mission-header">
                      <span className="mission-name">{mission.name}</span>
                      <span className={`difficulty ${mission.difficulty}`}>{mission.difficulty}</span>
                    </div>
                    <p className="mission-description">{mission.description}</p>
                    <div className="mission-rewards">
                      {mission.rewards.standing && <span>+{mission.rewards.standing} standing</span>}
                      {mission.rewards.gold && <span>+{mission.rewards.gold} gp</span>}
                      {mission.rewards.crowdFavor && <span>+{mission.rewards.crowdFavor} favor</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="mission-actions">
            <button onClick={onClose}>Cancel</button>
            <button 
              onClick={handleSelectMission}
              disabled={!selectedMission}
              className="confirm-btn"
            >
              Accept Mission
            </button>
          </div>
        </>
      )}
    </div>
  );
};
```

### Mission Tracking

```javascript
// In combatReducer.js or a dedicated missionTracker.js

const trackMissionProgress = (state, action) => {
  const secretMissions = state.gauntletState?.secretMissions || {};
  
  // Check each player's mission against combat events
  Object.entries(secretMissions).forEach(([characterId, mission]) => {
    if (mission.completed) return;
    
    const missionData = getMissionData(mission.missionId);
    
    // Check trigger conditions
    switch (missionData.trigger) {
      case 'kill_highest_cr':
        if (action.type === 'ENTITY_KILLED' && action.payload.killerId === characterId) {
          // Check if killed enemy was highest CR
          const killedEnemy = action.payload.enemy;
          const highestCR = Math.max(...state.turnOrder.filter(e => e.isEnemy).map(e => e.cr || 0));
          if (killedEnemy.cr >= highestCR) {
            completeMission(characterId, mission.missionId, mission.factionId);
          }
        }
        break;
        
      case 'first_damage':
        if (action.type === 'DAMAGE_DEALT' && action.payload.attackerId === characterId) {
          if (!state.combatStats?.firstDamageDealt) {
            completeMission(characterId, mission.missionId, mission.factionId);
          }
        }
        break;
        
      case 'showboat_count_3':
        const showboatCount = state.combatStats?.showboats?.[characterId] || 0;
        if (showboatCount >= 3) {
          completeMission(characterId, mission.missionId, mission.factionId);
        }
        break;
        
      // ... other trigger types
    }
  });
};

const completeMission = (characterId, missionId, factionId) => {
  const missionData = getMissionData(missionId);
  
  // Award rewards
  dispatch({
    type: 'COMPLETE_SECRET_MISSION',
    payload: {
      characterId,
      missionId,
      factionId,
      rewards: missionData.rewards
    }
  });
  
  // Show notification (only to that player)
  dispatch({
    type: 'SHOW_PLAYER_NOTIFICATION',
    payload: {
      characterId,
      type: 'mission_complete',
      title: `Mission Complete: ${missionData.name}`,
      rewards: missionData.rewards
    }
  });
};
```

---

*Last Updated: December 2025*
