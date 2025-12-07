import React from 'react';
import {
  parseChoiceLabel,
  formatChoiceSelections,
  parseSize,
  extractTraitSummary,
  organizeChoicesByCategory
} from '../../../../utils/characterSummaryCalculations';

const RacialTraitsSection = ({ species, subrace, choices, onEdit }) => {
  if (!species) {
    return (
      <div className="review-section racial-traits-section">
        <div className="section-header">
          <h3 className="section-title">Racial Traits</h3>
          <span className="not-selected">Not Selected</span>
        </div>
      </div>
    );
  }

  const traits = species.traits || species.entries || [];
  const size = parseSize(species.size || 'Medium');
  const speed = species.speed?.walk || 30;
  const languages = species.languageProficiencies || [];
  const organizedChoices = organizeChoicesByCategory(choices || {});

  return (
    <div className="review-section racial-traits-section">
      <div className="section-header">
        <h3 className="section-title">
          {species.name} {subrace ? `(${subrace})` : ''} Traits
        </h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit race selection"
          title="Edit Race/Species (Step 3)"
        >
          ✏️ Edit
        </button>
      </div>
      
      <div className="traits-grid">
        {/* Basic Traits */}
        <div className="trait-group">
          <div className="trait-group-header">Core Traits</div>
          <ul className="trait-list">
            <li>Size: {size}</li>
            <li>Speed: {speed} ft.</li>
            {traits.slice(0, 3).map((trait, index) => (
              <li key={index} className="trait-item">
                <strong>{trait.name}</strong>: {extractTraitSummary(trait)}
              </li>
            ))}
          </ul>
        </div>

        {/* Core Choices */}
        {Object.keys(organizedChoices.core).length > 0 && (
          <div className="trait-group">
            <div className="trait-group-header">Core Selections</div>
            <ul className="trait-list">
              {Object.entries(organizedChoices.core).map(([choiceId, choice]) => (
                <li key={choiceId} className="trait-item">
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Skills & Feats */}
        {(Object.keys(organizedChoices.skills).length > 0 || Object.keys(organizedChoices.feats).length > 0) && (
          <div className="trait-group">
            <div className="trait-group-header">Abilities & Skills</div>
            <ul className="trait-list">
              {Object.entries(organizedChoices.skills).map(([choiceId, choice]) => (
                <li key={choiceId} className="trait-item">
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
              {Object.entries(organizedChoices.feats).map(([choiceId, choice]) => (
                <li key={choiceId} className="trait-item">
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Other Choices */}
        {Object.keys(organizedChoices.other).length > 0 && (
          <div className="trait-group">
            <div className="trait-group-header">Additional Selections</div>
            <ul className="trait-list">
              {Object.entries(organizedChoices.other).map(([choiceId, choice]) => (
                <li key={choiceId} className="trait-item">
                  <strong>{parseChoiceLabel(choiceId)}:</strong> {formatChoiceSelections(choice)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

RacialTraitsSection.displayName = 'RacialTraitsSection';

export default RacialTraitsSection;
