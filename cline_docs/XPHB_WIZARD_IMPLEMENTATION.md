# XPHB Wizard Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Spellbook system, Arcane Recovery.

## Base Class Features (All Levels)

### Level 1: Spellcasting
- **Spellbook**: Starts 6 L1 spells. +2/level. Copy time/cost.
- **Cantrips**: 3 (INT), +1 at 4/10
- **Prepared**: INT mod + level from spellbook
- Change LR
- Arcane Focus/Spellbook
- Recommended: Light, Mage Hand, Ray of Frost, Detect Magic, Feather Fall, Mage Armor, Magic Missile, Sleep, Thunderwave

**Level 1 Ritual Adept**: Ritual tag spells from book (no prepare).

**Level 5 Memorize Spell**: SR replace 1 prepared L1+.

**Level 18 Spell Mastery**: 2 at-will spells (L1/L2).

**Level 20 Signature Spells**: 2 L3 at-will 1/SR/LR.

### Level 1: Arcane Recovery (SR)
Regain slots = level/2 (no L6+), 1/LR.

### Level 2: Scholar
Expertise 1 skill (Arcana/History/Investigation/Medicine/Nature/Religion).

### Level 3: Wizard Subclass (Popup: 4 options)

### Level 4/8/12/16: ASI/Feat

## Subclasses (Level 3 Popup)

### Abjurer
Always prepared Counterspell/Dispel Magic (10).
Abjuration choices.
- **3**: Abjuration Savant (copy cost/time half), Arcane Ward (damage absorb)
- **6**: Projected Ward (ward ally)
- **10**: Improved Abjuration (L3+ abjuration recharge ward)
- **14**: Spell Resistance (Adv spell saves, resist damage)

### Diviner
Always See Invisibility (10).
Divination choices.
- **3**: Divination Savant, Portent (2d20 store, replace roll)
- **6**: Expert Divination (L2+ regain on success)
- **10**: The Third Eye (Darkvision/Evil detection/See Invisible)
- **14**: Greater Portent (Portent any roll)

### Evoker
Evocation choices.
- **3**: Evocation Savant, Sculpt Spells (allies auto succeed)
- **6**: Potent Cantrip (cantrip save half)
- **10**: Empowered Evocation (+INT damage)
- **14**: Overchannel (max damage L5-, 1/LR)

### Illusionist
Always Minor Illusion cantrip, Summon Beast/Fey (6).
Illusion choices.
- **3**: Illusion Savant, Improved Minor Illusion (sound/image)
- **6**: Malleable Illusions (change illusion action)
- **10**: Illusory Self (Reaction duplicate)
- **14**: Illusory Reality (illusion real 1min)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Arcane Recovery | Free | SR |

## Player Input Popups
1. **Level 2**: Scholar skill choice
2. **Level 3**: Subclass choice
3. **Spellbook**: Add/copy spells (compendium integration)
4. **Spell Mastery**: Choose at-will spells (LR)

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Arcane Recovery Button 🔮

**Location**: WizardResourceDisplay compact view  
**Action**: `ARCANE_RECOVERY` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `arcaneRecoveryUsed === false` |
| 2. Check Short Rest | Must be during/after Short Rest |
| 3. Opens Popup | Slot recovery selection |
| 4. Select Slots | Choose slots to recover (total levels ≤ level/2) |
| 5. Restriction | No slots of 6th level or higher |
| 6. Action Cost | **Free Action** (during rest) |
| 7. Mark Used | Sets `arcaneRecoveryUsed = true` (resets LR) |

**Recovery Limit by Level**:
| Level | Max Slot Levels |
|-------|-----------------|
| 1 | 1 |
| 3 | 2 (e.g., 1x2nd or 2x1st) |
| 5 | 3 |
| 7 | 4 |
| 9 | 5 |
| 11 | 5 (max L5 slot) |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: None (out of combat)

---

### Spellbook Management 📖

**Location**: WizardResourceDisplay / Spell Tab  
**Action**: Popup interface

#### Prepare Spells (Long Rest)

| Step | What Happens |
|------|--------------|
| 1. Open Spellbook | View all spells in spellbook |
| 2. Preparation Limit | `INT modifier + level` spells |
| 3. Select Spells | Toggle spells on/off |
| 4. Confirm | Spells prepared for the day |

#### Memorize Spell (Level 5+, Short Rest)

| Step | What Happens |
|------|--------------|
| 1. During Short Rest | Option appears |
| 2. Select Prepared Spell | Choose one to swap |
| 3. Select New Spell | Choose from spellbook |
| 4. Uses | 1/Short Rest |

---

### Portent Button 🎱 (Diviner Subclass)

**Location**: WizardResourceDisplay (Diviner)  
**Action**: `USE_PORTENT` dispatch

| Step | What Happens |
|------|--------------|
| 1. Long Rest | Roll 2d20, store results |
| 2. During Play | When any creature rolls d20 |
| 3. Popup | "Use Portent?" with stored roll value |
| 4. Action Cost | **Free** (before roll resolved) |
| 5. Replace Roll | Stored value replaces creature's roll |
| 6. Remove Die | Portent die removed from storage |

**Portent Dice by Level**:
| Level | Dice Stored |
|-------|-------------|
| 3+ | 2d20 |
| 14+ | 3d20 (Greater Portent) |

**Dice Rolled**: Pre-rolled at Long Rest  
**Enemy Save**: Replaces their roll  
**AI Reaction**: Cannot predict Portent use

---

### Arcane Ward 🛡️ (Abjurer Subclass)

**Location**: WizardResourceDisplay (Abjurer)  
**Action**: Passive / Automatic

