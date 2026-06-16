# XPHB Sorcerer Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Sorcery Points, Metamagic selection.

## Base Class Features (All Levels)

### Level 1: Spellcasting
- **Cantrips**: 4 (CHA), +1 at 4/10
- **Known Spells**: CHA mod + level/2 (rounded down, min 1)
- Replace 1/level up
- Arcane Focus

### Level 1: Innate Sorcery (Bonus, 2/LR)
1 min: +1 spell DC, Adv spell attacks.

**Level 7 Sorcery Incarnate**: 2 SP for use if 0.

### Level 2: Font of Magic (Sorcery Points)
| Level | SP |
|-------|----|
| 2     | 2  |
| 3-4   | 3  |
| 5-6   | 5  |
| 7-8   | 6  |
| 9-10  | 7  |
| 11+   | level |

- Slot → SP (level = SP)
- SP → slot (table, Bonus Action, max L5)

**Level 5 Sorcerous Restoration**: SR regain half level SP (1/LR).

### Level 2: Metamagic (2 options)
Choose 2, replace 1/level up. +2 at 10/17.
- **Careful** (1): Allies auto succeed saves
- **Distant** (1): Double range/Touch→30ft
- **Empowered** (1): Reroll damage dice = CHA
- **Extended** (1): Double duration (max 24hr, Adv Conc)
- **Heightened** (2): 1 target Disadv save
- **Quickened** (2): Action→Bonus (no other L1+ spells turn)
- **Seeking** (1): Reroll missed spell attack
- **Subtle** (1): No V/S/M (except consumed)
- **Transmuted** (1): Change damage type (Acid/Cold/Fire/Lightning/Poison/Thunder)
- **Twinned** (1): +1 level, target 2nd creature

**Level 7**: 2 Metamagic/turn.

**Level 20 Arcane Apotheosis**: Innate 1 free Metamagic/turn.

## Spell Slots Table
Full caster.

### Level 3: Sorcerer Subclass (Popup: 4 options)

### Level 4/8/12/16: ASI/Feat

## Subclasses (Level 3 Popup)

### Aberrant Sorcery
Always known: Arms of Hadar, Calm Emotions, Detect Thoughts, Dissonant Whispers, Mind Sliver; Hunger of Hadar, Sending; Evard's Black Tentacles, Summon Aberration; Rary's Telepathic Bond, Telekinesis
- **3**: Psionic Sorcery (Metamagic no SP 1/turn), Revelation (telepathy)
- **6**: Psychic Defenses (Adv mental saves)
- **14**: Warping Implosion (reaction pull 30ft psychic)
- **18**: Revelation in Flesh (reaction tentacles)

### Clockwork Sorcery
Always known: Aid, Alarm, Lesser Restoration, Protection from Evil/Good; Dispel Magic, Protection from Energy; Freedom of Movement, Summon Construct; Greater Restoration, Wall of Force
- **3**: Bastion of Law (Adv saves charmed/frightened/paralyzed)
- **6**: Trance of Order (roll 2d20 keep better)
- **14**: Clockwork Cavalcade (Metamagic restore 2 SP)
- **18**: Perfect Order (1/LR auto succeed save)

### Draconic Sorcery
Always known: Alter Self, Chromatic Orb, Command, Dragon's Breath; Fear, Fly; Arcane Eye, Charm Monster; Legend Lore, Summon Dragon
- **3**: Dragon Ancestor (AC 13+DEX, elemental resist)
- **6**: Elemental Affinity (damage bonus = CHA elemental)
- **14**: Dragon Wings (fly speed)
- **18**: Dragon Companion (summon dragon)

### Wild Magic Sorcery
- **3**: Wild Magic Surge (d100 table on L1+ spell)
- **6**: Bend Luck (reaction ±1d4, 3/LR)
- **14**: Controlled Chaos (choose Surge or cancel)
- **18**: Tamed Surge (add Metamagic to Surge)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Convert SP | Free | Always |
| Create Slot | Bonus | SP available |

