# Compendium Data Transformation Architecture

## Executive Summary

This document defines a comprehensive system for transforming 5eTools raw codes and complex data structures into human-readable display text while preserving data integrity, source linking, and automation capabilities.

**Problem**: The current implementation displays raw 5eTools codes (e.g., "LA", "F", "V") and complex JSON objects (e.g., `{"anyStandard":2}`) directly to users, with 12+ `JSON.stringify()` fallbacks across the Charactermancer steps.

**Solution**: A dual-layer architecture that separates **storage format** (preserving raw 5eTools data with metadata) from **display format** (human-readable transformations), implemented through centralized transformer utilities and React display components.

---

## Table of Contents

1. [Problematic Code Types](#problematic-code-types)
2. [Architecture Overview](#architecture-overview)
3. [Transformation Layer Design](#transformation-layer-design)
4. [Utility Functions Specification](#utility-functions-specification)
5. [Data Storage Strategy](#data-storage-strategy)
6. [Rendering Strategy](#rendering-strategy)
7. [Backwards Compatibility](#backwards-compatibility)
8. [Implementation Priority](#implementation-priority)
9. [Source Linking Preservation](#source-linking-preservation)
10. [Migration Path](#migration-path)
11. [Code Examples](#code-examples)

---

## Problematic Code Types

### Current Issues Identified

| Category | Raw Format | Expected Display | Locations Affected |
|----------|-----------|------------------|-------------------|
| **Armor Types** | `"LA"`, `"MA"`, `"HA"` | "Light Armor", "Medium Armor", "Heavy Armor" | Class proficiencies |
| **Weapon Properties** | `["F", "V", "2H"]` | "Finesse, Versatile, Two-Handed" | Item descriptions |
| **Proficiency Objects** | `{"insight":true,"religion":true}` | "Insight, Religion" | [`BackgroundStep.jsx:308`](src/components/Charactermancer/steps/BackgroundStep.jsx:308), [`BackgroundStep.jsx:322`](src/components/Charactermancer/steps/BackgroundStep.jsx:322) |
| **Language Objects** | `{"anyStandard":2}` | "Choose 2 standard languages" | [`RaceStep.jsx:417`](src/components/Charactermancer/steps/RaceStep.jsx:417), [`BackgroundStep.jsx:376`](src/components/Charactermancer/steps/BackgroundStep.jsx:376) |
| **Equipment Arrays** | `{"_":["longsword|phb",...]}` | Formatted equipment lists | [`BackgroundStep.jsx:400`](src/components/Charactermancer/steps/BackgroundStep.jsx:400), [`ClassStep.jsx:525`](src/components/Charactermancer/steps/ClassStep.jsx:525) |
| **Item References** | `{@item longsword|phb}` | "Longsword" (with link) | Existing in [`5etoolsRenderer.jsx`](src/utils/5etoolsRenderer.jsx) |
| **Spell Schools** | `"A"`, `"C"`, `"D"` | "Abjuration", "Conjuration", "Divination" | Spell compendium |
| **Speed Objects** | `{"walk":30,"fly":60}` | "30 ft. walk, 60 ft. fly" | Race traits |
| **Duration Objects** | Complex nested structures | "1 hour", "Concentration, up to 10 minutes" | Spell descriptions |
| **Choice Objects** | `{"choose":{"from":[...],"count":2}}` | Interactive choice UI | [`BackgroundStep.jsx:304`](src/components/Charactermancer/steps/BackgroundStep.jsx:304) |

---

## Architecture Overview

### Design Principles

1. **Separation of Concerns**: Storage format ≠ Display format
2. **Metadata Preservation**: Keep source references, links, and automation data intact
3. **Centralized Transformation**: Single source of truth for code mappings
4. **Progressive Enhancement**: Transform at display time, not load time
5. **Backwards Compatibility**: Existing data loaders remain unchanged
6. **User Choice Tracking**: Store user selections separately from raw compendium data

### High-Level Architecture

```mermaid
graph TB
    A[5eTools Raw Data Files] --> B[Data Loaders]
    B --> C[In-Memory Cache<br/>Raw Format]
    C --> D[Character State Store<br/>Raw + User Choices]
    C --> E[Display Layer]
    E --> F[Transform Utilities]
    F --> G[React Components<br/>Human-Readable]
    D --> H[User Choice Resolver]
    H --> E
    
    style C fill:#e1f5ff
    style D fill:#fff4e1
    style F fill:#e8f5e9
    style G fill:#f3e5f5
```

**Key Layers**:
- **Data Layer**: Raw 5eTools data (unchanged)
- **Storage Layer**: Character state (raw data + resolved user choices)
- **Transform Layer**: Conversion utilities (stateless, pure functions)
- **Display Layer**: React components (transformed, human-readable)

---

## Transformation Layer Design

### When to Transform

**Option Analysis**:

| Approach | Pros | Cons | Decision |
|----------|------|------|----------|
| **Transform at Load Time** | Faster rendering, simpler components | Loses metadata, harder to sync, breaks automation | ❌ Rejected |
| **Transform at Display Time** | Preserves metadata, flexible rendering | Repeated transformations | ✅ **CHOSEN** |
| **Hybrid (Store Both)** | Best of both | Memory overhead, sync complexity | 🔶 Future optimization |

**Decision**: **Transform at display time** using centralized utilities.

**Rationale**:
- Preserves source references (`|phb`, `|mm`) for future linking
- Maintains compatibility with macros/automation that expect raw data
- Allows different display contexts (compendium browsing vs. character sheet)
- Simplifies data migration for existing characters

### Transform Location: [`src/utils/5etoolsTransformers.js`](src/utils/5etoolsTransformers.js)

Create a new utility module containing all transformation functions.

**Module Structure**:
```javascript
// Pure transformation functions (no side effects)
export const transformers = {
  proficiencies: { ... },
  equipment: { ... },
  languages: { ... },
  armor: { ... },
  weapons: { ... },
  spells: { ... },
  speeds: { ... },
  durations: { ... },
  references: { ... }
};

// Mapping tables (derived from D:\Coding\5etools\js\parser.js)
export const codeMappings = { ... };
```

### Nested Structure Handling

**Strategy**: Recursive descent with type detection

```javascript
// Pseudo-code pattern
function transformValue(value, context) {
  if (isPrimitive(value)) return transformPrimitive(value);
  if (isArray(value)) return value.map(v => transformValue(v, context));
  if (isObject(value)) return transformObject(value, context);
}
```

**Context Propagation**: Pass metadata down the transformation tree
- `source`: Current sourcebook (e.g., "PHB")
- `category`: Data type (e.g., "backgrounds", "races")
- `parent`: Parent object reference (for resolving relative refs)

---

## Utility Functions Specification

### Module: [`src/utils/5etoolsTransformers.js`](src/utils/5etoolsTransformers.js)

#### 1. Proficiency Transformers

##### `formatProficiencyObject(profObj)`

**Purpose**: Convert proficiency objects to human-readable arrays

**Input Examples**:
```javascript
{"insight": true, "religion": true}
{"anySkill": 2}
["athletics", "acrobatics"]
```

**Output**:
```javascript
["Insight", "Religion"]
"Choose 2 skills"
["Athletics", "Acrobatics"]
```

**Implementation**:
```javascript
/**
 * Transform proficiency object to display format
 * @param {Object|Array|string} profObj - Proficiency data
 * @returns {Object} { type: 'fixed'|'choice', values: Array<string>, metadata: Object }
 */
export function formatProficiencyObject(profObj) {
  if (!profObj) return null;
  
  // Handle array format (simple list)
  if (Array.isArray(profObj)) {
    return {
      type: 'fixed',
      values: profObj.map(capitalize),
      metadata: { raw: profObj }
    };
  }
  
  // Handle object format
  if (typeof profObj === 'object') {
    const fixed = [];
    const choices = [];
    
    for (const [key, value] of Object.entries(profObj)) {
      if (key === 'choose' || key.startsWith('any')) {
        // Handle choice-based proficiencies
        choices.push({
          category: key.replace('any', ''),
          count: value.count || value,
          from: value.from || null
        });
      } else if (value === true) {
        // Fixed proficiency
        fixed.push(capitalize(key));
      }
    }
    
    return {
      type: choices.length > 0 ? 'choice' : 'fixed',
      values: fixed,
      choices: choices,
      metadata: { raw: profObj }
    };
  }
  
  // Single string proficiency
  return {
    type: 'fixed',
    values: [capitalize(profObj)],
    metadata: { raw: profObj }
  };
}
```

---

##### `formatLanguageProficiency(langObj)`

**Purpose**: Handle complex language choice structures

**Input Examples**:
```javascript
{"anyStandard": 2}
{"common": true, "dwarvish": true}
{"choose": {"from": ["elvish", "giant"], "count": 1}}
```

**Output**:
```javascript
{
  type: 'choice',
  display: "Choose 2 standard languages",
  choices: { category: 'standard', count: 2 },
  metadata: { raw: {...} }
}
```

**Implementation**:
```javascript
export function formatLanguageProficiency(langObj) {
  if (!langObj) return null;
  
  const standardLanguages = ['Common', 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'];
  const exoticLanguages = ['Abyssal', 'Celestial', 'Draconic', 'Deep Speech', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon'];
  
  if (langObj.anyStandard) {
    return {
      type: 'choice',
      display: `Choose ${langObj.anyStandard} standard language${langObj.anyStandard > 1 ? 's' : ''}`,
      choices: { category: 'standard', count: langObj.anyStandard, options: standardLanguages },
      metadata: { raw: langObj }
    };
  }
  
  if (langObj.choose) {
    const from = langObj.choose.from?.map(capitalize) || [];
    const count = langObj.choose.count || 1;
    return {
      type: 'choice',
      display: `Choose ${count} from: ${from.join(', ')}`,
      choices: { count, options: from },
      metadata: { raw: langObj }
    };
  }
  
  // Fixed languages
  const fixed = Object.entries(langObj)
    .filter(([_, v]) => v === true)
    .map(([k, _]) => capitalize(k));
  
  return {
    type: 'fixed',
    display: fixed.join(', '),
    values: fixed,
    metadata: { raw: langObj }
  };
}
```

---

#### 2. Equipment Transformers

##### `formatEquipmentArray(equipArray, source)`

**Purpose**: Parse complex equipment structures with item references

**Input Examples**:
```javascript
["longsword", {"item": "shield|phb"}]
{"_": ["longsword|phb", "crossbow, light|phb"], "a": ["arrows (20)|phb"]}
```

**Output**:
```javascript
{
  type: 'fixed',
  items: [
    { name: "Longsword", source: null, link: null },
    { name: "Shield", source: "phb", link: "shield|phb" }
  ]
}
```

**Implementation**:
```javascript
/**
 * Parse equipment array and resolve item references
 * @param {Array|Object} equipArray - Equipment data
 * @param {string} source - Default source (e.g., "PHB")
 * @returns {Object} Parsed equipment with metadata
 */
export function formatEquipmentArray(equipArray, source = null) {
  if (!equipArray) return null;
  
  // Handle object format with _ key
  if (equipArray._ || equipArray.a || equipArray.b) {
    const defaultItems = equipArray._ || [];
    const choiceA = equipArray.a || null;
    const choiceB = equipArray.b || null;
    
    return {
      type: choiceA || choiceB ? 'choice' : 'fixed',
      default: defaultItems.map(item => parseEquipmentItem(item, source)),
      choices: [
        choiceA ? choiceA.map(item => parseEquipmentItem(item, source)) : null,
        choiceB ? choiceB.map(item => parseEquipmentItem(item, source)) : null
      ].filter(Boolean),
      metadata: { raw: equipArray }
    };
  }
  
  // Handle simple array
  if (Array.isArray(equipArray)) {
    return {
      type: 'fixed',
      items: equipArray.map(item => parseEquipmentItem(item, source)),
      metadata: { raw: equipArray }
    };
  }
  
  return null;
}

function parseEquipmentItem(item, defaultSource) {
  if (typeof item === 'string') {
    // Handle "item|source" format
    const [name, source] = item.split('|');
    return {
      name: capitalize(name),
      source: source || defaultSource,
      link: source ? `${name}|${source}` : null,
      metadata: { raw: item }
    };
  }
  
  if (item.item) {
    // Handle {item: "longsword|phb"} format
    return parseEquipmentItem(item.item, defaultSource);
  }
  
  // Handle complex item objects
  return {
    name: item.name || item._name || 'Unknown Item',
    source: item.source || defaultSource,
    link: item.name && item.source ? `${item.name}|${item.source}` : null,
    quantity: item.quantity || 1,
    metadata: { raw: item }
  };
}
```

---

#### 3. Code Expansion Functions

##### `expandArmorTypeCode(code)`

**Input**: `"LA"`, `"MA"`, `"HA"`  
**Output**: `"Light Armor"`, `"Medium Armor"`, `"Heavy Armor"`

```javascript
const ARMOR_TYPE_MAP = {
  'LA': 'Light Armor',
  'MA': 'Medium Armor',
  'HA': 'Heavy Armor',
  'S': 'Shield'
};

export function expandArmorTypeCode(code) {
  if (Array.isArray(code)) {
    return code.map(c => ARMOR_TYPE_MAP[c] || c);
  }
  return ARMOR_TYPE_MAP[code] || code;
}
```

---

##### `expandWeaponProperties(propArray)`

**Input**: `["F", "V", "2H"]`  
**Output**: `["Finesse", "Versatile", "Two-Handed"]`

```javascript
const WEAPON_PROPERTY_MAP = {
  'A': 'Ammunition',
  'F': 'Finesse',
  'H': 'Heavy',
  'L': 'Light',
  'LD': 'Loading',
  'R': 'Reach',
  'S': 'Special',
  'T': 'Thrown',
  'V': 'Versatile',
  '2H': 'Two-Handed'
};

export function expandWeaponProperties(propArray) {
  if (!propArray) return [];
  if (!Array.isArray(propArray)) return [WEAPON_PROPERTY_MAP[propArray] || propArray];
  return propArray.map(prop => WEAPON_PROPERTY_MAP[prop] || prop);
}
```

---

#### 4. Speed & Duration Transformers

##### `formatSpeedObject(speedObj)`

**Input**: `{"walk": 30, "fly": 60, "swim": 30}`  
**Output**: `"30 ft. walk, 60 ft. fly, 30 ft. swim"`

```javascript
export function formatSpeedObject(speedObj) {
  if (!speedObj) return null;
  if (typeof speedObj === 'number') return `${speedObj} ft.`;
  
  const speeds = [];
  const order = ['walk', 'fly', 'swim', 'climb', 'burrow'];
  
  for (const type of order) {
    if (speedObj[type]) {
      const value = typeof speedObj[type] === 'object' 
        ? speedObj[type].number || speedObj[type]
        : speedObj[type];
      const condition = speedObj[type].condition || null;
      
      speeds.push({
        type: type === 'walk' ? '' : type,
        value: `${value} ft.`,
        condition,
        display: condition 
          ? `${value} ft. ${type} (${condition})`
          : `${value} ft.${type !== 'walk' ? ' ' + type : ''}`
      });
    }
  }
  
  return {
    display: speeds.map(s => s.display).join(', '),
    values: speeds,
    metadata: { raw: speedObj }
  };
}
```

---

##### `formatDuration(durationObj)`

**Purpose**: Fix "undefined undefined" issues with spell/effect durations

**Input Examples**:
```javascript
{type: "timed", duration: {type: "minute", amount: 10}}
{type: "instant"}
{type: "timed", duration: {type: "hour", amount: 1}, concentration: true}
```

**Output**:
```javascript
"10 minutes"
"Instantaneous"
"Concentration, up to 1 hour"
```

**Implementation**:
```javascript
export function formatDuration(durationObj) {
  if (!durationObj) return 'Unknown duration';
  
  if (Array.isArray(durationObj)) {
    return durationObj.map(d => formatDuration(d)).join(' or ');
  }
  
  const { type, duration, concentration } = durationObj;
  
  if (type === 'instant') return 'Instantaneous';
  if (type === 'permanent') return duration?.ends?.length > 0 
    ? `Until ${duration.ends.join(' or ')}`
    : 'Permanent';
  if (type === 'special') return 'Special';
  
  if (type === 'timed' && duration) {
    const amount = duration.amount || 1;
    const unit = duration.type || 'round';
    const plural = amount > 1 ? 's' : '';
    const timeStr = `${amount} ${unit}${plural}`;
    
    return concentration 
      ? `Concentration, up to ${timeStr}`
      : timeStr;
  }
  
  return 'Unknown duration';
}
```

---

#### 5. Reference Resolution

##### `resolveItemReference(itemRef, source)`

**Purpose**: Parse "longsword|phb" format while preserving linking metadata

**Input**: `"longsword|phb"` or `{@item longsword|phb}`  
**Output**:
```javascript
{
  name: "Longsword",
  source: "phb",
  link: "longsword|phb",
  tag: "item"
}
```

**Implementation**:
```javascript
export function resolveItemReference(itemRef, defaultSource = null) {
  if (!itemRef) return null;
  
  // Handle {@tag name|source} format
  if (typeof itemRef === 'string' && itemRef.startsWith('{@')) {
    const match = itemRef.match(/\{@(\w+)\s+([^}]+)\}/);
    if (match) {
      const [_, tag, content] = match;
      const [name, source] = content.split('|');
      return {
        name: capitalize(name.trim()),
        source: source?.trim() || defaultSource,
        link: content,
        tag
      };
    }
  }
  
  // Handle "name|source" format
  if (typeof itemRef === 'string' && itemRef.includes('|')) {
    const [name, source] = itemRef.split('|');
    return {
      name: capitalize(name.trim()),
      source: source.trim(),
      link: itemRef,
      tag: null
    };
  }
  
  // Plain string
  return {
    name: capitalize(itemRef),
    source: defaultSource,
    link: null,
    tag: null
  };
}
```

---

#### 6. Spell School Transformer

##### `expandSpellSchool(code)`

**Input**: `"A"`, `"C"`, `"D"`  
**Output**: `"Abjuration"`, `"Conjuration"`, `"Divination"`

```javascript
const SPELL_SCHOOL_MAP = {
  'A': 'Abjuration',
  'C': 'Conjuration',
  'D': 'Divination',
  'E': 'Enchantment',
  'I': 'Illusion',
  'N': 'Necromancy',
  'T': 'Transmutation',
  'V': 'Evocation'
};

export function expandSpellSchool(code) {
  return SPELL_SCHOOL_MAP[code] || code;
}
```

---

### Helper Functions

```javascript
// Capitalize first letter of each word
function capitalize(str) {
  if (!str) return '';
  return str.split(/[\s-_]+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// Check if value is primitive
function isPrimitive(value) {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value);
}
```

---

## Data Storage Strategy

### Character State Structure

**Current Issue**: Character state at [`GameContext.jsx`](src/context/GameContext.jsx) stores mixed formats

**Proposed Structure**:

```javascript
// Character state in GameContext or CharactermancerContext
{
  step3_species: {
    // RAW compendium data (unchanged)
    species: { /* full race object from raceDataLoader */ },
    
    // USER CHOICES (resolved from raw data)
    resolvedChoices: {
      languages: ['Common', 'Elvish'],  // User selected from {"anyStandard": 2}
      traits: ['Darkvision'],
      abilityScoreChoices: { int: 1, cha: 1 }  // If race allows ASI choice
    },
    
    // METADATA
    metadata: {
      source: 'PHB',
      timestamp: '2025-11-09T20:00:00Z'
    }
  },
  
  step4_background: {
    background: { /* raw background object */ },
    resolvedChoices: {
      skills: ['Insight', 'Religion'],  // From {"choose": {"count": 2, "from": [...]}}
      tools: ['Calligrapher\'s Supplies'],
      languages: ['Giant']
    },
    metadata: { source: 'PHB' }
  },
  
  step5_class: {
    characterClass: { /* raw class object */ },
    resolvedChoices: {
      skills: ['Athletics', 'Intimidation'],
      equipment: {
        chosen: ['longsword', 'shield'],
        fromChoiceA: 'longsword',  // If class had equipment choices
        fromChoiceB: 'dungeoneer\'s pack'
      }
    },
    metadata: { source: 'PHB' }
  }
}
```

**Key Principles**:

1. **Raw Data Preservation**: Store full compendium objects in `species`, `background`, `characterClass` fields
2. **Separate User Choices**: Store resolved user selections in `resolvedChoices` sub-object
3. **Metadata Tracking**: Always include `source` for future linking, `timestamp` for auditing

**Benefits**:
- Can regenerate display from raw data
- Can export/import characters with full fidelity
- Can update display logic without data migration
- User choices are explicitly separated from compendium data

---

### Data Migration Strategy

**For existing characters** (already saved with raw 5eTools data):

1. **Detection**: Check if `resolvedChoices` field exists
2. **Migration Function**:

```javascript
// src/utils/characterMigration.js

export function migrateCharacterDataV2ToV3(characterData) {
  const migrated = { ...characterData };
  
  // Migrate step3_species
  if (migrated.step3_species && !migrated.step3_species.resolvedChoices) {
    migrated.step3_species.resolvedChoices = {
      languages: extractResolvedLanguages(migrated.step3_species.species),
      traits: [],
      abilityScoreChoices: {}
    };
  }
  
  // Migrate step4_background (similar pattern)
  // Migrate step5_class (similar pattern)
  
  migrated._version = 3;  // Update schema version
  return migrated;
}

function extractResolvedLanguages(raceObj) {
  // Best-effort extraction from raw data
  // May require user re-confirmation for ambiguous choices
  if (!raceObj.languageProficiencies) return [];
  
  const langProf = raceObj.languageProficiencies;
  const resolved = [];
  
  // Extract fixed languages
  for (const [lang, value] of Object.entries(langProf)) {
    if (value === true) resolved.push(capitalize(lang));
  }
  
  // For choices, we can't auto-resolve - mark for user review
  return resolved;
}
```

3. **User Confirmation**: When ambiguous (e.g., language choices), prompt user to re-confirm selections
4. **Versioning**: Add `_version` field to character data for future migrations

---

## Rendering Strategy

### React Component Approach

**Create reusable display components** for common patterns in [`src/components/Charactermancer/shared/`](src/components/Charactermancer/shared/)

#### 1. `<ProficiencyDisplay>` Component

**Location**: [`src/components/Charactermancer/shared/ProficiencyDisplay.jsx`](src/components/Charactermancer/shared/ProficiencyDisplay.jsx)

```javascript
import React from 'react';
import { formatProficiencyObject } from '../../../utils/5etoolsTransformers';

/**
 * Display proficiency data with support for choices
 * @param {Object|Array} proficiencies - Raw proficiency data
 * @param {Function} onChoiceSelect - Callback when user makes a choice
 * @param {Array} selectedChoices - Currently selected proficiencies
 */
export default function ProficiencyDisplay({ proficiencies, onChoiceSelect, selectedChoices = [] }) {
  const formatted = formatProficiencyObject(proficiencies);
  
  if (!formatted) return null;
  
  if (formatted.type === 'fixed') {
    return (
      <div className="proficiency-list">
        {formatted.values.map((prof, idx) => (
          <span key={idx} className="prof-item">{prof}</span>
        ))}
      </div>
    );
  }
  
  if (formatted.type === 'choice') {
    return (
      <div className="proficiency-choice">
        <div className="fixed-profs">
          {formatted.values.map((prof, idx) => (
            <span key={idx} className="prof-item">{prof}</span>
          ))}
        </div>
        {formatted.choices.map((choice, idx) => (
          <div key={idx} className="choice-section">
            <p>Choose {choice.count} from {choice.category} skills</p>
            {choice.from && (
              <div className="choice-options">
                {choice.from.map(option => (
                  <button
                    key={option}
                    className={selectedChoices.includes(option) ? 'selected' : ''}
                    onClick={() => onChoiceSelect(option)}
                    disabled={selectedChoices.length >= choice.count && !selectedChoices.includes(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }
  
  return null;
}
```

---

#### 2. `<EquipmentDisplay>` Component

**Location**: [`src/components/Charactermancer/shared/EquipmentDisplay.jsx`](src/components/Charactermancer/shared/EquipmentDisplay.jsx)

```javascript
import React from 'react';
import { formatEquipmentArray } from '../../../utils/5etoolsTransformers';

export default function EquipmentDisplay({ equipment, source, onItemClick }) {
  const formatted = formatEquipmentArray(equipment, source);
  
  if (!formatted) return null;
  
  const renderItem = (item) => (
    <li 
      key={item.link || item.name} 
      className={item.link ? 'linked-item' : 'item'}
      onClick={() => onItemClick && item.link && onItemClick(item)}
    >
      {item.name}
      {item.quantity > 1 && ` (${item.quantity})`}
      {item.source && <span className="source-badge">{item.source}</span>}
    </li>
  );
  
  return (
    <div className="equipment-display">
      {formatted.default && (
        <ul className="default-equipment">
          {formatted.default.map(renderItem)}
        </ul>
      )}
      {formatted.choices && formatted.choices.length > 0 && (
        <div className="equipment-choices">
          <p>Choose from:</p>
          {formatted.choices.map((choiceGroup, idx) => (
            <ul key={idx} className="choice-group">
              {choiceGroup.map(renderItem)}
            </ul>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

#### 3. `<LanguageDisplay>` Component

**Location**: [`src/components/Charactermancer/shared/LanguageDisplay.jsx`](src/components/Charactermancer/shared/LanguageDisplay.jsx)

```javascript
import React from 'react';
import { formatLanguageProficiency } from '../../../utils/5etoolsTransformers';

export default function LanguageDisplay({ languages, onLanguageSelect, selectedLanguages = [] }) {
  const formatted = formatLanguageProficiency(languages);
  
  if (!formatted) return null;
  
  if (formatted.type === 'fixed') {
    return <div className="language-list">{formatted.display}</div>;
  }
  
  if (formatted.type === 'choice') {
    return (
      <div className="language-choice">
        <p>{formatted.display}</p>
        {formatted.choices.options && (
          <div className="language-options">
            {formatted.choices.options.map(lang => (
              <button
                key={lang}
                className={selectedLanguages.includes(lang) ? 'selected' : ''}
                onClick={() => onLanguageSelect(lang)}
                disabled={selectedLanguages.length >= formatted.choices.count && !selectedLanguages.includes(lang)}
              >
                {lang}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  
  return null;
}
```

---

### Integration with [`5etoolsRenderer.jsx`](src/utils/5etoolsRenderer.jsx)

**Extend existing renderer** to handle new transform utilities:

```javascript
// In 5etoolsRenderer.jsx

import { resolveItemReference, formatSpeedObject, formatDuration } from './5etoolsTransformers';

// Extend parseInlineTags to use resolveItemReference
function parseInlineTags(text, context) {
  // Existing implementation...
  
  // Add resolution for item references
  return text.replace(/\{@item ([^}]+)\}/g, (match, content) => {
    const resolved = resolveItemReference(content, context.source);
    return `<span class="item-ref" data-link="${resolved.link}">${resolved.name}</span>`;
  });
}

// Add new entry type handlers
function renderEntryObject(entry, context, depth) {
  const { type } = entry;
  
  switch (type) {
    // Existing cases...
    
    case 'speed':
      const speedFormatted = formatSpeedObject(entry.entries);
      return <div className="speed-entry">{speedFormatted.display}</div>;
    
    case 'duration':
      const durationFormatted = formatDuration(entry);
      return <span className="duration">{durationFormatted}</span>;
    
    // ... other new cases
  }
}
```

---

### Replacing `JSON.stringify()` Fallbacks

**Strategy**: Systematic replacement across all 12 locations

**Pattern**:

```javascript
// BEFORE (BackgroundStep.jsx:308)
return <div className="prof-item">{skill.name || JSON.stringify(skill)}</div>;

// AFTER
import ProficiencyDisplay from '../shared/ProficiencyDisplay';

return <ProficiencyDisplay proficiencies={skill} onChoiceSelect={handleSkillChoice} />;
```

**Affected Files**:
1. [`BackgroundStep.jsx`](src/components/Charactermancer/steps/BackgroundStep.jsx) - 6 locations
2. [`RaceStep.jsx`](src/components/Charactermancer/steps/RaceStep.jsx) - 2 locations
3. [`ClassStep.jsx`](src/components/Charactermancer/steps/ClassStep.jsx) - 4 locations

---

## Backwards Compatibility

### Ensuring Existing Data Loaders Work

**Principle**: Data loaders remain **read-only** and **unchanged**

**Affected Loaders**:
- [`backgroundDataLoader.js`](src/utils/backgroundDataLoader.js)
- [`raceDataLoader.js`](src/utils/raceDataLoader.js)
- [`classDataLoader.js`](src/utils/classDataLoader.js)
- [`itemDataLoader.js`](src/utils/itemDataLoader.js)
- [`spellDataLoader.js`](src/utils/spellDataLoader.js)
- [`featDataLoader.js`](src/utils/featDataLoader.js)

**Guarantee**: All loaders return raw 5eTools data exactly as-is

**Transformation happens downstream** in display components, not in loaders

---

### Preventing Breaking Automation/Macros

**Risk**: Custom macros or automation scripts may depend on raw data structure

**Mitigation**:

1. **Always store raw data** in character state
2. **Transformations are display-only** (pure functions, no mutations)
3. **Metadata preservation**: All source references (`|phb`) intact
4. **API stability**: Data loader functions maintain same signatures

**Example Safe Pattern**:

```javascript
// Macro accessing character data - STILL WORKS
const race = character.step3_species.species;
if (race.speed && typeof race.speed === 'object' && race.speed.fly) {
  // Macro logic using raw speed object
}

// Display component - NEW
const speedDisplay = formatSpeedObject(race.speed);
return <div>{speedDisplay.display}</div>;
```

---

### Testing Strategy

**Unit Tests** for transformers:

```javascript
// tests/utils/5etoolsTransformers.test.js

describe('formatProficiencyObject', () => {
  it('converts object format to array', () => {
    const input = { insight: true, religion: true };
    const output = formatProficiencyObject(input);
    expect(output.values).toEqual(['Insight', 'Religion']);
  });
  
  it('handles choice format', () => {
    const input = { anySkill: 2 };
    const output = formatProficiencyObject(input);
    expect(output.type).toBe('choice');
    expect(output.choices[0].count).toBe(2);
  });
});
```

**Integration Tests** for components:

```javascript
// tests/components/ProficiencyDisplay.test.jsx

describe('<ProficiencyDisplay>', () => {
  it('renders fixed proficiencies', () => {
    const profs = { insight: true, religion: true };
    const { getByText } = render(<ProficiencyDisplay proficiencies={profs} />);
    expect(getByText('Insight')).toBeInTheDocument();
  });
});
```

**Regression Tests**:
- Load character with old format → verify displays correctly
- Save character → verify raw data unchanged
- Run existing macros → verify no errors

---

## Implementation Priority

### Phase 1: High Priority (Charactermancer - User-Facing)

**Target**: Fix broken display in character creation flow

**Timeline**: Sprint 1 (2 weeks)

**Tasks**:
1. Create [`5etoolsTransformers.js`](src/utils/5etoolsTransformers.js) with core functions:
   - `formatProficiencyObject()`
   - `formatLanguageProficiency()`
   - `formatEquipmentArray()`
   - `expandArmorTypeCode()`
   - `expandWeaponProperties()`

2. Create shared components:
   - `<ProficiencyDisplay>`
   - `<LanguageDisplay>`
   - `<EquipmentDisplay>`

3. Replace `JSON.stringify()` in:
   - [`BackgroundStep.jsx`](src/components/Charactermancer/steps/BackgroundStep.jsx) (all 6 locations)
   - [`RaceStep.jsx`](src/components/Charactermancer/steps/RaceStep.jsx) (2 locations)
   - [`ClassStep.jsx`](src/components/Charactermancer/steps/ClassStep.jsx) (4 locations)

4. Update character state structure:
   - Add `resolvedChoices` fields
   - Implement migration function

**Success Criteria**:
- No `JSON.stringify()` output visible to users in Charactermancer
- Language choices display "Choose 2 standard languages" instead of `{"anyStandard":2}`
- Skill proficiencies show proper names instead of raw objects

---

### Phase 2: Medium Priority (Compendium Browsing)

**Target**: Improve compendium item display

**Timeline**: Sprint 2 (2 weeks)

**Tasks**:
1. Add remaining transformers:
   - `formatSpeedObject()`
   - `formatDuration()`
   - `expandSpellSchool()`
   - `resolveItemReference()`

2. Extend [`5etoolsRenderer.jsx`](src/utils/5etoolsRenderer.jsx):
   - Integrate item reference resolution
   - Add speed/duration rendering

3. Update compendium display components:
   - Spell descriptions (duration, school)
   - Race traits (speed)
   - Item properties (weapon properties, armor types)

**Success Criteria**:
- Spell durations display "Concentration, up to 10 minutes" instead of complex objects
- Race speeds show "30 ft. walk, 60 ft. fly" instead of raw objects
- Weapon properties show "Finesse, Versatile" instead of "F, V"

---

### Phase 3: Low Priority (Advanced Features)

**Target**: Polish and optimization

**Timeline**: Sprint 3 (1 week)

**Tasks**:
1. Performance optimization:
   - Memoize transformation results
   - Add caching layer for repeated transformations

2. Enhanced linking:
   - Implement clickable item references
   - Add tooltip previews for linked items

3. Accessibility:
   - Add ARIA labels to choice components
   - Keyboard navigation for selections

**Success Criteria**:
- Transformation performance < 10ms per item
- Item references are clickable with working tooltips
- All interactive elements keyboard-accessible

---

## Source Linking Preservation

### Why Source References Matter

**Use Cases**:
1. **Future Sourcebook Linking**: Generate "See PHB p.123" references
2. **Tooltip Generation**: Show preview on hover (e.g., "Longsword (PHB)")
3. **Data Validation**: Verify data integrity across sources
4. **Licensing Compliance**: Track content origin for legal purposes

**Format**: All 5eTools data uses `|source` pattern:
- `longsword|phb` → Longsword from Player's Handbook
- `fireball|phb` → Fireball spell from PHB
- `elf|phb` → Elf race from PHB

---

### Preservation Strategy

**Metadata Object Pattern**: Always return transformed data with original metadata

```javascript
// Example from formatSpeedObject
return {
  display: "30 ft. walk, 60 ft. fly",  // Human-readable
  values: [
    { type: 'walk', value: '30 ft.' },
    { type: 'fly', value: '60 ft.' }
  ],
  metadata: {
    raw: { walk: 30, fly: 60 },  // PRESERVED
    source: 'MM'  // PRESERVED
  }
};
```

**Component Usage**:

```javascript
// Display component uses .display
<div className="speed">{speedData.display}</div>

// Tooltip uses .metadata
<Tooltip content={`Speed from ${speedData.metadata.source}`}>
  {speedData.display}
</Tooltip>

// Automation uses .metadata.raw
if (speedData.metadata.raw.fly > 30) {
  // Grant flying advantage
}
```

---

### Linking Implementation (Future Phase)

**Proposed**: Clickable references that open compendium modals

```javascript
// Enhanced EquipmentDisplay with linking
const renderItem = (item) => (
  <li 
    className={item.link ? 'clickable-item' : 'item'}
    onClick={() => {
      if (item.link) {
        const [itemName, source] = item.link.split('|');
        openCompendiumModal('items', itemName, source);
      }
    }}
  >
    {item.name}
    {item.source && (
      <Tooltip content={`From ${SOURCE_NAME_MAP[item.source]}`}>
        <span className="source-badge">{item.source}</span>
      </Tooltip>
    )}
  </li>
);
```

---

## Migration Path

### Step-by-Step Implementation

#### Step 1: Create Transformer Utilities (Week 1, Day 1-3)

**File**: [`src/utils/5etoolsTransformers.js`](src/utils/5etoolsTransformers.js)

1. Create file with code mappings (from `D:\Coding\5etools\js\parser.js`)
2. Implement Phase 1 functions (proficiencies, languages, equipment, armor, weapons)
3. Write unit tests for each function
4. Document with JSDoc comments

**Deliverable**: Working utility module with 100% test coverage

---

#### Step 2: Create Display Components (Week 1, Day 4-5)

**Directory**: [`src/components/Charactermancer/shared/`](src/components/Charactermancer/shared/)

1. `<ProficiencyDisplay>` with choice handling
2. `<LanguageDisplay>` with choice handling
3. `<EquipmentDisplay>` with item linking
4. Shared styles in [`shared/DisplayComponents.css`](src/components/Charactermancer/shared/DisplayComponents.css)

**Deliverable**: Reusable React components

---

#### Step 3: Update Charactermancer Steps (Week 2, Day 1-3)

**Files**:
- [`BackgroundStep.jsx`](src/components/Charactermancer/steps/BackgroundStep.jsx)
- [`RaceStep.jsx`](src/components/Charactermancer/steps/RaceStep.jsx)
- [`ClassStep.jsx`](src/components/Charactermancer/steps/ClassStep.jsx)

**Process**:
1. Import new display components
2. Replace each `JSON.stringify()` with appropriate component
3. Add `onChoiceSelect` handlers for user interactions
4. Update state management to store `resolvedChoices`

**Example Diff** for [`BackgroundStep.jsx:308`](src/components/Charactermancer/steps/BackgroundStep.jsx:308):

```diff
- return <div className="prof-item">{skill.name || JSON.stringify(skill)}</div>;
+ return <ProficiencyDisplay proficiencies={skill} onChoiceSelect={handleSkillChoice} selectedChoices={selectedSkills} />;
```

**Deliverable**: Charactermancer with human-readable display

---

#### Step 4: Character State Updates (Week 2, Day 4-5)

**Files**:
- [`GameContext.jsx`](src/context/GameContext.jsx) or [`CharactermancerContext.jsx`](src/components/Charactermancer/CharactermancerContext.jsx)
- [`characterStorage.js`](src/utils/characterStorage.js) (new file for migration)

**Tasks**:
1. Add `resolvedChoices` to character state schema
2. Create migration function `migrateCharacterDataV2ToV3()`
3. Update save/load to handle new format
4. Add version field (`_version: 3`)

**Deliverable**: Updated character storage with backwards compatibility

---

#### Step 5: Testing & Validation (Week 2, End)

**Test Scenarios**:
1. Create new character → verify all display human-readable
2. Load old character → verify migration works
3. Save/load character → verify data integrity
4. Run existing macros → verify no breakage

**Deliverable**: Regression test suite

---

## Code Examples

### Example 1: Full Transformation Flow

```javascript
// 1. Data loader returns raw data (UNCHANGED)
// backgroundDataLoader.js
const background = await loadBackgroundsBySource('PHB');
// { 
//   name: "Acolyte",
//   skillProficiencies: {"insight": true, "religion": true},
//   languageProficiencies: {"anyStandard": 2},
//   ...
// }

// 2. Component transforms for display
// BackgroundStep.jsx
import { formatProficiencyObject, formatLanguageProficiency } from '../../../utils/5etoolsTransformers';
import ProficiencyDisplay from '../shared/ProficiencyDisplay';
import LanguageDisplay from '../shared/LanguageDisplay';

function BackgroundStep() {
  const [background, setBackground] = useState(null);
  const [selectedLanguages, setSelectedLanguages] = useState([]);
  
  return (
    <div>
      <h3>Skills</h3>
      <ProficiencyDisplay proficiencies={background.skillProficiencies} />
      
      <h3>Languages</h3>
      <LanguageDisplay 
        languages={background.languageProficiencies}
        onLanguageSelect={(lang) => {
          if (selectedLanguages.includes(lang)) {
            setSelectedLanguages(selectedLanguages.filter(l => l !== lang));
          } else {
            setSelectedLanguages([...selectedLanguages, lang]);
          }
        }}
        selectedLanguages={selectedLanguages}
      />
    </div>
  );
}

// 3. State stores raw + resolved
// CharactermancerContext.jsx
{
  step4_background: {
    background: { /* raw background object */ },
    resolvedChoices: {
      skills: ['Insight', 'Religion'],
      languages: ['Elvish', 'Giant']  // User selected these 2
    },
    metadata: { source: 'PHB' }
  }
}
```

---

### Example 2: Equipment with Item Linking

```javascript
// Raw equipment data
const equipment = {
  "_": ["longsword|phb", "shield|phb"],
  "a": ["crossbow, light|phb", "arrows (20)|phb"],
  "b": ["handaxe (2)|phb"]
};

// Transform
import { formatEquipmentArray } from '../../../utils/5etoolsTransformers';
const formatted = formatEquipmentArray(equipment, 'PHB');

// Result:
{
  type: 'choice',
  default: [
    { name: 'Longsword', source: 'phb', link: 'longsword|phb' },
    { name: 'Shield', source: 'phb', link: 'shield|phb' }
  ],
  choices: [
    [
      { name: 'Crossbow, Light', source: 'phb', link: 'crossbow, light|phb' },
      { name: 'Arrows (20)', source: 'phb', link: 'arrows (20)|phb', quantity: 20 }
    ],
    [
      { name: 'Handaxe (2)', source: 'phb', link: 'handaxe (2)|phb', quantity: 2 }
    ]
  ],
  metadata: { raw: equipment }
}

// Display
<EquipmentDisplay 
  equipment={equipment}
  source="PHB"
  onItemClick={(item) => openCompendiumModal(item)}
/>
```

---

### Example 3: Speed Display with Conditions

```javascript
// Raw speed data
const speed = {
  walk: 30,
  fly: { number: 60, condition: "while not wearing heavy armor" }
};

// Transform
import { formatSpeedObject } from '../../../utils/5etoolsTransformers';
const formatted = formatSpeedObject(speed);

// Result:
{
  display: "30 ft., 60 ft. fly (while not wearing heavy armor)",
  values: [
    { type: '', value: '30 ft.', condition: null, display: '30 ft.' },
    { type: 'fly', value: '60 ft.', condition: 'while not wearing heavy armor', display: '60 ft. fly (while not wearing heavy armor)' }
  ],
  metadata: { raw: speed }
}

// Display
<div className="speed-display">
  <span className="speed-value">{formatted.display}</span>
  {formatted.values.some(v => v.condition) && (
    <Tooltip content="Conditional movement speeds apply">
      <InfoIcon />
    </Tooltip>
  )}
</div>
```

---

## Summary & Next Steps

### Architecture Benefits

✅ **Separation of Concerns**: Display logic separate from data storage  
✅ **Metadata Preservation**: All source references intact for future features  
✅ **User Choice Tracking**: Explicit `resolvedChoices` for user selections  
✅ **Backwards Compatibility**: Existing loaders and automation unchanged  
✅ **Centralized Logic**: Single source of truth for transformations  
✅ **Testability**: Pure functions enable comprehensive unit testing  
✅ **Extensibility**: Easy to add new transformers as needed  

---

### Implementation Checklist

**Phase 1 (Sprint 1)**:
- [ ] Create [`src/utils/5etoolsTransformers.js`](src/utils/5etoolsTransformers.js)
- [ ] Implement core transformers (proficiencies, languages, equipment, armor, weapons)
- [ ] Create shared components (`<ProficiencyDisplay>`, `<LanguageDisplay>`, `<EquipmentDisplay>`)
- [ ] Replace `JSON.stringify()` in [`BackgroundStep.jsx`](src/components/Charactermancer/steps/BackgroundStep.jsx)
- [ ] Replace `JSON.stringify()` in [`RaceStep.jsx`](src/components/Charactermancer/steps/RaceStep.jsx)
- [ ] Replace `JSON.stringify()` in [`ClassStep.jsx`](src/components/Charactermancer/steps/ClassStep.jsx)
- [ ] Add `resolvedChoices` to character state
- [ ] Write unit tests for transformers
- [ ] Regression testing

**Phase 2 (Sprint 2)**:
- [ ] Add speed/duration transformers
- [ ] Add spell school transformer
- [ ] Extend [`5etoolsRenderer.jsx`](src/utils/5etoolsRenderer.jsx)
- [ ] Update compendium display
- [ ] Integration tests

**Phase 3 (Sprint 3)**:
- [ ] Performance optimization
- [ ] Enhanced linking (clickable items)
- [ ] Accessibility improvements
- [ ] Documentation updates

---

### Success Metrics

**Quantitative**:
- 0 instances of `JSON.stringify()` visible to users
- 100% test coverage for transformers
- < 10ms transformation time per item
- 0 regressions in existing functionality

**Qualitative**:
- Users see "Choose 2 standard languages" instead of `{"anyStandard":2}`
- Proficiencies display as "Insight, Religion" instead of raw objects
- Equipment lists are readable with proper names
- Weapon properties show "Finesse, Versatile" instead of "F, V"

---

### Risk Mitigation

| Risk | Mitigation | Contingency |
|------|-----------|-------------|
| **Breaking existing macros** | Keep raw data in state, transform display-only | Provide raw data accessors for scripts |
| **Data migration failures** | Extensive testing, version field, rollback capability | Manual migration tool, user re-confirmation |
| **Performance degradation** | Memoization, caching, lazy transformation | Optimize hot paths, profile before/after |
| **Incomplete transformation coverage** | Comprehensive code mapping from 5eTools parser | Graceful fallback to `JSON.stringify()` with warning |

---

## References

- **5eTools Parser**: `D:\Coding\5etools\js\parser.js` (code mappings reference)
- **Existing Renderer**: [`src/utils/5etoolsRenderer.jsx`](src/utils/5etoolsRenderer.jsx) (tag parsing)
- **Data Loaders**: [`src/utils/backgroundDataLoader.js`](src/utils/backgroundDataLoader.js), [`raceDataLoader.js`](src/utils/raceDataLoader.js), [`classDataLoader.js`](src/utils/classDataLoader.js), etc.
- **Display Locations**: [`BackgroundStep.jsx`](src/components/Charactermancer/steps/BackgroundStep.jsx), [`RaceStep.jsx`](src/components/Charactermancer/steps/RaceStep.jsx), [`ClassStep.jsx`](src/components/Charactermancer/steps/ClassStep.jsx)
- **Character State**: [`GameContext.jsx`](src/context/GameContext.jsx), [`CharactermancerContext.jsx`](src/components/Charactermancer/CharactermancerContext.jsx)

---

**Document Version**: 1.0  
**Last Updated**: 2025-11-09  
**Author**: Roo (Architect Mode)  
**Status**: Ready for Code Implementation