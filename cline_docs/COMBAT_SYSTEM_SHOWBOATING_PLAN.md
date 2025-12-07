# Combat System, Action Rules & Showboating Implementation Plan

## Overview

This document outlines the comprehensive combat system for the Gauntlet Mode, including turn flow, action resolution rules, opposing checks, the Showboating mechanic, and the Crowd Favor system.

---

## 1. Turn Flow After Initiative

### 1.1 Initiative Resolution Sequence

After initiative rolls are completed (`InitiativeRollOverlay.jsx` → `InitiativeResultsOverlay.jsx`):

1. **Turn Order Established** - `SET_TURN_ORDER` action fired with sorted combatants
2. **Combat State Active** - `combatState: 'active'`
3. **First Turn Begins** - `SET_CURRENT_TURN` with `turnIndex: 0`

### 1.2 Monster Turn Flow

When `currentTurnIndex` points to a monster (`isPlayer: false`):

```
┌─────────────────────────────────────────────────────────────────┐
│  MONSTER TURN START                                              │
├─────────────────────────────────────────────────────────────────┤
│  1. Show Turn Notification Panel (both orientations)             │
│  2. Highlight monster token with glow effect                     │
│  3. AI System calculates action via EnemyAI.decideMoveAndAttack()│
│  4. Execute movement (animated pathfinding)                      │
│  5. Execute action (attack, ability, etc.)                       │
│  6. Display dice rolls in center screen                          │
│  7. Log action to combat chat                                    │
│  8. Auto-advance turn after 2-3 second delay                     │
└─────────────────────────────────────────────────────────────────┘
```

**AI Behavior Types (from EnemyAI.js):**
| Behavior | Description |
|----------|-------------|
| `aggressive_melee` | Move directly to target, attack when in range |
| `cautious_ranged` | Maintain optimal range, retreat if threatened |
| `flanker` | Seek flanking positions for advantage |
| `berserker` | Berserk attack mode when below 30% HP |
| `pack_hunter` | Coordinate with allies, pack tactics |
| `defensive` | Hold position, retreat when wounded |

### 1.3 Player Turn Flow

When `currentTurnIndex` points to a player (`isPlayer: true`):

```
┌─────────────────────────────────────────────────────────────────┐
│  PLAYER TURN START                                               │
├─────────────────────────────────────────────────────────────────┤
│  1. Show Turn Notification Panel ("YOUR TURN")                   │
│  2. HUD glows with turn indicator animation                      │
│  3. Auto-select player's token on map                            │
│  4. Action Economy Tracker resets (Action, Bonus, Reaction, Move)│
│  5. Player has full control:                                     │
│     - Move token (drag or click destination)                     │
│     - Use Actions tab for attacks/abilities                      │
│     - Use Spells tab for spellcasting                            │
│     - Use Showboat action (Gauntlet mode only)                   │
│  6. Player clicks "End Turn" button when finished                │
└─────────────────────────────────────────────────────────────────┘
```

**Player Turn State:**
```javascript
// Reset on turn start
{
  actionUsed: false,
  bonusActionUsed: false,
  reactionUsed: false,  // Resets at START of player's turn, not end
  movementUsed: 0,
  movementMax: character.speed || 30
}
```

---

## 2. Action Rules & Resolution

### 2.1 Standard Actions (Cost: 1 Action)

| Action | Resolution | Effect |
|--------|------------|--------|
| **Attack** | Attack roll (1d20 + ATK bonus) vs target AC | On hit: roll damage dice + modifiers |
| **Cast Spell** | Varies by spell (attack roll or save DC) | Per spell description |
| **Dash** | Automatic success | Double movement this turn |
| **Dodge** | Automatic success | Attacks against you have disadvantage until next turn; DEX saves have advantage |
| **Help** | Automatic success (within 5ft) | Ally gains advantage on next attack vs target OR next ability check |
| **Hide** | Stealth check (1d20 + Stealth) vs enemy passive Perception | Success: Hidden condition |
| **Ready** | Declare trigger & action | Reaction to execute when triggered |
| **Use Object** | Automatic (usually) or skill check | Interact with environment/item |
| **Disengage** | Automatic success | Movement doesn't provoke opportunity attacks |
| **Grapple** | Athletics check vs target's Athletics/Acrobatics (contested) | Success: Target grappled |
| **Shove** | Athletics check vs target's Athletics/Acrobatics (contested) | Success: Prone or pushed 5ft |

