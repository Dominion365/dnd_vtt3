import React, { useMemo } from 'react';
import { useCharactermancer } from '../../CharactermancerContext';
import { calculateAbilityModifier, calculateInitialHP, calculateSpeed } from '../../../../utils/characterCalculations';
import Tooltip from './Tooltip';

const CombatStatsPanel = ({ state, onEdit }) => {
  const classData = state.step5_class?.characterClass;
  const speciesData = state.step3_species?.species;
  
  const finalAbilityScores = useMemo(() => {
    // Simplified calculation for display - full impl in utils later
    const baseScores = state.step2_abilityScores?.abilityScores || {};
    const racialBonuses = speciesData?.abilityBonuses || {};
    
    const scores = {};
    ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach(ability => {
      const base = baseScores[ability]?.base || 10;
      const bonus = racialBonuses[ability] || 0;
      scores[ability] = base + bonus;
    });
    return scores;
  }, [state.step2_abilityScores, speciesData]);

  const dexMod = calculateAbilityModifier(finalAbilityScores.dexterity);
  const conMod = calculateAbilityModifier(finalAbilityScores.constitution);

  const hitPoints = useMemo(() => 
    classData ? calculateInitialHP(classData, conMod) : { max: '-', current: '-' }, 
    [classData, conMod]
  );

  const armorClass = 10 + dexMod; // Base AC without equipment
  const initiative = dexMod;
  const speed = useMemo(() => 
    speciesData ? calculateSpeed(speciesData) : { walk: 30 }, 
    [speciesData]
  );
  const proficiencyBonus = '+2'; // Level 1

  return (
    <div className="review-section combat-stats-panel">
      <div className="section-header">
        <h3 className="section-title">Combat Stats</h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit combat stats (derived from other steps)"
          title="Review affected steps"
        >
          ℹ️ Info
        </button>
      </div>
      <div className="combat-stats-grid">
        <div className="combat-stat-item">
          <Tooltip content="Your maximum hit points. At level 1, this is your class hit die maximum + CON modifier.">
            <div className="combat-stat-label">Hit Points</div>
          </Tooltip>
          <div className="combat-stat-value">{hitPoints.max}</div>
        </div>
        <div className="combat-stat-item">
          <Tooltip content="Your Armor Class determines how hard you are to hit. Base 10 + DEX modifier + armor + shield.">
            <div className="combat-stat-label">Armor Class</div>
          </Tooltip>
          <div className="combat-stat-value">{armorClass}</div>
        </div>
        <div className="combat-stat-item">
          <Tooltip content="Initiative determines turn order in combat. Equal to your DEX modifier + any bonuses.">
            <div className="combat-stat-label">Initiative</div>
          </Tooltip>
          <div className="combat-stat-value">{initiative >= 0 ? `+${initiative}` : initiative}</div>
        </div>
        <div className="combat-stat-item">
          <Tooltip content="Your movement speed in feet per turn. Most races have 30 feet walking speed.">
            <div className="combat-stat-label">Speed</div>
          </Tooltip>
          <div className="combat-stat-value">{speed.walk} ft.</div>
        </div>
        <div className="combat-stat-item">
          <Tooltip content="Your proficiency bonus adds to attack rolls, skill checks, and saving throws you're proficient in. +2 at level 1.">
            <div className="combat-stat-label">Prof. Bonus</div>
          </Tooltip>
          <div className="combat-stat-value">{proficiencyBonus}</div>
        </div>
      </div>
    </div>
  );
};

CombatStatsPanel.displayName = 'CombatStatsPanel';

export default CombatStatsPanel;
