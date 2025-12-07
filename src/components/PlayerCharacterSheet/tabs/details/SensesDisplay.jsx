import React from 'react';
import { calculateSkillModifier, calculatePassiveScore } from '../../../../models/PlayerCharacter';
import '../../PCSheet.css';

/**
 * SensesDisplay - Display passive perception, investigation, insight, and special senses
 * Phase 5-6: Details Tab
 */
const SensesDisplay = ({ character }) => {
  // Calculate passive scores (10 + skill modifier)
  const passivePerception = calculatePassiveScore(character, 'perception');
  const passiveInvestigation = calculatePassiveScore(character, 'investigation');
  const passiveInsight = calculatePassiveScore(character, 'insight');

  // Get special senses (darkvision, blindsight, etc.)
  const specialSenses = character.senses || [];

  return (
    <div className="pc-senses-display">
      <div className="pc-senses-header">
        <h3>Senses</h3>
      </div>
      <div className="pc-senses-items">
        <div className="pc-sense-row">
          <span className="pc-sense-label">Passive Perception</span>
          <span className="pc-sense-value">{passivePerception}</span>
        </div>
        <div className="pc-sense-row">
          <span className="pc-sense-label">Passive Investigation</span>
          <span className="pc-sense-value">{passiveInvestigation}</span>
        </div>
        <div className="pc-sense-row">
          <span className="pc-sense-label">Passive Insight</span>
          <span className="pc-sense-value">{passiveInsight}</span>
        </div>
        
        {specialSenses.length > 0 && (
          <>
            <div className="pc-senses-divider" />
            <div className="pc-senses-special-header">Special Senses</div>
            {specialSenses.map((sense, index) => (
              <div key={index} className="pc-sense-row special">
                <span className="pc-sense-label">{sense.type}</span>
                <span className="pc-sense-value">{sense.range} ft.</span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default SensesDisplay;