### 2.2 Bonus Actions

| Action | Source | Resolution |
|--------|--------|------------|
| **Off-hand Attack** | Two-Weapon Fighting | Attack roll, no ability mod to damage (unless negative) |
| **Second Wind** | Fighter | Heal 1d10 + Fighter level |
| **Cunning Action** | Rogue | Dash, Disengage, or Hide as bonus action |
| **Rage** | Barbarian | Activate rage (advantage on STR checks, resistance to physical damage) |
| **Wild Shape** (Moon) | Moon Druid | Transform into beast |
| **Quickened Spell** | Sorcerer (Metamagic) | Cast spell as bonus action |
| **Flurry of Blows** | Monk | 2 unarmed strikes (costs 1 Ki) |
| **Healing Word** | Cleric/Bard/Druid | 1d4 + spellcasting mod healing at range |
| **Spiritual Weapon** | Cleric | Summon/attack with weapon |
| **🎭 Showboat** | Gauntlet Mode | Attempt to rouse the crowd (see Section 4) |

### 2.3 Reactions

| Reaction | Trigger | Resolution |
|----------|---------|------------|
| **Opportunity Attack** | Enemy leaves your reach without Disengaging | One melee attack |
| **Shield (spell)** | You are hit by attack or targeted by Magic Missile | +5 AC until start of next turn |
| **Counterspell** | Creature within 60ft casts a spell | Contested check if spell level higher |
| **Uncanny Dodge** | Attacker you can see hits you | Halve the damage |
| **Hellish Rebuke** | You are damaged | 2d10 fire damage (DEX save for half) |
| **Sentinel** | Enemy within 5ft attacks ally (not you) | Melee attack against them |

### 2.4 Free Actions & Object Interaction

Each turn, characters get ONE free object interaction:
- Draw/sheathe a weapon
- Open a door
- Pick up a dropped item
- Drink a potion (contested - some DMs rule this as bonus action)

Additional object interactions require the Use Object action.

---

## 3. Opposing Checks & Contest Resolution

### 3.1 Attack Resolution

```
┌────────────────────────────────────────────────────────────────┐
│  ATTACK RESOLUTION FLOW                                         │
├────────────────────────────────────────────────────────────────┤
│  1. Roll 1d20                                                   │
│  2. Add Attack Bonus (Ability Mod + Proficiency + Magic/Other)  │
│  3. Compare to Target's AC                                      │
│     - If roll = 20: CRITICAL HIT (double damage dice)           │
│     - If roll = 1: CRITICAL MISS (auto-fail)                    │
│     - If total >= AC: HIT                                       │
│     - If total < AC: MISS                                       │
│  4. On Hit: Roll damage dice + modifiers                        │
│  5. Apply damage to target HP                                   │
└────────────────────────────────────────────────────────────────┘
```

**Advantage/Disadvantage:**
- **Advantage:** Roll 2d20, take higher
- **Disadvantage:** Roll 2d20, take lower
- Multiple sources don't stack - they cancel out

### 3.2 Saving Throws

```
Saving Throw = 1d20 + Ability Modifier + Proficiency (if proficient)

Compare to Spell/Effect DC
- Success: Reduced/negated effect (per spell description)
- Failure: Full effect applied
```

### 3.3 Contested Checks (Skill Contests)

Used for Grapple, Shove, certain spells, and opposed skill checks:

```
┌────────────────────────────────────────────────────────────────┐
│  CONTESTED CHECK FLOW                                           │
├────────────────────────────────────────────────────────────────┤
│  1. INITIATOR rolls: 1d20 + relevant skill modifier             │
│  2. DEFENDER rolls: 1d20 + relevant skill modifier              │
│     (Defender often has choice of skill, e.g., Athletics OR     │
│      Acrobatics for escaping grapple)                           │
│  3. Higher total wins                                           │
│  4. Ties go to the defender (status quo maintained)             │
└────────────────────────────────────────────────────────────────┘
```

