import React, { useMemo } from 'react';
import { calculateProficiencyBonus } from '../../../../models/PlayerCharacter';

const SpellcastingSection = ({ state, onEdit }) => {
  const classData = state.step5_class?.characterClass;
  
  if (!classData?.spellcasting) {
    return null; // Don't render if no spellcasting
  }

  const spellcastingAbilityName = classData.spellcasting.ability;
  const finalAbilityScores = {}; // Would use shared calculation
  const spellcastingMod = 0; // Placeholder - from ability mod
  const profBonus = calculateProficiencyBonus(1); // Level 1
  const spellSaveDC = 8 + profBonus + spellcastingMod;
  const spellAttackBonus = profBonus + spellcastingMod;

  const cantrips = state.step5_class?.spellcasting?.cantrips || [];
  const spells = state.step5_class?.spellcasting?.spells || [];

  return (
    <div className="review-section spellcasting-section">
      <div className="section-header">
        <h3 className="section-title">
          Spellcasting ({classData.name})
        </h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit spell selection"
          title="Review Class Spellcasting (Step 5)"
        >
          ✏️ Edit
        </button>
      </div>
      
      <div className="spellcasting-stats">
        <div className="stat-row">
          <span className="stat-label">Ability:</span>
          <span className="stat-value">{spellcastingAbilityName}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Spell Save DC:</span>
          <span className="stat-value">{spellSaveDC}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Spell Attack:</span>
          <span className="stat-value">+{spellAttackBonus}</span>
        </div>
      </div>

      <div className="spells-list">
        {cantrips.length > 0 && (
          <div className="spell-group">
            <h4>Cantrips ({cantrips.length})</h4>
            <ul>{cantrips.map((spell, i) => <li key={i}>{spell.name}</li>)}</ul>
          </div>
        )}
        
        {spells.length > 0 && (
          <div className="spell-group">
            <h4>Known Spells ({spells.length})</h4>
            <ul>{spells.map((spell, i) => <li key={i}>{spell.name}</li>)}</ul>
          </div>
        )}
      </div>
    </div>
  );
};

SpellcastingSection.displayName = 'SpellcastingSection';

export default SpellcastingSection;
