# Charactermancer (Character Creation System) - Architecture Document

**Version:** 1.0  
**Date:** 2025-11-09  
**Status:** Architecture Specification  

---

## Table of Contents

1. [Overview](#overview)
2. [User Experience Flow](#user-experience-flow)
3. [Character Creation Steps](#character-creation-steps)
4. [Data Architecture](#data-architecture)
5. [UI Components](#ui-components)
6. [Integration with Compendium](#integration-with-compendium)
7. [Calculation Engine](#calculation-engine)
8. [Character Model Population](#character-model-population)
9. [State Management](#state-management)
10. [Validation & Error Handling](#validation--error-handling)
11. [Visual Design](#visual-design)
12. [Implementation Phases](#implementation-phases)

---

## Overview

### Purpose

The Charactermancer provides a guided, story-driven interface for creating D&D 5e player characters. It transforms the complex character creation process into an engaging narrative journey, presenting each decision with rich lore, imagery, and mechanical clarity.

### Design Philosophy

1. **Storybook Aesthetic**: Each step feels like turning pages in a fantasy tale
2. **Visual Richness**: Images from 5etools source books bring choices to life
3. **Guided but Flexible**: Clear progression with ability to revisit any step
4. **Automated Complexity**: Handle mechanical calculations automatically
5. **Educational**: Explain what each choice means for gameplay

### Key Features

- **Multiple Creation Methods**: Quick creation with templates, guided creation, or manual entry
- **Ability Score Generation**: Standard Array, Point Buy, Rolling (multiple methods), Manual
- **Rich Compendium Integration**: Pull species, classes, backgrounds from compendium data
- **Automated Calculations**: All derived stats calculated automatically
- **Visual Storytelling**: Images and flavor text for immersion
- **Save/Resume**: Save in-progress characters, create templates
- **Token Management**: Upload character portrait and battle token

### Integration Points

This system integrates with:

- **[`PlayerCharacter.js`](../src/models/PlayerCharacter.js:1)**: Character data model
- **[`GameContext.jsx`](../src/context/GameContext.jsx:1)**: State management
- **Compendium System** (to be implemented): Species, classes, backgrounds data
- **[`useDice.js`](../src/hooks/useDice.js:1)**: Dice rolling for ability scores
- **Character Sheet System**: Opens completed character in sheet

---

## User Experience Flow

### Entry Points

1. **Main Menu**: "Create Character" button
2. **Character Select**: "New Character" option
3. **Import**: Load character from JSON file

### Navigation Pattern

```
┌─────────────────────────────────────────────────────┐
│  Progress Bar: [●──○──○──○──○──○──○──○]              │
│  Step 2 of 8: Ability Scores                        │
├─────────────────────────────────────────────────────┤
│                                                     │
│  [Content Area - Current Step]                     │
│                                                     │
│  • Rich imagery                                    │
│  • Flavor text                                     │
│  • Interactive choices                             │
│  • Mechanical previews                             │
│                                                     │
├─────────────────────────────────────────────────────┤
│  [◀ Back]        [Save & Exit]        [Next ▶]     │
└─────────────────────────────────────────────────────┘
```

### User Actions

- **Next**: Validates current step, advances to next
- **Back**: Returns to previous step without losing data
- **Save & Exit**: Saves in-progress character to localStorage
- **Jump to Step**: Click progress indicator to jump (if validated)
- **Cancel**: Confirms abandonment, clears temporary data

### Visual Design Principles

1. **Parchment Theme**: Aged paper texture for backgrounds
2. **Ornate Frames**: Fantasy-themed borders for images
3. **Illuminated Text**: Large decorative initial letters for section headers
4. **Ambient Animations**: Subtle particle effects (floating embers, sparkles)
5. **Smooth Transitions**: Fade between steps, slide-in animations for choices

---

## Character Creation Steps

### Step 1: Welcome & Method Selection

**Purpose**: Choose creation approach and set expectations

**UI Elements**:
- **Title**: "Begin Your Adventure"
- **Flavor Text**: "Every hero has a beginning. How will your story unfold?"
- **Method Cards**:
  1. **Guided Creation** (Recommended)
     - Full step-by-step process
     - Learn as you go
     - Rich narrative experience
  2. **Quick Creation**
     - Select from pre-made templates
     - Customize name and appearance
     - Instant character
  3. **Manual Entry**
     - Full control over every stat
     - For experienced players
     - Direct character sheet access

**Templates** (Quick Creation):
- **The Noble Knight**: Fighter with Soldier background
- **The Wise Cleric**: Cleric with Acolyte background
- **The Cunning Rogue**: Rogue with Criminal background
- **The Scholarly Wizard**: Wizard with Sage background
- **The Wild Ranger**: Ranger with Outlander background

**Data Captured**:
```javascript
{
  creationMethod: 'guided' | 'quick' | 'manual',
  selectedTemplate: string | null
}
```

**Validation**: Method selection required

**Navigation**:
- Next: Guided → Step 2 (Ability Scores)
- Next: Quick → Template customization → Finalize
- Next: Manual → Opens blank character sheet

---

### Step 2: Ability Scores

**Purpose**: Generate or assign the six core ability scores

**UI Layout**:
```
┌─────────────────────────────────────────────────────┐
│  "The Foundation of Your Hero"                     │
│                                                     │
│  [Generation Method Tabs]                          │
│  ● Standard Array  ○ Point Buy  ○ Rolling  ○ Manual│
├─────────────────────────────────────────────────────┤
│  [Generation Interface - changes per method]       │
├─────────────────────────────────────────────────────┤
│  Assignment:                                       │
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ │
│  │ STR │ │ DEX │ │ CON │ │ INT │ │ WIS │ │ CHA │ │
│  │  15 │ │  14 │ │  13 │ │  12 │ │  10 │ │  8  │ │
│  └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ │
└─────────────────────────────────────────────────────┘
```

#### Standard Array Method

**Scores**: `[15, 14, 13, 12, 10, 8]`

**Interface**:
- Six score cards displayed
- Drag-and-drop to ability slots
- Or click score → click ability slot

**Flavor Text**: 
> "These values represent a balanced adventurer, tested and proven. Assign them to define your character's natural talents."

#### Point Buy Method

**Budget**: 27 points  
**Score Range**: 8–15 (before racial modifiers)  
**Point Costs**:
- 8: 0 points
- 9: 1 point
- 10: 2 points
- 11: 3 points
- 12: 4 points
- 13: 5 points
- 14: 7 points
- 15: 9 points

**Interface**:
- Six ability sliders (8–15 range)
- Point pool indicator: "Points: 15 / 27"
- Auto-calculate point cost as sliders move
- Warning if over budget

**Flavor Text**:
> "Carefully distribute your potential across your abilities. Every adventurer has strengths and weaknesses."

#### Rolling Method

**Variants**:
1. **4d6 Drop Lowest** (Standard)
   - Roll 4d6, drop lowest die, sum remaining
   - Repeat 6 times
2. **3d6 Straight**
   - Roll 3d6, sum all
   - Repeat 6 times
3. **2d6 + 6**
   - Roll 2d6, add 6
   - Repeat 6 times (higher minimum)

**Interface**:
- Method selector dropdown
- "Roll Scores" button
- Dice animation using [`useDice`](../src/hooks/useDice.js:1) hook
- Display rolled sets with individual dice
- "Reroll All" button (confirm first)
- Assign rolled scores to abilities

**Flavor Text**:
> "Let fate decide your destiny. The dice hold the secrets of your character's innate potential."

#### Manual Entry Method

**Interface**:
- Six number input fields (range 1–20)
- Warning if scores are outside standard range (3–18)
- Confirmation required for unusual values

**Flavor Text**:
> "For the seasoned adventurer who knows exactly what they seek."

**Data Captured**:
```javascript
{
  generationMethod: 'standard' | 'pointBuy' | 'roll' | 'manual',
  rollMethod?: '4d6drop1' | '3d6' | '2d6plus6',
  abilityScores: {
    strength: { base: number, bonus: 0 },
    dexterity: { base: number, bonus: 0 },
    constitution: { base: number, bonus: 0 },
    intelligence: { base: number, bonus: 0 },
    wisdom: { base: number, bonus: 0 },
    charisma: { base: number, bonus: 0 }
  }
}
```

**Validation**:
- All six abilities must have a score assigned
- Point Buy: Must not exceed 27 points
- Manual: Confirmation for scores < 3 or > 18

---

### Step 3: Species Selection

**Purpose**: Choose character race/species with rich lore and mechanics

**Data Source**: Compendium system (`/compendium/races/`)

**UI Layout**:
```
┌──────────────────────────────────────────────────────────┐
│  "Choose Your Heritage"                                  │
├──────────────────────────────────────────────────────────┤
│  [Search: ________]  [Filters: Source ▼]                │
├──────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐       │
│  │   Human     │ │    Elf      │ │   Dwarf     │       │
│  │   [Image]   │ │   [Image]   │ │   [Image]   │       │
│  │             │ │             │ │             │       │
│  └─────────────┘ └─────────────┘ └─────────────┘       │
│  [Scrollable Grid View]                                 │
└──────────────────────────────────────────────────────────┘

[Selection Expands to Detail View]
┌──────────────────────────────────────────────────────────┐
│  ┌─────────────┐  High Elf                              │
│  │             │                                         │
│  │   [Large    │  "Elves are a magical people of        │
│  │    Image]   │   otherworldly grace, living in        │
│  │             │   the world but not entirely part      │
│  │             │   of it..."                            │
│  └─────────────┘                                         │
│                                                          │
│  Ability Score Increases:                               │
│  • Dexterity +2                                         │
│  • Intelligence +1                                      │
│                                                          │
│  Racial Traits:                                         │
│  • Darkvision (60 ft.)                                  │
│  • Keen Senses (Proficiency: Perception)               │
│  • Fey Ancestry (Advantage vs. charm, immune to sleep) │
│  • Trance (4-hour rest instead of 8)                   │
│  • Elf Weapon Training (Proficiency with swords/bows) │
│  • Cantrip (Choose one wizard cantrip)                │
│  • Extra Language                                       │
│                                                          │
│  Languages: Common, Elvish, [Choose 1]                  │
│  Size: Medium (5-6 feet tall)                          │
│  Speed: 30 feet                                         │
│                                                          │
│  [◀ Back to List]         [Select High Elf ✓]          │
└──────────────────────────────────────────────────────────┘
```

**Features**:
- **Grid/List View Toggle**: Visual cards or compact list
- **Search**: Filter by name
- **Filters**: Source book, size
- **Sorting**: Alphabetical, popular, source
- **Images**: Species artwork from 5etools
- **Flavor Text**: Full lore description from compendium
- **Mechanics Preview**: Ability score bonuses, traits, proficiencies

**Sub-Species/Variants**:
- If species has sub-races (e.g., High Elf, Wood Elf), show selection after main choice
- Display differences clearly

**Choice Dependencies**:
- Some features require sub-choices (e.g., choose a language, choose a cantrip)
- Handle inline with expandable sections

**Data Captured**:
```javascript
{
  species: {
    name: string,
    source: string,
    subrace: string | null,
    abilityBonuses: { [ability]: number },
    size: string,
    speed: { walk: number, ... },
    darkvision: number,
    traits: Feature[],
    proficiencies: { languages: [], tools: [], ... },
    choices: { 
      cantrip?: string,
      language?: string,
      skill?: string,
      ...
    }
  }
}
```

**Validation**:
- Species selection required
- All required choices made (languages, cantrips, etc.)

**Preview Panel** (Right Sidebar):
- Updated ability scores (base + racial bonuses)
- Updated proficiencies
- Preview of racial features

---

### Step 4: Background Selection

**Purpose**: Choose character background for skills, tools, equipment, and story hooks

**Data Source**: Compendium system (`/compendium/backgrounds/`)

**UI Layout**: Similar to Species Selection

**Background Card**:
```
┌──────────────────────────────────────────────────────┐
│  Acolyte                                             │
├──────────────────────────────────────────────────────┤
│  [Background Artwork]                                │
│                                                      │
│  "You have spent your life in service to a temple   │
│   devoted to a specific god or pantheon..."         │
│                                                      │
│  Skill Proficiencies: Insight, Religion             │
│  Languages: Two of your choice                      │
│  Equipment:                                          │
│  • Holy symbol                                      │
│  • Prayer book or wheel                            │
│  • 5 sticks of incense                             │
│  • Vestments                                        │
│  • Common clothes                                   │
│  • Belt pouch with 15 gp                           │
│                                                      │
│  Feature: Shelter of the Faithful                   │
│  "You command respect in temples of your faith,     │
│   and can receive free healing and care..."         │
│                                                      │
│  Suggested Characteristics:                         │
│  [Personality Traits, Ideals, Bonds, Flaws tables]  │
└──────────────────────────────────────────────────────┘
```

**Features**:
- **Background Story**: Rich narrative description
- **Skills**: Automatic proficiency grants
- **Languages/Tools**: Choice selections
- **Starting Equipment**: Preview items character will receive
- **Background Feature**: Special ability/privilege
- **Personality Suggestions**: Tables for traits, ideals, bonds, flaws (used in Step 7)

**Data Captured**:
```javascript
{
  background: {
    name: string,
    source: string,
    skillProficiencies: string[],
    toolProficiencies: string[],
    languages: string[],
    startingEquipment: InventoryItem[],
    feature: Feature,
    suggestedCharacteristics: {
      traits: string[],
      ideals: string[],
      bonds: string[],
      flaws: string[]
    }
  }
}
```

**Validation**:
- Background selected
- All language/tool choices made

---

### Step 5: Class Selection

**Purpose**: Choose character class, subclass (if applicable), and class features

**Data Source**: Compendium system (`/compendium/classes/`)

**UI Layout**:

```
┌──────────────────────────────────────────────────────┐
│  "Choose Your Path"                                  │
├──────────────────────────────────────────────────────┤
│  [Class Grid - Large Cards with Icons]              │
│                                                      │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐              │
│  │ Fighter │ │ Wizard  │ │ Cleric  │              │
│  │ [Icon]  │ │ [Icon]  │ │ [Icon]  │              │
│  │ d10 HP  │ │ d6 HP   │ │ d8 HP   │              │
│  └─────────┘ └─────────┘ └─────────┘              │
└──────────────────────────────────────────────────────┘

[Selection Expands]
┌──────────────────────────────────────────────────────┐
│  Fighter                                             │
├──────────────────────────────────────────────────────┤
│  [Class Artwork]                                     │
│                                                      │
│  "A master of martial combat, skilled with a        │
│   variety of weapons and armor."                    │
│                                                      │
│  Hit Die: d10                                        │
│  Primary Ability: Strength or Dexterity            │
│  Saves: Strength, Constitution                      │
│  Skills: Choose 2 from Athletics, Acrobatics,       │
│          History, Insight, Intimidation,            │
│          Perception, Survival                       │
│                                                      │
│  Starting Proficiencies:                            │
│  • Armor: All armor, shields                        │
│  • Weapons: Simple weapons, martial weapons         │
│  • Tools: None                                      │
│                                                      │
│  Level 1 Features:                                  │
│  ┌────────────────────────────────────────┐         │
│  │ Fighting Style (Choose 1)              │         │
│  │ ○ Archery: +2 to ranged attacks       │         │
│  │ ○ Defense: +1 AC in armor             │         │
│  │ ○ Dueling: +2 damage with 1H weapon   │         │
│  │ ○ Great Weapon Fighting: Reroll 1s/2s │         │
│  │ ○ Protection: Impose disadvantage      │         │
│  │ ○ Two-Weapon Fighting: Add mod to 2nd │         │
│  └────────────────────────────────────────┘         │
│                                                      │
│  ┌────────────────────────────────────────┐         │
│  │ Second Wind                            │         │
│  │ "Regain 1d10 + fighter level HP       │         │
│  │  as a bonus action. (1/short rest)"   │         │
│  └────────────────────────────────────────┘         │
│                                                      │
│  Subclass (Available at Level 3):                   │
│  • Champion                                         │
│  • Battle Master                                    │
│  • Eldritch Knight                                  │
│                                                      │
│  [Select Fighter ✓]                                │
└──────────────────────────────────────────────────────┘
```

**Class Selection Features**:
- **Class Grid**: Visual overview of all classes
- **Hit Die**: Shows HP potential
- **Primary Ability**: Suggested main stat
- **Proficiencies**: Full list of armor, weapons, tools, saves
- **Skill Selection**: Interactive choice of starting skills
- **Class Features**: Level 1 features with choices (e.g., Fighting Style)
- **Subclass Info**: Preview of subclasses available later

**Spellcaster Classes**:

If spellcaster (Wizard, Cleric, Druid, etc.), additional UI:

```
┌──────────────────────────────────────────────────────┐
│  Spellcasting                                        │
├──────────────────────────────────────────────────────┤
│  Spellcasting Ability: Intelligence                  │
│  Spell Save DC: 8 + prof + INT mod = 13             │
│  Spell Attack: prof + INT mod = +5                  │
│                                                      │
│  Cantrips Known: 3                                   │
│  Spells Known: 6 (Prepared: INT mod + level)        │
│  Spell Slots: 2 × 1st level                         │
│                                                      │
│  ┌────────────────────────────────────────┐         │
│  │ Select Cantrips (3)                    │         │
│  │ ☑ Fire Bolt                            │         │
│  │ ☑ Mage Hand                            │         │
│  │ ☑ Prestidigitation                     │         │
│  │ ☐ Light                                 │         │
│  │ ☐ Ray of Frost                         │         │
│  └────────────────────────────────────────┘         │
│                                                      │
│  ┌────────────────────────────────────────┐         │
│  │ Select 1st Level Spells (6)            │         │
│  │ [Searchable, filterable list]          │         │
│  │ ☑ Magic Missile                        │         │
│  │ ☑ Shield                               │         │
│  │ ☑ Mage Armor                           │         │
│  │ ☑ Detect Magic                         │         │
│  │ ☑ Identify                             │         │
│  │ ☑ Sleep                                │         │
│  └────────────────────────────────────────┘         │
└──────────────────────────────────────────────────────┘
```

**Data Captured**:
```javascript
{
  characterClass: {
    className: string,
    source: string,
    level: 1,
    subclass: null, // Set at level 3+
    hitDice: string, // 'd10'
    hitPointsRolled: number, // First level is max
    spellcastingAbility: 'int' | 'wis' | 'cha' | null,
    proficiencies: {
      armor: string[],
      weapons: string[],
      tools: string[],
      saves: string[]
    },
    skills: string[], // Selected skills
    features: Feature[], // Level 1 features
    choices: {
      fightingStyle?: string,
      expertise?: string[],
      ...
    },
    spellcasting?: {
      cantrips: Spell[],
      knownSpells: Spell[],
      preparedSpells: string[] // spell IDs
    }
  }
}
```

**Validation**:
- Class selected
- Required skill selections made (e.g., 2 from fighter list)
- Class feature choices made (e.g., Fighting Style)
- Spellcasters: Correct number of cantrips and spells selected

---

### Step 6: Equipment Selection

**Purpose**: Choose starting equipment from class and background options

**Data Sources**:
- Class starting equipment options (from class data)
- Background equipment (fixed)
- Optional: Starting gold for custom purchases

**UI Layout**:

```
┌──────────────────────────────────────────────────────┐
│  "Equip Your Hero"                                   │
├──────────────────────────────────────────────────────┤
│  [Tab: Class Equipment]  [Tab: Background]           │
├──────────────────────────────────────────────────────┤
│  Class Equipment (Fighter):                          │
│                                                      │
│  Choice 1: Armor                                     │
│  ○ Chain Mail (AC 16, Heavy)                        │
│  ○ Leather Armor (AC 11 + DEX, Light) + Longbow     │
│                                                      │
│  Choice 2: Weapons                                   │
│  ○ Martial weapon + Shield                          │
│    ├─ Longsword + Shield (recommended)              │
│    └─ [Choose different weapon ▼]                   │
│  ○ Two Martial Weapons                              │
│    └─ [Choose weapons ▼]                            │
│                                                      │
│  Choice 3: Ranged Weapon                            │
│  ○ Light Crossbow + 20 bolts                        │
│  ○ Two Handaxes                                     │
│                                                      │
│  Choice 4: Pack                                      │
│  ○ Dungeoneer's Pack                                │
│  ○ Explorer's Pack                                  │
│                                                      │
│  ───────────────────────────────────────────        │
│  Background Equipment (Soldier):                     │
│  • Insignia of rank                                 │
│  • Trophy from fallen enemy                         │
│  • Bone dice set                                    │
│  • Common clothes                                   │
│  • Belt pouch with 10 gp                           │
│  ───────────────────────────────────────────        │
│                                                      │
│  [Preview Inventory ▼]                              │
│  Total Weight: 85 lbs (Capacity: 150 lbs)          │
│  Total Value: 235 gp                                │
└──────────────────────────────────────────────────────┘
```

**Equipment Choices**:
- **Class Equipment**: Multiple choice selections (Option A or B)
- **Background Equipment**: Fixed items (auto-added)
- **Starting Gold**: Alternative to class equipment (roll dice for gold amount)

**Preview Panel**:
- Live inventory preview
- Weight calculation (vs. carrying capacity from STR)
- AC calculation preview (if armor selected)
- Currency from background

**Optional: Buy Equipment**:
- Toggle: "Use starting gold instead" (rolls for gold based on class)
- Opens shop interface with class starting gold
- Browse compendium items to purchase

**Data Captured**:
```javascript
{
  equipment: {
    method: 'standard' | 'gold',
    classChoices: {
      choice1: InventoryItem | InventoryItem[],
      choice2: InventoryItem | InventoryItem[],
      ...
    },
    backgroundItems: InventoryItem[],
    purchasedItems?: InventoryItem[],
    startingGold: number
  }
}
```

**Validation**:
- All class equipment choices made (or gold option selected)
- If gold: Ensure spending doesn't exceed rolled amount

---

### Step 7: Personalization

**Purpose**: Define character identity, appearance, and personality

**UI Layout**:

```
┌──────────────────────────────────────────────────────┐
│  "Bring Your Character to Life"                     │
├──────────────────────────────────────────────────────┤
│  [Portrait Upload Area]                              │
│  ┌────────────────────┐                              │
│  │                    │   Character Name:            │
│  │   [Upload Image]   │   [_________________]        │
│  │   or Drag & Drop   │                              │
│  │                    │   Alignment:                 │
│  │   Suggested Size:  │   [Lawful Good ▼]           │
│  │   400x400px        │                              │
│  └────────────────────┘   Deity/Patron (optional):   │
│                          [_________________]          │
│  [Token Upload Area]                                 │
│  ┌────────────────────┐                              │
│  │                    │   Physical Appearance:       │
│  │   [Upload Token]   │   Age:     [___] years       │
│  │   or Use Portrait  │   Height:  [___] ft [__] in  │
│  │                    │   Weight:  [___] lbs         │
│  │   Suggested Size:  │   Eyes:    [___________]     │
│  │   200x200px        │   Skin:    [___________]     │
│  └────────────────────┘   Hair:    [___________]     │
│                                                      │
│  ─────────────────────────────────────────          │
│  Personality:                                        │
│                                                      │
│  Personality Traits (suggested from background):     │
│  [Dropdown with suggestions or manual entry]        │
│  1. [_________________________________]              │
│  2. [_________________________________]              │
│                                                      │
│  Ideals:                                            │
│  [_________________________________]                 │
│                                                      │
│  Bonds:                                             │
│  [_________________________________]                 │
│                                                      │
│  Flaws:                                             │
│  [_________________________________]                 │
│                                                      │
│  Backstory (optional):                              │
│  [Rich text editor with formatting]                 │
│  ┌────────────────────────────────────────┐         │
│  │                                        │         │
│  │ Write your character's history...     │         │
│  │                                        │         │
│  └────────────────────────────────────────┘         │
└──────────────────────────────────────────────────────┘
```

**Features**:
- **Portrait Upload**: Drag & drop or file picker for character image
- **Token Upload**: Separate token for map (or auto-crop portrait)
- **Name**: Character name (required)
- **Alignment**: Dropdown selection
- **Physical Description**: Age, height, weight, eyes, skin, hair
- **Personality**: Traits, ideals, bonds, flaws (pre-populated suggestions from background)
- **Backstory**: Rich text editor for character history

**Portrait/Token Handling**:
- Store as base64 data URL in character data
- Auto-generate token from portrait (circular crop, scale to 200x200)
- Default placeholder if no image uploaded

**Data Captured**:
```javascript
{
  identity: {
    name: string,
    alignment: string,
    deity: string,
    age: number,
    height: string,
    weight: number,
    eyes: string,
    skin: string,
    hair: string
  },
  personality: {
    traits: string[],
    ideals: string,
    bonds: string,
    flaws: string,
    backstory: string
  },
  images: {
    portrait: string, // base64 data URL
    token: string     // base64 data URL
  }
}
```

**Validation**:
- Character name required (min 2 characters)
- Alignment selected
- All other fields optional but encouraged

---

### Step 8: Review & Finalize

**Purpose**: Review all choices, preview character sheet, and create character

**UI Layout**:

```
┌──────────────────────────────────────────────────────┐
│  "Your Hero Awaits"                                  │
├──────────────────────────────────────────────────────┤
│  ┌──────────┐  Aldric Strongarm                      │
│  │ Portrait │  Human Fighter (Level 1)               │
│  │          │  Soldier Background                     │
│  │          │  Lawful Good                           │
│  └──────────┘                                         │
│                                                      │
│  [Summary Tabs]                                      │
│  ● Stats  ○ Features  ○ Equipment  ○ Spells         │
│                                                      │
│  ┌────────────────────────────────────────┐         │
│  │ Ability Scores:                        │         │
│  │ STR 16 (+3)  DEX 14 (+2)  CON 15 (+2) │         │
│  │ INT 10 (+0)  WIS 12 (+1)  CHA  8 (-1) │         │
│  │                                        │         │
│  │ AC: 18  HP: 12  Initiative: +2        │         │
│  │ Speed: 30 ft.  Proficiency: +2        │         │
│  │                                        │         │
│  │ Saving Throws:                         │         │
│  │ STR +5  CON +4  (others by modifier)  │         │
│  │                                        │         │
│  │ Skills:                                │         │
│  │ Athletics +5, Intimidation +1          │         │
│  │ (+ Perception, Survival from Soldier)  │         │
│  │                                        │         │
│  │ Proficiencies:                         │         │
│  │ All armor, shields, all weapons        │         │
│  │ Languages: Common                      │         │
│  └────────────────────────────────────────┘         │
│                                                      │
│  [Edit: Step 2 - Ability Scores]                    │
│  [Edit: Step 3 - Species]                           │
│  [Edit: Step 4 - Background]                        │
│  [Edit: Step 5 - Class]                             │
│  [Edit: Step 6 - Equipment]                         │
│  [Edit: Step 7 - Personalization]                   │
│                                                      │
│  ┌────────────────────────────────────────┐         │
│  │ ☐ Save as Template                     │         │
│  │   Template Name: [_______________]     │         │
│  └────────────────────────────────────────┘         │
│                                                      │
│  [◀ Back]         [Create Character ✓]              │
└──────────────────────────────────────────────────────┘
```

**Summary Sections**:

1. **Stats Tab**:
   - Final ability scores (base + racial bonuses)
   - Calculated stats: AC, HP, Initiative, Speed, Prof Bonus
   - Saving throws with proficiencies highlighted
   - Skills with proficiencies highlighted
   - Proficiencies summary
   - Languages

2. **Features Tab**:
   - Racial traits
   - Class features
   - Background feature

3. **Equipment Tab**:
   - Complete inventory list
   - Currency
   - Weight/encumbrance
   - Equipped items highlighted

4. **Spells Tab** (if spellcaster):
   - Cantrips known
   - Spells known/prepared
   - Spell slots
   - Spell save DC and attack bonus

**Edit Links**:
- Quick links to jump back to any step
- Changes preserved without resetting other steps

**Template Option**:
- Checkbox to save as template for quick creation later
- Template name input
- Saves all choices except name/appearance for reuse

**Final Actions**:
- **Create Character**: 
  - Validates all required data
  - Generates character ID
  - Creates full [`PlayerCharacter`](../src/models/PlayerCharacter.js:363) object
  - Saves to localStorage
  - Dispatches `CREATE_PLAYER_CHARACTER` action
  - Opens character sheet
  - Shows success notification

**Data Captured**: (Consolidates all previous steps)

---

## Data Architecture

### Charactermancer State Structure

```javascript
{
  // Workflow control
  isActive: boolean,
  currentStep: number, // 1-8
  completedSteps: number[], // [1, 2, 3] etc.
  
  // Step data
  step1_method: {
    creationMethod: 'guided' | 'quick' | 'manual',
    selectedTemplate: string | null
  },
  
  step2_abilityScores: {
    generationMethod: 'standard' | 'pointBuy' | 'roll' | 'manual',
    rollMethod: '4d6drop1' | '3d6' | '2d6plus6' | null,
    abilityScores: {
      strength: { base: number, bonus: 0 },
      dexterity: { base: number, bonus: 0 },
      constitution: { base: number, bonus: 0 },
      intelligence: { base: number, bonus: 0 },
      wisdom: { base: number, bonus: 0 },
      charisma: { base: number, bonus: 0 }
    }
  },
  
  step3_species: {
    species: CompendiumSpecies,
    subrace: string | null,
    choices: { [key: string]: any }
  },
  
  step4_background: {
    background: CompendiumBackground,
    choices: { [key: string]: any }
  },
  
  step5_class: {
    characterClass: CompendiumClass,
    skills: string[],
    features: Feature[],
    choices: { [key: string]: any },
    spellcasting: {
      cantrips: Spell[],
      spells: Spell[]
    } | null
  },
  
  step6_equipment: {
    method: 'standard' | 'gold',
    classChoices: { [key: string]: InventoryItem[] },
    purchasedItems: InventoryItem[],
    startingGold: number
  },
  
  step7_personalization: {
    identity: {
      name: string,
      alignment: string,
      deity: string,
      age: number,
      height: string,
      weight: number,
      eyes: string,
      skin: string,
      hair: string
    },
    personality: {
      traits: string[],
      ideals: string,
      bonds: string,
      flaws: string,
      backstory: string
    },
    images: {
      portrait: string,
      token: string
    }
  },
  
  step8_review: {
    saveAsTemplate: boolean,
    templateName: string
  },
  
  // Metadata
  sessionId: string,
  startedAt: number,
  lastSavedAt: number
}
```

### Validation Rules

**Step 1**: Method selection required

**Step 2**: 
- All six ability scores assigned
- Point Buy: Total ≤ 27 points
- Manual: Confirmation for unusual values

**Step 3**:
- Species selected
- All required choices made (languages, cantrips, etc.)

**Step 4**:
- Background selected
- All language/tool choices made

**Step 5**:
- Class selected
- Required skill count selected
- All feature choices made
- Spellcasters: Correct spell/cantrip count

**Step 6**:
- All equipment choices made OR gold method with valid purchases

**Step 7**:
- Character name (min 2 characters)
- Alignment selected

**Step 8**:
- All previous steps validated

---

## UI Components

### Component Hierarchy

```
src/components/Charactermancer/
├── CharactermancerModal.jsx              # Main modal container
│   ├── CharactermancerHeader.jsx         # Progress bar, step indicator
│   ├── CharactermancerContent.jsx        # Step content switcher
│   │   ├── steps/
│   │   │   ├── Step1_Welcome.jsx
│   │   │   ├── Step2_AbilityScores.jsx
│   │   │   │   ├── StandardArraySelector.jsx
│   │   │   │   ├── PointBuySelector.jsx
│   │   │   │   ├── RollingSelector.jsx
│   │   │   │   └── ManualEntrySelector.jsx
│   │   │   ├── Step3_Species.jsx
│   │   │   │   ├── SpeciesGrid.jsx
│   │   │   │   ├── SpeciesCard.jsx
│   │   │   │   └── SpeciesDetailView.jsx
│   │   │   ├── Step4_Background.jsx
│   │   │   │   ├── BackgroundGrid.jsx
│   │   │   │   └── BackgroundDetailView.jsx
│   │   │   ├── Step5_Class.jsx
│   │   │   │   ├── ClassGrid.jsx
│   │   │   │   ├── ClassDetailView.jsx
│   │   │   │   ├── SkillSelector.jsx
│   │   │   │   ├── FeatureChoiceSelector.jsx
│   │   │   │   └── SpellSelector.jsx
│   │   │   ├── Step6_Equipment.jsx
│   │   │   │   ├── EquipmentChoiceCard.jsx
│   │   │   │   ├── InventoryPreview.jsx
│   │   │   │   └── GoldPurchaseInterface.jsx
│   │   │   ├── Step7_Personalization.jsx
│   │   │   │   ├── ImageUploader.jsx
│   │   │   │   ├── PersonalityEditor.jsx
│   │   │   │   └── BackstoryEditor.jsx
│   │   │   └── Step8_Review.jsx
│   │   │       ├── CharacterSummary.jsx
│   │   │       ├── StatBlockPreview.jsx
│   │   │       └── EditStepLinks.jsx
│   └── CharactermancerFooter.jsx         # Navigation buttons
│
├── shared/
│   ├── ProgressIndicator.jsx             # Step progress bar
│   ├── AbilityScoreBox.jsx               # Reusable ability score display
│   ├── DiceRoller.jsx                    # Dice rolling animation
│   ├── CompendiumBrowser.jsx             # Generic compendium item browser
│   ├── ChoiceSelector.jsx                # Multi-option choice UI
│   └── ValidationError.jsx               # Error message display
│
└── Charactermancer.css                   # Styling
```

### Key Component Specifications

#### CharactermancerModal.jsx

**Props**: None (manages own state)

**State**:
```javascript
{
  isOpen: boolean,
  charactermancerState: CharactermancerState,
  validationErrors: { [stepNumber]: string[] }
}
```

**Features**:
- Full-screen overlay modal
- Parchment theme background
- Escape key to close (with confirmation)
- Manages charactermancer state
- Dispatches actions to GameContext on completion

#### ProgressIndicator.jsx

**Props**:
```javascript
{
  currentStep: number,
  completedSteps: number[],
  stepLabels: string[],
  onStepClick: (stepNumber) => void
}
```

**Visual**: Horizontal bar with numbered circles, lines connecting them

```
[●]────[●]────[○]────[○]────[○]────[○]────[○]────[○]
 1      2      3      4      5      6      7      8
Ability Species Back  Class Equip  Person Review
Scores        ground
```

- ● = Completed (filled, green)
- ◐ = Current (outlined, pulsing)
- ○ = Incomplete (outlined, gray)

**Interaction**: Click completed or current step to jump

#### AbilityScoreBox.jsx

**Props**:
```javascript
{
  ability: 'strength' | 'dexterity' | ... ,
  score: number,
  bonus: number,
  modifier: number,
  editable: boolean,
  onScoreChange: (newScore) => void,
  size: 'small' | 'medium' | 'large'
}
```

**Visual**:
```
┌─────────┐
│   STR   │
│   15    │ ← Score (large)
│   +2    │ ← Modifier (medium)
└─────────┘
```

**Variants**: Different sizes for different contexts

#### DiceRoller.jsx

**Props**:
```javascript
{
  notation: string, // '4d6drop1', '3d6', etc.
  onRollComplete: (result) => void,
  autoRoll: boolean
}
```

**Features**:
- Animated dice using [`useDice`](../src/hooks/useDice.js:17) hook
- Shows individual dice results
- Highlights dropped dice (for 4d6 drop lowest)
- Sound effects
- "Roll" button or auto-trigger

**Visual**:
```
Rolling 4d6 (drop lowest):
[⚄ 5] [⚅ 6] [⚀ 1] [⚃ 4]
              ❌ Dropped

Total: 15
```

#### CompendiumBrowser.jsx

**Props**:
```javascript
{
  category: 'species' | 'backgrounds' | 'classes',
  onSelect: (item) => void,
  filters: FilterConfig,
  viewMode: 'grid' | 'list'
}
```

**Features**:
- Search bar with debouncing
- Source book filters
- Grid/list view toggle
- Virtual scrolling for performance
- Loading states
- Empty states

**Reusable** for Species, Background, Class selection

---

## Integration with Compendium

### Data Flow

```
Charactermancer Step
       ↓
CompendiumBrowser Component
       ↓
compendiumDataLoader.loadCategoryData(category)
       ↓
Fetch JSON from /assets/compendium/data/{category}/
       ↓
Parse and cache data
       ↓
Display in browser
       ↓
User selects item
       ↓
Item data captured in charactermancer state
```

### Compendium Data Loader

**File**: `src/utils/compendiumDataLoader.js` (follows [`monsterDataLoader.js`](../src/utils/monsterDataLoader.js:1) pattern)

```javascript
const COMPENDIUM_PATH = '/assets/compendium/data';

const cache = {
  index: null,
  categories: new Map() // categoryId -> items[]
};

export const loadCompendiumIndex = async () => {
  if (cache.index) return cache.index;
  
  const response = await fetch(`${COMPENDIUM_PATH}/index.json`);
  cache.index = await response.json();
  return cache.index;
};

export const loadCategoryData = async (categoryId) => {
  if (cache.categories.has(categoryId)) {
    return cache.categories.get(categoryId);
  }
  
  const index = await loadCompendiumIndex();
  const category = index.categories[categoryId];
  
  const response = await fetch(`${COMPENDIUM_PATH}/${category.dataFile}`);
  const data = await response.json();
  
  cache.categories.set(categoryId, data);
  return data;
};
```

### Species Data Structure

```json
{
  "name": "High Elf",
  "source": "PHB",
  "page": 23,
  "size": "M",
  "speed": { "walk": 30 },
  "ability": [
    { "dex": 2 },
    { "int": 1 }
  ],
  "darkvision": 60,
  "traitTags": ["Keen Senses"],
  "languageProficiencies": [
    { "common": true },
    { "elvish": true },
    { "anyStandard": 1 }
  ],
  "skillProficiencies": [
    { "perception": true }
  ],
  "entries": [
    "As a high elf, you have a keen mind..."
  ],
  "additionalSpells": [
    {
      "innate": {
        "0": {
          "daily": { "1": ["1 wizard cantrip"] }
        }
      }
    }
  ]
}
```

### Background Data Structure

```json
{
  "name": "Acolyte",
  "source": "PHB",
  "page": 127,
  "skillProficiencies": [
    { "insight": true },
    { "religion": true }
  ],
  "languageProficiencies": [
    { "anyStandard": 2 }
  ],
  "startingEquipment": [
    { "item": "holy symbol", "quantity": 1 },
    { "item": "prayer book", "quantity": 1 },
    { "item": "stick of incense", "quantity": 5 },
    { "item": "vestments", "quantity": 1 },
    { "_": "common clothes" },
    { "item": "belt pouch", "containingCoins": { "gp": 15 } }
  ],
  "feature": {
    "name": "Shelter of the Faithful",
    "entries": [
      "As an acolyte, you command the respect..."
    ]
  },
  "entries": [
    "You have spent your life in service..."
  ]
}
```

### Class Data Structure

```json
{
  "name": "Fighter",
  "source": "PHB",
  "page": 70,
  "hd": { "number": 1, "faces": 10 },
  "proficiency": ["str", "con"],
  "startingProficiencies": {
    "armor": ["light", "medium", "heavy", "shields"],
    "weapons": ["simple", "martial"],
    "skills": {
      "choose": {
        "from": ["acrobatics", "animal handling", "athletics", "history", "insight", "intimidation", "perception", "survival"],
        "count": 2
      }
    }
  },
  "startingEquipment": {
    "additionalFromBackground": true,
    "default": [
      { "a": ["chain mail"], "b": ["leather armor", "longbow", "arrow|20"] },
      { "a": ["martial weapon", "shield"], "b": ["martial weapon|2"] }
    ],
    "goldAlternative": "5d4 × 10"
  },
  "classFeatures": [
    {
      "name": "Fighting Style",
      "level": 1,
      "entries": [
        "You adopt a fighting style..."
      ],
      "consumes": {
        "name": "Fighting Style",
        "amount": 1
      }
    },
    {
      "name": "Second Wind",
      "level": 1,
      "entries": [
        "You have a limited well of stamina..."
      ]
    }
  ],
  "subclassTitle": "Martial Archetype",
  "subclasses": [
    { "name": "Champion", "source": "PHB" },
    { "name": "Battle Master", "source": "PHB" }
  ]
}
```

---

## Calculation Engine

### Derived Stats Calculation

All calculations follow patterns from [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:77)

**File**: `src/utils/charactermancerCalculations.js`

```javascript
import {
  calculateProficiencyBonus,
  calculateAbilityModifier,
  getTotalAbilityScore,
  calculateAC,
  calculateSkillModifier,
  calculateSpellSaveDC,
  calculateSpellAttackBonus
} from '../models/PlayerCharacter.js';

/**
 * Calculate all derived stats for charactermancer preview
 */
export function calculateCharacterStats(charactermancerState) {
  const { step2_abilityScores, step3_species, step5_class } = charactermancerState;
  
  // Apply racial bonuses to ability scores
  const finalAbilities = applyRacialBonuses(
    step2_abilityScores.abilityScores,
    step3_species.species
  );
  
  // Calculate modifiers
  const abilityModifiers = {
    strength: calculateAbilityModifier(finalAbilities.strength.base),
    dexterity: calculateAbilityModifier(finalAbilities.dexterity.base),
    constitution: calculateAbilityModifier(finalAbilities.constitution.base),
    intelligence: calculateAbilityModifier(finalAbilities.intelligence.base),
    wisdom: calculateAbilityModifier(finalAbilities.wisdom.base),
    charisma: calculateAbilityModifier(finalAbilities.charisma.base)
  };
  
  // Proficiency bonus (always +2 at level 1)
  const proficiencyBonus = 2;
  
  // HP calculation
  const hitDie = step5_class.characterClass.hitDice;
  const hitDieMax = parseInt(hitDie.substring(1)); // 'd10' -> 10
  const maxHP = hitDieMax + abilityModifiers.constitution;
  
  // AC calculation (from equipment)
  const ac = calculateACFromEquipment(
    charactermancerState.step6_equipment,
    abilityModifiers.dexterity
  );
  
  // Initiative
  const initiative = abilityModifiers.dexterity;
  
  // Speed (racial base)
  const speed = step3_species.species.speed.walk || 30;
  
  // Saving throws (proficient based on class)
  const savingThrows = {};
  ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach(ability => {
    const isProficient = step5_class.characterClass.proficiencies.saves.includes(ability);
    savingThrows[ability] = {
      modifier: abilityModifiers[ability] + (isProficient ? proficiencyBonus : 0),
      proficient: isProficient
    };
  });
  
  // Skills
  const skills = calculateSkills(
    abilityModifiers,
    step5_class.skills,
    step4_background.background.skillProficiencies,
    step3_species.species.skillProficiencies,
    proficiencyBonus
  );
  
  // Spellcasting (if applicable)
  let spellcasting = null;
  if (step5_class.characterClass.spellcastingAbility) {
    const ability = step5_class.characterClass.spellcastingAbility;
    spellcasting = {
      ability,
      spellSaveDC: 8 + proficiencyBonus + abilityModifiers[ability],
      spellAttackBonus: proficiencyBonus + abilityModifiers[ability]
    };
  }
  
  return {
    abilityScores: finalAbilities,
    abilityModifiers,
    proficiencyBonus,
    hp: { max: maxHP, current: maxHP },
    ac,
    initiative,
    speed,
    savingThrows,
    skills,
    spellcasting
  };
}

/**
 * Apply racial ability bonuses
 */
function applyRacialBonuses(baseAbilities, species) {
  const result = { ...baseAbilities };
  
  if (species.abilityBonuses) {
    Object.entries(species.abilityBonuses).forEach(([ability, bonus]) => {
      result[ability].bonus += bonus;
    });
  }
  
  return result;
}

/**
 * Calculate AC from equipment choices
 */
function calculateACFromEquipment(equipmentState, dexModifier) {
  const equippedArmor = findEquippedArmor(equipmentState);
  
  if (!equippedArmor) {
    return 10 + dexModifier; // Unarmored
  }
  
  let ac = equippedArmor.ac;
  
  if (equippedArmor.type === 'light') {
    ac += dexModifier;
  } else if (equippedArmor.type === 'medium') {
    ac += Math.min(dexModifier, 2);
  }
  // Heavy armor: no DEX bonus
  
  // Add shield
  const shield = findEquippedShield(equipmentState);
  if (shield) {
    ac += 2;
  }
  
  return ac;
}
```

---

## Character Model Population

### Mapping Charactermancer to PlayerCharacter

**File**: `src/utils/charactermancerToPC.js`

```javascript
import {
  createPlayerCharacter,
  createInventoryItem,
  createFeature,
  createSpell
} from '../models/PlayerCharacter.js';

/**
 * Convert completed charactermancer state to PlayerCharacter object
 */
export function createPCFromCharactermancer(charactermancerState) {
  const {
    step2_abilityScores,
    step3_species,
    step4_background,
    step5_class,
    step6_equipment,
    step7_personalization
  } = charactermancerState;
  
  // Calculate final stats
  const stats = calculateCharacterStats(charactermancerState);
  
  // Create base character
  const character = createPlayerCharacter({
    name: step7_personalization.identity.name,
    race: step3_species.species.name,
    characterClass: step5_class.characterClass.name,
    level: 1,
    abilityScores: stats.abilityScores
  });
  
  // Populate identity
  character.alignment = step7_personalization.identity.alignment;
  character.age = step7_personalization.identity.age;
  character.height = step7_personalization.identity.height;
  character.weight = step7_personalization.identity.weight;
  character.appearance = {
    age: step7_personalization.identity.age,
    height: step7_personalization.identity.height,
    weight: step7_personalization.identity.weight,
    eyes: step7_personalization.identity.eyes,
    skin: step7_personalization.identity.skin,
    hair: step7_personalization.identity.hair
  };
  
  // Background
  character.background = {
    name: step4_background.background.name,
    trait: step7_personalization.personality.traits.join(', '),
    ideal: step7_personalization.personality.ideals,
    bond: step7_personalization.personality.bonds,
    flaw: step7_personalization.personality.flaws
  };
  
  // Notes/Backstory
  character.notes = step7_personalization.personality.backstory;
  
  // Saving Throws
  Object.entries(stats.savingThrows).forEach(([ability, data]) => {
    character.savingThrows[ability].proficient = data.proficient;
  });
  
  // Skills
  Object.entries(stats.skills).forEach(([skillName, data]) => {
    character.skills[skillName].proficient = data.proficient;
  });
  
  // HP
  character.hitPoints.max = stats.hp.max;
  character.hitPoints.current = stats.hp.max;
  character.hitDice.total = 1;
  character.hitDice.current = 1;
  character.hitDice.die = step5_class.characterClass.hitDice;
  
  // AC
  character.armorClass.base = stats.ac;
  
  // Speed
  character.speed = {
    walk: step3_species.species.speed.walk || 30,
    fly: step3_species.species.speed.fly || 0,
    swim: step3_species.species.speed.swim || 30,
    climb: step3_species.species.speed.climb || 15
  };
  
  // Proficiencies
  character.proficiencies = mergeProficiencies(
    step3_species.species,
    step4_background.background,
    step5_class.characterClass
  );
  
  // Features
  character.features = [
    ...mapRacialFeatures(step3_species.species),
    ...mapClassFeatures(step5_class.features),
    ...mapBackgroundFeatures(step4_background.background)
  ];
  
  // Inventory
  character.inventory.items = [
    ...mapEquipmentItems(step6_equipment.classChoices),
    ...mapEquipmentItems(step4_background.background.startingEquipment)
  ];
  
  // Currency
  const startingGold = step4_background.background.startingGold || 0;
  character.inventory.gp = startingGold;
  
  // Spellcasting
  if (step5_class.spellcasting) {
    character.spellcasting.ability = step5_class.characterClass.spellcastingAbility;
    character.spellcasting.spellSaveDC = stats.spellcasting.spellSaveDC;
    character.spellcasting.spellAttackBonus = stats.spellcasting.spellAttackBonus;
    
    // Add cantrips
    character.spellcasting.knownSpells = step5_class.spellcasting.cantrips.map(spell =>
      createSpell(spell)
    );
    
    // Add leveled spells
    step5_class.spellcasting.spells.forEach(spell => {
      character.spellcasting.knownSpells.push(createSpell(spell));
    });
    
    // Spell slots (level 1: 2 slots)
    if (step5_class.characterClass.spellcastingAbility) {
      character.spellcasting.spellSlots[1].max = 2;
      character.spellcasting.spellSlots[1].current = 2;
    }
  }
  
  // Images
  character.portraitImage = step7_personalization.images.portrait;
  character.tokenImage = step7_personalization.images.token;
  
  return character;
}

/**
 * Helper functions
 */
function mergeProficiencies(species, background, characterClass) {
  return {
    armor: characterClass.proficiencies.armor || [],
    weapons: characterClass.proficiencies.weapons || [],
    tools: [
      ...(background.toolProficiencies || []),
      ...(species.toolProficiencies || [])
    ],
    languages: [
      ...(species.languages || []),
      ...(background.languages || [])
    ]
  };
}

function mapRacialFeatures(species) {
  return (species.traits || []).map(trait => 
    createFeature({
      name: trait.name,
      source: species.name,
      description: trait.description || trait.entries.join('\n')
    })
  );
}

function mapClassFeatures(features) {
  return features.map(feature =>
    createFeature({
      name: feature.name,
      source: 'Class',
      description: feature.description,
      uses: feature.uses || null
    })
  );
}

function mapBackgroundFeatures(background) {
  return [
    createFeature({
      name: background.feature.name,
      source: background.name,
      description: background.feature.entries.join('\n')
    })
  ];
}

function mapEquipmentItems(equipmentList) {
  return equipmentList.map(item =>
    createInventoryItem({
      name: item.name,
      type: item.type || 'item',
      quantity: item.quantity || 1,
      weight: item.weight || 0,
      equipped: item.equipped || false,
      description: item.description || '',
      value: item.value || 0
    })
  );
}
```

---

## State Management

### GameContext Integration

**File**: [`src/context/GameContext.jsx`](../src/context/GameContext.jsx:1)

#### New State Properties

```javascript
const defaultState = {
  // ... existing state ...
  
  // Charactermancer state
  charactermancer: {
    isActive: false,
    currentStep: 1,
    completedSteps: [],
    data: {
      // Steps 1-8 data as defined in Data Architecture
    },
    sessionId: null,
    startedAt: null
  }
};
```

#### New Actions

```javascript
// Charactermancer workflow
case 'CHARACTERMANCER_START':
  // payload: { method: 'guided' | 'quick' | 'manual' }
  return {
    ...state,
    charactermancer: {
      isActive: true,
      currentStep: 1,
      completedSteps: [],
      data: initializeCharactermancerData(payload.method),
      sessionId: crypto.randomUUID(),
      startedAt: Date.now()
    }
  };

case 'CHARACTERMANCER_SET_STEP':
  // payload: stepNumber
  return {
    ...state,
    charactermancer: {
      ...state.charactermancer,
      currentStep: payload
    }
  };

case 'CHARACTERMANCER_UPDATE_STEP_DATA':
  // payload: { step: number, data: any }
  return {
    ...state,
    charactermancer: {
      ...state.charactermancer,
      data: {
        ...state.charactermancer.data,
        [`step${payload.step}_${getStepName(payload.step)}`]: payload.data
      }
    }
  };

case 'CHARACTERMANCER_COMPLETE_STEP':
  // payload: stepNumber
  return {
    ...state,
    charactermancer: {
      ...state.charactermancer,
      completedSteps: [...state.charactermancer.completedSteps, payload]
    }
  };

case 'CHARACTERMANCER_FINALIZE':
  // payload: none (uses current charactermancer state)
  const newCharacter = createPCFromCharactermancer(state.charactermancer.data);
  return {
    ...state,
    playerCharacters: new Map(state.playerCharacters).set(newCharacter.id, newCharacter),
    charactermancer: {
      isActive: false,
      currentStep: 1,
      completedSteps: [],
      data: {},
      sessionId: null,
      startedAt: null
    }
  };

case 'CHARACTERMANCER_CANCEL':
  // payload: none
  return {
    ...state,
    charactermancer: {
      isActive: false,
      currentStep: 1,
      completedSteps: [],
      data: {},
      sessionId: null,
      startedAt: null
    }
  };

case 'CHARACTERMANCER_SAVE_PROGRESS':
  // payload: none
  localStorage.setItem(
    'charactermancer_progress',
    JSON.stringify(state.charactermancer)
  );
  return state;

case 'CHARACTERMANCER_LOAD_PROGRESS':
  // payload: savedState
  return {
    ...state,
    charactermancer: payload
  };
```

### LocalStorage Persistence

**Auto-save**: Save to localStorage after each step completion

**Key**: `charactermancer_progress`

**Resume**: On app load, check for saved progress and prompt user to resume

```javascript
useEffect(() => {
  const savedProgress = localStorage.getItem('charactermancer_progress');
  if (savedProgress) {
    const confirmed = window.confirm('Resume character creation?');
    if (confirmed) {
      dispatch({ type: 'CHARACTERMANCER_LOAD_PROGRESS', payload: JSON.parse(savedProgress) });
    } else {
      localStorage.removeItem('charactermancer_progress');
    }
  }
}, []);
```

### Template System

**Save Template**:
```javascript
case 'CHARACTERMANCER_SAVE_TEMPLATE':
  // payload: { name: string, data: CharactermancerData }
  const templates = JSON.parse(localStorage.getItem('charactermancer_templates') || '{}');
  templates[payload.name] = payload.data;
  localStorage.setItem('charactermancer_templates', JSON.stringify(templates));
  return state;
```

**Load Template**:
```javascript
case 'CHARACTERMANCER_LOAD_TEMPLATE':
  // payload: templateName
  const templates = JSON.parse(localStorage.getItem('charactermancer_templates') || '{}');
  return {
    ...state,
    charactermancer: {
      ...state.charactermancer,
      data: templates[payload]
    }
  };
```

---

## Validation & Error Handling

### Validation System

**File**: `src/utils/charactermancerValidation.js`

```javascript
/**
 * Validate a specific step
 */
export function validateStep(stepNumber, stepData) {
  const validators = {
    1: validateStep1_Welcome,
    2: validateStep2_AbilityScores,
    3: validateStep3_Species,
    4: validateStep4_Background,
    5: validateStep5_Class,
    6: validateStep6_Equipment,
    7: validateStep7_Personalization,
    8: validateStep8_Review
  };
  
  return validators[stepNumber](stepData);
}

function validateStep1_Welcome(data) {
  const errors = [];
  if (!data.creationMethod) {
    errors.push('Please select a creation method.');
  }
  return errors;
}

function validateStep2_AbilityScores(data) {
  const errors = [];
  
  // Check all scores assigned
  const abilities = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
  const allAssigned = abilities.every(ability => 
    data.abilityScores[ability] && data.abilityScores[ability].base > 0
  );
  
  if (!allAssigned) {
    errors.push('All six ability scores must be assigned.');
  }
  
  // Point Buy validation
  if (data.generationMethod === 'pointBuy') {
    const totalPoints = calculatePointBuyTotal(data.abilityScores);
    if (totalPoints > 27) {
      errors.push(`Point Buy total (${totalPoints}) exceeds 27 points.`);
    }
  }
  
  // Manual entry warnings
  if (data.generationMethod === 'manual') {
    abilities.forEach(ability => {
      const score = data.abilityScores[ability].base;
      if (score < 3 || score > 18) {
        errors.push(`Warning: ${ability} score (${score}) is outside standard range (3-18).`);
      }
    });
  }
  
  return errors;
}

function validateStep3_Species(data) {
  const errors = [];
  if (!data.species) {
    errors.push('Please select a species.');
  }
  
  // Validate required choices
  if (data.species && data.species.choices) {
    Object.entries(data.species.choices).forEach(([choiceName, choice]) => {
      if (choice.required && !data.choices[choiceName]) {
        errors.push(`Please make selection for: ${choiceName}`);
      }
    });
  }
  
  return errors;
}

function validateStep4_Background(data) {
  const errors = [];
  if (!data.background) {
    errors.push('Please select a background.');
  }
  
  // Validate language/tool choices
  // Similar to species validation
  
  return errors;
}

function validateStep5_Class(data) {
  const errors = [];
  if (!data.characterClass) {
    errors.push('Please select a class.');
  }
  
  // Validate skill count
  const requiredSkills = data.characterClass?.skillCount || 2;
  if (data.skills.length !== requiredSkills) {
    errors.push(`Please select ${requiredSkills} skills.`);
  }
  
  // Validate feature choices
  if (data.characterClass?.requiredChoices) {
    data.characterClass.requiredChoices.forEach(choice => {
      if (!data.choices[choice.name]) {
        errors.push(`Please select: ${choice.name}`);
      }
    });
  }
  
  // Validate spells (if spellcaster)
  if (data.spellcasting) {
    const requiredCantrips = data.characterClass.cantripsKnown || 0;
    if (data.spellcasting.cantrips.length !== requiredCantrips) {
      errors.push(`Please select ${requiredCantrips} cantrips.`);
    }
    
    const requiredSpells = data.characterClass.spellsKnown || 0;
    if (data.spellcasting.spells.length !== requiredSpells) {
      errors.push(`Please select ${requiredSpells} spells.`);
    }
  }
  
  return errors;
}

function validateStep6_Equipment(data) {
  const errors = [];
  
  if (data.method === 'standard') {
    // Validate all choices made
    const requiredChoices = getRequiredEquipmentChoices(data.classChoices);
    requiredChoices.forEach(choice => {
      if (!data.classChoices[choice.id]) {
        errors.push(`Please select: ${choice.label}`);
      }
    });
  } else if (data.method === 'gold') {
    // Validate spending doesn't exceed gold
    const totalSpent = calculateTotalSpent(data.purchasedItems);
    if (totalSpent > data.startingGold) {
      errors.push(`Spending (${totalSpent} gp) exceeds available gold (${data.startingGold} gp).`);
    }
  }
  
  return errors;
}

function validateStep7_Personalization(data) {
  const errors = [];
  
  if (!data.identity.name || data.identity.name.length < 2) {
    errors.push('Character name must be at least 2 characters.');
  }
  
  if (!data.identity.alignment) {
    errors.push('Please select an alignment.');
  }
  
  return errors;
}

function validateStep8_Review(data) {
  // Final validation - check all previous steps
  // This is mainly a pass-through since earlier validations should catch issues
  return [];
}
```

### Error Display

**ValidationError.jsx** Component:

```jsx
export const ValidationError = ({ errors }) => {
  if (errors.length === 0) return null;
  
  return (
    <div className="charactermancer-validation-errors">
      <h4>⚠ Please address the following:</h4>
      <ul>
        {errors.map((error, idx) => (
          <li key={idx}>{error}</li>
        ))}
      </ul>
    </div>
  );
};
```

---

## Visual Design

### Color Palette

**Parchment Theme**:
- Background: `#f4e8d0` (aged parchment)
- Text: `#2d2416` (dark brown ink)
- Accents: `#8b4513` (saddle brown)
- Borders: `#6b4423` (rustic brown)
- Highlights: `#c9a861` (gold)

**Progress Indicators**:
- Completed: `#2e7d32` (green)
- Current: `#1976d2` (blue, pulsing)
- Incomplete: `#9e9e9e` (gray)

### Typography

- **Headers**: Serif font (e.g., "Cinzel" or "Lora")
- **Body**: Serif font (e.g., "Crimson Text")
- **Stats**: Sans-serif (e.g., "Roboto") for clarity

### Layout

**Full-Screen Modal**:
```css
.charactermancer-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #2d2416 0%, #1a1410 100%);
  z-index: 9999;
  overflow: hidden;
}

.charactermancer-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.charactermancer-parchment {
  background: #f4e8d0;
  background-image: url('/assets/textures/parchment.png');
  border: 4px solid #6b4423;
  border-radius: 8px;
  box-shadow: 0 10px 50px rgba(0, 0, 0, 0.5);
  padding: 2rem;
  flex: 1;
  overflow-y: auto;
}
```

### Animations

**Step Transitions**:
```css
.step-enter {
  opacity: 0;
  transform: translateX(100px);
}

.step-enter-active {
  opacity: 1;
  transform: translateX(0);
  transition: all 300ms ease-in-out;
}

.step-exit {
  opacity: 1;
  transform: translateX(0);
}

.step-exit-active {
  opacity: 0;
  transform: translateX(-100px);
  transition: all 300ms ease-in-out;
}
```

**Pulsing Current Step**:
```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.progress-indicator-current {
  animation: pulse 2s infinite;
}
```

**Ambient Effects**:
- Floating particles (embers, sparkles) using CSS animations or canvas
- Subtle parallax on scroll
- Glow effects on interactive elements

---

## Implementation Phases

### Phase 1: Core Infrastructure (Week 1-2)

**Goals**: Set up basic structure and workflow

**Tasks**:
1. Create component folder structure
2. Build `CharactermancerModal` with navigation
3. Implement `ProgressIndicator`
4. Set up GameContext actions
5. Create Step 1 (Welcome & Method Selection)
6. Implement localStorage save/load
7. Basic parchment styling

**Deliverables**:
- Functional modal that opens/closes
- Step 1 working with method selection
- Save/resume functionality

---

### Phase 2: Ability Scores & Species (Week 3-4)

**Goals**: Core character building begins

**Tasks**:
1. Step 2: Ability Scores
   - Standard Array selector
   - Point Buy calculator
   - Rolling interface with dice animations
   - Manual entry
2. Step 3: Species Selection
   - Compendium data loader (species)
   - Species browser component
   - Detail view with flavor text
   - Racial trait application
3. Calculation preview sidebar

**Deliverables**:
- Steps 1-3 fully functional
- Ability scores can be generated and modified
- Species selection applies bonuses
- Live stat preview

---

### Phase 3: Background & Class (Week 5-6)

**Goals**: Complete character foundation

**Tasks**:
1. Step 4: Background Selection
   - Background browser
   - Skill/language selection
   - Equipment preview
2. Step 5: Class Selection
   - Class browser
   - Skill selection
   - Feature choices (Fighting Style, etc.)
   - Spell selection for casters
3. Validation logic for all steps
4. Character stats calculation engine

**Deliverables**:
- Steps 1-5 complete
- Full validation
- All core stats calculated correctly

---

### Phase 4: Equipment & Personalization (Week 7-8)

**Goals**: Complete character creation flow

**Tasks**:
1. Step 6: Equipment Selection
   - Equipment choice interface
   - Inventory preview
   - Optional gold purchase system
2. Step 7: Personalization
   - Name, alignment, appearance
   - Image upload (portrait & token)
   - Personality editor
   - Backstory rich text editor
3. Step 8: Review & Finalize
   - Summary view
   - Edit step links
   - Template save
   - Character creation

**Deliverables**:
- Complete 8-step workflow
- Character finalization
- Integration with PlayerCharacter model

---

### Phase 5: Polish & Advanced Features (Week 9-10)

**Goals**: UX improvements and advanced features

**Tasks**:
1. Visual polish
   - Parchment textures
   - Ornate borders
   - Animations and transitions
   - Ambient effects
2. Quick Creation templates
3. Advanced validation messages
4. Accessibility improvements
5. Mobile responsiveness
6. Character export/import (JSON)
7. Documentation

**Deliverables**:
- Production-ready system
- Template library
- Full documentation
- User guide

---

## Conclusion

This architecture provides a comprehensive blueprint for implementing the Charactermancer system. The phased approach ensures steady progress with testable deliverables at each stage.

### Key Architectural Decisions

1. **Separation of Concerns**: Each step is a self-contained component with its own validation
2. **Compendium Integration**: Reuse existing data loading patterns for consistency
3. **Calculation Engine**: Centralized calculations following PlayerCharacter model
4. **State Management**: GameContext integration for seamless app integration
5. **Progressive Enhancement**: Basic functionality first, visual polish later

### Next Steps

1. Review and approve architecture
2. Begin Phase 1 implementation
3. Create detailed task breakdown for each phase
4. Set up project tracking (GitHub issues/project board)

---

**Document End**