/**
 * TutorialOverlay.jsx
 * Interactive tutorial overlay with step-by-step guidance
 */

import React, { useState, useEffect, useCallback } from 'react';
import { TUTORIAL_STEPS, COMBAT_TIPS } from './TutorialEncounterData';
import './TutorialFight.css';

const TutorialOverlay = ({ 
  currentStep, 
  onNextStep, 
  onSkipTutorial,
  showSkipButton = true,
  contextualTip = null
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [highlightRect, setHighlightRect] = useState(null);
  
  const step = TUTORIAL_STEPS[currentStep];
  
  // Find and highlight target element
  useEffect(() => {
    if (step?.target && step.type === 'highlight') {
      const element = document.querySelector(step.target);
      if (element) {
        const rect = element.getBoundingClientRect();
        setHighlightRect({
          top: rect.top - 8,
          left: rect.left - 8,
          width: rect.width + 16,
          height: rect.height + 16
        });
      }
    } else {
      setHighlightRect(null);
    }
  }, [step]);
  
  // Auto-advance for cinematic steps
  useEffect(() => {
    if (step?.type === 'cinematic' && step.duration) {
      const timer = setTimeout(() => {
        onNextStep();
      }, step.duration);
      return () => clearTimeout(timer);
    }
  }, [step, onNextStep]);
  
  const handleNext = useCallback(() => {
    setIsVisible(false);
    setTimeout(() => {
      onNextStep();
      setIsVisible(true);
    }, 300);
  }, [onNextStep]);
  
  const handleSkip = useCallback(() => {
    if (window.confirm('Skip tutorial? You\'ll receive 30 GP to buy starting equipment.')) {
      onSkipTutorial();
    }
  }, [onSkipTutorial]);
  
  if (!step) return null;
  
  // Render cinematic overlay (full screen text)
  // Note: Skip button is intentionally NOT shown on cinematic overlays per user request
  if (step.type === 'cinematic') {
    return (
      <div className={`tutorial-overlay cinematic ${isVisible ? 'visible' : 'hidden'}`}>
        <div className="tutorial-cinematic-content">
          <h1 className="tutorial-cinematic-title">{step.title}</h1>
          <p className="tutorial-cinematic-text">
            {step.text.split('\\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < step.text.split('\\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
          {step.skippable && (
            <button className="tutorial-skip-cinematic" onClick={handleNext}>
              Continue →
            </button>
          )}
        </div>
      </div>
    );
  }
  
  // Render highlight overlay (targets specific element)
  if (step.type === 'highlight') {
    // For steps with highlightAll (explaining multiple elements), center the tooltip
    const shouldCenterTooltip = step.highlightAll || !highlightRect;
    
    return (
      <div className={`tutorial-overlay highlight ${isVisible ? 'visible' : 'hidden'}`}>
        {/* Dark overlay with cutout */}
        <div className="tutorial-highlight-backdrop">
          {highlightRect && (
            <div 
              className="tutorial-highlight-cutout"
              style={{
                top: highlightRect.top,
                left: highlightRect.left,
                width: highlightRect.width,
                height: highlightRect.height
              }}
            />
          )}
        </div>
        
        {/* Tooltip - centered for highlightAll steps, positioned near element otherwise */}
        <div 
          className="tutorial-tooltip"
          style={shouldCenterTooltip ? {
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)'
          } : {
            top: Math.min(highlightRect.top + highlightRect.height + 20, window.innerHeight - 200),
            left: Math.max(20, Math.min(highlightRect.left, window.innerWidth - 370))
          }}
        >
          <h3 className="tutorial-tooltip-title">{step.title}</h3>
          <p className="tutorial-tooltip-text">
            {step.text.split('\\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < step.text.split('\\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
          <div className="tutorial-tooltip-actions">
            <button className="tutorial-next-btn" onClick={handleNext}>
              Next →
            </button>
          </div>
        </div>
        
      </div>
    );
  }
  
  // Render skip-choice overlay (gives player option to skip or continue)
  if (step.type === 'skip-choice') {
    return (
      <div className={`tutorial-overlay info ${isVisible ? 'visible' : 'hidden'}`}>
        <div className="tutorial-info-card tutorial-skip-choice-card">
          <h3 className="tutorial-info-title">{step.title}</h3>
          <p className="tutorial-info-text">
            {step.text.split('\\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < step.text.split('\\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
          <div className="tutorial-skip-choice-buttons">
            <button className="tutorial-skip-choice-btn skip" onClick={onSkipTutorial}>
              Skip Tutorial (30 GP)
            </button>
            <button className="tutorial-skip-choice-btn continue" onClick={handleNext}>
              Learn Combat! →
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  // Render info overlay (centered card)
  // Note: Skip button removed from info overlays - skip option is now a dedicated step
  if (step.type === 'info') {
    return (
      <div className={`tutorial-overlay info ${isVisible ? 'visible' : 'hidden'}`}>
        <div className="tutorial-info-card">
          <h3 className="tutorial-info-title">{step.title}</h3>
          <p className="tutorial-info-text">
            {step.text.split('\\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < step.text.split('\\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
          <button className="tutorial-next-btn" onClick={handleNext}>
            Got it! →
          </button>
        </div>
      </div>
    );
  }
  
  return null;
};

// Contextual tip component (shows during combat)
// Enhanced to show favor gained and character info for First Blood
export const ContextualTip = ({ tipId, onDismiss, characterName = null, favorRoll = null }) => {
  const tip = COMBAT_TIPS[tipId];
  
  if (!tip) return null;
  
  // Handle click anywhere on the tip to dismiss (user requested)
  const handleClick = (e) => {
    e.stopPropagation();
    if (onDismiss) onDismiss();
  };
  
  return (
    <div 
      className={`tutorial-contextual-tip ${tip.showFavor ? 'with-favor' : ''}`}
      onClick={handleClick}
      style={{ cursor: 'pointer' }}
      title="Click to dismiss"
    >
      <span className="tip-icon">{tip.icon}</span>
      <div className="tip-content">
        <strong>{tip.title}</strong>
        {characterName && (
          <div className="tip-character">
            <span className="tip-character-name">🗡️ {characterName}</span>
          </div>
        )}
        <p>{tip.text}</p>
        {tip.showFavor && (
          <div className="tip-favor-section">
            <div className="tip-favor-badge">
              <span className="tip-favor-icon">🏟️</span>
              <span className="tip-favor-dice">+{tip.favorDice}</span>
              {favorRoll && (
                <span className="tip-favor-result">= +{favorRoll} Favor!</span>
              )}
            </div>
            <p className="tip-favor-desc">{tip.favorDescription}</p>
          </div>
        )}
      </div>
      <button className="tip-dismiss" onClick={handleClick}>Got it!</button>
    </div>
  );
};

export default TutorialOverlay;
