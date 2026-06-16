# XPHB Spell System Implementation Plan

## Status: Phase 5 In Progress - Batch 1 Complete ✅

**Last Updated:** December 22, 2025

---

## Phase 1 Summary (COMPLETED)

### What Was Accomplished
1. ✅ Created `SpellEffectManager.js` with core effect management
2. ✅ Added `activeEffects` state to `gameState.js`
3. ✅ Added reducer actions to `combatReducer.js`:
   - `APPLY_BUFF` - Apply buff effects to allies
   - `APPLY_DEBUFF` - Apply debuff effects with saves
   - `APPLY_HEALING` - Heal targets
   - `REMOVE_EFFECT` - Remove expired effects
   - `CAST_UTILITY_SPELL` - Handle non-combat spells

### Files Modified
| File | Change |
|------|--------|
| `src/systems/SpellEffectManager.js` | NEW - Core spell effect definitions and utility functions |
| `src/context/GameContext/gameState.js` | Added `activeEffects: {}` |
| `src/context/GameContext/reducers/combatReducer.js` | Added APPLY_BUFF, APPLY_DEBUFF, APPLY_HEALING, REMOVE_EFFECT, CAST_UTILITY_SPELL |

---

## Phase 2: Integration ✅ COMPLETE

### Priority 1: Update SpellCastingSystem.js ✅
**File:** `src/systems/SpellCastingSystem.js`

Route spell execution based on `effectType`:
```javascript
import { getSpellEffectType, getSpellEffectDefinition, createSpellEffect, calculateHealing, EFFECT_TYPES } from './SpellEffectManager';

// In castSpell function:
const effectType = getSpellEffectType(spell);

switch (effectType) {
  case EFFECT_TYPES.BUFF:
    dispatch({ type: 'APPLY_BUFF', payload: { effect, targets, caster } });
    break;
  case EFFECT_TYPES.DEBUFF:
    // Roll saves, then dispatch
    dispatch({ type: 'APPLY_DEBUFF', payload: { effect, targets, caster, saveResults } });
    break;
  case EFFECT_TYPES.HEALING:
    const healingRolls = targets.map(() => calculateHealing(spell, caster, spellLevel));
    dispatch({ type: 'APPLY_HEALING', payload: { caster, targets, spellName, healingRolls } });
    break;
  case EFFECT_TYPES.UTILITY:
    dispatch({ type: 'CAST_UTILITY_SPELL', payload: { caster, spell, spellLevel } });
    break;
  default:
    // Existing damage spell logic
}
```

### Priority 2: Integrate Bonuses into Roll Helpers ✅
**File:** `src/utils/rollHelpers.js`

Add bonus calculation before attack rolls and saving throws:
```javascript
import { getTotalBonus, BONUS_TYPES } from '../systems/SpellEffectManager';

// In attack roll function:
const { total: blessBonus, rolls } = getTotalBonus(activeEffects, attackerId, BONUS_TYPES.ATTACK_ROLL);
attackTotal += blessBonus;

// In saving throw function:
const { total: saveBonus } = getTotalBonus(activeEffects, saverId, BONUS_TYPES.SAVING_THROW);
saveTotal += saveBonus;
```

### Priority 3: Effect Duration Processing ✅
**File:** `src/context/GameContext/reducers/combatReducer.js`

In `ADVANCE_TURN` case, add:
```javascript
// Process effect expirations
const currentRound = state.rightPanel?.round || 1;
// Dispatch EXPIRE_EFFECTS action to clean up expired buffs/debuffs
```

---

## Phase 3: Spell Definitions ✅ COMPLETE

### Spells Defined in SpellEffectManager.js

#### Level 0 (Cantrips) ✅
- [x] Fire Bolt (damage)
- [x] Sacred Flame (save for damage)
- [x] Toll the Dead (save for damage)
- [x] Eldritch Blast (damage, multiple beams)
- [x] Chill Touch (damage + no healing)
- [x] Ray of Frost (damage + slow)
- [x] Shocking Grasp (damage + no reactions)
- [x] Guidance (buff - 1d4 ability check)
- [x] Resistance (buff - 1d4 save)
- [x] Light (utility)

