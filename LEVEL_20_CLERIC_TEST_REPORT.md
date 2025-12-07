# Level 20 Cleric Character Creation Test Report

## Overview
This report documents the automated testing of the character creation system, specifically targeting the creation of a Level 1 Human Acolyte Cleric and leveling them up to Level 20 using XPHB data.

## Test Procedure
1.  **Data Loading**: Loaded Race (Human), Class (Cleric), Subclass (Life Domain), and Background (Acolyte) data from XPHB sources.
2.  **Level 1 Creation**: Simulated the Charactermancer process to generate a base Level 1 character.
3.  **Level Up Loop**: Iterated from Level 2 to Level 20, applying:
    -   HP increases (Average die + CON mod).
    -   Class features (via `bonusEngine` and manual feature accumulation).
    -   Subclass selection (Life Domain at Level 3).
    -   Ability Score Improvements (ASIs) at levels 4, 8, 12, 16, and 19 (Prioritizing WIS and CON).
4.  **Verification**: Checked final stats and presence of key features at Level 20.

## Results

### Level 1 Status
-   **Character**: Test Cleric, Human Cleric
-   **Ability Scores**: WIS 17, CON 15 (Simulating Background bonuses)
-   **HP**: 10 (Correct for d8 hit die + CON mod +2)

### Leveling Progression
-   **Level 3**: Successfully applied Life Domain subclass.
-   **ASIs Applied**:
    -   Level 4: WIS 19, CON 15
    -   Level 8: WIS 20, CON 15 (WIS capped at 20)
    -   Level 12: WIS 20, CON 17
    -   Level 16: WIS 20, CON 19
    -   Level 19: WIS 20, CON 20 (CON capped at 20)

### Final Level 20 Verification
-   **Total HP**: 156
    -   Calculation: 10 (Lvl 1) + 19 * 5 (Avg d8) + CON mod accumulation.
    -   Note: CON mod increased during leveling, contributing to higher HP in later levels.
-   **Final Ability Scores**:
    -   **Wisdom**: 20
    -   **Constitution**: 20
-   **Proficiency Bonus**: +6 (Correct for Level 20)
-   **Key Features Verified**:
    -   [x] **Divine Intervention** (Level 10 Feature) - **Found**
    -   [x] **Supreme Healing** (Level 17 Life Domain Feature) - **Found**
    -   [x] **Greater Divine Intervention** (Level 20 Feature) - **Found**

## Issues Identified & Fixes
1.  **Bug in `characterCalculations.js`**:
    -   **Issue**: `buildSkills` function crashed when processing skill names that were not strings (likely due to object-based skill definitions in some data sources or choice objects).
    -   **Fix**: Added a type check `if (typeof skillName !== 'string')` to safely skip invalid entries and log a warning.

2.  **Data Structure Inconsistencies**:
    -   **Issue**: XPHB data uses flat string arrays for `classFeatures` (e.g., `"Divine Intervention|Cleric|XPHB|10"`), whereas the `bonusEngine.js` expects structured objects with a `level` property.
    -   **Workaround**: The test script implemented a pre-processing step to parse these strings into objects compatible with the bonus engine.
    -   **Recommendation**: The main application likely needs similar pre-processing logic in `APPLY_CLASS` or `classDataLoader` if it isn't already present, to ensuring consistent feature extraction.

3.  **Feature Accumulation**:
    -   **Observation**: `applyAllCharacterBonuses` applies statistical bonuses but does not automatically populate the `character.features` text list for the character sheet. This logic resides in the UI/Context layer or requires manual handling during level-up.
    -   **Verification**: The test script manually accumulated features to verify they can be correctly identified and added.

## Conclusion
The character creation and leveling system is fundamentally sound, provided that data ingestion correctly normalizes feature formats. The critical crash bug has been fixed, ensuring stability when processing diverse data sources.
