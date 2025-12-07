# Compendium Filter System Architecture

## Executive Summary

This document outlines the comprehensive architecture for a unified filtering system across all D&D 5e content compilations (Spells, Races, Classes, Items, Backgrounds, Feats, and Bestiary). The design leverages existing patterns from [`BestiaryFilterPanel.jsx`](../src/components/RightSidePanel/BestiaryFilterPanel.jsx:1) and [`FloatingFilterWindow.jsx`](../src/components/shared/FloatingFilterWindow.jsx:1) while extending functionality to support all content types with their unique filtering needs.

## Current State Analysis

### Existing Implementations

1. **BestiaryFilterPanel** ([`BestiaryFilterPanel.jsx`](../src/components/RightSidePanel/BestiaryFilterPanel.jsx:1))
   - Most comprehensive filter implementation
   - Uses [`FloatingFilterWindow`](../src/components/shared/FloatingFilterWindow.jsx:1) wrapper
   - Features: Sourcebooks, Types, CR range, Sizes, Environments, Alignments, Tags, Homebrew
   - Apply/Cancel pattern with temporary filter state
   - Real-time count preview
   - Collapsible sections
   - LocalStorage persistence

2. **CharacterFilterPanel** ([`CharacterFilterPanel.jsx`](../src/components/RightSidePanel/CharacterPanel/CharacterFilterPanel.jsx:1))
   - Simpler implementation without FloatingFilterWindow
   - Dropdown-based filters (Type, Class, Race)
   - Level range inputs
   - Real-time filtering count

3. **CompendiumFilterPanel** ([`CompendiumFilterPanel.jsx`](../src/components/RightSidePanel/CompendiumFilterPanel.jsx:1))
   - Placeholder implementation
   - Basic structure with no active filters
   - Awaiting advanced filtering implementation

### Content View Components

All compendium views ([`SpellsView.jsx`](../src/components/RightSidePanel/compendium/SpellsView.jsx:1), [`RacesView.jsx`](../src/components/RightSidePanel/compendium/RacesView.jsx:1), [`ClassesView.jsx`](../src/components/RightSidePanel/compendium/ClassesView.jsx:1), [`ItemsView.jsx`](../src/components/RightSidePanel/compendium/ItemsView.jsx:1), [`BackgroundsView.jsx`](../src/components/RightSidePanel/compendium/BackgroundsView.jsx:1), [`FeatsView.jsx`](../src/components/RightSidePanel/compendium/FeatsView.jsx:1)) share common patterns:
- Virtual scrolling for performance
- Search input with real-time filtering
- Filter button with active filter count badge
- LocalStorage filter persistence
- Minimal filter structures (mostly `search` and `sources`)

### FloatingFilterWindow Capabilities

The [`FloatingFilterWindow.jsx`](../src/components/shared/FloatingFilterWindow.jsx:1) component provides:
- **Draggable**: Movable by header
- **Resizable**: From edges and corners with constraints (min: 400x300)
- **Position/Size Persistence**: Saves state to localStorage
- **Minimize/Maximize**: Toggle window visibility
- **Keyboard Navigation**: ESC to close, tab navigation
- **Focus Trap**: Accessibility support
- **Live Count Display**: Shows "Showing X / Y" in header
- **Backdrop**: Modal-transparent backdrop with click-to-close
- **Action Buttons**: Reset, Minimize/Maximize, Close, Cancel, Apply

## Common Filtering Patterns

### Shared Patterns Across All Content Types

1. **Filter State Management**
   - Temporary state (`tempFilters`) for Apply/Cancel pattern
   - LocalStorage persistence per content type
   - Real-time preview count calculation
   - Default filter values

2. **UI Components**
   - Collapsible sections with expand/collapse indicators
   - Checkbox groups for multi-select
   - Radio buttons for exclusive choices
   - Number inputs for ranges
   - "Check All" / "Uncheck All" bulk actions

3. **Filter Application**
   - Real-time count updates while adjusting filters
   - Apply button commits changes
   - Cancel button reverts to last applied state
   - Reset button restores defaults

## Content-Specific Filter Categories

### 1. Spells Filter System

**Data Structure** (from [`SpellsView.jsx`](../src/components/RightSidePanel/compendium/SpellsView.jsx:1)):
```javascript
{
  name: string,
  level: number (0-9),
  school: string ('A'|'C'|'D'|'E'|'I'|'N'|'T'|'V'),
  time: [{ number: number, unit: string }],
  range: { distance: { amount: number, type: string } },
  components: { v: boolean, s: boolean, m: string|object },
  duration: [{ type: string, duration?: object }],
  classes: { fromClassList: [{ name: string, source: string }] },
  source: string,
  ritual: boolean,
  concentration: boolean
}
```

**Filter Categories**:

1. **School of Magic** (Multi-select checkboxes)
   - Abjuration, Conjuration, Divination, Enchantment
   - Illusion, Necromancy, Transmutation, Evocation

