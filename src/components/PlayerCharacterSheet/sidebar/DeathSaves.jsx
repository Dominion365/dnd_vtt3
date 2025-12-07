import React, { useCallback } from 'react';
import { useGame } from '../../../context/GameContext';
import { logStateChange } from '../../../utils/debugLogger';

/**
 * DeathSaves - Death saving throw tracker
 * Only shown when HP = 0
 */
const DeathSaves = ({ character }) => {
  const { dispatch } = useGame();
  
  // Only show if HP is 0
  // Safely check hitPoints with fallback
  if (!character.hitPoints || character.hitPoints.current > 0) {
    return null;
  }
  
  const { successes = 0, failures = 0 } = character.deathSaves || {};
  
  // Handle toggling death save checkboxes
  const handleSuccessToggle = useCallback((index) => {
    const newSuccesses = successes === index + 1 ? index : index + 1;
    
    dispatch({
      type: 'UPDATE_PC_DEATH_SAVES',
      payload: {
        characterId: character.id,
        successes: newSuccesses,
        failures
      }
    });
    
    // Log if stabilized (3 successes)
    if (newSuccesses >= 3) {
      logStateChange(character, 'Death Saves', 'Character stabilized!');
    }
  }, [character, successes, failures, dispatch]);
  
  const handleFailureToggle = useCallback((index) => {
    const newFailures = failures === index + 1 ? index : index + 1;
    
    dispatch({
      type: 'UPDATE_PC_DEATH_SAVES',
      payload: {
        characterId: character.id,
        successes,
        failures: newFailures
      }
    });
    
    // Log if dead (3 failures)
    if (newFailures >= 3) {
      logStateChange(character, 'Death Saves', 'Character has died!');
    }
  }, [character, successes, failures, dispatch]);
  
  // Render checkboxes
  const renderCheckboxes = (count, max, onToggle, type) => {
    const boxes = [];
    for (let i = 0; i < max; i++) {
      const isChecked = i < count;
      boxes.push(
        <button
          key={i}
          className={`pc-sidebar-death-save-checkbox ${type} ${isChecked ? 'checked' : ''}`}
          onClick={() => onToggle(i)}
          title={`${type === 'success' ? 'Success' : 'Failure'} ${i + 1}`}
        >
          {isChecked ? '✓' : '○'}
        </button>
      );
    }
    return boxes;
  };
  
  return (
    <div className="pc-sidebar-death-saves" role="group" aria-label="Death Saving Throws">
      <div className="pc-sidebar-death-saves-header">Death Saves</div>
      
      <div className="pc-sidebar-death-saves-row">
        <span className="pc-sidebar-death-saves-label success">Successes</span>
        <div className="pc-sidebar-death-saves-checkboxes" role="group" aria-label={`${successes} of 3 successes`}>
          {renderCheckboxes(successes, 3, handleSuccessToggle, 'success')}
        </div>
      </div>
      
      <div className="pc-sidebar-death-saves-row">
        <span className="pc-sidebar-death-saves-label failure">Failures</span>
        <div className="pc-sidebar-death-saves-checkboxes" role="group" aria-label={`${failures} of 3 failures`}>
          {renderCheckboxes(failures, 3, handleFailureToggle, 'failure')}
        </div>
      </div>
    </div>
  );
};

export default DeathSaves;