#### Level 1 ✅
- [x] Bless (buff - 1d4 attacks/saves)
- [x] Bane (debuff - -1d4 attacks/saves)
- [x] Cure Wounds (healing)
- [x] Healing Word (healing, bonus action)
- [x] Shield of Faith (buff - +2 AC)
- [x] Mage Armor (buff - set AC 13+DEX)
- [x] Shield (buff - reaction +5 AC)
- [x] Heroism (buff - immune fear, temp HP)
- [x] Guiding Bolt (damage + advantage)
- [x] Inflict Wounds (touch damage)
- [x] Magic Missile (auto-hit damage)
- [x] Burning Hands (cone damage)
- [x] Thunderwave (cube damage + push)
- [x] Chromatic Orb (damage, type choice)
- [x] Witch Bolt (sustained damage)
- [x] Hex (debuff - +1d6 damage)
- [x] Hunter's Mark (debuff - +1d6 damage)
- [x] Sleep (control)
- [x] Entangle (control)

#### Level 2 ✅
- [x] Aid (buff - +5 max HP)
- [x] Barkskin (buff - min AC 16)
- [x] Blur (buff - disadvantage to hit)
- [x] Mirror Image (buff - duplicates)
- [x] Invisibility (buff - invisible)
- [x] Hold Person (debuff - paralyzed)
- [x] Blindness/Deafness (debuff - blinded)
- [x] Spiritual Weapon (summon + damage)
- [x] Scorching Ray (multi-ray damage)
- [x] Shatter (AoE thunder damage)
- [x] Web (control)
- [x] Lesser Restoration (condition removal)
- [x] Prayer of Healing (mass healing)

#### Level 3 ✅
- [x] Haste (buff - extra action, +2 AC)
- [x] Slow (debuff - halved speed, -2 AC)
- [x] Fireball (AoE damage)
- [x] Lightning Bolt (line damage)
- [x] Spirit Guardians (aura damage)
- [x] Call Lightning (sustained AoE)
- [x] Hypnotic Pattern (control)
- [x] Fear (control)
- [x] Mass Healing Word (mass healing)

#### Level 4 ✅
- [x] Greater Invisibility (buff)
- [x] Banishment (control - remove from fight)
- [x] Death Ward (buff)
- [x] Ice Storm (AoE damage)
- [x] Polymorph (control)
- [x] Confusion (control)

#### Level 5 ✅
- [x] Mass Cure Wounds (mass healing)
- [x] Hold Monster (debuff - paralyzed)
- [x] Flame Strike (AoE damage)
- [x] Cone of Cold (AoE damage)
- [x] Cloudkill (sustained AoE damage)
- [x] Greater Restoration (condition removal)
- [x] Wall of Force (control)

#### Level 6+ ✅
- [x] Chain Lightning (bouncing damage)
- [x] Disintegrate (high damage)
- [x] Sunbeam (sustained line damage)
- [x] Heal (powerful healing)

---

## Phase 5: Expanded Spell Definitions - Batch 1 ✅ COMPLETE

### Paladin Smite Spells (8 spells)
- [x] Divine Favor
- [x] Thunderous Smite
- [x] Wrathful Smite
- [x] Searing Smite
- [x] Branding Smite
- [x] Blinding Smite
- [x] Staggering Smite
- [x] Banishing Smite

### Warlock Spells (7 spells)
- [x] Armor of Agathys
- [x] Arms of Hadar
- [x] Hellish Rebuke
- [x] Darkness
- [x] Hunger of Hadar
- [x] Vampiric Touch
- [x] Shadow of Moil

### Druid Spells (12 spells)
- [x] Produce Flame
- [x] Shillelagh
- [x] Thorn Whip
- [x] Goodberry
- [x] Moonbeam
- [x] Spike Growth
- [x] Pass Without Trace
- [x] Flame Blade
- [x] Heat Metal
- [x] Flaming Sphere
- [x] Plant Growth
- [x] Conjure Woodland Beings

