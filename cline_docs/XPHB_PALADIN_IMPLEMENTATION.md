# XPHB Paladin Implementation Plan (Levels 1-20) for Gauntlet Mode

## Overview
Gauntlet players start at **Level 3**. Lay on Hands pool, Channel Divinity, smites.

## Base Class Features (All Levels)

### Level 1: Lay on Hands
Pool: 5 × level HP (LR).
Bonus Action touch: Restore HP from pool or 5HP remove Poisoned.

**Level 14 Restoring Touch**: Remove Blinded/Charmed/Deafened/Frightened/Paralyzed/Stunned (5HP/condition).

### Level 1: Spellcasting
- **Prepared Spells**: Half level (rounded up)
- CHA ability
- Holy Symbol focus
- Recommended: Heroism, Searing Smite
- Change 1/LR

**Level 2 Paladin's Smite**: Divine Smite always prepared, 1/LR no slot.

**Level 5 Faithful Steed**: Find Steed always prepared, 1/LR no slot.

### Level 1: Weapon Mastery
2 proficient weapons. Change LR.

### Level 2: Fighting Style (Feat choice)
Fighting Style feat or Blessed Warrior (+2 Cleric cantrips).

### Level 3: Channel Divinity (2 uses, 1/SR all/LR at 11)
- **Divine Sense** (Bonus, 10min): Detect Celestial/Fiend/Undead 60ft + consecrated/desecrated.

**Level 9 Abjure Foes** (Magic): CHA mod creatures 60ft WIS save Frightened 1min (limited actions).

### Level 6: Aura of Protection (10ft)
+CHA saves (min +1). Inactive Incapacitated.

**Level 10 Aura of Courage**: Immune Frightened in aura.

**Level 18 Aura Expansion**: 30ft.

### Level 11: Radiant Strikes
+1d8 Radiant Melee/Unarmed hit.

## Spell Slots Table
Half-caster progression.

### Level 3: Paladin Subclass (Popup: 4 options)

### Level 4/8/12/16: ASI/Feat

### Level 5: Extra Attack

## Subclasses (Level 3 Popup)

### Oath of Devotion
Always prepared: Protection from Evil/Good, Shield of Faith, Aid, Zone of Truth, Beacon of Hope, Dispel Magic, Freedom of Movement, Guardian of Faith, Commune, Flame Strike
- **3**: Sacred Weapon (Channel: +CHA attack 1min), Turn the Unholy (Undead/Fiends)
- **7**: Aura of Devotion (Charmed immune)
- **15**: Smite of Protection (Channel: temp HP)
- **20**: Holy Nimbus (30ft Radiant resist/damage)

### Oath of Glory
Always prepared: Guiding Bolt, Heroism, Enhance Ability, Magic Weapon, Haste, Protection from Energy, Compulsion, Freedom of Movement, Legend Lore, Yolande's Regal Presence
- **3**: Channel: +temp HP/enlarge self 1min
- **7**: Aura of Alacrity (+10 speed)
- **15**: Glorious Defense (Reaction: +AC)
- **20**: Living Legend (+prof all checks/attacks/saves)

### Oath of the Ancients
Always prepared: Ensnaring Strike, Speak with Animals, Misty Step, Moonbeam, Plant Growth, Protection from Energy, Ice Storm, Stoneskin, Commune with Nature, Tree Stride
- **3**: Nature's Wrath (Channel: Restrained), Turn the Faithless (Fey/Elementals)
- **7**: Aura of Warding (half spell damage)
- **15**: Undying Sentinel (1HP instead 0, 1/LR)
- **20**: Elder Champion (1/LR no death saves, regain HP)

### Oath of Vengeance
Always prepared: Bane, Hunter's Mark, Hold Person, Misty Step, Haste, Protection from Energy, Banishment, Dimension Door, Hold Monster, Scrying
- **3**: Vow of Enmity (Adv 1min), Abjure Enemy (Channel: Frightened/speed 0)
- **7**: Relentless Avenger (OA move on hit)
- **15**: Soul of Vengeance (+CHA attacks/turn)
- **20**: Avenging Angel (fly, Frightened charmed immune)

