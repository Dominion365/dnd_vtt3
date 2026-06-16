# XPHB Cleric Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Spellcasting and Channel Divinity fully supported.

## Base Class Features (All Levels)

### Level 1: Spellcasting
- **Cantrips**: 3 (WIS), +1 at 4/10
- **Prepared Spells**: WIS mod + level (min 1)
- **Spell Slots**: Standard Cleric table
- Change prepared LR
- Holy Symbol focus
- Recommended: Guidance, Sacred Flame, Thaumaturgy, Bless, Cure Wounds, Guiding Bolt, Shield of Faith

### Level 1: Divine Order (Player Choice Popup)
- **Protector**: Martial weapons, Heavy armor prof
- **Thaumaturge**: +1 cantrip, WIS to Arcana/Religion checks (min +1)

### Level 2: Channel Divinity (2 uses, 1/SR all/LR)
- **Divine Spark** (Magic action, 30ft): 1d8 + WIS heal or CON save Necrotic/Radiant damage (half success). +1d8 at 7/13/18
- **Turn Undead** (Magic action, 30ft Undead): WIS save or Frightened/Incapacitated 1 min (flee, ends on damage/Incapa/death)

**Level 5 Sear Undead**: Turn fail Undead take WIS mod d8 Radiant (no end turn).

## Spell Slots Table
Standard progression documented in classes.json.

### Level 3: Cleric Subclass (Popup choice: 4 options)

### Level 4/8/12/16: ASI/Feat

### Level 7: Blessed Strikes (Player Choice)
- **Divine Strike**: 1d8 Nec/Rad on weapon hit/turn → 2d8 (14)
- **Potent Spellcasting**: WIS to cantrip damage → temp HP 2×WIS (14)

### Level 10: Divine Intervention (Magic, 1/LR)
Cast Cleric L5- spell no slot/Mat.

### Level 20: Greater Divine Intervention
Wish option, 2d4 LR cooldown.

## Subclasses (Level 3 Popup Choice)

### Life Domain
Always prepared: Bless, Cure Wounds, Lesser Restoration, Aid, Revivify, Mass Healing Word, Aura of Life, Death Ward, Mass Cure Wounds, Greater Restoration
- **3**: Disciple of Life (+2+spell lvl heal)
- **6**: Blessed Healer (spell heal → self heal spell lvl + WIS)
- **17**: Supreme Healing (max heal dice)

### Light Domain
Always prepared: Burning Hands, Faerie Fire, Scorching Ray, See Invisibility, Daylight, Fireball, Arcane Eye, Wall of Fire, Flame Strike, Scrying
- **3**: Warding Flare (Reaction: Disadv attack, CHA 3/LR)
- **6**: Improved Flare (Prof/LR)
- **17**: Corona of Light (Channel: Radiant damage AoE)

### Trickery Domain
Always prepared: Charm Person, Disguise Self, Invisibility, Pass w/o Trace, Hypnotic Pattern, Nondetection, Confusion, Dimension Door, Dominate Person, Modify Memory
- **3**: Blessing of the Trickster (Pass w/o Trace 1hr)
- **6**: Invoke Duplicity (illusion duplicate 30ft)
- **17**: Improved Duplicity (4 duplicates)

### War Domain
Always prepared: Guiding Bolt, Magic Weapon, Shield of Faith, Spiritual Weapon, Crusader's Mantle, Spirit Guardians, Fire Shield, Freedom of Movement, Hold Monster, Steel Wind Strike
- **3**: War Priest (Bonus OA)
- **6**: Channel Divinity: War God's Blessing (+weapon attack ally)
- **17**: Avatar of Battle (enlarge, magic weapons)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Channel Divinity | Magic | Uses available |
| Divine Intervention | Magic | 1/LR |

## Player Input Popups
1. **Level 1**: Divine Order choice
2. **Level 3**: Subclass choice
3. **Level 7**: Blessed Strikes choice
4. **Divine Spark**: Heal/Damage choice + target
5. **Turn Undead**: Target selection

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Divine Spark Button ✨

