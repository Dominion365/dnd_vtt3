# Wizard Implementation Task for Gauntlet Mode

## Overview
Implement the Wizard class into gameplay with full XPHB 2024 features. Wizards are INT-based spellcasters with a Spellbook system, Arcane Recovery, and 4 subclasses.

## Files to Create

### 1. `src/utils/wizardUtils.js`
Utility functions for Wizard mechanics:
- **Level Detection**: `getWizardLevel()`, `isWizard()`, `getSubclass()`
- **Arcane Recovery**: `getArcaneRecoverySlots()`, `canUseArcaneRecovery()`
- **Spellbook Management**: `getSpellbookSpells()`, `getMaxPreparedSpells()`, `canCopySpell()`
- **Subclass Helpers**:
  - Abjurer: `getArcaneWardMax()`, `rechargeArcaneWard()`
  - Diviner: `rollPortentDice()`, `getPortentDiceCount()`
  - Evoker: `getSculptSpellCount()`, `canOverchannel()`
  - Illusionist: `canUseIllusorySelf()`
- **High Level Features**: `getSpellMasterySpells()`, `getSignatureSpells()`

### 2. `src/components/GauntletHUD/components/WizardResourceDisplay.jsx`
HUD component showing:
- **Arcane Recovery**: Button with "🔮" icon, shows slots recoverable
- **Spellbook**: Quick access to spellbook management
- **Subclass-specific buttons**:
  - Abjurer: Arcane Ward HP display, Projected Ward button
  - Diviner: Portent dice display with values, Use Portent button
  - Evoker: Sculpt Spells indicator, Overchannel button
  - Illusionist: Illusory Self availability

