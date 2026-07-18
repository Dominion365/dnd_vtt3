/**
 * SummonSelectionPopup.jsx
 * Popup for selecting creatures to summon
 * Used for Find Familiar, Conjure Animals, and similar spells
 * 
 * Features:
 * - Moveable/draggable popup
 * - Flipped 180° for player HUDs on top of screen
 * - Shows AC, HP, CR, count for each option
 * - For Conjure spells: choose # of creatures
 * - Placement phase after confirmation
 * - Cancel before confirmation
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext/index';
import { 
  getSummonOptions,
  SUMMON_SPELL_CONFIG,
  getSummonRange
} from '../../systems/SummonManager';
import { parseCR, calculateCreatureHP, calculateCreatureAC } from '../../systems/ShapeshiftManager';
import { getSizeDisplayName } from '../../config/sizeModifiers';
import './SummonSelectionPopup.css';

/**
 * Format CR for display
 */
const formatCR = (cr) => {
  const value = parseCR(cr);
  if (value === 0.125) return '1/8';
  if (value === 0.25) return '1/4';
  if (value === 0.5) return '1/2';
  return value.toString();
};

/**
 * Format speed for display
 */
const formatSpeed = (speed) => {
  if (!speed) return '30ft';
  if (typeof speed === 'number') return `${speed}ft`;
  
  const parts = [];
  if (speed.walk) parts.push(`${speed.walk}ft`);
  if (speed.fly) parts.push(`fly ${speed.fly}ft`);
  if (speed.swim) parts.push(`swim ${speed.swim}ft`);
  
  return parts.length > 0 ? parts.join(', ') : '30ft';
};

/**
 * SummonSelectionPopup Component
 */
