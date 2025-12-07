# Character Sheet Stat Tracking Implementation

## Overview

This document summarizes the implementation of dynamic stat tracking and editing capabilities for the character sheet system. This phase adds **interactive gameplay features** that allow DMs to modify monster/character stats during encounters.

## Files Created

### 1. `src/utils/conditions.js`
- **Purpose**: D&D 5e standard conditions reference data
- **Exports**:
  - `CONDITIONS`: Array of 14 standard D&D conditions with descriptions
  - `EXHAUSTION_LEVELS`: Array of exhaustion levels 0-6 with effects

## Files Modified

### 1. `src/context/GameContext.jsx`
**New Reducer Actions Added**:

- `UPDATE_TEMP_HP`: Updates temporary hit points for an entity instance
  ```javascript
  dispatch({ type: 'UPDATE_TEMP_HP', payload: { instanceId, tempHP: 10 } })
  ```

- `UPDATE_DEATH_SAVES`: Updates death save successes/failures
  ```javascript
  dispatch({ 
    type: 'UPDATE_DEATH_SAVES', 
    payload: { instanceId, deathSaves: { successes: 2, failures: 1 } }
  })
  ```

- `UPDATE_EXHAUSTION`: Updates exhaustion level (0-6)
  ```javascript
  dispatch({ type: 'UPDATE_EXHAUSTION', payload: { instanceId, exhaustionLevel: 2 } })
  ```

**Note**: `UPDATE_INSTANCE_HP` and `TOGGLE_CONDITION` actions already existed and were utilized.

### 2. `src/components/CharacterSheet/CombatPage.jsx`
**Complete Rewrite** with the following interactive features:

#### HP Modification System
- **Quick adjustment buttons**: -10, -5, -1, +1, +5, +10
- **Number input field** with "Damage" and "Heal" buttons
- **Visual feedback**: Red flash for damage, green flash for healing
- **Real-time HP bar updates**
- **Auto-unconscious**: Automatically applies "Unconscious" condition when HP reaches 0
- **Temp HP integration**: Damage applies to temp HP first, then regular HP

#### Condition Tracking
- **14 standard D&D conditions** as clickable pills
- **Toggle on/off** by clicking
- **Active state**: Gold highlight with glow effect
- **Tooltips**: Hover to see full condition description
- **Visual distinction**: Inactive pills are gray, active pills are gold

#### Temporary HP
- **Input field** to set temp HP value
- **"Set" button** to apply
- **"Clear" button** to remove temp HP (appears when tempHP > 0)
- **Display**: Shows "+X temp" next to HP label
- **Damage logic**: Temp HP absorbed before regular HP

#### Death Saves (appears when HP = 0)
- **3 success checkboxes** (green glow when checked)
- **3 failure checkboxes** (red glow when checked)
- **Click to toggle** individual saves
- **Reset button** to clear all death saves
- **Visual feedback**: Scale animation on hover

#### Exhaustion Level
- **Display**: Shows current level (0-6)
- **+/- buttons** to adjust level
- **Effect display**: Shows exhaustion effect for current level
- **Bounds checking**: Cannot go below 0 or above 6
- **Disabled states**: Buttons disabled at min/max

### 3. `src/components/CharacterSheet/CharacterSheetWindow.css`
**New CSS Added** (inserted at top of file):

#### Animations
- `@keyframes flash-damage`: Red flash effect
- `@keyframes flash-heal`: Green flash effect
- Applied to `.hp-bar.damage-flash` and `.hp-bar.heal-flash`

#### HP Controls Styling
- `.hp-controls`: Flex container for HP buttons
- `.hp-btn`: Base button styling with Fablecraft theme
- `.hp-btn.small`: Compact buttons for +/- increments
- `.hp-btn.damage`: Red theme for damage button
- `.hp-btn.heal`: Green theme for heal button
- `.hp-btn.apply`: Blue theme for apply button
- `.hp-btn.clear`: Orange theme for clear button
- `.hp-input`: Number input field styling

#### Temp HP Styling
- `.temp-hp-controls`: Container with blue-tinted background
- `.temp-hp-input`: Compact number input
- `.temp-hp-label`: Blue-tinted label text

#### Condition Pills Styling
- `.condition-tracker`: Container with brown-tinted Fablecraft theme
- `.condition-pill`: Rounded pill buttons
- `.condition-pill.active`: Gold highlight with glow effect
- Hover effects with transform and shadow