**Location**: ClericResourceDisplay compact view  
**Action**: `SHOW_DIVINE_SPARK_CHOICE` dispatch → then `DIVINE_SPARK_HEAL` or `DIVINE_SPARK_DAMAGE`

| Step | What Happens |
|------|--------------|
| 1. Button Press | Opens choice popup: Heal or Damage |
| 2. Target Selection | Player selects target within 30ft |
| 3. Resource Cost | Decrements `channelDivinity.uses.current` by 1 |
| 4. Action Cost | Uses **Magic Action** (same as regular Action) |

#### Heal Mode (DIVINE_SPARK_HEAL)

| Step | What Happens |
|------|--------------|
| 1. Calculate Dice | `numDice = 1` at level 1-6, `2` at 7-12, `3` at 13-17, `4` at 18+ |
| 2. Roll Healing | Rolls `Xd8` where X = numDice |
| 3. Add WIS Modifier | `totalHeal = rollSum + WIS modifier` |
| 4. Apply Healing | Target's HP = min(maxHP, currentHP + totalHeal) |
| 5. Popup | Shows "Healed [target] for [X] HP! (rolls+WIS)" |

**Dice Rolled**: 1-4d8 + WIS modifier (scaling)  
**Enemy Save**: None  
**AI Reaction**: None (ally healing)

#### Damage Mode (DIVINE_SPARK_DAMAGE)

| Step | What Happens |
|------|--------------|
| 1. Calculate Dice | Same as heal mode |
| 2. Calculate DC | `DC = 8 + proficiency + WIS modifier` |
| 3. Roll Damage | Rolls `Xd8` (no modifier added to damage) |
| 4. Target CON Save | Enemy rolls `1d20 + CON modifier` |
| 5. On Failed Save | Target takes full Radiant/Necrotic damage |
| 6. On Success | Target takes half damage (rounded down) |
| 7. Popup | Shows result with save details |

**Dice Rolled**: 1-4d8 Radiant or Necrotic  
**Enemy Save**: CON save vs DC 8 + prof + WIS  
**AI Reaction**: None specific

---

### Turn Undead Button ☀️

**Location**: ClericResourceDisplay compact view  
**Action**: `TURN_UNDEAD` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Auto-finds all undead within 30ft |
| 2. Resource Cost | Decrements `channelDivinity.uses.current` by 1 |
| 3. Action Cost | Uses **Magic Action** |
| 4. Calculate DC | `DC = 8 + proficiency + WIS modifier` |
| 5. For Each Undead | Roll WIS save (see below) |
| 6. Apply Effects | Based on save results |

#### Undead Saving Throw Process

| Step | What Happens |
|------|--------------|
| 1. Get WIS Modifier | Check `target.abilityScores.wisdom.modifier` or `target.save.wis` or calculate from `target.wis` |
| 2. Roll Save | `1d20 + WIS modifier` |
| 3. Compare to DC | If `saveTotal < DC`, save failed |
| 4. On Failed Save | Add conditions: `'frightened'`, `'incapacitated'`, `'turned'` |
| 5. Condition Duration | 10 rounds (1 minute) or until takes damage |
| 6. Behavior | Must flee from Cleric, cannot take actions/reactions |

#### Sear Undead (Level 5+)

| Step | What Happens |
|------|--------------|
| 1. Trigger | On failed Turn Undead save |
| 2. Calculate Dice | `numDice = max(1, WIS modifier)` |
| 3. Roll Damage | Rolls `Xd8` Radiant damage |
| 4. Apply Damage | Reduces undead HP immediately |
| 5. No Additional Save | Damage applies automatically |

**Dice Rolled**: Enemy rolls 1d20 WIS save; Sear: WIS mod × d8  
**Enemy Save**: WIS save vs DC 8 + prof + WIS (each undead)  
**AI Reaction**:
- Turned undead MUST move away from Cleric
- Cannot voluntarily approach within sight
- Cannot take actions or reactions while turned
- AI pathfinding uses `avoidEntity(clericId)` for turned creatures

---

