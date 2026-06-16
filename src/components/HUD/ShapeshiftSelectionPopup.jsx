/**
 * ShapeshiftSelectionPopup.jsx
 * Popup for selecting shapeshift/transformation forms
 * Used for Wild Shape, Polymorph, and similar effects
 * 
 * Features:
 * - Moveable/draggable popup
 * - Flipped 180° for player HUDs on top of screen
 * - Shows AC, HP, Speed, CR for each form
 * - Filter by CR, size, movement type
 * - Cancel before confirmation
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext/index';
import { 
  getWildShapeLimits, 
  filterValidWildShapeForms, 
  filterValidPolymorphForms,
  parseCR,
  calculateCreatureHP,
  calculateCreatureAC
} from '../../systems/ShapeshiftManager';
import { getSizeDisplayName } from '../../config/sizeModifiers';
import './ShapeshiftSelectionPopup.css';

/**
 * Get speed display string from speed object
 */
const formatSpeed = (speed) => {
  if (!speed) return '30ft';
  if (typeof speed === 'number') return `${speed}ft`;
  
  const parts = [];
  if (speed.walk) parts.push(`${speed.walk}ft`);
  if (speed.fly) parts.push(`fly ${speed.fly}ft`);
  if (speed.swim) parts.push(`swim ${speed.swim}ft`);
  if (speed.climb) parts.push(`climb ${speed.climb}ft`);
  if (speed.burrow) parts.push(`burrow ${speed.burrow}ft`);
  
  return parts.length > 0 ? parts.join(', ') : '30ft';
};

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
 * ShapeshiftSelectionPopup Component
 */
