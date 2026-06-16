# XPHB Monk Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Update `coopHeroes.js` monk template to use **Focus Points** instead of Ki. All features must work during combat with proper action economy.

## Base Class Features (All Levels)

### Level 1: Martial Arts
- **Bonus Unarmed Strike**: Unarmed Strike as Bonus Action (already in `getUnarmedStrike`)
- **Martial Arts Die**: 1d6 (increases with level). Update `getUnarmedStrike`:
  | Level | Die |
  |-------|-----|
  | 1-4   | 1d6 |
  | 5-10  | 1d8 |
  | 11-16 | 1d10 |
  | 17+   | 1d12 |
- **Dexterous Attacks**: Use DEX mod for Unarmed/Monk weapons (light/simple melee). Grapple/Shove use DEX save DC.

### Level 1: Unarmored Defense
**AC = 10 + DEX + WIS** (no armor/shield). Fix calculation in `PlayerCharacter.js` `calculateAC()`.

### Level 2: Monk's Focus (Focus Points)
- **Max Points** by level:
  | Level | Points |
  |-------|--------|
  | 2     | 2      |
  | 3-5   | 3      |
  | 6-10  | 4      |
  | 11-15 | 5      |
  | 16-20 | 6      |
- Reset: Short/Long Rest
- Save DC: 8 + WIS + Prof

**Features**:
- **Flurry of Blows** (1 FP, Bonus Action): 2 Unarmed Strikes
- **Patient Defense** (1 FP, Bonus Action): Disengage + Dodge
- **Step of the Wind** (1 FP, Bonus Action): Disengage + Dash, double jump

**Level 10 Heightened Focus**:
  - Flurry: 3 strikes
  - Patient: +2d Martial Arts temp HP
  - Step: Carry willing Large/small creature (no OA)

### Level 2: Unarmored Movement
+10ft speed (no armor/shield), increases: +15(6), +20(10), +25(14), +30(18)

### Level 2: Uncanny Metabolism
**Initiative trigger** (1/LR): Regain all FP + heal Level + 1d Martial Arts. Add to InitiativeTracker.

### Level 3: Deflect Attacks (Reaction)
Reduce BPS damage by 1d10 + DEX + Level. If 0 damage, spend 1 FP to redirect (DEX save, 2d Martial Arts + DEX same type).

**Level 13**: Any damage type.

### Level 3: Monk Subclass
**Popup**: ClassFeatureChoicePopup at level 3.

### Level 4/8/12/16: ASI/Feat

### Level 4: Slow Fall (Reaction)
Reduce fall damage by 5 × Level.

### Level 5: Extra Attack

### Level 5: Stunning Strike (1/turn, on hit w/ Monk weapon/Unarmed, 1 FP)
CON save or Stunned until start of next turn. Success: Speed halved, next attack has Advantage.

### Level 6: Empowered Strikes
Unarmed: Choose Force or normal type.

### Level 7: Evasion (DEX save half damage → no damage/fail half)

### Level 9: Acrobatic Movement
Vertical/liquid movement (no armor/shield).

### Level 10: Self-Restoration
End turn: Remove Charmed/Frightened/Poisoned. No Exhaustion from no food/drink.

### Level 14: Disciplined Survivor
Prof all saves. Fail save → 1 FP reroll (use new).

### Level 15: Perfect Focus
Initiative (no Uncanny): Regain to 4 FP if ≤3.

### Level 18: Superior Defense (start turn, 3 FP, 1 min)
Resistance all except Force (until Incapacitated).

### Level 19: Epic Boon

### Level 20: Body and Mind
DEX/WIS +4 (max 25).

## Subclasses (Level 3 Popup Choice)

### Warrior of Mercy
- **3**: Physician's Touch (Flurry: Heal 1d Martial Arts or Poisoned/Diseased)
- **6**: Flurry of Healing and Harm
- **11**: Hand of Ultimate Mercy (4 FP: Max HP + remove all conditions/disease)

### Warrior of Shadow
- **3**: Shadow Arts (Darkness, Darkvision, Pass w/o Trace, Silence 2 FP)
- **6**: Shadow Step (teleport 60ft dim/dark, Advantage next melee)
- **11**: Cloak of Shadows (Invisibility dim/dark 10ft)
- **17**: Opportunist (Reaction OA on enemy movement)

### Warrior of the Elements
- **3**: Elemental Disciplines (elemental spells w/ FP)
- **6**: Elemental Burst (AoE damage)
- **11**: Stride of the Elements
- **17**: Elemental Epitome

### Warrior of the Open Hand
- **3**: Open Hand Technique (Flurry push/pull/trip)
- **6**: Wholeness of Body (Bonus: Heal 1.5 level, end charmed/frightened)
- **11**: Fleet Step (Step: +speed)
- **17**: Quivering Palm (Ki DC CON or prone/reduce to 1 HP)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Flurry of Blows | Bonus | Attack Action taken |
| Patient Defense | Bonus | Always |
| Step of the Wind | Bonus | Always |
| Stunning Strike | Free | Hit w/ Attack |
| Deflect Attacks | Reaction | Hit by BPS |
| Superior Defense | Start Turn | Always |

## Player Input Popups
1. **Level 3**: Subclass choice (4 options)
2. **ASI Levels**: Feat selection
3. **Flurry/Stunning**: Target selection
4. **Uncanny Metabolism**: Initiative yes/no popup

**Popup Specs**: Moveable (drag header), resizable (HUD scale), top HUDs rotate 180°.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Flurry of Blows Button 👊

