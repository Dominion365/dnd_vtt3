import React from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';
import { BiographyStyles } from '../BiographyTab';

/**
 * BackstoryEditor - Simple textarea for character backstory
 * Phase 12: Biography Tab
 * 
 * Using a simple textarea approach for simplicity and reliability.
 * Users can write formatted text using markdown-style conventions.
 */
const BackstoryEditor = ({ character }) => {
  const { dispatch } = useGame();

  const handleBackstoryUpdate = (value) => {
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'backstory',
        value
      }
    });
  };

  const backstory = character.backstory || '';

  return (
    <div className="pc-bio-backstory-section" style={BiographyStyles.section}>
      <h3 className="pc-bio-section-title" style={BiographyStyles.sectionTitle}>Backstory</h3>
      
      <div className="pc-bio-field-group pc-bio-field-full">
        <textarea
          className="pc-bio-textarea pc-bio-backstory"
          style={BiographyStyles.backstoryTextarea}
          value={backstory}
          onChange={(e) => handleBackstoryUpdate(e.target.value)}
          placeholder="Write your character's backstory here...

You can use multiple paragraphs to tell your character's story.

Example:
Born in the city of Neverwinter, I was raised in a military family. My father was a captain in the city guard, and I followed in his footsteps from a young age.

When I came of age, I joined the guard myself and quickly rose through the ranks. However, a tragic mistake during a crucial battle haunts me to this day..."
          rows={15}
        />
      </div>

      <div className="pc-bio-backstory-hint" style={BiographyStyles.hintContainer}>
        <span className="pc-bio-hint-icon" style={BiographyStyles.hintIcon}>💡</span>
        <span className="pc-bio-hint-text" style={BiographyStyles.hintText}>
          Tip: Use line breaks to create paragraphs. Tell your character's origin story, motivations, and goals.
        </span>
      </div>
    </div>
  );
};

export default BackstoryEditor;