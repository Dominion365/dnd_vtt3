import React from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import ValidationWarning from '../shared/ValidationWarning';
import './StepStyles.css';

/**
 * PersonalizationStep.jsx
 * 
 * Step 7: Personalization
 * Character identity, appearance, and personality
 */

const ALIGNMENTS = [
  'Lawful Good', 'Neutral Good', 'Chaotic Good',
  'Lawful Neutral', 'True Neutral', 'Chaotic Neutral',
  'Lawful Evil', 'Neutral Evil', 'Chaotic Evil'
];

function PersonalizationStep({ validationWarning }) {
  const { state, actions } = useCharactermancer();
  const stepData = state.step7_personalization;
  
  const handleIdentityChange = (field, value) => {
    actions.updateStepData('step7_personalization', {
      identity: {
        ...stepData.identity,
        [field]: value
      }
    });
  };
  
  const handlePersonalityChange = (field, value) => {
    actions.updateStepData('step7_personalization', {
      personality: {
        ...stepData.personality,
        [field]: value
      }
    });
  };
  
  return (
    <div className="step-container">
      <ValidationWarning
        message={validationWarning}
        isVisible={!!validationWarning}
        onDismiss={() => actions.clearValidationWarning()}
      />
      <p className="flavor-text">
        Define your character's identity, appearance, and personality to make them truly unique.
      </p>
      
      <div className="grid-2">
        {/* Basic Identity */}
        <div className="form-section">
          <h3 className="subsection-title">Identity</h3>
          
          <div className="form-group">
            <label className="form-label">Character Name *</label>
            <input
              type="text"
              className="form-input"
              value={stepData.identity.name}
              onChange={(e) => handleIdentityChange('name', e.target.value)}
              placeholder="Enter character name"
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Alignment *</label>
            <select
              className="form-select"
              value={stepData.identity.alignment}
              onChange={(e) => handleIdentityChange('alignment', e.target.value)}
            >
              {ALIGNMENTS.map(alignment => (
                <option key={alignment} value={alignment}>{alignment}</option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label className="form-label">Deity or Patron</label>
            <input
              type="text"
              className="form-input"
              value={stepData.identity.deity}
              onChange={(e) => handleIdentityChange('deity', e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>
        
        {/* Physical Appearance */}
        <div className="form-section">
          <h3 className="subsection-title">Appearance</h3>
          
          <div className="form-group">
            <label className="form-label">Age</label>
            <input
              type="text"
              className="form-input"
              value={stepData.identity.age}
              onChange={(e) => handleIdentityChange('age', e.target.value)}
              placeholder="e.g., 25"
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Height</label>
            <input
              type="text"
              className="form-input"
              value={stepData.identity.height}
              onChange={(e) => handleIdentityChange('height', e.target.value)}
              placeholder="e.g., 5'10"
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Weight</label>
            <input
              type="text"
              className="form-input"
              value={stepData.identity.weight}
              onChange={(e) => handleIdentityChange('weight', e.target.value)}
              placeholder="e.g., 180 lbs"
            />
          </div>
        </div>
      </div>
      
      <div className="grid-3">
        <div className="form-group">
          <label className="form-label">Eyes</label>
          <input
            type="text"
            className="form-input"
            value={stepData.identity.eyes}
            onChange={(e) => handleIdentityChange('eyes', e.target.value)}
            placeholder="e.g., Blue"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Skin</label>
          <input
            type="text"
            className="form-input"
            value={stepData.identity.skin}
            onChange={(e) => handleIdentityChange('skin', e.target.value)}
            placeholder="e.g., Tan"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Hair</label>
          <input
            type="text"
            className="form-input"
            value={stepData.identity.hair}
            onChange={(e) => handleIdentityChange('hair', e.target.value)}
            placeholder="e.g., Black"
          />
        </div>
      </div>
      
      {/* Personality */}
      <div className="form-section">
        <h3 className="subsection-title">Personality</h3>
        
        <div className="form-group">
          <label className="form-label">Ideals</label>
          <input
            type="text"
            className="form-input"
            value={stepData.personality.ideals}
            onChange={(e) => handlePersonalityChange('ideals', e.target.value)}
            placeholder="What drives your character?"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Bonds</label>
          <input
            type="text"
            className="form-input"
            value={stepData.personality.bonds}
            onChange={(e) => handlePersonalityChange('bonds', e.target.value)}
            placeholder="Who or what is important to your character?"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Flaws</label>
          <input
            type="text"
            className="form-input"
            value={stepData.personality.flaws}
            onChange={(e) => handlePersonalityChange('flaws', e.target.value)}
            placeholder="What are your character's weaknesses?"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Backstory</label>
          <textarea
            className="form-textarea"
            value={stepData.personality.backstory}
            onChange={(e) => handlePersonalityChange('backstory', e.target.value)}
            placeholder="Tell your character's story..."
            rows="6"
          />
        </div>
      </div>
      
      {/* Portrait Upload Placeholder */}
      <div className="form-section">
        <h3 className="subsection-title">Character Portrait</h3>
        <p className="help-text">
          Character portrait and token upload will be available in a future update.
        </p>
      </div>
    </div>
  );
}

export default PersonalizationStep;