**Location**: FocusPointsDisplay compact view  
**Action**: `FLURRY_OF_BLOWS` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `focusPoints.uses.current >= 1` |
| 2. Resource Cost | Decrements Focus Points by 1 |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Calculate Strikes | 2 strikes (3 at level 10+) |
| 5. Set Flurry State | `flurryState.active = true`, `strikesRemaining = 2/3` |
| 6. Attack Mode | Enters targeting mode for unarmed strikes |
| 7. Per Strike | Roll attack, roll Martial Arts die damage + DEX |

**Dice Rolled**: 
- Attack: `1d20 + DEX mod + proficiency` per strike
- Damage: `1d6/1d8/1d10/1d12 + DEX mod` per hit (by level)

**Enemy Save**: None  
**AI Reaction**: None specific

---

### Patient Defense Button 🛡️

**Location**: FocusPointsDisplay compact view  
**Action**: `PATIENT_DEFENSE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `focusPoints.uses.current >= 1` |
| 2. Resource Cost | Decrements Focus Points by 1 |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Conditions Added | Adds `'dodging'` and `'disengaged'` to conditions |
| 5. Level 10+ | Rolls `2 × Martial Arts die` for temp HP |
| 6. Duration | Until start of next turn |

**Dice Rolled**: None (Level 10+: 2d6/2d8/2d10/2d12 temp HP)  
**Enemy Save**: None  
**AI Reaction**:
- `'dodging'` condition: All attacks against Monk have **Disadvantage**
- AI may deprioritize dodging targets
- AI ranged attackers may switch to other targets

---

### Step of the Wind Button 💨

**Location**: FocusPointsDisplay compact view  
**Action**: `STEP_OF_THE_WIND` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `focusPoints.uses.current >= 1` |
| 2. Resource Cost | Decrements Focus Points by 1 |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Conditions Added | Adds `'disengaged'` to conditions |
| 5. Movement Bonus | `turnState.movementMax = baseSpeed × 2` |
| 6. Duration | Until end of turn |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**:
- `'disengaged'` condition: Monk doesn't provoke opportunity attacks
- AI won't attempt opportunity attacks against disengaged creatures

---

### Stunning Strike Button ✨

**Location**: Triggers on melee hit (popup choice)  
**Action**: `STUNNING_STRIKE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | After successful Monk weapon or Unarmed Strike hit |
| 2. Popup | "Use Stunning Strike?" choice appears |
| 3. Resource Cost | Decrements Focus Points by 1 |
| 4. Action Cost | **Free** (once per turn) |
| 5. Calculate DC | `DC = 8 + proficiency + WIS modifier` |
| 6. Target CON Save | Enemy rolls `1d20 + CON modifier` |
| 7. On Failed Save | Target gains `'stunned'` condition (1 round) |
| 8. On Success | Target: Speed halved, next attack vs them has advantage |

**Dice Rolled**: Enemy rolls 1d20 CON save  
**Enemy Save**: CON save vs DC 8 + prof + WIS  
**AI Reaction**:
- `'stunned'` condition completely disables enemy:
  - Cannot take actions or reactions
  - Cannot move
  - Auto-fail STR and DEX saves
  - Attacks against stunned creature have **Advantage**
- AI cannot act while stunned

---

### Deflect Attacks 🛡️

**Location**: Reaction popup when hit by BPS attack  
**Action**: `DEFLECT_ATTACKS` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | When hit by Bludgeoning/Piercing/Slashing attack |
| 2. Popup | "Deflect Attacks?" reaction prompt |
| 3. Action Cost | Uses **Reaction** |
| 4. Roll Reduction | `1d10 + DEX mod + level` |
| 5. Apply Reduction | `finalDamage = max(0, incomingDamage - reduction)` |
| 6. If Reduced to 0 | Option to spend 1 FP to redirect |
| 7. Redirect Damage | `2 × Martial Arts die + DEX mod` to attacker |
| 8. Redirect Save | Attacker makes DEX save vs DC |

**Dice Rolled**: 
- Reduction: `1d10 + DEX + level`
- Redirect (if FP spent): `2d6/2d8/2d10/2d12 + DEX`

**Enemy Save**: DEX save if redirecting (same damage type)  
**AI Reaction**: AI doesn't anticipate deflection

---

## AI Implementation Details

`NewAIController.js` handles the following Monk-related logic:

```js
// Stunned condition
if (enemy.conditions?.includes('stunned')) {
  // Cannot take any actions
  return { action: 'none', reason: 'stunned' };
}

// Dodging condition (Patient Defense)
if (target.conditions?.includes('dodging')) {
  // All attacks have disadvantage
  attackRoll.disadvantage = true;
  // Lower priority - harder to hit
  targetPriority -= 1;
}

// Disengaged condition (Patient Defense / Step of the Wind)
if (target.conditions?.includes('disengaged')) {
  // Cannot make opportunity attacks
  canMakeOpportunityAttack = false;
}

// Priority targeting for stunning strike
if (enemy.role === 'controller' || enemy.role === 'spellcaster') {
  // High priority for stunning strike
  stunningStrikePriority += 2;
}
```

## Data Structure Updates
```js
features: [{
  name: 'Focus Points',
  id: 'focus-points',
  uses: { max: levelBased, current: max, reset: 'shortRest' },
  level: 2
}, {
  name: 'Flurry of Blows',
  id: 'flurry-of-blows',
  cost: { focusPoints: 1 },
  actionType: 'bonus'
}],
conditions: ['dodging', 'disengaged'],
conditionSources: {
  dodging: { source: 'Patient Defense', duration: 1, appliedRound: 1 },
  disengaged: { source: 'Step of the Wind', duration: 1, appliedRound: 1 }
},
flurryState: {
  active: false,
  strikesRemaining: 0,
  targetId: null
}
```

---
Next: Create individual subclass MDs.
