import React from 'react';
import {
  parseChoiceLabel,
  formatChoiceSelections,
  extractTraitSummary,
  formatSkillName,
  organizeChoicesByCategory
} from '../../../../utils/characterSummaryCalculations';

const BackgroundSection = ({ background, choices, personalityTraits, onEdit }) => {
  if (!background) {
    return (
      <div className="review-section background-section">
        <div className="section-header">
          <h3 className="section-title">Background</h3>
          <span className="not-selected">Not Selected</span>
        </div>
      </div>
    );
  }

  const feature = background.feature;
  const skillProficiencies = background.skillProficiencies || [];
  const toolProficiencies = background.toolProficiencies || [];
  const languageProficiencies = background.languageProficiencies || [];
  const organizedChoices = organizeChoicesByCategory(choices || {});

  return (
    <div className="review-section background-section">
      <div className="section-header">
        <h3 className="section-title">{background.name}</h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit background selection"
          title="Edit Background (Step 4)"
        >
          ✏️ Edit
        </button>
      </div>
      
      <div className="background-features-grid">
        {/* Feature */}
        {feature && (
          <div className="feature-group">
            <div className="feature-group-header">Feature</div>
            <div className="feature-item">
              <strong>{feature.name}</strong>: {extractTraitSummary(feature)}
            </div>
          </div>
        )}

        {/* Proficiencies */}
        {(skillProficiencies.length > 0 || toolProficiencies.length > 0 || languageProficiencies.length > 0) && (
          <div className="feature-group">
            <div className="feature-group-header">Proficiencies</div>
            <ul className="proficiency-list">
              {skillProficiencies.map((skillSet, index) => (
                Object.entries(skillSet).map(([skill, proficient]) => proficient && (
                  <li key={`${skill}-${index}`}>{formatSkillName(skill)}</li>
                ))
              ))}
              {toolProficiencies.map((tool, index) => (
                <li key={`tool-${index}`}>
                  {typeof tool === 'string' ? tool : (typeof tool === 'object' ? Object.keys(tool).join(', ') : String(tool))}
                </li>
              ))}
              {languageProficiencies.map((lang, index) => (
                <li key={`lang-${index}`}>{lang}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Skills & Tools Choices */}
        {(Object.keys(organizedChoices.skills).length > 0 || Object.keys(organizedChoices.other).length > 0) && (
          <div className="feature-group">
            <div className="feature-group-header">Your Selections</div>
            <ul className="choice-list">
              {Object.entries(organizedChoices.skills).map(([choiceId, choice]) => (
                <li key={choiceId}>
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
              {Object.entries(organizedChoices.other).map(([choiceId, choice]) => (
                <li key={choiceId}>
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Equipment Choices */}
        {Object.keys(organizedChoices.equipment).length > 0 && (
          <div className="feature-group">
            <div className="feature-group-header">Equipment Selections</div>
            <ul className="choice-list">
              {Object.entries(organizedChoices.equipment).map(([choiceId, choice]) => (
                <li key={choiceId}>
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Personality Traits */}
        {personalityTraits && (
          <div className="feature-group">
            <div className="feature-group-header">Personality</div>
            <ul className="personality-list">
              {[
                { label: 'Trait', value: personalityTraits.personalityTrait },
                { label: 'Ideal', value: personalityTraits.ideal },
                { label: 'Bond', value: personalityTraits.bond },
                { label: 'Flaw', value: personalityTraits.flaw }
              ].map(({ label, value }, index) => value && (
                <li key={index}><strong>{label}:</strong> {value}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

BackgroundSection.displayName = 'BackgroundSection';

export default BackgroundSection;
