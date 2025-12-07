import React from 'react';
import {
  formatSkillName,
  formatAbilityName
} from '../../../../utils/characterSummaryCalculations';

const ProficienciesSection = ({ state, onEdit }) => {
  // Simple aggregation for display - full compilation in utils later
  const proficiencies = {
    armor: [],
    weapons: [],
    tools: [],
    languages: ['Common'],
    saves: [],
    skills: []
  };

  // Class proficiencies
  const classData = state.step5_class?.characterClass;
  if (classData?.proficiencies) {
    proficiencies.armor = classData.proficiencies.armor || [];
    proficiencies.weapons = classData.proficiencies.weapons || [];
    proficiencies.saves = classData.proficiencies.saves || [];
  }

  // Race proficiencies (simplified)
  const raceData = state.step3_species?.species;
  if (raceData?.proficiencies) {
    proficiencies.languages = [...proficiencies.languages, ...(raceData.proficiencies.languages || [])];
  }

  // Background skills (simplified)
  const bgData = state.step4_background?.background;
  if (bgData?.skillProficiencies) {
    bgData.skillProficiencies.forEach(skillSet => {
      Object.keys(skillSet).forEach(skill => {
        if (skillSet[skill]) proficiencies.skills.push(skill);
      });
    });
  }
  proficiencies.skills = [...new Set(proficiencies.skills.concat(state.step5_class?.skills || []))];

  return (
    <div className="review-section proficiencies-section">
      <div className="section-header">
        <h3 className="section-title">Proficiencies</h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Review proficiency sources"
          title="Proficiencies from Race, Class, Background"
        >
          ℹ️ Info
        </button>
      </div>
      
      <div className="proficiencies-grid">
        <div className="proficiency-category">
          <h4>Saving Throws</h4>
          <ul>
            {proficiencies.saves.length > 0
              ? proficiencies.saves.map((save, i) => <li key={i}>{formatAbilityName(save)}</li>)
              : <li><em>None</em></li>
            }
          </ul>
        </div>
        
        <div className="proficiency-category">
          <h4>Skills</h4>
          <ul>
            {proficiencies.skills.length > 0
              ? proficiencies.skills.map((skill, i) => <li key={i}>{formatSkillName(skill)}</li>)
              : <li><em>None</em></li>
            }
          </ul>
        </div>
        
        <div className="proficiency-category">
          <h4>Armor</h4>
          <ul>
            {proficiencies.armor.length > 0
              ? proficiencies.armor.map((armor, i) => <li key={i}>{armor}</li>)
              : <li><em>None</em></li>
            }
          </ul>
        </div>
        
        <div className="proficiency-category">
          <h4>Weapons</h4>
          <ul>
            {proficiencies.weapons.length > 0
              ? proficiencies.weapons.map((weapon, i) => <li key={i}>{weapon}</li>)
              : <li><em>None</em></li>
            }
          </ul>
        </div>
        
        <div className="proficiency-category">
          <h4>Languages</h4>
          <ul>
            {proficiencies.languages.length > 0
              ? proficiencies.languages.map((lang, i) => <li key={i}>{lang}</li>)
              : <li><em>None</em></li>
            }
          </ul>
        </div>
      </div>
    </div>
  );
};

ProficienciesSection.displayName = 'ProficienciesSection';

export default ProficienciesSection;
