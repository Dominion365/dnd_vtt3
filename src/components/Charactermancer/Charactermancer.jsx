import React from 'react';
import { useCharactermancer } from './CharactermancerContext';
import { useGame } from '../../context/GameContext';
import { extractRaceChoices, extractLineageSpecificChoices } from '../../utils/raceChoiceParser';
import { extractBackgroundChoices } from '../../utils/backgroundChoiceParser';
import './Charactermancer.css';

// Step components
import WelcomeStep from './steps/WelcomeStep';
import StoryModeStep from './steps/StoryModeStep';
import AbilityScoresStep from './steps/AbilityScoresStep';
import RaceStep from './steps/RaceStep';
import BackgroundStep from './steps/BackgroundStep';
import ClassStep from './steps/ClassStep';
import EquipmentStep from './steps/EquipmentStep';
import PersonalizationStep from './steps/PersonalizationStep';
import ReviewStep from './steps/ReviewStep';

/**
 * Charactermancer.jsx
 * 
 * Main character creation wizard component
 * Provides a guided, story-driven interface for creating D&D 5e characters
 */

const STEP_TITLES = [
  '',
  'Begin Your Adventure',
  'The Foundation of Your Hero',
  'Choose Your Heritage',
  'Define Your Past',
  'Choose Your Path',
  'Equip Your Hero',
  'Bring Your Character to Life',
  'Your Hero Awaits'
];

const STEP_DESCRIPTIONS = [
  '',
  'How will your story unfold?',
  'Generate or assign your core abilities',
  'Select your species and racial traits',
  'Choose a background that shapes your character',
  'Select your class and starting features',
  'Choose your starting equipment',
  'Add personality, appearance, and identity',
  'Review and finalize your character'
];

