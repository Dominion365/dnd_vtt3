# Character Sheet Dice Rolling Macros - Implementation Complete

## Overview
The character sheet system now has fully functional dice rolling macros for all D&D 5e actions. Dice rolls appear in the **Logs Panel** (Right Side Panel → Dice Rolls tab).

## Features Implemented

### 1. **Initiative Rolling** ✅
- **Location**: [`CombatPage.jsx`](src/components/CharacterSheet/CombatPage.jsx:331)
- **Button**: Large "🎲 Roll Initiative" button at top of Combat page
- **Formula**: `d20 + Dexterity modifier`
- **Output**: "Goblin rolls Initiative: [d20: 15] +2 = 17"

### 2. **Ability Checks** ✅
- **Location**: [`CombatPage.jsx`](src/components/CharacterSheet/CombatPage.jsx:336)
- **Buttons**: 🎲 button next to each ability score (STR, DEX, CON, INT, WIS, CHA)
- **Formula**: `d20 + ability modifier`
- **Output**: "Goblin rolls Strength Check: [d20: 12] +2 = 14"

### 3. **Saving Throws** ✅
- **Location**: [`CombatPage.jsx`](src/components/CharacterSheet/CombatPage.jsx:336)
- **Buttons**: "Save" button next to each ability score
- **Proficiency**: Automatically highlighted if creature has save proficiency
- **Formula**: `d20 + save bonus` (includes proficiency if applicable)
- **Output**: "Goblin rolls Dexterity Save: [d20: 18] +4 = 22"

### 4. **Skill Checks** ✅
- **Location**: [`CombatPage.jsx`](src/components/CharacterSheet/CombatPage.jsx:373)
- **List**: All 18 D&D 5e skills displayed with bonuses
- **Proficiency**: Highlighted rows for proficient skills
- **Formula**: `d20 + skill bonus` (ability mod + proficiency if trained)
- **Output**: "Goblin rolls Stealth: [d20: 16] +6 = 22"
- **Skills**: Acrobatics, Animal Handling, Arcana, Athletics, Deception, History, Insight, Intimidation, Investigation, Medicine, Nature, Perception, Performance, Persuasion, Religion, Sleight of Hand, Stealth, Survival

### 5. **Damage Rolls** ✅
- **Location**: [`LorePage.jsx`](src/components/CharacterSheet/LorePage.jsx:51)
- **Interaction**: Click any damage formula in action descriptions (e.g., `2d6+3`)
- **Parser**: Automatically parses 5etools `{@damage}` and `{@dice}` tags
- **Formula**: Variable based on action (e.g., `2d6+3`, `1d8+2`)
- **Output**: "Goblin rolls Damage: [2d6: 5, 4] +3 = 12"

### 6. **Attack Rolls** (via 5etools tags) ✅
- **Location**: [`LorePage.jsx`](src/components/CharacterSheet/LorePage.jsx:51)
- **Interaction**: All `{@atk}` and `{@hit}` tags are clickable in action descriptions
- **Formula**: Uses attack bonus from 5etools data
- **Styling**: Clickable gold-highlighted dice formulas

## Technical Architecture

### Files Created
1. **[`src/utils/skills.js`](src/utils/skills.js:1)** - D&D 5e skills system
   - `SKILLS` - Array of all 18 skills with governing abilities
   - `calculateModifier()` - Convert ability score to modifier
   - `getProficiencyBonus()` - CR-based proficiency calculation
   - `hasSkillProficiency()` - Check if creature is proficient
   - `calculateSkillBonus()` - Calculate total skill bonus
   - `hasSaveProficiency()` - Check save proficiency
   - `calculateSaveBonus()` - Calculate save bonus
   - `formatModifier()` - Format with +/- prefix

### Files Modified
1. **[`src/components/CharacterSheet/CombatPage.jsx`](src/components/CharacterSheet/CombatPage.jsx:1)**
   - Added roll handlers: `rollAbilityCheck()`, `rollSave()`, `rollSkill()`, `rollInitiative()`
   - Initiative button section
   - Ability score roll buttons (🎲 and Save)
   - Skills list with roll buttons

2. **[`src/components/CharacterSheet/LorePage.jsx`](src/components/CharacterSheet/LorePage.jsx:1)**
   - Added dice rolling context: `handleDiceRoll()`
   - Dice formula parser: `parseDiceFormula()`
   - Integrates with 5etools renderer callbacks

