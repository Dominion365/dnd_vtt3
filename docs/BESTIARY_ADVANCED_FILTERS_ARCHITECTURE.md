# Bestiary Advanced Filters Architecture

## Executive Summary

This document specifies the architecture for a comprehensive filter panel for the Bestiary that allows users to filter monsters by multiple criteria with live updates. The design integrates seamlessly with the existing [`BestiaryPanel.jsx`](../src/components/RightSidePanel/BestiaryPanel.jsx:1) component and maintains the FableCraft glassmorphism UI aesthetic.

---

## Current State Analysis

### Existing Implementation

**Component**: [`BestiaryPanel.jsx`](../src/components/RightSidePanel/BestiaryPanel.jsx:1)

**Current Filter State** (lines 13-17):
```javascript
const [filters, setFilters] = useState({
  type: 'all',
  size: 'all',
  cr: 'all'
});
```

**Current UI**: Three dropdown selects for Type, Size, and CR (lines 305-338)

**Data Source**: 
- Loader: [`monsterDataLoader.js`](../src/utils/monsterDataLoader.js:1)
- Index: [`public/assets/monsters/data/index.json`](../public/assets/monsters/data/index.json:1)
- Format: 5etools JSON with fields: `name`, `source`, `type`, `size`, `cr`, `alignment`, `environment`, `speed`, `legendary`, `spellcasting`, etc.

**Available Data Fields** (from sample monster):
- `name`, `source`, `page`
- `size` (array of size codes: T, S, M, L, H, G)
- `type` (object with `type` and `tags` array)
- `alignment` (array of alignment codes)
- `cr` (string/number: "1/4", "0.5", "23", etc.)
- `environment` (array of environment types)
- `speed` (object with `walk`, `fly`, `swim`, etc.)
- `legendary` (array, present if has legendary actions)
- `spellcasting` (array, present if has spells)
- `hasToken`, `hasFluff`, `hasFluffImages` (booleans)

---

## Design Objectives

1. **Comprehensive Filtering**: Support 8+ filter categories with multi-select capability
2. **Live Updates**: Apply filters reactively as users make selections
3. **Preset Management**: Save and load custom filter combinations
4. **Intuitive UI**: Organize filters in collapsible sections or tabs
5. **Performance**: Efficiently filter large datasets (3000+ monsters)
6. **FableCraft Aesthetic**: Match existing glassmorphism styling
7. **Accessibility**: Keyboard navigation and screen reader support

---

## Component Architecture

### Component Hierarchy

```
BestiaryPanel (existing, modified)
├── BestiarySearchBar (existing search input)
├── BestiaryFilterButton (new)
│   └── "⚙ Filters" button to open panel
│
└── FilterPanel (new, modal overlay)
    ├── FilterPanelHeader
    │   ├── Title: "Filter Monsters"
    │   ├── LiveCount: "Showing X / Total"
    │   ├── CloseButton
    │   └── ResetButton
    │
    ├── FilterPanelTabs (or CollapsibleSections)
    │   ├── SourcebooksFilter (new component)
    │   ├── CreatureTypeFilter (new component)
    │   ├── ChallengeRatingFilter (new component)
    │   ├── SizeFilter (new component)
    │   ├── EnvironmentFilter (new component)
    │   ├── AlignmentFilter (new component)
    │   ├── TagsFilter (new component)
    │   └── HomebrewFilter (new component)
    │
    ├── FilterPresets (new component)
    │   ├── PresetDropdown
    │   ├── SavePresetButton
    │   └── DeletePresetButton
    │
    └── FilterPanelFooter
        ├── ApplyButton
        └── CancelButton
```

### File Structure

```
src/components/RightSidePanel/
├── BestiaryPanel.jsx (modified)
├── BestiaryPanel.css (modified)
└── FilterPanel/
    ├── FilterPanel.jsx (new)
    ├── FilterPanel.css (new)
    ├── FilterSection.jsx (new)
    ├── FilterCheckboxGroup.jsx (new)
    ├── FilterRangeSlider.jsx (new)
    ├── FilterPresets.jsx (new)
    └── filters/
        ├── SourcebooksFilter.jsx (new)
        ├── CreatureTypeFilter.jsx (new)
        ├── ChallengeRatingFilter.jsx (new)
        ├── SizeFilter.jsx (new)
        ├── EnvironmentFilter.jsx (new)
        ├── AlignmentFilter.jsx (new)
        ├── TagsFilter.jsx (new)
        └── HomebrewFilter.jsx (new)

src/utils/
├── filterHelpers.js (new)
└── filterPresets.js (new)
```