## Player Input Popups
1. **Level 2**: Metamagic choice (2 from 10)
2. **Level 3**: Subclass choice
3. **Spell Cast**: Metamagic selection
4. **Bend Luck**: Ally/target +/-

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Innate Sorcery Button ✨

**Location**: SorcererResourceDisplay compact view  
**Action**: `INNATE_SORCERY` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `innateSorcery.uses.current >= 1` |
| 2. Resource Cost | Decrements Innate Sorcery uses |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Duration | 1 minute |
| 5. Effect | +1 spell save DC, Advantage on spell attacks |
| 6. Level 7+ | Can spend 2 SP if at 0 uses |

**Dice Rolled**: None (flat bonus + advantage)  
**Enemy Save**: Spells have +1 DC  
**AI Reaction**: AI may save important saves for after duration ends

---

### Sorcery Points Display 💎

**Location**: SorcererResourceDisplay compact view  
**Shows**: Current SP / Max SP

#### Convert Spell Slot to Sorcery Points

**Action**: `CONVERT_SLOT_TO_SP` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Opens slot selection popup |
| 2. Select Slot | Choose spell slot level (1-5) |
| 3. Action Cost | **Free Action** |
| 4. Expend Slot | Reduces spell slot of that level |
| 5. Gain SP | Gains SP equal to slot level |

**Conversion Table**:
| Slot Level | SP Gained |
|------------|-----------|
| 1st | 1 SP |
| 2nd | 2 SP |
| 3rd | 3 SP |
| 4th | 4 SP |
| 5th | 5 SP |

---

#### Create Spell Slot from Sorcery Points

**Action**: `CREATE_SLOT_FROM_SP` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Opens slot level selection |
| 2. Select Level | Choose slot level to create (max 5th) |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Spend SP | Deduct SP based on level |
| 5. Gain Slot | Create 1 spell slot of chosen level |

**Creation Cost Table**:
| Slot Level | SP Cost |
|------------|---------|
| 1st | 2 SP |
| 2nd | 3 SP |
| 3rd | 5 SP |
| 4th | 6 SP |
| 5th | 7 SP |

---

### Metamagic Selection 🔮

**Location**: Popup when casting a spell  
**Action**: `APPLY_METAMAGIC` dispatch

| Step | What Happens |
|------|--------------|
| 1. Cast Spell | Begin casting any Sorcerer spell |
| 2. Popup | "Apply Metamagic?" with available options |
| 3. Select Option(s) | Choose Metamagic (2 max at level 7+) |
| 4. Check SP Cost | Verify sufficient Sorcery Points |
| 5. Deduct SP | Spend required points |
| 6. Modify Spell | Apply chosen Metamagic effect |

**Metamagic Options**:
| Metamagic | Cost | Effect |
|-----------|------|--------|
| Careful | 1 SP | CHA mod creatures auto-succeed spell's save |
| Distant | 1 SP | Double range (or Touch → 30ft) |
| Empowered | 1 SP | Reroll up to CHA mod damage dice |
| Extended | 1 SP | Double duration (max 24h), Advantage on Concentration |
| Heightened | 2 SP | One target has Disadvantage on first save |
| Quickened | 2 SP | Cast as Bonus Action (no other L1+ spells) |
| Seeking | 1 SP | Reroll missed spell attack (use new) |
| Subtle | 1 SP | No Verbal/Somatic components |
| Transmuted | 1 SP | Change damage type (Acid/Cold/Fire/Lightning/Poison/Thunder) |
| Twinned | 1+level SP | Target second creature |

**Dice Rolled**: Varies by spell  
**Enemy Save**: Modified by Careful/Heightened  
**AI Reaction**: AI cannot predict Metamagic application

---

### Quickened Spell Example ⚡

| Step | What Happens |
|------|--------------|
| 1. Cast Spell | Select spell (e.g., Fireball) |
| 2. Apply Quickened | Spend 2 SP |
| 3. Action Change | Spell casts as **Bonus Action** |
| 4. Restriction | Cannot cast another L1+ spell this turn |
| 5. Action Free | Can use Action for other things |

---

### Twinned Spell Example 👥

