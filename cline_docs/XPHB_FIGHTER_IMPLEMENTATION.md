# XPHB Fighter Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Focus on Action Surge, Second Wind, multiple attacks.

## Base Class Features (All Levels)

### Level 1: Fighting Style (Feat choice popup)
Choose Fighting Style feat. Replace on level up.

### Level 1: Second Wind (Bonus Action)
Regain 1d10 + level HP. Uses:
| Level | Uses |
|-------|------|
| 1     | 2    |
| 9+    | 3    |
Reset 1/SR all/LR.

**Level 5 Tactical Shift**: + half speed no OA.

**Level 2 Tactical Mind**: Failed ability check → Second Wind adds 1d10 (no HP).

### Level 1: Weapon Mastery
3 Simple/Martial weapons. Change 1/LR. Increases with level.

### Level 2: Action Surge (1/SR/LR)
Extra Action (no Magic). 2 uses at 17 (1/turn).

### Level 3: Fighter Subclass (Popup: 4 options)

### Level 4/6/8/12/14/16: ASI/Feat (more frequent)

### Level 5: Extra Attack (2 attacks)

**Level 11**: 3 attacks
**Level 20**: 4 attacks

### Level 9: Indomitable
Reroll failed save + level bonus. Uses:
| Level | Uses/LR |
|-------|---------|
| 9     | 1       |
| 13    | 2       |
| 17    | 3       |

### Level 9: Tactical Master
Replace mastery property w/ Push/Sap/Slow on weapon attack.

### Level 13: Studied Attacks
Miss → Adv next attack vs target (next turn).

## Subclasses (Level 3 Popup)

### Battle Master
Maneuvers (3 at 3, +2 at 7/10/15):
- **3**: Combat Superiority (d8 superiority dice)
- **7**: Know Your Enemy (10min study: Adv ability checks)
- **10**: Improved (d10)
- **15**: Relentless (regain 1/turn on 0)
- **18**: Ultimate (d12)

### Champion
- **3**: Improved Critical (19-20)
- **7**: Additional Fighting Style
- **10**: Heroic Warrior (crit on 18-20)
- **15**: Superior Critical (17-20)
- **18**: Survivor (+level+CON temp HP start turn)

### Eldritch Knight
Spellcasting (INT, Wizard list limited):
- **3**: War Magic (cantrip + weapon attack)
- **7**: Eldritch Strike (disadv saves 1 min)
- **10**: Arcane Charge (Action Surge + spell)
- **15**: Improved War Magic (2 cantrips)
- **18**: Steel Arcane Charge (Action Surge + L3 spell)

### Psi Warrior
Psionic Energy dice:
| Level | Dice | Size |
|-------|------|------|
| 3     | 4    | d6   |
| 7     | 6    | d8   |
| 10    | 8    | d10  |
| 15    | 10   | d12  |
- **3**: Psionic Power (options: disarm/push/shield/precision)
- **7**: Telekinetic Adept
- **10**: Guarded Mind (Adv mental saves)
- **15**: Bulwark of Force (Reaction allies)
- **18**: Telekinetic Master

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Second Wind | Bonus | Uses available |
| Action Surge | Free | Uses available |

## Player Input Popups
1. **Level 1**: Fighting Style choice
2. **Level 3**: Subclass choice
3. **Battle Master**: Maneuver selection on attack
4. **Second Wind**: Confirm use

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Second Wind Button 💨

**Location**: FighterResourceDisplay compact view  
**Action**: `SECOND_WIND` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `secondWind.uses.current >= 1` |
| 2. Resource Cost | Decrements Second Wind uses by 1 |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Roll Healing | `1d10 + level` |
| 5. Apply Healing | `newHP = min(maxHP, currentHP + healAmount)` |
| 6. Level 5+ Tactical Shift | Grants `tacticalShiftRemaining = baseSpeed / 2` |
| 7. Movement Bonus | Tactical Shift movement doesn't provoke opportunity attacks |
| 8. Popup | Shows "Healed X HP! (+Yft movement)" |

**Dice Rolled**: `1d10 + level` (healing)  
**Enemy Save**: None  
**AI Reaction**: None specific

---

### Action Surge Button ⚡

**Location**: FighterResourceDisplay compact view  
**Action**: `ACTION_SURGE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `actionSurge.uses.current >= 1` |
| 2. Check Limit | Only 1 Action Surge per turn |
| 3. Resource Cost | Decrements Action Surge uses by 1 |
| 4. Action Cost | **Free Action** |
| 5. Reset Action | Sets `turnState.actionUsed = false` |
| 6. Grant Extra | Sets `turnState.hasExtraAction = true` |
| 7. Mark Used | Sets `turnState.actionSurgeUsedThisTurn = true` |
| 8. Popup | Shows "Extra Action Granted!" |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: AI cannot anticipate extra action

---

### Indomitable Button 🛡️

**Location**: FighterResourceDisplay (Level 9+) - Reaction  
**Action**: `USE_INDOMITABLE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | After failing a saving throw |
| 2. Popup | "Use Indomitable to reroll?" prompt |
| 3. Resource Cost | Decrements Indomitable uses by 1 |
| 4. Action Cost | Uses **Reaction** |
| 5. Reroll Save | `1d20 + ability mod + proficiency (if proficient)` |
| 6. Level Bonus | Adds `level` to the reroll |
| 7. Take New Result | New result replaces failed save |
| 8. Popup | Shows success/failure with roll details |

