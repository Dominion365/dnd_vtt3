/**
 * ReadyActionPopup.jsx
 * Popup component for configuring the Ready action
 * Allows players to select a trigger condition and an action to ready
 */

import React, { useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { READY_TRIGGERS } from '../../systems/ActionDefinitions';
import './ReadyActionPopup.css';

const ReadyActionPopup = ({
  character,
  availableActions,
  onConfirm,
  onCancel,
  position = 'center'
}) => {
  const [selectedTrigger, setSelectedTrigger] = useState(null);
  const [customTrigger, setCustomTrigger] = useState('');
  const [selectedAction, setSelectedAction] = useState(null);
  const [step, setStep] = useState('trigger'); // 'trigger' | 'action' | 'confirm'

  // Filter actions that can be readied (not Ready itself, not movement)
  const readiableActions = availableActions?.filter(action => 
    action.id !== 'ready' && 
    action.id !== 'dash' &&
    action.actionCost !== 'movement'
  ) || [];

  const handleTriggerSelect = useCallback((trigger) => {
    setSelectedTrigger(trigger);
    if (trigger.id !== 'custom') {
      setStep('action');
    }
  }, []);

  const handleCustomTriggerConfirm = useCallback(() => {
    if (customTrigger.trim()) {
      setSelectedTrigger({
        id: 'custom',
        label: customTrigger.trim(),
        condition: 'custom'
      });
      setStep('action');
    }
  }, [customTrigger]);

  const handleActionSelect = useCallback((action) => {
    setSelectedAction(action);
    setStep('confirm');
  }, []);

  const handleConfirm = useCallback(() => {
    if (selectedTrigger && selectedAction) {
      onConfirm({
        trigger: selectedTrigger,
        action: selectedAction
      });
    }
  }, [selectedTrigger, selectedAction, onConfirm]);

  const handleBack = useCallback(() => {
    if (step === 'action') {
      setStep('trigger');
      setSelectedAction(null);
    } else if (step === 'confirm') {
      setStep('action');
    }
  }, [step]);

  return createPortal(
    <div className="ready-action-overlay" onClick={onCancel}>
      <div 
        className={`ready-action-popup ${position}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="ready-action-header">
          <span className="ready-icon">⏸️</span>
          <h2>Ready Action</h2>
          <button className="ready-close-btn" onClick={onCancel}>×</button>
        </div>

        {/* Progress indicator */}
        <div className="ready-progress">
          <div className={`progress-step ${step === 'trigger' ? 'active' : selectedTrigger ? 'complete' : ''}`}>
            <span className="step-number">1</span>
            <span className="step-label">Trigger</span>
          </div>
          <div className="progress-connector" />
          <div className={`progress-step ${step === 'action' ? 'active' : selectedAction ? 'complete' : ''}`}>
            <span className="step-number">2</span>
            <span className="step-label">Action</span>
          </div>
          <div className="progress-connector" />
          <div className={`progress-step ${step === 'confirm' ? 'active' : ''}`}>
            <span className="step-number">3</span>
            <span className="step-label">Confirm</span>
          </div>
        </div>

        {/* Content based on step */}
        <div className="ready-action-content">
          {/* Step 1: Select Trigger */}
          {step === 'trigger' && (
            <div className="step-content trigger-step">
              <h3>When should the action trigger?</h3>
              <div className="trigger-options">
                {READY_TRIGGERS.map((trigger) => (
                  <button
                    key={trigger.id}
                    className={`trigger-option ${selectedTrigger?.id === trigger.id ? 'selected' : ''}`}
                    onClick={() => handleTriggerSelect(trigger)}
                  >
                    <span className="trigger-label">{trigger.label}</span>
                  </button>
                ))}
              </div>
              
              {/* Custom trigger input */}
              {selectedTrigger?.id === 'custom' && (
                <div className="custom-trigger-input">
                  <input
                    type="text"
                    placeholder="Describe your trigger condition..."
                    value={customTrigger}
                    onChange={(e) => setCustomTrigger(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleCustomTriggerConfirm()}
                    autoFocus
                  />
                  <button 
                    className="custom-trigger-confirm"
                    onClick={handleCustomTriggerConfirm}
                    disabled={!customTrigger.trim()}
                  >
                    Continue
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Select Action */}
          {step === 'action' && (
            <div className="step-content action-step">
              <h3>What action will you take?</h3>
              <div className="action-options">
                {readiableActions.map((action) => (
                  <button
                    key={action.id}
                    className={`action-option ${selectedAction?.id === action.id ? 'selected' : ''}`}
                    onClick={() => handleActionSelect(action)}
                  >
                    <span className="action-icon">{action.icon}</span>
                    <span className="action-name">{action.name}</span>
                    <span className="action-desc">{action.description?.slice(0, 50)}...</span>
                  </button>
                ))}
              </div>
              <button className="back-button" onClick={handleBack}>
                ← Back to Triggers
              </button>
            </div>
          )}

          {/* Step 3: Confirm */}
          {step === 'confirm' && (
            <div className="step-content confirm-step">
              <h3>Ready this action?</h3>
              
              <div className="ready-summary">
                <div className="summary-section">
                  <label>Trigger:</label>
                  <span className="summary-value">{selectedTrigger?.label}</span>
                </div>
                <div className="summary-section">
                  <label>Action:</label>
                  <span className="summary-value">
                    <span className="action-icon">{selectedAction?.icon}</span>
                    {selectedAction?.name}
                  </span>
                </div>
              </div>

              <div className="ready-info">
                <p>
                  When the trigger occurs, you can use your <strong>reaction</strong> to 
                  perform the readied action. The ready state lasts until the start of your next turn.
                </p>
              </div>

              <div className="confirm-buttons">
                <button className="back-button" onClick={handleBack}>
                  ← Back
                </button>
                <button className="confirm-button" onClick={handleConfirm}>
                  Ready Action ⏸️
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Actor info */}
        <div className="ready-actor-info">
          <span className="actor-name">{character?.name || 'Unknown'}</span>
        </div>
      </div>
    </div>,
    document.body
  );
};

/**
 * ReadyActionIndicator - Shows in the action bar when an action is readied
 */
export const ReadyActionIndicator = ({
  readiedAction,
  trigger,
  onTrigger,
  onCancel
}) => {
  if (!readiedAction) return null;

  return (
    <div className="ready-action-indicator">
      <div className="ready-indicator-header">
        <span className="ready-icon">⏸️</span>
        <span className="ready-label">Action Readied</span>
      </div>
      <div className="ready-indicator-content">
        <div className="readied-action">
          <span className="action-icon">{readiedAction.icon}</span>
          <span className="action-name">{readiedAction.name}</span>
        </div>
        <div className="readied-trigger">
          <span className="trigger-label">Trigger: {trigger?.label}</span>
        </div>
      </div>
      <div className="ready-indicator-actions">
        <button 
          className="trigger-now-button"
          onClick={onTrigger}
          title="Execute the readied action now"
        >
          Trigger Now!
        </button>
        <button 
          className="cancel-ready-button"
          onClick={onCancel}
          title="Cancel the readied action"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default ReadyActionPopup;