---

## Filter State Data Structure

### Complete Filter State (TypeScript-style definition)

```typescript
interface BestiaryFilters {
  // Text search (existing)
  searchTerm: string;
  
  // Sourcebooks
  sources: {
    enabled: string[];           // Array of source codes: ['MM', 'VGM', 'MPMM']
    checkAll: boolean;            // UI helper state
  };
  
  // Creature Type
  creatureTypes: {
    selected: string[];           // ['aberration', 'dragon', 'undead']
    checkAll: boolean;
  };
  
  // Challenge Rating
  challengeRating: {
    min: number;                  // 0
    max: number;                  // 30
    specific: number[];           // [0.125, 0.25, 0.5, 1, 2, 3, ...]
    mode: 'range' | 'specific';   // Range slider or checkbox selection
  };
  
  // Size
  sizes: {
    selected: string[];           // ['T', 'S', 'M', 'L', 'H', 'G']
    checkAll: boolean;
  };
  
  // Environment
  environments: {
    selected: string[];           // ['arctic', 'desert', 'mountain', ...]
    checkAll: boolean;
  };
  
  // Alignment
  alignments: {
    selected: string[];           // ['LG', 'NG', 'CG', 'LN', 'N', ...]
    includeUnaligned: boolean;
  };
  
  // Tags & Keywords
  tags: {
    flying: boolean;              // Has fly speed > 0
    legendary: boolean;           // Has legendary actions
    spellcaster: boolean;         // Has spellcasting
    lairActions: boolean;         // Has lair actions
    regionalEffects: boolean;     // Has regional effects
    multiattack: boolean;         // Has multiattack action
    shapeChanger: boolean;        // Has shapechanger trait
  };
  
  // Homebrew
  homebrew: {
    mode: 'include' | 'only' | 'hide';  // Include all, show only homebrew, hide homebrew
  };
  
  // Meta
  activePreset: string | null;    // Name of active preset
}
```

### Default Filter State

```javascript
const DEFAULT_FILTERS = {
  searchTerm: '',
  sources: {
    enabled: [],  // Empty = all enabled
    checkAll: true
  },
  creatureTypes: {
    selected: [],
    checkAll: true
  },
  challengeRating: {
    min: 0,
    max: 30,
    specific: [],
    mode: 'range'
  },
  sizes: {
    selected: [],
    checkAll: true
  },
  environments: {
    selected: [],
    checkAll: true
  },
  alignments: {
    selected: [],
    includeUnaligned: true
  },
  tags: {
    flying: false,
    legendary: false,
    spellcaster: false,
    lairActions: false,
    regionalEffects: false,
    multiattack: false,
    shapeChanger: false
  },
  homebrew: {
    mode: 'include'
  },
  activePreset: null
};
```

---

## Filter Logic Design

### Filter Algorithm (Pseudocode)

