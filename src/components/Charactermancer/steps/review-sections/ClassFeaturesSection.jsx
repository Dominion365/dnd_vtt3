import React from 'react';
import {
  parseChoiceLabel,
  formatChoiceSelections,
  extractTraitSummary,
  formatSkillName,
  organizeChoicesByCategory
} from '../../../../utils/characterSummaryCalculations';

const ClassFeaturesSection = ({ characterClass, skills, choices, lineage, onEdit }) => {
  if (!characterClass) {
    return (
      <div className="review-section class-features-section">
        <div className="section-header">
          <h3 className="section-title">Class Features</h3>
          <span className="not-selected">Not Selected</span>
        </div>
      </div>
    );
  }

  const features = characterClass.features || [];
  const hitDice = characterClass.hitDice || 'd8';
  const proficiencies = characterClass.proficiencies || {};
  const spellcasting = characterClass.spellcasting;
  const organizedChoices = organizeChoicesByCategory(choices || {});

  return (
    <div className="review-section class-features-section">
      <div className="section-header">
        <h3 className="section-title">
          {characterClass.name} {lineage ? `(${lineage})` : ''} Level 1
        </h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit class selection"
          title="Edit Class (Step 5)"
        >
          ✏️ Edit
        </button>
      </div>
      
      <div className="class-features-grid">
        {/* Hit Dice & Proficiencies */}
        <div className="feature-group">
          <div className="feature-group-header">Core Features</div>
          <ul className="feature-list">
            <li>Hit Dice: 1{hitDice}</li>
            {features.slice(0, 3).map((feature, index) => (
              <li key={index} className="feature-item">
                <strong>{feature.name}</strong>: {extractTraitSummary(feature)}
              </li>
            ))}
          </ul>
        </div>

        {/* Skills Selected */}
        {skills && skills.length > 0 && (
          <div className="feature-group">
            <div className="feature-group-header">Skills ({skills.length})</div>
            <ul className="skill-list">
              {skills.map((skill, index) => (
                <li key={index}>{formatSkillName(skill)}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Core Choices (Fighting Style, etc.) */}
        {Object.keys(organizedChoices.core).length > 0 && (
          <div className="feature-group">
            <div className="feature-group-header">Class Options</div>
            <ul className="choice-list">
              {Object.entries(organizedChoices.core).map(([choiceId, choice]) => (
                <li key={choiceId}>
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Spells & Cantrips */}
        {Object.keys(organizedChoices.spells).length > 0 && (
          <div className="feature-group">
            <div className="feature-group-header">Spellcasting Choices</div>
            <ul className="choice-list">
              {Object.entries(organizedChoices.spells).map(([choiceId, choice]) => (
                <li key={choiceId}>
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Other Choices */}
        {Object.keys(organizedChoices.other).length > 0 && (
          <div className="feature-group">
            <div className="feature-group-header">Additional Options</div>
            <ul className="choice-list">
              {Object.entries(organizedChoices.other).map(([choiceId, choice]) => (
                <li key={choiceId}>
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {spellcasting && (
          <div className="feature-group">
            <div className="feature-group-header">Spellcasting</div>
            <ul className="feature-list">
              <li><strong>Ability:</strong> {formatSkillName(spellcasting.ability)}</li>
              {spellcasting.preparedCaster && (
                <li><strong>Type:</strong> Prepared Caster</li>
              )}
              {spellcasting.ritualCaster && (
                <li><strong>Rituals:</strong> Can cast rituals</li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

ClassFeaturesSection.displayName = 'ClassFeaturesSection';

export default ClassFeaturesSection;
