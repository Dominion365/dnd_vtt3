# XPHB Warlock Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Pact Magic (SR slots), Eldritch Invocations selection.

## Base Class Features (All Levels)

### Level 1: Pact Magic
- **Cantrips**: 2 (CHA), +1 at 4/10
- **Prepared Spells**: Level table, up to slot level
- Replace 1/level up
- SR regain slots
- Arcane Focus

**Level 9 Contact Patron**: Contact Other Plane always prepared, auto succeed save 1/LR.

### Level 1: Eldritch Invocations (1)
Choose invocations, replace 1/level up. Increase count by level.

**Options** (selected):
- Agonizing Blast, Armor of Shadows, Devil's Sight, Eldritch Mind, etc.
- Pact specific: Blade/Chain/Tome.

### Level 2: Magical Cunning (1min rite)
SR regain half max slots (rounded up), 1/LR.

**Level 20 Eldritch Master**: Regain all slots.

### Level 11/13/15/17: Mystic Arcanum
L6-9 Warlock spells 1/LR no slot.

## Spell Slots Table
Pact progression (2 slots same level).

### Level 3: Warlock Subclass (Popup: Patron choice)

### Level 4/8/12/16: ASI/Feat

## Subclasses (Patron at Level 3)

### Archfey
Always prepared: Faerie Fire, Sleep, Calm Emotions, Phantasmal Force, Misty Step; Plant Growth, Blink; Dominate Beast, Greater Invisibility; Dominate Person, Seeming
- **3**: Fey Presence (AoE charmed/frightened)
- **6**: Misty Escape (teleport misty step reaction)
- **10**: Beguiling Defenses (charmed/frightened immune)
- **14**: Bewitching Magic (charm/fear 1/LR auto fail)

### Celestial
Always cantrips Sacred Flame/Light.
Always prepared: Cure Wounds, Guiding Bolt, Lesser Restoration, Aid; Revivify, Daylight; Guardian of Faith, Wall of Fire; Summon Celestial, Greater Restoration
- **3**: Bonus cantrips, Healing Light (Bonus pool 1d8 heal)
- **6**: Radiant Soul (fly, Radiant damage)
- **10**: Celestial Resilience (temp HP)
- **14**: Searing Vengeance (Radiant reaction)

### Fiend
Always prepared: Burning Hands, Command, Scorching Ray, Suggestion; Fireball, Stinking Cloud; Wall of Fire, Fire Shield; Insect Plague, Geas
- **3**: Dark One's Blessing (temp HP kill)
- **6**: Dark One's Own Luck (d10 1/LR)
- **10**: Fiendish Resilience (resist 1 damage type 1hr)
- **14**: Hurl Through Hell (Banish + psychic)

### Great Old One
Always prepared: Dissonant Whispers, Tasha's Hideous Laughter, Detect Thoughts, Phantasmal Force; Clairvoyance, Hunger of Hadar; Confusion, Summon Aberration; Telekinesis, Modify Memory
- **3**: Awakened Mind (telepathy 30ft)
- **6**: Entropic Ward (Disadv attack)
- **10**: Thought Shield (no read thoughts)
- **14**: Create Thrall (charmed permanent)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Magical Cunning | 1min rite | 1/LR |

## Player Input Popups
1. **Level 1**: Invocation choice (1 from list)
2. **Level 3**: Patron choice
3. **Invocations**: Replace/choose on level up

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Eldritch Blast 💀

**Location**: Cantrip slot / Quick Actions  
**Action**: `CAST_ELDRITCH_BLAST` dispatch

| Step | What Happens |
|------|--------------|
| 1. Cast Cantrip | Select Eldritch Blast |
| 2. Target Selection | Select enemy within 120ft |
| 3. Beam Count | 1 beam + 1 per 5 levels (2 at 5, 3 at 11, 4 at 17) |
| 4. Per Beam | Roll attack `1d20 + CHA + prof` |
| 5. On Hit | Roll `1d10` Force damage |
| 6. Invocations | Apply Agonizing Blast, etc. |

**Beams by Level**:
| Level | Beams |
|-------|-------|
| 1-4 | 1 |
| 5-10 | 2 |
| 11-16 | 3 |
| 17+ | 4 |

