/**
 * DominatedCreaturePopup.jsx
 * Popup component for controlling dominated/charmed creatures
 * Shows monster's available attacks and allows player to select targets
 */

import React, { useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext/index';
import './DominatedCreaturePopup.css';

/**
 * Parse monster action entries to extract attack info
 */
const parseMonsterAction = (action) => {
  if (!action) return null;
  
  const entries = action.entries || [];
  let attackInfo = {
    name: action.name || 'Attack',
    type: 'melee',
    toHit: 0,
    damage: '1d6',
    damageType: 'bludgeoning',
    reach: 5,
    range: null,
    description: ''
  };
  
  for (const entry of entries) {
    if (typeof entry !== 'string') continue;
    
    // Parse attack type
    if (entry.includes('{@atk mw}') || entry.includes('Melee Weapon Attack')) {
      attackInfo.type = 'melee';
    } else if (entry.includes('{@atk rw}') || entry.includes('Ranged Weapon Attack')) {
      attackInfo.type = 'ranged';
    } else if (entry.includes('{@atk ms}') || entry.includes('Melee Spell Attack')) {
      attackInfo.type = 'melee_spell';
    } else if (entry.includes('{@atk rs}') || entry.includes('Ranged Spell Attack')) {
      attackInfo.type = 'ranged_spell';
    }
    
    // Parse to hit bonus
    const hitMatch = entry.match(/\{@hit\s+(\d+)\}/i) || entry.match(/\+(\d+)\s+to hit/i);
    if (hitMatch) {
      attackInfo.toHit = parseInt(hitMatch[1]);
    }
    
    // Parse damage
    const damageMatch = entry.match(/\{@damage\s+([^}]+)\}/i) || entry.match(/(\d+d\d+(?:\s*\+\s*\d+)?)/i);
    if (damageMatch) {
      attackInfo.damage = damageMatch[1];
    }
    
    // Parse damage type
    const damageTypes = ['slashing', 'piercing', 'bludgeoning', 'fire', 'cold', 'lightning', 'thunder', 'poison', 'acid', 'necrotic', 'radiant', 'force', 'psychic'];
    for (const type of damageTypes) {
      if (entry.toLowerCase().includes(type)) {
        attackInfo.damageType = type;
        break;
      }
    }
    
    // Parse reach
    const reachMatch = entry.match(/reach\s+(\d+)\s*ft/i);
    if (reachMatch) {
      attackInfo.reach = parseInt(reachMatch[1]);
    }
    
    // Parse range
    const rangeMatch = entry.match(/range\s+(\d+)(?:\/(\d+))?\s*ft/i);
    if (rangeMatch) {
      attackInfo.range = {
        normal: parseInt(rangeMatch[1]),
        long: rangeMatch[2] ? parseInt(rangeMatch[2]) : parseInt(rangeMatch[1]) * 2
      };
    }
    
    // Store description
    attackInfo.description = entry.replace(/\{@\w+\s+([^}]+)\}/g, '$1').substring(0, 100);
  }
  
  return attackInfo;
};

/**
 * Get icon for action type
 */
const getActionIcon = (action) => {
  const name = action?.name?.toLowerCase() || '';
  const type = action?.type || 'melee';
  
  if (name.includes('bite')) return '🦷';
  if (name.includes('claw')) return '🐾';
  if (name.includes('sword') || name.includes('scimitar')) return '⚔️';
  if (name.includes('bow') || name.includes('arrow')) return '🏹';
  if (name.includes('staff') || name.includes('magic')) return '🪄';
  if (name.includes('breath')) return '🔥';
  if (name.includes('tail')) return '🦎';
  if (name.includes('slam') || name.includes('fist')) return '👊';
  if (type === 'ranged' || type === 'ranged_spell') return '🎯';
  
  return '⚔️';
};

/**
 * DominatedCreaturePopup Component
 */
