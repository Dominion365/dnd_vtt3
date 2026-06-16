# XPHB Rogue Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Sneak Attack auto-applied, Cunning Strike choices.

## Base Class Features (All Levels)

### Level 1: Expertise
Choose 2 skills for Expertise. +2 more at 6.

### Level 1: Sneak Attack
1d6 extra on finesse/ranged hit if Adv or ally 5ft (no Disadv). Increases 1d6/level.

### Level 1: Thieves' Cant + Language

### Level 1: Weapon Mastery
2 proficient weapons. Change LR.

### Level 2: Cunning Action (Bonus)
Dash, Disengage, Hide.

### Level 3: Steady Aim (Bonus)
Adv next attack (no move after, speed 0).

### Level 5: Cunning Strike (on Sneak Attack hit, forgo dice)
- **Poison** (1d6): CON Poisoned 1min (Poisoner's Kit)
- **Trip** (1d6): DEX Prone (Large-)
- **Withdraw** (1d6): Move half speed no OA

**Level 11 Improved**: 2 effects.

**Level 14 Devious**:
- **Daze** (2d6): 1 action/move/Bonus next turn
- **Knock Out** (6d6): CON Unconscious 1min
- **Obscure** (3d6): DEX Blinded next turn

### Level 5: Uncanny Dodge (Reaction)
Halve seen attack damage.

### Level 7: Evasion (DEX half → no/fail half)

### Level 7: Reliable Talent
Skill/tool prof 9+ → 10.

### Level 15: Slippery Mind
WIS/CHA save prof.

### Level 18: Elusive
No Adv attacks unless Incapacitated.

### Level 20: Stroke of Luck (1/SR/LR)
Failed d20 → 20.

## Spell Slots Table
N/A (except Arcane Trickster).

### Level 3: Rogue Subclass (Popup: 4 options)

### Level 4/8/10/12/16: ASI/Feat

## Subclasses (Level 3 Popup)

### Arcane Trickster
Spellcasting (INT, Wizard):
- **3**: Mage Hand Legerdemain (invisible, pickpocket)
- **9**: Magical Ambush (disadv saves vs spells if hidden)
- **13**: Versatile Trickster (30ft spells on objects)
- **17**: Spell Thief (steal spell effect)

### Assassin
- **3**: Assassinate (Adv surprised, crit hit)
- **9**: Infiltration Expertise (disguise kit 1hr)
- **13**: Envenom Weapons (poison immunes affected)
- **17**: Death Strike (double damage)

### Soulknife
Psionic Energy dice:
| Level | Dice | Size |
|-------|------|------|
| 3     | 4    | d6   |
| 7     | 6    | d8   |
| 10    | 8    | d10  |
| 15    | 10   | d12  |
- **3**: Psychic Blades (throwable psychic d6-d12)
- **9**: Soul Blades (2 blades)
- **13**: Psychic Veil (Reaction invisible)
- **17**: Rend Mind (INT save Stunned + psychic)

### Thief
- **3**: Fast Hands (Bonus: Sleight/Thieves tools/Use Object)
- **9**: Supreme Sneak (no Stealth disadv)
- **13**: Use Magic Device (any magic item)
- **17**: Thief's Reflexes (Uncanny Dodge 2 creatures)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Cunning Action | Bonus | Always |
| Steady Aim | Bonus | No move |

## Player Input Popups
1. **Level 1**: Expertise skills (4 choose 2)
2. **Level 3**: Subclass choice
3. **Cunning Strike**: Effect choice on Sneak hit
4. **Soulknife**: Psychic Blades throw vs melee

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Sneak Attack (Automatic) 🗡️

**Location**: Applied automatically on qualifying hits  
**Action**: Auto-applied (once per turn)

| Step | What Happens |
|------|--------------|
| 1. Check Attack | Finesse or Ranged weapon |
| 2. Check Conditions | Has Advantage OR ally within 5ft of target |
| 3. No Disadvantage | Must not have Disadvantage |
| 4. Roll Damage | `Xd6` where X = ceil(level/2) |
| 5. Apply Damage | Added to weapon damage |
| 6. Mark Used | `sneakAttack.usedThisTurn = true` |

**Sneak Attack Dice by Level**:
| Level | Dice |
|-------|------|
| 1-2 | 1d6 |
| 3-4 | 2d6 |
| 5-6 | 3d6 |
| 7-8 | 4d6 |
| 9-10 | 5d6 |
| 11-12 | 6d6 |
| 13-14 | 7d6 |
| 15-16 | 8d6 |
| 17-18 | 9d6 |
| 19-20 | 10d6 |

**Dice Rolled**: 1d6 to 10d6 depending on level  
**Enemy Save**: None  
**AI Reaction**: None (on-hit damage)

---

### Cunning Action Button 🏃

**Location**: RogueResourceDisplay compact view  
**Action**: `CUNNING_ACTION` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Opens Cunning Action menu |
| 2. Select Option | Dash, Disengage, or Hide |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Execute | Perform chosen action |

**Dash Option**:
| Step | What Happens |
|------|--------------|
| 1. Select Dash | Double movement this turn |
| 2. Apply | `turnState.movementMax = baseSpeed × 2` |

**Disengage Option**:
| Step | What Happens |
|------|--------------|
| 1. Select Disengage | No opportunity attacks this turn |
| 2. Add Condition | `conditions.push('disengaged')` |

**Hide Option**:
| Step | What Happens |
|------|--------------|
| 1. Select Hide | Make Stealth check |
| 2. Roll | `1d20 + Stealth modifier` |
| 3. Compare | vs enemies' passive Perception |
| 4. On Success | Gain `'hidden'` condition |

**Dice Rolled**: Hide only: 1d20 + Stealth  
**Enemy Save**: Hide only: passive Perception DC  
**AI Reaction**: Cannot target hidden creatures directly

---

### Steady Aim Button 🎯 (Level 3+)

**Location**: RogueResourceDisplay  
**Action**: `STEADY_AIM` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Check no movement this turn |
| 2. Validation | `turnState.movementUsed === 0` |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Lock Movement | Sets `turnState.movementMax = 0` |
| 5. Grant Advantage | Next attack has **Advantage** |

**Dice Rolled**: None (grants Advantage - roll 2d20 take highest)  
**Enemy Save**: None  
**AI Reaction**: None

---

### Cunning Strike Popup ⚔️ (Level 5+)

**Location**: Popup on Sneak Attack hit  
**Action**: `CUNNING_STRIKE` dispatch with chosen effect

| Step | What Happens |
|------|--------------|
| 1. Trigger | Sneak Attack damage dealt |
| 2. Popup | "Use Cunning Strike?" with options |
| 3. Select Effect | Choose effect(s) to apply |
| 4. Forgo Dice | Reduce Sneak Attack dice by cost |
| 5. Apply Effect | Target affected based on choice |

**Basic Effects (Level 5)**:
| Effect | Cost | Enemy Save | Result |
|--------|------|------------|--------|
| Poison | 1d6 | CON save | `'poisoned'` 1 minute |
| Trip | 1d6 | DEX save | `'prone'` (Large or smaller) |
| Withdraw | 1d6 | None | Move half speed, no OA |

**Devious Effects (Level 14)**:
| Effect | Cost | Enemy Save | Result |
|--------|------|------------|--------|
| Daze | 2d6 | CON save | Limited to 1 action/move/bonus |
| Knock Out | 6d6 | CON save | `'unconscious'` 1 minute |
| Obscure | 3d6 | DEX save | `'blinded'` until next turn |

**Dice Rolled**: Enemy saves (CON or DEX vs DC 8 + prof + DEX)  
**AI Reaction by Condition**:
- `'poisoned'`: Disadvantage on attacks and ability checks
- `'prone'`: Disadvantage on attacks, advantage vs them (melee)
- `'blinded'`: Cannot see, auto-fail sight checks, disadvantage attacks
- `'unconscious'`: Incapacitated, auto-fail STR/DEX saves, attacks have advantage, melee crits

---

### Uncanny Dodge Button 🛡️ (Level 5+)

**Location**: Reaction popup when hit by visible attacker  
**Action**: `UNCANNY_DODGE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Hit by attack you can see |
| 2. Popup | "Use Uncanny Dodge?" prompt |
| 3. Action Cost | Uses **Reaction** |
| 4. Halve Damage | `finalDamage = Math.floor(incomingDamage / 2)` |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: AI cannot prevent this reaction

---

### Soulknife: Psychic Blades 🔮

**Location**: RogueResourceDisplay (Soulknife subclass)  
**Action**: Part of Attack action

| Step | What Happens |
|------|--------------|
| 1. Attack Action | Summon psychic blade (free) |
| 2. Main Hand | 1d6 + DEX Psychic damage |
| 3. Bonus Action | Off-hand blade: 1d4 + DEX |
| 4. Range | Melee or thrown 60ft |
| 5. Vanishes | Blade disappears after attack |

**Dice Rolled**: Main: 1d6+DEX, Off-hand: 1d4+DEX (Psychic)  
**Enemy Save**: None (attack roll)  
**AI Reaction**: Psychic damage bypasses many resistances

---

### Assassin: Assassinate ☠️

**Location**: Automatic on first turn vs surprised  
**Action**: Applied automatically

| Step | What Happens |
|------|--------------|
| 1. Check Surprised | Target has not acted yet |
| 2. Grant Advantage | Automatic Advantage on attack |
| 3. On Hit | Attack is automatic **Critical Hit** |
| 4. Level 17 Death Strike | Double all damage (CON save) |

**Dice Rolled**: Critical = double all damage dice  
**Enemy Save**: Level 17: CON save or damage doubled again  
**AI Reaction**: AI cannot act if surprised

---

### Stroke of Luck Button 🍀 (Level 20)

**Location**: Reaction popup on failed d20  
**Action**: `STROKE_OF_LUCK` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Failed d20 Test |
| 2. Popup | "Use Stroke of Luck?" prompt |
| 3. Resource Cost | 1 use per short/long rest |
| 4. Replace Roll | Failed roll becomes natural 20 |

**Dice Rolled**: None (auto-20)  
**Enemy Save**: N/A  
**AI Reaction**: None

---

## AI Implementation Details

`NewAIController.js` handles the following Rogue-related logic:

```js
// Check Sneak Attack eligibility
if (attacker.class === 'rogue') {
  const hasAdvantage = attackRoll.advantage;
  const allyNearTarget = allies.some(a => 
    distance(a.position, target.position) <= 5 && !a.incapacitated
  );
  if ((hasAdvantage || allyNearTarget) && !attackRoll.disadvantage) {
    sneakAttackEligible = true;
  }
}

// Hidden condition
if (target.conditions?.includes('hidden')) {
  canDirectTarget = false;
  // Must use AoE or search action
}

// Poisoned condition (Cunning Strike)
if (enemy.conditions?.includes('poisoned')) {
  attackRoll.disadvantage = true;
  abilityChecks.disadvantage = true;
}

// Prone condition (Cunning Strike: Trip)
if (target.conditions?.includes('prone')) {
  if (attackType === 'melee') attackRoll.advantage = true;
  if (attackType === 'ranged') attackRoll.disadvantage = true;
}

// Unconscious (Cunning Strike: Knock Out)
if (enemy.conditions?.includes('unconscious')) {
  // Auto-fail STR/DEX saves
  // Attacks have advantage
  // Melee attacks within 5ft are critical hits
  attackRoll.advantage = true;
  if (attackType === 'melee' && distance <= 5) {
    attackRoll.autoCrit = true;
  }
}

// Blinded (Cunning Strike: Obscure)
if (enemy.conditions?.includes('blinded')) {
  // Cannot see - attacks have disadvantage
  attackRoll.disadvantage = true;
  // Attacks against have advantage
}

// Dazed (Cunning Strike: Daze)
if (enemy.conditions?.includes('dazed')) {
  // Can only take 1 action OR move OR bonus action
  // Not all three
  actionLimit = 1;
}
```

## Data Structure
```js
sneakAttack: {
  dice: Math.ceil(level / 2),
  usedThisTurn: false
},
cunningAction: {
  options: ['dash', 'disengage', 'hide']
},
cunningStrike: { // Level 5+
  effects: ['poison', 'trip', 'withdraw'],
  level14Effects: ['daze', 'knockout', 'obscure'] // Level 14+
},
steadyAim: {
  active: false,
  usedThisTurn: false
},
strokeOfLuck: { // Level 20
  uses: { max: 1, current: 1, reset: 'shortRest' }
},
expertise: ['stealth', 'thieves-tools'], // Chosen skills
conditions: [] // Can include: hidden, disengaged
```

---
Next: Sorcerer MD.
