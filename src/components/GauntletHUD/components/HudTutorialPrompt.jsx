import React from 'react';

const HudTutorialPrompt = ({
  step,
  stepIndex,
  totalSteps,
  playerName,
  pendingCount,
  onBack,
  onNext
}) => {
  if (!step) return null;

  const isFinalStep = stepIndex >= totalSteps - 1;
  const progress = totalSteps > 0 ? ((stepIndex + 1) / totalSteps) * 100 : 0;

  return (
    <div className="hud-tutorial-card" role="dialog" aria-live="polite">
      <div className="hud-tutorial-progress">
        <span>{stepIndex + 1}/{totalSteps}</span>
        <span>{playerName || 'Player'}</span>
      </div>
      <div className="hud-tutorial-progress-bar">
        <div style={{ width: `${progress}%` }} />
      </div>
      <h3>{step.title}</h3>
      <p>{step.body}</p>
      {isFinalStep && pendingCount > 0 && (
        <div className="hud-tutorial-waiting">
          Waiting for {pendingCount} more player{pendingCount === 1 ? '' : 's'} after you are ready.
        </div>
      )}
      <div className="hud-tutorial-actions">
        <button
          type="button"
          className="hud-tutorial-back"
          onClick={onBack}
          disabled={stepIndex === 0}
        >
          Back
        </button>
        <button
          type="button"
          className="hud-tutorial-next"
          onClick={onNext}
        >
          {isFinalStep ? 'Ready' : 'Next'}
        </button>
      </div>
    </div>
  );
};

export default HudTutorialPrompt;
