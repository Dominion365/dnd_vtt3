import React from 'react';
import AbilityScore from './AbilityScore';

/**
 * AbilityScores - Container for all 6 ability score boxes
 * Displays STR, DEX, CON, INT, WIS, CHA in a grid layout
 */
const AbilityScores = ({ character }) => {
  // Define ability scores in standard D&D order
  const abilities = [
    { key: 'strength', name: 'STRENGTH', shortName: 'STR' },
    { key: 'dexterity', name: 'DEXTERITY', shortName: 'DEX' },
    { key: 'constitution', name: 'CONSTITUTION', shortName: 'CON' },
    { key: 'intelligence', name: 'INTELLIGENCE', shortName: 'INT' },
    { key: 'wisdom', name: 'WISDOM', shortName: 'WIS' },
    { key: 'charisma', name: 'CHARISMA', shortName: 'CHA' }
  ];
  
  return (
    <div className={`pc-ability-scores-container pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
      <div className="pc-ability-scores-grid">
        {abilities.map(ability => (
          <AbilityScore
            key={ability.key}
            abilityKey={ability.key}
            abilityData={character.abilityScores?.[ability.key] || { base: 10, bonus: 0 }}
            abilityName={ability.name}
            character={character}
          />
        ))}
      </div>
    </div>
  );
};

export default AbilityScores;