2. **Spell Level** (Multi-select checkboxes or range)
   - Cantrip (0), 1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th, 9th

3. **Casting Time** (Multi-select checkboxes)
   - Action, Bonus Action, Reaction, Minute(s), Hour(s)
   - Special (e.g., "1 reaction, which you take when...")

4. **Range** (Range inputs or presets)
   - Self, Touch, 30 ft, 60 ft, 90 ft, 120 ft, 150 ft+
   - Special ranges (Sight, Unlimited)

5. **Components** (Checkboxes with AND/OR logic)
   - Verbal (V)
   - Somatic (S)
   - Material (M)
   - Costly Material (M with gp value)
   - Consumed Material

6. **Duration** (Multi-select checkboxes)
   - Instantaneous, 1 Round, 1 Minute, 10 Minutes
   - 1 Hour, 8 Hours, 24 Hours, Until Dispelled
   - Concentration (toggle)

7. **Class Availability** (Multi-select checkboxes)
   - Bard, Cleric, Druid, Paladin, Ranger
   - Sorcerer, Warlock, Wizard, Artificer

8. **Special Properties** (Toggle checkboxes)
   - Ritual casting available
   - Concentration required
   - Has higher level effects
   - Attack spell (requires attack roll)
   - Save spell (requires saving throw)

9. **Sourcebooks** (Multi-select with counts)
   - PHB, XGE, TCE, etc.
   - Check All / Uncheck All buttons

### 2. Races Filter System

**Data Structure** (from [`RacesView.jsx`](../src/components/RightSidePanel/compendium/RacesView.jsx:1)):
```javascript
{
  name: string,
  size: string ('T'|'S'|'M'|'L'|'H'|'G'),
  speed: { walk: number, fly?: number, swim?: number, climb?: number },
  ability: [{ str?: number, dex?: number, con?: number, int?: number, wis?: number, cha?: number }],
  entries: array,
  source: string,
  lineage: string (for variant races)
}
```

**Filter Categories**:

1. **Size** (Multi-select checkboxes)
   - Small, Medium
   - (Rare: Tiny, Large)

2. **Speed** (Range inputs or checkboxes)
   - Walking speed: 25 ft, 30 ft, 35 ft+
   - Special movement: Flying, Swimming, Climbing

3. **Ability Score Increases** (Multi-select checkboxes)
   - Filter by which abilities get bonuses
   - Strength, Dexterity, Constitution
   - Intelligence, Wisdom, Charisma
   - Flexible/Choose Any (2024 rules)

4. **Traits & Features** (Keyword search or checkboxes)
   - Darkvision
   - Languages (Common + extra)
   - Skill proficiencies
   - Tool proficiencies
   - Innate spellcasting
   - Natural armor
   - Natural weapons

5. **Subraces** (Multi-select or toggle)
   - Has subraces
   - Base race only
   - Subrace variants only

6. **Sourcebooks** (Multi-select with counts)
   - PHB, VGM, MTF, MPMM, etc.

### 3. Classes Filter System

**Data Structure** (from [`ClassesView.jsx`](../src/components/RightSidePanel/compendium/ClassesView.jsx:1)):
```javascript
{
  name: string,
  hd: { number: number },
  proficiency: string[] (saving throws),
  primaryAbility: string[],
  spellcastingAbility: string,
  armorProficiencies: string[],
  weaponProficiencies: string[],
  source: string,
  subclasses: array
}
```

**Filter Categories**:

1. **Hit Die** (Multi-select checkboxes)
   - d6, d8, d10, d12

2. **Primary Ability** (Multi-select checkboxes)
   - Strength, Dexterity, Constitution
   - Intelligence, Wisdom, Charisma

3. **Saving Throw Proficiencies** (Multi-select checkboxes)
   - STR, DEX, CON, INT, WIS, CHA
   - (Display which classes have each pair)

4. **Armor Proficiency** (Multi-select checkboxes)
   - No Armor, Light Armor, Medium Armor, Heavy Armor
   - Shields

5. **Weapon Proficiency** (Multi-select checkboxes)
   - Simple Weapons, Martial Weapons
   - Specific weapon types

6. **Spellcasting** (Multi-select checkboxes)
   - Full Caster (9th level spells)
   - Half Caster (5th level spells)
   - Third Caster (4th level spells)
   - Non-caster
   - Spellcasting Ability: INT, WIS, CHA

7. **Special Features** (Toggle checkboxes)
   - Extra Attack
   - Fighting Style
   - Channel Divinity
   - Rage
   - Sneak Attack
   - Ki Points
   - Metamagic

8. **Sourcebooks** (Multi-select with counts)

### 4. Items Filter System