| Step | What Happens |
|------|--------------|
| 1. Cast Single-Target | Select spell that targets one creature |
| 2. Apply Twinned | Spend SP = 1 + spell level |
| 3. Second Target | Select additional target |
| 4. Both Affected | Spell affects both targets identically |

**Valid**: Haste, Polymorph, Hold Person  
**Invalid**: Scorching Ray, Magic Missile (multiple targets)

---

### Wild Magic Surge 🎲 (Wild Magic Subclass)

**Location**: Automatic on L1+ spell cast  
**Action**: Auto-triggered

| Step | What Happens |
|------|--------------|
| 1. Cast L1+ Spell | Any 1st level or higher spell |
| 2. DM Roll Option | DM can call for Surge |
| 3. Roll d100 | Random surge effect |
| 4. Apply Effect | Effect happens immediately |

**Notable Surge Effects**:
| d100 | Effect |
|------|--------|
| 01-02 | Roll on table every turn for 1 minute |
| 09-10 | Cast Fireball centered on self |
| 21-22 | All creatures within 30ft invisible 1 minute |
| 33-34 | Maximize next spell damage |
| 99-00 | Regain all spell slots |

---

### Bend Luck Button 🍀 (Wild Magic, Level 6+)

**Location**: SorcererResourceDisplay (Wild Magic)  
**Action**: `BEND_LUCK` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Any creature makes d20 roll you can see |
| 2. Popup | \"Bend Luck?\" prompt |
| 3. Resource Cost | 1 use (3/LR) |
| 4. Action Cost | Uses **Reaction** |
| 5. Roll | `1d4` |
| 6. Choose | Add OR subtract from target's roll |

**Dice Rolled**: 1d4 (±)  
**Enemy Save**: Modifies their roll  
**AI Reaction**: Cannot predict reaction

---

## AI Implementation Details

`NewAIController.js` handles the following Sorcerer-related logic:

```js
// Innate Sorcery tracking
if (sorcerer.innateSorcery?.active) {
  // Spell save DC is +1
  spell.saveDC += 1;
  // Spell attacks have advantage
  spellAttack.advantage = true;
}

// Metamagic considerations
// Careful Spell - allies auto-succeed
if (spell.metamagic?.includes('careful')) {
  const alliesToProtect = getAlliesInAoE(spell);
  alliesToProtect.forEach(ally => {
    ally.autoSucceedSpellSave = true;
  });
}

// Heightened Spell - disadvantage on save
if (spell.metamagic?.includes('heightened')) {
  primaryTarget.savingThrow.disadvantage = true;
}

// Quickened Spell restriction
if (turnState.castQuickenedSpell) {
  // Cannot cast L1+ spells with Action
  canCastLeveledSpell = false;
}

// Twinned spell validation
function canTwin(spell) {
  return spell.targets === 1 && 
         !spell.hasMultipleTargets &&
         spell.range !== 'self';
}

// Wild Magic Surge handling
if (sorcerer.subclass === 'wildMagic' && spell.level >= 1) {
  if (triggerSurge()) {
    const surgeRoll = rollD100();
    applySurgeEffect(surgeRoll, sorcerer);
  }
}

// AI uses Quickened for burst damage
if (target.hp < estimatedSpellDamage * 2) {
  // Quicken high damage spell to finish
  useQuickened = true;
}

// AI uses Twinned for efficiency
if (singleTargetSpell && validSecondTarget) {
  useTwinned = true;
}
```

## Data Structure
```js
sorceryPoints: { 
  max: level, 
  current: max,
  reset: 'longRest'
},
innateSorcery: {
  uses: { max: 2, current: 2, reset: 'longRest' },
  active: false,
  endRound: null
},
metamagic: ['quickened', 'twinned'], // Chosen options
metamagicUsedThisTurn: [], // Track for level 7+ limit
wildMagic: { // Wild Magic subclass
  surgeActive: false,
  lastSurgeRoll: null
},
bendLuck: { // Wild Magic level 6+
  uses: { max: 3, current: 3, reset: 'longRest' }
}
```

---
Next: Wizard MD.
