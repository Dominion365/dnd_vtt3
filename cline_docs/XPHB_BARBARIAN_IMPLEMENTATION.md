# XPHB Barbarian Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. All features must work during combat with proper action economy.

## Base Class Features (All Levels)

### Level 1: Rage (Bonus Action)
- **Uses** by level:
  | Level | Uses |
  |-------|------|
  | 1-2   | 2    |
  | 3-5   | 3    |
  | 6-11  | 4    |
  | 12-16 | 5    |
  | 17-20 | 6    |
- Reset: 1/Short Rest, all/Long Rest
- **While Raging** (no Heavy armor):
  - Resistance: Bludgeoning, Piercing, Slashing
  - **Rage Damage** (+ to STR weapon/Unarmed damage):
    | Level | Bonus |
    |-------|-------|
  | 1-8   | +2    |
  | 9-15  | +3    |
  | 16+   | +4    |
  - Advantage STR checks/saves
  - No Concentration/spells
- **Duration**: Until end next turn. Extend by attack/save/Bonus Action. Max 10 min.
- **Popup**: Rage toggle button in HUD.

### Level 1: Unarmored Defense
**AC = 10 + DEX + CON** (no armor, Shield OK).

### Level 1: Weapon Mastery
2 Simple/Martial Melee weapons. Change 1/LR. Increases with level.

### Level 2: Danger Sense
Advantage DEX saves (no Incapacitated).

### Level 2: Reckless Attack
First attack/turn: Adv STR attacks, enemies Adv vs you until next turn.

### Level 3: Barbarian Subclass
**Popup**: ClassFeatureChoicePopup at level 3 (4 options).

### Level 3: Primal Knowledge
+1 skill prof. Rage: STR checks for Acrobatics/Intimidation/Perception/Stealth/Survival.

### Level 4/8/12/16: ASI/Feat

### Level 5: Extra Attack

### Level 5: Fast Movement
+10ft speed (no Heavy armor).

### Level 7: Feral Instinct
Advantage Initiative.

### Level 7: Instinctive Pounce
Rage Bonus: Move half speed.

### Level 9: Brutal Strike (w/ Reckless, forgo Adv 1 attack)
Extra 1d10 same damage + effect:
- **Forceful Blow**: Push 15ft, move half speed to target (no OA)
- **Hamstring Blow**: -15ft speed (1 turn, most recent)

**Level 13 Improved**: + Staggering (Disadv save, no OA), Sundering (+5 next attack vs target)

**Level 17**: 2d10, 2 effects.

### Level 11: Relentless Rage
0 HP (Rage): DC10+5×uses CON or HP=2×level. DC resets SR/LR.

### Level 15: Persistent Rage
Initiative: Regain all Rage uses (1/LR). Lasts 10 min auto (ends Unconscious/Heavy).

### Level 18: Indomitable Might
STR check/save < STR score → use score.

### Level 19: Epic Boon

### Level 20: Primal Champion
STR/CON +4 (max 25).

## Subclasses (Level 3 Popup Choice)

### Path of the Berserker
- **3**: Frenzy (Rage Bonus: Dash as Bonus)
- **6**: Mindless Rage (immune Charm/Frightened)
- **10**: Retaliation (Reaction melee on damage)
- **14**: Intimidating Presence (Bonus: Frightened 1 min, CHA save)

### Path of the Wild Heart
- **3**: Choose animal aspect (Bear/ Eagle/Elk/ Tiger/ Wolf). Bonus damage/resistances.
- **6**: Aspect of the Wilds (change 1/LR)
- **10**: Nature Speaker (Speak w/ beasts/plants)
- **14**: Power of the Wilds (summon spirit)

### Path of the World Tree
- **3**: World Tree (Bonus Action: teleport branches, effects)
- **6**: Branches (teleport range/effects)
- **10**: Battering Roots (STR save or prone/restrained)
- **14**: Travel Along the Tree (plane travel)

### Path of the Zealot
- **3**: Divine Fury (extra Necrotic/Radiant on first hit/turn)
- **6**: Fanatical Focus (Adv 1 failed save/turn)
- **10**: Zealous Presence (Bonus: Frightened/Charmed immune 1 min)
- **14**: Rage of the Gods (Reaction: Thunder/Radiant damage AoE)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Rage | Bonus | Not raging, no Heavy |
| Reckless Attack | Free | First attack/turn |
| Brutal Strike | Free | Reckless hit |
| Frenzy (Berserker) | Bonus | Raging |

## Player Input Popups
1. **Level 3**: Subclass choice (4 options)
2. **Rage**: Confirm toggle
3. **Brutal Strike**: Effect choice popup on hit
4. **Wild Heart**: Aspect change (LR)

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Rage Button 🔥

**Location**: BarbarianResourceDisplay compact view  
**Action**: `RAGE_START` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `rageFeature.uses.current >= 1` and `!character.conditions.includes('raging')` |
| 2. Resource Cost | Decrements `rageFeature.uses.current` by 1 |
| 3. Conditions Added | Adds `'raging'` to character's conditions array |
| 4. Damage Bonus | Sets `rageState.damageBonus` based on level (2/3/4) |
| 5. Duration Tracking | Sets `rageState.roundsRemaining = 10` (1 minute) |
| 6. Level 7+ (Instinctive Pounce) | Grants `turnState.instinctivePounceRemaining = baseSpeed / 2` |
| 7. World Tree Subclass | Grants `level` temp HP |
| 8. Popup | Shows "RAGE! +X damage, resistance to BPS!" |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: Enemies prioritize other targets if Barbarian has resistance to their damage type

---

### End Rage Button ⏹️