### Cleric Spells (8 spells)
- [x] Command
- [x] Sanctuary
- [x] Silence
- [x] Beacon of Hope
- [x] Revivify
- [x] Guardian of Faith
- [x] Holy Weapon
- [x] Spirit Guardians (already existed, verified)

### Essential Utility Spells (6 spells)
- [x] Counterspell
- [x] Dispel Magic
- [x] Absorb Elements
- [x] Feather Fall
- [x] Fly
- [x] Suggestion
- [x] Mass Suggestion

### Ranger Spells (5 spells)
- [x] Ensnaring Strike
- [x] Hail of Thorns
- [x] Zephyr Strike
- [x] Lightning Arrow
- [x] Swift Quiver

### Batch 2: Wizard/Sorcerer & Bard Spells ✅ COMPLETE (50 spells)

#### Level 1 (6 spells)
- [x] Charm Person, Color Spray, Fog Cloud, Grease, Ray of Sickness, False Life

#### Level 2 (6 spells)
- [x] Acid Arrow, Levitate, Phantasmal Force, See Invisibility, Spider Climb, Enlarge/Reduce

#### Level 3 (6 spells)
- [x] Animate Dead, Bestow Curse, Gaseous Form, Sleet Storm, Stinking Cloud, Tongues

#### Level 4 (8 spells)
- [x] Arcane Eye, Blight, Evard's Black Tentacles, Fire Shield, Otiluke's Resilient Sphere, Stoneskin, Wall of Fire

#### Level 5 (5 spells)
- [x] Animate Objects, Dominate Person, Telekinesis, Teleportation Circle, Wall of Stone

#### Level 6 (5 spells)
- [x] Circle of Death, Eyebite, Flesh to Stone, Globe of Invulnerability, True Seeing

#### Level 7 (7 spells)
- [x] Delayed Blast Fireball, Finger of Death, Forcecage, Plane Shift, Prismatic Spray, Reverse Gravity, Teleport

#### Level 8 (5 spells)
- [x] Dominate Monster, Incendiary Cloud, Maze, Power Word Stun, Sunburst

#### Level 9 (5 spells)
- [x] Meteor Swarm, Power Word Kill, Time Stop, True Polymorph, Wish

#### Bard (5 spells)
- [x] Dissonant Whispers, Hideous Laughter, Vicious Mockery, Compulsion, Otto's Irresistible Dance

### Batch 3: Additional Druid & Bard Spells ✅ COMPLETE (~65 spells)

#### Druid Cantrips
- [x] Druidcraft, Create Bonfire, Primal Savagery, Infestation

#### Druid Level 1-2
- [x] Absorb Elements, Beast Bond, Earth Tremor, Ice Knife, Snare
- [x] Animal Messenger, Dust Devil, Earthbind, Gust of Wind, Skywrite, Warding Wind

#### Druid Level 3
- [x] Erupting Earth, Meld into Stone, Tidal Wave, Wall of Water
- [x] Water Breathing, Water Walk, Wind Wall

#### Druid Level 4-5
- [x] Blight, Control Water, Dominate Beast, Giant Insect
- [x] Grasping Vine, Hallucinatory Terrain, Locate Creature, Stone Shape
- [x] Antilife Shell, Awaken, Commune with Nature, Conjure Elemental
- [x] Contagion, Insect Plague, Maelstrom, Reincarnate, Tree Stride, Transmute Rock

#### Druid Level 6-8
- [x] Druid Grove, Primordial Ward, Sunburst, Tsunami

#### Bard Cantrips & Utility
- [x] Blade Ward, Friends, Minor Illusion, Prestidigitation, Thunderclap
- [x] Animal Friendship, Comprehend Languages, Detect Magic, Disguise Self
- [x] Identify, Longstrider, Silent Image, Speak with Animals

