import React, { useState } from 'react';
import { useGame } from '../../../context/GameContext';
import SpellcastingHeader from './spells/SpellcastingHeader';
import SpellSlotTracker from './spells/SpellSlotTracker';
import SpellList from './spells/SpellList';
import AddSpellDialog from './spells/AddSpellDialog';
import CompendiumItemModal from '../../Compendium/CompendiumItemModal'; // Updated import
import DropZone from '../../shared/DropZone';
import { transformCompendiumSpell } from '../../../utils/compendiumTransformers';
import '../PCSheet.css';

/**
 * SpellsTab - Main Spells tab component
 * Phase 6: Spellcasting interface with drag-and-drop integration
 *
 * Features:
 * - Spellcasting stats (DC, attack bonus)
 * - Spell slot tracking (1st-9th level)
 * - Spell lists by level (cantrips, 1st-9th)
 * - Spell preparation system
 * - Spell casting with slot consumption
 * - Drag-and-drop from compendium (integrated into list)
 */
const SpellsTab = ({ character }) => {
  const { dispatch } = useGame();
  const [showAddSpell, setShowAddSpell] = useState(false);
  const [selectedSpell, setSelectedSpell] = useState(null);
  const [expandedLevels, setExpandedLevels] = useState({
    0: true, // Cantrips always expanded by default
    1: true,
    2: false,
    3: false,
    4: false,
    5: false,
    6: false,
    7: false,
    8: false,
    9: false
  });

  // Check if character is a spellcaster
  const isSpellcaster = character.spellcasting && character.spellcasting.ability;

  /**
   * Handle dropping spells from compendium
   */
  const handleSpellDrop = (droppedSpell) => {
    console.log('[SpellsTab] Spell dropped:', droppedSpell);

    // Transform compendium spell to character format
    const characterSpell = transformCompendiumSpell(droppedSpell);
    
    if (!characterSpell) {
      console.error('[SpellsTab] Failed to transform spell');
      return;
    }

    // Add spell to character's known spells
    dispatch({
      type: 'ADD_SPELL',
      payload: {
        characterId: character.id,
        spell: characterSpell
      }
    });

    console.log(`[SpellsTab] Added ${characterSpell.name} to known spells`);
  };

  if (!isSpellcaster) {
    return (
      <div className="pc-spells-tab">
        <div className="pc-tab-placeholder">
          <p>This character is not a spellcaster.</p>
          <p>Set a spellcasting ability in character configuration to enable spells.</p>
        </div>
      </div>
    );
  }

  // Group spells by level
  const spellsByLevel = {};
  for (let level = 0; level <= 9; level++) {
    spellsByLevel[level] = character.spellcasting.knownSpells.filter(
      spell => spell.level === level
    );
  }

  // Toggle spell level expansion
  const toggleLevel = (level) => {
    setExpandedLevels(prev => ({
      ...prev,
      [level]: !prev[level]
    }));
  };

  // Handle spell click for details
  const handleSpellClick = (spell) => {
    // Try to use original compendium source if available
    if (spell._compendiumSource && spell._compendiumSource.original) {
      setSelectedSpell(spell._compendiumSource.original);
    } else {
      // Construct a temporary compendium-like object for manual spells
      // CompendiumItemModal expects specific fields like entries (array), time (array), etc.
      setSelectedSpell({
        name: spell.name,
        level: spell.level,
        school: spell.school,
        time: [spell.castingTime], // Wrap in array as modal expects
        range: spell.range, // might be string or object
        components: spell.components,
        duration: [ { type: 'timed', duration: { type: 'unknown', amount: spell.duration }, concentration: spell.concentration } ], // Best effort
        entries: [spell.description || 'No description available.'],
        source: spell.source || 'Custom'
      });
    }
  };

  // Close spell details modal
  const closeSpellDetails = () => {
    setSelectedSpell(null);
  };

  return (
    <div className={`pc-spells-tab pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
      {/* Spellcasting Header - DC, Attack, Prepared Count */}
      <SpellcastingHeader character={character} />

      {/* Spell Slot Tracker */}
      <SpellSlotTracker character={character} />

      {/* Drop Zone Container for Spell Lists */}
      <DropZone
        onDrop={handleSpellDrop}
        acceptedTypes={['COMPENDIUM_SPELL', 'spell']}
        className="pc-spell-lists"
        dropHint="Drop spell to learn"
        invalidHint="Only spells can be dropped here"
        showDragPreview={true}
        // Using transparent/minimal styling when not dragging could be handled via CSS
        // or ensuring the children render correctly on top.
        // DropZone renders children.
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(level => {
          const spells = spellsByLevel[level];
          const hasSpells = spells && spells.length > 0;

          // Skip levels with no spells
          if (!hasSpells) return null;

          return (
            <SpellList
              key={level}
              level={level}
              spells={spells}
              character={character}
              expanded={expandedLevels[level]}
              onToggle={() => toggleLevel(level)}
              onSpellClick={handleSpellClick}
            />
          );
        })}
        {/* If no spells at all, maybe show a hint? */}
        {character.spellcasting.knownSpells.length === 0 && (
          <div style={{ padding: '20px', textAlign: 'center', color: '#aaa' }}>
            Drag spells here from the Compendium
          </div>
        )}
      </DropZone>

      {/* Add Spell Button */}
      <div className="pc-spell-actions">
        <button
          className="pc-add-spell-button"
          onClick={() => setShowAddSpell(true)}
        >
          + Add Spell
        </button>
      </div>

      {/* Add Spell Dialog */}
      {showAddSpell && (
        <AddSpellDialog
          character={character}
          onClose={() => setShowAddSpell(false)}
        />
      )}

      {/* Spell Details Modal (Replaced with CompendiumItemModal) */}
      {selectedSpell && (
        <CompendiumItemModal
          item={selectedSpell}
          category="spells"
          onClose={closeSpellDetails}
        />
      )}
    </div>
  );
};

export default SpellsTab;