**Data Structure** (from [`ItemsView.jsx`](../src/components/RightSidePanel/compendium/ItemsView.jsx:1)):
```javascript
{
  name: string,
  type: string,
  rarity: string ('none'|'common'|'uncommon'|'rare'|'very rare'|'legendary'|'artifact'),
  reqAttune: boolean | string,
  weight: number,
  value: number (copper pieces),
  property: string[],
  source: string,
  wondrous: boolean
}
```

**Filter Categories**:

1. **Rarity** (Multi-select checkboxes)
   - Common, Uncommon, Rare
   - Very Rare, Legendary, Artifact

2. **Attunement** (Radio buttons or checkboxes)
   - No Attunement Required
   - Requires Attunement
   - Requires Attunement by [Class/Type]

3. **Category** (Multi-select checkboxes)
   - Weapon, Armor, Shield
   - Wondrous Item, Potion, Scroll
   - Ring, Rod, Staff, Wand
   - Adventuring Gear, Tools, Mounts
   - Treasure, Trade Goods

4. **Weight Range** (Number inputs)
   - Min/Max weight in pounds
   - Presets: Light (<5 lb), Medium (5-15 lb), Heavy (>15 lb)

5. **Value Range** (Number inputs)
   - Min/Max value in gold pieces
   - Presets: <10 gp, 10-100 gp, 100-1000 gp, >1000 gp

6. **Properties** (Multi-select checkboxes for weapons)
   - Ammunition, Finesse, Heavy, Light
   - Loading, Range, Reach, Thrown
   - Two-Handed, Versatile, Special

7. **Armor Type** (Multi-select checkboxes)
   - Light Armor, Medium Armor, Heavy Armor
   - Shield

8. **Weapon Type** (Multi-select checkboxes)
   - Simple Melee, Simple Ranged
   - Martial Melee, Martial Ranged

9. **Special Properties** (Toggle checkboxes)
   - Cursed items
   - Sentient items
   - Consumable items
   - Magic items only

10. **Sourcebooks** (Multi-select with counts)

### 5. Backgrounds Filter System

**Data Structure** (from [`BackgroundsView.jsx`](../src/components/RightSidePanel/compendium/BackgroundsView.jsx:1)):
```javascript
{
  name: string,
  skillProficiencies: array,
  toolProficiencies: array,
  languageProficiencies: array,
  startingEquipment: array,
  featureName: string,
  source: string
}
```

**Filter Categories**:

1. **Skill Proficiencies** (Multi-select checkboxes)
   - All 18 skills (Acrobatics through Survival)
   - Filter backgrounds that grant specific skills

2. **Tool Proficiencies** (Multi-select checkboxes)
   - Artisan's Tools (by type)
   - Gaming Sets
   - Musical Instruments
   - Vehicles (Land/Water)
   - Other tools

3. **Language Proficiencies** (Checkboxes or number range)
   - Number of languages granted (1, 2, 3+)
   - Specific languages (if applicable)
   - Choice languages

4. **Equipment** (Checkboxes for common items)
   - Starting gold value range
   - Specific equipment categories

5. **Special Features** (Keyword search or tags)
   - Search by feature name or description

6. **Sourcebooks** (Multi-select with counts)

### 6. Feats Filter System

**Data Structure** (from [`FeatsView.jsx`](../src/components/RightSidePanel/compendium/FeatsView.jsx:1)):
```javascript
{
  name: string,
  prerequisite: array | null,
  ability: array (ASI options),
  entries: array,
  source: string
}
```

**Filter Categories**:

1. **Prerequisites** (Toggle or multi-select)
   - No Prerequisites
   - Has Prerequisites
   - Specific prerequisite types:
     * Ability score minimum
     * Class requirement
     * Race requirement
     * Level requirement
     * Proficiency requirement

2. **Ability Score Increases** (Multi-select checkboxes)
   - Grants ASI (any ability)
   - Grants specific ability increases (STR, DEX, etc.)
   - No ASI

3. **Compatible Classes** (Multi-select checkboxes)
   - Works with any class
   - Restricted to specific classes
   - Benefits specific classes more

4. **Feat Type** (Multi-select checkboxes)
   - Combat feat
   - Spellcasting feat
   - Skill feat
   - Utility feat
   - Racial feat

5. **Grants** (Toggle checkboxes)
   - Weapon/Armor proficiency
   - Skill proficiency
   - Language
   - Spells
   - Special ability
   - Bonus action option
   - Reaction option

6. **Sourcebooks** (Multi-select with counts)

### 7. Bestiary Filter System

**Existing Implementation** (from [`BestiaryFilterPanel.jsx`](../src/components/RightSidePanel/BestiaryFilterPanel.jsx:1)):

Already comprehensive. Current categories:
1. Sourcebooks (multi-select with counts)
2. Creature Type (14 types)
3. Challenge Rating (range: 0.125 to 30)
4. Size (6 sizes: T, S, M, L, H, G)
5. Environment (11 environments)
6. Alignment (9 alignments + unaligned)
7. Tags & Keywords (Flying, Legendary, Spellcaster, Lair Actions, etc.)
8. Homebrew (Include/Only/Hide)

