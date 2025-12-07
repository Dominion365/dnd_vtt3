# D&D 5e Player Character Sheet - System Architecture

**Document Version:** 1.0  
**Date:** 2025-11-09  
**Status:** Architecture Specification  
**Based On:** Foundry VTT D&D 5e System v5.1.10

---

## Table of Contents

1. [Overview](#overview)
2. [Data Model Architecture](#data-model-architecture)
3. [State Management Strategy](#state-management-strategy)
4. [Component Hierarchy](#component-hierarchy)
5. [Calculation Engine](#calculation-engine)
6. [Equipment & Inventory System](#equipment--inventory-system)
7. [Spell Management System](#spell-management-system)
8. [Dice Integration](#dice-integration)
9. [Tab System Design](#tab-system-design)
10. [UI/UX Specifications](#uiux-specifications)
11. [Integration Points](#integration-points)
12. [Implementation Roadmap](#implementation-roadmap)

---

## Overview

### Purpose
This document specifies the complete architecture for a D&D 5e player character sheet system that provides a comprehensive, editable interface for managing player characters with full D&D 5e mechanics support.

### Key Requirements

- **Full D&D 5e Compliance**: Complete implementation of ability scores, skills, saves, proficiencies, equipment, spells, features, and character progression
- **Editable Character Data**: Players can modify all character attributes, equipment, and progression
- **Dynamic Calculations**: Automatic calculation of AC, HP, attack bonuses, save DCs, and all derived stats
- **Spell Management**: Spell preparation, slot tracking, and spellcasting with integrated dice rolls
- **Inventory System**: Complete inventory with equipment, currency, encumbrance, and attunement
- **Character Progression**: XP tracking, level advancement, and class/feat selection
- **Macro Integration**: Clickable attacks, abilities, and spells with dice roll integration

### Key Differentiators from Monster Sheets

| Feature | Monster Sheet | PC Sheet |
|---------|--------------|----------|
| **Data Source** | Static 5etools JSON | User-created/editable |
| **Stat Modification** | View-only | Fully editable |
| **Inventory** | Fixed equipment | Dynamic inventory system |
| **Spells** | Fixed spell list | Prepare/unprepare, slot tracking |
| **Progression** | N/A | XP, leveling, class selection |
| **Customization** | Limited | Extensive (feats, ASIs, equipment bonuses) |

### Design Principles

1. **Progressive Enhancement**: Start with core stats, progressively add features
2. **Calculated vs Editable**: Clear distinction between auto-calculated and manually editable fields
3. **Real-time Updates**: All calculations update immediately when dependencies change
4. **Persistent State**: Character data saved to localStorage with versioning
5. **Component Reusability**: Shared components for common UI patterns
6. **Accessibility**: Keyboard navigation, screen reader support, clear visual hierarchy

---

## Data Model Architecture

### 1. Player Character Data Structure

The core PC data model represents a complete D&D 5e character:

```typescript
interface PlayerCharacter {
  // === IDENTITY ===
  id: string;                          // Unique character ID
  name: string;                        // Character name
  race: string;                        // Race/Species
  background: string;                  // Background
  alignment: string;                   // Alignment
  age: number;
  height: string;
  weight: string;
  eyes: string;
  skin: string;
  hair: string;
  
  // === CLASS & LEVEL ===
  classes: CharacterClass[];           // Support for multiclassing
  totalLevel: number;                  // Auto-calculated from classes
  experience: number;                  // Current XP
  
  // === ABILITY SCORES ===
  abilities: {
    str: AbilityScore;
    dex: AbilityScore;
    con: AbilityScore;
    int: AbilityScore;
    wis: AbilityScore;
    cha: AbilityScore;
  };
  
  // === CORE STATS ===
  hp: HitPoints;
  ac: ArmorClass;
  initiative: Initiative;
  speed: Speed;
  proficiencyBonus: number;            // Auto-calculated from level
  
  // === HIT DICE ===
  hitDice: HitDicePool;                // Tracked by die type
  
  // === DEATH SAVES & EXHAUSTION ===
  deathSaves: DeathSaves;
  exhaustion: number;                  // 0-6
  inspiration: boolean;
  
  // === SAVING THROWS ===
  saves: {
    str: SavingThrow;
    dex: SavingThrow;
    con: SavingThrow;
    int: SavingThrow;
    wis: SavingThrow;
    cha: SavingThrow;
  };
  
  // === SKILLS ===
  skills: Skills;                      // 18 D&D skills
  
  // === PROFICIENCIES ===
  proficiencies: Proficiencies;
  
  // === SENSES ===
  senses: Senses;
  
  // === RESISTANCES & IMMUNITIES ===
  damageResistances: DamageType[];
  damageImmunities: DamageType[];
  damageVulnerabilities: DamageType[];
  conditionImmunities: Condition[];
  
  // === INVENTORY ===
  inventory: Inventory;
  
  // === SPELLCASTING ===
  spellcasting: Spellcasting;
  
  // === FEATURES & TRAITS ===
  features: Features;
  
  // === ACTIONS ===
  actions: Actions;
  
  // === FAVORITES ===
  favorites: FavoriteItem[];           // Quick-access bar
  
  // === BIOGRAPHY ===
  biography: Biography;
  
  // === NOTES ===
  notes: string;
  
  // === MAP POSITION ===
  gridX: number;
  gridY: number;
  
  // === UI STATE ===
  sheet: SheetUIState;
  
  // === METADATA ===
  isPlayer: true;
  controlledBy: string | null;        // Player ID
  createdAt: number;
  updatedAt: number;
}
```

### 2. Sub-Type Definitions

#### CharacterClass
```typescript
interface CharacterClass {
  className: string;                   // 'Fighter', 'Wizard', etc.
  level: number;
  subclass: string | null;             // 'Champion', 'Evocation', etc.
  hitDice: string;                     // 'd10', 'd6', etc.
  spellcastingAbility: 'int' | 'wis' | 'cha' | null;
}
```

#### AbilityScore
```typescript
interface AbilityScore {
  base: number;                        // Base score (8-20)
  override: number | null;             // Manual override
  bonuses: Bonus[];                    // Equipment/effect bonuses
}

interface Bonus {
  source: string;                      // 'Belt of Giant Strength'
  value: number;
  type: 'item' | 'feat' | 'effect';
}
```

#### HitPoints
```typescript
interface HitPoints {
  current: number;
  max: number;                         // Auto-calculated from class/CON
  temp: number;                        // Temporary HP
  tempMax: number;                     // Temporary max HP increase
  formula: string;                     // e.g., '3d10 + 9'
  override: number | null;             // Manual max HP override
}
```

#### ArmorClass
```typescript
interface ArmorClass {
  base: number;                        // Base AC (10 or from armor)
  bonuses: Bonus[];                    // Shield, items, effects
  override: number | null;             // Manual AC override
  formula: string | null;              // Display formula
  calculation: 'default' | 'unarmored-barbarian' | 'unarmored-monk' | 'natural';
}
```

#### Initiative
```typescript
interface Initiative {
  bonus: number;                       // Additional initiative bonus
  advantage: boolean;                  // Advantage on initiative
  bonuses: Bonus[];
}
```

#### Speed
```typescript
interface Speed {
  walk: number;
  fly: number;
  swim: number;
  climb: number;
  burrow: number;
  hover: boolean;
  bonuses: Bonus[];                    // Speed bonuses/penalties
}
```

#### HitDicePool
```typescript
interface HitDicePool {
  d6: HitDice;
  d8: HitDice;
  d10: HitDice;
  d12: HitDice;
}

interface HitDice {
  max: number;                         // Total hit dice of this type
  current: number;                     // Remaining hit dice
}
```

#### DeathSaves
```typescript
interface DeathSaves {
  successes: number;                   // 0-3
  failures: number;                    // 0-3
}
```

#### SavingThrow
```typescript
interface SavingThrow {
  proficient: boolean;
  bonuses: Bonus[];
}
```

#### Skills
```typescript
interface Skills {
  acrobatics: Skill;
  animalHandling: Skill;
  arcana: Skill;
  athletics: Skill;
  deception: Skill;
  history: Skill;
  insight: Skill;
  intimidation: Skill;
  investigation: Skill;
  medicine: Skill;
  nature: Skill;
  perception: Skill;
  performance: Skill;
  persuasion: Skill;
  religion: Skill;
  sleightOfHand: Skill;
  stealth: Skill;
  survival: Skill;
}

interface Skill {
  ability: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
  proficiency: 'none' | 'half' | 'proficient' | 'expert';
  bonuses: Bonus[];
}
```

#### Proficiencies
```typescript
interface Proficiencies {
  armor: string[];                     // ['light', 'medium', 'shields']
  weapons: string[];                   // ['simple', 'martial'] or specific
  tools: string[];                     // ['thieves\' tools']
  languages: string[];                 // ['Common', 'Elvish']
}
```

#### Senses
```typescript
interface Senses {
  darkvision: number;                  // Range in feet
  blindsight: number;
  tremorsense: number;
  truesight: number;
  passivePerception: number;           // Auto-calculated
  passiveInvestigation: number;
  passiveInsight: number;
}
```

#### Inventory
```typescript
interface Inventory {
  items: InventoryItem[];
  currency: Currency;
  encumbrance: Encumbrance;
  attunement: Attunement;
}

interface InventoryItem {
  id: string;
  name: string;
  type: 'weapon' | 'armor' | 'consumable' | 'tool' | 'container' | 'loot';
  quantity: number;
  weight: number;
  equipped: boolean;
  attunement: 'none' | 'required' | 'attuned';
  
  // Weapon properties
  damage?: { dice: string; type: DamageType };
  attackBonus?: number;
  properties?: string[];               // ['finesse', 'versatile']
  
  // Armor properties
  ac?: number;
  armorType?: 'light' | 'medium' | 'heavy' | 'shield';
  stealthDisadvantage?: boolean;
  
  // Consumables
  uses?: { max: number; current: number };
  
  // General
  description: string;
  value: number;                       // In GP
  rarity: 'common' | 'uncommon' | 'rare' | 'very rare' | 'legendary' | 'artifact';
}

interface Currency {
  cp: number;
  sp: number;
  ep: number;
  gp: number;
  pp: number;
}

interface Encumbrance {
  current: number;                     // Auto-calculated from items
  max: number;                         // Auto-calculated from STR
  override: number | null;
}

interface Attunement {
  current: number;                     // Count of attuned items
  max: number;                         // Usually 3
}
```

#### Spellcasting
```typescript
interface Spellcasting {
  ability: 'int' | 'wis' | 'cha';
  spellSaveDC: number;                 // Auto-calculated
  spellAttackBonus: number;            // Auto-calculated
  
  slots: SpellSlots;
  spells: SpellsByLevel;
  prepared: string[];                  // Spell IDs
  maxPrepared: number;                 // Auto-calculated
}

interface SpellSlots {
  1: { max: number; current: number };
  2: { max: number; current: number };
  3: { max: number; current: number };
  4: { max: number; current: number };
  5: { max: number; current: number };
  6: { max: number; current: number };
  7: { max: number; current: number };
  8: { max: number; current: number };
  9: { max: number; current: number };
}

interface SpellsByLevel {
  0: Spell[];                          // Cantrips
  1: Spell[];
  2: Spell[];
  3: Spell[];
  4: Spell[];
  5: Spell[];
  6: Spell[];
  7: Spell[];
  8: Spell[];
  9: Spell[];
}

interface Spell {
  id: string;
  name: string;
  level: number;
  school: SpellSchool;
  castingTime: string;
  range: string;
  components: { v: boolean; s: boolean; m: string | null };
  duration: string;
  concentration: boolean;
  ritual: boolean;
  description: string;
  higherLevels: string | null;
  attack: 'melee' | 'ranged' | null;
  save: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha' | null;
  damage: { dice: string; type: DamageType } | null;
  prepared: boolean;
  alwaysPrepared: boolean;             // Class/race feature
}

type SpellSchool = 'abjuration' | 'conjuration' | 'divination' | 'enchantment' | 
                   'evocation' | 'illusion' | 'necromancy' | 'transmutation';
```

#### Features
```typescript
interface Features {
  class: Feature[];
  race: Feature[];
  feats: Feature[];
  background: Feature[];
}

interface Feature {
  id: string;
  name: string;
  source: string;                      // Class/race/feat name
  description: string;
  activation: 'action' | 'bonus' | 'reaction' | 'special' | null;
  uses: { max: number; current: number; reset: 'short' | 'long' | 'dawn' } | null;
  bonuses: Bonus[];
  favorite: boolean;
}
```

#### Actions
```typescript
interface Actions {
  standard: Action[];
  bonus: Action[];
  reaction: Action[];
}

interface Action {
  id: string;
  name: string;
  type: 'attack' | 'ability' | 'spell';
  description: string;
  attack?: { bonus: number; reach: number; damage: { dice: string; type: DamageType } };
  saveDC?: number;
  favorite: boolean;
}
```

#### Biography
```typescript
interface Biography {
  personalityTraits: string;
  ideals: string;
  bonds: string;
  flaws: string;
  appearance: string;
  backstory: string;
}
```

#### SheetUIState
```typescript
interface SheetUIState {
  activeTab: 'details' | 'inventory' | 'spells' | 'features' | 'biography';
  position: { x: number; y: number };
  minimized: boolean;
  zIndex: number;
}
```

---

## State Management Strategy

### 1. GameContext Integration

Extend the existing [`GameContext.jsx`](../src/context/GameContext.jsx:1) with PC-specific state:

```javascript
const defaultState = {
  // ... existing state ...
  
  // Player Character System
  playerCharacters: new Map(),         // characterId -> PlayerCharacter
  activeCharacterId: null,             // Currently selected PC
  pcSheets: new Map(),                 // characterId -> SheetUIState
};
```

### 2. PC-Specific Actions

```javascript
// Character Management
case 'CREATE_PLAYER_CHARACTER':
  // payload: { name, race, classes, ... }
  
case 'UPDATE_PC_FIELD':
  // payload: { characterId, path, value }
  // Example: path = 'abilities.str.base', value = 16
  
case 'DELETE_PLAYER_CHARACTER':
  // payload: characterId

// Ability Scores
case 'UPDATE_ABILITY_SCORE':
  // payload: { characterId, ability, value }
  
case 'ADD_ABILITY_BONUS':
  // payload: { characterId, ability, bonus: { source, value, type } }

// Health & Resources
case 'UPDATE_PC_HP':
  // payload: { characterId, current?, max?, temp?, tempMax? }
  
case 'APPLY_DAMAGE_TO_PC':
  // payload: { characterId, amount, damageType? }
  
case 'APPLY_HEALING_TO_PC':
  // payload: { characterId, amount }
  
case 'ADD_TEMP_HP':
  // payload: { characterId, amount }
  
case 'UPDATE_HIT_DICE':
  // payload: { characterId, dieType, current }
  
case 'UPDATE_DEATH_SAVES':
  // payload: { characterId, successes, failures }
  
case 'UPDATE_EXHAUSTION':
  // payload: { characterId, level }

// Skills & Saves
case 'TOGGLE_SKILL_PROFICIENCY':
  // payload: { characterId, skill, proficiency: 'none'|'half'|'proficient'|'expert' }
  
case 'TOGGLE_SAVE_PROFICIENCY':
  // payload: { characterId, ability }

// Inventory
case 'ADD_INVENTORY_ITEM':
  // payload: { characterId, item }
  
case 'REMOVE_INVENTORY_ITEM':
  // payload: { characterId, itemId }
  
case 'EQUIP_ITEM':
  // payload: { characterId, itemId }
  
case 'UNEQUIP_ITEM':
  // payload: { characterId, itemId }
  
case 'UPDATE_CURRENCY':
  // payload: { characterId, currency: { cp?, sp?, ep?, gp?, pp? } }
  
case 'ATTUNE_ITEM':
  // payload: { characterId, itemId }

// Spellcasting
case 'UPDATE_SPELL_SLOTS':
  // payload: { characterId, level, current?, max? }
  
case 'USE_SPELL_SLOT':
  // payload: { characterId, level }
  
case 'RESTORE_SPELL_SLOTS':
  // payload: { characterId, level?, count? }
  
case 'LEARN_SPELL':
  // payload: { characterId, spell }
  
case 'FORGET_SPELL':
  // payload: { characterId, spellId }
  
case 'PREPARE_SPELL':
  // payload: { characterId, spellId }
  
case 'UNPREPARE_SPELL':
  // payload: { characterId, spellId }

// Features
case 'ADD_FEATURE':
  // payload: { characterId, feature, category: 'class'|'race'|'feats'|'background' }
  
case 'USE_FEATURE':
  // payload: { characterId, featureId }
  
case 'RESTORE_FEATURE_USES':
  // payload: { characterId, featureId, count? }

// Rest
case 'PC_SHORT_REST':
  // payload: characterId
  // Restore: short rest features, spend hit dice
  
case 'PC_LONG_REST':
  // payload: characterId
  // Restore: HP, spell slots, hit dice (half), long rest features

// Leveling
case 'LEVEL_UP':
  // payload: { characterId, className, newLevel, hpRoll?, choices? }
  
case 'ADD_EXPERIENCE':
  // payload: { characterId, amount }

// Sheet UI
case 'OPEN_PC_SHEET':
  // payload: { characterId, initialTab? }
  
case 'CLOSE_PC_SHEET':
  // payload: characterId
  
case 'TOGGLE_FAVORITE':
  // payload: { characterId, itemId, type: 'action'|'spell'|'feature' }
```

### 3. LocalStorage Persistence

```javascript
// Save PC data
useEffect(() => {
  const pcs = Array.from(state.playerCharacters.entries());
  localStorage.setItem('dnd5e_player_characters', JSON.stringify(pcs));
}, [state.playerCharacters]);

// Load PC data
const savedPCs = localStorage.getItem('dnd5e_player_characters');
if (savedPCs) {
  initialState.playerCharacters = new Map(JSON.parse(savedPCs));
}
```

---

## Component Hierarchy

### 1. Component Tree

```
src/components/PlayerCharacterSheet/
├── PCSheetManager.jsx                   # Manager for all open PC sheets
│
├── PCSheetWindow.jsx                    # Main draggable window
│   ├── PCSheetHeader.jsx                # Name, level, class, XP, rest buttons
│   ├── PCSheetSidebar.jsx               # Portrait, AC, HP, Initiative, Favorites
│   ├── AbilityScores.jsx                # 6 ability score boxes (shared layout)
│   ├── PCSheetTabs.jsx                  # Tab navigation
│   └── PCSheetContent.jsx               # Tab content switcher
│       ├── DetailsTab/
│       │   ├── DetailsTab.jsx
│       │   ├── SkillsSection.jsx
│       │   ├── SavingThrowsSection.jsx
│       │   ├── BackgroundSection.jsx
│       │   ├── SensesSection.jsx
│       │   └── ResistancesSection.jsx
│       │
│       ├── InventoryTab/
│       │   ├── InventoryTab.jsx
│       │   ├── CurrencyTracker.jsx
│       │   ├── EncumbranceBar.jsx
│       │   ├── AttunementTracker.jsx
│       │   ├── ItemList.jsx
│       │   └── ItemRow.jsx
│       │
│       ├── SpellsTab/
│       │   ├── SpellsTab.jsx
│       │   ├── SpellcastingInfo.jsx
│       │   ├── SpellSlotTracker.jsx
│       │   ├── SpellFilters.jsx
│       │   ├── SpellListByLevel.jsx
│       │   └── SpellCard.jsx
│       │
│       ├── FeaturesTab/
│       │   ├── FeaturesTab.jsx
│       │   ├── ClassFeatures.jsx
│       │   ├── RacialTraits.jsx
│       │   ├── Feats.jsx
│       │   └── FeatureCard.jsx
│       │
│       └── BiographyTab/
│           ├── BiographyTab.jsx
│           ├── CharacteristicsSection.jsx
│           ├── PersonalitySection.jsx
│           └── BackstoryEditor.jsx
│
├── config/                              # Configuration dialogs
│   ├── ACConfigDialog.jsx
│   ├── HPConfigDialog.jsx
│   └── InitiativeConfigDialog.jsx
│
├── shared/                              # Reusable components
│   ├── StatBox.jsx                      # Generic stat display
│   ├── EditableField.jsx                # Inline editable field
│   ├── ProficiencyToggle.jsx            # Proficiency pip toggles
│   ├── ResourceTracker.jsx              # Dots/pips for limited resources
│   ├── DiceButton.jsx                   # Clickable dice roll button
│   └── CollapsibleSection.jsx           # Collapsible content section
│
└── PCSheet.css                          # Main stylesheet
```

### 2. Key Component Specifications

#### PCSheetWindow.jsx
- Draggable via [`react-draggable`](https://www.npmjs.com/package/react-draggable)
- Window controls: minimize, close
- Fixed size initially (800x900px), potentially resizable later
- Glass-morphism styling matching existing UI

#### PCSheetHeader.jsx
- Character name (editable on click)
- Class pills with level (e.g., "Fighter 3 / Wizard 2")
- XP bar with current/next level XP
- Inspiration toggle
- Short Rest / Long Rest buttons

#### PCSheetSidebar.jsx
- Portrait (click to change)
- AC badge (click to configure)
- HP bar with current/max/temp
- Initiative bonus
- Speed
- Proficiency bonus
- Hit dice tracker
- Death saves (when HP = 0)
- Exhaustion pips (0-6)
- **Favorites** section (pinned actions/spells)

#### AbilityScores.jsx
- 6 ability score boxes (STR, DEX, CON, INT, WIS, CHA)
- Each shows: Score (large), Modifier (small), Save proficiency pip
- Click score to edit
- Click modifier to roll ability check
- Click save to roll saving throw

#### DetailsTab
- **Skills**: 18 skills with proficiency toggles, passive scores
- **Saving Throws**: 6 saves with proficiency toggles
- **Background**: Race, size, background pills
- **Senses**: Darkvision, passive perception, etc.
- **Resistances/Immunities**: Damage types and conditions
- **Proficiencies**: Armor, weapons, tools, languages

#### InventoryTab
- **Currency**: CP, SP, EP, GP, PP trackers
- **Encumbrance**: Bar showing current/max weight
- **Attunement**: X/3 tracker
- **Items**: Filterable list (weapons, armor, consumables, etc.)
- **Actions**: Equip/unequip, use, attune, delete

#### SpellsTab
- **Spellcasting Ability**: Dropdown (INT/WIS/CHA)
- **Spell DC & Attack**: Auto-calculated
- **Spell Slots**: By level (1-9) with current/max dots
- **Prepared Count**: X/Y (auto-calculated max)
- **Spell Lists**: By level (0-9) with prepare toggles
- **Spell Filters**: Prepared, Concentration, Ritual, School

#### FeaturesTab
- **Class Features**: Organized by class
- **Racial Traits**: From race
- **Feats**: Selected feats
- **Usage Tracking**: Limited-use features with pips

#### BiographyTab
- **Characteristics**: Alignment, age, height, weight, etc.
- **Personality**: Traits, ideals, bonds, flaws
- **Backstory**: Rich text editor

---

## Calculation Engine

### 1. Derived Stat Calculations

All derived stats are calculated automatically when dependencies change:

```javascript
// Proficiency Bonus
function calculateProficiencyBonus(totalLevel) {
  return Math.floor((totalLevel - 1) / 4) + 2;
}

// Ability Modifier
function calculateAbilityModifier(abilityScore) {
  return Math.floor((abilityScore - 10) / 2);
}

// Total Ability Score (base + bonuses)
function getTotalAbilityScore(abilityData) {
  if (abilityData.override !== null) return abilityData.override;
  const bonusTotal = abilityData.bonuses.reduce((sum, b) => sum + b.value, 0);
  return abilityData.base + bonusTotal;
}

// Skill Modifier
function calculateSkillModifier(character, skillName) {
  const skill = character.skills[skillName];
  const ability = character.abilities[skill.ability];
  const abilityMod = calculateAbilityModifier(getTotalAbilityScore(ability));
  
  let profMod = 0;
  if (skill.proficiency === 'proficient') {
    profMod = character.proficiencyBonus;
  } else if (skill.proficiency === 'expert') {
    profMod = character.proficiencyBonus * 2;
  } else if (skill.proficiency === 'half') {
    profMod = Math.floor(character.proficiencyBonus / 2);
  }
  
  const bonuses = skill.bonuses.reduce((sum, b) => sum + b.value, 0);
  return abilityMod + profMod + bonuses;
}

// Save Modifier
function calculateSaveModifier(character, ability) {
  const save = character.saves[ability];
  const abilityMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities[ability]));
  const profMod = save.proficient ? character.proficiencyBonus : 0;
  const bonuses = save.bonuses.reduce((sum, b) => sum + b.value, 0);
  return abilityMod + profMod + bonuses;
}

// Armor Class
function calculateAC(character) {
  if (character.ac.override !== null) return character.ac.override;
  
  const dexMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities.dex));
  const bonuses = character.ac.bonuses.reduce((sum, b) => sum + b.value, 0);
  
  // Check for equipped armor
  const armor = character.inventory.items.find(item => 
    item.equipped && item.type === 'armor' && item.armorType !== 'shield'
  );
  
  if (!armor) {
    // Unarmored AC calculation (check for monk/barbarian)
    if (character.ac.calculation === 'unarmored-monk') {
      const wisMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities.wis));
      return 10 + dexMod + wisMod + bonuses;
    } else if (character.ac.calculation === 'unarmored-barbarian') {
      const conMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities.con));
      return 10 + dexMod + conMod + bonuses;
    }
    return 10 + dexMod + bonuses;
  }
  
  // Armored AC
  let baseAC = armor.ac || 10;
  let dexBonus = dexMod;
  
  if (armor.armorType === 'medium') {
    dexBonus = Math.min(dexMod, 2); // Max +2 DEX for medium armor
  } else if (armor.armorType === 'heavy') {
    dexBonus = 0; // No DEX for heavy armor
  }
  
  return baseAC + dexBonus + bonuses;
}

// Initiative
function calculateInitiative(character) {
  const dexMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities.dex));
  const bonuses = character.initiative.bonuses.reduce((sum, b) => sum + b.value, 0);
  return dexMod + character.initiative.bonus + bonuses;
}

// Max HP
function calculateMaxHP(character) {
  if (character.hp.override !== null) return character.hp.override;
  
  const conMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities.con));
  
  // HP = sum of (class hit die avg + CON mod) per level
  let totalHP = 0;
  character.classes.forEach(cls => {
    const hitDieAvg = parseInt(cls.hitDice.substring(1)) / 2 + 1; // d10 -> 6
    totalHP += (hitDieAvg + conMod) * cls.level;
  });
  
  return Math.floor(totalHP);
}

// Spell Save DC
function calculateSpellSaveDC(character) {
  const ability = character.spellcasting.ability;
  const abilityMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities[ability]));
  return 8 + character.proficiencyBonus + abilityMod;
}

// Spell Attack Bonus
function calculateSpellAttackBonus(character) {
  const ability = character.spellcasting.ability;
  const abilityMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities[ability]));
  return character.proficiencyBonus + abilityMod;
}

// Max Prepared Spells
function calculateMaxPrepared(character) {
  const ability = character.spellcasting.ability;
  const abilityMod = calculateAbilityModifier(getTotalAbilityScore(character.abilities[ability]));
  const casterLevel = character.classes
    .filter(cls => cls.spellcastingAbility)
    .reduce((sum, cls) => sum + cls.level, 0);
  return Math.max(1, abilityMod + casterLevel);
}

// Encumbrance
function calculateEncumbrance(character) {
  const totalWeight = character.inventory.items.reduce((sum, item) => 
    sum + (item.weight * item.quantity), 0
  );
  return totalWeight;
}

// Max Encumbrance
function calculateMaxEncumbrance(character) {
  if (character.inventory.encumbrance.override !== null) {
    return character.inventory.encumbrance.override;
  }
  const str = getTotalAbilityScore(character.abilities.str);
  return str * 15; // Standard rule: STR × 15
}

// Passive Scores
function calculatePassiveScore(character, skillName) {
  return 10 + calculateSkillModifier(character, skillName);
}
```

### 2. Equipment Bonus System

When items are equipped/unequipped, bonuses are applied/removed:

```javascript
function applyEquipmentBonuses(character, item) {
  const bonuses = [];
  
  // Armor AC bonus
  if (item.type === 'armor' && item.ac) {
    bonuses.push({
      target: 'ac.base',
      value: item.ac,
      source: item.name,
      type: 'item'
    });
  }
  
  // Weapon attack bonus
  if (item.type === 'weapon' && item.attackBonus) {
    bonuses.push({
      target: 'attackBonus', // Applied to attacks with this weapon
      value: item.attackBonus,
      source: item.name,
      type: 'item'
    });
  }
  
  // Ability score bonuses (e.g., Belt of Giant Strength)
  if (item.bonuses) {
    item.bonuses.forEach(bonus => bonuses.push({
      target: bonus.target,
      value: bonus.value,
      source: item.name,
      type: 'item'
    }));
  }
  
  return bonuses;
}
```

---

## Equipment & Inventory System

### Item Categories

1. **Weapons**: Attack bonus, damage, properties
2. **Armor**: AC, type, stealth disadvantage
3. **Consumables**: Uses/charges
4. **Tools**: Proficiency checks
5. **Containers**: Weight reduction, capacity
6. **Loot**: Generic items

### Equipment Slots

While D&D 5e doesn't enforce strict slots, the UI organizes equipped items:

- **Main Hand**: Primary weapon
- **Off Hand**: Shield or second weapon
- **Armor**: Body armor
- **Accessories**: Rings, amulets, belts, etc.

### Attunement Rules

- Max 3 attuned items
- Attunement requires short rest
- Some items require attunement, others don't

---

## Spell Management System

### Spell Preparation

- **Known Spells**: Full list of spells the character knows
- **Prepared Spells**: Subset that can be cast (wizard-style)
- **Always Prepared**: Spells from domain/oath/subclass

### Spell Slot Tracking

- Visual dots showing current/max slots per level
- Click to use slot
- Click to restore slot (DM override)
- Auto-restore on long rest

### Spell Filters

- **By Action Type**: Action, Bonus, Reaction
- **By Property**: Concentration, Ritual
- **By School**: Evocation, Abjuration, etc.
- **By Prepared Status**: Show only prepared

---

## Dice Integration

### 1. Dice Roll Types

All dice rolls integrate with the existing [`useDice.js`](../src/hooks/useDice.js:1) hook:

```javascript
// Ability Check
const rollAbilityCheck = (character, ability, advantage = false) => {
  const modifier = calculateAbilityModifier(getTotalAbilityScore(character.abilities[ability]));
  return rollDice('1d20', modifier, advantage, {
    type: 'abilityCheck',
    ability,
    characterName: character.name
  });
};

// Skill Check
const rollSkillCheck = (character, skill, advantage = false) => {
  const modifier = calculateSkillModifier(character, skill);
  return rollDice('1d20', modifier, advantage, {
    type: 'skillCheck',
    skill,
    characterName: character.name
  });
};

// Saving Throw
const rollSavingThrow = (character, ability, advantage = false) => {
  const modifier = calculateSaveModifier(character, ability);
  return rollDice('1d20', modifier, advantage, {
    type: 'savingThrow',
    ability,
    characterName: character.name
  });
};

// Attack Roll
const rollAttack = (character, weapon, advantage = false) => {
  const ability = weapon.properties.includes('finesse') 
    ? Math.max(
        calculateAbilityModifier(getTotalAbilityScore(character.abilities.str)),
        calculateAbilityModifier(getTotalAbilityScore(character.abilities.dex))
      )
    : weapon.properties.includes('ranged')
      ? calculateAbilityModifier(getTotalAbilityScore(character.abilities.dex))
      : calculateAbilityModifier(getTotalAbilityScore(character.abilities.str));
  
  const modifier = ability + character.proficiencyBonus + (weapon.attackBonus || 0);
  
  return rollDice('1d20', modifier, advantage, {
    type: 'attack',
    weapon: weapon.name,
    characterName: character.name
  });
};

// Damage Roll
const rollDamage = (weapon, critical = false) => {
  const dice = critical ? `2${weapon.damage.dice}` : weapon.damage.dice;
  return rollDice(dice, 0, false, {
    type: 'damage',
    damageType: weapon.damage.type,
    weapon: weapon.name
  });
};

// Spell Attack
const rollSpellAttack = (character, spell, advantage = false) => {
  const modifier = calculateSpellAttackBonus(character);
  return rollDice('1d20', modifier, advantage, {
    type: 'spellAttack',
    spell: spell.name,
    characterName: character.name
  });
};
```

### 2. Dice UI Integration

- All modifiable stats show clickable dice icons
- Click to roll
- Results displayed in [`DiceBox`](../src/components/Dice/DiceBox.jsx:1)
- Results logged to combat panel

---

## Tab System Design

### Tab Structure

```javascript
const tabs = [
  { id: 'details', label: 'Details', icon: '📋' },
  { id: 'inventory', label: 'Inventory', icon: '🎒' },
  { id: 'spells', label: 'Spells', icon: '✨' },
  { id: 'features', label: 'Features', icon: '⚡' },
  { id: 'biography', label: 'Biography', icon: '📖' }
];
```

### Tab Persistence

Active tab stored in character's `sheet.activeTab` and persisted to localStorage.

---

## UI/UX Specifications

### Visual Design

- **Glass-morphism**: Match existing Fablecraft UI
- **Color Scheme**: Dark theme with accent colors
- **Typography**: Clear hierarchy with readable fonts
- **Spacing**: Consistent padding/margins

### Interaction Patterns

1. **Inline Editing**: Click to edit text fields
2. **Proficiency Toggles**: Click pips to cycle proficiency levels
3. **Dice Buttons**: Hover to highlight, click to roll
4. **Drag-to-Favorite**: Drag actions/spells to favorites bar
5. **Context Menus**: Right-click for item actions

### Responsive Behavior

- Fixed window size initially
- Scrollable content areas
- Collapsible sections to manage space

---

## Integration Points

### 1. Combat Tracker Integration

- PC HP changes reflected in combat tracker
- Initiative from PC sheet used in combat
- Conditions synced between sheet and tracker

### 2. Map Token Integration

- Double-click token to open PC sheet
- HP bar on token reflects PC HP
- Position synced with `gridX`/`gridY`

### 3. Dice System Integration

- All rolls use existing dice system
- Results logged to right panel
- SFX played on rolls (if enabled)

### 4. Character Import/Export

- Export PC to JSON
- Import PC from JSON
- Support for D&D Beyond import (future)

---

## Implementation Roadmap

See [`PC_CHARACTER_SHEET_IMPLEMENTATION_PLAN.md`](./PC_CHARACTER_SHEET_IMPLEMENTATION_PLAN.md:186) for detailed 16-phase implementation plan.

### Phase Summary

1. **Phase 1**: Core data model & state management
2. **Phase 2**: Window & header
3. **Phase 3**: Sidebar & core stats
4. **Phase 4**: Ability scores
5-6. **Phase 5-6**: Details tab
7-8. **Phase 7-8**: Inventory tab
9-10. **Phase 9-10**: Spells tab
11. **Phase 11**: Features tab
12. **Phase 12**: Biography tab
13. **Phase 13**: Favorites system
14. **Phase 14**: Leveling system
15. **Phase 15**: Config dialogs
16. **Phase 16**: Integration & polish

---

**End of Architecture Document**