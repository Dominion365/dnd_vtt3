# XPHB Character Creation & Leveling Test Report

## Overview
This report validates the functionality of the character creation system for **all** XPHB classes (Barbarian, Bard, Cleric, Druid, Fighter, Monk, Paladin, Ranger, Rogue, Sorcerer, Warlock, Wizard). The test simulates creating a Level 1 character and leveling them to Level 20, verifying features, subclass application, and equipment generation.

## Methodology
-   **Test Script**: `src/utils/test_all_classes.mjs`
-   **Data Source**: XPHB Compendium JSONs (Classes, Races, Backgrounds).
-   **Process**:
    1.  Iterate through each class.
    2.  Assign a compatible Race and Background.
    3.  Simulate Charactermancer state to create Level 1 character.
    4.  Mock Starting Equipment choice "A".
    5.  Level up loop (2-20):
        -   Apply HP increases.
        -   Apply Class Bonuses (including Features, Proficiencies).
        -   Apply Subclass selection (First available) at Level 3.
    6.  Verify final state: Feature count (> 15), Subclass status, Equipment count (> 2).

## Key Findings & Fixes

### 1. Feature Extraction (String vs Object)
-   **Issue**: XPHB class features are stored as pipe-delimited strings (e.g., `"Rage|Barbarian|XPHB|1"`). The existing `bonusEngine.js` expected feature objects with a `level` property and ignored strings, resulting in empty character sheets (only stats, no text features).
-   **Fix**: Implemented a parser in `src/utils/bonusEngine.js` (`extractClassBonuses` and `extractSubclassBonuses`) that detects these strings, parses the Name and Level, and converts them into standard feature objects with an `entries` array.
-   **Result**: Feature counts jumped from ~10 to ~60-100 per character, indicating successful extraction of all class and subclass traits.

### 2. Skill Parsing Crash
-   **Issue**: `buildSkills` in `src/utils/characterCalculations.js` crashed when encountering object-based skill definitions (from Backgrounds/Classes) instead of strings.
-   **Fix**: Added a `normalizeSkills` helper in `buildSkills` to safely flatten objects (e.g., `{ "insight": true }` -> `["insight"]`) and ignore invalid inputs.

### 3. Starting Equipment
-   **Issue**: The test initially showed "Equip: 1" because it didn't simulate the user making a choice for Class Equipment (Option A vs B).
-   **Fix**: Updated the test harness to mock the selection of "Option A" from the class data.
-   **Result**: Equipment counts are now correct (e.g., ~5-10 items per character), confirming `buildStartingInventory` works when provided valid choices.

## Test Results Summary

| Class | Status | Features | Subclass | Equipment | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Barbarian** | **PASS** | 100 | Yes | 5 | Path of the Berserker applied. |
| **Bard** | **PASS** | 100 | Yes | 6 | College of Dance applied. |
| **Cleric** | **PASS** | 80 | Yes | 7 | Life Domain applied. |
| **Druid** | **PASS** | 100 | Yes | 8 | Circle of the Land applied. |
| **Fighter** | **PASS** | 60 | Yes | 7 | Battle Master applied. |
| **Monk** | **PASS** | 60 | Yes | 6 | Warrior of Mercy applied. |
| **Paladin** | **PASS** | 80 | Yes | 8 | Oath of Devotion applied. |
| **Ranger** | **PASS** | 60 | Yes | 10 | Beast Master applied. |
| **Rogue** | **PASS** | 60 | Yes | 10 | Arcane Trickster applied. |
| **Sorcerer** | **PASS** | 60 | Yes | 6 | Aberrant Sorcery applied. |
| **Warlock** | **PASS** | 100 | Yes | 8 | Archfey Patron applied. |
| **Wizard** | **PASS** | 100 | Yes | 7 | Abjurer applied. |

**Status Legend:**
-   **PASS**: Features > 15, Subclass Applied, Equipment > 2.
-   **WARN**: Missing one of the above.
-   **FAIL**: Creation crash or critical data missing.

## Conclusion
The fixes implemented in `bonusEngine.js` and `characterCalculations.js` have stabilized the character creation system for XPHB content. It can now correctly parse and apply features, subclasses, and equipment for all 12 core classes up to Level 20.