```javascript
/**
 * Apply all active filters to monster list
 * @param {Array} monsters - Full monster list
 * @param {BestiaryFilters} filters - Active filter state
 * @returns {Array} - Filtered monster list
 */
function applyAllFilters(monsters, filters) {
  return monsters.filter(monster => {
    // 1. Text search
    if (!matchesSearchTerm(monster, filters.searchTerm)) return false;
    
    // 2. Sourcebooks filter
    if (!matchesSourceFilter(monster, filters.sources)) return false;
    
    // 3. Creature type filter
    if (!matchesTypeFilter(monster, filters.creatureTypes)) return false;
    
    // 4. Challenge rating filter
    if (!matchesCRFilter(monster, filters.challengeRating)) return false;
    
    // 5. Size filter
    if (!matchesSizeFilter(monster, filters.sizes)) return false;
    
    // 6. Environment filter
    if (!matchesEnvironmentFilter(monster, filters.environments)) return false;
    
    // 7. Alignment filter
    if (!matchesAlignmentFilter(monster, filters.alignments)) return false;
    
    // 8. Tags filter
    if (!matchesTagsFilter(monster, filters.tags)) return false;
    
    // 9. Homebrew filter
    if (!matchesHomebrewFilter(monster, filters.homebrew)) return false;
    
    return true;
  });
}

// Individual filter functions
function matchesSearchTerm(monster, searchTerm) {
  if (!searchTerm) return true;
  const term = searchTerm.toLowerCase();
  return monster.name.toLowerCase().includes(term) ||
         getMonsterType(monster).toLowerCase().includes(term) ||
         extractTags(monster).some(tag => tag.toLowerCase().includes(term));
}

function matchesSourceFilter(monster, sourceFilter) {
  if (sourceFilter.checkAll || sourceFilter.enabled.length === 0) return true;
  return sourceFilter.enabled.includes(monster.source);
}

function matchesTypeFilter(monster, typeFilter) {
  if (typeFilter.checkAll || typeFilter.selected.length === 0) return true;
  const monsterType = typeof monster.type === 'string' 
    ? monster.type 
    : monster.type?.type || '';
  return typeFilter.selected.includes(monsterType.toLowerCase());
}

function matchesCRFilter(monster, crFilter) {
  const cr = parseCR(monster.cr);
  
  if (crFilter.mode === 'range') {
    return cr >= crFilter.min && cr <= crFilter.max;
  } else {
    if (crFilter.specific.length === 0) return true;
    return crFilter.specific.includes(cr);
  }
}

function matchesSizeFilter(monster, sizeFilter) {
  if (sizeFilter.checkAll || sizeFilter.selected.length === 0) return true;
  const monsterSizes = Array.isArray(monster.size) ? monster.size : [monster.size];
  return monsterSizes.some(size => 
    typeof size === 'string' && sizeFilter.selected.includes(size)
  );
}

function matchesEnvironmentFilter(monster, envFilter) {
  if (envFilter.checkAll || envFilter.selected.length === 0) return true;
  if (!monster.environment || monster.environment.length === 0) return false;
  return monster.environment.some(env => 
    envFilter.selected.includes(env.toLowerCase())
  );
}

function matchesAlignmentFilter(monster, alignFilter) {
  if (alignFilter.selected.length === 0 && alignFilter.includeUnaligned) return true;
  
  const monsterAlignment = Array.isArray(monster.alignment) 
    ? monster.alignment 
    : [monster.alignment];
  
  // Handle unaligned
  if (!monster.alignment || monster.alignment.length === 0) {
    return alignFilter.includeUnaligned;
  }
  
  // Check if any alignment matches
  return monsterAlignment.some(align => 
    alignFilter.selected.includes(align)
  );
}

function matchesTagsFilter(monster, tagsFilter) {
  // If no tags selected, pass all
  const anyTagsActive = Object.values(tagsFilter).some(v => v === true);
  if (!anyTagsActive) return true;
  
  // Check flying
  if (tagsFilter.flying && !hasFlying(monster)) return false;
  
  // Check legendary
  if (tagsFilter.legendary && !monster.legendary) return false;
  
  // Check spellcaster
  if (tagsFilter.spellcaster && !monster.spellcasting) return false;
  
  // Check lair actions
  if (tagsFilter.lairActions && !monster.lairActions) return false;
  
  // Check regional effects
  if (tagsFilter.regionalEffects && !monster.regionalEffects) return false;
  
  // Check multiattack
  if (tagsFilter.multiattack && !hasMultiattack(monster)) return false;
  
  // Check shapechanger
  if (tagsFilter.shapeChanger && !hasShapechanging(monster)) return false;
  
  return true;
}

function matchesHomebrewFilter(monster, homebrewFilter) {
  const isHomebrew = isHomebrewMonster(monster);
  
  if (homebrewFilter.mode === 'include') return true;
  if (homebrewFilter.mode === 'only') return isHomebrew;
  if (homebrewFilter.mode === 'hide') return !isHomebrew;
  
  return true;
}

// Helper functions
function parseCR(cr) {
  if (cr === '1/8') return 0.125;
  if (cr === '1/4') return 0.25;
  if (cr === '1/2') return 0.5;
  return parseFloat(cr) || 0;
}

function hasFlying(monster) {
  return monster.speed?.fly && monster.speed.fly > 0;
}

function hasMultiattack(monster) {
  return monster.action?.some(action => 
    action.name.toLowerCase().includes('multiattack')
  );
}

function hasShapechanging(monster) {
  return monster.trait?.some(trait => 
    trait.name.toLowerCase().includes('shapechang')
  );
}

function isHomebrewMonster(monster) {
  // Homebrew sources typically have non-standard source codes
  const officialSources = ['MM', 'VGM', 'MTF', 'MPMM', 'BGDIA', 'MOT', ...];
  return !officialSources.includes(monster.source);
}
```