3. **[`src/components/CharacterSheet/CharacterSheetWindow.css`](src/components/CharacterSheet/CharacterSheetWindow.css:766)**
   - `.roll-btn` - Base dice button styling
   - `.ability-actions` - Ability score button layout
   - `.save-btn.proficient` - Proficiency highlighting
   - `.skills-list` - Skills section layout
   - `.skill-row.proficient` - Proficient skill highlighting
   - `.initiative-btn` - Prominent initiative button
   - Fablecraft UI theme (gold accents, dark backgrounds)

### Integration Points
- **GameContext**: Uses `ADD_DICE_ROLL` action to dispatch rolls
- **LogsPanel**: Displays all dice rolls in Dice Rolls tab
- **5etools Renderer**: Parses and makes damage/attack formulas clickable

## How to Use

### For DMs Running Combat

1. **Open Character Sheet**: Click any creature token → Character Sheet icon
2. **Roll Initiative**: Click "🎲 Roll Initiative" button
3. **Make Checks**: Click 🎲 next to any ability score or skill
4. **Use Actions**: Switch to Lore tab, click damage/attack formulas in action descriptions
5. **View Results**: Open Right Panel → Logs tab → Dice Rolls section

### Example Workflow
```
1. Combat starts → Roll Initiative for goblin
2. Goblin's turn → Check action in Lore tab
3. Click "Scimitar" attack → Click attack bonus (+4)
4. Click damage formula (1d6+2) → Roll damage
5. All rolls appear in Dice Rolls log
```

## Roll Output Format

Dice rolls appear in the Logs Panel with:
- **User**: Creature name (e.g., "Goblin")
- **Purpose**: Type of roll (e.g., "Stealth", "Initiative", "Damage")
- **Die Type**: Dice rolled (e.g., "d20", "2d6")
- **Result**: Individual die rolls (highlighted for crits/fumbles on d20)
- **Modifier**: Bonus/penalty applied
- **Total**: Final result

### Critical Success/Failure
- **Natural 20**: Highlighted in green
- **Natural 1**: Highlighted in red

## Proficiency Indicators

### Saving Throws
- **Proficient**: Blue-tinted "Save" button
- **Non-proficient**: Standard gold "Save" button

### Skills
- **Proficient**: Gold-highlighted row with left border
- **Non-proficient**: Standard gray row

## Future Enhancements (Not Implemented)

These features are **NOT** implemented yet but could be added:
- ❌ Advantage/disadvantage toggle
- ❌ Auto-add initiative to combat tracker
- ❌ Custom modifiers (bless, guidance, etc.)
- ❌ Attack roll vs AC auto-comparison
- ❌ Damage type selection for resistance calculation
- ❌ Spell slot management
- ❌ Roll history export
- ❌ Multi-attack automation

## Testing Checklist

✅ Initiative roll shows d20 + DEX mod  
✅ Ability checks roll d20 + ability mod  
✅ Saving throws apply proficiency bonus correctly  
✅ Skills show correct bonuses (ability + proficiency)  
✅ Skills highlight proficient skills  
✅ Damage formulas parse correctly (2d6+3, 1d8, etc.)  
✅ All rolls appear in Logs Panel → Dice Rolls  
✅ Multiple character sheets can roll independently  
✅ Roll formatting is clear and readable  
✅ Buttons match Fablecraft UI theme  

## Dependencies

- **Existing Systems**: 
  - [`src/utils/dice.js`](src/utils/dice.js:1) - Core dice rolling utilities
  - [`src/hooks/useDice.js`](src/hooks/useDice.js:1) - Dice rolling hook
  - [`src/utils/5etoolsRenderer.js`](src/utils/5etoolsRenderer.js:1) - 5etools tag parser
  - [`src/context/GameContext.jsx`](src/context/GameContext.jsx:605) - Global state management
  - [`src/components/RightSidePanel/LogsPanel.jsx`](src/components/RightSidePanel/LogsPanel.jsx:108) - Dice roll display

- **No Breaking Changes**: All additions are non-breaking and integrate with existing systems

## Known Limitations

1. **No Advantage/Disadvantage**: Rolls are always straight d20
2. **No Critical Damage**: Damage rolls don't auto-double on crits
3. **No Attack vs AC**: System doesn't compare attack rolls to AC automatically
4. **No Spell Casting**: Spell attack rolls not yet implemented
5. **No Multi-Attack**: Can't roll multiple attacks at once

## Conclusion

The character sheet now provides a complete dice rolling interface for DMs to run D&D 5e encounters. Every stat, skill, and ability has a quick-roll button that integrates seamlessly with the game log system.

**Status**: ✅ **COMPLETE AND READY FOR USE**