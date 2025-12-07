import React, { useState } from 'react';
import BonusBreakdown from './BonusBreakdown';

/**
 * BonusBadge - Small info icon that displays bonus sources on hover
 * Shows a tooltip with detailed breakdown of all bonuses for a stat
 * Enhanced to work with the new bonus system
 *
 * @param {Array} bonuses - Array of bonus source objects from getBonusSources()
 * @param {string} statName - Display name of the stat
 * @param {Object} character - Character object for additional context
 * @param {boolean} showDetails - Whether to show detailed breakdown
 */
const BonusBadge = ({ bonuses, statName, character, showDetails = true }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  // Don't render if no bonuses
  if (!bonuses || bonuses.length === 0) {
    return null;
  }

  // Calculate total bonus value with better handling of different types
  const totalBonus = bonuses.reduce((sum, bonus) => {
    let value = 0;
    if (typeof bonus.value === 'number') {
      value = bonus.value;
    } else if (typeof bonus.value === 'string' && bonus.value.includes('+')) {
      // Handle string bonuses like "+2" or "proficient"
      const numMatch = bonus.value.match(/(\d+)/);
      value = numMatch ? parseInt(numMatch[1]) : 0;
    }
    return sum + value;
  }, 0);

  // Group bonuses by source type for better organization
  const bonusesByType = bonuses.reduce((groups, bonus) => {
    if (!groups[bonus.sourceType]) {
      groups[bonus.sourceType] = [];
    }
    groups[bonus.sourceType].push(bonus);
    return groups;
  }, {});

  // Convert bonuses array to enhanced breakdown format
  const breakdown = {
    base: getBaseValue(character, statName),
    total: totalBonus,
    bonuses: bonuses.map(bonus => ({
      value: bonus.value,
      source: bonus.source,
      sourceType: bonus.sourceType,
      timestamp: bonus.timestamp,
      stackable: bonus.stackable || false
    })),
    byType: bonusesByType,
    character
  };

  // Determine badge color based on bonus types
  const getBadgeColor = () => {
    const hasRace = bonusesByType.race && bonusesByType.race.length > 0;
    const hasClass = bonusesByType.class && bonusesByType.class.length > 0;
    const hasBackground = bonusesByType.background && bonusesByType.background.length > 0;
    
    if (hasRace && hasClass && hasBackground) {
      return '#28a745'; // Green - all sources
    } else if (hasRace || hasClass || hasBackground) {
      return '#17a2b8'; // Blue - some sources
    } else {
      return '#6c757d'; // Gray - no major sources
    }
  };

  // Get bonus summary text
  const getSummaryText = () => {
    const sourceTypes = Object.keys(bonusesByType);
    const count = bonuses.length;
    
    if (count === 1) {
      return `${sourceTypes[0]} bonus`;
    } else if (count <= 3) {
      return `${count} bonuses`;
    } else {
      return `${count} total bonuses`;
    }
  };

  return (
    <span
      className="bonus-badge enhanced"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      style={{
        position: 'relative',
        cursor: 'pointer',
        marginLeft: '4px',
        fontSize: '0.9em',
        opacity: 0.8,
        userSelect: 'none',
        color: getBadgeColor(),
        fontWeight: totalBonus > 0 ? 'bold' : 'normal'
      }}
      title={`${getSummaryText()} from ${Object.keys(bonusesByType).join(', ')}`}
    >
      {totalBonus > 0 ? `+${totalBonus}` : 'ℹ️'}
      {showTooltip && showDetails && (
        <BonusBreakdown
          breakdown={breakdown}
          statName={statName}
          show={true}
        />
      )}
    </span>
  );
};

/**
 * Helper function to get base value for a stat
 */
function getBaseValue(character, statName) {
  if (!character) return 0;
  
  // Handle ability scores
  if (character.abilityScores && character.abilityScores[statName]) {
    return character.abilityScores[statName].base || 10;
  }
  
  // Handle skills
  if (character.skills && character.skills[statName]) {
    const skill = character.skills[statName];
    const abilityMod = Math.floor((getBaseValue(character, skill.ability) - 10) / 2);
    return abilityMod;
  }
  
  // Handle saving throws
  if (character.savingThrows && character.savingThrows[statName]) {
    const abilityMod = Math.floor((getBaseValue(character, statName) - 10) / 2);
    return abilityMod;
  }
  
  return 0;
}

export default BonusBadge;