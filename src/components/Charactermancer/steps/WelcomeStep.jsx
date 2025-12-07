import React from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import './StepStyles.css';

/**
 * WelcomeStep.jsx
 * 
 * Step 1: Welcome & Method Selection
 * Allows user to choose between guided creation, quick creation, manual entry, or Choose Your Own Story
 */

function WelcomeStep() {
  const { state, actions } = useCharactermancer();
  const stepData = state.step1_method;
  
  const handleMethodSelect = (method) => {
    actions.updateStepData('step1_method', {
      creationMethod: method,
      selectedTemplate: null
    });
  };
  
  const methods = [
    {
      id: 'guided',
      name: 'Guided Creation',
      recommended: false,
      icon: '📖',
      image: '/assets/compendium/images/backgrounds/Fallback/square/div_background2.jpg',
      description: 'Full step-by-step process',
      details: [
        'Learn as you go',
        'Rich narrative experience',
        'Perfect for new players',
        'Complete character customization'
      ]
    },
    {
      id: 'story',
      name: 'Choose Your Own Story',
      recommended: true,
      icon: '🌟',
      image: '/assets/compendium/images/backgrounds/Fallback/square/div_background3.jpg',
      description: 'Answer questions to build your hero',
      details: [
        'Narrative questionnaire',
        'Personalized suggestions',
        'Discover your character',
        'Exciting story-based choices'
      ]
    },
    {
      id: 'quick',
      name: 'Quick Creation',
      icon: '⚡',
      image: '/assets/compendium/images/backgrounds/Fallback/square/div_background4.jpg',
      description: 'Select from pre-made templates',
      details: [
        'Choose from common archetypes',
        'Customize name and appearance',
        'Instant character creation',
        'Great for experienced players'
      ]
    },
    {
      id: 'manual',
      name: 'Manual Entry',
      icon: '✏️',
      image: '/assets/compendium/images/backgrounds/Fallback/square/div_background1.jpg', // Adjusted image index for variety if available
      description: 'Full control over every stat',
      details: [
        'For experienced players',
        'Direct character sheet access',
        'Import from other sources',
        'Advanced customization'
      ]
    }
  ];
  
  return (
    <div className="step-container">
      <div className="method-selection">
        
        <div className="method-cards">
          {methods.map(method => (
            <div
              key={method.id}
              className={`method-card ${stepData.creationMethod === method.id ? 'selected' : ''}`}
              onClick={() => handleMethodSelect(method.id)}
            >
              {method.recommended && (
                <div className="recommended-badge">Recommended</div>
              )}
              
              {method.image && (
                <div className="method-image">
                  <img src={method.image} alt={method.name} />
                </div>
              )}
              
              <div className="method-icon">{method.icon}</div>
              
              <h3 className="method-name">{method.name}</h3>
              
              <p className="method-description">{method.description}</p>
              
              <ul className="method-details">
                {method.details.map((detail, index) => (
                  <li key={index}>{detail}</li>
                ))}
              </ul>
              
              <div className="select-indicator">
                {stepData.creationMethod === method.id && '✓ Selected'}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {stepData.creationMethod === 'quick' && (
        <div className="template-section">
          <h2 className="subsection-title">Select a Template</h2>
          <p className="help-text">
            Quick creation templates will be available in a future update.
            For now, please use Guided Creation or Story Mode.
          </p>
        </div>
      )}
      
      {stepData.creationMethod === 'manual' && (
        <div className="manual-section">
          <h2 className="subsection-title">Manual Entry</h2>
          <p className="help-text">
            Manual entry mode will open a blank character sheet for direct editing.
            This feature will be available in a future update.
            For now, please use Guided Creation.
          </p>
        </div>
      )}
    </div>
  );
}

export default WelcomeStep;