**Dice Rolled**: `1d20 + save modifier + level` (reroll)  
**Enemy Save**: None (this IS the character's save)  
**AI Reaction**: AI unaware of reroll capability

---

### Battle Master Maneuvers ⚔️

**Location**: Popup on attack hit/miss (Battle Master subclass)  
**Action**: `SPEND_SUPERIORITY_DIE` dispatch + specific maneuver

| Step | What Happens |
|------|--------------|
| 1. Trigger | On attack hit (most maneuvers) or special trigger |
| 2. Popup | Maneuver selection appears |
| 3. Resource Cost | Decrements Superiority Dice by 1 |
| 4. Roll Die | `d8/d10/d12` (by level) |
| 5. Apply Effect | Based on maneuver (see below) |

**Dice Rolled**: `d8` (3-6), `d10` (10-14), `d12` (15+)

**Common Maneuvers**:
| Maneuver | Trigger | Effect | Enemy Save |
|----------|---------|--------|------------|
| Precision Attack | Before attack | Add die to attack roll | None |
| Trip Attack | On hit | + damage, STR save or prone | STR save |
| Menacing Attack | On hit | + damage, WIS save or frightened | WIS save |
| Riposte | Enemy misses | Reaction melee attack + damage | None |
| Parry | Hit by melee | Reduce damage by die + DEX | None |
| Disarming Attack | On hit | + damage, STR save or drop weapon | STR save |
| Pushing Attack | On hit | + damage, STR save or push 15ft | STR save |

**AI Reaction by Condition**:
- `'prone'`: Enemy disadvantage on attacks, advantage vs them melee
- `'frightened'`: Cannot move closer, disadvantage while in sight
- `'disarmed'`: Must use unarmed or retrieve weapon (object interaction)

---

### Psi Warrior Abilities 🧠

**Location**: FighterResourceDisplay (Psi Warrior subclass)  
**Action**: `SPEND_PSIONIC_ENERGY_DIE` dispatch + ability

| Ability | Trigger | Effect |
|---------|---------|--------|
| Protective Field | Ally takes damage | Reduce by psionic die + INT (Reaction) |
| Psionic Strike | On hit | + Force damage (psionic die × 2) |
| Telekinetic Movement | Any | Move object/creature 30ft (Bonus Action) |

**Dice Rolled**: `d6/d8/d10/d12` (by level) for Force damage or reduction  
**Enemy Save**: None for damage, STR save for telekinetic effects  
**AI Reaction**: None specific

---

## AI Implementation Details

`NewAIController.js` handles the following Fighter-related logic:

```js
// Fighter has no debilitating conditions to check
// But Battle Master maneuvers create conditions:

// Prone (Trip Attack)
if (target.conditions?.includes('prone')) {
  // Melee attacks have advantage
  if (attackType === 'melee') {
    attackRoll.advantage = true;
  }
  // Ranged attacks have disadvantage
  if (attackType === 'ranged') {
    attackRoll.disadvantage = true;
  }
  // Standing up costs half movement
}

// Frightened (Menacing Attack)
if (enemy.conditions?.includes('frightened')) {
  const frightenerId = enemy.conditionSources?.frightened?.source;
  pathfinding.avoidEntity(frightenerId);
  if (canSee(frightenerId)) {
    attackRoll.disadvantage = true;
    abilityChecks.disadvantage = true;
  }
}

// Disarmed
if (enemy.conditions?.includes('disarmed')) {
  // Must spend object interaction to retrieve
  // Or use unarmed attacks
  if (!hasObjectInteraction) {
    useUnarmedAttacks = true;
  }
}

// AI uses Action Surge when:
// - Multiple enemies in range
// - High-value target needs bursting down
// - Would secure a kill
if (enemiesInRange >= 2 || highValueTargetLow) {
  useActionSurge = true;
}

// AI uses Second Wind when:
// - HP below 50%
// - Would prevent going down
if (currentHpPercent < 0.5 || incomingDamageWouldKill) {
  useSecondWind = true;
}
```

## Data Structure
```js
features: [{
  name: 'Second Wind',
  id: 'second-wind',
  uses: { max: 2, current: 2, reset: 'shortRest' }
}, {
  name: 'Action Surge',
  id: 'action-surge',
  uses: { max: 1, current: 1, reset: 'shortRest' }
}, {
  name: 'Indomitable',
  id: 'indomitable',
  uses: { max: 1, current: 1, reset: 'longRest' } // 2 at 13, 3 at 17
}, {
  name: 'Combat Superiority', // Battle Master
  id: 'combat-superiority',
  superiorityDice: { count: 4, size: 'd8', current: 4 } // count increases
}, {
  name: 'Psionic Power', // Psi Warrior
  id: 'psionic-power',
  psionicDice: { count: 4, size: 'd6', current: 4 }
}],
conditions: [], // Fighter doesn't typically self-apply conditions
turnState: {
  actionSurgeUsedThisTurn: false,
  hasExtraAction: false,
  tacticalShiftRemaining: 0
}
```

---
Next: Paladin MD.
