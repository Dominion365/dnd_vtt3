# XPHB Bard Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Bardic Inspiration dice, Magical Secrets.

## Base Class Features (All Levels)

### Level 1: Bardic Inspiration (Bonus Action)
d6 die to ally 60ft (see/hear). Use within 1hr on d20 failure. Uses = CHA (min 1)/LR.

**Die progression**:
| Level | Die |
|-------|-----|
| 1-4   | d6  |
| 5-9   | d8  |
| 10-14 | d10 |
| 15+   | d12 |

**Level 5 Font**: SR/LR regain, slot → 1 die.

**Level 18 Superior**: Initiative regain to 2.

### Level 1: Spellcasting
- **Cantrips**: 2 (CHA), +1 at 4/10
- **Prepared**: CHA mod + level
- Replace 1/level up
- Musical Instrument focus
- Recommended: Dancing Lights, Vicious Mockery, Charm Person, Healing Word, etc.

**Level 10 Magical Secrets**: New prepared from Cleric/Druid/Wizard lists.

### Level 2: Expertise (2 skills)
+2 more at 9.

### Level 2: Jack of All Trades
Half prof non-prof skills.

### Level 7: Countercharm (Reaction)
30ft ally fail Charm/Frightened → reroll Adv.

### Level 20: Words of Creation
Power Word Heal/Kill always prepared.

## Spell Slots Table
Full caster.

### Level 3: Bard Subclass (Popup: 4 options)

### Level 4/8/12/16: ASI/Feat

## Subclasses (Level 3 Popup)

### College of Dance
- **3**: Dancing Steps (Bonus: ally move half speed no OA)
- **6**: Leading Evasion (Bonus: Dodge + ally Disengage)
- **14**: Leading Evasion improved

### College of Glamour
Always: Command (6).
- **3**: Mantle of Inspiration (Bonus: temp HP + move half speed)
- **6**: Mantle of Majesty (Bonus: Command 1min)
- **14**: Unbreakable Majesty (charmed immune 1min)

### College of Lore
**Magical Secrets early** at 6 (2 spells any class).
- **3**: Cutting Words (Reaction: -d6 roll)
- **6**: Additional Magical Secrets
- **14**: Peerless Skill (+Bardic die ability check)

### College of Valor
- **3**: Bonus Proficiencies (Med armor, Martial weapons, shields)
- **6**: Extra Attack
- **14**: Battle Magic (Bonus Attack + cantrip)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Bardic Inspiration | Bonus | Uses available |

## Player Input Popups
1. **Level 1**: Expertise skills (any 3 choose 2)
2. **Level 3**: College choice
3. **Bardic**: Target selection
4. **Magical Secrets**: Spell choice from lists

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Bardic Inspiration Button 🎵

**Location**: BardResourceDisplay compact view  
**Action**: `BARDIC_INSPIRATION` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `bardicInspiration.uses.current >= 1` |
| 2. Target Selection | Select ally within 60ft who can see/hear you |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Resource Cost | Decrements Bardic Inspiration uses |
| 5. Grant Die | Ally receives inspiration die in their state |
| 6. Duration | Die lasts 1 hour or until used |

**Inspiration Die Usage (by inspired ally)**:
| Step | What Happens |
|------|--------------|
| 1. Trigger | Ally fails d20 Test |
| 2. Popup | "Use Bardic Inspiration?" prompt |
| 3. Roll Die | Roll `d6/d8/d10/d12` based on Bard level |
| 4. Add to Result | New total = original roll + die result |
| 5. Check Success | May turn failure into success |
| 6. Consume Die | Inspiration die removed |

**Die Size by Level**:
| Level | Die |
|-------|-----|
| 1-4 | d6 |
| 5-9 | d8 |
| 10-14 | d10 |
| 15+ | d12 |

**Dice Rolled**: None for Bard; Ally rolls d6/d8/d10/d12  
**Enemy Save**: None  
**AI Reaction**: Ally with inspiration has effective +3-6 to rolls

---

### Font of Inspiration Button 🔄 (Level 5+)

**Location**: BardResourceDisplay  
**Action**: `FONT_OF_INSPIRATION` dispatch

| Step | What Happens |
|------|--------------|
| 1. Short Rest | Regains all Bardic Inspiration uses |
| 2. OR Spell Slot | Spend spell slot to regain 1 use |
| 3. Action Cost | **Free** (during rest or any time) |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: None

---

### Cutting Words Button ✂️ (College of Lore)

**Location**: BardResourceDisplay (Lore subclass)  
**Action**: `CUTTING_WORDS` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Enemy within 60ft makes attack/ability/damage roll |
| 2. Popup | "Use Cutting Words?" prompt |
| 3. Action Cost | Uses **Reaction** |
| 4. Resource Cost | Decrements Bardic Inspiration uses |
| 5. Roll Die | Roll Bardic Inspiration die |
| 6. Subtract | Result subtracted from enemy's roll |
| 7. Check Miss/Fail | May turn hit into miss, success into failure |

**Dice Rolled**: d6/d8/d10/d12 (subtracted from enemy roll)  
**Enemy Save**: None (affects their roll)  
**AI Reaction**: Enemy attacks/checks are less reliable

---

### Mantle of Inspiration 👑 (College of Glamour)