**Potential Enhancements**:
- Speed ranges (slow, average, fast)
- Damage immunities/resistances/vulnerabilities
- Condition immunities
- Language filters
- Ability score ranges

## Unified Filter State Management

### State Structure Pattern

Each content type follows this pattern:

```javascript
// Example: SpellFilters
const [filters, setFilters] = useState(() => {
  try {
    const saved = localStorage.getItem('compendium[ContentType]Filters');
    if (saved) return JSON.parse(saved);
  } catch (error) {
    console.error('Failed to load saved filters:', error);
  }
  return getDefaultFilters('[ContentType]');
});

// Auto-save on filter changes
useEffect(() => {
  try {
    localStorage.setItem('compendium[ContentType]Filters', JSON.stringify(filters));
  } catch (error) {
    console.error('Failed to save filters:', error);
  }
}, [filters]);
```

### Default Filter Functions

Create a centralized utility file `src/utils/compendiumFilterDefaults.js`:

```javascript
export const getDefaultFilters = (contentType) => {
  const baseDefaults = {
    search: '',
    sources: []
  };
  
  const typeSpecificDefaults = {
    spells: {
      ...baseDefaults,
      schools: [],
      levels: [],
      castingTimes: [],
      ranges: [],
      components: { v: false, s: false, m: false },
      durations: [],
      classes: [],
      ritual: null, // null = any, true = only ritual, false = non-ritual
      concentration: null
    },
    races: {
      ...baseDefaults,
      sizes: [],
      speeds: { walk: { min: null, max: null }, special: [] },
      abilityIncreases: [],
      traits: []
    },
    classes: {
      ...baseDefaults,
      hitDice: [],
      primaryAbilities: [],
      savingThrows: [],
      armorProficiencies: [],
      spellcasterTypes: []
    },
    items: {
      ...baseDefaults,
      rarities: [],
      attunement: [], // ['none', 'required', 'class-specific']
      categories: [],
      weight: { min: null, max: null },
      value: { min: null, max: null },
      properties: []
    },
    backgrounds: {
      ...baseDefaults,
      skillProficiencies: [],
      toolProficiencies: [],
      languages: { min: null, max: null }
    },
    feats: {
      ...baseDefaults,
      hasPrerequisites: null,
      grantsASI: null,
      featTypes: []
    },
    bestiary: {
      search: '',
      sourcebooks: ['MM'],
      types: [],
      cr: { min: null, max: null },
      sizes: [],
      environments: [],
      alignments: [],
      includeUnaligned: true,
      tags: {
        flying: false,
        legendary: false,
        spellcaster: false,
        lairActions: false,
        regionalEffects: false,
        multiattack: false,
        shapeChanger: false
      },
      homebrew: 'include'
    }
  };
  
  return typeSpecificDefaults[contentType] || baseDefaults;
};
```

### Filter Application Logic

Create a centralized utility file `src/utils/compendiumFilterLogic.js`:

```javascript
export const applyFilters = (items, filters, contentType) => {
  return items.filter(item => {
    // Always apply search filter first
    if (filters.search && !item.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }
    
    // Always apply source filter
    if (filters.sources?.length > 0 && !filters.sources.includes(item.source)) {
      return false;
    }
    
    // Apply content-type-specific filters
    return applyContentSpecificFilters(item, filters, contentType);
  });
};

const applyContentSpecificFilters = (item, filters, contentType) => {
  const filterFunctions = {
    spells: applySpellFilters,
    races: applyRaceFilters,
    classes: applyClassFilters,
    items: applyItemFilters,
    backgrounds: applyBackgroundFilters,
    feats: applyFeatFilters,
    bestiary: applyBestiaryFilters
  };
  
  const filterFunction = filterFunctions[contentType];
  return filterFunction ? filterFunction(item, filters) : true;
};

// Example: Spell-specific filters
const applySpellFilters = (spell, filters) => {
  // School filter
  if (filters.schools?.length > 0 && !filters.schools.includes(spell.school)) {
    return false;
  }
  
  // Level filter
  if (filters.levels?.length > 0 && !filters.levels.includes(spell.level)) {
    return false;
  }
  
  // Ritual filter
  if (filters.ritual !== null && spell.ritual !== filters.ritual) {
    return false;
  }
  
  // Concentration filter
  if (filters.concentration !== null) {
    const hasConcentration = spell.duration?.[0]?.concentration === true;
    if (hasConcentration !== filters.concentration) {
      return false;
    }
  }
  
  // Class availability filter
  if (filters.classes?.length > 0) {
    const spellClasses = spell.classes?.fromClassList?.map(c => c.name) || [];
    const hasMatchingClass = filters.classes.some(filterClass => 
      spellClasses.includes(filterClass)
    );
    if (!hasMatchingClass) {
      return false;
    }
  }
  
  return true;
};

// Additional filter functions for other content types...
```