const ShapeshiftSelectionPopup = ({
  character,
  transformType = 'wildshape', // 'wildshape' | 'polymorph' | 'truepolymorph'
  spellData = null,
  targetLevel = null, // For polymorph - target's level
  isFlipped = false, // Whether to flip for top-of-screen HUD
  hudPosition = null, // Position of the associated HUD { x, y }
  onConfirm,
  onCancel,
  onClose
}) => {
  const { state } = useGame();
  const [selectedForm, setSelectedForm] = useState(null);
  const [filter, setFilter] = useState({ cr: null, size: null, movement: null, search: '' });
  const [position, setPosition] = useState({ x: hudPosition?.x || window.innerWidth / 2 - 250, y: hudPosition?.y || 100 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  
  // Get available monsters from bestiary
  const monsters = useMemo(() => {
    return state.bestiary || state.monsters || [];
  }, [state.bestiary, state.monsters]);
  
  // Determine valid forms based on transform type
  const validForms = useMemo(() => {
    if (transformType === 'wildshape') {
      // Get druid level and circle
      const level = character?.level || character?.characterLevel || 1;
      const isMoonDruid = character?.subclass?.toLowerCase().includes('moon') ||
                         character?.features?.some(f => f.name?.toLowerCase().includes('moon'));
      
      const limits = getWildShapeLimits(level, isMoonDruid);
      return filterValidWildShapeForms(monsters, limits);
    }
    
    if (transformType === 'polymorph') {
      const level = targetLevel || character?.level || 1;
      return filterValidPolymorphForms(monsters, level);
    }
    
    // True polymorph - all creatures up to caster level
    return monsters.filter(m => parseCR(m.cr) <= (character?.level || 20));
  }, [transformType, character, monsters, targetLevel]);
  
  // Apply filters
  const filteredForms = useMemo(() => {
    return validForms.filter(form => {
      // CR filter
      if (filter.cr !== null) {
        const cr = parseCR(form.cr);
        if (cr > filter.cr) return false;
      }
      
      // Size filter
      if (filter.size) {
        const formSize = Array.isArray(form.size) ? form.size[0] : form.size;
        if (formSize !== filter.size) return false;
      }
      
      // Movement filter
      if (filter.movement) {
        const speed = form.speed || {};
        if (filter.movement === 'fly' && !speed.fly) return false;
        if (filter.movement === 'swim' && !speed.swim) return false;
        if (filter.movement === 'climb' && !speed.climb) return false;
      }
      
      // Search filter
      if (filter.search) {
        const searchLower = filter.search.toLowerCase();
        if (!form.name?.toLowerCase().includes(searchLower)) return false;
      }
      
      return true;
    });
  }, [validForms, filter]);
  
  // Sort forms by CR then name
  const sortedForms = useMemo(() => {
    return [...filteredForms].sort((a, b) => {
      const crDiff = parseCR(b.cr) - parseCR(a.cr);
      if (crDiff !== 0) return crDiff;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [filteredForms]);
  
  // Get available CR options for filter
  const crOptions = useMemo(() => {
    const crs = new Set(validForms.map(f => parseCR(f.cr)));
    return Array.from(crs).sort((a, b) => b - a);
  }, [validForms]);
  
  // Dragging handlers
  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('.shapeshift-header')) {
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
  
  // Handle form selection
  const handleFormSelect = useCallback((form) => {
    setSelectedForm(form);
  }, []);
  
  // Handle confirm
  const handleConfirm = useCallback(() => {
    if (selectedForm) {
      onConfirm?.(selectedForm, transformType);
    }
  }, [selectedForm, transformType, onConfirm]);
  
  // Get transform type label
  const getTypeLabel = () => {
    switch (transformType) {
      case 'wildshape': return 'Wild Shape';
      case 'polymorph': return 'Polymorph';
      case 'truepolymorph': return 'True Polymorph';
      default: return 'Transform';
    }
  };
  
  // Get character's current stats for comparison
  const originalStats = {
    hp: character?.hp || character?.hitPoints?.current || 0,
    maxHp: character?.maxHp || character?.hitPoints?.max || 0,
    ac: character?.ac || character?.armorClass || 10
  };
  
  return createPortal(
    <div className="shapeshift-overlay" onClick={onClose}>
      <div 
        ref={dragRef}
        className={`shapeshift-popup ${isFlipped ? 'flipped' : ''}`}
        style={{ 
          left: position.x, 
          top: position.y,
          transform: isFlipped ? 'rotate(180deg)' : 'none'
        }}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={handleMouseDown}
      >
        {/* Header - drag handle */}
        <div className="shapeshift-header">
          <div className="shapeshift-title">
            <span className="shapeshift-icon">🐺</span>
            <h2>{getTypeLabel()}</h2>
          </div>
          <div className="shapeshift-subtitle">
            Choose a form for {character?.name || 'character'}
          </div>
          <button className="shapeshift-close-btn" onClick={onClose}>×</button>
        </div>
        
        {/* Filters */}
        <div className="shapeshift-filters">
          <input
            type="text"
            placeholder="Search creatures..."
            value={filter.search}
            onChange={(e) => setFilter(f => ({ ...f, search: e.target.value }))}
            className="shapeshift-search"
          />
          
          <div className="shapeshift-filter-row">
            <select
              value={filter.cr ?? ''}
              onChange={(e) => setFilter(f => ({ ...f, cr: e.target.value ? parseFloat(e.target.value) : null }))}
              className="shapeshift-filter-select"
            >
              <option value="">All CRs</option>
              {crOptions.map(cr => (
                <option key={cr} value={cr}>CR {formatCR(cr)}</option>
              ))}
            </select>
            
            <select
              value={filter.size || ''}
              onChange={(e) => setFilter(f => ({ ...f, size: e.target.value || null }))}
              className="shapeshift-filter-select"
            >
              <option value="">All Sizes</option>
              <option value="T">Tiny</option>
              <option value="S">Small</option>
              <option value="M">Medium</option>
              <option value="L">Large</option>
              <option value="H">Huge</option>
            </select>
            
            <select
              value={filter.movement || ''}
              onChange={(e) => setFilter(f => ({ ...f, movement: e.target.value || null }))}
              className="shapeshift-filter-select"
            >
              <option value="">All Movement</option>
              <option value="fly">Flying</option>
              <option value="swim">Swimming</option>
              <option value="climb">Climbing</option>
            </select>
          </div>
        </div>
        
        {/* Form List */}
        <div className="shapeshift-form-list">
          {sortedForms.length === 0 ? (
            <div className="shapeshift-no-forms">
              No valid forms found. Try adjusting filters.
            </div>
          ) : (
            sortedForms.map((form, index) => {
              const hp = calculateCreatureHP(form);
              const ac = calculateCreatureAC(form);
              const isSelected = selectedForm?.name === form.name;
              const size = Array.isArray(form.size) ? form.size[0] : form.size;
              
              return (
                <div
                  key={`${form.name}-${index}`}
                  className={`shapeshift-form-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleFormSelect(form)}
                >
                  <div className="form-card-header">
                    <span className="form-name">{form.name}</span>
                    <span className="form-cr">CR {formatCR(form.cr)}</span>
                  </div>
                  
                  <div className="form-card-stats">
                    <div className="form-stat">
                      <span className="stat-label">HP</span>
                      <span className={`stat-value ${hp > originalStats.maxHp ? 'stat-better' : hp < originalStats.maxHp ? 'stat-worse' : ''}`}>
                        {hp}
                      </span>
                    </div>
                    <div className="form-stat">
                      <span className="stat-label">AC</span>
                      <span className={`stat-value ${ac > originalStats.ac ? 'stat-better' : ac < originalStats.ac ? 'stat-worse' : ''}`}>
                        {ac}
                      </span>
                    </div>
                    <div className="form-stat">
                      <span className="stat-label">Size</span>
                      <span className="stat-value">{getSizeDisplayName(size)}</span>
                    </div>
                  </div>
                  
                  <div className="form-card-speed">
                    <span className="speed-icon">🏃</span>
                    <span className="speed-value">{formatSpeed(form.speed)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
        
        {/* Selected Form Preview */}
        {selectedForm && (
          <div className="shapeshift-preview">
            <h3>Selected: {selectedForm.name}</h3>
            <div className="preview-stats">
              <div className="preview-stat-group">
                <span className="preview-label">HP:</span>
                <span className="preview-value">{calculateCreatureHP(selectedForm)}</span>
              </div>
              <div className="preview-stat-group">
                <span className="preview-label">AC:</span>
                <span className="preview-value">{calculateCreatureAC(selectedForm)}</span>
              </div>
              <div className="preview-stat-group">
                <span className="preview-label">Speed:</span>
                <span className="preview-value">{formatSpeed(selectedForm.speed)}</span>
              </div>
            </div>
            
            {/* Ability Scores */}
            <div className="preview-abilities">
              <div className="ability-score">STR {selectedForm.str || 10}</div>
              <div className="ability-score">DEX {selectedForm.dex || 10}</div>
              <div className="ability-score">CON {selectedForm.con || 10}</div>
              <div className="ability-score">INT {selectedForm.int || 10}</div>
              <div className="ability-score">WIS {selectedForm.wis || 10}</div>
              <div className="ability-score">CHA {selectedForm.cha || 10}</div>
            </div>
          </div>
        )}
        
        {/* Action Buttons */}
        <div className="shapeshift-actions">
          <button 
            className="shapeshift-cancel-btn"
            onClick={onCancel || onClose}
          >
            Cancel
          </button>
          <button 
            className="shapeshift-confirm-btn"
            onClick={handleConfirm}
            disabled={!selectedForm}
          >
            🐺 Transform
          </button>
        </div>
        
        {/* Info Footer */}
        <div className="shapeshift-footer">
          {transformType === 'wildshape' && (
            <span className="footer-info">
              ℹ️ You retain your INT, WIS, and CHA scores. Excess damage carries over when reverting.
            </span>
          )}
          {transformType === 'polymorph' && (
            <span className="footer-info">
              ℹ️ Concentration. Target's game statistics are replaced. At 0 HP, reverts to original form.
            </span>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ShapeshiftSelectionPopup;
