/**
 * Example usage of ChoiceDialog component
 * 
 * This file demonstrates various use cases for the ChoiceDialog component.
 * It is not part of the production code but serves as documentation and testing reference.
 */

import React, { useState } from 'react';
import ChoiceDialog from './ChoiceDialog';

const ChoiceDialogExample = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState(null);

  // Example 1: Half-Elf racial choices
  const halfElfChoices = [
    {
      id: 'half-elf-ability-1',
      type: 'ability',
      label: 'Ability Score Increase',
      options: ['STR', 'DEX', 'CON', 'INT', 'WIS'],
      count: 2,
      required: true
    },
    {
      id: 'half-elf-skill',
      type: 'skill',
      label: 'Skill Versatility',
      options: ['Athletics', 'Acrobatics', 'Stealth', 'Sleight of Hand', 
                'Arcana', 'History', 'Investigation', 'Nature', 'Religion',
                'Animal Handling', 'Insight', 'Medicine', 'Perception', 'Survival',
                'Deception', 'Intimidation', 'Performance', 'Persuasion'],
      count: 2,
      required: true
    }
  ];

  // Example 2: Skilled feat
  const skilledFeatChoices = [
    {
      id: 'skilled-proficiency',
      type: 'skill',
      label: 'Choose Skills or Tools',
      options: ['Athletics', 'Acrobatics', 'Stealth', 'Investigation', 'Perception',
                "Thieves' Tools", "Smith's Tools", "Alchemist's Supplies"],
      count: 3,
      required: true
    }
  ];

  // Example 3: Background with language choice
  const backgroundChoices = [
    {
      id: 'background-language',
      type: 'language',
      label: 'Additional Language',
      options: ['Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'],
      count: 1,
      required: true
    }
  ];

  // Example 4: Complex multi-choice scenario
  const complexChoices = [
    {
      id: 'ability-choice',
      type: 'ability',
      label: 'Primary Ability Increase',
      options: ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'],
      count: 1,
      required: true
    },
    {
      id: 'skill-choice',
      type: 'skill',
      label: 'Skill Proficiencies',
      options: ['Athletics', 'Acrobatics', 'Stealth', 'Sleight of Hand'],
      count: 2,
      required: true
    },
    {
      id: 'tool-choice',
      type: 'tool',
      label: 'Tool Proficiency',
      options: ["Thieves' Tools", "Disguise Kit", "Forgery Kit"],
      count: 1,
      required: false
    }
  ];

  const handleConfirm = (choices) => {
    console.log('Choices confirmed:', choices);
    setResult(choices);
    setIsOpen(false);
  };

  const handleClose = () => {
    console.log('Dialog cancelled');
    setIsOpen(false);
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>ChoiceDialog Examples</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>Example Scenarios:</h2>
        <button onClick={() => setIsOpen(true)}>
          Open Half-Elf Choices
        </button>
      </div>

      {result && (
        <div style={{ 
          marginTop: '20px', 
          padding: '15px', 
          background: '#f0f0f0', 
          borderRadius: '8px' 
        }}>
          <h3>Last Result:</h3>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}

      <ChoiceDialog
        isOpen={isOpen}
        onClose={handleClose}
        onConfirm={handleConfirm}
        choices={halfElfChoices}
        source="Half-Elf (Race)"
        description="Half-elves share the versatility of their human heritage and the grace of their elven ancestry. Choose two ability scores to increase and two skills you are proficient in."
      />
    </div>
  );
};

export default ChoiceDialogExample;

/**
 * INTEGRATION NOTES FOR FUTURE PHASES:
 * 
 * 1. The component returns choices in this format:
 * {
 *   'choice-id-1': {
 *     type: 'ability',
 *     selections: ['STR', 'DEX']
 *   },
 *   'choice-id-2': {
 *     type: 'skill',
 *     selections: ['Athletics', 'Stealth']
 *   }
 * }
 * 
 * 2. To convert these to bonus objects for the bonus engine:
 * 
 * choices['half-elf-ability-1'].selections.forEach(ability => {
 *   bonuses.push({
 *     id: `half-elf-${ability.toLowerCase()}`,
 *     source: 'Half-Elf',
 *     sourceType: 'race',
 *     type: 'ability',
 *     target: ability,
 *     value: 1
 *   });
 * });
 * 
 * 3. Usage in Charactermancer:
 * 
 * const [showChoiceDialog, setShowChoiceDialog] = useState(false);
 * const [pendingChoices, setPendingChoices] = useState(null);
 * 
 * const handleRaceSelected = (race) => {
 *   if (race.choices) {
 *     setPendingChoices(race.choices);
 *     setShowChoiceDialog(true);
 *   }
 * };
 * 
 * const handleChoicesConfirmed = (choices) => {
 *   // Convert choices to bonuses and apply to character
 *   const bonuses = convertChoicesToBonuses(choices);
 *   applyBonusesToCharacter(bonuses);
 *   setShowChoiceDialog(false);
 * };
 * 
 * <ChoiceDialog
 *   isOpen={showChoiceDialog}
 *   onClose={() => setShowChoiceDialog(false)}
 *   onConfirm={handleChoicesConfirmed}
 *   choices={pendingChoices}
 *   source={selectedRace.name}
 * />
 */