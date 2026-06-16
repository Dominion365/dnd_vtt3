# Paladin, Monk, and Druid Implementation Task

## Overview
This document outlines the remaining features needed to complete the XPHB 2024 implementation for Paladin, Monk, and Druid classes.

## ✅ IMPLEMENTATION COMPLETED (12/29/2025)

### Summary of Implemented Features

**Paladin:**
- ✅ `AURA_OF_PROTECTION` - Passive +CHA to saves (L6)
- ✅ `RADIANT_STRIKES` - +1d8 radiant on melee (L11)
- ✅ `SACRED_WEAPON` - Devotion Channel Divinity
- ✅ `VOW_OF_ENMITY` - Vengeance Channel Divinity
- ✅ `DIVINE_SENSE` - Detection (L3)
- ✅ `ABJURE_FOES` - Frighten multiple targets (L9)
- ✅ `RESTORE_PALADIN_RESOURCES` - Short/Long rest recovery

**Monk:**
- ✅ `UNCANNY_METABOLISM` - Recovery at 0 FP (L2)
- ✅ `OPEN_HAND_TECHNIQUE` - Flurry effects (Open Hand)
- ✅ `SHADOW_STEP` - 60ft teleport (Shadow)
- ✅ `HANDS_OF_HEALING` - Heal allies (Mercy)
- ✅ `HANDS_OF_HARM` - Damage + poison (Mercy)
- ✅ `ELEMENTAL_BURST` - AoE damage (Elements)
- ✅ `RESTORE_MONK_RESOURCES` - Short/Long rest recovery

**Druid:**
- ✅ `PRIMAL_STRIKE` - Magic Wild Shape attacks (L5)
- ✅ `IMPROVED_CIRCLE_FORMS` - Higher CR beasts (Moon L6)
- ✅ `LAND'S_AID` - Plant Growth healing (Land L3)
- ✅ `TWINKLING_CONSTELLATIONS` - Free constellation change (Stars L10)
- ✅ `AQUATIC_AFFINITY` - Swim speed/water breathing (Sea L6)
- ✅ `ELEMENTAL_WILD_SHAPE` - Elemental forms (L10)

---

## PALADIN (~75% Complete)

### ✅ Currently Implemented
- `DIVINE_SMITE` - Radiant damage on hit (2d8 + 1d8/slot level, +1d8 vs undead/fiend)
- `LAY_ON_HANDS` - Heal from pool (5 × level HP)
- `RESTORE_LAY_ON_HANDS` - Long rest restoration

### ❌ Missing Core Features

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `CHANNEL_DIVINE_SENSE` | 3 | High | Bonus action, detect celestials/fiends/undead 60ft |
| `CHANNEL_ABJURE_FOES` | 9 | Medium | Magic action, CHA mod creatures WIS save or frightened |
| `AURA_OF_PROTECTION` | 6 | High | Passive +CHA to saves for allies within 10ft (30ft at L18) |
| `AURA_OF_COURAGE` | 10 | Medium | Passive immunity to frightened in aura |
| `RADIANT_STRIKES` | 11 | High | +1d8 radiant on melee/unarmed hit |
| `LAY_ON_HANDS_CONDITION` | 14 | Medium | Spend 5HP from pool to cure conditions |

### ❌ Missing Oath of Devotion
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `SACRED_WEAPON` | 3 | High | Channel Divinity: +CHA to attacks for 1 min |
| `TURN_THE_UNHOLY` | 3 | Medium | Channel Divinity: Turn undead and fiends |
| `AURA_OF_DEVOTION` | 7 | Medium | Charmed immunity in aura |
| `SMITE_OF_PROTECTION` | 15 | Low | Channel Divinity: Grant temp HP |
| `HOLY_NIMBUS` | 20 | Low | 30ft radiant aura |

### ❌ Missing Oath of Vengeance
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `VOW_OF_ENMITY` | 3 | High | Channel Divinity: Advantage vs one target for 1 min |
| `ABJURE_ENEMY` | 3 | Medium | Channel Divinity: Frighten + speed 0 |
| `RELENTLESS_AVENGER` | 7 | Medium | Move on opportunity attack hit |
| `SOUL_OF_VENGEANCE` | 15 | Low | +CHA attacks/turn vs vowed target |
| `AVENGING_ANGEL` | 20 | Low | Fly, frightened immunity |

### ❌ Missing Oath of Glory & Ancients
- Similar pattern of Channel Divinity options and aura features

### Implementation Priority for Paladin
1. `AURA_OF_PROTECTION` - Core passive, applies to all allies
2. `RADIANT_STRIKES` - L11 damage boost
3. `SACRED_WEAPON` and `VOW_OF_ENMITY` - Most common subclass Channel Divinities
4. `CHANNEL_DIVINE_SENSE` - Detection utility
5. `CHANNEL_ABJURE_FOES` - L9 crowd control

