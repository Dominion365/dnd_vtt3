/**
 * FavorTutorialOverlay.jsx
 * Tutorial overlay explaining the Crowd Favor system for Fight 2 (Wave 1)
 * Shown before initiative is rolled in the second fight
 */

import React, { useState, useEffect, useCallback } from 'react';
import './TutorialFight/TutorialFight.css';

// Tutorial steps for the Favor explanation
const FAVOR_TUTORIAL_STEPS = [
  {
    id: 'favor-intro',
    type: 'cinematic',
    title: 'THE CROWD HUNGERS',
    text: 'In the arena, victory alone is not enough.\nYou must entertain the masses to earn their favor.',
    duration: 5000,
    skippable: true
  },
  {
    id: 'favor-explanation',
    type: 'info',
    title: 'Crowd Favor',
    text: 'The Crowd Favor gauge tracks how excited the audience is.\n\nPerform stylish kills, take risks, and show off to build favor.\n\nHigher favor means better rewards at the end of each fight!',
    requireAction: 'click-or-next'
  },
  {
    id: 'favor-gauge-highlight',
    type: 'highlight',
    target: '.crowd-favor-container',
    title: 'Crowd Favor Gauge',
    text: 'This bar at the top shows your current Crowd Favor.\n\n🔵 Watching → 🟢 Applauding → 🟠 Roaring → 🔴 FRENZIED\n\nReach higher tiers for bigger gold bonuses!',
    requireAction: 'click-or-next',
    highlightAll: true
  },
  {
    id: 'player-favor-highlight',
    type: 'highlight',
    target: '.hud-tab-btn[data-tab="equipment"]',
    title: 'Personal Favor',
    text: 'Check your Equipment tab (🛡️) to see your personal Favor score.\n\nEach gladiator earns favor independently based on their actions.\n\nShowboat moves and dramatic kills earn the most favor!',
    requireAction: 'click-or-next',
    highlightAll: true
  },
  {
    id: 'favor-actions',
    type: 'info',
    title: 'Earning Favor',
    text: '⚔️ Critical Hits - The crowd loves devastating blows!\n\n🎭 Showboating - Use bonus actions to perform for the crowd\n\n💀 First Blood - The first kill of each round earns bonus favor\n\n🎯 Finishing Blows - Dramatic kills are rewarded',
    requireAction: 'click-or-next'
  },
  {
    id: 'favor-ready',
    type: 'cinematic',
    title: 'FIGHT WITH STYLE!',
    text: 'Now show the crowd what you can do!\nEntertain them, and reap the rewards.',
    duration: 3000,
    skippable: false
  }
];

const FavorTutorialOverlay = ({
  onComplete,
  onSkip
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [highlightRect, setHighlightRect] = useState(null);
  
  const step = FAVOR_TUTORIAL_STEPS[currentStep];
  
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
      } else {
        setHighlightRect(null);
      }
    } else {
      setHighlightRect(null);
    }
  }, [step]);
  
  // Auto-advance for cinematic steps
  useEffect(() => {
    if (step?.type === 'cinematic' && step.duration) {
      const timer = setTimeout(() => {
        handleNext();
      }, step.duration);
      return () => clearTimeout(timer);
    }
  }, [step, currentStep]);
  
  const handleNext = useCallback(() => {
    const nextStep = currentStep + 1;
    
    if (nextStep >= FAVOR_TUTORIAL_STEPS.length) {
      // Tutorial complete
      setIsVisible(false);
      setTimeout(() => {
        onComplete?.();
      }, 300);
    } else {
      setIsVisible(false);
      setTimeout(() => {
        setCurrentStep(nextStep);
        setIsVisible(true);
      }, 300);
    }
  }, [currentStep, onComplete]);
  
  const handleSkip = useCallback(() => {
    setIsVisible(false);
    setTimeout(() => {
      onSkip?.();
    }, 300);
  }, [onSkip]);
  
  if (!step) return null;
  
  // Render cinematic overlay
  if (step.type === 'cinematic') {
    return (
      <div className={`tutorial-overlay cinematic ${isVisible ? 'visible' : 'hidden'}`}>
        <div className="tutorial-cinematic-content">
          <h1 className="tutorial-cinematic-title">{step.title}</h1>
          <p className="tutorial-cinematic-text">
            {step.text.split('\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < step.text.split('\n').length - 1 && <br />}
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
  
  // Render highlight overlay
  if (step.type === 'highlight') {
    const shouldCenterTooltip = step.highlightAll || !highlightRect;
    
    return (
      <div className={`tutorial-overlay highlight ${isVisible ? 'visible' : 'hidden'}`}>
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
            {step.text.split('\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < step.text.split('\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
          <div className="tutorial-tooltip-actions">
            <button className="tutorial-skip-btn" onClick={handleSkip}>
              Skip
            </button>
            <button className="tutorial-next-btn" onClick={handleNext}>
              Next →
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  // Render info overlay
  if (step.type === 'info') {
    return (
      <div className={`tutorial-overlay info ${isVisible ? 'visible' : 'hidden'}`}>
        <div className="tutorial-info-card">
          <h3 className="tutorial-info-title">{step.title}</h3>
          <p className="tutorial-info-text">
            {step.text.split('\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < step.text.split('\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
          <div className="tutorial-tooltip-actions">
            <button className="tutorial-skip-btn" onClick={handleSkip}>
              Skip
            </button>
            <button className="tutorial-next-btn" onClick={handleNext}>
              Got it! →
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  return null;
};

export default FavorTutorialOverlay;