**Location**: BarbarianResourceDisplay (when raging)  
**Action**: `RAGE_END` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Immediately removes rage |
| 2. Conditions Removed | Removes `'raging'` from conditions |
| 3. State Reset | Clears `rageState` object |
| 4. World Tree | Opens popup to grant temp HP to ally equal to level |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: Enemies recognize loss of resistances, may re-target Barbarian

---

### Reckless Attack Button ⚔️

**Location**: BarbarianResourceDisplay compact view  
**Action**: `RECKLESS_ATTACK` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Available on first attack of turn |
| 2. Conditions Added | Adds `'reckless'` to character conditions |
| 3. Attack Modifier | All STR attacks this turn have **Advantage** |
| 4. Enemy Bonus | All enemies have **Advantage** on attacks vs Barbarian until next turn |
| 5. Duration | Condition tracked with `appliedRound`, expires start of next turn |

**Dice Rolled**: None (affects attack rolls - roll 2d20 take highest)  
**Enemy Save**: None  
**AI Reaction**: 
- `NewAIController.js` checks `target.conditions.includes('reckless')`
- AI prioritizes attacking reckless characters (free advantage)
- AI may use limited abilities against reckless targets

---

### Brutal Strike (Level 9+) 💀

**Location**: Popup on Reckless Attack hit  
**Action**: `BRUTAL_STRIKE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | On hit while Reckless Attack active |
| 2. Choice Popup | Shows available effects (Forceful/Hamstring/Staggering/Sundering) |
| 3. Forgo Advantage | Attack that triggered loses advantage benefit |
| 4. Damage Roll | Rolls `1d10` (or `2d10` at level 17+) |
| 5. Apply Effect | Based on selection (see below) |

**Dice Rolled**: 1d10 or 2d10 (same damage type as weapon)

**Effect Details**:
| Effect | What It Does | Enemy Interaction |
|--------|--------------|-------------------|
| Forceful Blow | Push target 15ft + Barbarian can follow | No save |
| Hamstring Blow | -15ft speed for 1 round | No save |
| Staggering Blow (13+) | Target has disadvantage on saves, no reactions | No save |
| Sundering Blow (13+) | +5 to Barbarian's next attack vs target | No save |

**AI Reaction**: 
- Hamstrung enemies may switch to ranged attacks
- Staggered enemies are priority targets for spell saves

---

### Relentless Rage (Level 11+) 🔥

**Location**: Auto-triggers when HP drops to 0 while raging  
**Action**: `RELENTLESS_RAGE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Character HP would drop to 0 while `raging` |
| 2. Calculate DC | `DC = 10 + (5 × previous uses this combat)` |
| 3. CON Save Roll | Rolls `1d20 + CON mod + proficiency bonus` |
| 4. On Success | HP set to `level × 2` instead of 0 |
| 5. On Failure | Barbarian falls unconscious |
| 6. DC Escalation | Each use increases DC by 5 |

**Dice Rolled**: 1d20 (CON saving throw)  
**Save DC**: 10 / 15 / 20 / 25 / 30 (escalating)  
**AI Reaction**: AI tracks relentless rage uses, may try to burst down before save

---

### Intimidating Presence (Berserker 14) 😨

**Location**: Berserker subclass section  
**Action**: `INTIMIDATING_PRESENCE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Select one creature within 30ft that can see/hear |
| 2. Action Cost | Uses **Bonus Action** |
| 3. Calculate DC | `DC = 8 + proficiency + max(STR mod, CON mod)` |
| 4. Target Save | Target rolls `1d20 + WIS modifier` |
| 5. On Failed Save | Target gains `'frightened'` condition (1 minute) |
| 6. On Success | No effect, target immune for 24 hours |

**Dice Rolled**: None (enemy rolls 1d20 WIS save)  
**Enemy Save**: WIS save vs DC 8 + prof + max(STR, CON)  
**AI Reaction**:
- Frightened enemies cannot willingly move closer to Barbarian
- AI pathfinding avoids moving toward frightener
- Frightened creatures have disadvantage on attacks/checks while in sight

---

### Zealous Presence (Zealot 10) ✨🙏

**Location**: Zealot subclass section  
**Action**: `ZEALOUS_PRESENCE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Uses **Bonus Action** |
| 2. Resource Cost | 1 use (recharges Long Rest) |
| 3. Area | All allies within 60ft |
| 4. Effect | Allies have Advantage on attack rolls and saving throws |
| 5. Duration | Until start of Barbarian's next turn |

**Dice Rolled**: None (affects ally rolls)  
**Enemy Save**: None  
**AI Reaction**: AI is unaware of buff, normal targeting

---

## AI Implementation Details

`NewAIController.js` handles the following Barbarian-related logic:

```js
// Condition checks
if (target.conditions?.includes('reckless')) {
  // +2 priority score - free advantage attacks
  targetPriority += 2;
}

if (target.conditions?.includes('raging')) {
  // Check if our damage types are BPS
  if (['bludgeoning', 'piercing', 'slashing'].includes(damageType)) {
    // -1 priority - damage will be halved
    targetPriority -= 1;
  }
}

if (enemy.conditions?.includes('frightened')) {
  // Cannot move toward frightener
  const frightenerId = enemy.conditionSources?.frightened?.frightenerId;
  pathfinding.avoidEntity(frightenerId);
}
```

## Data Structure
```js
features: [{
  name: 'Rage',
  id: 'rage',
  uses: { max: levelBased, current: max, reset: 'shortRest' },
}],
rageState: {
  active: true,
  damageBonus: 2-4,
  roundsRemaining: 10,
  relentlessRageUses: 0,
  startRound: 1
},
conditions: ['raging', 'reckless'],
conditionSources: {
  reckless: { source: 'Reckless Attack', duration: 1, appliedRound: 1, enemiesHaveAdvantage: true }
}
```

---
Next: Cleric MD.