**Common Contested Checks:**
| Contest | Initiator Skill | Defender Skill |
|---------|-----------------|----------------|
| Grapple | Athletics | Athletics OR Acrobatics |
| Shove | Athletics | Athletics OR Acrobatics |
| Hide vs Search | Stealth | Perception |
| Deception vs Insight | Deception | Insight |
| Intimidation | Intimidation | Wisdom save or Insight |

### 3.4 Passive Checks

Used when no active roll is made:
```
Passive Score = 10 + Skill Modifier + Special Bonuses
```

Common uses:
- **Passive Perception:** Detecting hidden creatures/traps
- **Passive Insight:** Noticing lies without actively checking
- **Passive Investigation:** Spotting secret doors

---

## 4. Showboating System (Gauntlet Exclusive)

### 4.1 Overview

Showboating allows players to use their **Action** or **Bonus Action** to engage the crowd. This presents a risk/reward system where players sacrifice combat efficiency for potential Crowd Favor gains.

### 4.2 UI Implementation

**Showboat Popup Location:**
- Appears at the **top center** of the player's HUD (rotated 180° for tabletop viewing)
- Triggered by clicking "Showboat" in the Actions tab

**Popup Design:**
```
┌─────────────────────────────────────────────────────────────────┐
│  🎭 SHOWBOAT FOR THE CROWD                                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Choose your performance:                                       │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 💪 Flex your muscles and roar at the crowd               │   │
│  │ "Show them what a true warrior looks like!"              │   │
│  │ [Risk: Medium]  [Potential: +5-15 Favor]                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 🎭 Bow dramatically to the noble boxes                   │   │
│  │ "Perhaps the highborn will notice your grace..."         │   │
│  │ [Risk: Low]  [Potential: +2-8 Favor]                     │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 🔥 Taunt your enemies with a cutting remark              │   │
│  │ "Insult their honor before the arena!"                   │   │
│  │ [Risk: High]  [Potential: +10-25 Favor OR -10 Favor]     │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  [Cancel]                                                       │
└─────────────────────────────────────────────────────────────────┘
```

### 4.3 Showboating Actions Database

**Key Design Principle:** The skill check required is NOT shown to the player. This prevents players from always picking the option that matches their best skill.

#### Universal Showboating Options (Always Available)

| ID | Name | Description | Hidden Check | DC | Success | Failure |
|----|------|-------------|--------------|-----|---------|---------|
| `flex` | Flex & Roar | Show off physical prowess | STR or Athletics | 12 | +8 Favor | -2 Favor |
| `bow` | Dramatic Bow | Elegant gesture to nobility | CHA or Performance | 10 | +5 Favor | +0 Favor |
| `taunt` | Cutting Taunt | Mock your enemies | CHA or Intimidation | 15 | +15 Favor | -8 Favor |
| `weapon_flourish` | Weapon Flourish | Spin weapon impressively | DEX or Acrobatics | 13 | +10 Favor | -3 Favor |
| `prayer` | Invoke the Gods | Dramatic prayer/blessing | WIS or Religion | 11 | +7 Favor | +2 Favor |
| `bloodlust` | Bloodthirsty Cry | Savage roar for the pit fighters | CON or Intimidation | 14 | +12 Favor | -5 Favor |
| `dance` | Victory Dance | Celebratory movements | DEX or Performance | 12 | +8 Favor | -4 Favor |
| `boast` | Bold Boast | Proclaim your superiority | CHA or Persuasion | 13 | +10 Favor | -5 Favor |

#### Contextual Showboating Options (Based on Combat Events)

These options appear based on what has happened in the current combat:

