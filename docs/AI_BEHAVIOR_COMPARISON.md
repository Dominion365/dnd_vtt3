# Enemy AI Behavior Comparison

## Overview
The game features three distinct enemy types, each with unique AI behaviors that create varied tactical challenges for players.

---

## Enemy Type Comparison Table

| Attribute | Soldier | Cyberdog | Punk |
|-----------|---------|----------|------|
| **AI Type** | `cautious_ranged` | `pack_hunter` | `aggressive_melee` |
| **Attack Range** | 3 tiles | 1 tile (melee) | 1 tile (melee) |
| **Health** | 10 HP | 8 HP | 6 HP |
| **Primary Trait** | Tactical positioning | Pack coordination | Relentless aggression |
| **Movement Style** | Calculated | Coordinated | Direct rush |
| **Risk Tolerance** | Low (cautious) | Medium (tactical) | High (reckless) |

---

## Detailed Behavioral Analysis

### 🎯 Soldier - Cautious Ranged (`cautious_ranged`)

**Philosophy:** "Fight smart, not hard"

**Behavior Pattern:**
- **Optimal Range:** Maintains 3 tiles distance from targets
- **Threat Response:** Retreats when players get within 2 tiles
- **Combat Style:** Prefers ranged attacks from safe positions
- **Movement:** Calculated positioning, avoids close combat
- **Special Ability:** Can perform "retreat and shoot" maneuvers

**Tactical Strengths:**
- Difficult to corner
- Consistent damage from range
- Good at kiting melee players
- Punishes overextension

**Weaknesses:**
- Lower aggression means slower kills
- Can be outmaneuvered by fast players
- Vulnerable if cornered with no retreat path

**Code Reference:** [`cautiousRangedBehavior()`](../src/systems/EnemyAI.js:83)

---

### 🐕 Cyberdog - Pack Hunter (`pack_hunter`)

**Philosophy:** "The pack is stronger together"

**Behavior Pattern:**
- **Pack Coordination:** Seeks allies within 3 tiles
- **Attack Style:** Bonus damage when attacking with allies nearby
- **Isolation Response:** Regroups with nearest ally when alone
- **Combat Style:** Melee attacks with tactical positioning
- **Movement:** Coordinates with pack, flanks when possible

**Tactical Strengths:**
- Devastating when fighting in pairs/groups
- Excellent at coordinated attacks
- High melee damage (2d12+2)
- Good agility and stealth for flanking

**Weaknesses:**
- Less effective when isolated
- Lower HP pool (8 HP)
- Will waste turns regrouping instead of attacking
- Vulnerable to area damage when grouped

**Special Mechanics:**
- **Pack Attack:** Extra damage when 1+ allies are near target
- **Regroup:** Moves toward allies when isolated
- **Pack Bonus:** Increased threat when multiple dogs present

**Code Reference:** [`packHunterBehavior()`](../src/systems/EnemyAI.js:243)

---

### ⚡ Punk - Aggressive Melee (`aggressive_melee`)

**Philosophy:** "Hit first, hit hard, don't stop"

**Behavior Pattern:**
- **Target Priority:** Always attacks nearest player
- **Movement:** Direct path to target, no hesitation
- **Combat Style:** Pure melee aggression
- **Risk Assessment:** None - charges regardless of danger
- **Positioning:** Gets as close as possible, then attacks

**Tactical Strengths:**
- Extremely fast engagement
- High agility (2d12+1) makes them hard to hit
- Low HP means less resource investment needed
- Stealth capabilities for surprise attacks
- Unpredictable due to reckless behavior

**Weaknesses:**
- Lowest HP (6 HP) - easy to eliminate
- No tactical retreat
- Easily kited by ranged attackers
- Predictable movement patterns
- No defensive capabilities

**Code Reference:** [`aggressiveMeleeBehavior()`](../src/systems/EnemyAI.js:63)

---

## Tactical Engagement Strategies

### VS Soldiers 🎯
**Player Strategy:**
- Close distance quickly to force retreat
- Use cover to approach
- Focus fire to eliminate before they reposition
- Flanking prevents optimal range positioning

### VS Cyberdogs 🐕
**Player Strategy:**
- Separate and isolate individual dogs
- Target wounded dogs first to break pack
- Use area denial to prevent regrouping
- Prioritize elimination when outnumbered

### VS Punks ⚡
**Player Strategy:**
- Kite and attack from range
- Use their predictability against them
- Set up defensive positions
- Easy cleanup targets when wounded
- Watch for stealth flanking

---

## Mixed Encounter Dynamics

### Soldier + Cyberdog Combo
**Synergy:** Soldiers provide ranged cover while Cyberdogs engage in melee
**Threat Level:** High - Forces players to split attention
**Counter:** Eliminate Soldiers first to remove ranged pressure

### Cyberdog + Punk Combo
**Synergy:** Coordinated melee rush overwhelms defensive positions
**Threat Level:** Extreme at close range
**Counter:** Maintain distance and use area damage

### Soldier + Punk Combo
**Synergy:** Punks force engagement while Soldiers punish from range
**Threat Level:** Medium-High - Tactical pressure from both ranges
**Counter:** Focus Soldiers first, kite Punks

### All Three Types
**Synergy:** Complete tactical coverage - ranged, coordinated melee, and aggressive rushers
**Threat Level:** Maximum
**Counter:** Priority targets, area control, tactical positioning

---

## AI Decision Making Process

All enemy AI follows this general flow:

1. **Assess Situation**
   - Find nearest player
   - Calculate distances
   - Check ally positions
   - Evaluate health status

2. **Choose Behavior**
   - Soldiers: Calculate optimal range and safety
   - Cyberdogs: Check pack status and coordinate
   - Punks: Identify shortest path to target

3. **Execute Action**
   - Move toward/away from target
   - Attack when in range
   - Special actions (regroup, retreat, pack attack)

4. **Return Control**
   - End turn
   - Update game state
   - Wait for next turn

---

## Future AI Enhancements

Potential additions for each enemy type:

**Soldiers:**
- Cover seeking behavior
- Suppressive fire mechanics
- Leader/Commander variants

**Cyberdogs:**
- Alpha dog leadership buffs
- Howl/alert mechanics
- Tracking wounded targets

**Punks:**
- Berserker rage at low HP
- Reckless charge attacks
- Kamikaze explosive variants

---

## Implementation Files

- **Core AI Logic:** [`src/systems/EnemyAI.js`](../src/systems/EnemyAI.js)
- **Game Integration:** [`src/systems/AIController.js`](../src/systems/AIController.js)
- **Enemy Configuration:** [`src/config/characters.js`](../src/config/characters.js)

---

*Last Updated: 2025-10-10*