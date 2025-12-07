# Compendium Data Transformation Implementation Plan

**Version:** 1.0  
**Date:** 2025-11-09  
**Status:** Ready for Review  

---

## Executive Summary

This document provides a detailed, step-by-step implementation plan for deploying the compendium data transformation architecture defined in [`COMPENDIUM_DATA_TRANSFORMATION_ARCHITECTURE.md`](./COMPENDIUM_DATA_TRANSFORMATION_ARCHITECTURE.md). The plan prioritizes **zero breaking changes**, maintains complete backwards compatibility, and ensures all existing functionality (macros, automation, syncing, source linking) continues to work.

**Key Principle:** Transform data at display time only. Storage layer remains unchanged to preserve all existing integrations.

---

## Table of Contents

1. [Risk Analysis](#1-risk-analysis)
2. [Safety Measures](#2-safety-measures)
3. [Incremental Implementation Strategy](#3-incremental-implementation-strategy)
4. [Data Migration Strategy](#4-data-migration-strategy)
5. [Automation/Macro Preservation](#5-automationmacro-preservation)
6. [Source Linking Preservation](#6-source-linking-preservation)
7. [Code Review Checkpoints](#7-code-review-checkpoints)
8. [File-by-File Implementation Plan](#8-file-by-file-implementation-plan)
9. [Testing Protocol](#9-testing-protocol)
10. [Success Criteria](#10-success-criteria)
11. [Rollback Procedures](#11-rollback-procedures)

---

## 1. Risk Analysis

### 1.1 Critical Risk Areas

#### **High Risk: Character Data Structure Changes**
- **Risk:** Modifying stored character data breaks existing saves
- **Impact:** Players lose characters, saves become corrupted
- **Mitigation:** Never modify storage format, only add optional fields
- **Affected Files:**
  - [`src/utils/characterStorage.js`](../src/utils/characterStorage.js)
  - [`src/models/PlayerCharacter.js`](../src/models/PlayerCharacter.js)

#### **Medium Risk: Data Loader Modifications**
- **Risk:** Changing loader return structures breaks components expecting raw 5eTools data
- **Impact:** Charactermancer, compendium displays fail
- **Mitigation:** Loaders continue returning raw data, transformers are separate
- **Affected Files:**
  - [`src/utils/raceDataLoader.js`](../src/utils/raceDataLoader.js)
  - [`src/utils/classDataLoader.js`](../src/utils/classDataLoader.js)
  - [`src/utils/backgroundDataLoader.js`](../src/utils/backgroundDataLoader.js)
  - [`src/utils/featDataLoader.js`](../src/utils/featDataLoader.js)
  - [`src/utils/itemDataLoader.js`](../src/utils/itemDataLoader.js)
  - [`src/utils/spellDataLoader.js`](../src/utils/spellDataLoader.js)

#### **Medium Risk: Context State Changes**
- **Risk:** Modifying GameContext state structure breaks components
- **Impact:** Character management, sync features fail
- **Mitigation:** Add new fields only, never remove existing ones
- **Affected Files:**
  - [`src/context/GameContext.jsx`](../src/context/GameContext.jsx)

#### **Low Risk: Display Component Updates**
- **Risk:** Rendering changes only affect UI, not data
- **Impact:** Visual bugs, but no data corruption
- **Mitigation:** Easy to rollback UI changes
- **Affected Files:** All `*View.jsx`, `*Step.jsx`, `*Tab.jsx` components

### 1.2 Dependency Analysis

#### **Systems Depending on Current Data Structure**

1. **Character Storage System**
   - Location: [`src/utils/characterStorage.js`](../src/utils/characterStorage.js)
   - Dependencies: localStorage API, JSON serialization
   - Constraint: Must maintain exact storage format

2. **Character Import/Export**
   - Location: [`src/utils/characterImport.js`](../src/utils/characterImport.js), [`src/utils/characterExport.js`](../src/utils/characterExport.js)
   - Dependencies: Character data structure
   - Constraint: Must export raw 5eTools data for compatibility

3. **5eTools Renderer Integration**
   - Location: [`src/utils/5etoolsRenderer.jsx`](../src/utils/5etoolsRenderer.jsx)
   - Dependencies: Raw 5eTools entry format
   - Constraint: Expects `{name, source, entries[], ...}` structure

4. **Game Context State**
   - Location: [`src/context/GameContext.jsx`](../src/context/GameContext.jsx)
   - Dependencies: Character array, sync mechanisms
   - Constraint: State structure used across entire app

5. **Compendium Browsers**
   - Location: [`src/components/RightSidePanel/compendium/`](../src/components/RightSidePanel/compendium/)
   - Dependencies: Raw compendium data
   - Constraint: Filter/search logic may depend on raw field names

### 1.3 Unknown Dependencies Discovery

**Before Phase 1 implementation:**

1. **Global Search for Data Access Patterns**
   ```
   Search patterns:
   - character.race
   - character.class
   - character.background
   - .speed
   - .size
   - .ability
   - .skill
   - .source
   ```

2. **Test All User Flows**
   - Character creation → save → load
   - Character import from file
   - Character export to file
   - Cross-tab sync (if applicable)
   - Any automation/macro triggers

3. **Code Analysis Tools**
   - Run linter to check for type errors
   - Search for all `JSON.stringify()` calls
   - Search for all direct property access patterns

---

## 2. Safety Measures

### 2.1 Version Control Strategy

```
main (protected)
  ↓
feature/compendium-transformation (implementation branch)
  ↓
feature/phase-1-transformers (Phase 1)
feature/phase-2-components (Phase 2)
feature/phase-3-charactermancer (Phase 3)
etc.
```

**Rules:**
- Each phase gets its own feature branch
- Merge to `feature/compendium-transformation` only after testing
- Merge to `main` only after full integration testing
- Tag each phase completion: `v1.1.0-phase1`, `v1.1.0-phase2`, etc.

### 2.2 Backup Strategy

**Before ANY implementation:**

1. **Create Full Backup**
   - Export all test characters
   - Screenshot current UI behavior
   - Document current data structures
   - Save copy of entire codebase

2. **Create Restoration Script**
   ```javascript
   // scripts/restore-backup.js
   // Script to restore from backup if catastrophic failure
   ```

### 2.3 Feature Flags

**Implement feature toggles for gradual rollout:**

```javascript
// src/config/features.js
export const FEATURE_FLAGS = {
  USE_TRANSFORMED_DISPLAY: false, // Toggle transformation system
  TRANSFORM_RACE_DISPLAY: false,
  TRANSFORM_CLASS_DISPLAY: false,
  TRANSFORM_BACKGROUND_DISPLAY: false,
  TRANSFORM_FEAT_DISPLAY: false,
  TRANSFORM_ITEM_DISPLAY: false,
  TRANSFORM_SPELL_DISPLAY: false,
};
```

**Benefit:** Can enable/disable transformations per data type without code changes.

### 2.4 Validation System

**Create validation utilities to ensure data integrity:**

```javascript
// src/utils/dataValidation.js

/**
 * Validates that character data structure hasn't been corrupted
 */
export function validateCharacterData(character) {
  const required = ['name', 'race', 'class', 'background'];
  const missing = required.filter(field => !character[field]);
  
  if (missing.length > 0) {
    console.error('Character data validation failed:', missing);
    return false;
  }
  
  // Verify raw data still accessible
  if (character.race && typeof character.race !== 'object') {
    console.error('Race data corrupted - not an object');
    return false;
  }
  
  return true;
}

/**
 * Validates that source references are preserved
 */
export function validateSourceReferences(data) {
  if (!data.source) {
    console.warn('Missing source reference:', data.name);
    return false;
  }
  return true;
}
```

### 2.5 Testing Safety Net

**Three-tier testing approach:**

1. **Unit Tests** (Low risk - isolated functions)
   - Test transformers in isolation
   - Mock data, no side effects
   - Fast, reliable

2. **Integration Tests** (Medium risk - component interactions)
   - Test components with transformed data
   - Verify UI renders correctly
   - Check event handlers still work

3. **Manual Regression Testing** (High confidence)
   - Full user journey testing
   - Character creation → save → load → export
   - Visual verification against screenshots

### 2.6 Rollback Triggers

**Immediate rollback if:**
- Any existing character fails to load
- Character export produces invalid data
- Import of previously exported character fails
- Any console errors related to data access
- Source references lost
- Performance degradation > 20%

---

## 3. Incremental Implementation Strategy

### Phase 0: Foundation & Preparation (Zero Risk)

**Goal:** Set up infrastructure without touching production code

**Tasks:**

1. **Create Validation System** ✓
   - File: [`src/utils/dataValidation.js`](../src/utils/dataValidation.js) (NEW)
   - Add validation functions
   - No integration yet - just pure functions
   
2. **Create Feature Flags System** ✓
   - File: [`src/config/features.js`](../src/config/features.js) (NEW)
   - All flags set to `false`
   - No code using flags yet

3. **Set Up Testing Infrastructure** ✓
   - Create test data fixtures
   - Export test characters
   - Document current behavior

4. **Document Current State** ✓
   - Map all `JSON.stringify()` locations
   - Screenshot all affected UIs
   - List all character data access patterns

**Success Criteria:**
- All new files created
- No existing files modified
- App behavior unchanged
- All tests pass

**Risk Level:** ⬜ NONE (No production code touched)

---

### Phase 1: Core Transformer Utilities (Zero Risk)

**Goal:** Create transformation functions without using them anywhere

**Duration:** 1-2 days  
**Risk Level:** ⬜ NONE (isolated utilities)

#### 1.1 Create Transformer Utilities

**File:** [`src/utils/compendiumTransformers.js`](../src/utils/compendiumTransformers.js) (ENHANCE existing file)

**Implementation:**

Complete all transformer functions from the architecture document:
- `transformSpeed(speed)` - Speed objects to readable strings
- `transformSize(sizeCode)` - Size codes ("M") to full names ("Medium")
- `transformAbilityScores(abilities)` - Ability objects to bonus arrays
- `transformSkills(skills)` - Skill objects to readable arrays
- `transformSource(source)` - Source codes to full book names
- `formatProficiencyObject(profObj)` - Proficiency transformations
- `formatLanguageProficiency(langObj)` - Language choice handling
- `formatEquipmentArray(equipArray, source)` - Equipment parsing
- `expandArmorTypeCode(code)` - Armor type codes
- `expandWeaponProperties(propArray)` - Weapon property codes
- `formatSpeedObject(speedObj)` - Complex speed formatting
- `formatDuration(durationObj)` - Spell duration formatting
- `resolveItemReference(itemRef, source)` - Item reference parsing
- `expandSpellSchool(code)` - Spell school codes

#### 1.2 Create Display Components (Still Zero Risk)

**File:** [`src/components/Charactermancer/shared/DisplayComponents.jsx`](../src/components/Charactermancer/shared/DisplayComponents.jsx) (NEW)

**Purpose:** Reusable UI components that use transformers

```javascript
import React from 'react';
import { transformSpeed, transformSize, transformAbilityScores } from '../../../utils/compendiumTransformers';

/**
 * Displays formatted speed value
 */
export function SpeedDisplay({ speed }) {
  return <span>{transformSpeed(speed)}</span>;
}

/**
 * Displays formatted size value
 */
export function SizeDisplay({ size }) {
  return <span>{transformSize(size)}</span>;
}

/**
 * Displays ability score bonuses
 */
export function AbilityScoreDisplay({ abilities }) {
  const bonuses = transformAbilityScores(abilities);
  
  if (bonuses.length === 0) return <span>None</span>;
  
  return (
    <div className="ability-bonuses">
      {bonuses.map(({ ability, bonus }) => (
        <span key={ability} className="ability-bonus">
          {ability} +{bonus}
        </span>
      ))}
    </div>
  );
}

// More display components...
```

#### 1.3 Add Unit Tests

**File:** [`src/utils/__tests__/compendiumTransformers.test.js`](../src/utils/__tests__/compendiumTransformers.test.js) (NEW)

Create comprehensive tests for all transformer functions.

**Success Criteria:**
- ✅ All transformer functions created
- ✅ All display components created
- ✅ All unit tests passing
- ✅ Zero impact on existing app (nothing uses these yet)
- ✅ Code review approved

**Rollback:** Delete new files if any issues arise (no production code affected)

---

### Phase 2: Character State Enhancement (Low Risk)

**Goal:** Add `resolvedChoices` to character state without breaking existing code

**Duration:** 1 day  
**Risk Level:** 🟨 LOW (additive only)

#### 2.1 Extend Character Model

**File:** [`src/models/PlayerCharacter.js`](../src/models/PlayerCharacter.js)

**Implementation:**

```javascript
// ADDITIVE ONLY - never remove existing properties

class PlayerCharacter {
  constructor(data) {
    // ... existing properties remain unchanged ...
    
    // NEW: Add optional resolved choices field
    // This is OPTIONAL - old characters won't have it
    this.resolvedChoices = data.resolvedChoices || null;
  }
  
  // ... existing methods unchanged ...
  
  // NEW: Helper method to get resolved data
  getResolvedRace() {
    return this.resolvedChoices?.race || this.race;
  }
  
  getResolvedClass() {
    return this.resolvedChoices?.class || this.class;
  }
  
  // etc.
}
```

**Safety Measures:**
- Default to `null` if not present (backwards compatible)
- Never require `resolvedChoices` in any logic
- Old characters continue working without it

#### 2.2 Update Character Storage (CRITICAL - High Care)

**File:** [`src/utils/characterStorage.js`](../src/utils/characterStorage.js)

**Implementation Strategy:**

```javascript
// When SAVING character:
export function saveCharacter(character) {
  // Storage format NEVER changes - always save raw data
  const storageData = {
    ...character,
    // resolvedChoices is optional - only save if present
    resolvedChoices: character.resolvedChoices || undefined
  };
  
  // Validate before saving
  if (!validateCharacterData(storageData)) {
    throw new Error('Character data validation failed - aborting save');
  }
  
  // Existing save logic...
}

// When LOADING character:
export function loadCharacter(id) {
  const data = // ... existing load logic ...
  
  // Validate loaded data
  if (!validateCharacterData(data)) {
    console.error('Loaded character failed validation:', id);
    // Return data anyway - don't break existing characters
  }
  
  // Return as-is - works with or without resolvedChoices
  return data;
}
```

**Testing Requirements:**
1. Load old character without `resolvedChoices` → should work
2. Save character with `resolvedChoices` → should persist
3. Load character with `resolvedChoices` → should load correctly
4. Export/import character → should preserve all data

**Success Criteria:**
- ✅ Old characters load without errors
- ✅ New field saves and loads correctly
- ✅ Export/import still works
- ✅ No console errors
- ✅ All validation passes

**Rollback:** Remove `resolvedChoices` logic, return to previous version

---

### Phase 3: Charactermancer Integration (Medium Risk)

**Goal:** Update character creation to build `resolvedChoices` while preserving raw data

**Duration:** 3-4 days  
**Risk Level:** 🟧 MEDIUM (changes user-facing workflow)

**Strategy:** Update one step at a time, test after each

#### 3.1 Race Step Update

**File:** [`src/components/Charactermancer/steps/RaceStep.jsx`](../src/components/Charactermancer/steps/RaceStep.jsx)

**Implementation Pattern:**

```javascript
// KEEP existing code - add alongside it
const raceDetails = {
  ...selectedRace,
  subrace: selectedSubrace || null,
  source: selectedRace.source,
  page: selectedRace.page
};

// NEW: Build resolved choices separately
const resolvedRace = {
  name: selectedRace.name,
  subrace: selectedSubrace?.name || null,
  fullName: selectedSubrace 
    ? `${selectedSubrace.name} ${selectedRace.name}`
    : selectedRace.name,
  size: transformSize(selectedRace.size),
  speed: transformSpeed(selectedRace.speed),
  abilityScores: transformAbilityScores(selectedRace.ability),
  traits: selectedRace.entries?.map(e => e.name || 'Unnamed Trait') || [],
  source: {
    code: selectedRace.source,
    name: transformSource(selectedRace.source),
    page: selectedRace.page
  },
  // Keep raw data accessible for macros/automation
  _raw: selectedRace
};

// Update character with BOTH raw and resolved
updateCharacter({
  race: raceDetails, // Raw data (UNCHANGED - preserves macros)
  resolvedChoices: {
    ...character.resolvedChoices,
    race: resolvedRace // Resolved data (NEW - for display)
  }
});
```

**UI Update (use display components):**

```javascript
// BEFORE:
<div className="stat-item">
  <strong>Size:</strong> {selectedRace.size || 'N/A'}
</div>

// AFTER:
<div className="stat-item">
  <strong>Size:</strong> <SizeDisplay size={selectedRace.size} />
</div>

// BEFORE:
<div className="stat-item">
  <strong>Speed:</strong> {JSON.stringify(selectedRace.speed)}
</div>

// AFTER:
<div className="stat-item">
  <strong>Speed:</strong> <SpeedDisplay speed={selectedRace.speed} />
</div>
```

**Testing After This Step:**
1. Create new character, select race
2. Verify UI shows transformed data (not JSON)
3. Save character
4. Load character
5. Verify `character.race` still has raw data
6. Verify `character.resolvedChoices.race` has transformed data
7. Export character → verify raw data preserved

**Rollback Point:** If issues, revert this file only

#### 3.2 Class Step Update

**File:** [`src/components/Charactermancer/steps/ClassStep.jsx`](../src/components/Charactermancer/steps/ClassStep.jsx)

Same pattern as race step:
- Keep raw data in `character.class`
- Add resolved data in `character.resolvedChoices.class`
- Update UI to use display components
- Test thoroughly before moving on

#### 3.3 Background Step Update

**File:** [`src/components/Charactermancer/steps/BackgroundStep.jsx`](../src/components/Charactermancer/steps/BackgroundStep.jsx)

Same pattern as previous steps

#### 3.4 Equipment Step Update

**File:** [`src/components/Charactermancer/steps/EquipmentStep.jsx`](../src/components/Charactermancer/steps/EquipmentStep.jsx)

Focus: Transform item properties display

**Success Criteria for Phase 3:**
- ✅ All Charactermancer steps updated
- ✅ Character creation flow works end-to-end
- ✅ Raw data preserved in storage
- ✅ Resolved data built correctly
- ✅ UI shows human-readable values
- ✅ No `JSON.stringify()` visible to users
- ✅ Export preserves raw data

---

### Phase 4: Compendium Browser Updates (Low Risk)

**Goal:** Update compendium displays to use transformers

**Duration:** 2-3 days  
**Risk Level:** 🟨 LOW (display only, no data changes)

**Files to Update:**
1. [`src/components/RightSidePanel/compendium/RacesView.jsx`](../src/components/RightSidePanel/compendium/RacesView.jsx)
2. [`src/components/RightSidePanel/compendium/ClassesView.jsx`](../src/components/RightSidePanel/compendium/ClassesView.jsx)
3. [`src/components/RightSidePanel/compendium/BackgroundsView.jsx`](../src/components/RightSidePanel/compendium/BackgroundsView.jsx)
4. [`src/components/RightSidePanel/compendium/FeatsView.jsx`](../src/components/RightSidePanel/compendium/FeatsView.jsx)
5. [`src/components/RightSidePanel/compendium/ItemsView.jsx`](../src/components/RightSidePanel/compendium/ItemsView.jsx)
6. [`src/components/RightSidePanel/compendium/SpellsView.jsx`](../src/components/RightSidePanel/compendium/SpellsView.jsx)

**Strategy:** Update rendering only, keep data loaders unchanged

**Example:**

```javascript
// BEFORE:
<div className="race-size">{race.size}</div>

// AFTER:
<div className="race-size"><SizeDisplay size={race.size} /></div>
```

**Testing:**
- Browse each compendium section
- Verify data displays correctly
- Check filters still work (they operate on raw data)
- Verify clicking items still works

**Risk:** Very low - purely visual changes

---

### Phase 5: Character Sheet Display Updates (Medium Risk)

**Goal:** Update character sheet to display resolved choices

**Duration:** 2-3 days  
**Risk Level:** 🟧 MEDIUM (complex UI, many access points)

**Files to Update:**
1. [`src/components/PlayerCharacterSheet/PCSheetManager.jsx`](../src/components/PlayerCharacterSheet/PCSheetManager.jsx)
2. [`src/components/PlayerCharacterSheet/tabs/DetailsTab.jsx`](../src/components/PlayerCharacterSheet/tabs/DetailsTab.jsx)
3. [`src/components/PlayerCharacterSheet/tabs/BiographyTab.jsx`](../src/components/PlayerCharacterSheet/tabs/BiographyTab.jsx)
4. [`src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx`](../src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx)

**Strategy:** Graceful degradation for old characters

```javascript
// Use resolved if available, fallback to raw
const displayRace = character.resolvedChoices?.race?.fullName || character.race?.name || 'Unknown';
```

**Success Criteria:**
- ✅ New characters display beautifully
- ✅ Old characters still display (even if less pretty)
- ✅ No crashes on old character data
- ✅ All character sheet tabs functional

---

### Phase 6: Modal and Detail Views (Low Risk)

**Goal:** Update item detail modals and tooltips

**Duration:** 1-2 days  
**Risk Level:** 🟨 LOW

**Files:**
- [`src/components/Compendium/CompendiumItemModal.jsx`](../src/components/Compendium/CompendiumItemModal.jsx)
- All tooltip/popover components

**Strategy:** Same as compendium browsers - display only

---

### Phase 7: Final Polish and Feature Flag Removal (Low Risk)

**Goal:** Enable transformations globally, remove fallbacks

**Duration:** 1 day  
**Risk Level:** 🟨 LOW

**Tasks:**
1. Set all feature flags to `true`
2. Remove any remaining `JSON.stringify()` fallbacks
3. Remove temporary validation logging
4. Update documentation
5. Final full regression test

---

## 4. Data Migration Strategy

### 4.1 No Forced Migration Required

**Key Decision:** Handle data transformation at display time, not storage time.

**Rationale:**
- Old characters continue working indefinitely
- No bulk migration needed
- Users don't lose data
- Gradual improvement as characters are edited

### 4.2 Handling Existing Characters

**Scenario 1: Character created before transformation system**

```javascript
// Character data:
{
  name: "Elara",
  race: { name: "Elf", size: "M", speed: 30, ... },
  class: { name: "Wizard", hd: { number: 1, faces: 6 }, ... },
  resolvedChoices: null // or undefined
}

// Display logic:
function displayRace(character) {
  if (character.resolvedChoices?.race) {
    // New character - use resolved data
    return character.resolvedChoices.race.fullName;
  } else {
    // Old character - transform on the fly
    return character.race.name;
  }
}
```

**Scenario 2: Character created after transformation system**

```javascript
// Character data:
{
  name: "Theron",
  race: { name: "Elf", size: "M", speed: 30, ... }, // Raw (preserved)
  class: { name: "Wizard", hd: { number: 1, faces: 6 }, ... }, // Raw
  resolvedChoices: {
    race: { fullName: "High Elf", size: "Medium", speed: "30 ft.", ... },
    class: { name: "Wizard", hitDie: "1d6", ... }
  }
}

// Display logic prefers resolved data:
return character.resolvedChoices.race.fullName; // "High Elf"
```

### 4.3 Optional Bulk Resolution

**If desired**, create a migration utility for users who want to upgrade old characters immediately.

---

## 5. Automation/Macro Preservation

### 5.1 Critical Principle

**Raw data is ALWAYS accessible in storage layer.**

### 5.2 Data Access Guarantees

**Any automation code accessing character data will find:**

```javascript
// These paths NEVER change:
character.race          // Raw 5eTools race data
character.class         // Raw 5eTools class data
character.background    // Raw 5eTools background data
character.equipment     // Raw item data
character.spells        // Raw spell data

// NEW paths (additive only):
character.resolvedChoices.race    // Transformed data
character.resolvedChoices.class   // Transformed data
// etc.
```

### 5.3 Automation Testing Checklist

Before each phase completion, verify:

- [ ] Can access `character.race.size` (raw code)
- [ ] Can access `character.race.speed` (raw object or number)
- [ ] Can access `character.class.hd` (raw hit die object)
- [ ] Can access `character.background.skillProficiencies` (raw array)
- [ ] Can access source codes (`character.race.source`)
- [ ] All raw field names unchanged
- [ ] No fields removed or renamed

---

## 6. Source Linking Preservation

### 6.1 Architecture Support

**All transformations preserve source metadata:**

```javascript
export function transformRaceData(race) {
  return {
    // ... transformed fields ...
    source: {
      code: race.source,       // "PHB"
      name: transformSource(race.source), // "Player's Handbook"
      page: race.page,         // 23
      url: null                // Reserved for future linking
    },
    _raw: race                 // Complete original data
  };
}
```

### 6.2 Future Linking Implementation

**When ready to add source linking:**

```javascript
// Add URL generation:
export function getSourceUrl(source, page) {
  const baseUrls = {
    'PHB': 'https://5e.tools/book.html#phb',
    'MM': 'https://5e.tools/book.html#mm',
    // etc.
  };
  
  const base = baseUrls[source] || 'https://5e.tools';
  return page ? `${base},${page}` : base;
}

// Update component to use URLs:
<a href={getSourceUrl(race.source.code, race.source.page)}>
  {race.source.name}, p. {race.source.page}
</a>
```

**No data re-transformation needed** - URLs generated on demand.

---

## 7. Code Review Checkpoints

### 7.1 Pre-Commit Checklist

Before committing ANY file in this implementation:

- [ ] Does this file preserve raw data in storage?
- [ ] Can automation/macros still access original structure?
- [ ] Are source references preserved (code, page)?
- [ ] Is the change backwards compatible with old characters?
- [ ] Can this be rolled back easily?
- [ ] Have I added validation where needed?
- [ ] Have I updated tests?
- [ ] Have I tested with old character data?
- [ ] No fields removed or renamed from storage format?
- [ ] Feature flag properly implemented (if applicable)?

### 7.2 Phase Completion Review

Before marking a phase complete:

- [ ] All files in phase reviewed
- [ ] All tests passing
- [ ] Manual regression testing completed
- [ ] Old character tested
- [ ] New character tested
- [ ] Export/import tested
- [ ] No console errors
- [ ] Performance acceptable
- [ ] Documentation updated
- [ ] Rollback procedure documented

---

## 8. File-by-File Implementation Plan

### 8.1 High-Priority Files (Charactermancer Steps)

#### File 1: [`RaceStep.jsx:417`](../src/components/Charactermancer/steps/RaceStep.jsx:417)
- **Issue:** Language display shows `{\"anyStandard\":2}`
- **Change:** Replace with `<LanguageDisplay languages={race.languageProficiencies} />`
- **Risk:** 🟧 Medium
- **Dependencies:** LanguageDisplay component, formatLanguageProficiency()
- **Testing:** Select race → verify language display is human-readable

#### File 2: [`BackgroundStep.jsx:308`](../src/components/Charactermancer/steps/BackgroundStep.jsx:308)
- **Issue:** Skill proficiency shows `{\"insight\":true,\"religion\":true}`
- **Change:** Replace with `<ProficiencyDisplay proficiencies={bg.skillProficiencies} />`
- **Risk:** 🟧 Medium
- **Dependencies:** ProficiencyDisplay component

#### File 3: [`BackgroundStep.jsx:322`](../src/components/Charactermancer/steps/BackgroundStep.jsx:322)
- **Issue:** Tool proficiency display
- **Change:** Replace with `<ProficiencyDisplay proficiencies={bg.toolProficiencies} />`
- **Risk:** 🟨 Low

#### File 4: [`BackgroundStep.jsx:376`](../src/components/Charactermancer/steps/BackgroundStep.jsx:376)
- **Issue:** Language proficiency display
- **Change:** Replace with `<LanguageDisplay languages={bg.languageProficiencies} />`
- **Risk:** 🟨 Low

#### File 5: [`BackgroundStep.jsx:400`](../src/components/Charactermancer/steps/BackgroundStep.jsx:400)
- **Issue:** Equipment array display
- **Change:** Replace with `<EquipmentDisplay equipment={bg.startingEquipment} />`
- **Risk:** 🟧 Medium

#### File 6: [`ClassStep.jsx:525`](../src/components/Charactermancer/steps/ClassStep.jsx:525)
- **Issue:** Class equipment display
- **Change:** Replace with `<EquipmentDisplay equipment={class.startingEquipment} />`
- **Risk:** 🟧 Medium

### 8.2 All Affected Locations Summary

**From architecture document, 12+ locations need updates:**

1. [`BackgroundStep.jsx:308`](../src/components/Charactermancer/steps/BackgroundStep.jsx:308) - Skill proficiencies
2. [`BackgroundStep.jsx:322`](../src/components/Charactermancer/steps/BackgroundStep.jsx:322) - Tool proficiencies  
3. [`BackgroundStep.jsx:304`](../src/components/Charactermancer/steps/BackgroundStep.jsx:304) - Choice objects
4. [`BackgroundStep.jsx:376`](../src/components/Charactermancer/steps/BackgroundStep.jsx:376) - Language objects
5. [`BackgroundStep.jsx:400`](../src/components/Charactermancer/steps/BackgroundStep.jsx:400) - Equipment arrays
6. [`RaceStep.jsx:417`](../src/components/Charactermancer/steps/RaceStep.jsx:417) - Language objects
7. [`ClassStep.jsx:525`](../src/components/Charactermancer/steps/ClassStep.jsx:525) - Equipment arrays
8. Additional class proficiency displays
9. Race speed displays
10. Race size displays
11. Compendium browser displays (multiple files)
12. Character sheet displays (multiple files)

---

## 9. Testing Protocol

### 9.1 Unit Testing Strategy

**Test Coverage Required:**

1. **Transformer Functions** (100% coverage)
   - transformSpeed: 10 test cases
   - transformSize: 6 test cases
   - transformAbilityScores: 8 test cases
   - transformSkills: 12 test cases
   - transformSource: 15 test cases
   - formatProficiencyObject: 20 test cases
   - formatLanguageProficiency: 15 test cases
   - formatEquipmentArray: 20 test cases

2. **Display Components** (100% coverage)
   - SpeedDisplay renders correctly
   - SizeDisplay handles invalid input
   - AbilityScoreDisplay handles empty arrays

3. **Validation Functions** (100% coverage)
   - validateCharacterData catches missing fields
   - validateSourceReferences handles null data

### 9.2 Integration Testing

**Test Scenarios:**

1. **Character Creation Flow**
   - Start Charactermancer
   - Select race → verify UI shows transformed data
   - Select class → verify UI shows transformed data
   - Select background → verify UI shows transformed data
   - Complete creation
   - Verify character.race has raw data
   - Verify character.resolvedChoices.race has transformed data
   - Save character
   - Load character
   - Verify both data layers intact

2. **Character Loading (Old)**
   - Load pre-existing character (no resolvedChoices)
   - Verify character sheet displays
   - Verify no console errors
   - Verify UI shows fallback transformations
   - Save character
   - Verify raw data preserved

3. **Character Export/Import**
   - Create new character
   - Export to JSON
   - Verify JSON contains raw data
   - Verify JSON contains resolvedChoices
   - Import JSON
   - Verify character loads correctly
   - Verify both data layers intact

### 9.3 Manual Regression Testing Checklist

**Before each phase merge:**

- [ ] **Character Creation**
  - [ ] Can create new character
  - [ ] All steps work without errors
  - [ ] Character saves successfully
  - [ ] Character loads successfully

- [ ] **Character Management**
  - [ ] Can load old characters
  - [ ] Can edit existing characters
  - [ ] Can delete characters
  - [ ] Can duplicate characters

- [ ] **Data Persistence**
  - [ ] localStorage contains correct data
  - [ ] Export produces valid JSON
  - [ ] Import works with exported JSON

- [ ] **UI Display**
  - [ ] No `JSON.stringify()` visible to users
  - [ ] All codes transformed to readable text
  - [ ] No console errors
  - [ ] No broken images/icons

- [ ] **Performance**
  - [ ] No noticeable lag
  - [ ] Character creation < 100ms
  - [ ] Character load < 50ms

---

## 10. Success Criteria

### 10.1 Functional Requirements

**Must Have:**
- ✅ No `JSON.stringify()` visible in any user-facing UI
- ✅ All size codes transformed ("M" → "Medium")
- ✅ All speed objects transformed (`{walk: 30}` → "30 ft.")
- ✅ All ability scores transformed (objects → arrays)
- ✅ All skill arrays transformed (codes → names)
- ✅ All source codes have full names available
- ✅ Old characters still load and display
- ✅ New characters save and load correctly
- ✅ Export/import preserves all data
- ✅ No breaking changes to existing functionality

### 10.2 Non-Functional Requirements

**Performance:**
- ✅ Character creation completes in < 100ms
- ✅ Character load completes in < 50ms
- ✅ UI transformations imperceptible to users (< 16ms)

**Reliability:**
- ✅ No console errors during normal operation
- ✅ Graceful handling of malformed data
- ✅ Validation catches data corruption before save
- ✅ 100% backwards compatibility with old saves

**Maintainability:**
- ✅ All transformer logic centralized in one file
- ✅ Display components reusable across app
- ✅ Clear separation between storage and display
- ✅ Comprehensive test coverage (>80%)

---

## 11. Rollback Procedures

### 11.1 Git-Based Rollback

**Phase Rollback:**
```bash
# If Phase N has issues, rollback to Phase N-1
git checkout v1.1.0-phase-N-1
git branch -D feature/phase-N
git checkout -b feature/phase-N-retry
```

**File-Level Rollback:**
```bash
# Rollback specific file
git checkout HEAD~1 src/components/Charactermancer/steps/RaceStep.jsx
```

### 11.2 Feature Flag Rollback

**Immediate disable without code changes:**

```javascript
// src/config/features.js
export const FEATURE_FLAGS = {
  USE_TRANSFORMED_DISPLAY: false, // Set to false to disable
  // ... other flags
};
```

**Result:** App reverts to showing raw data, but no data loss.

### 11.3 Emergency Rollback Checklist

**If critical issues arise:**

1. **Immediate:**
   - [ ] Set all feature flags to `false`
   - [ ] Notify users of issue
   - [ ] Stop any ongoing phase work

2. **Within 1 hour:**
   - [ ] Identify root cause
   - [ ] Determine scope of impact
   - [ ] Decide: fix forward or rollback

3. **Within 4 hours:**
   - [ ] If rollback: revert to last stable tag
   - [ ] If fix forward: deploy hotfix
   - [ ] Verify fix resolves issue

4. **Within 24 hours:**
   - [ ] Post-mortem analysis
   - [ ] Update implementation plan
   - [ ] Strengthen validation
   - [ ] Add regression tests

---

## 12. Implementation Timeline

### Estimated Duration: 2-3 weeks

**Week 1:**
- Day 1-2: Phase 0 (Foundation)
- Day 3-4: Phase 1 (Transformers)
- Day 5: Phase 2 (Character State)

**Week 2:**
- Day 1-3: Phase 3 (Charactermancer)
- Day 4-5: Phase 4 (Compendium)

**Week 3:**
- Day 1-2: Phase 5 (Character Sheet)
- Day 3: Phase 6 (Modals/Polish)
- Day 4: Phase 7 (Final Testing)
- Day 5: Buffer/Documentation

---

## Summary

This implementation plan provides a safe, incremental path to deploy the compendium data transformation architecture. The key principles are:

1. **Storage layer never changes** - Raw data always preserved
2. **Display layer transforms on demand** - Transformations at render time
3. **Backwards compatibility guaranteed** - Old characters always work
4. **Incremental rollout** - Each phase independently testable
5. **Multiple safety nets** - Validation, feature flags, rollback procedures

By following this plan step-by-step, the transformation system can be implemented without breaking any existing functionality, preserving all automation/macro capabilities, and maintaining source linking for future use.

**Next Steps:**
1. Review this plan with stakeholders
2. Create feature branches
3. Begin Phase 0 (Foundation)
4. Proceed through phases sequentially
5. Test thoroughly at each step
6. Deploy to production only after Phase 7 complete

---

**Document Version:** 1.0  
**Last Updated:** 2025-11-09  
**Status:** Ready for Implementation Review