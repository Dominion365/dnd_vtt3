import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { convertChoicesToBonuses, validateChoices } from '../../utils/choiceDialogUtils';
import './ChoiceDialog.css';

/**
 * ChoiceDialog Component
 * 
 * Handles user selections for choice-based bonuses from races, classes, backgrounds, and feats.
 * Integrates with the existing bonus engine and GameContext.
 */
const ChoiceDialog = ({ 
  isOpen, 
  onClose, 
  pendingApplication,
  onConfirm 
}) => {
  const { dispatch } = useGame();
  const [choices, setChoices] = useState({});
  const [errors, setErrors] = useState({});
  const [isValid, setIsValid] = useState(false);

  // Initialize choices when pending application changes
  useEffect(() => {
    if (pendingApplication && pendingApplication.choiceBonuses) {
      const initialChoices = {};
      
      // Initialize choice state based on bonus type
      pendingApplication.choiceBonuses.forEach(bonus => {
        if (!initialChoices[bonus.type]) {
          initialChoices[bonus.type] = {
            type: bonus.type,
            selections: [],
            required: bonus.choiceOptions?.count || 1,
            maxSelections: bonus.choiceOptions?.count || 1
          };
        }
      });
      
      setChoices(initialChoices);
      setErrors({});
    }
  }, [pendingApplication]);

  // Validate choices whenever they change
  useEffect(() => {
    if (pendingApplication && pendingApplication.choiceBonuses) {
      const validationErrors = {};
      let allValid = true;

      Object.entries(choices).forEach(([choiceType, choiceData]) => {
        const requiredCount = choiceData.required;
        const selectedCount = choiceData.selections.length;
        
        if (selectedCount < requiredCount) {
          validationErrors[choiceType] = `Please select ${requiredCount} option${requiredCount > 1 ? 's' : ''}`;
          allValid = false;
        }
      });

      setErrors(validationErrors);
      setIsValid(allValid);
    }
  }, [choices, pendingApplication]);

  const handleSelection = (choiceType, option) => {
    setChoices(prev => {
      const updated = { ...prev };
      const choiceData = updated[choiceType];
      
      if (!choiceData) return prev;

      const isSelected = choiceData.selections.includes(option);
      
      if (isSelected) {
        // Remove selection
        choiceData.selections = choiceData.selections.filter(s => s !== option);
      } else if (choiceData.selections.length < choiceData.maxSelections) {
        // Add selection if under limit
        choiceData.selections.push(option);
      } else {
        // Replace selection if at limit
        choiceData.selections = [...choiceData.selections.slice(1), option];
      }
      
      return updated;
    });
  };

  const handleConfirm = () => {
    if (!isValid || !pendingApplication) return;

    const { characterId, raceData, backgroundData, classData, featData } = pendingApplication;
    
    // Determine which action to dispatch based on application type
    if (raceData) {
      dispatch({
        type: 'APPLY_RACE_CHOICES',
        payload: {
          characterId,
          raceData,
          choices
        }
      });
    } else if (backgroundData) {
      dispatch({
        type: 'APPLY_BACKGROUND_CHOICES',
        payload: {
          characterId,
          backgroundData,
          choices
        }
      });
    } else if (classData) {
      dispatch({
        type: 'APPLY_CLASS_CHOICES',
        payload: {
          characterId,
          classData,
          choices
        }
      });
    } else if (featData) {
      dispatch({
        type: 'APPLY_FEAT_CHOICES',
        payload: {
          characterId,
          featData,
          choices
        }
      });
    }

    onConfirm && onConfirm();
  };

  const handleCancel = () => {
    // Clear pending application
    if (pendingApplication) {
      if (pendingApplication.raceData) {
        dispatch({ type: 'CLEAR_PENDING_RACE' });
      } else if (pendingApplication.backgroundData) {
        dispatch({ type: 'CLEAR_PENDING_BACKGROUND' });
      } else if (pendingApplication.classData) {
        dispatch({ type: 'CLEAR_PENDING_CLASS' });
      } else if (pendingApplication.featData) {
        dispatch({ type: 'CLEAR_PENDING_FEAT' });
      }
    }
    
    onClose && onClose();
  };

  if (!isOpen || !pendingApplication) return null;

  const renderChoiceSection = (bonus) => {
    const choiceType = bonus.type;
    const choiceData = choices[choiceType] || { selections: [] };
    const error = errors[choiceType];

    switch (choiceType) {
      case 'ability':
        return (
          <AbilityChoiceSection
            bonus={bonus}
            selections={choiceData.selections}
            onSelection={(option) => handleSelection(choiceType, option)}
            error={error}
          />
        );
      
      case 'skill':
        return (
          <SkillChoiceSection
            bonus={bonus}
            selections={choiceData.selections}
            onSelection={(option) => handleSelection(choiceType, option)}
            error={error}
          />
        );
      
      case 'tool':
        return (
          <ToolChoiceSection
            bonus={bonus}
            selections={choiceData.selections}
            onSelection={(option) => handleSelection(choiceType, option)}
            error={error}
          />
        );
      
      case 'language':
        return (
          <LanguageChoiceSection
            bonus={bonus}
            selections={choiceData.selections}
            onSelection={(option) => handleSelection(choiceType, option)}
            error={error}
          />
        );
      
      default:
        return (
          <div className="choice-error">
            Unknown choice type: {choiceType}
          </div>
        );
    }
  };

  const getSourceTitle = () => {
    if (pendingApplication.raceData) return `Race: ${pendingApplication.raceData.name}`;
    if (pendingApplication.backgroundData) return `Background: ${pendingApplication.backgroundData.name}`;
    if (pendingApplication.classData) return `Class: ${pendingApplication.classData.name}`;
    if (pendingApplication.featData) return `Feat: ${pendingApplication.featData.name}`;
    return 'Make Your Choices';
  };

  return (
    <div className="choice-dialog-overlay">
      <div className="choice-dialog">
        <div className="choice-dialog-header">
          <h2>{getSourceTitle()}</h2>
          <button 
            className="close-button" 
            onClick={handleCancel}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        
        <div className="choice-dialog-content">
          {pendingApplication.choiceBonuses.map((bonus, index) => (
            <div key={index} className="choice-section">
              {renderChoiceSection(bonus)}
            </div>
          ))}
        </div>
        
        <div className="choice-dialog-footer">
          <button 
            className="cancel-button" 
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button 
            className="confirm-button" 
            onClick={handleConfirm}
            disabled={!isValid}
          >
            Confirm Choices
          </button>
        </div>
      </div>
    </div>
  );
};

