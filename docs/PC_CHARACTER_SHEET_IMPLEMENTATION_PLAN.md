# D&D 5e Player Character Sheet - Implementation Plan

**Document Version:** 1.0  
**Date:** 2025-11-09  
**Status:** Implementation Specification  
**Based On:** Foundry VTT D&D 5e System v5.1.10

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Feature Analysis from Foundry VTT](#feature-analysis-from-foundry-vtt)
3. [Data Model Design](#data-model-design)
4. [Component Architecture](#component-architecture)
5. [State Management & Reactivity](#state-management--reactivity)
6. [Equipment & Stat Calculation System](#equipment--stat-calculation-system)
7. [Spell Management System](#spell-management-system)
8. [Macro & Dice Integration](#macro--dice-integration)
9. [Tab System Design](#tab-system-design)
10. [Implementation Phases](#implementation-phases)

---

## Executive Summary

This document specifies the implementation of a comprehensive D&D 5e player character sheet system for the VTT, based on analysis of the Foundry VTT D&D 5e implementation found in [`assets/ruleset/dnd5e`](assets/ruleset/dnd5e).

### Core Requirements

- **Full D&D 5e Compliance**: Ability scores, skills, saves, proficiencies, equipment, spells
- **Dynamic Stat Calculation**: AC, HP, attack bonuses calculated from equipment and abilities
- **Macro Support**: Clickable attacks, abilities, and spells with dice integration
- **Tabbed Interface**: Character Details, Inventory, Spells, Features, Biography
- **Class Progression**: Support for multiclassing, leveling, and class features
- **Equipment Management**: Inventory with drag-drop, equip/unequip, automatic stat bonuses

### Key Differentiators from Monster Sheets

- **Editable Stats**: Players modify ability scores, class levels, equipment
- **Spell Preparation**: Prepare/unprepare spells, track spell slots
- **Inventory System**: Weight, currency, attunement, containers
- **Character Progression**: XP tracking, level advancement, feat selection
- **Custom Macros**: User-defined attacks and abilities

---

## Feature Analysis from Foundry VTT

### Templates Analyzed

From [`assets/ruleset/dnd5e/templates/actors`](assets/ruleset/dnd5e/templates/actors):

1. **[`character-header.hbs`](assets/ruleset/dnd5e/templates/actors/character-header.hbs:1)** - Character name, level, class, XP, inspiration, rest buttons
2. **[`character-sidebar.hbs`](assets/ruleset/dnd5e/templates/actors/character-sidebar.hbs:1)** - Portrait, AC, initiative, speed, proficiency, HP, hit dice, death saves, favorites
3. **[`character-ability-scores.hbs`](assets/ruleset/dnd5e/templates/actors/character-ability-scores.hbs:1)** - Six ability scores with modifiers
4. **[`tabs/character-details.hbs`](assets/ruleset/dnd5e/templates/actors/tabs/character-details.hbs:1)** - Skills, tools, saves, background, senses, resistances
5. **[`tabs/character-inventory.hbs`](assets/ruleset/dnd5e/templates/actors/tabs/character-inventory.hbs:1)** - Encumbrance, containers, items
6. **[`tabs/character-features.hbs`](assets/ruleset/dnd5e/templates/actors/tabs/character-features.hbs:1)** - Class features, racial traits
7. **[`parts/actor-spellbook.hbs`](assets/ruleset/dnd5e/templates/actors/parts/actor-spellbook.hbs:1)** - Spell slots, prepared spells, spell lists by level
8. **[`tabs/character-biography.hbs`](assets/ruleset/dnd5e/templates/actors/tabs/character-biography.hbs:1)** - Personality, ideals, bonds, flaws, appearance, biography

### Key Features Identified

#### Header Features
- Editable character name
- Class display with level
- Inspiration toggle
- Epic Boons tracker (2024 rules)
- XP bar with current/max
- Short/Long Rest buttons

#### Sidebar Features
- Portrait (toggle between token/artwork)
- **AC Badge** with config button
- **Exhaustion Pips** (0-6 levels)
- **Initiative** with bonus and config
- **Speed** (walk/fly/swim/climb/burrow)
- **Proficiency Bonus** (auto-calculated)
- **HP Bar** (current/max/temp/tempmax)
- **Hit Dice Tracker** (by class)
- **Death Saves** (successes/failures)
- **Favorites** - Pinned attacks, spells, abilities

#### Details Tab
- **Skills** (18 skills) with proficiency toggles, ability assignment, passive scores
- **Tools** with proficiency levels
- **Saving Throws** with proficiency toggles
- **Background Pill** - Species/race, size, background
- **Senses** - Darkvision, blindsight, etc.
- **Damage Resistances** - Organized pills
- **Damage Immunities** - Separate from condition immunities
- **Condition Immunities** - Rosa shield icon
- **Damage Vulnerabilities** - Red pills
- **Damage Modification** - Complex DR/resistance rules
- **Armor Proficiencies**
- **Weapon Proficiencies**
- **Languages**

#### Inventory Tab
- **Currency** (CP, SP, EP, GP, PP)
- **Attunement Tracker** (current/max)
- **Encumbrance Bar** with breakpoints
- **Item Filters** (Action, Bonus Action, Reaction, Equipped)
- **Item Sections** (Weapons, Equipment, Consumables, Tools, Containers, Loot)
- **Weight Column**
- **Quantity Column**
- **Uses/Charges Column**
- **Usage Column** (activation type)
- **Equip Toggle** per item
- **Attunement Icons**

#### Spells Tab
- **Spellcasting Ability Dropdown**
- **Spell DC** (auto-calculated)
- **Spell Level Dropdowns** (for multiclass)
- **Spell Filters** (Action, Bonus, Reaction, Concentration, Ritual, Prepared)
- **Spell Slots** by level (1-9) with current/max
- **Spell Slot Override** buttons
- **Prepared Spell Count**
- **Cantrips** (level 0)
- **Spell Lists by Level** with:
  - Prepare toggle
  - Spell components (V, S, M)
  - School icon
  - Activation time
  - Target/Range
  - Limited uses (if applicable)

#### Features Tab
- **Class Display Pills** with level selector
- **Subclass** with add button
- **Class Features** organized by source
- **Racial Traits**
- **Feats**
- **Action Filters** (Action, Bonus Action, Reaction)

#### Biography Tab
- **Characteristics** (Alignment, Faith, Age, Height, Weight, Eyes, Skin, Hair)
- **Personality Traits**
- **Ideals**
- **Bonds**
- **Flaws**
- **Appearance**
- **Biography** (rich text editor)

---

## Data Model Design

### Player Character Data Structure

See the comprehensive TypeScript interface definitions in the full document for:
- [`PlayerCharacter`](docs/PC_CHARACTER_SHEET_IMPLEMENTATION_PLAN.md:185) - Main character data
- [`AbilityScore`](docs/PC_CHARACTER_SHEET_IMPLEMENTATION_PLAN.md:260) - Ability score with mods
- [`InventoryData`](docs/PC_CHARACTER_SHEET_IMPLEMENTATION_PLAN.md:450) - Full inventory system
- [`SpellSlotsData`](docs/PC_CHARACTER_SHEET_IMPLEMENTATION_PLAN.md:680) - Spell slot tracking
- And many more sub-types...

---

## Component Architecture

### Component Hierarchy

```
src/components/CharacterSheet/
├── CharacterSheetWindow.jsx               # Main draggable window
│   ├── CharacterSheetHeader.jsx           # Name, level, XP, rest buttons
│   ├── CharacterSheetSidebar.jsx          # Portrait, core stats, HP, favorites
│   ├── AbilityScores.jsx                  # 6 ability score boxes
│   ├── CharacterSheetTabs.jsx             # Tab navigation
│   └── CharacterSheetContent.jsx          # Content area
│       ├── DetailsTab/
│       ├── InventoryTab/
│       ├── SpellsTab/
│       ├── FeaturesTab/
│       └── BiographyTab/
├── config/                                # Config dialogs
├── shared/                                # Reusable components
└── CharacterSheet.css
```

---

## Implementation Phases

### Phase 1: Core Data Model & State (Week 1)
- Define PlayerCharacter data model
- Extend GameContext with PC state
- Implement state actions
- Add localStorage persistence

### Phase 2: Character Sheet Window & Header (Week 2)
- Create draggable/resizable window
- Implement header with XP, rest buttons

### Phase 3: Sidebar & Core Stats (Week 3)
- Portrait, AC, HP, Initiative
- Death saves, exhaustion

### Phase 4: Ability Scores (Week 4)
- Six ability scores with rolls
- Integrate with dice system

### Phase 5-6: Details Tab (Weeks 5-6)
- Skills, saves, tools
- Background, traits, proficiencies

### Phase 7-8: Inventory Tab (Weeks 7-8)
- Full inventory with equipment
- Encumbrance, attunement
- Equipment stat bonuses

### Phase 9-10: Spells Tab (Weeks 9-10)
- Spell slot tracking
- Spell preparation
- Spell casting with dice

### Phase 11: Features Tab (Week 11)
- Class features, racial traits
- Feature uses tracking

### Phase 12: Biography Tab (Week 12)
- Personality fields
- Biography editor

### Phase 13: Favorites System (Week 13)
- Quick access bar
- Drag-to-favorite

### Phase 14: Leveling System (Week 14)
- Level up dialog
- ASI/Feat selection
- Class progression

### Phase 15: Config Dialogs (Week 15)
- AC, HP, Initiative configs
- Custom formula support

### Phase 16: Integration & Polish (Week 16)
- Combat tracker integration
- Performance optimization
- Documentation

---

## Next Steps

1. **Review this plan** - Confirm scope and architecture
2. **Switch to Code mode** - Begin Phase 1 implementation
3. **Iterate weekly** - Complete phases systematically

---

**End of Summary** - See full document for complete implementation details including data models, state management code, component examples, and complete feature specifications.