### Divine Intervention Button 🙏

**Location**: ClericResourceDisplay (Level 10+)  
**Action**: `SHOW_DIVINE_INTERVENTION_SPELL_SELECT` → then `DIVINE_INTERVENTION`

| Step | What Happens |
|------|--------------|
| 1. Button Press | Opens spell selection popup |
| 2. Spell Options | All Cleric spells up to 5th level (9th at level 20) |
| 3. Select Spell | Player chooses spell to cast |
| 4. Resource Cost | Decrements `divineIntervention.uses.current` (1/LR) |
| 5. Action Cost | Uses **Magic Action** |
| 6. Cast Spell | Spell cast with no slot cost, no material components |

**Dice Rolled**: Varies by spell chosen  
**Enemy Save**: Varies by spell chosen  
**AI Reaction**: Depends on spell effects

---

### War Priest Button ⚔️ (War Domain)

**Location**: ClericResourceDisplay (War Domain only)  
**Action**: `WAR_PRIEST` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Uses **Bonus Action** |
| 2. Resource Cost | Decrements `warPriest.uses.current` (WIS mod per LR) |
| 3. Effect | Grants extra weapon attack this turn |
| 4. State Update | Sets `turnState.warPriestAttackGranted = true` |
| 5. Attack Window | Must use attack before end of turn |

**Dice Rolled**: None (enables attack action)  
**Enemy Save**: None  
**AI Reaction**: None specific

---

### Warding Flare Button 💡 (Light Domain)

**Location**: ClericResourceDisplay (Light Domain only) - Reaction  
**Action**: `WARDING_FLARE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | When enemy declares attack against ally within 30ft |
| 2. Button Press | Uses **Reaction** |
| 3. Resource Cost | Decrements `wardingFlare.uses.current` |
| 4. Effect | Attacker has **Disadvantage** on the attack roll |
| 5. State Update | Sets `pendingWardingFlare` for attack resolution |

**Dice Rolled**: None (affects enemy attack roll - roll 2d20 take lowest)  
**Enemy Save**: None  
**AI Reaction**: Attack already declared, AI unaware

---

## AI Implementation Details

`NewAIController.js` handles the following Cleric-related logic:

```js
// Turned undead behavior
if (enemy.conditions?.includes('turned')) {
  const clericId = enemy.conditionSources?.turned?.source;
  // MUST flee from Cleric
  pathfinding.setMustFlee(clericId);
  // Cannot take actions
  return { action: 'dash_away', target: null };
}

// Frightened behavior (from Turn Undead)
if (enemy.conditions?.includes('frightened')) {
  const frightenerId = enemy.conditionSources?.frightened?.source;
  // Cannot move closer
  pathfinding.avoidEntity(frightenerId);
  // Disadvantage while frightener visible
  if (canSee(frightenerId)) {
    attackRoll.disadvantage = true;
    abilityChecks.disadvantage = true;
  }
}

// Incapacitated (from Turn Undead)
if (enemy.conditions?.includes('incapacitated')) {
  // Cannot take actions or reactions
  return { action: 'none', reason: 'incapacitated' };
}
```

## Data Structure
```js
features: [{
  name: 'Channel Divinity',
  id: 'channel-divinity',
  uses: { max: 2, current: 2, reset: 'shortRest' }
}, {
  name: 'Divine Intervention',
  id: 'divine-intervention',
  uses: { max: 1, current: 1, reset: 'longRest' }
}, {
  name: 'War Priest', // War Domain
  id: 'war-priest',
  uses: { max: wisMod, current: wisMod, reset: 'longRest' }
}, {
  name: 'Warding Flare', // Light Domain
  id: 'warding-flare',
  uses: { max: wisMod, current: wisMod, reset: 'longRest' }
}],
conditions: [], // Cleric rarely has self-conditions
// Enemy conditions from Turn Undead:
// 'turned', 'frightened', 'incapacitated'
conditionSources: {
  turned: { source: 'Turn Undead', duration: 10, appliedRound: 1, mustFlee: true }
}
```

---
Next: Druid MD.
