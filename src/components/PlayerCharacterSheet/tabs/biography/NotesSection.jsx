import React from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';
import { BiographyStyles } from '../BiographyTab';

/**
 * NotesSection - General notes and session journal
 * Phase 12: Biography Tab
 */
const NotesSection = ({ character }) => {
  const { dispatch } = useGame();

  const handleNotesUpdate = (value) => {
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'notes',
        value
      }
    });
  };

  const notes = character.notes || '';

  return (
    <div className="pc-bio-notes-section" style={BiographyStyles.section}>
      <h3 className="pc-bio-section-title" style={BiographyStyles.sectionTitle}>Notes & Journal</h3>
      
      <div className="pc-bio-field-group pc-bio-field-full">
        <textarea
          className="pc-bio-textarea pc-bio-notes"
          style={BiographyStyles.notesTextarea}
          value={notes}
          onChange={(e) => handleNotesUpdate(e.target.value)}
          placeholder="Use this space for:
• Quest notes and objectives
• Important NPCs and relationships
• Items to remember
• Session notes and character development
• Goals and aspirations

Example:
Quest: Find the lost amulet of my father. Last seen in the ruins of Thundertree.

Met a mysterious elf named Eldrin who seems to know more about the amulet than he's letting on. Will need to investigate further.

Personal Goal: Redeem myself for the mistake at the Battle of Neverwinter."
          rows={12}
        />
      </div>

      <div className="pc-bio-backstory-hint" style={BiographyStyles.hintContainer}>
        <span className="pc-bio-hint-icon" style={BiographyStyles.hintIcon}>📝</span>
        <span className="pc-bio-hint-text" style={BiographyStyles.hintText}>
          Keep track of quests, important NPCs, and your character's journey throughout the campaign.
        </span>
      </div>
    </div>
  );
};

export default NotesSection;