#### Death Saves Styling
- `.death-saves-container`: Red-tinted danger container
- `.death-save-box`: Checkbox-style buttons
- `.checked.success`: Green glow effect
- `.checked.failure`: Red glow effect
- Scale animation on hover

#### Exhaustion Styling
- `.exhaustion-tracker`: Purple-tinted container
- `.exhaustion-effect`: Effect description with left border accent

### 4. `src/utils/monsterDataParser.js`
**Updated `createEntityInstance()` function** to include new fields:

```javascript
{
  // ... existing fields ...
  tempHP: overrides.tempHP || 0,
  deathSaves: overrides.deathSaves || { successes: 0, failures: 0 },
  exhaustionLevel: overrides.exhaustionLevel || 0,
  // ... rest of fields ...
}
```

## Features Implemented

### Priority 1: HP Modification System ✅
- Quick increment/decrement buttons
- Damage/heal input field with apply buttons
- Real-time HP bar updates
- Visual feedback (flash animations)
- Auto-unconscious condition at 0 HP

### Priority 2: Condition Tracking ✅
- All 14 D&D 5e conditions
- Clickable toggle pills
- Active/inactive visual states
- Tooltip descriptions
- Persistent state in `entityInstances`

### Priority 3: Temporary HP ✅
- Input field with set/clear buttons
- Display in HP label
- Damage absorption logic
- Persistent state

### Priority 4: Death Saves ✅
- Appears when HP = 0
- 3 success / 3 failure checkboxes
- Toggle and reset functionality
- Visual distinction (green/red)

### Priority 5: Exhaustion Levels ✅
- Level display (0-6)
- +/- adjustment buttons
- Effect description display
- Bounds checking

## State Persistence

All changes are persisted in `GameContext.state.entityInstances`:

```javascript
entityInstances.get(instanceId) = {
  currentHP: number,
  maxHP: number,
  tempHP: number,
  conditions: string[],
  deathSaves: { successes: number, failures: number },
  exhaustionLevel: number,
  updatedAt: timestamp
}
```

Changes persist when:
- Closing/reopening character sheets
- Switching between tabs
- Multiple sheets are open simultaneously

## Testing Checklist

- ✅ HP can be modified via buttons and input field
- ✅ HP bar updates visually in real-time
- ✅ Conditions can be toggled on/off
- ✅ Active conditions show gold highlight
- ✅ Temp HP works correctly (damage applies to temp first)
- ✅ Death saves appear when HP = 0
- ✅ Exhaustion level can be increased/decreased
- ✅ All changes persist when closing/reopening sheet
- ✅ Multiple sheets can be edited independently

## Usage

### Opening a Character Sheet
1. Open Bestiary Panel (right side panel)
2. Click any monster to open its character sheet
3. Navigate to "Combat" tab

### Modifying HP
- Use quick buttons (-10 to +10) for fast adjustments
- Enter a value and click "Damage" or "Heal"
- HP bar updates immediately with flash animation

### Setting Temp HP
1. Enter value in "Temporary HP" field
2. Click "Set"
3. Damage will now apply to temp HP first

### Toggling Conditions
- Click any condition pill to toggle active/inactive
- Hover to see full description
- Active conditions have gold glow

### Using Death Saves (when HP = 0)
- Click checkboxes to mark successes/failures
- Click "Reset" to clear all saves
- Death save tracker auto-appears at 0 HP

### Adjusting Exhaustion
- Use +/- buttons to change level
- Current effect displays below controls

## What's NOT Included (Future Phases)

- ❌ Dice rolling macros (next phase)
- ❌ Combat tracker integration
- ❌ Spell slot tracking
- ❌ Automatic damage calculations
- ❌ Concentration tracking

## Next Phase: Dice Rolling Macros

The system is now ready for Phase 3: Interactive dice rolling directly from character sheets.

## Architecture Notes

### Fablecraft UI Consistency
All styling follows the existing Fablecraft theme:
- Gold accents (`rgba(218, 165, 32, ...)`)
- Dark backgrounds with blur effects
- Serif fonts (Cinzel, Crimson Text)
- Subtle animations and hover effects

### Performance
- Uses React `useState` for local UI state (input values, animations)
- Dispatches to GameContext for persistent state
- No unnecessary re-renders
- Efficient Map-based storage for entity instances

### Accessibility
- Keyboard support (Enter key in input fields)
- Clear visual feedback for all interactions
- Disabled states for boundary conditions
- Tooltips for additional information