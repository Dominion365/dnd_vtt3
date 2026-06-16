/**
 * ContributionPopup.jsx - Per-player contribution popup that appears next to their HUD
 * Uses +/- buttons for each resource type and limits contributions to what's still needed
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getBuilding, getBuildingCost } from './StrongholdBuildings';
import './ContributionPopup.css';

const ContributionPopup = ({
  corner,           // 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'
  isRotated,        // true for top corners (180° rotation)
  buildingId,       // ID of the building being proposed
  character,        // This player's character
  characterGold,    // Character's available gold
  characterTokens,  // Character's available tokens { green, blue, red }
  allContributions, // All contributions from all players { charId: { gold, green, blue, red } }
  onContribute,     // Callback: (resourceType, newAmount) => void
  onConfirm,        // Callback when player confirms their contribution
  onClose           // Close the popup
}) => {
  const popupRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState(null);
  
  // Handle drag start
  const handleDragStart = useCallback((e) => {
    if (popupRef.current) {
      const rect = popupRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDragging(true);
      e.preventDefault();
    }
  }, []);
  
  // Handle dragging
  useEffect(() => {
    if (!isDragging) return;
    
    const handleMouseMove = (e) => {
      if (popupRef.current) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y
        });
      }
    };
    
    const handleMouseUp = () => {
      setIsDragging(false);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);
  
  const building = getBuilding(buildingId);
  const cost = getBuildingCost(buildingId);
  
  // This character's current contribution
  const myContribution = allContributions?.[character?.id] || { gold: 0, green: 0, blue: 0, red: 0 };
  
  // Calculate total contributions from ALL players
  const totalContributed = Object.values(allContributions || {}).reduce(
    (acc, contrib) => ({
      gold: acc.gold + (contrib.gold || 0),
      green: acc.green + (contrib.green || 0),
      blue: acc.blue + (contrib.blue || 0),
      red: acc.red + (contrib.red || 0)
    }),
    { gold: 0, green: 0, blue: 0, red: 0 }
  );
  
  // Calculate how much is still needed for each resource
  const stillNeeded = {
    gold: Math.max(0, cost.gold - totalContributed.gold),
    green: Math.max(0, cost.green - totalContributed.green),
    blue: Math.max(0, cost.blue - totalContributed.blue),
    red: Math.max(0, cost.red - totalContributed.red)
  };
  
  // Check if cost is fully met
  const costMet = stillNeeded.gold === 0 && stillNeeded.green === 0 && 
                  stillNeeded.blue === 0 && stillNeeded.red === 0;
  
  // Calculate max this player can contribute for each resource
  // = min(what they have, what's still needed + what they already contributed)
  const getMaxContribution = (resourceType) => {
    const available = resourceType === 'gold' 
      ? characterGold 
      : (characterTokens?.[resourceType] || 0);
    const needed = stillNeeded[resourceType] + (myContribution[resourceType] || 0);
    return Math.min(available, needed);
  };
  
  // Handle +/- buttons
  const handleIncrement = (resourceType) => {
    const current = myContribution[resourceType] || 0;
    const max = getMaxContribution(resourceType);
    if (current < max) {
      onContribute(resourceType, current + 1);
    }
  };
  
  const handleDecrement = (resourceType) => {
    const current = myContribution[resourceType] || 0;
    if (current > 0) {
      onContribute(resourceType, current - 1);
    }
  };
  
  // Resource display component
  const ResourceRow = ({ type, icon, label }) => {
    const current = myContribution[type] || 0;
    const needed = cost[type] || 0;
    const contributed = totalContributed[type] || 0;
    const remaining = stillNeeded[type];
    const max = getMaxContribution(type);
    const available = type === 'gold' ? characterGold : (characterTokens?.[type] || 0);
    
    // Don't show resources that aren't needed for this building
    if (needed === 0) return null;
    
    const isFull = remaining === 0;
    
    return (
      <div className={`resource-row ${isFull ? 'complete' : ''}`}>
        <div className="resource-info">
          <span className="resource-icon">{icon}</span>
          <span className="resource-label">{label}</span>
          <span className="resource-available">(You have: {available})</span>
        </div>
        <div className="resource-progress">
          <span className="progress-text">{contributed}/{needed}</span>
          {isFull && <span className="complete-check">✓</span>}
        </div>
        <div className="resource-controls">
          <button 
            className="control-btn minus"
            onClick={() => handleDecrement(type)}
            disabled={current <= 0}
          >
            −
          </button>
          <span className="contribution-amount">{current}</span>
          <button 
            className="control-btn plus"
            onClick={() => handleIncrement(type)}
            disabled={current >= max || isFull}
          >
            +
          </button>
        </div>
      </div>
    );
  };
  
  if (!building || !cost || !character) return null;
  
  // Position class based on corner - only use fixed positioning if not being dragged
  const positionClass = `contribution-popup ${!position ? corner : ''} ${isRotated && !position ? 'rotated' : ''} ${isDragging ? 'dragging' : ''}`;
  
  // Style for custom position when dragged
  const positionStyle = position ? {
    left: position.x,
    top: position.y,
    right: 'auto',
    bottom: 'auto'
  } : {};
  
  return (
    <div 
      ref={popupRef}
      className={positionClass}
      style={positionStyle}
    >
      <div className="contribution-popup-content">
        {/* Header - draggable */}
        <div 
          className="contribution-header"
          onMouseDown={handleDragStart}
          style={{ cursor: 'grab' }}
        >
          <span className="building-icon">{building.icon}</span>
          <div className="building-info">
            <h3>{building.name}</h3>
            <p className="building-type">{building.type} • {building.primaryResource}</p>
          </div>
          <button className="close-btn" onClick={(e) => { e.stopPropagation(); onClose(); }}>✕</button>
        </div>
        
        {/* Status Banner */}
        <div className={`status-banner ${costMet ? 'ready' : 'collecting'}`}>
          {costMet ? '✓ All resources collected!' : 'Collecting resources...'}
        </div>
        
        {/* Resource Contributions */}
        <div className="resources-section">
          <ResourceRow type="gold" icon="💰" label="Gold" />
          <ResourceRow type="green" icon="🌿" label="Green Tokens" />
          <ResourceRow type="blue" icon="💎" label="Blue Tokens" />
          <ResourceRow type="red" icon="🔴" label="Red Tokens" />
        </div>
        
        {/* My Total Contribution */}
        <div className="my-contribution-summary">
          <span className="summary-label">Your contribution:</span>
          <div className="summary-values">
            {myContribution.gold > 0 && <span className="value">💰{myContribution.gold}</span>}
            {myContribution.green > 0 && <span className="value">🌿{myContribution.green}</span>}
            {myContribution.blue > 0 && <span className="value">💎{myContribution.blue}</span>}
            {myContribution.red > 0 && <span className="value">🔴{myContribution.red}</span>}
            {Object.values(myContribution).every(v => v === 0) && <span className="none">None yet</span>}
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="contribution-actions">
          <button 
            className="confirm-btn"
            onClick={onConfirm}
          >
            {costMet ? 'Proceed to Vote' : 'Lock In Contribution'}
          </button>
        </div>
        
        {/* Over-contribution Warning */}
        {costMet && Object.values(myContribution).some(v => v > 0) && (
          <div className="over-contribution-notice">
            ℹ️ All resources collected! Excess will be refunded.
          </div>
        )}
      </div>
    </div>
  );
};

export default ContributionPopup;
