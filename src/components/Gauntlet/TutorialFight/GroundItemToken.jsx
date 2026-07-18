/**
 * GroundItemToken.jsx
 * Renders pickup-able items on the arena floor
 * Items are picked up by walking over them, not clicking
 */

import React, { useState, useEffect } from 'react';
import './TutorialFight.css';

const GroundItemToken = ({ 
  item, 
  gridX, 
  gridY, 
  gridSize = 60,
  gridOffsetX = 0,
  gridOffsetY = 0,
  isHighlighted = false,
  dimmed = false,
  isBeingPickedUp = false,
  isHoveredExternal = false // Controlled externally via position-based detection
}) => {
  const [pickupAnimation, setPickupAnimation] = useState(false);
  // Keep pickups visibly distinct while guaranteeing that the icon and glow
  // remain inside a single grid cell on every map scale.
  const itemSize = Math.min(Math.max(gridSize * 0.5, 24), 42);
  
  // Use external hover state (position-based detection from parent)
  const isHovered = isHoveredExternal;
  
  // Calculate pixel position using grid coordinates
  // Position is relative to the game board's grid system
  const pixelX = gridOffsetX + (gridX * gridSize) + (gridSize / 2);
  const pixelY = gridOffsetY + (gridY * gridSize) + (gridSize / 2);
  
  // Trigger pickup animation when being picked up
  useEffect(() => {
    if (isBeingPickedUp && !pickupAnimation) {
      setPickupAnimation(true);
    }
  }, [isBeingPickedUp, pickupAnimation]);
  
  // Get icon based on item type or use real image
  const getItemIcon = () => {
    // If item has a real image, use it
    if (item.image) {
      return <img src={item.image} alt={item.name} className="ground-item-real-image" onError={(e) => {
        // Fallback to emoji if image fails to load
        e.target.style.display = 'none';
        const parent = e.target.parentElement;
        if (parent && !parent.querySelector('.fallback-icon')) {
          const fallback = document.createElement('span');
          fallback.className = 'fallback-icon';
          fallback.textContent = item.icon || '📦';
          parent.appendChild(fallback);
        }
      }} />;
    }
    
    // Fallback to emoji icons
    if (item.icon) return item.icon;
    
    switch (item.type) {
      case 'weapon': return '⚔️';
      case 'armor': return '🛡️';
      case 'consumable': return '🧪';
      case 'gear': return '📦';
      default: return '✨';
    }
  };
  
  // Get glow color based on item type
  const getGlowColor = () => {
    switch (item.type) {
      case 'weapon': return 'rgba(255, 100, 100, 0.6)';
      case 'armor': return 'rgba(100, 150, 255, 0.6)';
      case 'consumable': return 'rgba(100, 255, 100, 0.6)';
      case 'gear': return 'rgba(255, 200, 100, 0.6)';
      default: return 'rgba(255, 215, 0, 0.6)';
    }
  };
  
  return (
    <div 
      className={`ground-item-token ${isHovered ? 'hovered' : ''} ${pickupAnimation ? 'picking-up' : ''} ${dimmed ? 'dimmed' : ''} ${isHighlighted ? 'highlighted' : ''}`}
      style={{
        left: pixelX,
        top: pixelY,
        '--glow-color': getGlowColor(),
        '--ground-item-size': `${itemSize}px`
      }}
    >
      <div className="ground-item-glow" />
      <div className="ground-item-icon">
        {getItemIcon()}
      </div>
      
      {/* Tooltip on hover */}
      {isHovered && (
        <div className="ground-item-tooltip">
          <span className="item-name">{item.name}</span>
          {item.damage && <span className="item-stat">Damage: {item.damage}</span>}
          {item.acBonus && <span className="item-stat">AC +{item.acBonus}</span>}
          {item.healing && <span className="item-stat">Heals: {item.healing}</span>}
          <span className="item-hint">Walk here to pick up</span>
        </div>
      )}
    </div>
  );
};

