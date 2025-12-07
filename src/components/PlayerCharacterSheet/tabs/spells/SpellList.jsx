import React from 'react';
import SpellCard from './SpellCard';
import '../../PCSheet.css';

/**
 * SpellList - Displays spells grouped by level
 * 
 * Features:
 * - Collapsible spell level sections
 * - Shows spell count per level
 * - Displays remaining spell slots
 * - Groups spells by level (Cantrips, 1st-9th)
 */
const SpellList = ({ level, spells, character, expanded, onToggle, onSpellClick }) => {
  // Format level name
  const getLevelName = (level) => {
    if (level === 0) return 'Cantrips';
    const suffix = level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th';
    return `${level}${suffix} Level`;
  };

  // Get spell slots info for this level
  const getSlotsInfo = (level) => {
    if (level === 0) return null; // Cantrips don't use slots
    
    const slots = character.spellcasting.spellSlots[level];
    if (!slots || slots.max === 0) return null;
    
    const used = slots.current || 0;
    const available = slots.max - used;
    
    return `${available} slot${available !== 1 ? 's' : ''} remaining`;
  };

  const levelName = getLevelName(level);
  const slotsInfo = getSlotsInfo(level);
  const spellCount = spells.length;

  // Determine if this is a preparation class
  const preparationClasses = ['wizard', 'cleric', 'druid', 'paladin', 'artificer'];
  const isPreparationClass = preparationClasses.some(
    cls => character.class?.toLowerCase().includes(cls)
  );

  return (
    <div className="pc-spell-list">
      <div className="pc-spell-list-header" onClick={onToggle}>
        <div className="pc-spell-list-toggle">
          <span className="pc-spell-list-arrow">{expanded ? '▼' : '▶'}</span>
          <span className="pc-spell-list-title">
            {levelName} ({spellCount})
          </span>
        </div>
        {slotsInfo && (
          <div className="pc-spell-list-slots-info">
            {slotsInfo}
          </div>
        )}
      </div>

      {expanded && (
        <div className="pc-spell-list-spells">
          {spells.length === 0 ? (
            <div className="pc-spell-list-empty">
              No spells at this level
            </div>
          ) : (
            spells.map(spell => (
              <SpellCard
                key={spell.id}
                spell={spell}
                character={character}
                isPreparationClass={isPreparationClass}
                onSpellClick={onSpellClick}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default SpellList;