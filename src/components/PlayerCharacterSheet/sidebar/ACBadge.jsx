import React, { useState, useMemo } from 'react';
import { calculateAC, calculateAbilityModifier, getTotalAbilityScore } from '../../../models/PlayerCharacter';
import BonusBreakdown from '../BonusBreakdown';
import { CharacterCalculator } from '../../../utils/characterCalculator';

/**
 * ACBadge - Display AC with config button and hover tooltip
 * Shows AC calculation breakdown on hover
 */
const ACBadge = ({ character }) => {
  const [showTooltip, setShowTooltip] = useState(false);
  
  // Memoize AC calculation
  const ac = useMemo(() => calculateAC(character), [character]);
  const dexMod = useMemo(() => {
    if (!character.abilityScores?.dexterity) return 0;
    return calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity));
  }, [character.abilityScores?.dexterity]);
  
  // Handle config button click (placeholder for now)
  const handleConfigClick = (e) => {
    e.stopPropagation();
    // TODO: Implement AC configuration dialog in future enhancement
  };
  
  // Build AC formula for tooltip
  const getACFormula = () => {
    const parts = [];
    
    // Base AC calculation
    if (character.armorClass?.base) {
      parts.push(`Base ${character.armorClass.base}`);
    } else {
      parts.push(`10 + DEX(${dexMod >= 0 ? '+' : ''}${dexMod})`);
    }
    
    // Shield bonus
    if (character.armorClass?.shield) {
      parts.push(`Shield(+${character.armorClass.shield})`);
    }
    
    // Misc bonuses
    if (character.armorClass?.bonus) {
      parts.push(`Bonus(+${character.armorClass.bonus})`);
    }
    
    return parts.join(' + ');
  };
  
  // Get AC breakdown for tooltip
  const breakdown = useMemo(() => CharacterCalculator.getStatBreakdown(character, 'ac'), [character]);
  
  return (
    <div
      className="pc-sidebar-ac-badge"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      aria-label={`Armor Class: ${ac}`}
    >
      <div className="pc-sidebar-ac-value">
        <span className="pc-sidebar-ac-number" aria-hidden="true">{ac}</span>
        <span className="pc-sidebar-ac-label">AC</span>
      </div>
      
      <BonusBreakdown
        breakdown={breakdown}
        statName="Armor Class"
        show={showTooltip}
      />
    </div>
  );
};

export default ACBadge;