// Container component to manage all ground items
export const GroundItemsLayer = ({ 
  items, 
  gridSize, 
  gridOffsetX, 
  gridOffsetY,
  panOffsetX = 0,
  panOffsetY = 0,
  zoomScale = 1,
  battlemapRotation = 0, // Rotation angle in degrees (for screen flip)
  playerPositions = [],
  onItemsAtPosition,  // Callback to report items at player positions
  onItemPickedUp,     // Callback when item is picked up via action
  pickingUpItemId = null, // Item currently being picked up (for animation)
  visibleCells = null
}) => {
  const [groundItems, setGroundItems] = useState(items);
  const [hoveredItemId, setHoveredItemId] = useState(null);
  const layerRef = React.useRef(null);
  
  useEffect(() => {
    setGroundItems(items);
  }, [items]);
  
  // Position-based hover detection using document mousemove
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!layerRef.current || groundItems.length === 0) {
        if (hoveredItemId) setHoveredItemId(null);
        return;
      }
      
      // Get layer bounds
      const layerRect = layerRef.current.getBoundingClientRect();
      
      // Calculate mouse position relative to layer
      const mouseX = e.clientX - layerRect.left;
      const mouseY = e.clientY - layerRect.top;
      
      // Account for pan and zoom transforms
      // The inner container has: translate(panOffsetX, panOffsetY) scale(zoomScale)
      // So we need to reverse that transformation
      const adjustedX = (mouseX - panOffsetX) / zoomScale;
      const adjustedY = (mouseY - panOffsetY) / zoomScale;
      
      // Find if mouse is over any item
      let foundItem = null;
      const itemRadius = Math.min(Math.max(gridSize * 0.5, 24), 42) * 0.65;
      
      for (const item of groundItems) {
        // Calculate item pixel position (same formula as GroundItemToken)
        const itemPixelX = gridOffsetX + (item.gridX * gridSize) + (gridSize / 2);
        const itemPixelY = gridOffsetY + (item.gridY * gridSize) + (gridSize / 2);
        
        // Check distance from mouse to item center
        const dx = adjustedX - itemPixelX;
        const dy = adjustedY - itemPixelY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= itemRadius) {
          foundItem = item;
          break;
        }
      }
      
      const newHoveredId = foundItem?.id || null;
      if (newHoveredId !== hoveredItemId) {
        setHoveredItemId(newHoveredId);
      }
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, [groundItems, gridSize, gridOffsetX, gridOffsetY, panOffsetX, panOffsetY, zoomScale, hoveredItemId]);
  
  // Report items at player positions to parent (for HUD actions)
  // Use a ref to track last reported state and avoid infinite loops
  const lastReportedRef = React.useRef('');
  
  useEffect(() => {
    if (!onItemsAtPosition) return;
    
    // Build a map of playerId -> items at their position
    const itemsByPlayer = {};
    
    playerPositions.forEach(player => {
      const itemsAtPosition = groundItems.filter(
        item => item.gridX === player.gridX && item.gridY === player.gridY
      );
      if (itemsAtPosition.length > 0) {
        itemsByPlayer[player.id] = itemsAtPosition;
      }
    });
    
    // Only report if changed (compare by JSON to avoid object reference issues)
    const currentReport = JSON.stringify(itemsByPlayer);
    if (currentReport !== lastReportedRef.current) {
      lastReportedRef.current = currentReport;
      onItemsAtPosition(itemsByPlayer);
    }
  }, [playerPositions, groundItems]);
  
  // Handle item removal when picked up
  useEffect(() => {
    if (pickingUpItemId) {
      // After animation delay, remove item from ground
      const timer = setTimeout(() => {
        setGroundItems(prev => prev.filter(i => i.id !== pickingUpItemId));
        if (onItemPickedUp) {
          const item = groundItems.find(i => i.id === pickingUpItemId);
          if (item) {
            onItemPickedUp(item);
          }
        }
      }, 300); // Match pickup animation duration
      
      return () => clearTimeout(timer);
    }
  }, [pickingUpItemId, groundItems, onItemPickedUp]);
  
  // Check if item position is in visible cells
  const isItemVisible = (item) => {
    if (!visibleCells) return true;
    return visibleCells.has(`${item.gridX},${item.gridY}`);
  };
  
  // Check if any player is standing on this item
  const isPlayerOnItem = (item) => {
    return playerPositions.some(
      player => player.gridX === item.gridX && player.gridY === item.gridY
    );
  };
  
  // Apply the same transform as the GameBoard battlemap-container and canvas:
  // 1. Rotation from battlemapRotation (applied to battlemap-container)
  // 2. Pan offset (translate)
  // 3. Zoom scale
  // The rotation needs to be applied around the center of the viewport
  const layerStyle = {
    transform: `rotate(${battlemapRotation}deg)`,
    transformOrigin: 'center center',
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0
  };
  
  // Inner wrapper applies pan and zoom (same as video/canvas inside battlemap-container)
  const innerStyle = {
    transform: `translate(${panOffsetX}px, ${panOffsetY}px) scale(${zoomScale})`,
    transformOrigin: '0 0',
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0
  };
  
  return (
    <div className="ground-items-layer" style={layerStyle} ref={layerRef}>
      <div className="ground-items-inner" style={innerStyle}>
        {groundItems.map(item => (
          <GroundItemToken
            key={item.id}
            item={item}
            gridX={item.gridX}
            gridY={item.gridY}
            gridSize={gridSize}
            gridOffsetX={gridOffsetX}
            gridOffsetY={gridOffsetY}
            dimmed={!isItemVisible(item)}
            isHighlighted={isPlayerOnItem(item)}
            isBeingPickedUp={pickingUpItemId === item.id}
            isHoveredExternal={hoveredItemId === item.id}
          />
        ))}
      </div>
    </div>
  );
};

export default GroundItemToken;