## Combat Availability
| Feature | Action Type | Availability |
|---------|-------------|--------------|
| Lay on Hands | Bonus | Pool available |
| Channel Divinity | Various | Uses available |

## Player Input Popups
1. **Level 2**: Fighting Style choice
2. **Level 3**: Oath choice
3. **Lay on Hands**: Target/condition choice
4. **Channel Divinity**: Effect choice

**Popup Specs**: Moveable, resizable, top HUD 180° rotate.

---

## HUD Button Gameplay Implementation

This section documents exactly what happens when players press ability buttons in the GauntletPlayerHUD.

### Lay on Hands Button 💚

**Location**: PaladinResourceDisplay compact view  
**Action**: `LAY_ON_HANDS` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks `layOnHands.current >= 1` |
| 2. Opens Popup | Target selection + healing amount slider |
| 3. Select Target | Self or ally within touch range |
| 4. Choose Amount | 1 to pool.current HP (or 5 for condition removal) |
| 5. Action Cost | Uses **Bonus Action** |
| 6. Apply Healing | Target gains selected HP |
| 7. Pool Update | Decrements pool by amount spent |

**Dice Rolled**: None (fixed healing amount)  
**Enemy Save**: None  
**AI Reaction**: None (ally healing)

#### Condition Removal (Level 14 Restoring Touch)

| Condition | Cost |
|-----------|------|
| Poisoned | 5 HP from pool |
| Blinded | 5 HP from pool |
| Charmed | 5 HP from pool |
| Deafened | 5 HP from pool |
| Frightened | 5 HP from pool |
| Paralyzed | 5 HP from pool |
| Stunned | 5 HP from pool |

---

### Divine Smite Button ⚔️✨

