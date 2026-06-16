import React from 'react';
import SkillsList from './details/SkillsList';
import SavingThrows from './details/SavingThrows';
import SensesDisplay from './details/SensesDisplay';
import ToolProficiencies from './details/ToolProficiencies';
import LanguagesList from './details/LanguagesList';
import '../PCSheet.css';

/**
 * DetailsTab - Main Details tab container
 * Phase 5-6: Two-column layout (Skills | Saves, Senses, Tools & Languages)
 */
const DetailsTab = ({ character, isEditMode = false }) => {
return (
  <div className={`pc-details-tab pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
    <div className="pc-details-column pc-details-skills-column">
      <SkillsList character={character} />
    </div>
    
    <div className="pc-details-column pc-details-combined-column">
      <SavingThrows character={character} />
      <SensesDisplay character={character} />
      <ToolProficiencies character={character} />
      <LanguagesList character={character} isEditMode={isEditMode} />
    </div>
  </div>
);
};

export default DetailsTab;