const SummonSelectionPopup = ({
  character,
  spellName,
  spellLevel = null,
  isFlipped = false,
  hudPosition = null,
  onConfirm,
  onCancel,
  onClose
}) => {
  const { state } = useGame();
  const [selectedOption, setSelectedOption] = useState(null); // For Conjure spells
  const [selectedCreature, setSelectedCreature] = useState(null);
  const [step, setStep] = useState('select'); // 'select' | 'creature' | 'confirm'
  const [filter, setFilter] = useState({ search: '' });
  const [position, setPosition] = useState({ x: hudPosition?.x || window.innerWidth / 2 - 250, y: hudPosition?.y || 100 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  
  // Get available monsters from bestiary
  const monsters = useMemo(() => {
    return state.bestiary || state.monsters || [];
  }, [state.bestiary, state.monsters]);
  
  // Get spell configuration and options
  const spellConfig = useMemo(() => {
    return SUMMON_SPELL_CONFIG[spellName] || null;
  }, [spellName]);

  const isSpectralWeapon = spellConfig?.special === 'spectralWeapon';
  
  const summonOptions = useMemo(() => {
    const level = spellLevel || spellConfig?.level || 1;
    return getSummonOptions(spellName, level, monsters);
  }, [spellName, spellLevel, spellConfig, monsters]);
  
  // Determine available creatures based on selection
  const availableCreatures = useMemo(() => {
    if (!summonOptions) return [];
    
    // If spell has predefined creatures
    if (summonOptions.creatures) {
      return summonOptions.creatures;
    }
    
    // If spell has CR-based options
    if (summonOptions.optionsWithCreatures && selectedOption !== null) {
      return summonOptions.optionsWithCreatures[selectedOption]?.creatures || [];
    }
    
    return [];
  }, [summonOptions, selectedOption]);
  
  // Filter creatures
  const filteredCreatures = useMemo(() => {
    if (!filter.search) return availableCreatures;
    
    const searchLower = filter.search.toLowerCase();
    return availableCreatures.filter(c => 
      c.name?.toLowerCase().includes(searchLower)
    );
  }, [availableCreatures, filter.search]);
  
  // Sort creatures by CR then name
  const sortedCreatures = useMemo(() => {
    return [...filteredCreatures].sort((a, b) => {
      const crDiff = parseCR(b.cr) - parseCR(a.cr);
      if (crDiff !== 0) return crDiff;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [filteredCreatures]);
  
  // Dragging handlers
  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('.summon-header')) {
      setIsDragging(true);
      dragOffset.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y
      };
    }
  }, [position]);
  
  const handleMouseMove = useCallback((e) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragOffset.current.x,
        y: e.clientY - dragOffset.current.y
      });
    }
  }, [isDragging]);
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);
  
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);
  
  // Handle option selection (for Conjure spells)
  const handleOptionSelect = useCallback((index) => {
    setSelectedOption(index);
    setStep('creature');
  }, []);
  
  // Handle creature selection
  const handleCreatureSelect = useCallback((creature) => {
    setSelectedCreature(creature);
    setStep('confirm');
  }, []);
  
  // Handle back
  const handleBack = useCallback(() => {
    if (step === 'creature') {
      setStep('select');
      setSelectedOption(null);
    } else if (step === 'confirm') {
      setStep('creature');
      setSelectedCreature(null);
    }
  }, [step]);
  
  // Handle confirm
  const handleConfirm = useCallback(() => {
    if (selectedCreature) {
      const count = selectedOption !== null 
        ? summonOptions.optionsWithCreatures?.[selectedOption]?.count || 1
        : spellConfig?.maxCount || 1;
      
      onConfirm?.(selectedCreature, {
        spellName,
        spellLevel: spellLevel || spellConfig?.level,
        count,
        range: getSummonRange(spellName),
        concentration: spellConfig?.concentration || false,
        duration: spellConfig?.duration,
        canDismiss: spellConfig?.canDismiss,
        weaponType: selectedCreature.spiritualWeaponType
      });
    }
  }, [selectedCreature, selectedOption, summonOptions, spellConfig, spellName, spellLevel, onConfirm]);
  
  // Get selected count for display
  const getSelectedCount = () => {
    if (selectedOption !== null && summonOptions?.optionsWithCreatures) {
      return summonOptions.optionsWithCreatures[selectedOption]?.count || 1;
    }
    return spellConfig?.maxCount || 1;
  };
  
  if (!spellConfig) {
    return null;
  }
  
  return createPortal(
    <div className="summon-overlay" onClick={onClose}>
      <div 
        ref={dragRef}
        className={`summon-popup ${isFlipped ? 'flipped' : ''}`}
        style={{ 
          left: position.x, 
          top: position.y,
          transform: isFlipped ? 'rotate(180deg)' : 'none'
        }}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={handleMouseDown}
      >
        {/* Header */}
        <div className="summon-header">
          <div className="summon-title">
            <span className="summon-icon">✨</span>
            <h2>{spellName}</h2>
          </div>
          <div className="summon-subtitle">
            {spellConfig.description}
          </div>
          <button className="summon-close-btn" onClick={onClose}>×</button>
        </div>
        
        {/* Progress Indicator */}
        <div className="summon-progress">
          <div className={`progress-step ${step === 'select' ? 'active' : selectedOption !== null ? 'complete' : ''}`}>
            <span className="step-num">1</span>
            <span className="step-label">
              {isSpectralWeapon ? 'Form' : spellConfig.options ? 'Option' : 'Select'}
            </span>
          </div>
          <div className="progress-connector" />
          <div className={`progress-step ${step === 'creature' ? 'active' : selectedCreature ? 'complete' : ''}`}>
            <span className="step-num">2</span>
            <span className="step-label">{isSpectralWeapon ? 'Weapon' : 'Creature'}</span>
          </div>
          <div className="progress-connector" />
          <div className={`progress-step ${step === 'confirm' ? 'active' : ''}`}>
            <span className="step-num">3</span>
            <span className="step-label">Confirm</span>
          </div>
        </div>
        
        {/* Content */}
        <div className="summon-content">
          {/* Step 1: Select Option (for Conjure spells) */}
          {step === 'select' && spellConfig.options && (
            <div className="summon-options-list">
              <h3>Choose summoning option:</h3>
              {summonOptions?.optionsWithCreatures?.map((option, index) => (
                <div 
                  key={index}
                  className="summon-option-card"
                  onClick={() => handleOptionSelect(index)}
                >
                  <div className="option-description">{option.description}</div>
                  <div className="option-details">
                    <span className="option-count">{option.count}×</span>
                    <span className="option-cr">CR ≤ {formatCR(option.crMax)}</span>
                    <span className="option-available">{option.creatures?.length || 0} available</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Step 1 alternative: Direct creature list (for Find Familiar, etc.) */}
          {step === 'select' && !spellConfig.options && (
            <div className="summon-creature-list">
              {!isSpectralWeapon && (
                <input
                  type="text"
                  placeholder="Search creatures..."
                  value={filter.search}
                  onChange={(e) => setFilter(f => ({ ...f, search: e.target.value }))}
                  className="summon-search"
                />
              )}
              
              <div className="creature-grid">
                {sortedCreatures.map((creature, index) => {
                  const hp = calculateCreatureHP(creature);
                  const ac = calculateCreatureAC(creature);
                  
                  return (
                    <div
                      key={`${creature.name}-${index}`}
                      className={`creature-card ${selectedCreature?.name === creature.name ? 'selected' : ''}`}
                      onClick={() => handleCreatureSelect(creature)}
                    >
                      <div className="creature-name">{creature.displayName || creature.name}</div>
                      {isSpectralWeapon ? (
                        <div className="creature-stats">
                          <span className="creature-hp">1 square</span>
                          <span className="creature-ac">Move 20ft</span>
                        </div>
                      ) : (
                        <div className="creature-stats">
                          <span className="creature-hp">HP {hp}</span>
                          <span className="creature-ac">AC {ac}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* Step 2: Select Creature */}
          {step === 'creature' && (
            <div className="summon-creature-list">
              <input
                type="text"
                placeholder="Search creatures..."
                value={filter.search}
                onChange={(e) => setFilter(f => ({ ...f, search: e.target.value }))}
                className="summon-search"
              />
              
              <div className="creature-grid">
                {sortedCreatures.length === 0 ? (
                  <div className="no-creatures">No creatures available for this option.</div>
                ) : (
                  sortedCreatures.map((creature, index) => {
                    const hp = calculateCreatureHP(creature);
                    const ac = calculateCreatureAC(creature);
                    const size = Array.isArray(creature.size) ? creature.size[0] : creature.size;
                    
                    return (
                      <div
                        key={`${creature.name}-${index}`}
                        className={`creature-card ${selectedCreature?.name === creature.name ? 'selected' : ''}`}
                        onClick={() => handleCreatureSelect(creature)}
                      >
                        <div className="creature-header">
                          <span className="creature-name">{creature.name}</span>
                          <span className="creature-cr">CR {formatCR(creature.cr)}</span>
                        </div>
                        <div className="creature-stats">
                          <span className="creature-hp">❤️ {hp}</span>
                          <span className="creature-ac">🛡️ {ac}</span>
                          <span className="creature-size">{getSizeDisplayName(size)}</span>
                        </div>
                        <div className="creature-speed">{formatSpeed(creature.speed)}</div>
                      </div>
                    );
                  })
                )}
              </div>
              
              <button className="back-btn" onClick={handleBack}>← Back</button>
            </div>
          )}
          
          {/* Step 3: Confirm */}
          {step === 'confirm' && selectedCreature && (
            <div className="summon-confirm">
              <h3>{isSpectralWeapon ? 'Confirm Weapon' : 'Confirm Summoning'}</h3>
              
              <div className="confirm-summary">
                <div className="confirm-creature">
                  <span className="confirm-count">{getSelectedCount()}×</span>
                  <span className="confirm-name">{selectedCreature.displayName || selectedCreature.name}</span>
                </div>
                
                <div className="confirm-stats">
                  {isSpectralWeapon ? (
                    <>
                      <div className="confirm-stat">
                        <span className="stat-label">Space</span>
                        <span className="stat-value">1 square</span>
                      </div>
                      <div className="confirm-stat">
                        <span className="stat-label">Move</span>
                        <span className="stat-value">20ft</span>
                      </div>
                      <div className="confirm-stat">
                        <span className="stat-label">Attack</span>
                        <span className="stat-value">Force</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="confirm-stat">
                        <span className="stat-label">HP</span>
                        <span className="stat-value">{calculateCreatureHP(selectedCreature)}</span>
                      </div>
                      <div className="confirm-stat">
                        <span className="stat-label">AC</span>
                        <span className="stat-value">{calculateCreatureAC(selectedCreature)}</span>
                      </div>
                      <div className="confirm-stat">
                        <span className="stat-label">CR</span>
                        <span className="stat-value">{formatCR(selectedCreature.cr)}</span>
                      </div>
                    </>
                  )}
                </div>
                
                <div className="confirm-info">
                  <div className="info-row">
                    <span className="info-label">Range:</span>
                    <span className="info-value">{getSummonRange(spellName)}ft</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Duration:</span>
                    <span className="info-value">
                      {spellConfig.duration === 'untilDismissed' 
                        ? 'Until Dismissed' 
                        : spellConfig.duration?.hours 
                          ? `${spellConfig.duration.hours} hour(s)`
                          : spellConfig.duration?.rounds 
                            ? `${spellConfig.duration.rounds} rounds`
                            : 'Instantaneous'}
                    </span>
                  </div>
                  {spellConfig.concentration && (
                    <div className="info-row concentration">
                      <span className="info-label">⚡ Concentration</span>
                    </div>
                  )}
                </div>
              </div>
              
              <p className="placement-hint">
                After confirming, click on the map to place your {isSpectralWeapon ? 'weapon' : getSelectedCount() > 1 ? 'creatures' : 'creature'}.
              </p>
              
              <button className="back-btn" onClick={handleBack}>← Back</button>
            </div>
          )}
        </div>
        
        {/* Actions */}
        <div className="summon-actions">
          <button className="summon-cancel-btn" onClick={onCancel || onClose}>
            Cancel
          </button>
          {step === 'confirm' && (
            <button 
              className="summon-confirm-btn"
              onClick={handleConfirm}
              disabled={!selectedCreature}
            >
              ✨ Summon
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default SummonSelectionPopup;