---

## MONK (~65% Complete)

### ✅ Currently Implemented
- `SPEND_FOCUS_POINTS` / `RESTORE_FOCUS_POINTS` - Resource management
- `FLURRY_OF_BLOWS` - 2-3 bonus action attacks (1 FP)
- `PATIENT_DEFENSE` - Dodge + Disengage (1 FP, temp HP at L10+)
- `STEP_OF_THE_WIND` - Dash + Disengage (1 FP)
- `STUNNING_STRIKE` - Stun on hit (1 FP, CON save)
- `DEFLECT_ATTACKS` - Reduce BPS damage (redirect for 1 FP)

### ❌ Missing Core Features

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `UNCANNY_METABOLISM` | 2 | Medium | 0 FP: Regain level FP + end condition |
| `SLOW_FALL` | 4 | Low | Reduce fall damage (Reaction) |
| `SELF_RESTORATION` | 10 | Medium | End charmed/frightened as action (no FP) |
| `PERFECT_FOCUS` | 15 | Medium | If <4 FP at initiative, regain to 4 |
| `SUPERIOR_DEFENSE` | 18 | Low | 1 FP for BPS resistance 1 round |
| `BODY_AND_MIND` | 20 | Low | +4 DEX and WIS (max 26) |

### ❌ Missing Way of the Open Hand
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `OPEN_HAND_TECHNIQUE` | 3 | High | Flurry: knock prone/push 15ft/no reactions |
| `WHOLENESS_OF_BODY` | 6 | Medium | Bonus action regain 3x level HP (1/LR) |
| `FLEET_STEP` | 11 | Medium | Step of Wind: +10ft, provokes OA vs you disadvantage |
| `QUIVERING_PALM` | 17 | Low | FP: Touch creature, can reduce to 0 or 10d12 |

### ❌ Missing Way of Shadow
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `SHADOW_ARTS` | 3 | High | Cast darkness/silence/etc. for 2 FP |
| `SHADOW_STEP` | 6 | High | Teleport 60ft dim light to dim light (bonus) |
| `CLOAK_OF_SHADOWS` | 11 | Medium | Invisible in dim light/darkness |
| `OPPORTUNIST` | 17 | Low | Reaction attack when ally hits within 5ft |

### ❌ Missing Way of the Elements
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `ELEMENTAL_ATTUNEMENT` | 3 | High | Minor elemental effects |
| `ELEMENTAL_BURST` | 3 | High | 2 FP: 20ft radius DEX save damage |
| `STRIDE_OF_THE_ELEMENTS` | 6 | Medium | Fly/swim speed = walk |
| `ELEMENTAL_EPITOME` | 17 | Low | Damage on Flurry, flight, etc. |

### ❌ Missing Way of Mercy
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `HANDS_OF_HARM` | 3 | High | 1 FP: Add martial die necrotic + poisoned |
| `HANDS_OF_HEALING` | 3 | High | 1 FP: Heal martial die + WIS |
| `PHYSICIANS_TOUCH` | 6 | Medium | Cure conditions with healing |
| `HAND_OF_ULTIMATE_MERCY` | 17 | Low | Revive dead creature |

### Implementation Priority for Monk
1. `OPEN_HAND_TECHNIQUE` - Core Open Hand subclass feature
2. `SHADOW_STEP` - Core Shadow subclass feature
3. `HANDS_OF_HARM` / `HANDS_OF_HEALING` - Core Mercy subclass
4. `ELEMENTAL_BURST` - Core Elements subclass
5. `UNCANNY_METABOLISM` - L2 recovery feature
6. `SELF_RESTORATION` - L10 condition removal

---

## DRUID (~70% Complete)

### ✅ Currently Implemented
- Wild Shape (Enter/Exit/Restore in shapeshiftReducer)
- `WILD_RESURGENCE` - Spell slot for Wild Shape use (L5+)
- **Circle of Stars**: Starry Form, Archer Attack, Cosmic Omen, Full of Stars Nova
- **Circle of the Moon**: Moon Heal, Moonlight Step
- **Circle of the Land**: Natural Recovery, Nature's Sanctuary
- **Circle of the Sea**: Wrath of the Sea
- Resource restoration for all circles

### ❌ Missing Core Features

| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `PRIMAL_STRIKE` | 5 | High | Wild Shape attacks count as magical |
| `ELEMENTAL_WILD_SHAPE` | 10 | Medium | Transform into elementals |
| `ARCHDRUID` | 18 | Low | At-will Wild Shape, ignore components |
| `BEAST_SPELLS` | 18 | Low | Cast spells while in Wild Shape |