### Performance Optimization

**Strategy**: Memoized filtering with incremental updates

```javascript
// In BestiaryPanel.jsx
const filteredMonsters = useMemo(() => {
  return applyAllFilters(monsters, filters);
}, [monsters, filters]);

// Debounce text search
const debouncedSearch = useMemo(
  () => debounce((term) => {
    setFilters(prev => ({ ...prev, searchTerm: term }));
  }, 300),
  []
);
```

**Estimated Performance**:
- 3000 monsters
- ~10 filter checks per monster
- Expected time: <50ms on modern hardware
- Acceptable for live filtering

---

## UI/UX Design

### Modal Layout (FableCraft Style)

```
┌────────────────────────────────────────────────────┐
│ SEMI-TRANSPARENT BACKDROP (rgba(0,0,0,0.5))       │
│                                                    │
│   ┌──────────────────────────────────────────┐   │
│   │ FILTER PANEL (fablecraft-glass-elevated) │   │
│   │                                          │   │
│   │  ⚙ Filter Monsters              [Reset] │   │
│   │  Showing 247 / 3,142 creatures       [X]│   │
│   │  ─────────────────────────────────────  │   │
│   │                                          │   │
│   │  ┌ SCROLLABLE FILTER CONTENT ────────┐  │   │
│   │  │                                   │  │   │
│   │  │ ▼ Sourcebooks                     │  │   │
│   │  │   [Check All] [Uncheck All]       │  │   │
│   │  │   ☑ Monster Manual (MM)  - 325    │  │   │
│   │  │   ☑ Volo's Guide (VGM)   - 142    │  │   │
│   │  │   ☐ Mordenkainen (MTF)   - 158    │  │   │
│   │  │   ...                             │  │   │
│   │  │                                   │  │   │
│   │  │ ▼ Creature Type                   │  │   │
│   │  │   ☑ Aberration                    │  │   │
│   │  │   ☐ Beast                         │  │   │
│   │  │   ☑ Dragon                        │  │   │
│   │  │   ...                             │  │   │
│   │  │                                   │  │   │
│   │  │ ▼ Challenge Rating                │  │   │
│   │  │   [Range] [Specific]              │  │   │
│   │  │   Min: [0 ] ──●─────────── [30]  │  │   │
│   │  │   Max: [5 ] ────────●────── [30] │  │   │
│   │  │                                   │  │   │
│   │  │ ▼ Size                            │  │   │
│   │  │   ☐ Tiny  ☐ Small  ☑ Medium      │  │   │
│   │  │   ☑ Large ☑ Huge   ☐ Gargantuan  │  │   │
│   │  │                                   │  │   │
│   │  │ ▼ Environment                     │  │   │
│   │  │   ☐ Arctic    ☐ Coastal           │  │   │
│   │  │   ☑ Mountain  ☐ Underdark         │  │   │
│   │  │   ...                             │  │   │
│   │  │                                   │  │   │
│   │  │ ▼ Alignment                       │  │   │
│   │  │   ☐ LG  ☐ NG  ☐ CG               │  │   │
│   │  │   ☐ LN  ☑ N   ☐ CN               │  │   │
│   │  │   ☐ LE  ☐ NE  ☐ CE               │  │   │
│   │  │   ☑ Unaligned                     │  │   │
│   │  │                                   │  │   │
│   │  │ ▼ Tags & Keywords                 │  │   │
│   │  │   ☑ Flying      ☐ Legendary       │  │   │
│   │  │   ☐ Spellcaster ☐ Lair Actions    │  │   │
│   │  │   ☐ Shapechanger ☐ Multiattack    │  │   │
│   │  │                                   │  │   │
│   │  │ ▼ Homebrew                        │  │   │
│   │  │   ◉ Include All                   │  │   │
│   │  │   ○ Show Only Homebrew            │  │   │
│   │  │   ○ Hide Homebrew                 │  │   │
│   │  │                                   │  │   │
│   │  └───────────────────────────────────┘  │   │
│   │                                          │   │
│   │  ─────────────────────────────────────  │   │
│   │  Presets: [My Filters ▼] [Save] [Del]  │   │
│   │                                          │   │
│   │  [Cancel]                      [Apply]  │   │
│   └──────────────────────────────────────────┘   │
│                                                    │
└────────────────────────────────────────────────────┘
```

