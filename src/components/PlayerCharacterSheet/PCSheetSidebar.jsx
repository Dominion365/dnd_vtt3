import React from 'react';
import { calculateProficiencyBonus } from '../../models/PlayerCharacter';
import ACBadge from './sidebar/ACBadge';
import InitiativeBadge from './sidebar/InitiativeBadge';
import HPBar from './sidebar/HPBar';
import HitDiceTracker from './sidebar/HitDiceTracker';
import DeathSaves from './sidebar/DeathSaves';
import ExhaustionTracker from './sidebar/ExhaustionTracker';
import FavoritesBar from './sidebar/FavoritesBar';

/**
 * PCSheetSidebar - Left sidebar with core combat stats
 * Phase 3: Complete sidebar implementation
 */
const PCSheetSidebar = ({ character }) => {
  // Calculate stats
  const profBonus = calculateProficiencyBonus(character.level);
  
  // Handle speed display - can be number or object with movement types
  const getSpeedDisplay = () => {
    if (!character.speed) return '30 ft';
    
    if (typeof character.speed === 'number') {
      return `${character.speed} ft`;
    }
    
    if (typeof character.speed === 'object') {
      // Handle movement speed object {walk, fly, swim, climb}
      if (character.speed.walk) {
        return `${character.speed.walk} ft`;
      }
      // If no walk speed, show the first available speed
      const firstSpeed = Object.values(character.speed)[0];
      return firstSpeed ? `${firstSpeed} ft` : '30 ft';
    }
    
    return '30 ft';
  };
  
  // Handle portrait click (placeholder for now)
  const handlePortraitClick = () => {
    console.log('[PCSheetSidebar] Portrait change not yet implemented');
  };
  
  // Get character initials for placeholder portrait
  const getInitials = () => {
    if (!character.name) return '?';
    const names = character.name.split(' ');
    if (names.length === 1) return names[0].substring(0, 2).toUpperCase();
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  };
  
  return (
    <div className={`pc-sheet-sidebar pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
      {/* Portrait */}
      <div className={`pc-sidebar-portrait pc-portrait-${character.settings?.display?.portraitSize || 'medium'}`} onClick={handlePortraitClick} title="Click to change portrait">
        <div className="pc-sidebar-portrait-placeholder">
          {getInitials()}
        </div>
      </div>
      
      {/* AC Badge */}
      <div className="pc-sidebar-section">
        <ACBadge character={character} />
      </div>
      
      {/* Initiative */}
      <div className="pc-sidebar-section">
        <InitiativeBadge character={character} />
      </div>
      
      {/* Speed */}
      <div className="pc-sidebar-section">
        <div className="pc-sidebar-stat-box">
          <span className="pc-sidebar-stat-value">{getSpeedDisplay()}</span>
          <span className="pc-sidebar-stat-label">Speed</span>
        </div>
      </div>
      
      {/* Proficiency Bonus */}
      <div className="pc-sidebar-section">
        <div className="pc-sidebar-stat-box">
          <span className="pc-sidebar-stat-value">+{profBonus}</span>
          <span className="pc-sidebar-stat-label">Prof Bonus</span>
        </div>
      </div>
      
      {/* HP Bar */}
      <div className="pc-sidebar-section">
        <HPBar character={character} />
      </div>
      
      {/* Hit Dice */}
      <div className="pc-sidebar-section">
        <HitDiceTracker character={character} />
      </div>
      
      {/* Death Saves (only when HP = 0) */}
      <DeathSaves character={character} />
      
      {/* Exhaustion */}
      <div className="pc-sidebar-section">
        <ExhaustionTracker character={character} />
      </div>
      
      {/* Favorites */}
      <div className="pc-sidebar-section">
        <FavoritesBar character={character} />
      </div>
    </div>
  );
};

export default PCSheetSidebar;