function Charactermancer() {
  const { state, actions } = useCharactermancer();
  const { dispatch } = useGame();
  
  if (!state.isActive) {
    return null;
  }
  
  const handleClose = () => {
    if (confirm('Are you sure you want to close the character creator? Your progress will be saved.')) {
      actions.saveState();
      actions.closeCharactermancer();
    }
  };
  
  const handleCancel = () => {
    if (confirm('Are you sure you want to cancel? All progress will be lost.')) {
      actions.resetState();
      actions.closeCharactermancer();
    }
  };
  
  const handleNext = () => {
    // Validate current step before proceeding
    const validation = getValidationMessage(state.currentStep);
    if (!validation) {
      actions.clearValidationWarning();
      actions.completeStep(state.currentStep);
      actions.nextStep();
    } else {
      actions.setValidationWarning(validation, state.currentStep);
      // Auto-hide warning after 8 seconds
      setTimeout(() => actions.clearValidationWarning(), 8000);
    }
  };
  
  const getValidationMessage = (step) => {
    // Returns null if valid, or an error message string if invalid
    switch (step) {
      case 1: // Welcome
        if (!state.step1_method.creationMethod) {
          return "You must select a creation method before proceeding.";
        }
        return null;
      
      case 2: // Ability Scores
        const scores = state.step2_abilityScores;
        if (!scores.generationMethod) {
          return "You must select an ability score generation method and assign all scores before proceeding. Not completing ability scores can break the Charactermancer.";
        }
        
        // Check that all abilities have been assigned
        const allAssigned = Object.values(scores.abilityScores).every(
          ability => ability.base > 0
        );
        if (!allAssigned) {
          return "You must assign all ability scores to your character's abilities before proceeding. Not completing ability scores can break the Charactermancer.";
        }
        
        // For standard array and rolling methods, check for duplicate index assignments
        if (scores.generationMethod === 'standard' || scores.generationMethod === 'roll') {
          // Check that we have assignedScoreIndexes and they're all unique
          const assignedIndexes = scores.assignedScoreIndexes || {};
          const indexValues = Object.values(assignedIndexes);
          const uniqueIndexes = new Set(indexValues);
          
          // Check if we have exactly 6 unique indexes assigned (one for each ability)
          if (indexValues.length !== 6 || uniqueIndexes.size !== 6) {
            return "Each dice roll must be assigned to exactly one ability. Please ensure all scores are properly assigned.";
          }
        }
        
        return null;
      
      case 3: // Species
        if (!state.step3_species.species) {
          return "You must select a species before proceeding. Not selecting a species can break the Charactermancer.";
        }
        
        // Check if species has choices and if they're complete
        const { species, subrace, choices } = state.step3_species;
        if (species) {
          let requiredChoices = [];
          
          if (subrace) {
            // For races with lineage selection (like Elf), get choices for the specific lineage
            requiredChoices = extractLineageSpecificChoices(species, subrace);
          } else {
            // For races without lineage selection, use regular race choices
            requiredChoices = extractRaceChoices(species);
          }
          
          if (requiredChoices.length > 0) {
            // Verify all required choices have been made
            const allChoicesComplete = requiredChoices.every(choice => {
              const userChoice = choices[choice.id];
              if (!userChoice) return false;
              return userChoice.selections && userChoice.selections.length === choice.count;
            });
            
            if (!allChoicesComplete) {
              return "You must complete all choices for your selected species before proceeding.";
            }
          }
        }
        
        return null;
      
      case 4: // Background
        if (!state.step4_background.background) {
          return "You must select a background before proceeding. Not selecting a background can break the Charactermancer.";
        }
        
        // Check if background has choices and if they're complete
        const { background, choices: bgChoices } = state.step4_background;
        if (background) {
          const requiredChoices = extractBackgroundChoices(background);
          
          if (requiredChoices.length > 0) {
            // Verify all required choices have been made
            const allChoicesComplete = requiredChoices.every(choice => {
              const userChoice = bgChoices[choice.id];
              if (!userChoice) return false;
              return userChoice.selections && userChoice.selections.length === choice.count;
            });
            
            if (!allChoicesComplete) {
              return "You must complete all choices for your selected background before proceeding.";
            }
          }
        }
        
        return null;
      
      case 5: // Class
        const classData = state.step5_class;
        if (!classData.characterClass) {
          return "You must select a class before proceeding. Not selecting a class can break the Charactermancer.";
        }
        if (classData.skills.length === 0) {
          return "You must select all required skills before proceeding. Not completing class selection can break the Charactermancer.";
        }
        return null;
      
      case 6: // Equipment
        return null; // Equipment is optional in some cases
      
      case 7: // Personalization
        const identity = state.step7_personalization.identity;
        if (identity.name.length < 2) {
          return "You must enter a character name (at least 2 characters) before proceeding.";
        }
        if (!identity.alignment) {
          return "You must select an alignment before proceeding.";
        }
        return null;
      
      case 8: // Review
        return null; // Final step, always valid
      
      default:
        return null;
    }
  };
  
  const handleBack = () => {
    actions.previousStep();
  };
  
  const handleJumpToStep = (stepNumber) => {
    // Allow jumping to any step directly
    actions.setStep(stepNumber);
  };
  
  const isStepValid = !getValidationMessage(state.currentStep);
  const canProceed = isStepValid;
  
  // Render appropriate step component
  const renderStepContent = () => {
    // If we are in Story Mode and past the Welcome screen, render Story Mode until completed/exited
    if (state.step1_method.creationMethod === 'story' && state.currentStep > 1) {
        return <StoryModeStep />;
    }

    const warning = state.validationWarning?.step === state.currentStep
      ? state.validationWarning.message
      : null;
    
    switch (state.currentStep) {
      case 1:
        return <WelcomeStep validationWarning={warning} />;
      case 2:
        return <AbilityScoresStep validationWarning={warning} />;
      case 3:
        return <RaceStep validationWarning={warning} />;
      case 4:
        return <BackgroundStep validationWarning={warning} />;
      case 5:
        return <ClassStep validationWarning={warning} />;
      case 6:
        return <EquipmentStep validationWarning={warning} />;
      case 7:
        return <PersonalizationStep validationWarning={warning} />;
      case 8:
        return <ReviewStep validationWarning={warning} />;
      default:
        return <div>Unknown step</div>;
    }
  };
  
  // Custom header for story mode if needed, but standard works fine.
  // We might want to hide the standard progress bar if in Story Mode.
  const isStoryMode = state.step1_method.creationMethod === 'story' && state.currentStep > 1;

  return (
    <div className="charactermancer-overlay">
      <div className="charactermancer-modal">
        {/* Header with progress */}
        <div className="charactermancer-header">
          <button className="close-button" onClick={handleClose} title="Save & Exit">
            ✕
          </button>
          
          <div className="progress-section">
            {!isStoryMode && (
              <div className="progress-bar">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(stepNum => (
                  <div
                    key={stepNum}
                    className={`progress-dot ${
                      state.completedSteps.includes(stepNum) ? 'completed' :
                      stepNum === state.currentStep ? 'active' : ''
                    }`}
                    onClick={() => handleJumpToStep(stepNum)}
                    title={STEP_TITLES[stepNum]}
                  >
                    {state.completedSteps.includes(stepNum) ? '✓' : stepNum}
                  </div>
                ))}
              </div>
            )}
            
            <div className="step-info">
              <h2 className="step-title">
                {isStoryMode ? "Choose Your Own Story" : STEP_TITLES[state.currentStep]}
              </h2>
              <p className="step-description">
                {isStoryMode ? "Answer honestly to discover who you truly are." : STEP_DESCRIPTIONS[state.currentStep]}
              </p>
            </div>
          </div>
        </div>
        
        {/* Main content area */}
        <div className="charactermancer-content">
          {renderStepContent()}
        </div>
        
        {/* Footer with navigation - Hidden in Story Mode because it handles its own nav */}
        {!isStoryMode && (
          <div className="charactermancer-footer">
            <div className="footer-left">
              {state.currentStep > 1 && (
                <button className="nav-button back-button" onClick={handleBack}>
                  ◀ Back
                </button>
              )}

              <button className="nav-button cancel-button" onClick={handleCancel}>
                Cancel
              </button>
            </div>
            
            <div className="footer-right">
              {state.lastSavedAt && (
                <span className="save-indicator">
                  Last saved: {new Date(state.lastSavedAt).toLocaleTimeString()}
                </span>
              )}

              {state.currentStep < 8 ? (
                <button
                  className="nav-button next-button"
                  onClick={handleNext}
                  disabled={!canProceed}
                  title={!canProceed ? 'Complete all required fields' : 'Continue'}
                >
                  Next ▶
                </button>
              ) : (
                <button
                  className="nav-button create-button"
                  onClick={() => {
                    // This will be handled by ReviewStep
                  }}
                  disabled={!canProceed}
                >
                  Create Character ✓
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Charactermancer;