| Trigger | ID | Name | Description | Hidden Check | DC | Success | Failure |
|---------|-----|------|-------------|--------------|-----|---------|---------|
| **You just killed an enemy** | `execution_pose` | Execution Pose | Stand triumphantly over the fallen | STR or Performance | 10 | +15 Favor | +5 Favor |
| **You just got a critical hit** | `celebrate_crit` | Celebrate the Strike | Revel in your perfect blow | CHA or Performance | 8 | +12 Favor | +3 Favor |
| **You're below 25% HP** | `defiant_stand` | Defiant Stand | Show no fear despite wounds | CON or Intimidation | 15 | +20 Favor | -5 Favor |
| **Ally just fell (0 HP)** | `avenger_cry` | Avenger's Cry | Vow vengeance dramatically | CHA or Intimidation | 12 | +10 Favor | +0 Favor |
| **You just healed an ally** | `merciful_gesture` | Merciful Gesture | Show compassion in the arena | WIS or Medicine | 11 | +8 Favor | +2 Favor |
| **You just cast a spell** | `arcane_display` | Arcane Display | Let residual magic dance around you | INT or Arcana | 13 | +12 Favor | -3 Favor |
| **3+ enemies remain** | `odds_defiance` | Defy the Odds | Challenge all remaining foes | CHA or Performance | 14 | +15 Favor | -8 Favor |
| **Last enemy alive** | `final_prey` | Stalk the Prey | Circle the last enemy menacingly | DEX or Intimidation | 10 | +10 Favor | +2 Favor |

#### Class-Specific Showboating Options

| Class | ID | Name | Description | Hidden Check | DC | Success | Failure |
|-------|-----|------|-------------|--------------|-----|---------|---------|
| Barbarian | `primal_roar` | Primal Roar | Unleash bestial fury | CON or Intimidation | 11 | +12 Favor | +0 Favor |
| Bard | `quick_verse` | Quick Verse | Compose a rhyme about the battle | CHA or Performance | 10 | +15 Favor | -2 Favor |
| Cleric | `divine_blessing` | Divine Blessing | Bless the crowd in your god's name | WIS or Religion | 12 | +10 Favor | +3 Favor |
| Fighter | `combat_stance` | Perfect Stance | Demonstrate martial mastery | STR or Athletics | 11 | +10 Favor | +2 Favor |
| Monk | `meditative_calm` | Meditative Calm | Show inner peace amid chaos | WIS or Insight | 13 | +12 Favor | +0 Favor |
| Paladin | `oath_proclamation` | Oath Proclamation | Declare your sacred purpose | CHA or Persuasion | 12 | +12 Favor | +2 Favor |
| Ranger | `hunter_focus` | Hunter's Focus | Lock eyes with prey, showing mastery | WIS or Survival | 12 | +8 Favor | +2 Favor |
| Rogue | `coin_trick` | Coin Trick | Flash a stolen trophy | DEX or Sleight of Hand | 10 | +10 Favor | -5 Favor |
| Sorcerer | `wild_magic_tease` | Wild Magic Tease | Let magic crackle visibly | CHA or Arcana | 14 | +18 Favor | -10 Favor |
| Warlock | `patron_invocation` | Patron Invocation | Channel your patron briefly | CHA or Intimidation | 13 | +15 Favor | -5 Favor |
| Wizard | `scholarly_disdain` | Scholarly Disdain | Intellectually belittle foes | INT or History | 14 | +12 Favor | -3 Favor |
| Druid | `nature_communion` | Nature Communion | Commune with arena elements | WIS or Nature | 11 | +10 Favor | +0 Favor |

### 4.4 Resolution Flow

```javascript
// Showboating Resolution
function resolveShowboat(character, showboatOption, rollResult) {
  const { dc, successFavor, failFavor, hiddenCheck } = showboatOption;
  
  // Get appropriate modifier (player doesn't know which)
  const modifier = getModifierForCheck(character, hiddenCheck);
  
  const total = rollResult + modifier;
  const success = total >= dc;
  
  // Calculate favor change with some randomness
  let favorChange;
  if (success) {
    // Success range: successFavor * 0.8 to successFavor * 1.2
    favorChange = Math.floor(successFavor * (0.8 + Math.random() * 0.4));
  } else {
    // Failure is more consistent
    favorChange = failFavor;
  }
  
  // Natural 20 doubles success favor
  if (rollResult === 20) favorChange = Math.floor(favorChange * 2);
  
  // Natural 1 doubles failure penalty
  if (rollResult === 1 && favorChange < 0) favorChange = Math.floor(favorChange * 2);
  
  return {
    success,
    favorChange,
    roll: rollResult,
    total,
    dc,
    revealedCheck: hiddenCheck // Revealed AFTER the roll
  };
}
```

### 4.5 UI Feedback

