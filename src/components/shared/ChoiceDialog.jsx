import React, { useState, useEffect } from 'react';
import './ChoiceDialog.css';

/**
 * ChoiceDialog Component
 * 
 * A reusable modal dialog for handling choice-based bonuses during character creation.
 * Used when applying races, backgrounds, or feats that grant player choices.
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether the dialog is visible
 * @param {Function} props.onClose - Callback when dialog is closed/cancelled
 * @param {Function} props.onConfirm - Callback when choices are confirmed, receives choices object
 * @param {Array} props.choices - Array of choice objects to present
 * @param {string} props.source - Source of the choices (e.g., "Half-Elf (Race)")
 * @param {string} props.description - Optional description text
 */
const ChoiceDialog = ({
  isOpen,
  onClose,
  onConfirm,
  onOptionClick, // Optional callback for when an option is clicked
  choices = [],
  source = '',
  description = ''
}) => {
  // State to track selected options for each choice
  const [selections, setSelections] = useState({});
  const [isValid, setIsValid] = useState(false);

  // Initialize selections when dialog opens or choices change
  useEffect(() => {
    if (isOpen) {
      const initialSelections = {};
      choices.forEach(choice => {
        initialSelections[choice.id] = [];
      });
      setSelections(initialSelections);
    }
  }, [isOpen, choices]);

  // Validate selections whenever they change
  useEffect(() => {
    const valid = choices.every(choice => {
      if (!choice.required) return true;
      const selected = selections[choice.id] || [];
      return selected.length === choice.count;
    });
    setIsValid(valid);
  }, [selections, choices]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleCancel();
      } else if (e.key === 'Enter' && isValid) {
        handleConfirm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isValid, selections]);

  const handleToggleOption = (choiceId, option) => {
    setSelections(prev => {
      const currentSelections = prev[choiceId] || [];
      const choice = choices.find(c => c.id === choiceId);
      
      if (currentSelections.includes(option)) {
        // Deselect option
        return {
          ...prev,
          [choiceId]: currentSelections.filter(o => o !== option)
        };
      } else {
        // Select option
        const newSelections = [...currentSelections, option];
        
        // If we've reached the limit, remove the oldest selection
        if (newSelections.length > choice.count) {
          newSelections.shift();
        }
        
        return {
          ...prev,
          [choiceId]: newSelections
        };
      }
    });
  };

  const handleCancel = () => {
    setSelections({});
    onClose();
  };

  const handleConfirm = () => {
    if (!isValid) return;
    
    // Format selections for consumption by bonus engine
    const formattedChoices = {};
    choices.forEach(choice => {
      formattedChoices[choice.id] = {
        type: choice.type,
        selections: selections[choice.id] || []
      };
    });
    
    onConfirm(formattedChoices);
    setSelections({});
  };

  const getRemainingCount = (choice) => {
    const selected = (selections[choice.id] || []).length;
    return choice.count - selected;
  };

  const getChoiceTypeLabel = (type) => {
    const labels = {
      ability: 'Ability Score',
      skill: 'Skill Proficiency',
      language: 'Language',
      tool: 'Tool Proficiency'
    };
    return labels[type] || type;
  };

  const formatAbilityScore = (ability) => {
    const abbrevMap = {
      'STR': 'Strength',
      'DEX': 'Dexterity',
      'CON': 'Constitution',
      'INT': 'Intelligence',
      'WIS': 'Wisdom',
      'CHA': 'Charisma'
    };
    return abbrevMap[ability.toUpperCase()] || ability;
  };

  if (!isOpen) return null;

  return (
    <div className="choice-dialog-overlay" onClick={handleCancel}>
      <div className="choice-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="choice-dialog-header">
          <h2>Make Your Choices</h2>
          {source && <div className="choice-dialog-source">{source}</div>}
          <button 
            className="choice-dialog-close-btn" 
            onClick={handleCancel}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>

        {/* Description */}
        {description && (
          <div className="choice-dialog-description">
            {description}
          </div>
        )}

        {/* Choices */}
        <div className="choice-dialog-content">
          {choices.map(choice => {
            const remaining = getRemainingCount(choice);
            const selected = selections[choice.id] || [];
            
            return (
              <div key={choice.id} className="choice-section">
                <div className="choice-header">
                  <h3>
                    {choice.label}
                    {choice.required && <span className="required-indicator">*</span>}
                  </h3>
                  <div className={`choice-counter ${remaining === 0 ? 'complete' : ''}`}>
                    {remaining > 0 ? (
                      <span className="remaining">
                        Select {remaining} more
                      </span>
                    ) : (
                      <span className="complete-text">✓ Complete</span>
                    )}
                  </div>
                </div>

                <div className="choice-type-label">
                  {getChoiceTypeLabel(choice.type)}
                  {choice.count > 1 && ` (Choose ${choice.count})`}
                </div>

                <div className="choice-options">
                  {choice.options.map(option => {
                    const isSelected = selected.includes(option);
                    const displayOption = choice.type === 'ability' 
                      ? formatAbilityScore(option)
                      : option;
                    
                    return (
                      <button
                        key={option}
                        className={`choice-option ${isSelected ? 'selected' : ''}`}
                        onClick={(e) => {
                          // If Ctrl/Cmd key is pressed, just view the option details without selecting
                          if (e.ctrlKey || e.metaKey) {
                            if (onOptionClick) {
                              onOptionClick(option, choice);
                            }
                          } else {
                            // Normal behavior - toggle selection
                            handleToggleOption(choice.id, option);
                          }
                        }}
                        aria-pressed={isSelected}
                      >
                        <span className="choice-checkbox">
                          {isSelected && '✓'}
                        </span>
                        <span className="choice-option-label">{displayOption}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="choice-dialog-footer">
          <div className="choice-dialog-validation">
            {!isValid && (
              <span className="validation-message">
                Please complete all required choices
              </span>
            )}
          </div>
          <div className="choice-dialog-actions">
            <button 
              className="choice-dialog-btn cancel-btn" 
              onClick={handleCancel}
            >
              Cancel
            </button>
            <button 
              className="choice-dialog-btn confirm-btn" 
              onClick={handleConfirm}
              disabled={!isValid}
            >
              Confirm Choices
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChoiceDialog;