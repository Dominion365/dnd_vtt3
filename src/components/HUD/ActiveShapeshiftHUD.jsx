/**
 * ActiveShapeshiftHUD.jsx
 * Floating HUD panel that shows when a character is currently shapeshifted
 * 
 * Features:
 * - Moveable/draggable
 * - Flipped 180° for player HUDs on top of screen
 * - Shows current form HP, AC, Speed
 * - Revert to normal form button
 * - Duration remaining (for Polymorph)
 * - Concentration indicator
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext/index';
import { calculateCreatureHP, calculateCreatureAC } from '../../systems/ShapeshiftManager';
import { getSizeDisplayName } from '../../config/sizeModifiers';
import './ActiveShapeshiftHUD.css';

/**
 * Format speed for display
 */
const formatSpeed = (speed) => {
  if (!speed) return '30ft';
  if (typeof speed === 'number') return `${speed}ft`;
  
  const parts = [];
  if (speed.walk) parts.push(`${speed.walk}ft`);
  if (speed.fly) parts.push(`✈️ ${speed.fly}ft`);
  if (speed.swim) parts.push(`🏊 ${speed.swim}ft`);
  if (speed.climb) parts.push(`🧗 ${speed.climb}ft`);
  
  return parts.length > 0 ? parts.join(' | ') : '30ft';
};

/**
 * Format time remaining
 */
const formatTimeRemaining = (startTime, duration) => {
  if (!duration || duration === 'untilDismissed') return null;
  
  const elapsed = (Date.now() - startTime) / 1000; // seconds
  let totalSeconds = 0;
  
  if (duration.hours) totalSeconds = duration.hours * 3600;
  if (duration.minutes) totalSeconds = duration.minutes * 60;
  if (duration.rounds) totalSeconds = duration.rounds * 6; // 6 seconds per round
  
  const remaining = Math.max(0, totalSeconds - elapsed);
  
  if (remaining <= 0) return 'Expired';
  if (remaining < 60) return `${Math.ceil(remaining)}s`;
  if (remaining < 3600) return `${Math.ceil(remaining / 60)}m`;
  return `${Math.floor(remaining / 3600)}h ${Math.ceil((remaining % 3600) / 60)}m`;
};

/**
 * ActiveShapeshiftHUD Component
 */
const ActiveShapeshiftHUD = ({
  character,
  shapeshiftState,
  isFlipped = false,
  hudPosition = null,
  onRevert,
  onClose
}) => {
  const { state, dispatch } = useGame();
  const [position, setPosition] = useState({ 
    x: hudPosition?.x ? hudPosition.x + 220 : 50, 
    y: hudPosition?.y || 100 
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const [timeRemaining, setTimeRemaining] = useState(null);
  
  const transformedForm = shapeshiftState?.transformedForm;
  const originalStats = shapeshiftState?.originalStats;
  
  // Update time remaining
  useEffect(() => {
    if (!shapeshiftState?.duration || shapeshiftState.duration === 'untilDismissed') {
      setTimeRemaining(null);
      return;
    }
    
    const updateTime = () => {
      setTimeRemaining(formatTimeRemaining(shapeshiftState.startTime, shapeshiftState.duration));
    };
    
    updateTime();
    const interval = setInterval(updateTime, 1000);
    
    return () => clearInterval(interval);
  }, [shapeshiftState]);
  
  // Dragging handlers
  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('.shapeshift-hud-header')) {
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
  
  // Handle revert
  const handleRevert = useCallback(() => {
    onRevert?.(character.id, shapeshiftState);
  }, [character, shapeshiftState, onRevert]);
  
  if (!shapeshiftState || !transformedForm) return null;
  
  // Calculate HP percentage for bar
  const hpPercent = Math.max(0, Math.min(100, (transformedForm.hp / transformedForm.maxHp) * 100));
  const hpColor = hpPercent > 50 ? '#4caf50' : hpPercent > 25 ? '#ff9800' : '#f44336';
  
  // Get transform type label
  const getTypeLabel = () => {
    switch (shapeshiftState.transformType) {
      case 'wildshape': return '🐺 Wild Shape';
      case 'polymorph': return '🔮 Polymorph';
      case 'truepolymorph': return '✨ True Polymorph';
      default: return '🔄 Transformed';
    }
  };
  
  return createPortal(
    <div 
      className={`shapeshift-hud ${isFlipped ? 'flipped' : ''}`}
      style={{ 
        left: position.x, 
        top: position.y,
        transform: isFlipped ? 'rotate(180deg)' : 'none'
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Header - drag handle */}
      <div className="shapeshift-hud-header">
        <div className="shapeshift-hud-title">
          <span className="form-type-label">{getTypeLabel()}</span>
          <span className="form-name">{transformedForm.name}</span>
        </div>
        {shapeshiftState.concentration && (
          <span className="concentration-badge" title="Concentration">⚡</span>
        )}
      </div>
      
      {/* HP Bar */}
      <div className="shapeshift-hp-section">
        <div className="shapeshift-hp-bar-container">
          <div 
            className="shapeshift-hp-bar" 
            style={{ width: `${hpPercent}%`, backgroundColor: hpColor }}
          />
          <span className="shapeshift-hp-text">
            {transformedForm.hp} / {transformedForm.maxHp} HP
          </span>
        </div>
      </div>
      
      {/* Stats Row */}
      <div className="shapeshift-stats-row">
        <div className="shapeshift-stat">
          <span className="stat-icon">🛡️</span>
          <span className="stat-value">{transformedForm.ac}</span>
          <span className="stat-label">AC</span>
        </div>
        <div className="shapeshift-stat">
          <span className="stat-icon">📏</span>
          <span className="stat-value">{getSizeDisplayName(transformedForm.size)}</span>
          <span className="stat-label">Size</span>
        </div>
        <div className="shapeshift-stat speed-stat">
          <span className="stat-icon">🏃</span>
          <span className="stat-value">{formatSpeed(transformedForm.speed)}</span>
        </div>
      </div>
      
      {/* Duration (if applicable) */}
      {timeRemaining && (
        <div className="shapeshift-duration">
          <span className="duration-icon">⏱️</span>
          <span className="duration-text">{timeRemaining} remaining</span>
        </div>
      )}
      
      {/* Original Form Info */}
      <div className="shapeshift-original">
        <span className="original-label">Original:</span>
        <span className="original-name">{originalStats?.name || character.name}</span>
        <span className="original-hp">({originalStats?.hp || 0} HP)</span>
      </div>
      
      {/* Actions */}
      <div className="shapeshift-hud-actions">
        <button 
          className="revert-btn"
          onClick={handleRevert}
          title="Revert to original form"
        >
          🔄 Revert
        </button>
      </div>
      
      {/* Wild Shape specific info */}
      {shapeshiftState.transformType === 'wildshape' && (
        <div className="shapeshift-info-note">
          ℹ️ Keep INT, WIS, CHA. Excess damage carries over.
        </div>
      )}
    </div>,
    document.body
  );
};

export default ActiveShapeshiftHUD;
