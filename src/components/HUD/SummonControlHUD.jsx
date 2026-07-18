/**
 * SummonControlHUD.jsx
 * Floating HUD panel for managing summoned creatures
 * 
 * Features:
 * - Moveable/draggable
 * - Flipped 180° for player HUDs on top of screen
 * - Shows all active summons with HP
 * - Dismiss individual summons (if spell allows)
 * - Shows concentration indicator
 * - Click to select summon for actions
 */

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext/index';
import { getSummonsByOwner, SUMMON_SPELL_CONFIG } from '../../systems/SummonManager';
import './SummonControlHUD.css';

/**
 * SummonControlHUD Component
 */
const SummonControlHUD = ({
  character,
  summonedCreatures,
  isFlipped = false,
  hudPosition = null,
  onSelectSummon,
  onDismissSummon,
  onClose
}) => {
  const { state, dispatch } = useGame();
  const [position, setPosition] = useState({ 
    x: hudPosition?.x ? hudPosition.x - 250 : window.innerWidth - 300, 
    y: hudPosition?.y || 100 
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedSummonId, setSelectedSummonId] = useState(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  
  // Get summons belonging to this character
  const mySummons = useMemo(() => {
    return getSummonsByOwner(summonedCreatures, character?.id);
  }, [summonedCreatures, character?.id]);
  
  // Group summons by spell
  const summonsBySpell = useMemo(() => {
    const grouped = {};
    mySummons.forEach(summon => {
      const spell = summon.spellName || 'Unknown';
      if (!grouped[spell]) {
        grouped[spell] = [];
      }
      grouped[spell].push(summon);
    });
    return grouped;
  }, [mySummons]);
  
  // Dragging handlers
  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('.summon-hud-header')) {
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
  
  // Handle summon selection
  const handleSummonClick = useCallback((summon) => {
    setSelectedSummonId(summon.id);
    onSelectSummon?.(summon);
  }, [onSelectSummon]);
  
  // Handle dismiss
  const handleDismiss = useCallback((summon, e) => {
    e.stopPropagation();
    if (summon.canDismiss) {
      onDismissSummon?.(summon);
    }
  }, [onDismissSummon]);
  
  // Toggle collapse
  const handleToggleCollapse = useCallback(() => {
    setIsCollapsed(!isCollapsed);
  }, [isCollapsed]);
  
  // If no summons, don't render
  if (mySummons.length === 0) return null;
  
  // Count concentration summons
  const concentrationCount = mySummons.filter(s => s.concentration).length;
  
  return createPortal(
    <div 
      className={`summon-control-hud ${isFlipped ? 'flipped' : ''} ${isCollapsed ? 'collapsed' : ''}`}
      style={{ 
        left: position.x, 
        top: position.y,
        transform: isFlipped ? 'rotate(180deg)' : 'none'
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Header */}
      <div className="summon-hud-header">
        <div className="summon-hud-title">
          <span className="summon-hud-icon">✨</span>
          <span>Summons ({mySummons.length})</span>
        </div>
        <div className="summon-hud-controls">
          {concentrationCount > 0 && (
            <span className="concentration-indicator" title={`${concentrationCount} concentration spell(s)`}>
              ⚡ {concentrationCount}
            </span>
          )}
          <button 
            className="collapse-btn"
            onClick={handleToggleCollapse}
            title={isCollapsed ? 'Expand' : 'Collapse'}
          >
            {isCollapsed ? '▼' : '▲'}
          </button>
        </div>
      </div>
      
      {/* Content */}
      {!isCollapsed && (
        <div className="summon-hud-content">
          {Object.entries(summonsBySpell).map(([spellName, summons]) => {
            const spellConfig = SUMMON_SPELL_CONFIG[spellName];
            
            return (
              <div key={spellName} className="summon-spell-group">
                <div className="spell-group-header">
                  <span className="spell-name">{spellName}</span>
                  {spellConfig?.concentration && (
                    <span className="spell-concentration">⚡</span>
                  )}
                </div>
                
                <div className="summon-list">
                  {summons.map((summon, index) => {
                    const hpPercent = Math.max(0, Math.min(100, (summon.hp / summon.maxHp) * 100));
                    const hpColor = hpPercent > 50 ? '#4caf50' : hpPercent > 25 ? '#ff9800' : '#f44336';
                    const isSelected = selectedSummonId === summon.id;
                    const isSpectralWeapon = summon.isSpectralWeapon || summon.special === 'spectralWeapon';
                    const summonName = summon.spiritualWeaponForm || summon.name;
                    
                    return (
                      <div 
                        key={summon.id}
                        className={`summon-item ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleSummonClick(summon)}
                      >
                        <div className="summon-item-header">
                          <span className="summon-name">
                            {summons.length > 1 ? `${summonName} #${index + 1}` : summonName}
                          </span>
                          {summon.canDismiss && (
                            <button 
                              className="dismiss-btn"
                              onClick={(e) => handleDismiss(summon, e)}
                              title="Dismiss"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        
                        {isSpectralWeapon ? (
                          <div className="summon-effect-status">
                            Bonus action: move 20ft and strike
                          </div>
                        ) : (
                          <div className="summon-hp-bar-container">
                            <div
                              className="summon-hp-bar"
                              style={{ width: `${hpPercent}%`, backgroundColor: hpColor }}
                            />
                            <span className="summon-hp-text">
                              {summon.hp}/{summon.maxHp}
                            </span>
                          </div>
                        )}
                        
                        <div className="summon-item-stats">
                          {isSpectralWeapon ? (
                            <>
                              <span className="summon-ac">1 square</span>
                              <span className="summon-position">
                                ({summon.gridX}, {summon.gridY})
                              </span>
                            </>
                          ) : (
                            <>
                          <span className="summon-ac">🛡️ {summon.ac}</span>
                          <span className="summon-position">
                            📍 ({summon.gridX}, {summon.gridY})
                          </span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          
          {/* Quick Actions */}
          <div className="summon-quick-actions">
            <button 
              className="select-all-btn"
              onClick={() => onSelectSummon?.(mySummons)}
              title="Select all summons"
            >
              Select All
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

export default SummonControlHUD;
