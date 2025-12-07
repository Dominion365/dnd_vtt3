import React, { useState } from 'react';
import { useGame } from '../../../context/GameContext';

/**
 * HPBar - HP display with temp HP and inline editing
 * Color-coded based on HP percentage
 */
const HPBar = ({ character }) => {
  const { dispatch } = useGame();
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  
  // Safely handle missing hitPoints object
  const { max = 1, current = 1, temp = 0 } = character.hitPoints || {};
  
  // Calculate HP percentage for color coding
  const hpPercentage = max > 0 ? (current / max) * 100 : 0;
  
  // Determine color based on HP percentage with gradual transition
  const getHPColor = () => {
    if (current === 0) return 'rgba(139, 0, 0, 0.8)'; // Dark red
    
    // Gradual color transitions
    if (hpPercentage < 25) {
      // Red to dark red (0-25%)
      const intensity = hpPercentage / 25; // 0 to 1
      const red = Math.round(139 + (220 - 139) * intensity);
      const green = Math.round(0 + 38 * intensity);
      const blue = Math.round(0 + 0 * intensity);
      return `rgba(${red}, ${green}, ${blue}, 0.8)`;
    } else if (hpPercentage < 50) {
      // Yellow to red (25-50%)
      const intensity = (hpPercentage - 25) / 25; // 0 to 1
      const red = Math.round(220 + (234 - 220) * intensity);
      const green = Math.round(38 + (179 - 38) * intensity);
      const blue = Math.round(0 + (8 - 0) * intensity);
      return `rgba(${red}, ${green}, ${blue}, 0.8)`;
    } else if (hpPercentage < 75) {
      // Green-yellow to yellow (50-75%)
      const intensity = (hpPercentage - 50) / 25; // 0 to 1
      const red = Math.round(234 + (34 - 234) * intensity);
      const green = Math.round(179 + (197 - 179) * intensity);
      const blue = Math.round(8 + (94 - 8) * intensity);
      return `rgba(${red}, ${green}, ${blue}, 0.8)`;
    } else {
      // Bright green to green-yellow (75-100%)
      const intensity = (hpPercentage - 75) / 25; // 0 to 1
      const red = Math.round(34 + (0 - 34) * intensity);
      const green = Math.round(197 + (255 - 197) * intensity);
      const blue = Math.round(94 + (100 - 94) * intensity);
      return `rgba(${red}, ${green}, ${blue}, 0.8)`;
    }
  };
  
  // Handle HP edit
  const handleHPClick = () => {
    setIsEditing(true);
    setEditValue(current.toString());
  };
  
  const handleHPChange = (e) => {
    const value = e.target.value;
    // Allow empty or numeric values
    if (value === '' || /^\d+$/.test(value)) {
      setEditValue(value);
    }
  };
  
  const handleHPBlur = () => {
    setIsEditing(false);
    
    if (editValue === '') return;
    
    const newHP = parseInt(editValue, 10);
    
    // Validate HP (0 to max)
    const validatedHP = Math.min(Math.max(0, newHP), max);
    
    dispatch({
      type: 'UPDATE_PC_HP',
      payload: {
        characterId: character.id,
        current: validatedHP
      }
    });
  };
  
  const handleHPKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleHPBlur();
    }
    if (e.key === 'Escape') {
      setEditValue(current.toString());
      setIsEditing(false);
    }
  };
  
  return (
    <div className="pc-sidebar-hp-bar">
      {/* HP Display */}
      <div className="pc-sidebar-hp-display">
        {isEditing ? (
          <input
            type="text"
            className="pc-sidebar-hp-input"
            value={editValue}
            onChange={handleHPChange}
            onBlur={handleHPBlur}
            onKeyDown={handleHPKeyDown}
            autoFocus
          />
        ) : (
          <div className="pc-sidebar-hp-text" onClick={handleHPClick} title="Click to edit HP">
            <span className="pc-sidebar-hp-current">{current}</span>
            <span className="pc-sidebar-hp-separator">/</span>
            <span className="pc-sidebar-hp-max">{max}</span>
          </div>
        )}
        <span className="pc-sidebar-hp-label">HP</span>
      </div>
      
      {/* Temp HP (if any) */}
      {temp > 0 && (
        <div className="pc-sidebar-temp-hp">
          <span className="pc-sidebar-temp-hp-icon">🛡️</span>
          <span className="pc-sidebar-temp-hp-value">+{temp}</span>
        </div>
      )}
      
      {/* HP Progress Bar */}
      <div className="pc-sidebar-hp-bar-container">
        <div 
          className="pc-sidebar-hp-bar-fill"
          style={{ 
            width: `${hpPercentage}%`,
            backgroundColor: getHPColor()
          }}
        />
      </div>
    </div>
  );
};

export default HPBar;