### FableCraft Glass Styling

Following [`FABLECRAFT_UI.md`](../FABLECRAFT_UI.md:1) specifications:

```css
/* FilterPanel.css */

/* Modal backdrop */
.filter-panel-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;
}

/* Main filter panel container */
.filter-panel {
  background: rgba(30, 41, 59, 0.75);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 12px 40px 0 rgba(0, 0, 0, 0.5);
  border-radius: 12px;
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  animation: slideUp 0.3s ease;
}

/* Header */
.filter-panel-header {
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-panel-title {
  font-family: 'Cinzel', serif;
  font-size: 18px;
  color: rgba(218, 165, 32, 0.95);
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-live-count {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  font-family: 'Crimson Text', serif;
}

/* Scrollable content */
.filter-panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
}

/* Collapsible sections */
.filter-section {
  margin-bottom: 16px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  overflow: hidden;
}

.filter-section-header {
  padding: 12px 16px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: background 0.2s ease;
}

.filter-section-header:hover {
  background: rgba(255, 255, 255, 0.05);
}

.filter-section-title {
  font-family: 'Cinzel', serif;
  font-size: 14px;
  color: rgba(218, 165, 32, 0.9);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.filter-section-content {
  padding: 12px 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

/* Checkbox groups */
.filter-checkbox-group {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 8px;
}

.filter-checkbox-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-checkbox-item:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(218, 165, 32, 0.3);
}

.filter-checkbox-item input[type="checkbox"] {
  cursor: pointer;
}

.filter-checkbox-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
  flex: 1;
}

/* Range slider */
.filter-range-slider {
  padding: 12px 0;
}

.filter-range-slider input[type="range"] {
  width: 100%;
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  outline: none;
}

.filter-range-slider input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  background: rgba(218, 165, 32, 0.9);
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 0 8px rgba(218, 165, 32, 0.5);
}

/* Footer */
.filter-panel-footer {
  padding: 16px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.filter-button {
  padding: 10px 24px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.filter-button-cancel {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.8);
}

.filter-button-apply {
  background: rgba(218, 165, 32, 0.3);
  border: 1px solid rgba(218, 165, 32, 0.6);
  color: rgba(218, 165, 32, 0.95);
}

.filter-button-apply:hover {
  background: rgba(218, 165, 32, 0.4);
  box-shadow: 0 0 12px rgba(218, 165, 32, 0.3);
}

/* Animations */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

### Responsive Design

```css
@media (max-width: 768px) {
  .filter-panel {
    width: 95%;
    max-height: 90vh;
  }
  
  .filter-checkbox-group {
    grid-template-columns: 1fr;
  }
}
```

---

## Filter Preset System

### Preset Data Structure

```typescript
interface FilterPreset {
  id: string;                     // UUID
  name: string;                   // "High CR Dragons"
  filters: BestiaryFilters;       // Complete filter state
  createdAt: number;              // Timestamp
}
```

### LocalStorage Schema

```javascript
// localStorage key: 'bestiaryFilterPresets'
{
  "presets": [
    {
      "id": "uuid-1",
      "name": "High CR Dragons",
      "filters": { /* complete filter state */ },
      "createdAt": 1699012345678
    },
    {
      "id": "uuid-2",
      "name": "Underdark Creatures",
      "filters": { /* complete filter state */ },
      "createdAt": 1699012345679
    }
  ],
  "lastUsed": "uuid-1"
}
```

### Preset Functions

```javascript
// src/utils/filterPresets.js