// Choice section components for different types
const AbilityChoiceSection = ({ bonus, selections, onSelection, error }) => {
  const options = bonus.choiceOptions?.from || ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
  const count = bonus.choiceOptions?.count || 1;
  
  return (
    <div className="choice-section-ability">
      <h3>
        Choose {count} ability score{count > 1 ? 's' : ''} to increase
        {bonus.value && ` (+${bonus.value} each)`}
      </h3>
      <div className="choice-grid ability-grid">
        {options.map(option => (
          <button
            key={option}
            className={`choice-option ability-option ${selections.includes(option) ? 'selected' : ''}`}
            onClick={() => onSelection(option)}
          >
            <span className="ability-abbrev">{option}</span>
            <span className="ability-name">
              {option === 'STR' && 'Strength'}
              {option === 'DEX' && 'Dexterity'}
              {option === 'CON' && 'Constitution'}
              {option === 'INT' && 'Intelligence'}
              {option === 'WIS' && 'Wisdom'}
              {option === 'CHA' && 'Charisma'}
            </span>
          </button>
        ))}
      </div>
      {error && <div className="choice-error">{error}</div>}
    </div>
  );
};

const SkillChoiceSection = ({ bonus, selections, onSelection, error }) => {
  const options = bonus.choiceOptions?.from || [];
  const count = bonus.choiceOptions?.count || 1;
  
  return (
    <div className="choice-section-skill">
      <h3>
        Choose {count} skill{count > 1 ? 's' : ''} to gain proficiency
      </h3>
      <div className="choice-grid skill-grid">
        {options.map(option => (
          <button
            key={option}
            className={`choice-option skill-option ${selections.includes(option) ? 'selected' : ''}`}
            onClick={() => onSelection(option)}
          >
            {option}
          </button>
        ))}
      </div>
      {error && <div className="choice-error">{error}</div>}
    </div>
  );
};

const ToolChoiceSection = ({ bonus, selections, onSelection, error }) => {
  const options = bonus.choiceOptions?.from || [];
  const count = bonus.choiceOptions?.count || 1;
  
  return (
    <div className="choice-section-tool">
      <h3>
        Choose {count} tool{count > 1 ? 's' : ''} to gain proficiency
      </h3>
      <div className="choice-grid tool-grid">
        {options.map(option => (
          <button
            key={option}
            className={`choice-option tool-option ${selections.includes(option) ? 'selected' : ''}`}
            onClick={() => onSelection(option)}
          >
            {option}
          </button>
        ))}
      </div>
      {error && <div className="choice-error">{error}</div>}
    </div>
  );
};

const LanguageChoiceSection = ({ bonus, selections, onSelection, error }) => {
  const options = bonus.choiceOptions?.from || [];
  const count = bonus.choiceOptions?.count || 1;
  
  return (
    <div className="choice-section-language">
      <h3>
        Choose {count} language{count > 1 ? 's' : ''} to learn
      </h3>
      <div className="choice-grid language-grid">
        {options.map(option => (
          <button
            key={option}
            className={`choice-option language-option ${selections.includes(option) ? 'selected' : ''}`}
            onClick={() => onSelection(option)}
          >
            {option}
          </button>
        ))}
      </div>
      {error && <div className="choice-error">{error}</div>}
    </div>
  );
};

export default ChoiceDialog;