## Shared Filter UI Component Patterns

### Collapsible Filter Section Component

Create `src/components/shared/FilterSection.jsx`:

```javascript
import React from 'react';

const FilterSection = ({ 
  title, 
  isExpanded, 
  onToggle, 
  activeCount = 0,
  children 
}) => {
  return (
    <div className="filter-section">
      <div 
        className="filter-section-header"
        onClick={onToggle}
      >
        <span className="filter-section-title">
          {isExpanded ? '▼' : '▶'} {title}
        </span>
        {activeCount > 0 && (
          <span className="filter-active-badge">{activeCount}</span>
        )}
      </div>
      {isExpanded && (
        <div className="filter-section-content">
          {children}
        </div>
      )}
    </div>
  );
};

export default FilterSection;
```

### Checkbox Group Component

Create `src/components/shared/FilterCheckboxGroup.jsx`:

```javascript
import React from 'react';

const FilterCheckboxGroup = ({ 
  options, // [{ value, label, count? }]
  selectedValues,
  onChange,
  allowCheckAll = false,
  onCheckAll,
  onUncheckAll
}) => {
  return (
    <div className="filter-checkbox-group">
      {allowCheckAll && (
        <div className="filter-action-buttons">
          <button className="filter-action-btn" onClick={onCheckAll}>
            Check All
          </button>
          <button className="filter-action-btn" onClick={onUncheckAll}>
            Uncheck All
          </button>
        </div>
      )}
      {options.map(option => (
        <label 
          key={option.value} 
          className="filter-checkbox-item"
          htmlFor={`filter-${option.value}`}
        >
          <input
            id={`filter-${option.value}`}
            type="checkbox"
            checked={selectedValues.includes(option.value)}
            onChange={() => onChange(option.value)}
          />
          <span className="filter-checkbox-label">
            {option.label}
            {option.count !== undefined && ` (${option.count})`}
          </span>
        </label>
      ))}
    </div>
  );
};

export default FilterCheckboxGroup;
```

### Range Input Component

Create `src/components/shared/FilterRangeInput.jsx`:

```javascript
import React from 'react';

const FilterRangeInput = ({ 
  label,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  minPlaceholder = 'Min',
  maxPlaceholder = 'Max',
  step = 1,
  absoluteMin = 0,
  absoluteMax = null
}) => {
  return (
    <div className="filter-range-inputs">
      <div className="filter-input-group">
        <label>{label} (Min)</label>
        <input
          type="number"
          min={absoluteMin}
          max={absoluteMax}
          step={step}
          value={minValue ?? ''}
          onChange={(e) => onMinChange(e.target.value ? parseFloat(e.target.value) : null)}
          placeholder={minPlaceholder}
          className="filter-number-input"
        />
      </div>
      <div className="filter-input-group">
        <label>{label} (Max)</label>
        <input
          type="number"
          min={absoluteMin}
          max={absoluteMax}
          step={step}
          value={maxValue ?? ''}
          onChange={(e) => onMaxChange(e.target.value ? parseFloat(e.target.value) : null)}
          placeholder={maxPlaceholder}
          className="filter-number-input"
        />
      </div>
    </div>
  );
};

export default FilterRangeInput;
```

## Real-Time Filtering Integration

### Integration Pattern

Each content view component integrates filtering:

```javascript
// In SpellsView.jsx (example)
const [filters, setFilters] = useState(() => getDefaultFilters('spells'));
const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

// Apply filters in real-time with useMemo
const filteredSpells = useMemo(() => {
  return applyFilters(spells, filters, 'spells');
}, [spells, filters]);

// Render filter button with active count
<button
  className="compendium-filter-button"
  onClick={() => setIsFilterPanelOpen(true)}
>
  ⚙ Filters
  {getActiveFilterCount(filters) > 0 && (
    <span className="filter-active-indicator">
      ({getActiveFilterCount(filters)})
    </span>
  )}
</button>

// Render filter panel
{isFilterPanelOpen && (
  <SpellFilterPanel
    filters={filters}
    setFilters={setFilters}
    spells={spells}
    onClose={() => setIsFilterPanelOpen(false)}
  />
)}
```

### Active Filter Count Utility

Create `src/utils/compendiumFilterUtils.js`:

