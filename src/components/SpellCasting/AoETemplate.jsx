import React, { useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext';
import './AoETemplate.css';

/**
 * AoETemplate Component
 * Phase 7: Spell Casting Automation
 * 
 * Renders AoE spell templates on the map canvas
 * Supports: circle, cone, line, cube shapes
 */
const AoETemplate = ({ 
  spell, 
  caster, 
  template, 
  onPositionChange, 
  onConfirm, 
  onCancel,
  position 
}) => {
  const { state } = useGame();
  const [affectedEntities, setAffectedEntities] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  // Calculate affected entities whenever position changes
  useEffect(() => {
    if (template && position) {
      const entities = getEntitiesInTemplate(template, position, state);
      setAffectedEntities(entities);
    }
  }, [template, position, state]);

  /**
   * Get all entities within the AoE template
   */
  const getEntitiesInTemplate = (template, pos, gameState) => {
    if (!template || !template.cells) return [];

    const entities = [];
    const allEntities = [
      ...Array.from(gameState.playerCharacters?.values() || []),
      ...Array.from(gameState.entityInstances?.values() || [])
    ];

    template.cells.forEach(cell => {
      const adjustedX = pos.gridX + (cell.gridX - template.origin.gridX);
      const adjustedY = pos.gridY + (cell.gridY - template.origin.gridY);

      allEntities.forEach(entity => {
        if (entity.gridX === adjustedX && entity.gridY === adjustedY) {
          if (!entities.find(e => e.id === entity.id)) {
            entities.push(entity);
          }
        }
      });
    });

    return entities;
  };

  /**
   * Render AoE template on canvas
   */
  const renderTemplate = () => {
    if (!template || !position) return null;

    const gridConfig = state.gridConfiguration;
    if (!gridConfig) return null;

    const cellSize = gridConfig.gridCellSize;
    const offsetX = gridConfig.gridOffsetX;
    const offsetY = gridConfig.gridOffsetY;

    return template.cells.map((cell, index) => {
      const adjustedX = position.gridX + (cell.gridX - template.origin.gridX);
      const adjustedY = position.gridY + (cell.gridY - template.origin.gridY);

      const canvasX = offsetX + (adjustedX * cellSize);
      const canvasY = offsetY + (adjustedY * cellSize);

      // Check if entity is in this cell
      const hasEntity = affectedEntities.some(
        e => e.gridX === adjustedX && e.gridY === adjustedY
      );

      return (
        <div
          key={`${adjustedX}-${adjustedY}-${index}`}
          className={`aoe-template-cell ${hasEntity ? 'has-entity' : ''}`}
          style={{
            position: 'absolute',
            left: `${canvasX}px`,
            top: `${canvasY}px`,
            width: `${cellSize}px`,
            height: `${cellSize}px`,
            pointerEvents: 'none'
          }}
        />
      );
    });
  };

  /**
   * Handle mouse move for dragging
   */
  const handleMouseMove = (e) => {
    if (!isDragging) return;

    const gridConfig = state.gridConfiguration;
    if (!gridConfig) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const canvasX = e.clientX - rect.left;
    const canvasY = e.clientY - rect.top;

    const gridX = Math.floor((canvasX - gridConfig.gridOffsetX) / gridConfig.gridCellSize);
    const gridY = Math.floor((canvasY - gridConfig.gridOffsetY) / gridConfig.gridCellSize);

    onPositionChange({ gridX, gridY });
  };

  return (
    <div className="aoe-template-container">
      {/* Template overlay */}
      <div 
        className="aoe-template-overlay"
        onMouseMove={handleMouseMove}
        onMouseDown={() => setIsDragging(true)}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
      >
        {renderTemplate()}
      </div>

      {/* Info panel */}
      <div className="aoe-template-info">
        <div className="aoe-template-header">
          <h3>{spell.name}</h3>
          <span className="aoe-template-shape">
            {template?.type} ({template?.radius || template?.size || template?.length} squares)
          </span>
        </div>

        <div className="aoe-template-targets">
          <p className="aoe-target-count">
            Targets: {affectedEntities.length}
          </p>
          {affectedEntities.length > 0 && (
            <ul className="aoe-target-list">
              {affectedEntities.map(entity => (
                <li 
                  key={entity.id}
                  className={entity.isPlayer ? 'target-ally' : 'target-enemy'}
                >
                  {entity.name || entity.role}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="aoe-template-actions">
          <button 
            className="aoe-confirm-button"
            onClick={() => onConfirm(position, affectedEntities)}
            disabled={affectedEntities.length === 0}
          >
            Cast Spell
          </button>
          <button 
            className="aoe-cancel-button"
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>

        <p className="aoe-template-hint">
          Click and drag to reposition the area of effect
        </p>
      </div>
    </div>
  );
};

export default AoETemplate;