**Location**: BardResourceDisplay (Glamour subclass)  
**Action**: `MANTLE_OF_INSPIRATION` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks Bardic Inspiration uses |
| 2. Action Cost | Uses **Bonus Action** |
| 3. Resource Cost | Decrements Bardic Inspiration uses |
| 4. Choose Targets | Select up to CHA mod creatures within 60ft |
| 5. Grant Temp HP | Each target gains `2 × level` temp HP |
| 6. Movement | Each can move half speed (no OA) |

**Dice Rolled**: None (flat temp HP)  
**Enemy Save**: None  
**AI Reaction**: Multiple allies get temp HP and free movement

---

### Countercharm Button 🛡️ (Level 7+)

**Location**: BardResourceDisplay  
**Action**: `COUNTERCHARM` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | Ally within 30ft fails Charmed/Frightened save |
| 2. Popup | "Use Countercharm?" prompt |
| 3. Action Cost | Uses **Reaction** |
| 4. Reroll | Ally rerolls with **Advantage** |
| 5. Take New Result | Uses new roll |

**Dice Rolled**: Ally rerolls save (with advantage - 2d20 take higher)  
**Enemy Save**: N/A  
**AI Reaction**: Charm/Fear effects less reliable vs party near Bard

---

### College of Valor: Battle Magic ⚔️🎵 (Level 14)

**Location**: Automatic after cantrip  
**Action**: Applied automatically

| Step | What Happens |
|------|--------------|
| 1. Cast Cantrip | Cast any cantrip as Action |
| 2. Bonus Attack | Can make one weapon attack as Bonus Action |
| 3. Attack Roll | `1d20 + STR/DEX + prof` |
| 4. Damage | Weapon damage dice |

**Dice Rolled**: Cantrip dice + weapon attack dice  
**Enemy Save**: Based on cantrip  
**AI Reaction**: None

---

### College of Dance: Dancing Steps 💃 (Level 3)

**Location**: BardResourceDisplay (Dance subclass)  
**Action**: `DANCING_STEPS` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Anytime |
| 2. Action Cost | Uses **Bonus Action** |
| 3. Select Ally | Choose ally within 30ft who can see you |
| 4. Ally Movement | Ally can move up to half their speed |
| 5. No OA | This movement doesn't provoke opportunity attacks |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: Ally repositioning without risk

---

### Peerless Skill 🌟 (College of Lore, Level 14)

**Location**: Automatic on ability check  
**Action**: Applied automatically

| Step | What Happens |
|------|--------------|
| 1. Trigger | Bard makes ability check |
| 2. Roll Check | Roll ability check normally |
| 3. If Needed | Can add Bardic Inspiration die |
| 4. Resource Cost | Uses one Bardic Inspiration use |
| 5. Add Result | Die result added to check |

**Dice Rolled**: d10/d12 (Bardic die at level 14+)  
**Enemy Save**: None  
**AI Reaction**: None

---

## AI Implementation Details

`NewAIController.js` handles the following Bard-related logic:

```js
// Bardic Inspiration tracking
if (ally.bardicInspiration?.die) {
  // Ally has inspiration die
  // Can use on failed d20 test
  if (allyRoll < DC && allyRoll + avgBardicDie >= DC) {
    // Likely to succeed with inspiration
    useBardicInspiration = true;
  }
}

// Cutting Words (Lore)
if (bard.subclass === 'lore' && bard.bardicInspiration.uses.current > 0) {
  // Can reduce enemy roll
  // Use on important attacks/saves
  if (enemyRoll > targetAC && enemyRoll - avgBardicDie <= targetAC) {
    useCuttingWords = true;
  }
}

// Mantle of Inspiration (Glamour)
if (bard.subclass === 'glamour') {
  // Grant temp HP and movement to multiple allies
  const tempHpAmount = 2 * bard.level;
  selectedAllies.forEach(ally => {
    ally.tempHp = Math.max(ally.tempHp, tempHpAmount);
    ally.bonusMovement = Math.floor(ally.speed / 2);
    ally.noOpportunityAttacks = true;
  });
}

// Countercharm
if (ally.failedSave?.type === 'charmed' || ally.failedSave?.type === 'frightened') {
  // Offer reroll with advantage
  if (bard.level >= 7 && distance(bard, ally) <= 30) {
    offerCountercharm = true;
  }
}

// AI Bard prioritization
// Give inspiration to:
// 1. Tank about to make important save
// 2. DPR about to make attack
// 3. Low success chance rolls

// Use Cutting Words on:
// 1. High damage attacks
// 2. Important enemy ability checks
// 3. Close-call attacks that might hit
```

## Data Structure
```js
bardicInspiration: { 
  die: 'd6', // 'd8', 'd10', 'd12' by level
  uses: { max: chaMod, current: chaMod, reset: 'longRest' }
},
fontOfInspiration: { // Level 5+
  shortRestRegain: true
},
cuttingWords: { // Lore
  enabled: true
},
mantleOfInspiration: { // Glamour
  enabled: true,
  tempHpAmount: 2 * level
},
countercharmUsed: false,
expertise: ['persuasion', 'performance'],
inspiredAllies: { // Track who has inspiration
  [allyId]: {
    die: 'd8',
    expiresAt: timestamp + 3600000 // 1 hour
  }
}
```

---
Next: Master implementation MD.