const DominatedCreaturePopup = ({
  creature,
  controllerId,
  controllerName,
  validTargets = [],
  onSelectAction,
  onMove,
  onEndControl,
  onClose
}) => {
  const { state, dispatch } = useGame();
  const [selectedAction, setSelectedAction] = useState(null);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [step, setStep] = useState('action'); // 'action' | 'target' | 'confirm'
  const [showMoveOption, setShowMoveOption] = useState(false);
  
  // Parse creature's available actions
  const availableActions = useMemo(() => {
    const actions = creature?.template?.actions || creature?.actions || [];
    return actions
      .filter(a => a.name !== 'Multiattack') // Filter out multiattack for simplicity
      .map(action => ({
        ...action,
        parsedInfo: parseMonsterAction(action),
        icon: getActionIcon(action)
      }));
  }, [creature]);
  
  // Get creature's movement speed
  const movementSpeed = useMemo(() => {
    const speed = creature?.speed;
    if (typeof speed === 'object') {
      return speed.walk || 30;
    }
    return speed || 30;
  }, [creature]);
  
  // Handle action selection
  const handleActionSelect = useCallback((action) => {
    setSelectedAction(action);
    setStep('target');
  }, []);
  
  // Handle target selection
  const handleTargetSelect = useCallback((target) => {
    setSelectedTarget(target);
    setStep('confirm');
  }, []);
  
  // Handle confirm attack
  const handleConfirmAttack = useCallback(() => {
    if (selectedAction && selectedTarget) {
      onSelectAction?.(selectedAction, selectedTarget);
      onClose?.();
    }
  }, [selectedAction, selectedTarget, onSelectAction, onClose]);
  
  // Handle move action
  const handleMove = useCallback(() => {
    setShowMoveOption(true);
    onMove?.();
  }, [onMove]);
  
  // Handle release control
  const handleReleaseControl = useCallback(() => {
    onEndControl?.();
    onClose?.();
  }, [onEndControl, onClose]);
  
  // Handle back button
  const handleBack = useCallback(() => {
    if (step === 'target') {
      setStep('action');
      setSelectedAction(null);
    } else if (step === 'confirm') {
      setStep('target');
      setSelectedTarget(null);
    }
  }, [step]);
  
  // Get creature portrait
  const creaturePortrait = creature?.portraitPath || creature?.token || null;
  
  // Calculate if target is in range
  const isTargetInRange = useCallback((target) => {
    if (!selectedAction?.parsedInfo || !creature || !target) return false;
    
    const dx = Math.abs(creature.gridX - target.gridX);
    const dy = Math.abs(creature.gridY - target.gridY);
    const distance = Math.max(dx, dy); // Chebyshev distance
    
    const actionInfo = selectedAction.parsedInfo;
    if (actionInfo.range) {
      return distance <= Math.floor(actionInfo.range.normal / 5);
    } else {
      return distance <= Math.floor(actionInfo.reach / 5) + 0.5;
    }
  }, [selectedAction, creature]);
  
  return createPortal(
    <div className="dominated-creature-overlay" onClick={onClose}>
      <div 
        className="dominated-creature-popup"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="dominated-header">
          <div className="dominated-creature-info">
            {creaturePortrait && (
              <img 
                src={creaturePortrait} 
                alt={creature?.name}
                className="dominated-creature-portrait"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            )}
            <div className="dominated-creature-details">
              <h2 className="dominated-creature-name">{creature?.name || 'Dominated Creature'}</h2>
              <span className="dominated-status">
                💜 Dominated by {controllerName || 'Player'}
              </span>
            </div>
          </div>
          <button className="dominated-close-btn" onClick={onClose}>×</button>
        </div>
        
        {/* Creature Stats Bar */}
        <div className="dominated-stats-bar">
          <div className="stat-item">
            <span className="stat-label">HP</span>
            <span className="stat-value">{creature?.hp || creature?.currentHP || '?'}/{creature?.maxHp || creature?.maxHP || '?'}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">AC</span>
            <span className="stat-value">{creature?.ac || '?'}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Speed</span>
            <span className="stat-value">{movementSpeed}ft</span>
          </div>
        </div>
        
        {/* Progress Steps */}
        <div className="dominated-progress">
          <div className={`progress-step ${step === 'action' ? 'active' : selectedAction ? 'complete' : ''}`}>
            <span className="step-number">1</span>
            <span className="step-label">Action</span>
          </div>
          <div className="progress-connector" />
          <div className={`progress-step ${step === 'target' ? 'active' : selectedTarget ? 'complete' : ''}`}>
            <span className="step-number">2</span>
            <span className="step-label">Target</span>
          </div>
          <div className="progress-connector" />
          <div className={`progress-step ${step === 'confirm' ? 'active' : ''}`}>
            <span className="step-number">3</span>
            <span className="step-label">Execute</span>
          </div>
        </div>
        
        {/* Content based on step */}
        <div className="dominated-content">
          {/* Step 1: Select Action */}
          {step === 'action' && (
            <div className="step-content action-step">
              <h3>Choose an action for {creature?.name}</h3>
              
              <div className="action-options">
                {/* Movement Option */}
                <button
                  className="action-option move-option"
                  onClick={handleMove}
                >
                  <span className="action-icon">🏃</span>
                  <div className="action-details">
                    <span className="action-name">Move</span>
                    <span className="action-desc">Move up to {movementSpeed}ft</span>
                  </div>
                </button>
                
                {/* Attack Actions */}
                {availableActions.map((action, index) => (
                  <button
                    key={index}
                    className={`action-option ${selectedAction === action ? 'selected' : ''}`}
                    onClick={() => handleActionSelect(action)}
                  >
                    <span className="action-icon">{action.icon}</span>
                    <div className="action-details">
                      <span className="action-name">{action.name}</span>
                      <span className="action-desc">
                        {action.parsedInfo?.toHit ? `+${action.parsedInfo.toHit} to hit` : ''}
                        {action.parsedInfo?.damage ? ` | ${action.parsedInfo.damage} ${action.parsedInfo.damageType}` : ''}
                      </span>
                    </div>
                    <span className="action-range">
                      {action.parsedInfo?.range 
                        ? `${action.parsedInfo.range.normal}ft` 
                        : `${action.parsedInfo?.reach || 5}ft`}
                    </span>
                  </button>
                ))}
                
                {availableActions.length === 0 && (
                  <div className="no-actions-message">
                    No attack actions available
                  </div>
                )}
              </div>
              
              {/* Release Control Button */}
              <button 
                className="release-control-button"
                onClick={handleReleaseControl}
              >
                🔓 Release Control
              </button>
            </div>
          )}
          
          {/* Step 2: Select Target */}
          {step === 'target' && (
            <div className="step-content target-step">
              <h3>Select a target for {selectedAction?.name}</h3>
              
              <div className="selected-action-summary">
                <span className="action-icon">{selectedAction?.icon}</span>
                <span className="action-name">{selectedAction?.name}</span>
                <span className="action-range">
                  Range: {selectedAction?.parsedInfo?.range 
                    ? `${selectedAction.parsedInfo.range.normal}ft` 
                    : `${selectedAction?.parsedInfo?.reach || 5}ft reach`}
                </span>
              </div>
              
              <div className="target-options">
                {validTargets.map((target, index) => {
                  const inRange = isTargetInRange(target);
                  return (
                    <button
                      key={target.id || index}
                      className={`target-option ${selectedTarget?.id === target.id ? 'selected' : ''} ${!inRange ? 'out-of-range' : ''}`}
                      onClick={() => inRange && handleTargetSelect(target)}
                      disabled={!inRange}
                    >
                      {target.portraitPath && (
                        <img 
                          src={target.portraitPath}
                          alt={target.name}
                          className="target-portrait"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      )}
                      <div className="target-details">
                        <span className="target-name">{target.name}</span>
                        <span className="target-info">
                          HP: {target.hp ?? target.currentHP ?? '?'} | AC: {target.ac ?? '?'}
                        </span>
                      </div>
                      {!inRange && <span className="out-of-range-label">Out of Range</span>}
                    </button>
                  );
                })}
                
                {validTargets.length === 0 && (
                  <div className="no-targets-message">
                    No valid targets in range
                  </div>
                )}
              </div>
              
              <button className="back-button" onClick={handleBack}>
                ← Back to Actions
              </button>
            </div>
          )}
          
          {/* Step 3: Confirm */}
          {step === 'confirm' && (
            <div className="step-content confirm-step">
              <h3>Confirm Attack</h3>
              
              <div className="attack-summary">
                <div className="attack-actor">
                  {creaturePortrait && (
                    <img 
                      src={creaturePortrait}
                      alt={creature?.name}
                      className="summary-portrait"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  )}
                  <span className="actor-name">{creature?.name}</span>
                </div>
                
                <div className="attack-action">
                  <span className="action-icon">{selectedAction?.icon}</span>
                  <span className="action-name">{selectedAction?.name}</span>
                </div>
                
                <div className="attack-arrow">→</div>
                
                <div className="attack-target">
                  {selectedTarget?.portraitPath && (
                    <img 
                      src={selectedTarget.portraitPath}
                      alt={selectedTarget?.name}
                      className="summary-portrait"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  )}
                  <span className="target-name">{selectedTarget?.name}</span>
                </div>
              </div>
              
              <div className="attack-details">
                <div className="detail-row">
                  <span className="detail-label">Attack Bonus:</span>
                  <span className="detail-value">+{selectedAction?.parsedInfo?.toHit || 0}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Damage:</span>
                  <span className="detail-value">{selectedAction?.parsedInfo?.damage || '1d6'} {selectedAction?.parsedInfo?.damageType || 'damage'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Target AC:</span>
                  <span className="detail-value">{selectedTarget?.ac ?? '?'}</span>
                </div>
              </div>
              
              <div className="confirm-buttons">
                <button className="back-button" onClick={handleBack}>
                  ← Back
                </button>
                <button className="confirm-button" onClick={handleConfirmAttack}>
                  ⚔️ Execute Attack
                </button>
              </div>
            </div>
          )}
        </div>
        
        {/* Footer with creature info */}
        <div className="dominated-footer">
          <span className="control-info">
            💜 Under your control until concentration ends or you release
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DominatedCreaturePopup;
