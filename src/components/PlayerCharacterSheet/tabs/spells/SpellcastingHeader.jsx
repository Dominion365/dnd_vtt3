import React from 'react';
import { 
  calculateSpellSaveDC, 
  calculateSpellAttackBonus,
  calculateAbilityModifier,
  getTotalAbilityScore
} from '../../../../models/PlayerCharacter';
import '../../PCSheet.css';

/**
 * SpellcastingHeader - Displays spellcasting stats
 * 
 * Features:
 * - Spellcasting ability
 * - Spell save DC (auto-calculated)
 * - Spell attack bonus (auto-calculated)
 * - Prepared spells count (for preparation classes)
 */
const SpellcastingHeader = ({ character }) => {
  const spellcasting = character.spellcasting;
  
  if (!spellcasting || !spellcasting.ability) {
    return null;
  }

  // Calculate spell save DC and attack bonus
  const spellSaveDC = calculateSpellSaveDC(character);
  const spellAttackBonus = calculateSpellAttackBonus(character);

  // Get spellcasting ability modifier
  const abilityScoreData = character.abilityScores?.[spellcasting.ability];
  const abilityScore = abilityScoreData ? getTotalAbilityScore(abilityScoreData) : 10;
  const abilityMod = calculateAbilityModifier(abilityScore);

  // Format ability name
  const abilityName = spellcasting.ability.charAt(0).toUpperCase() + 
    spellcasting.ability.slice(1, 3).toUpperCase();

  // Count prepared spells (exclude cantrips)
  const preparedSpells = spellcasting.preparedSpells || [];
  const preparedCount = preparedSpells.filter(spellId => {
    const spell = spellcasting.knownSpells.find(s => s.id === spellId);
    return spell && spell.level > 0;
  }).length;

  // Calculate max prepared spells (ability mod + level, minimum 1)
  const maxPreparedSpells = Math.max(1, abilityMod + character.level);

  // Determine if this is a preparation class
  const preparationClasses = ['wizard', 'cleric', 'druid', 'paladin', 'artificer'];
  const isPreparationClass = preparationClasses.some(
    cls => character.class?.toLowerCase().includes(cls)
  );

  return (
    <div className="pc-spellcasting-header">
      <div className="pc-spellcasting-stats">
        <div className="pc-spellcasting-stat">
          <div className="pc-spellcasting-stat-label">Spellcasting</div>
          <div className="pc-spellcasting-stat-value">{abilityName}</div>
        </div>

        <div className="pc-spellcasting-stat">
          <div className="pc-spellcasting-stat-label">Spell Save DC</div>
          <div className="pc-spellcasting-stat-value">{spellSaveDC}</div>
        </div>

        <div className="pc-spellcasting-stat">
          <div className="pc-spellcasting-stat-label">Spell Attack</div>
          <div className="pc-spellcasting-stat-value">
            {spellAttackBonus >= 0 ? '+' : ''}{spellAttackBonus}
          </div>
        </div>

        {isPreparationClass && (
          <div className="pc-spellcasting-stat">
            <div className="pc-spellcasting-stat-label">Prepared</div>
            <div className="pc-spellcasting-stat-value">
              {preparedCount}/{maxPreparedSpells}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpellcastingHeader;