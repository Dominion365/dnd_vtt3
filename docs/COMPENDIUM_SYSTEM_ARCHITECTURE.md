# Compendium System Architecture

**Version:** 1.0  
**Date:** 2025-11-09  
**Status:** Architecture Design

---

## Table of Contents

1. [Overview](#overview)
2. [Data Architecture](#data-architecture)
3. [Compendium Categories](#compendium-categories)
4. [UI Components](#ui-components)
5. [Drag-and-Drop System](#drag-and-drop-system)
6. [Spell System Enhancement](#spell-system-enhancement)
7. [Status Effect System](#status-effect-system)
8. [Character Sheet Integration](#character-sheet-integration)
9. [Data Flow Diagrams](#data-flow-diagrams)
10. [Implementation Phases](#implementation-phases)

---

## Overview

### Purpose

The Compendium System provides a comprehensive library of D&D 5e game content including items, spells, classes, races, and more. It enables DMs and players to browse, search, filter, and integrate game content directly into character sheets through an intuitive drag-and-drop interface.

### Scope

The system handles 12 major content categories:
- **Items** (magical, mundane, equipment)
- **Weapons**
- **Armor**
- **Spells**
- **Actions**
- **Abilities**
- **Feats**
- **Backgrounds**
- **Classes**
- **Class Features**
- **Subclasses**
- **Species/Races**

### Key Features

1. **Data Import**: Import from external 5etools data source
2. **Multi-View Display**: Compact list and card views with virtual scrolling
3. **Advanced Filtering**: Source books, categories, and content-specific filters
4. **Drag-and-Drop**: Intuitive integration with character sheets
5. **Interactive Popups**: Detailed view with mechanical effects and macro buttons
6. **Spell Automation**: Smart targeting, AoE templates, auto-calculations
7. **Status Effects**: Track conditions with duration and visual indicators

### Architecture Principles

- **Consistency**: Follow patterns from existing [`monsterDataLoader.js`](../src/utils/monsterDataLoader.js:1) and [`BestiaryPanel.jsx`](../src/components/RightSidePanel/BestiaryPanel.jsx:1)
- **Performance**: Lazy loading, caching, virtual scrolling
- **Extensibility**: Easy to add new categories and content types
- **Type Safety**: Clear data schemas and validation
- **User Experience**: Intuitive interface matching bestiary patterns

---

## Data Architecture

### Source Data Location

**5etools Path**: `D:/Coding/5etools/data/`

Content is organized by type:
```
D:/Coding/5etools/data/
├── items.json              # All items (magical, mundane, equipment)
├── magicvariants.json      # Magic item variations
├── items-base.json         # Base items for variants
├── spells/
│   └── spells-*.json       # Spells by source
├── classes.json            # Player classes
├── subclasses.json         # Class subclasses
├── races.json              # Player races/species
├── fluff-races.json        # Race lore
├── feats.json              # Character feats
├── backgrounds.json        # Character backgrounds
├── actions.json            # Standard actions
├── abilities.json          # Creature abilities
├── optionalfeatures.json   # Class features and options
└── foundry.json            # Foundry VTT module data (optional)
```

### Target Structure in DND_VTT

```
public/assets/compendium/
├── data/
│   ├── index.json                    # Master index of all categories
│   ├── items/
│   │   ├── items.json               # All items consolidated
│   │   ├── weapons.json             # Weapons subset
│   │   ├── armor.json               # Armor subset
│   │   └── index.json               # Item category index
│   ├── spells/
│   │   ├── by-source/
│   │   │   ├── PHB.json
│   │   │   ├── XGE.json
│   │   │   └── [other sources]
│   │   └── index.json               # Spell index with counts
│   ├── classes/
│   │   ├── classes.json
│   │   ├── subclasses.json
│   │   ├── features.json
│   │   └── index.json
│   ├── races/
│   │   ├── races.json
│   │   ├── fluff.json
│   │   └── index.json
│   ├── feats/
│   │   └── feats.json
│   ├── backgrounds/
│   │   └── backgrounds.json
│   ├── actions/
│   │   └── actions.json
│   └── abilities/
│       └── abilities.json
└── images/
    ├── items/                        # Item artwork
    ├── spells/                       # Spell icons/effects
    ├── classes/                      # Class emblems
    └── races/                        # Race artwork
```

### Data Loading Strategy

Following the pattern from [`monsterDataLoader.js`](../src/utils/monsterDataLoader.js:1):

1. **Master Index**: Load `compendium/data/index.json` on initialization
2. **Lazy Loading**: Load category data only when tab is opened
3. **Caching**: Cache loaded data in memory Map structures
4. **Filtering**: Client-side filtering on cached data
5. **Search**: Debounced search with fuzzy matching

### Data Schemas

#### Master Index Schema
```typescript
{
  version: string,
  lastUpdated: string,
  categories: {
    [categoryId: string]: {
      name: string,
      dataFile: string,
      indexFile: string,
      count: number,
      hasFluff: boolean,
      hasImages: boolean
    }
  }
}
```

#### Item Schema (5etools format)
```json
{
  "name": "Longsword",
  "source": "PHB",
  "page": 149,
  "type": "M",              
  "rarity": "none",
  "weight": 3,
  "value": 1500,            
  "weaponCategory": "martial",
  "property": ["V"],        
  "dmg1": "1d8",           
  "dmgType": "S",          
  "dmg2": "1d10",          
  "entries": [
    "A longsword is a versatile weapon..."
  ],
  "bonusWeapon": "+1",     
  "grantsProficiency": true
}
```

#### Spell Schema (5etools format)
```json
{
  "name": "Fireball",
  "source": "PHB",
  "page": 241,
  "level": 3,
  "school": "V",           
  "time": [
    {
      "number": 1,
      "unit": "action"
    }
  ],
  "range": {
    "type": "point",
    "distance": {
      "type": "feet",
      "amount": 150
    }
  },
  "components": {
    "v": true,
    "s": true,
    "m": "a tiny ball of bat guano and sulfur"
  },
  "duration": [
    {
      "type": "instant"
    }
  ],
  "entries": [
    "A bright streak flashes from your pointing finger..."
  ],
  "damageInflict": ["fire"],
  "savingThrow": ["dexterity"],
  "areaTags": ["S"],       
  "scalingLevelDice": {
    "label": "fire damage",
    "scaling": {
      "3": "8d6",
      "4": "9d6",
      "5": "10d6"
    }
  }
}
```

### Data Loader Implementation

Create `src/utils/compendiumDataLoader.js` following [`monsterDataLoader.js`](../src/utils/monsterDataLoader.js:1) pattern:

```javascript
/**
 * Compendium Data Loader
 * Loads compendium data with caching and filtering
 */

const COMPENDIUM_DATA_PATH = '/assets/compendium/data';
const COMPENDIUM_INDEX_PATH = `${COMPENDIUM_DATA_PATH}/index.json`;

// In-memory cache
const cache = {
  masterIndex: null,
  categories: new Map(),    // Map<categoryId, data[]>
  items: new Map(),         // Map<itemId, item>
  spells: new Map(),        // Map<spellId, spell>
};

export const loadCompendiumIndex = async () => {
  if (cache.masterIndex) return cache.masterIndex;
  
  const response = await fetch(COMPENDIUM_INDEX_PATH);
  cache.masterIndex = await response.json();
  return cache.masterIndex;
};

export const loadCategoryData = async (categoryId) => {
  if (cache.categories.has(categoryId)) {
    return cache.categories.get(categoryId);
  }
  
  const index = await loadCompendiumIndex();
  const category = index.categories[categoryId];
  
  const response = await fetch(`${COMPENDIUM_DATA_PATH}/${category.dataFile}`);
  const data = await response.json();
  
  const items = extractItemsFromData(data, categoryId);
  cache.categories.set(categoryId, items);
  
  return items;
};
```

---

## Compendium Categories

### Items Category

**Data Structure**: Consolidated from `items.json`, `items-base.json`, `magicvariants.json`

**Display Information**:
- **Compact View**: Name, type icon, rarity badge, weight
- **Card View**: Item image, name, type, rarity, properties, short description, value

**Filter Options**:
- Source books
- Item type (weapon, armor, potion, wondrous, etc.)
- Rarity (common, uncommon, rare, very rare, legendary, artifact)
- Requires attunement (yes/no)
- Magic item (yes/no)
- Properties (versatile, finesse, heavy, light, etc.)

**Drag-Drop Behavior**:
- Target: Character sheet inventory tab
- Payload: `{ type: 'ITEM', itemId, itemData }`
- Validation: None (can always add items)
- Effect: Add to inventory array, no stat changes

**Character Sheet Integration**:
- Added to `character.inventory.items[]` in [`PlayerCharacter.js`](../src/models/PlayerCharacter.js:243)
- Display in InventoryTab.jsx
- Tracked for encumbrance calculation

### Weapons Category

**Display Information**:
- **Compact View**: Name, damage, properties, weight
- **Card View**: Weapon image, damage dice, damage type, properties, range, special features

**Drag-Drop Behavior**:
- Target: Character sheet equipment/inventory
- Effect: Add to inventory, optionally equip to weapon slot
- When equipped: Update attack macro calculations

### Armor Category

**Display Information**:
- **Compact View**: Name, AC value, type (light/medium/heavy), weight
- **Card View**: Armor image, AC, type, strength requirement, stealth disadvantage

**Drag-Drop Behavior**:
- Target: Character sheet equipment slots (armor, shield)
- Effect: Equip armor, recalculate AC automatically using [`calculateAC()`](../src/models/PlayerCharacter.js:134)

### Spells Category

**Display Information**:
- **Compact View**: Name, level, school icon, components (V/S/M), concentration indicator
- **Card View**: Spell name, level + school, casting time, range, duration, components, description

**Filter Options**:
- Spell level (0-9)
- School (abjuration, conjuration, etc.)
- Class (wizard, cleric, druid, etc.)
- Components, concentration, ritual

**Drag-Drop Behavior**:
- Target: Character sheet spells tab
- Effect: Add to known spells or prepared spells list

---

## UI Components

### Component Hierarchy

```
RightSidePanel
└── CompendiumPanel (new)
    ├── CompendiumTabs
    ├── CompendiumCategoryView
    │   ├── CompendiumSearchBar
    │   ├── VirtualScrollContainer
    │   │   ├── CompendiumItemCompact
    │   │   └── CompendiumItemCard
    │   └── CompendiumItemPopup
    └── CompendiumFilterPanel
```

### CompendiumPanel Component

**File**: `src/components/RightSidePanel/CompendiumPanel.jsx`

Pattern: Follow [`BestiaryPanel.jsx`](../src/components/RightSidePanel/BestiaryPanel.jsx:27) structure

---

## Drag-and-Drop System

### Drag Payload Structure

```javascript
{
  type: 'COMPENDIUM_ITEM',
  category: string,
  itemId: string,
  itemData: Object,
  source: string,
  timestamp: number
}
```

### Drop Zones on Character Sheet

1. **Inventory Drop Zone** - InventoryTab.jsx
2. **Spells Drop Zone** - SpellsTab.jsx
3. **Features Drop Zone** - FeaturesTab.jsx
4. **Equipment Slots** - With auto-calculation of AC/stats

---

## Spell System Enhancement

### Spell Casting Workflow

```mermaid
graph TD
    A[Player clicks Cast Spell] --> B{Spell requires target?}
    B -->|Yes| C[Activate targeting mode]
    B -->|No| D[Activate AoE placement]
    C --> E{Spell type?}
    E -->|Attack| F[Suggest enemy targets in FoV]
    E -->|Buff/Heal| G[Suggest ally targets in FoV]
    D --> H[Draw AoE template outline]
    H --> I[Player positions template]
    F --> J[Player selects target]
    G --> J
    I --> K[Player confirms/cancels]
    J --> L{Confirmed?}
    K --> L
    L -->|Confirm| N[Execute spell]
    N --> O[Auto-roll attack/saves/damage]
    O --> P[Apply effects]
```

### SpellTargetingSystem

**File**: `src/systems/SpellTargetingSystem.js`

Key methods:
- `beginCasting()` - Initiate spell casting
- `suggestTargets()` - Suggest targets based on spell type and FoV
- `createAoETemplate()` - Create AoE template for positioning
- `executeSpell()` - Execute spell effects on targets
- `applySpellEffects()` - Apply damage, saves, conditions

---

## Status Effect System

### Effect Data Structure

Extend existing [`StatusEffectSystem.js`](../src/systems/StatusEffectSystem.js:1):

```javascript
export const DND_CONDITIONS = {
  BLINDED: 'blinded',
  CHARMED: 'charmed',
  FRIGHTENED: 'frightened',
  PARALYZED: 'paralyzed',
  POISONED: 'poisoned',
  STUNNED: 'stunned',
  // ... more conditions
};

export class StatusEffect {
  constructor(type, duration, source = null, metadata = {}) {
    this.id = crypto.randomUUID();
    this.type = type;
    this.duration = duration; // In rounds
    this.source = source;
    this.metadata = metadata;
  }
  
  tick() {
    if (this.duration > 0) this.duration--;
    return this.duration !== 0;
  }
}
```

### Visual Indicators

- **On Tokens**: Icon badges rendered on token overlay
- **Character Sheets**: Status effects list in sidebar
- **Combat Tracker**: Duration counters next to combatant names

---

## Character Sheet Integration

### Updates to PlayerCharacter Model

**File**: [`src/models/PlayerCharacter.js`](../src/models/PlayerCharacter.js:1)

```javascript
// Enhanced inventory
export function createDefaultInventory() {
  return {
    cp: 0, sp: 0, gp: 0, ep: 0, pp: 0,
    items: [],
    weapons: [],
    armor: [],
    magicItems: []
  };
}

// Equipment slots
export function createDefaultEquipment() {
  return {
    armor: null,
    shield: null,
    mainHand: null,
    offHand: null,
    // ... other slots
  };
}
```

### New GameContext Actions

**File**: [`src/context/GameContext.jsx`](../src/context/GameContext.jsx:1)

- `ADD_ITEM_TO_CHARACTER`
- `EQUIP_ITEM`
- `ADD_SPELL_TO_CHARACTER`
- `CONSUME_SPELL_SLOT`
- `ADD_FEAT_TO_CHARACTER`
- `SET_CHARACTER_RACE`
- `SET_CHARACTER_CLASS`

---

## Data Flow Diagrams

### Item Drag-to-Inventory Flow

```
User drags item → onDragStart sets payload → Drop on Inventory Tab
  → Validate category → Create inventory item → dispatch ADD_ITEM
  → Update character inventory → Re-render sheet → Show notification
```

### Spell Casting Flow

```
Cast Spell button → Determine targeting mode → Suggest targets / Draw AoE
  → Player confirms → Consume spell slot → Execute spell
  → Roll attack/saves → Apply damage/effects → Log to combat
```

### Equipment Application Flow

```
Drag armor → Drop on equipment slot → Validate proficiency
  → Unequip old armor → Equip new armor → Recalculate AC
  → Update character → Re-render → Show notification
```

---

## Implementation Phases

### Phase 1: Core Data Loading and Basic Compendium UI
**Duration**: 1-2 weeks

**Tasks**:
1. Data import script
2. Data loader and parser
3. CompendiumPanel component
4. Basic category view with virtual scrolling

**Deliverables**: Items category browsable with search

---

### Phase 2: Category-Specific Views and Filters
**Duration**: 2-3 weeks

**Tasks**:
1. Implement all categories
2. CompendiumFilterPanel
3. Compact and card view modes
4. Item popup modals

**Deliverables**: All categories browsable with filters

---

### Phase 3: Drag-Drop Integration
**Duration**: 2-3 weeks

**Tasks**:
1. Drag source implementation
2. Drop zones on character sheet
3. Validation logic
4. GameContext integration
5. Equipment auto-calculation

**Deliverables**: Full drag-drop functionality

---

### Phase 4: Spell Automation and Effects
**Duration**: 3-4 weeks

**Tasks**:
1. SpellTargetingSystem
2. AoE template rendering
3. Target highlighting
4. Spell automation (attack/save/damage)
5. Enhanced StatusEffectSystem
6. Status effect UI

**Deliverables**: Complete spell casting workflow

---

### Phase 5: Polish and Optimization
**Duration**: 1-2 weeks

**Tasks**:
1. Performance optimization
2. UX improvements
3. Visual polish
4. Documentation
5. Testing

**Deliverables**: Production-ready system

---

## Conclusion

This architecture provides a comprehensive blueprint for implementing the Compendium System following established patterns from the bestiary system. The phased approach ensures steady progress with testable deliverables at each stage.

**Next Steps**:
1. Review and approve architecture
2. Begin Phase 1 implementation
3. Create detailed task breakdown