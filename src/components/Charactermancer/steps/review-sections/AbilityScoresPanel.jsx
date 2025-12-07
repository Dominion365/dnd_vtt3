import React from 'react';
import { calculateAbilityModifier } from '../../../../models/PlayerCharacter';
import Tooltip from './Tooltip';

const ABILITY_ORDER = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
const ABILITY_LABELS = {
  strength: 'STR',
  dexterity: 'DEX',
  constitution: 'CON',
  intelligence: 'INT',
  wisdom: 'WIS',
  charisma: 'CHA'
};

const AbilityScoresPanel = ({ abilityScores, onEdit }) => {
  return (
    <div className="review-section ability-scores-panel">
      <div className="section-header">
        <h3 className="section-title">Ability Scores</h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit ability scores"
          title="Edit Ability Scores (Step 2)"
        >
          ✏️ Edit
        </button>
      </div>
      <div className="ability-scores-grid">
        {ABILITY_ORDER.map(ability => {
          const data = abilityScores?.[ability];
          if (!data) return null;
          
          const baseScore = Number(data.base) || 10;
          const bonusScore = Number(data.bonus) || 0;
          const totalScore = baseScore + bonusScore;
          const modifier = calculateAbilityModifier(totalScore);
          
          const abilityDescriptions = {
            strength: "Physical power for melee attacks, jumping, and carrying capacity.",
            dexterity: "Agility for ranged attacks, AC, initiative, and stealth.",
            constitution: "Health and stamina for hit points and concentration.",
            intelligence: "Reasoning for knowledge skills and wizard spellcasting.",
            wisdom: "Awareness for perception, insight, and cleric spellcasting.",
            charisma: "Force of personality for social skills and sorcerer spellcasting."
          };

          return (
            <div key={ability} className="ability-score-box">
              <Tooltip content={abilityDescriptions[ability]}>
                <div className="ability-score-label">{ABILITY_LABELS[ability]}</div>
              </Tooltip>
              <div className="ability-score-value">{totalScore}</div>
              <div className="ability-score-modifier">
                {isNaN(modifier) ? '+0' : (modifier >= 0 ? `+${modifier}` : `${modifier}`)}
              </div>
              {bonusScore !== 0 && (
                <Tooltip content="Base score + racial bonus" position="bottom">
                  <div className="ability-breakdown">
                    <small>{baseScore} ({bonusScore > 0 ? `+${bonusScore}` : bonusScore})</small>
                  </div>
                </Tooltip>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

AbilityScoresPanel.displayName = 'AbilityScoresPanel';

export default AbilityScoresPanel;