/**
 * Load all saved presets from localStorage
 */
export function loadPresets() {
  try {
    const stored = localStorage.getItem('bestiaryFilterPresets');
    return stored ? JSON.parse(stored) : { presets: [], lastUsed: null };
  } catch (error) {
    console.error('Failed to load filter presets:', error);
    return { presets: [], lastUsed: null };
  }
}

/**
 * Save a new preset
 */
export function savePreset(name, filters) {
  const presets = loadPresets();
  const newPreset = {
    id: generateUUID(),
    name,
    filters: { ...filters },
    createdAt: Date.now()
  };
  
  presets.presets.push(newPreset);
  localStorage.setItem('bestiaryFilterPresets', JSON.stringify(presets));
  
  return newPreset.id;
}

/**
 * Delete a preset by ID
 */
export function deletePreset(id) {
  const presets = loadPresets();
  presets.presets = presets.presets.filter(p => p.id !== id);
  
  if (presets.lastUsed === id) {
    presets.lastUsed = null;
  }
  
  localStorage.setItem('bestiaryFilterPresets', JSON.stringify(presets));
}

/**
 * Load filters from a preset
 */
export function loadPreset(id) {
  const presets = loadPresets();
  const preset = presets.presets.find(p => p.id === id);
  
  if (preset) {
    presets.lastUsed = id;
    localStorage.setItem('bestiaryFilterPresets', JSON.stringify(presets));
    return preset.filters;
  }
  
  return null;
}
```

---

## Integration Plan

### Phase 1: Modify BestiaryPanel (1 hour)

**File**: [`src/components/RightSidePanel/BestiaryPanel.jsx`](../src/components/RightSidePanel/BestiaryPanel.jsx:1)

**Changes**:
1. Expand filter state from simple object to comprehensive structure
2. Add "⚙ Filters" button next to search bar
3. Add modal state management (`isFilterPanelOpen`)
4. Wire up filter panel open/close handlers
5. Apply new filter logic to `filteredMonsters` useMemo

```javascript
// Add to BestiaryPanel.jsx
const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
const [filters, setFilters] = useState(DEFAULT_FILTERS);

// Replace existing filter dropdowns with button
<div className="bestiary-filters-section">
  <button 
    className="bestiary-filter-button"
    onClick={() => setIsFilterPanelOpen(true)}
  >
    ⚙ Filters {getActiveFilterCount(filters) > 0 && `(${getActiveFilterCount(filters)})`}
  </button>
</div>