### ❌ Missing Circle of Stars
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `TWINKLING_CONSTELLATIONS` | 10 | Medium | Free constellation change, +speed/fly |
| `STAR_FLARE` | 14 | Medium | Reaction: Teleport damaged ally 30ft |

### ❌ Missing Circle of the Moon
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `IMPROVED_CIRCLE_FORMS` | 6 | High | Higher CR beasts |
| `THOUSAND_FORMS` | 14 | Low | At-will Alter Self |

### ❌ Missing Circle of the Land
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `LAND'S_AID` | 3 | High | Heal allies in Plant Growth area |
| `UNIFIED_WITH_NATURE` | 14 | Low | Cast land spell free 1/LR |

### ❌ Missing Circle of the Sea
| Feature | Level | Priority | Notes |
|---------|-------|----------|-------|
| `AQUATIC_AFFINITY` | 6 | Medium | Swim speed, water breathing |
| `STORMBORN` | 10 | Medium | Fly 60ft outdoors |
| `OCEANIC_GIFT` | 14 | Low | 1/LR revive at 1HP underwater |

### Implementation Priority for Druid
1. `PRIMAL_STRIKE` - L5 magic attacks in Wild Shape
2. `IMPROVED_CIRCLE_FORMS` - Moon Druid CR limits
3. `LAND'S_AID` - Land Druid healing
4. `TWINKLING_CONSTELLATIONS` - Stars constellation improvements
5. `AQUATIC_AFFINITY` - Sea Druid mobility
6. `ELEMENTAL_WILD_SHAPE` - L10+ elemental forms

---

## Summary Table

| Class | Current % | High Priority Actions | Estimated Effort |
|-------|-----------|----------------------|------------------|
| **Paladin** | ~75% | Aura of Courage, Turn the Unholy, Subclass auras | Low |
| **Monk** | ~85% | Self-Restoration, Perfect Focus | Low |
| **Druid** | ~85% | Archdruid, Beast Spells | Low |

## Files to Modify

### Paladin
- `src/context/GameContext/reducers/combat/specialActions/paladinActionsReducer.js`
- `src/utils/paladinUtils.js`
- `src/components/GauntletHUD/components/PaladinResourceDisplay.jsx`

### Monk  
- `src/context/GameContext/reducers/combat/specialActions/monkActionsReducer.js`
- `src/utils/monkUtils.js`
- `src/components/GauntletHUD/components/FocusPointsDisplay.jsx`

### Druid
- `src/context/GameContext/reducers/combat/specialActions/druidActionsReducer.js`
- `src/context/GameContext/reducers/combat/specialActions/shapeshiftReducer.js`
- `src/utils/druidUtils.js`
- `src/components/GauntletHUD/components/DruidResourceDisplay.jsx`

---

## Implementation Order (Recommended)

### ✅ Phase 1: Core Class Features (COMPLETE)
1. ✅ Paladin `AURA_OF_PROTECTION` (passive save bonus)
2. ✅ Paladin `RADIANT_STRIKES` (L11 damage)
3. ✅ Druid `PRIMAL_STRIKE` (magic Wild Shape attacks)
4. ✅ Monk `UNCANNY_METABOLISM` (L2 recovery)

### ✅ Phase 2: Subclass Essentials (COMPLETE)
1. ✅ Paladin `SACRED_WEAPON` + `VOW_OF_ENMITY` (Devotion/Vengeance)
2. ✅ Monk `OPEN_HAND_TECHNIQUE` (Open Hand)
3. ✅ Monk `SHADOW_STEP` (Shadow)
4. ✅ Druid `IMPROVED_CIRCLE_FORMS` (Moon CR limits)

### ✅ Phase 3: Additional Subclass Features (COMPLETE)
1. ✅ Monk `HANDS_OF_HARM` / `HANDS_OF_HEALING` (Mercy)
2. ✅ Monk `ELEMENTAL_BURST` (Elements)
3. ✅ Paladin Channel Divinity options (`DIVINE_SENSE`, `ABJURE_FOES`)
4. ✅ Druid remaining circle features (`LAND'S_AID`, `TWINKLING_CONSTELLATIONS`, `AQUATIC_AFFINITY`, `ELEMENTAL_WILD_SHAPE`)

### ✅ Phase 4: High-Level Features (COMPLETE)
1. ✅ Paladin L15-20 features (Aura of Courage, Smite of Protection, Holy Nimbus, Avenging Angel)
2. ✅ Monk L15-20 features (Perfect Focus, Superior Defense, Quivering Palm, Opportunist, Elemental Epitome, Body and Mind)
3. ✅ Druid L14-20 features (Star Flare, Thousand Forms, Archdruid, Beast Spells, Unified with Nature, Stormborn, Oceanic Gift)

## 🎉 ALL PHASES COMPLETE! (12/29/2025)

All Paladin, Monk, and Druid class features have been implemented for XPHB 2024.