### 3. `src/components/GauntletHUD/components/WizardResourceDisplay.css`
Arcane-themed styling:
- Base: Deep blue (#1a237e), arcane purple (#7b1fa2)
- Abjurer: Shield blue (#0288d1), protective glow
- Diviner: Eye gold (#ffc107), mystic purple (#9c27b0)
- Evoker: Fire orange (#ff5722), energy yellow (#ffeb3b)
- Illusionist: Shimmer silver (#90a4ae), ethereal cyan (#00bcd4)

### 4. `src/context/GameContext/reducers/combat/specialActions/wizardActionsReducer.js`
Action handlers (~12 actions):
- `ARCANE_RECOVERY` - Regain spell slots during short rest
- `MEMORIZE_SPELL` - Swap prepared spell during short rest (L5+)
- `ROLL_PORTENT_DICE` - Roll at long rest (Diviner)
- `USE_PORTENT` - Replace a d20 roll with stored portent
- `RECHARGE_ARCANE_WARD` - Cast abjuration to recharge (Abjurer)
- `PROJECTED_WARD` - Reaction: protect ally with ward (Abjurer L6+)
- `SCULPT_SPELLS` - Select allies to protect from AoE (Evoker)
- `OVERCHANNEL` - Maximize evocation damage (Evoker L14+)
- `ILLUSORY_SELF` - Reaction: negate attack (Illusionist L10+)
- `SET_SPELL_MASTERY` - Configure at-will spells (L18+)
- `SET_SIGNATURE_SPELLS` - Configure signature spells (L20)
- `RESTORE_WIZARD_RESOURCES` - Reset on rest

## Current State
- ✅ Base spellcasting system exists (SpellCastingSystem.js)
- ✅ Spell preparation UI exists (SpellPreparationPanel.jsx)
- ⬜ No Wizard-specific resource management
- ⬜ No subclass features implemented

## Key Features by Level

### Core Mechanics (All Wizards)
| Level | Feature | Implementation |
|-------|---------|----------------|
| 1 | Spellcasting | INT mod + level prepared from spellbook |
| 1 | Ritual Adept | Cast ritual spells from book without preparing |
| 1 | Arcane Recovery | SR: Regain slots = level/2 (no L6+), 1/LR |
| 2 | Scholar | Expertise in one INT skill |
| 3 | Subclass | Abjurer/Diviner/Evoker/Illusionist |
| 5 | Memorize Spell | SR: Replace 1 prepared spell |
| 18 | Spell Mastery | 2 at-will spells (L1 + L2) |
| 20 | Signature Spells | 2 L3 spells, 1/SR each free cast |

### Subclass Features

#### Abjurer (Protection/Counter-magic)
| Level | Feature | Effect |
|-------|---------|--------|
| 3 | Abjuration Savant | Half cost/time copying abjuration |
| 3 | Arcane Ward | HP shield = (level×2)+INT, recharges on abjuration cast |
| 6 | Projected Ward | Reaction: Ward protects ally 30ft |
| 10 | Improved Abjuration | L3+ abjuration recharges ward |
| 14 | Spell Resistance | Adv on saves vs spells, resist spell damage |

#### Diviner (Prediction/Fate)
| Level | Feature | Effect |
|-------|---------|--------|
| 3 | Divination Savant | Half cost/time copying divination |
| 3 | Portent | LR: Roll 2d20, store values, replace any d20 roll |
| 6 | Expert Divination | L2+ divination: regain lower slot on success |
| 10 | The Third Eye | BA: Choose darkvision/see invisible/detect evil |
| 14 | Greater Portent | Roll 3d20 instead of 2 |

#### Evoker (Damage/Blasting)
| Level | Feature | Effect |
|-------|---------|--------|
| 3 | Evocation Savant | Half cost/time copying evocation |
| 3 | Sculpt Spells | 1+spell level allies auto-succeed AoE saves |
| 6 | Potent Cantrip | Cantrips deal half on successful save |
| 10 | Empowered Evocation | +INT mod to evocation damage |
| 14 | Overchannel | Maximize L5- evocation damage, 1/LR free |

#### Illusionist (Deception/Misdirection)
| Level | Feature | Effect |
|-------|---------|--------|
| 3 | Illusion Savant | Half cost/time copying illusion |
| 3 | Improved Minor Illusion | Sound + image simultaneously |
| 6 | Malleable Illusions | Action: change illusion parameters |
| 10 | Illusory Self | Reaction: negate attack, 1/SR |
| 14 | Illusory Reality | Action: make illusion real 1 min |

## Data Structure
```js
// Character state for Wizard
{
  class: 'Wizard',
  level: 3,
  subclass: 'diviner', // or 'abjurer', 'evoker', 'illusionist'
  
  // Spellbook (all known spells)
  spellbook: ['magic-missile', 'shield', 'detect-magic', 'sleep', ...],
  
  // Currently prepared from spellbook
  preparedSpells: ['magic-missile', 'shield', 'fireball'],
  
  // Arcane Recovery (1/LR)
  arcaneRecoveryUsed: false,
  
  // Memorize Spell (1/SR, L5+)
  memorizeSpellUsed: false,
  
  // Abjurer subclass
  arcaneWard: {
    max: 10,     // (level × 2) + INT
    current: 10
  },
  
  // Diviner subclass
  portentDice: [14, 3], // Stored d20 values from long rest
  thirdEyeActive: null, // 'darkvision' | 'seeinvisible' | 'detectevil'
  
  // Evoker subclass
  overchannelUsed: false,
  
  // Illusionist subclass
  illusorySelfUsed: false,
  
  // High level features
  spellMastery: {       // Level 18+
    level1: 'shield',
    level2: 'misty-step'
  },
  signatureSpells: {    // Level 20
    spell1: { id: 'counterspell', used: false },
    spell2: { id: 'fireball', used: false }
  }
}
```

## Implementation Phases

### Phase 1: Core Wizard Utils
1. Create wizardUtils.js with level/class detection
2. Add Arcane Recovery calculations
3. Add spellbook/preparation helpers

### Phase 2: Arcane Recovery
1. Add ARCANE_RECOVERY action to reducer
2. Create slot selection popup UI
3. Track 1/LR usage

### Phase 3: Diviner Subclass
1. Portent dice rolling at long rest
2. Popup to use portent on any d20 roll
3. Store and track portent values

### Phase 4: Abjurer Subclass
1. Arcane Ward HP tracking
2. Auto-recharge on abjuration cast
3. Projected Ward reaction

### Phase 5: Evoker Subclass
1. Sculpt Spells ally selection
2. Potent Cantrip half damage
3. Empowered Evocation +INT
4. Overchannel max damage

### Phase 6: Illusionist Subclass
1. Improved Minor Illusion
2. Malleable Illusions action
3. Illusory Self reaction

### Phase 7: High Level Features
1. Memorize Spell (L5+)
2. Spell Mastery (L18+)
3. Signature Spells (L20)

### Phase 8: HUD Integration
1. Create WizardResourceDisplay component
2. Add subclass-specific sections
3. Integrate with GauntletPlayerHUD

## Action Types Summary
```js
WIZARD: [
  'ARCANE_RECOVERY',
  'MEMORIZE_SPELL',
  'ROLL_PORTENT_DICE',
  'USE_PORTENT',
  'RECHARGE_ARCANE_WARD',
  'PROJECTED_WARD',
  'SCULPT_SPELLS',
  'OVERCHANNEL',
  'ILLUSORY_SELF',
  'MALLEABLE_ILLUSION',
  'THE_THIRD_EYE',
  'SET_SPELL_MASTERY',
  'SET_SIGNATURE_SPELLS',
  'USE_SIGNATURE_SPELL',
  'RESTORE_WIZARD_RESOURCES'
]
```

## Styling Theme
- **Base Colors**: Deep blue (#1a237e), Arcane purple (#7b1fa2)
- **Abjurer**: Shield blue (#0288d1), Protective silver (#cfd8dc)
- **Diviner**: Eye gold (#ffc107), Mystic purple (#9c27b0)
- **Evoker**: Fire orange (#ff5722), Energy yellow (#ffeb3b)
- **Illusionist**: Shimmer silver (#90a4ae), Ethereal cyan (#00bcd4)

## Notes
- Wizard is the most spellbook-focused class - UI should emphasize spell management
- Portent (Diviner) is powerful reaction that can affect ANY d20 roll in the game
- Arcane Ward (Abjurer) acts as extra HP pool that regenerates
- Sculpt Spells (Evoker) allows safe AoE casting with allies
- Integration with existing SpellPreparationPanel for spellbook management