// Add FilterPanel component
{isFilterPanelOpen && (
  <FilterPanel
    filters={filters}
    monsters={monsters}
    onApply={(newFilters) => {
      setFilters(newFilters);
      setIsFilterPanelOpen(false);
    }}
    onCancel={() => setIsFilterPanelOpen(false)}
  />
)}
```

### Phase 2: Create FilterPanel Component (3 hours)

**File**: `src/components/RightSidePanel/FilterPanel/FilterPanel.jsx`

**Structure**:
```javascript
const FilterPanel = ({ filters, monsters, onApply, onCancel }) => {
  const [localFilters, setLocalFilters] = useState(filters);
  
  const filteredCount = useMemo(() => {
    return applyAllFilters(monsters, localFilters).length;
  }, [monsters, localFilters]);
  
  const handleApply = () => {
    onApply(localFilters);
  };
  
  const handleReset = () => {
    setLocalFilters(DEFAULT_FILTERS);
  };
  
  return (
    <div className="filter-panel-backdrop" onClick={onCancel}>
      <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
        <FilterPanelHeader 
          filteredCount={filteredCount}
          totalCount={monsters.length}
          onClose={onCancel}
          onReset={handleReset}
        />
        
        <div className="filter-panel-content">
          <SourcebooksFilter 
            filters={localFilters} 
            onChange={setLocalFilters}
            monsters={monsters}
          />
          <CreatureTypeFilter 
            filters={localFilters} 
            onChange={setLocalFilters}
          />
          <ChallengeRatingFilter 
            filters={localFilters} 
            onChange={setLocalFilters}
          />
          {/* ... other filter components */}
        </div>
        
        <FilterPanelFooter 
          onCancel={onCancel}
          onApply={handleApply}
        />
      </div>
    </div>
  );
};
```

### Phase 3: Create Individual Filter Components (4 hours)

Each filter component follows the pattern:

```javascript
const SourcebooksFilter = ({ filters, onChange, monsters }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  
  const sourceList = useMemo(() => {
    return extractUniqueSourcesWithCounts(monsters);
  }, [monsters]);
  
  const handleToggle = (sourceCode) => {
    onChange(prev => ({
      ...prev,
      sources: {
        ...prev.sources,
        enabled: prev.sources.enabled.includes(sourceCode)
          ? prev.sources.enabled.filter(s => s !== sourceCode)
          : [...prev.sources.enabled, sourceCode],
        checkAll: false
      }
    }));
  };
  
  const handleCheckAll = () => {
    onChange(prev => ({
      ...prev,
      sources: { enabled: [], checkAll: true }
    }));
  };
  
  return (
    <FilterSection
      title="Sourcebooks"
      icon="📚"
      isExpanded={isExpanded}
      onToggle={() => setIsExpanded(!isExpanded)}
    >
      <div className="filter-actions">
        <button onClick={handleCheckAll}>Check All</button>
        <button onClick={handleUncheckAll}>Uncheck All</button>
      </div>
      
      <div className="filter-checkbox-group">
        {sourceList.map(source => (
          <FilterCheckbox
            key={source.code}
            checked={filters.sources.checkAll || filters.sources.enabled.includes(source.code)}
            label={`${source.name} (${source.count})`}
            onChange={() => handleToggle(source.code)}
          />
        ))}
      </div>
    </FilterSection>
  );
};
```

### Phase 4: Create Helper Utilities (2 hours)

**File**: `src/utils/filterHelpers.js`

Implement:
- `applyAllFilters(monsters, filters)`
- All individual filter match functions
- Tag extraction functions (`hasFlying`, `hasMultiattack`, etc.)
- CR parsing utilities
- Active filter count calculator

### Phase 5: Add Preset System (2 hours)

**File**: `src/utils/filterPresets.js`

Implement preset save/load/delete functions

**File**: `src/components/RightSidePanel/FilterPanel/FilterPresets.jsx`

Create preset UI component

### Phase 6: Styling & Polish (2 hours)

**File**: `src/components/RightSidePanel/FilterPanel/FilterPanel.css`

Implement FableCraft glass styling with:
- Smooth animations
- Hover effects
- Focus states
- Responsive breakpoints

### Phase 7: Accessibility (1 hour)

Add:
- ARIA labels for all interactive elements
- Keyboard navigation (Tab, Enter, Escape)
- Focus trap in modal
- Screen reader announcements for filter changes

**Total Estimated Time**: 15 hours

---

## Acceptance Criteria

### Functional Requirements
- [ ] Filter button opens modal panel with glass styling
- [ ] All 8 filter categories functional (Sources, Type, CR, Size, Environment, Alignment, Tags, Homebrew)
- [ ] Live count updates as filters change
- [ ] Check All / Uncheck All for multi-select categories
- [ ] CR filter supports both range and specific selection
- [ ] Tags filter correctly identifies flying, legendary, spellcaster, etc.
- [ ] Apply button closes panel and applies filters to main list
- [ ] Cancel button closes panel without applying changes
- [ ] Reset button clears all active filters
- [ ] Filters persist when panel is closed and reopened
- [ ] Search bar works in conjunction with filters

### Preset System
- [ ] Save Preset button prompts for name and saves current filters
- [ ] Preset dropdown lists all saved presets
- [ ] Selecting preset loads those filters
- [ ] Delete preset removes from list
- [ ] Presets persist across sessions (localStorage)

### Performance
- [ ] Filtering 3000+ monsters completes in <100ms
- [ ] Live count updates without lag
- [ ] No jank when scrolling filter panel

### UI/UX
- [ ] Matches FableCraft glassmorphism aesthetic
- [ ] Smooth open/close animations
- [ ] Responsive design works on mobile
- [ ] Hover states provide clear feedback
- [ ] Modal backdrop closes panel when clicked
- [ ] Escape key closes panel

### Accessibility
- [ ] All controls keyboard accessible
- [ ] Focus trap works in modal
- [ ] ARIA labels present
- [ ] Screen reader announces filter changes
- [ ] Color contrast meets WCAG AA standards

---

## Potential Challenges & Solutions

### Challenge 1: Performance with Large Datasets

**Problem**: Filtering 3000+ monsters on every keystroke may cause lag

**Solution**: 
- Debounce text search (300ms)
- Use `useMemo` for expensive computations
- Consider Web Workers for filtering if needed

### Challenge 2: Complex State Management

**Problem**: Deep nested filter state can be error-prone

**Solution**:
- Use `useReducer` instead of `useState` for filter state
- Create helper functions for common state updates
- Consider Immer library for immutable updates

### Challenge 3: CR Range Slider UX

**Problem**: Dual-handle range sliders are complex to implement

**Solution**:
- Use two separate sliders (min and max)
- Or use a library like `rc-slider` with dual handles
- Provide number inputs as alternative

### Challenge 4: Tag Extraction Accuracy

**Problem**: Detecting features like "multiattack" from action names is fragile

**Solution**:
- Use case-insensitive string matching
- Check multiple action name variations
- Allow manual tag overrides in future

### Challenge 5: Mobile Responsiveness

**Problem**: Modal may be too large on small screens

**Solution**:
- Use full-screen modal on mobile
- Stack filter sections vertically
- Consider tabbed interface instead of collapsible sections

---

## Future Enhancements (Post-MVP)

1. **Advanced Search Syntax**: Support queries like `type:dragon cr:>10`
2. **Filter Combinations**: AND/OR logic for complex queries
3. **Sort Options**: Sort by CR, Name, Type, Source
4. **Quick Filters**: Preset buttons for common filters (e.g., "Boss Monsters", "Minions")
5. **Export/Import Presets**: Share filter presets with other users
6. **Recent Filters**: History of recently used filter combinations
7. **Visual Filter Pills**: Show active filters as removable pills above monster list
8. **Stat-Based Filters**: Filter by HP range, AC range, Speed, etc.
9. **Ability-Based Filters**: Filter by specific abilities or damage types
10. **Encounter Builder Integration**: "Add all filtered to encounter"

---

## References

- **Current Bestiary Panel**: [`src/components/RightSidePanel/BestiaryPanel.jsx`](../src/components/RightSidePanel/BestiaryPanel.jsx:1)
- **Monster Data Loader**: [`src/utils/monsterDataLoader.js`](../src/utils/monsterDataLoader.js:1)
- **FableCraft UI Guide**: [`FABLECRAFT_UI.md`](../FABLECRAFT_UI.md:1)
- **5etools Format**: https://github.com/5etools-mirror-1/5etools-mirror-1.github.io
- **Monster Index**: [`public/assets/monsters/data/index.json`](../public/assets/monsters/data/index.json:1)

---

## Document Metadata

**Version**: 1.0  
**Created**: 2025-11-02  
**Author**: Roo (Architect Mode)  
**Status**: Ready for Review

---

## Implementation Recommendation

**Recommended Approach**: Iterative development in 3 phases

### Phase A - Core Functionality (5 hours)
- Basic FilterPanel modal
- Sourcebooks, Type, CR, Size filters
- Apply/Cancel functionality

### Phase B - Extended Filters (5 hours)
- Environment, Alignment filters
- Tags & Keywords detection
- Homebrew toggle

### Phase C - Presets & Polish (5 hours)
- Preset save/load/delete
- Animations and transitions
- Accessibility improvements
- Mobile responsive testing

This phased approach allows for early testing and feedback before completing all features.