```javascript
export const getActiveFilterCount = (filters) => {
  let count = 0;
  
  // Count source filters
  if (filters.sources?.length > 0) count += filters.sources.length;
  
  // Count array-based filters
  const arrayFilters = [
    'schools', 'levels', 'castingTimes', 'ranges', 'durations', 'classes',
    'sizes', 'speeds', 'abilityIncreases', 'traits',
    'hitDice', 'primaryAbilities', 'savingThrows', 'armorProficiencies',
    'rarities', 'categories', 'properties',
    'skillProficiencies', 'toolProficiencies',
    'featTypes', 'types', 'environments', 'alignments'
  ];
  
  arrayFilters.forEach(key => {
    if (filters[key]?.length > 0) count += filters[key].length;
  });
  
  // Count range filters (only if set)
  if (filters.cr?.min !== null || filters.cr?.max !== null) count++;
  if (filters.weight?.min !== null || filters.weight?.max !== null) count++;
  if (filters.value?.min !== null || filters.value?.max !== null) count++;
  
  // Count boolean/toggle filters
  if (filters.ritual === true) count++;
  if (filters.concentration === true) count++;
  if (filters.hasPrerequisites === true) count++;
  if (filters.grantsASI === true) count++;
  if (filters.homebrew && filters.homebrew !== 'include') count++;
  
  // Count tag filters
  if (filters.tags) {
    count += Object.values(filters.tags).filter(v => v === true).length;
  }
  
  return count;
};
```

## Floating Window Implementation Requirements

### Window Specifications

Based on [`FloatingFilterWindow.jsx`](../src/components/shared/FloatingFilterWindow.jsx:1):

1. **Draggable**
   - Drag by header only
   - Constrain to viewport bounds
   - Smooth dragging with cursor: grabbing

2. **Resizable**
   - 8 resize handles (N, S, E, W, NE, NW, SE, SW)
   - Minimum size: 400px × 300px
   - Maximum size: Constrained by viewport
   - Resize handles visible only when not minimized

3. **Position & Size Persistence**
   - Save to localStorage with key: `${storageKey}_${category}_state`
   - Restore on mount
   - Save on every position/size/minimize change

4. **Minimizable**
   - Toggle button in header
   - Minimized state shows only header
   - Position preserved when minimized
   - Saved to localStorage

5. **Scrollable Content**
   - Custom scrollbar (`fablecraft-scrollbar` class)
   - Content area scrolls independently
   - Header and footer remain fixed

6. **Live Count Display**
   - "Showing X / Y" in header
   - Updates in real-time as filters change
   - Only visible when not minimized

7. **Action Buttons**
   - Header: Reset, Minimize/Maximize, Close
   - Footer: Cancel, Apply Filters
   - Keyboard shortcuts: ESC to close
   - Focus trap for accessibility

### Usage Example

```javascript
<FloatingFilterWindow
  title="Filter Spells"
  category="spells"
  isOpen={isFilterPanelOpen}
  onClose={handleClose}
  onApply={handleApply}
  onReset={handleReset}
  liveCount={filteredCount}
  totalCount={totalCount}
  storageKey="compendiumFilter"
>
  {/* Filter sections go here */}
  <FilterSection title="Schools" isExpanded={expanded.schools} onToggle={...}>
    <FilterCheckboxGroup options={schools} ... />
  </FilterSection>
</FloatingFilterWindow>
```

## Implementation Architecture

### Directory Structure

```
src/
├── components/
│   ├── shared/
│   │   ├── FloatingFilterWindow.jsx (existing)
│   │   ├── FloatingFilterWindow.css (existing)
│   │   ├── FilterSection.jsx (new)
│   │   ├── FilterCheckboxGroup.jsx (new)
│   │   ├── FilterRangeInput.jsx (new)
│   │   └── FilterRadioGroup.jsx (new)
│   └── RightSidePanel/
│       ├── BestiaryFilterPanel.jsx (existing - template)
│       ├── BestiaryFilterPanel.css (existing - template)
│       └── compendium/
│           ├── SpellFilterPanel.jsx (new)
│           ├── SpellFilterPanel.css (new)
│           ├── RaceFilterPanel.jsx (new)
│           ├── RaceFilterPanel.css (new)
│           ├── ClassFilterPanel.jsx (new)
│           ├── ClassFilterPanel.css (new)
│           ├── ItemFilterPanel.jsx (new)
│           ├── ItemFilterPanel.css (new)
│           ├── BackgroundFilterPanel.jsx (new)
│           ├── BackgroundFilterPanel.css (new)
│           ├── FeatFilterPanel.jsx (new)
│           └── FeatFilterPanel.css (new)
├── utils/
│   ├── compendiumFilterDefaults.js (new)
│   ├── compendiumFilterLogic.js (new)
│   └── compendiumFilterUtils.js (new)
```

### Component Hierarchy

```
FloatingFilterWindow (wrapper)
└── ContentFilterPanel (e.g., SpellFilterPanel)
    ├── FilterSection (collapsible)
    │   ├── FilterCheckboxGroup
    │   ├── FilterRangeInput
    │   └── FilterRadioGroup
    ├── FilterSection
    │   └── ...
    └── FilterSection
        └── ...
```

### Development Phases

#### Phase 1: Shared Components & Utilities
1. Create `FilterSection.jsx`
2. Create `FilterCheckboxGroup.jsx`
3. Create `FilterRangeInput.jsx`
4. Create `FilterRadioGroup.jsx`
5. Create `compendiumFilterDefaults.js`
6. Create `compendiumFilterLogic.js`
7. Create `compendiumFilterUtils.js`

