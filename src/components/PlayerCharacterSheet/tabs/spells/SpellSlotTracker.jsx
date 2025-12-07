import React from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';

/**
 * SpellSlotTracker - Displays and manages spell slots (1st-9th level)
 * 
 * Features:
 * - Visual slot indicators (○ empty, ● used)
 * - Click to spend/restore individual slots
 * - Long rest button to restore all slots
 * - Shows slots for levels 1-9
 * - Pact Magic support (Warlocks)
 */
const SpellSlotTracker = ({ character }) => {
  const { dispatch } = useGame();

  // Get character settings
  const characterSettings = character.settings?.character || {};
  const autoTrackResources = characterSettings.autoTrackResources !== false;
  const confirmActions = characterSettings.confirmActions || false;

  // Handle spending a spell slot
  const handleSpendSlot = (level) => {
    const slots = character.spellcasting.spellSlots[level];
    if (!slots || slots.current >= slots.max) return; // All slots used

    // Show confirmation if enabled
    if (confirmActions) {
      if (!window.confirm(`Spend a level ${level} spell slot?`)) {
        return;
      }
    }

    dispatch({
      type: 'SPEND_SPELL_SLOT',
      payload: {
        characterId: character.id,
        level
      }
    });
  };

  // Handle restoring a spell slot
  const handleRestoreSlot = (level) => {
    const slots = character.spellcasting.spellSlots[level];
    if (!slots || slots.current === 0) return; // No slots used

    dispatch({
      type: 'RESTORE_SPELL_SLOT',
      payload: {
        characterId: character.id,
        level
      }
    });
  };

  // Handle long rest (restore all spell slots)
  const handleLongRest = () => {
    // Show confirmation if enabled
    if (confirmActions) {
      if (!window.confirm('Restore all spell slots?')) {
        return;
      }
    }

    dispatch({
      type: 'LONG_REST_SPELLS',
      payload: {
        characterId: character.id
      }
    });
  };

  // Handle short rest (for Pact Magic)
  const handleShortRest = () => {
    // Show confirmation if enabled
    if (confirmActions) {
      if (!window.confirm('Restore Pact Magic spell slots?')) {
        return;
      }
    }

    dispatch({
      type: 'SHORT_REST_SPELLS',
      payload: {
        characterId: character.id
      }
    });
  };

  // Check if character has any spell slots
  const hasSpellSlots = Object.values(character.spellcasting.spellSlots || {}).some(
    slot => slot.max > 0
  );

  if (!hasSpellSlots) {
    return null; // No spell slots to display
  }

  // Check if character is a Warlock (Pact Magic)
  const isPactMagic = character.class?.toLowerCase().includes('warlock');

  return (
    <div className="pc-spell-slots">
      <div className="pc-spell-slots-header">
        <h3>Spell Slots</h3>
        <div className="pc-spell-slots-rest-buttons">
          {isPactMagic && (
            <button
              className="pc-short-rest-button"
              onClick={handleShortRest}
              title="Short Rest (restore Pact Magic slots)"
            >
              Short Rest
            </button>
          )}
          <button
            className="pc-long-rest-button"
            onClick={handleLongRest}
            title="Long Rest (restore all spell slots)"
          >
            Long Rest
          </button>
        </div>
      </div>

      <div className="pc-spell-slots-grid">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(level => {
          const slots = character.spellcasting.spellSlots[level];
          
          // Skip levels with no slots
          if (!slots || slots.max === 0) return null;

          const used = slots.current || 0;
          const max = slots.max;
          const available = max - used;

          return (
            <div key={level} className="pc-spell-slot-level">
              <div className="pc-spell-slot-level-label">
                {level}{level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th'}
              </div>
              <div className="pc-spell-slot-indicators">
                {Array.from({ length: max }).map((_, index) => {
                  const isUsed = index < used;
                  return (
                    <button
                      key={index}
                      className={`pc-spell-slot-indicator ${isUsed ? 'used' : 'available'}`}
                      onClick={() => isUsed ? handleRestoreSlot(level) : handleSpendSlot(level)}
                      title={isUsed ? 'Click to restore' : 'Click to spend'}
                    >
                      {isUsed ? '●' : '○'}
                    </button>
                  );
                })}
              </div>
              <div className="pc-spell-slot-count">
                {available}/{max}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SpellSlotTracker;