**Eldritch Invocation Modifiers**:
| Invocation | Effect |
|------------|--------|
| Agonizing Blast | +CHA mod damage per beam |
| Repelling Blast | Push 10ft per hit |
| Eldritch Spear | Range 300ft |
| Grasp of Hadar | Pull 10ft (1/turn) |
| Lance of Lethargy | -10ft speed (1/turn) |

**Dice Rolled**: 1d20 attack + 1d10 damage per beam  
**Enemy Save**: None (attack roll)  
**AI Reaction**: None

---

### Pact Magic Slots 🔮

**Location**: WarlockResourceDisplay compact view  
**Shows**: Current slots / Max slots (all same level)

**Pact Slot Progression**:
| Level | Slots | Slot Level |
|-------|-------|------------|
| 1 | 1 | 1st |
| 2 | 2 | 1st |
| 3-4 | 2 | 2nd |
| 5-6 | 2 | 3rd |
| 7-8 | 2 | 4th |
| 9-10 | 2 | 5th |
| 11-16 | 3 | 5th |
| 17+ | 4 | 5th |

**Key Feature**: All slots recover on **Short Rest**

---

### Magical Cunning Button ✨

**Location**: WarlockResourceDisplay  
**Action**: `MAGICAL_CUNNING` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `magicalCunning.used === false` |
| 2. Ritual Time | Requires 1 minute (out of combat) |
| 3. Regain Slots | Regains `ceil(maxSlots / 2)` slots |
| 4. Mark Used | Sets `magicalCunning.used = true` (resets LR) |
| 5. Level 20 | Eldritch Master: Regains ALL slots |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: None (out of combat)

---

### Mystic Arcanum 📜 (Level 11+)

**Location**: WarlockResourceDisplay / Spell Tab  
**Action**: `CAST_MYSTIC_ARCANUM` dispatch

| Step | What Happens |
|------|--------------|
| 1. Select Arcanum | Choose 6th-9th level spell |
| 2. Availability | 1/Long Rest per spell level |
| 3. No Slot Cost | Casts without using Pact slot |
| 4. Mark Used | Sets `mysticArcanum[level].used = true` |

**Arcanum Progression**:
| Level | Spell Levels Available |
|-------|------------------------|
| 11 | 6th |
| 13 | 6th, 7th |
| 15 | 6th, 7th, 8th |
| 17 | 6th, 7th, 8th, 9th |

---

### Dark One's Blessing 💀 (Fiend Patron)

**Location**: Automatic on kill  
**Action**: Auto-triggered

| Step | What Happens |
|------|--------------|
| 1. Trigger | Reduce hostile creature to 0 HP |
| 2. Calculate | `CHA modifier + level` temp HP |
| 3. Apply | Gain temporary HP |

**Dice Rolled**: None (flat value)  
**Enemy Save**: None  
**AI Reaction**: Fiend Warlock gains temp HP on kills

---

### Healing Light 💛 (Celestial Patron)

**Location**: WarlockResourceDisplay (Celestial)  
**Action**: `HEALING_LIGHT` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `healingLight.pool >= 1` |
| 2. Target Selection | Self or creature within 60ft |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Choose Dice | Spend 1 to `healingLight.pool` dice |
| 5. Roll Healing | `Xd6` where X = dice spent |
| 6. Apply Healing | Target regains HP |

**Pool Size**: 1 + level d6 dice (regain LR)

**Dice Rolled**: 1d6 to (1+level)d6  
**Enemy Save**: None  
**AI Reaction**: None (healing)

---

### Fey Presence 🧚 (Archfey Patron)

