/**
 * FavorTutorialOverlay.jsx
 * Tutorial overlay explaining the Crowd Favor system for Fight 2 (Wave 1)
 * Shown before initiative is rolled in the second fight
 */

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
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
    target: '.gauntlet-player-hud',
    title: 'Your Favor - Your Heat',
    detailText: 'Every champion has an individual Favor score, shown in their Equipment tab. This is their Heat: how much attention that character commands.\n\nBold actions, showboating, dramatic kills, and completed goals raise your Heat. The hotter your reputation, the more you may gain from sponsors or from the crowd after a successful fight.',
    text: 'Check your Equipment tab (🛡️) to see your personal Favor score.\n\nEach gladiator earns favor independently based on their actions.\n\nShowboat moves and dramatic kills earn the most favor!',
    requireAction: 'click-or-next',
    highlightAll: true
  },
  {
    id: 'heat-starting-score',
    type: 'highlight',
    target: '.gauntlet-player-hud',
    title: 'Why Heat Starts Differently',
    text: 'Every champion has a base Heat of 10, then their reputation changes it. Background and class matter: Gladiators, Entertainers, Folk Heroes, Bards, Paladins, and Barbarians naturally draw more attention. Flashy gear and Crowd-Pleaser equipment can add more.\n\nFaction standing, rest events, and win streaks can also change later starting scores. That is why the four champions may enter with different Heat.',
    requireAction: 'click-or-next',
    highlightAll: true
  },
  {
    id: 'arena-remembers',
    type: 'highlight',
    target: '.gauntlet-player-hud',
    title: 'The Arena Remembers',
    text: 'Ending a battle with high Heat builds a champion\'s reputation. Normally, 25% of the Heat earned during that fight carries into the next battle. Only the increase from that fight\'s starting score counts, so inherited Heat never compounds itself.\n\nSpecial events or upgrades may improve retention later. Reaching 100 Heat should remain a rare arena triumph.',
    requireAction: 'click-or-next',
    highlightAll: true
  },
  {
    id: 'player-goals-highlight',
    type: 'highlight',
    target: '.gauntlet-player-hud',
    title: 'Individual Player Goals',
    text: 'Each champion receives a private Secret Goal when combat begins. Find it in that player\'s Equipment tab.\n\nDuring rest, open Rest Activities, choose Personal Missions, then accept one of eight offers for the next fight. You can also meet Sponsors or vote on a Group Mission for more opportunities.',
    requireAction: 'click-or-next',
    highlightAll: true
  },
  {
    id: 'goal-faction-stakes',
    type: 'info',
    title: 'Goals Have Consequences',
    text: 'Completing missions can earn Crowd Favor, gold, tokens, and standing with interested factions.\n\nFailing or betraying a mission can cost Favor and faction standing. A champion\'s choices can improve - or damage - the whole party\'s relationship with those factions.',
    requireAction: 'click-or-next'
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
  onSkip,
  onStepChange
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [highlightRects, setHighlightRects] = useState([]);
  
  const step = FAVOR_TUTORIAL_STEPS[currentStep];

  useEffect(() => {
    onStepChange?.(step?.id || null);
  }, [step?.id, onStepChange]);
  
  // Find and highlight target element
  useEffect(() => {
    if (step?.target && step.type === 'highlight') {
      const elements = step.highlightAll
        ? Array.from(document.querySelectorAll(step.target))
        : [document.querySelector(step.target)].filter(Boolean);
      setHighlightRects(elements.map(element => {
        const rect = element.getBoundingClientRect();
        return {
          top: rect.top - 8,
          left: rect.left - 8,
          width: rect.width + 16,
          height: rect.height + 16
        };
      }));
    } else {
      setHighlightRects([]);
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

  const renderForBothSides = (renderPanel) => (
    <>
      {['top', 'bottom'].map(side => (
        <div key={side} className={`favor-tutorial-side favor-tutorial-side-${side}`}>
          {renderPanel()}
        </div>
      ))}
    </>
  );
  
  if (!step) return null;
  
  // Render cinematic overlay
  if (step.type === 'cinematic') {
    return createPortal(
      <div className={`tutorial-overlay favor-tutorial-overlay cinematic ${isVisible ? 'visible' : 'hidden'}`}>
        {renderForBothSides(() => (
          <div className="tutorial-cinematic-content">
          <h1 className="tutorial-cinematic-title">{step.title}</h1>
          <p className="tutorial-cinematic-text">
            {(step.detailText || step.text).split('\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < (step.detailText || step.text).split('\n').length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
          {step.skippable && (
            <button className="tutorial-skip-cinematic" onClick={handleNext}>
              Continue →
            </button>
          )}
          </div>
        ))}
      </div>,
      document.body
    );
  }
  
  // Render highlight overlay
  if (step.type === 'highlight') {
    return createPortal(
      <div className={`tutorial-overlay favor-tutorial-overlay highlight ${isVisible ? 'visible' : 'hidden'}`}>
        <div className="tutorial-highlight-backdrop">
          {highlightRects.map((highlightRect, index) => (
            <div 
              key={`${step.id}-${index}`}
              className="tutorial-highlight-cutout"
              style={{
                top: highlightRect.top,
                left: highlightRect.left,
                width: highlightRect.width,
                height: highlightRect.height
              }}
            />
          ))}
        </div>
        
        {renderForBothSides(() => (
          <div className="tutorial-tooltip">
          <h3 className="tutorial-tooltip-title">{step.title}</h3>
          <p className="tutorial-tooltip-text">
            {(step.detailText || step.text).split('\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < (step.detailText || step.text).split('\n').length - 1 && <br />}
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
        ))}
      </div>,
      document.body
    );
  }
  
  // Render info overlay
  if (step.type === 'info') {
    return createPortal(
      <div className={`tutorial-overlay favor-tutorial-overlay info ${isVisible ? 'visible' : 'hidden'}`}>
        {renderForBothSides(() => (
          <div className="tutorial-info-card">
          <h3 className="tutorial-info-title">{step.title}</h3>
          <p className="tutorial-info-text">
            {(step.detailText || step.text).split('\n').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < (step.detailText || step.text).split('\n').length - 1 && <br />}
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
        ))}
      </div>,
      document.body
    );
  }
  
  return null;
};

export default FavorTutorialOverlay;