#### Phase 2: Spell Filter (Most Complex)
1. Create `SpellFilterPanel.jsx` with all spell-specific filters
2. Integrate with `SpellsView.jsx`
3. Test real-time filtering, Apply/Cancel, Reset
4. Test persistence across sessions
5. Refine UI/UX based on spell complexity

#### Phase 3: Remaining Compendium Filters
1. `ItemFilterPanel.jsx` (second most complex)
2. `ClassFilterPanel.jsx`
3. `RaceFilterPanel.jsx`
4. `FeatFilterPanel.jsx`
5. `BackgroundFilterPanel.jsx`

#### Phase 4: Bestiary Enhancement (Optional)
1. Review existing `BestiaryFilterPanel.jsx`
2. Refactor to use shared components where beneficial
3. Add any missing filter categories

#### Phase 5: Polish & Testing
1. Cross-browser testing
2. Accessibility audit (ARIA labels, keyboard navigation)
3. Performance optimization (large datasets)
4. Mobile responsiveness (if applicable)
5. Documentation updates

## Design Patterns & Best Practices

### 1. Apply/Cancel Pattern

**Always use temporary state** for filter changes:
```javascript
const [tempFilters, setTempFilters] = useState(filters);

const handleApply = () => {
  setFilters(tempFilters); // Commit changes
  onClose();
};

const handleCancel = () => {
  setTempFilters(filters); // Revert to last applied state
  onClose();
};
```

### 2. Real-Time Count Preview

Show users the impact of their filter changes:
```javascript
const filteredCount = useMemo(() => {
  return applyFilters(items, tempFilters, contentType).length;
}, [items, tempFilters, contentType]);

// Display in FloatingFilterWindow header
<FloatingFilterWindow
  liveCount={filteredCount}
  totalCount={items.length}
  ...
/>
```

### 3. Collapsible Sections

Keep UI manageable with collapsible sections:
```javascript
const [expandedSections, setExpandedSections] = useState({
  schools: true,  // Common filters expanded by default
  levels: true,
  classes: false, // Less common collapsed
  durations: false
});

const toggleSection = (section) => {
  setExpandedSections(prev => ({
    ...prev,
    [section]: !prev[section]
  }));
};
```

### 4. LocalStorage Persistence

Save user preferences across sessions:
```javascript
// Save filters
useEffect(() => {
  try {
    localStorage.setItem(
      `compendium${ContentType}Filters`,
      JSON.stringify(filters)
    );
  } catch (error) {
    console.error('Failed to save filters:', error);
  }
}, [filters]);

// Load filters
const [filters, setFilters] = useState(() => {
  try {
    const saved = localStorage.getItem(`compendium${ContentType}Filters`);
    return saved ? JSON.parse(saved) : getDefaultFilters(contentType);
  } catch (error) {
    console.error('Failed to load filters:', error);
    return getDefaultFilters(contentType);
  }
});
```

### 5. Accessible Filter Controls

Ensure keyboard navigation and screen reader support:
```javascript
<label 
  className="filter-checkbox-item"
  htmlFor={`filter-${option.value}`}
>
  <input
    id={`filter-${option.value}`}
    type="checkbox"
    checked={isChecked}
    onChange={handleChange}
    aria-label={option.label}
  />
  <span className="filter-checkbox-label">{option.label}</span>
</label>
```

### 6. Performance Optimization

Use virtual scrolling for large datasets (already implemented in views):
```javascript
// Virtual scrolling in SpellsView.jsx:273-414
const calculateVisibleRange = useCallback((filteredSpellsLength) => {
  const buffer = 10;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
  const visibleCount = Math.ceil(containerHeight / itemHeight) + (buffer * 2);
  const endIndex = Math.min(filteredSpellsLength, startIndex + visibleCount);
  return { startIndex, endIndex };
}, [scrollTop, containerHeight, itemHeight]);
```

## Styling Guidelines

### CSS Class Naming Convention

Follow existing patterns from [`BestiaryFilterPanel.css`](../src/components/RightSidePanel/BestiaryFilterPanel.css:1):

```css
/* Section-level */
.filter-section { }
.filter-section-header { }
.filter-section-title { }
.filter-section-content { }

/* Active indicator */
.filter-active-badge { }
.filter-active-indicator { }

/* Checkbox groups */
.filter-checkbox-group { }
.filter-checkbox-item { }
.filter-checkbox-label { }

/* Action buttons */
.filter-action-buttons { }
.filter-action-btn { }

/* Range inputs */
.filter-range-inputs { }
.filter-input-group { }
.filter-number-input { }

/* Radio groups */
.filter-radio-group { }
.filter-radio-item { }
.filter-radio-label { }

/* Window-level (from FloatingFilterWindow) */
.floating-filter-backdrop { }
.floating-filter-window { }
.filter-window-header { }
.filter-window-content { }
.filter-window-footer { }
.filter-button { }
.filter-button-cancel { }
.filter-button-apply { }
```

