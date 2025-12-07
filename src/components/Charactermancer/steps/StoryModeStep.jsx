import React, { useState, useEffect } from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import { STORY_QUESTIONS } from '../storyQuestions';
import { loadAllClasses } from '../../../utils/classDataLoader';
import { loadAllRaces } from '../../../utils/raceDataLoader';
import { loadAllBackgrounds } from '../../../utils/backgroundDataLoader';
import './StepStyles.css';

/**
 * StoryModeStep.jsx
 *
 * Handles the "Choose Your Own Story" questionnaire.
 * Asks questions, calculates scores, and suggests Race, Class, and Background.
 *
 * IMPORTANT: This step must resolve the suggested strings (e.g. "Fighter")
 * into actual data objects from the loaders before saving to state,
 * because subsequent steps expect full objects, not strings.
 */

function StoryModeStep() {
  const { state, actions } = useCharactermancer();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [scores, setScores] = useState({
    race: {},
    class: {},
    background: {}
  });
  const [history, setHistory] = useState([]); // Track choices for "Back" functionality
  const [result, setResult] = useState(null); // { race: string, class: string, background: string }
  const [isResolving, setIsResolving] = useState(false); // Loading state during resolution

  const currentQuestion = STORY_QUESTIONS[currentQuestionIndex];

  // Helper to update scores
  const updateScores = (weights) => {
    const newScores = { ...scores };

    ['race', 'class', 'background'].forEach(category => {
      if (weights[category]) {
        Object.entries(weights[category]).forEach(([key, value]) => {
          newScores[category][key] = (newScores[category][key] || 0) + value;
        });
      }
    });

    return newScores;
  };

  const handleAnswer = (choice) => {
    const newScores = updateScores(choice.weights);
    setScores(newScores);
    setHistory([...history, { questionIndex: currentQuestionIndex, scores: { ...scores } }]);

    if (currentQuestionIndex < STORY_QUESTIONS.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      calculateResult(newScores);
    }
  };

  const handleBack = () => {
    if (history.length > 0) {
      const lastState = history[history.length - 1];
      setCurrentQuestionIndex(lastState.questionIndex);
      setScores(lastState.scores);
      setHistory(history.slice(0, -1));
      setResult(null);
    } else {
      // Go back to Welcome screen
      actions.previousStep();
    }
  };

  const calculateResult = (finalScores) => {
    const getTopChoice = (category) => {
      const sorted = Object.entries(finalScores[category])
        .sort((a, b) => b[1] - a[1]);
      return sorted.length > 0 ? sorted[0][0] : null;
    };

    const suggestedRace = getTopChoice('race') || "Human";
    const suggestedClass = getTopChoice('class') || "Fighter";
    const suggestedBackground = getTopChoice('background') || "Soldier";

    setResult({
      race: suggestedRace,
      class: suggestedClass,
      background: suggestedBackground
    });
  };

  const resolveAndApply = async (mode) => {
    setIsResolving(true);
    try {
      // 1. Load all data
      const [allClasses, allRaces, allBackgrounds] = await Promise.all([
        loadAllClasses(),
        loadAllRaces(),
        loadAllBackgrounds()
      ]);

      // 2. Normalize and find matches
      // Replace underscores with spaces (e.g. Folk_Hero -> Folk Hero)
      const targetRaceName = result.race.replace(/_/g, ' ');
      const targetClassName = result.class.replace(/_/g, ' ');
      const targetBackgroundName = result.background.replace(/_/g, ' ');

      // Find objects. Fuzzy matching could be better, but exact match by name should work for core content.
      // We look for name equality (case-insensitive)
      const raceObj = allRaces.find(r => r.name.toLowerCase() === targetRaceName.toLowerCase()) ||
                      allRaces.find(r => r.name.toLowerCase() === "human"); // Fallback

      const classObj = allClasses.find(c => c.name.toLowerCase() === targetClassName.toLowerCase()) ||
                       allClasses.find(c => c.name.toLowerCase() === "fighter"); // Fallback

      const backgroundObj = allBackgrounds.find(b => b.name.toLowerCase() === targetBackgroundName.toLowerCase()) ||
                            allBackgrounds.find(b => b.name.toLowerCase() === "soldier"); // Fallback

      // 3. Update Context

      // Race
      if (raceObj) {
        actions.updateStepData('step3_species', {
          species: raceObj,
          subrace: null,
          choices: {}
        });
      }

      // Background
      if (backgroundObj) {
        actions.updateStepData('step4_background', {
          background: backgroundObj,
          choices: {},
          personalityTraits: {}
        });
      }

      // Class
      if (classObj) {
        actions.updateStepData('step5_class', {
          characterClass: classObj,
          skills: [],
          features: [],
          choices: {},
          spellcasting: null
        });
      }

      // Switch method to guided so standard steps render
      actions.updateStepData('step1_method', {
        creationMethod: 'guided'
      });

      // 4. Navigate
      if (mode === 'edit') {
        // Go to Step 2 (Ability Scores) - logical start for customization
        actions.setStep(2);
      } else if (mode === 'accept') {
        // Send to Step 2 as well, but in a "Review" mindset.
        // Jumping to review (Step 8) might skip mandatory selections (scores, equipment).
        actions.setStep(2);
      }

    } catch (error) {
      console.error("Failed to resolve story result:", error);
      // Fallback: just go to step 2 without data if something critical fails?
      // Or maybe show an alert. For now, try to proceed.
      actions.setStep(2);
    } finally {
      setIsResolving(false);
    }
  };

  if (result) {
    if (isResolving) {
      return (
        <div className="story-step-container">
           <div className="loading-state">
            <div className="spinner"></div>
            <p>Constructing your destiny...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="story-result-container">
        <h2 className="step-title">Your Story Manifests</h2>
        <p className="step-description">Based on your choices, destiny calls you to be a...</p>

        <div className="result-cards">
          <div className="result-card race">
            <div className="card-label">Species</div>
            <div className="card-value">{result.race.replace(/_/g, ' ')}</div>
            <div className="placeholder-image">
               <div className="placeholder-icon">👤</div>
            </div>
          </div>

          <div className="result-card class">
            <div className="card-label">Class</div>
            <div className="card-value">{result.class.replace(/_/g, ' ')}</div>
            <div className="placeholder-image">
                <div className="placeholder-icon">⚔️</div>
            </div>
          </div>

          <div className="result-card background">
            <div className="card-label">Background</div>
            <div className="card-value">{result.background.replace(/_/g, ' ')}</div>
            <div className="placeholder-image">
                <div className="placeholder-icon">📜</div>
            </div>
          </div>
        </div>

        <div className="story-actions">
          <button className="nav-button back-button" onClick={handleBack}>
            Review Answers
          </button>

          <div className="action-group">
            <button className="nav-button" onClick={() => resolveAndApply('edit')}>
              Customize Character
            </button>
            <button className="nav-button create-button" onClick={() => resolveAndApply('accept')}>
              Accept & Continue
            </button>
          </div>
        </div>

        <div className="restart-link" onClick={() => {
          setResult(null);
          setCurrentQuestionIndex(0);
          setScores({ race: {}, class: {}, background: {} });
          setHistory([]);
        }}>
          Start Over
        </div>
      </div>
    );
  }

  return (
    <div className="story-step-container">
      <div className="question-progress">
        Question {currentQuestionIndex + 1} of {STORY_QUESTIONS.length}
      </div>

      <h2 className="question-text">{currentQuestion.text}</h2>

      <div className="choices-grid">
        {currentQuestion.choices.map((choice, index) => (
          <button
            key={index}
            className="choice-button"
            onClick={() => handleAnswer(choice)}
          >
            {choice.text}
          </button>
        ))}
      </div>

      <button className="nav-button back-button story-back" onClick={handleBack}>
        ◀ Back
      </button>
    </div>
  );
}

export default StoryModeStep;
