# Choice Dialog System

## Overview

The Choice Dialog System provides a reusable modal component for handling choice-based bonuses during character creation. It's used when applying races, backgrounds, or feats that grant player choices (ability scores, skills, languages, tools, etc.).

## Components

### ChoiceDialog.jsx

The main modal component that presents choices to users and validates selections.

**Location:** [`src/components/shared/ChoiceDialog.jsx`](src/components/shared/ChoiceDialog.jsx)

**Props:**

```javascript
{
  isOpen: boolean,           // Controls dialog visibility
  onClose: () => void,       // Called when dialog is cancelled
  onConfirm: (choices) => void,  // Called when choices are confirmed
  choices: Array,            // Array of choice definitions (see below)
  source: string,            // Source name (e.g., "Half-Elf (Race)")
  description: string        // Optional description text
}
```

**Choice Definition Format:**

```javascript
{
  id: string,                // Unique identifier for this choice
  type: 'ability' | 'skill' | 'language' | 'tool',  // Choice type
  label: string,             // Display label
  options: string[],         // Available options to choose from
  count: number,             // How many selections are required
  required: boolean          // Whether this choice is mandatory
}
```

**Return Format:**

When confirmed, `onConfirm` receives an object like:

```javascript
{
  'choice-id-1': {
    type: 'ability',
    selections: ['STR', 'DEX']
  },
  'choice-id-2': {
    type: 'skill',
    selections: ['Athletics', 'Stealth']
  }
}
```

### choiceDialogUtils.js

Utility functions for working with choices and converting them to bonus objects.

**Location:** [`src/utils/choiceDialogUtils.js`](../../utils/choiceDialogUtils.js)

**Key Functions:**

- [`convertChoicesToBonuses(choices, source, sourceType)`](../../utils/choiceDialogUtils.js:16) - Converts dialog choices to bonus objects
- [`validateChoices(choiceDefinitions, selections)`](../../utils/choiceDialogUtils.js:88) - Validates if all required choices are complete
- `ChoiceTemplates` - Factory functions for common choice types
- `CommonOptions` - Pre-defined lists of common options (abilities, skills, languages, tools)

## Usage Examples

### Basic Usage

```javascript
import React, { useState } from 'react';
import ChoiceDialog from './components/shared/ChoiceDialog';
import { convertChoicesToBonuses } from './utils/choiceDialogUtils';

function RaceSelector() {
  const [showDialog, setShowDialog] = useState(false);
  
  const halfElfChoices = [
    {
      id: 'half-elf-ability',
      type: 'ability',
      label: 'Ability Score Increase (+1 to two abilities)',
      options: ['STR', 'DEX', 'CON', 'INT', 'WIS'],
      count: 2,
      required: true
    },
    {
      id: 'half-elf-skill',
      type: 'skill',
      label: 'Skill Versatility',
      options: ['Athletics', 'Acrobatics', 'Stealth', /* ... */],
      count: 2,
      required: true
    }
  ];
  
  const handleChoicesConfirmed = (choices) => {
    const bonuses = convertChoicesToBonuses(choices, 'Half-Elf', 'race');
    // Apply bonuses to character
    applyBonuses(bonuses);
    setShowDialog(false);
  };
  
  return (
    <>
      <button onClick={() => setShowDialog(true)}>
        Select Half-Elf
      </button>
      
      <ChoiceDialog
        isOpen={showDialog}
        onClose={() => setShowDialog(false)}
        onConfirm={handleChoicesConfirmed}
        choices={halfElfChoices}
        source="Half-Elf (Race)"
        description="Half-elves combine human versatility with elven grace."
      />
    </>
  );
}
```

### Using ChoiceTemplates

```javascript
import { ChoiceTemplates, CommonOptions } from './utils/choiceDialogUtils';

// Create ability score choice
const abilityChoice = ChoiceTemplates.abilityChoice(
  'variant-human-ability',
  CommonOptions.allAbilities,
  2,
  'Ability Score Increase (+1 to two different abilities)'
);

// Create skill choice
const skillChoice = ChoiceTemplates.skillChoice(
  'variant-human-skill',
  CommonOptions.allSkills,
  1,
  'Skill Proficiency'
);

const choices = [abilityChoice, skillChoice];
```

### Converting Choices to Bonuses

