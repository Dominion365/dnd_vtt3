import React, { useMemo } from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import { useGame } from '../../../context/GameContext';
import { transformWizardStateToCharacter } from '../../../utils/characterCalculations';
import { calculateCharacterSummary } from '../../../utils/characterSummaryCalculations';
import { saveCharacterData } from '../../../utils/characterStorage';
import CharacterHeader from './review-sections/CharacterHeader';
import AbilityScoresPanel from './review-sections/AbilityScoresPanel';
import CombatStatsPanel from './review-sections/CombatStatsPanel';
import RacialTraitsSection from './review-sections/RacialTraitsSection';
import ClassFeaturesSection from './review-sections/ClassFeaturesSection';
import BackgroundSection from './review-sections/BackgroundSection';
import ProficienciesSection from './review-sections/ProficienciesSection';
import EquipmentSection from './review-sections/EquipmentSection';
import SpellcastingSection from './review-sections/SpellcastingSection';
import PersonalitySection from './review-sections/PersonalitySection';
import AppearanceSection from './review-sections/AppearanceSection';
import './StepStyles.css';
import './ReviewStep.css';

/**
 * ReviewStep.jsx
 * 
 * Step 8: Review & Finalize - Full Implementation
 * Complete character summary with all sections
 */

function ReviewStep({ validationWarning }) {
  const { state, actions } = useCharactermancer();
  const { dispatch } = useGame();
  
  const summaryData = useMemo(() => calculateCharacterSummary(state), [state]);
  
  const handleEditSection = (stepNumber) => {
    // Save scroll position
    sessionStorage.setItem('review_scroll', window.scrollY.toString());
    actions.setStep(stepNumber);
  };

  const handleCreateCharacter = async () => {
    try {
      const character = transformWizardStateToCharacter(state);
      
      // Save to GameContext (for sheet functionality)
      dispatch({ type: 'CREATE_PLAYER_CHARACTER', payload: character });
      
      // Save to characterStorage (for character panel display)
      await saveCharacterData(character);
      
      // Clean up and close
      localStorage.removeItem('charactermancer_draft');
      actions.resetState();
      actions.closeCharactermancer();
      alert(`${character.name} created successfully!`);
    } catch (error) {
      console.error('Character creation failed:', error);
      alert('Failed to create character. Check console.');
    }
  };

  const isReadyToCreate = useMemo(() => {
    const checks = [
      state.step7_personalization?.identity?.name?.length >= 2,
      state.step7_personalization?.identity?.alignment,
      state.step3_species?.species,
      state.step4_background?.background,
      state.step5_class?.characterClass,
      Object.values(state.step2_abilityScores?.abilityScores || {}).every(ability => ability.base > 0)
    ];
    return checks.every(Boolean);
  }, [state]);

  return (
    <div className="step-container review-step-container">
      <h2 className="section-title">Your Hero Awaits</h2>
      <p className="flavor-text">
        Review all your choices before creating your character.
      </p>
      
      <div className="review-container">
        {/* Header */}
        <CharacterHeader state={state} onEdit={() => handleEditSection(7)} />
        
        {/* Core Stats */}
        <div className="review-grid">
          <AbilityScoresPanel 
            abilityScores={summaryData.finalAbilityScores}
            onEdit={() => handleEditSection(2)}
          />
          <CombatStatsPanel state={state} summaryData={summaryData} />
        </div>
        
        {/* Features & Background */}
        <RacialTraitsSection 
          species={state.step3_species?.species}
          subrace={state.step3_species?.subrace}
          choices={state.step3_species?.choices}
          onEdit={() => handleEditSection(3)}
        />
        <ClassFeaturesSection 
          characterClass={state.step5_class?.characterClass}
          skills={state.step5_class?.skills}
          choices={state.step5_class?.choices}
          lineage={state.step5_class?.lineage}
          onEdit={() => handleEditSection(5)}
        />
        <BackgroundSection 
          background={state.step4_background?.background}
          choices={state.step4_background?.choices}
          personalityTraits={state.step7_personalization?.personality}
          onEdit={() => handleEditSection(4)}
        />
        
        {/* Proficiencies & Equipment */}
        <ProficienciesSection state={state} summaryData={summaryData} />
        <EquipmentSection state={state} onEdit={() => handleEditSection(6)} />
        
        {/* Spellcasting (conditional) */}
        <SpellcastingSection state={state} onEdit={() => handleEditSection(5)} />
        
        {/* Personalization */}
        <PersonalitySection 
          personality={state.step7_personalization?.personality}
          onEdit={() => handleEditSection(7)}
        />
        <AppearanceSection 
          appearance={state.step7_personalization?.identity}
          onEdit={() => handleEditSection(7)}
        />
      </div>

      {/* Action Buttons */}
      <div className="review-actions">
        <button
          className="create-character-button"
          onClick={handleCreateCharacter}
          disabled={!isReadyToCreate}
        >
          Create Character ✓
        </button>
        {!isReadyToCreate && (
          <p className="validation-message">
            Complete required fields in all steps above.
          </p>
        )}
      </div>

      {validationWarning && (
        <div className="validation-warning">
          ⚠️ {validationWarning}
        </div>
      )}
    </div>
  );
}

ReviewStep.displayName = 'ReviewStep';

export default ReviewStep;