**Location**: Popup on melee hit  
**Action**: `DIVINE_SMITE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Trigger | After successful melee weapon hit |
| 2. Popup | "Use Divine Smite?" with slot selection |
| 3. Choose Slot | Select spell slot level (1-5) |
| 4. Resource Cost | Expends spell slot (1/LR free at level 2) |
| 5. Roll Damage | `2d8 + 1d8 per slot level above 1st` |
| 6. Bonus vs Undead/Fiend | +1d8 if target is Undead or Fiend |
| 7. Damage Type | Radiant |
| 8. Apply Damage | Added to weapon damage |

**Dice Rolled**: 
- 1st level: 2d8 Radiant
- 2nd level: 3d8 Radiant
- 3rd level: 4d8 Radiant
- 4th level: 5d8 Radiant
- 5th level: 6d8 Radiant (max)
- +1d8 vs Undead/Fiend

**Enemy Save**: None (on hit)  
**AI Reaction**: AI cannot prevent smite damage

---

### Channel Divinity: Divine Sense 🔍

**Location**: PaladinResourceDisplay  
**Action**: `CHANNEL_DIVINE_SENSE` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks Channel Divinity uses |
| 2. Action Cost | Uses **Bonus Action** |
| 3. Resource Cost | Decrements Channel Divinity uses |
| 4. Duration | 10 minutes |
| 5. Effect | Highlights Celestials/Fiends/Undead within 60ft |
| 6. UI Update | Enemy tokens get type indicator overlay |

**Dice Rolled**: None  
**Enemy Save**: None  
**AI Reaction**: None (detection only)

---

### Channel Divinity: Abjure Foes 😨 (Level 9)

**Location**: PaladinResourceDisplay  
**Action**: `CHANNEL_ABJURE_FOES` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks Channel Divinity uses |
| 2. Target Selection | Select up to CHA modifier creatures within 60ft |
| 3. Action Cost | Uses **Magic Action** |
| 4. Resource Cost | Decrements Channel Divinity uses |
| 5. Calculate DC | `DC = 8 + proficiency + CHA modifier` |
| 6. Each Target Saves | Target rolls `1d20 + WIS modifier` |
| 7. On Failed Save | Target gains `'frightened'` condition (1 minute) |
| 8. Frightened Effect | Speed 0, can only take specified actions |

**Dice Rolled**: Enemies roll 1d20 WIS save  
**Enemy Save**: WIS save vs DC 8 + prof + CHA  
**AI Reaction**:
- Frightened enemies: Speed 0, limited actions
- Cannot willingly move closer to Paladin
- Disadvantage on attacks/checks while Paladin visible

---

### Oath of Devotion: Sacred Weapon ✨⚔️

**Location**: PaladinResourceDisplay (Devotion subclass)  
**Action**: `SACRED_WEAPON` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks Channel Divinity uses |
| 2. Action Cost | Uses **Bonus Action** |
| 3. Resource Cost | Decrements Channel Divinity uses |
| 4. Duration | 1 minute |
| 5. Effect | Weapon gains +CHA to attack rolls |
| 6. Light | Weapon emits bright light 20ft |

**Dice Rolled**: None (adds flat CHA bonus)  
**Enemy Save**: None  
**AI Reaction**: None

---

### Oath of Vengeance: Vow of Enmity 🎯

**Location**: PaladinResourceDisplay (Vengeance subclass)  
**Action**: `VOW_OF_ENMITY` dispatch

| Step | What Happens |
|------|--------------|
| 1. Button Press | Checks Channel Divinity uses |
| 2. Target Selection | Select one enemy within 30ft |
| 3. Action Cost | Uses **Bonus Action** |
| 4. Resource Cost | Decrements Channel Divinity uses |
| 5. Duration | 1 minute or until target drops to 0 HP |
| 6. Effect | Advantage on all attack rolls vs target |

**Dice Rolled**: None (grants advantage - roll 2d20 take highest)  
**Enemy Save**: None  
**AI Reaction**: AI may attempt to protect vowed target

---

### Aura of Protection 🛡️ (Passive)

**Location**: Automatic passive effect  
**Action**: Applied automatically to saves

| Step | What Happens |
|------|--------------|
| 1. Trigger | Any ally within 10ft (30ft at 18) makes saving throw |
| 2. Check Active | Paladin not Incapacitated |
| 3. Calculate Bonus | +CHA modifier (minimum +1) |
| 4. Apply Bonus | Added to ally's saving throw |

**Dice Rolled**: None (flat bonus)  
**Enemy Save**: N/A  
**AI Reaction**: AI may try to incapacitate Paladin to remove aura

---

## AI Implementation Details

`NewAIController.js` handles the following Paladin-related logic:

```js
// Frightened from Abjure Foes
if (enemy.conditions?.includes('frightened')) {
  const frightenerId = enemy.conditionSources?.frightened?.source;
  // Speed is 0
  enemy.speed = 0;
  // Cannot move closer
  pathfinding.avoidEntity(frightenerId);
  // Disadvantage while frightener visible
  if (canSee(frightenerId)) {
    attackRoll.disadvantage = true;
    abilityChecks.disadvantage = true;
  }
}

// Aura of Protection check for allies
if (ally.isNearPaladin && !paladin.conditions?.includes('incapacitated')) {
  savingThrow.bonus += paladin.chaMod;
}

// Vow of Enmity tracking
if (paladin.vowTarget === target.id) {
  attackRoll.advantage = true;
}

// AI prioritization
if (target.type === 'paladin' && target.layOnHands.current > 20) {
  // Focus paladin to prevent group healing
  targetPriority += 1;
}

// Divine Smite AI decision (for NPC paladins)
if (attackHit && target.hp < smiteDamageEstimate) {
  // Smite to finish off target
  useSmite = true;
  smiteLevel = minSlotToKill;
}
```

## Data Structure
```js
layOnHands: { 
  pool: 5 * level, 
  current: pool,
  reset: 'longRest' 
},
features: [{
  name: 'Channel Divinity',
  id: 'channel-divinity',
  uses: { max: 2, current: 2, reset: 'shortRest' } // 1/SR at level 11
}],
auras: {
  protection: { range: 10, bonus: chaMod }, // 30 at level 18
  courage: { range: 10, effect: 'frightenedImmune' } // level 10+
},
vowTarget: null, // Vengeance Vow of Enmity target
sacredWeapon: {
  active: false,
  weaponId: null,
  endRound: null
}
```

---
Next: Ranger MD.