**Success Animation:**
- Crowd cheers SFX
- Green "+X Favor" floating text
- Crowd Favor bar pulses green
- Optional: Audience throws flowers/coins animation

**Failure Animation:**
- Crowd boos SFX  
- Red "-X Favor" floating text (or dim "No Change")
- Crowd Favor bar pulses red (if negative)
- Optional: Tomatoes thrown animation

---

## 5. Crowd Favor System

### 5.1 Crowd Favor Value Range

- **Minimum:** 0
- **Maximum:** 100
- **Starting Value:** Calculated at combat start (see 5.2)

### 5.2 Starting Crowd Favor Calculation

At the beginning of each combat, calculate starting favor:

```javascript
function calculateStartingFavor(character, gauntletState) {
  let baseFavor = 25; // Default starting point
  
  // === Equipment Bonuses ===
  const equipment = character.equipment || {};
  
  // Check for "Crowd Pleaser" trait on weapons/armor
  if (equipment.mainHand?.crowdFavorBonus) {
    baseFavor += equipment.mainHand.crowdFavorBonus;
  }
  if (equipment.armor?.crowdFavorBonus) {
    baseFavor += equipment.armor.crowdFavorBonus;
  }
  // Flashy equipment (gold/silver) gives +2-5
  if (hasFlashyEquipment(equipment)) {
    baseFavor += 3;
  }
  
  // === Previous Wave Performance ===
  const lastWaveStats = gauntletState.lastWaveStats?.[character.id];
  if (lastWaveStats) {
    // Bonus for kills
    baseFavor += lastWaveStats.kills * 2;
    // Bonus for dramatic moments
    baseFavor += lastWaveStats.criticalHits * 3;
    // Penalty for going down
    baseFavor -= lastWaveStats.timesDown * 5;
  }
  
  // === Faction Standing ===
  const standings = gauntletState.factionStandings || {};
  let highestStanding = 0;
  Object.values(standings).forEach(standing => {
    if (standing > highestStanding) highestStanding = standing;
  });
  // High favor with any faction gives starting bonus
  if (highestStanding >= 50) baseFavor += 10;
  else if (highestStanding >= 25) baseFavor += 5;
  
  // === Rest Phase Events ===
  const restEvents = gauntletState.restEvents?.[character.id] || [];
  restEvents.forEach(event => {
    switch(event.type) {
      case 'crowd_interaction':
        baseFavor += 5; // Met fans
        break;
      case 'publicity_stunt':
        baseFavor += 8; // Staged event
        break;
      case 'scandal':
        baseFavor -= 10; // Bad press
        break;
      case 'mysterious_reputation':
        baseFavor += 3; // Intrigue
        break;
    }
  });
  
  // === Character Traits ===
  // Certain backgrounds/feats
  if (character.background === 'Entertainer') baseFavor += 5;
  if (character.background === 'Gladiator') baseFavor += 8;
  if (character.background === 'Criminal') baseFavor -= 3; // Seen as dishonorable
  if (character.background === 'Noble') baseFavor += 3; // Has fans in high places
  
  // Clamp to valid range
  return Math.max(0, Math.min(100, baseFavor));
}
```

### 5.3 Crowd Favor Text Descriptors

| Range | Descriptor | Visual |
|-------|------------|--------|
| 0-10 | "Reviled" | 😡 Deep Red |
| 11-25 | "Disliked" | 😠 Red |
| 26-40 | "Ignored" | 😐 Gray |
| 41-55 | "Noticed" | 🙂 Yellow |
| 56-70 | "Popular" | 😊 Light Green |
| 71-85 | "Beloved" | 🌟 Green |
| 86-100 | "Legendary" | ⭐ Gold with glow |

### 5.4 Crowd Favor Effects

| Threshold | Effect |
|-----------|--------|
| **0-10 (Reviled)** | Crowd throws debris: -1 HP at random intervals; Sponsors won't deal with you |
| **11-25 (Disliked)** | No benefits or penalties |
| **26-40 (Ignored)** | Shop prices normal |
| **41-55 (Noticed)** | 5% shop discount |
| **56-70 (Popular)** | 10% shop discount; Chance of free potion between waves |
| **71-85 (Beloved)** | 15% shop discount; Healing boon at wave end (+5 HP) |
| **86-100 (Legendary)** | 20% shop discount; Full heal at wave end; Exclusive legendary items in shop |