### Responsive Design

Ensure filters work on various screen sizes:
```css
/* Min width constraint from FloatingFilterWindow.jsx:137 */
.floating-filter-window {
  min-width: 400px;
  min-height: 300px;
}

@media (max-width: 768px) {
  .floating-filter-window {
    min-width: 320px;
    width: 90vw !important;
  }
}
```

## Testing Considerations

### Unit Tests

Test filter logic independently:
```javascript
describe('applySpellFilters', () => {
  it('filters by school correctly', () => {
    const spells = [...mockSpells];
    const filters = { schools: ['A', 'E'], ... };
    const result = applyFilters(spells, filters, 'spells');
    expect(result.every(s => ['A', 'E'].includes(s.school))).toBe(true);
  });
  
  it('filters by level range correctly', () => {
    const spells = [...mockSpells];
    const filters = { levels: [0, 1, 2], ... };
    const result = applyFilters(spells, filters, 'spells');
    expect(result.every(s => s.level <= 2)).toBe(true);
  });
});
```

### Integration Tests

Test filter panel interactions:
```javascript
describe('SpellFilterPanel', () => {
  it('applies filters when Apply button clicked', () => {
    const mockSetFilters = jest.fn();
    render(<SpellFilterPanel filters={...} setFilters={mockSetFilters} />);
    
    // Change some filters
    fireEvent.click(screen.getByLabelText('Abjuration'));
    fireEvent.click(screen.getByText('Apply Filters'));
    
    expect(mockSetFilters).toHaveBeenCalledWith(
      expect.objectContaining({ schools: ['A'] })
    );
  });
  
  it('reverts filters when Cancel button clicked', () => {
    const originalFilters = { schools: [], ... };
    render(<SpellFilterPanel filters={originalFilters} ... />);
    
    // Change some filters
    fireEvent.click(screen.getByLabelText('Abjuration'));
    fireEvent.click(screen.getByText('Cancel'));
    
    // Filters should not be applied
    expect(mockSetFilters).not.toHaveBeenCalled();
  });
});
```

### Performance Tests

Measure filtering performance on large datasets:
```javascript
describe('Filter Performance', () => {
  it('filters 500+ spells in under 100ms', () => {
    const spells = generateMockSpells(500);
    const filters = { schools: ['A'], levels: [1, 2, 3] };
    
    const start = performance.now();
    const result = applyFilters(spells, filters, 'spells');
    const end = performance.now();
    
    expect(end - start).toBeLessThan(100);
  });
});
```

## Migration Strategy

### Existing Code

1. **BestiaryFilterPanel**: Already uses FloatingFilterWindow - serve as template
2. **CharacterFilterPanel**: Migrate to FloatingFilterWindow pattern
3. **CompendiumFilterPanel**: Replace placeholder with content-specific panels

### Breaking Changes

None expected. New filter panels are additive:
- Existing views continue to work during development
- Filters added progressively per content type
- LocalStorage keys are unique per content type
- No changes to existing data loaders or transformers

### Backwards Compatibility

- Existing filter state in localStorage remains valid
- New filter properties added with defaults
- Old filter panels can coexist during migration
- Graceful degradation if localStorage fails

## Future Enhancements

### Advanced Features (Post-MVP)

1. **Saved Filter Presets**
   - Allow users to save custom filter combinations
   - Quick-apply saved presets
   - Share presets via URL parameters

2. **Filter Search**
   - Search within filter options (e.g., search sourcebooks)
   - Especially useful for long lists

3. **Smart Filters**
   - "Recommended for Level X characters" (for spells/items)
   - "Popular choices" based on usage statistics
   - "Similar to [current selection]"

4. **Bulk Actions**
   - Export filtered results to CSV/JSON
   - Add all filtered items to collection/favorites
   - Print-friendly filtered list view

5. **Filter History**
   - Undo/Redo filter changes
   - Recent filter combinations
   - Filter change timeline

6. **Advanced Operators**
   - AND/OR logic between filter groups
   - NOT operators (exclude specific items)
   - Nested conditions

## Conclusion

This architecture provides a comprehensive, scalable filtering system for all D&D 5e content types. By leveraging existing patterns from [`BestiaryFilterPanel.jsx`](../src/components/RightSidePanel/BestiaryFilterPanel.jsx:1) and [`FloatingFilterWindow.jsx`](../src/components/shared/FloatingFilterWindow.jsx:1), while introducing shared components and utilities, the implementation will be:

- **Consistent**: Same UX across all content types
- **Maintainable**: Shared components reduce code duplication
- **Performant**: Real-time filtering with optimized algorithms
- **Accessible**: Keyboard navigation, screen reader support
- **Persistent**: User preferences saved across sessions
- **Extensible**: Easy to add new filter categories

The phased implementation approach allows for iterative development, starting with the most complex (Spells) as a template for simpler content types.