```javascript
import { convertChoicesToBonuses } from './utils/choiceDialogUtils';

const choices = {
  'half-elf-ability': {
    type: 'ability',
    selections: ['STR', 'DEX']
  },
  'half-elf-skill': {
    type: 'skill',
    selections: ['Athletics', 'Stealth']
  }
};

const bonuses = convertChoicesToBonuses(choices, 'Half-Elf', 'race');
// Returns:
// [
//   {
//     id: 'half-elf-str',
//     source: 'Half-Elf',
//     sourceType: 'race',
//     type: 'ability',
//     target: 'STR',
//     value: 1
//   },
//   {
//     id: 'half-elf-dex',
//     source: 'Half-Elf',
//     sourceType: 'race',
//     type: 'ability',
//     target: 'DEX',
//     value: 1
//   },
//   {
//     id: 'half-elf-skill-athletics',
//     source: 'Half-Elf',
//     sourceType: 'race',
//     type: 'proficiency',
//     category: 'skill',
//     target: 'Athletics',
//     value: 'proficient'
//   },
//   {
//     id: 'half-elf-skill-stealth',
//     source: 'Half-Elf',
//     sourceType: 'race',
//     type: 'proficiency',
//     category: 'skill',
//     target: 'Stealth',
//     value: 'proficient'
//   }
// ]
```

## Features

### Validation

- Automatically validates that all required choices are made
- Disables confirm button until validation passes
- Shows clear "Select X more" indicators
- Visual feedback for completed choices

### User Experience

- Clean modal interface with dark theme
- Multiple choice categories in a single dialog
- Clear visual distinction between selected/unselected options
- Automatic limiting of selections (can't select more than `count`)
- Keyboard navigation support (Escape to cancel, Enter to confirm)
- Accessible with ARIA labels

### Choice Types

1. **Ability Scores** - Choose from STR, DEX, CON, INT, WIS, CHA
2. **Skills** - Choose from all 18 D&D skills
3. **Languages** - Choose from common and exotic languages
4. **Tools** - Choose from artisan tools, gaming sets, instruments, etc.

## Integration Points

### Phase 1.3: Race System Integration

```javascript
// In RaceStep.jsx
import ChoiceDialog from '../shared/ChoiceDialog';
import { convertChoicesToBonuses } from '../../utils/choiceDialogUtils';

const handleRaceSelected = (race) => {
  if (race.choices && race.choices.length > 0) {
    setPendingChoices({
      choices: race.choices,
      source: `${race.name} (Race)`,
      description: race.choiceDescription
    });
    setShowChoiceDialog(true);
  } else {
    // Apply race without choices
    applyRace(race);
  }
};

const handleChoicesConfirmed = (choices) => {
  const bonuses = convertChoicesToBonuses(
    choices,
    selectedRace.name,
    'race'
  );
  applyRaceWithBonuses(selectedRace, bonuses);
  setShowChoiceDialog(false);
};
```

### Future Background/Feat Integration

Same pattern applies for backgrounds and feats:

```javascript
const bonuses = convertChoicesToBonuses(choices, 'Skilled', 'feat');
const bonuses = convertChoicesToBonuses(choices, 'Acolyte', 'background');
```

## Styling

The component uses a dark fantasy theme consistent with the rest of the application:

- Dark blue-gray background with gradient
- Blue accent colors for selections
- Smooth animations and transitions
- Responsive design for mobile
- Reduced motion support for accessibility

## Limitations & Notes

1. **Single Dialog Instance** - Currently designed to show one set of choices at a time
2. **Fixed Choice Types** - Supports ability, skill, language, and tool types. Additional types would require extension
3. **No Conditional Choices** - Doesn't support choices that depend on other choices
4. **No Exclusions** - Can't specify that certain options are mutually exclusive
5. **Validation Only** - Dialog only validates counts, not logical validity (e.g., can't choose same ability twice)

## Future Enhancements

Potential improvements for later phases:

1. Support for conditional choices (if X then Y)
2. Exclusion rules (can't pick both X and Y)
3. Custom validation functions
4. Choice dependencies across multiple dialogs
5. Save/restore partial selections
6. Undo/redo functionality
7. Tooltips for options
8. Search/filter for large option lists

## Files

- [`src/components/shared/ChoiceDialog.jsx`](ChoiceDialog.jsx:1) - Main component
- [`src/components/shared/ChoiceDialog.css`](ChoiceDialog.css:1) - Component styles
- `src/components/shared/ChoiceDialog.README.md` - This file
- [`src/utils/choiceDialogUtils.js`](../../utils/choiceDialogUtils.js:1) - Utility functions