#### Bard Level 2-3
- [x] Calm Emotions, Crown of Madness, Detect Thoughts, Enhance Ability, Enthrall
- [x] Knock, Locate Object, Magic Mouth, Zone of Truth
- [x] Catnap, Enemies Abound, Major Image, Motivational Speech
- [x] Sending, Speak with Dead, Speak with Plants

### Remaining Batches (TODO)
- [ ] Batch 4: Situational/niche spells, remaining edge cases

---

## Phase 4: UI Integration ✅ COMPLETE

### Show Active Effects on Tokens ✅
**File:** `src/components/GameBoard/GameBoardRenderer.js`

Added functions:
- `drawActiveEffects()` - Renders buff/debuff icons above tokens
  - Displays up to 6 effect icons with spell-specific emojis
  - Shows duration countdown arcs
  - Pulses concentration effects with orange glow
  - Separates buffs (green), debuffs (red), and other effects
- `drawConcentrationIndicators()` - Shows concentration ring and spell name
  - Dashed pulsing orange ring around concentrating casters
  - Spell name label below token

Icon configurations for 30+ spells including:
- Bless, Bane, Shield of Faith, Mage Armor, Haste, Slow
- Hex, Hunter's Mark, Hold Person/Monster, Invisibility
- Heroism, Aid, Death Ward, Spirit Guardians, and more

### Show Active Effects in HUD ✅
**New Files Created:**
- `src/components/GauntletHUD/components/ActiveEffectsDisplay.jsx`
- `src/components/GauntletHUD/components/ActiveEffectsDisplay.css`

Features:
- Compact mode: Icon strip with concentration badge
- Full mode: Organized sections for buffs, debuffs, concentration
- Effect badges with spell icon, name, and duration
- Expandable details showing bonuses, conditions, timer bar
- Expiring effect pulse animation (≤2 rounds remaining)
- Concentration indicator with pulsing orange glow

### Targeting Intent Detection
**Already integrated in Phase 2:**
- `drawSpellTargetHighlighting()` in GameBoardRenderer.js
- Detects spell intent (healing/buff vs damage/debuff)
- Highlights valid targets (blue for allies, red for enemies)
- Shows friendly-fire warnings for wrong targets

---

## Architecture Reference

### State Structure
```javascript
// gameState.activeEffects
{
  "character-1": [
    {
      id: "Bless-1703244000000-abc123",
      spellName: "Bless",
      spellLevel: 1,
      casterId: "character-2",
      casterName: "Cleric",
      effectType: "buff",
      bonuses: [
        { type: "attackRoll", value: "1d4" },
        { type: "savingThrow", value: "1d4" }
      ],
      conditions: [],
      concentration: true,
      appliedRound: 1,
      expiresRound: 11,
      durationRounds: 10
    }
  ]
}
```

### Bonus Types
- `attackRoll` - Added to attack rolls (Bless, Bane)
- `savingThrow` - Added to saving throws (Bless, Bane, Resistance)
- `abilityCheck` - Added to ability checks (Guidance)
- `ac` - Added to AC (Shield of Faith, Shield, Haste)
- `damage` - Added to damage on hit (Hex, Hunter's Mark)
- `speed` - Modifies speed (Haste, Slow)
- `maxHP` - Increases max HP (Aid)
- `tempHP` - Grants temporary HP (Heroism)

---

## Testing Checklist

### Phase 2 Testing
- [ ] Cast Bless on 3 allies → verify buff applied
- [ ] Attack with blessed character → verify +1d4 to roll
- [ ] Make save with blessed character → verify +1d4 to roll
- [ ] Cast Cure Wounds → verify healing applied
- [ ] Cast Bane on enemies → verify saves are rolled
- [ ] Advance 10 turns → verify effects expire
- [ ] Break concentration → verify effect removed

### Known Issues to Fix
1. Bless currently damages instead of buffs (routing issue in SpellCastingSystem)
2. No visual indication of active effects on tokens
3. No bonus calculation integration in existing roll helpers