### 5.5 Combat Events Affecting Crowd Favor

| Event | Favor Change | Cooldown |
|-------|--------------|----------|
| Kill an enemy | +3 | None |
| Critical hit | +5 | None |
| Critical miss | -2 | None |
| Get dropped to 0 HP | -8 | Per occurrence |
| Revive ally | +5 | None |
| Kill enemy with overkill damage (>50% HP) | +8 | None |
| Kill steal (last hit on ally's target) | +2 (you) / -1 (ally) | None |
| Successfully Showboat | +Variable | Action cost |
| End combat quickly (<3 rounds) | +10 | Per combat |
| Long combat (>10 rounds) | -5 | Per combat |
| Friendly fire (hit ally) | -10 | Per occurrence |
| Use environment creatively | +5 | Once per combat |

---

## 6. Implementation Files

### New Files to Create

| File | Purpose |
|------|---------|
| `src/systems/ShowboatSystem.js` | Showboat options database and resolution logic |
| `src/components/GauntletHUD/panels/ShowboatPanel.jsx` | Showboat selection popup UI |
| `src/components/GauntletHUD/panels/ShowboatPanel.css` | Styling for showboat panel |
| `src/utils/crowdFavorCalculation.js` | Starting favor and event calculations |

### Files to Modify

| File | Changes |
|------|---------|
| `src/context/GameContext/reducers/combatReducer.js` | Add `UPDATE_CROWD_FAVOR`, showboat actions |
| `src/context/GameContext/gameState.js` | Add `crowdFavor` state per character |
| `src/components/GauntletHUD/GauntletPlayerHUD.jsx` | Integrate ShowboatPanel, favor display |
| `src/systems/EnemyAI.js` | Hook into turn system for automatic execution |
| `src/components/Gauntlet/TutorialFightManager.jsx` | Turn flow orchestration |

---

## 7. State Schema Updates

```javascript
// Add to gameState.js
{
  // Per-character crowd favor
  crowdFavor: {
    'char-uuid-1': {
      current: 35,
      starting: 25,
      history: [
        { round: 1, change: +8, reason: 'Kill' },
        { round: 2, change: +5, reason: 'Showboat Success' }
      ]
    }
  },
  
  // Action economy per turn
  turnState: {
    characterId: 'char-uuid-1',
    actionUsed: false,
    bonusActionUsed: false,
    reactionUsed: false,
    movementUsed: 0,
    movementMax: 30,
    freeObjectInteraction: false
  },
  
  // Showboat system
  showboatState: {
    panelOpen: false,
    selectedOption: null,
    availableOptions: [], // Calculated based on context
    lastShowboatRound: -1 // Prevent spam
  }
}
```

---

## 8. Testing Checklist

- [ ] Monster AI executes automatically on their turn
- [ ] Player turn activates their token and enables controls
- [ ] Action Economy Tracker updates correctly
- [ ] All standard actions resolve with correct dice/checks
- [ ] Grapple/Shove contested checks work correctly
- [ ] Showboat popup appears with correct options
- [ ] Context-aware showboat options appear based on combat events
- [ ] Showboat rolls use hidden skill (not revealed until after)
- [ ] Crowd Favor updates correctly from showboat results
- [ ] Crowd Favor text descriptor updates dynamically
- [ ] Starting Crowd Favor calculates correctly from equipment/events
- [ ] Crowd Favor effects apply at correct thresholds
- [ ] Combat events (kills, crits, etc.) affect Crowd Favor
- [ ] Turn advancement works correctly for mixed player/monster turns

---

## 9. Future Enhancements

1. **Combo Showboats** - Multiple players showboat in sequence for multiplied favor
2. **Crowd Requests** - Random requests from the crowd for bonus favor
3. **Sponsor Interruptions** - Factions may request specific showboat styles
4. **Rival Showdown** - Challenge enemy to showboat contest
5. **Equipment Unlocks** - Certain gear only available at high favor thresholds
6. **Crowd Abilities** - At max favor, crowd throws healing items or buffs