| Step | What Happens |
|------|--------------|
| 1. Cast Abjuration | Cast any abjuration spell (L1+) |
| 2. Ward Creation | If no ward: HP = (level × 2) + INT |
| 3. Ward Recharge | If ward exists: +2 HP (max = above) |
| 4. Damage Taken | Ward absorbs damage first |
| 5. Projected Ward (L6+) | Reaction: Ward protects ally within 30ft |

**Ward HP Calculation**:
| Level | Max Ward HP (INT +4) |
|-------|----------------------|
| 3 | 10 |
| 6 | 16 |
| 10 | 24 |
| 14 | 32 |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: Must deplete ward before damaging Abjurer

---

### Sculpt Spells 🎨 (Evoker Subclass)

**Location**: Popup when casting evocation AoE  
**Action**: `SCULPT_SPELLS` dispatch

| Step | What Happens |
|------|--------------|
| 1. Cast AoE Evocation | E.g., Fireball, Cone of Cold |
| 2. Popup | Select allies in AoE |
| 3. Select Creatures | Choose 1 + spell level creatures |
| 4. Protection | Selected creatures auto-succeed save |
| 5. No Damage | Selected creatures take no damage |

**Creatures Protected**:
| Spell Level | Max Protected |
|-------------|---------------|
| 1st | 2 |
| 3rd | 4 |
| 5th | 6 |
| 9th | 10 |

**Dice Rolled**: None (auto-succeed)  
**Enemy Save**: Normal for enemies  
**AI Reaction**: Evoker can safely cast AoE with allies in area

---

### Illusory Self 👤 (Illusionist Subclass)

**Location**: Reaction popup when attacked  
**Action**: `ILLUSORY_SELF` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Creature makes attack roll against Wizard |
| 2. Popup | "Use Illusory Self?" prompt |
| 3. Action Cost | Uses **Reaction** |
| 4. Illusory Duplicate | Creates duplicate that takes the hit |
| 5. Attack Misses | The attack automatically misses |
| 6. Recharge | Regains use on Short Rest |

**Dice Rolled**: None (auto-miss)  
**Enemy Save**: None  
**AI Reaction**: Attack wasted on illusion

---

### Spell Mastery (Level 18+) ⭐

**Location**: Configured at Long Rest  
**Action**: At-will spell casting

| Step | What Happens |
|------|--------------|
| 1. Long Rest | Choose 1 L1 and 1 L2 spell from spellbook |
| 2. At-Will | Can cast these without expending slots |
| 3. Mastered Spells | Always available as if using lowest slot |

**Common Choices**:
- L1: Shield, Magic Missile, Absorb Elements
- L2: Misty Step, Mirror Image, Invisibility

---

### Overchannel 💥 (Evoker, Level 14+)

**Location**: Popup when casting evocation L5 or lower  
**Action**: `OVERCHANNEL` dispatch

| Step | What Happens |
|------|--------------|
| 1. Cast L1-5 Evocation | Select damage-dealing evocation |
| 2. Popup | "Overchannel for max damage?" |
| 3. Accept | All damage dice become maximum value |
| 4. First Use Free | 1/LR at no cost |
| 5. Subsequent Use | Take 2d12 necrotic per spell level |

**Example**: Fireball (8d6) = 48 damage (max)

**Dice Rolled**: None (auto-max)  
**Damage Taken**: 2d12 × spell level (2nd+ use)  
**AI Reaction**: Cannot predict maximized damage

---

## AI Implementation Details

`NewAIController.js` handles the following Wizard-related logic:

```js
// Portent (Diviner)
if (wizard.subclass === 'diviner' && wizard.portentDice?.length > 0) {
  // Can replace any d20 roll
  // AI checks if portent would change outcome
  const wouldSucceed = portentValue >= saveDC;
  const wouldFail = portentValue < saveDC;
  
  // Use low portent on enemy saves
  if (enemyRoll > saveDC && portentValue < saveDC) {
    usePortent(portentValue); // Force enemy fail
  }
  
  // Use high portent on ally rolls
  if (allyRoll < DC && portentValue >= DC) {
    usePortent(portentValue); // Force ally succeed
  }
}

// Arcane Ward (Abjurer)
if (wizard.arcaneWard?.current > 0) {
  // Ward absorbs damage first
  const damageToWard = Math.min(damage, wizard.arcaneWard.current);
  wizard.arcaneWard.current -= damageToWard;
  remainingDamage = damage - damageToWard;
}

// Sculpt Spells (Evoker)
if (spell.school === 'evocation' && spell.isAoE) {
  const protectedAllies = getAlliesInAoE(spell);
  protectedAllies.forEach(ally => {
    ally.autoSucceedSpellSave = true;
    ally.takesNoDamageOnSuccess = true;
  });
}

// Illusory Self (Illusionist)
if (wizard.subclass === 'illusionist' && !wizard.illusorySelfUsed) {
  // Can negate one attack
  attackAutomaticallyMisses = true;
  wizard.illusorySelfUsed = true;
}

// AI Wizard prioritization
if (target.class === 'wizard' && target.hp < target.maxHp * 0.4) {
  // Low HP wizard is high priority
  targetPriority += 2;
}
```

## Data Structure
```js
spellbook: ['magic-missile', 'shield', 'fireball', 'counterspell'],
preparedSpells: ['magic-missile', 'fireball'],
arcaneRecoveryUsed: false,
portentDice: [14, 3], // Diviner - stored d20 values
arcaneWard: { // Abjurer
  max: (level * 2) + intMod,
  current: max
},
illusorySelfUsed: false, // Illusionist
spellMastery: { // Level 18+
  level1: 'shield',
  level2: 'misty-step'
}
```

---
Next: Warlock MD.