**Location**: WarlockResourceDisplay (Archfey)  
**Action**: `FEY_PRESENCE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `feyPresence.used === false` |
| 2. Action Cost | Uses **Action** |
| 3. AoE | 10ft cube originating from Warlock |
| 4. Each Target | WIS save vs spell DC |
| 5. Choose Effect | Charmed OR Frightened |
| 6. Duration | Until end of next turn |
| 7. Mark Used | Recharges on Short/Long Rest |

**Dice Rolled**: Targets roll 1d20 WIS save  
**Enemy Save**: WIS save vs spell DC  
**AI Reaction by Condition**:
- `'charmed'`: Cannot attack charmer, charmer has social advantage
- `'frightened'`: Cannot move closer, disadvantage on attacks/checks

---

### Entropic Ward 🛡️ (Great Old One, Level 6+)

**Location**: Reaction popup on attack  
**Action**: `ENTROPIC_WARD` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Creature makes attack roll against Warlock |
| 2. Popup | "Use Entropic Ward?" prompt |
| 3. Action Cost | Uses **Reaction** |
| 4. Impose Disadvantage | Attacker rerolls with disadvantage |
| 5. If Miss | Warlock gains Advantage on next attack vs attacker |
| 6. Recharge | Short/Long Rest |

**Dice Rolled**: Enemy rerolls attack (take lower)  
**Enemy Save**: N/A  
**AI Reaction**: Attack more likely to miss

---

### Hex Spell 🎯

**Location**: Spell list (always prepared L1)  
**Action**: `CAST_HEX` dispatch

| Step | What Happens |
|------|--------------|
| 1. Cast Hex | Bonus Action, target within 90ft |
| 2. Choose Ability | Select ability for disadvantage |
| 3. Concentration | Requires Concentration |
| 4. On Each Hit | +1d6 Necrotic damage |
| 5. Target Dies | Move to new target (Bonus) |

**Dice Rolled**: +1d6 Necrotic per hit  
**Enemy Save**: None  
**AI Reaction**: AI may try to break Warlock concentration

---

## AI Implementation Details

`NewAIController.js` handles the following Warlock-related logic:

```js
// Eldritch Blast with invocations
if (warlock.cantrips?.includes('eldritch-blast')) {
  const beams = Math.floor(warlock.level / 5) + 1;
  for (let i = 0; i < beams; i++) {
    const attack = rollD20() + warlock.chaMod + warlock.prof;
    if (attack >= target.ac) {
      let damage = rollD10(); // 1d10 Force
      // Agonizing Blast
      if (warlock.invocations?.includes('agonizing-blast')) {
        damage += warlock.chaMod;
      }
      // Repelling Blast
      if (warlock.invocations?.includes('repelling-blast')) {
        pushTarget(target, 10);
      }
    }
  }
}

// Dark One's Blessing (Fiend)
if (warlock.patron === 'fiend' && killedCreature) {
  const tempHp = warlock.chaMod + warlock.level;
  warlock.tempHp = Math.max(warlock.tempHp, tempHp);
}

// Hex tracking
if (warlock.hexTarget === target.id) {
  // +1d6 necrotic on hits
  bonusDamage.push({ dice: '1d6', type: 'necrotic' });
  // Disadvantage on chosen ability checks
  target.abilityCheckDisadvantage = warlock.hexAbility;
}

// Charmed condition (Fey Presence)
if (target.conditions?.includes('charmed')) {
  const charmer = target.conditionSources?.charmed?.source;
  // Cannot attack charmer
  if (potentialTarget.id === charmer) {
    canTarget = false;
  }
}

// Frightened condition (Fey Presence)
if (enemy.conditions?.includes('frightened')) {
  const frightenerId = enemy.conditionSources?.frightened?.source;
  pathfinding.avoidEntity(frightenerId);
  if (canSee(frightenerId)) {
    attackRoll.disadvantage = true;
    abilityChecks.disadvantage = true;
  }
}

// AI prioritizes low-AC high-damage targets with EB
// Uses Hex on priority targets
// Conserves Pact slots for powerful spells
```

## Data Structure
```js
pactMagicSlots: { 
  level: 5, // All slots are this level
  max: 2,
  current: 2,
  reset: 'shortRest'
},
invocations: ['agonizing-blast', 'repelling-blast'],
magicalCunning: {
  used: false,
  reset: 'longRest'
},
mysticArcanum: { // Level 11+
  6: { spell: 'circle-of-death', used: false },
  7: { spell: 'finger-of-death', used: false },
  8: { spell: 'dominate-monster', used: false },
  9: { spell: 'foresight', used: false }
},
hexTarget: null,
hexAbility: null, // 'str', 'dex', 'con', 'int', 'wis', 'cha'
healingLight: { // Celestial
  pool: { max: 1 + level, current: max }
},
darkOnesBlessing: { // Fiend (passive)
  lastKillTempHp: 0
},
feyPresence: { // Archfey
  used: false,
  reset: 'shortRest'
},
entropicWard: { // GOO
  used: false,
  reset: 'shortRest',
  hasAdvantage: false
}
```

---
Next: Bard MD.
