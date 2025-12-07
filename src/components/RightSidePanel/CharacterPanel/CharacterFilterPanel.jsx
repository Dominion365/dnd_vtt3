import React, { useState, useMemo } from 'react';
import FloatingFilterWindow from '../../shared/FloatingFilterWindow';
import './CharacterFilterPanel.css';

/**
 * CharacterFilterPanel - Advanced filtering for character list
 * Similar to BestiaryFilterPanel but adapted for characters
 */
const CharacterFilterPanel = ({ filters, setFilters, characters, onClose }) => {
  // Local state for temporary filters (Apply/Cancel pattern)
  const [tempFilters, setTempFilters] = useState(filters);
  
  // Extract unique values from character list
  const uniqueClasses = useMemo(() => {
    const classes = new Set();
    characters.forEach(c => {
      if (c.class) classes.add(c.class);
    });
    return Array.from(classes).sort();
  }, [characters]);
  
  const uniqueRaces = useMemo(() => {
    const races = new Set();
    characters.forEach(c => {
      if (c.race) races.add(c.race);
    });
    return Array.from(races).sort();
  }, [characters]);
  
  const uniqueBackgrounds = useMemo(() => {
    const backgrounds = new Set();
    characters.forEach(c => {
      if (c.background) {
        // Handle both string and object backgrounds
        const backgroundName = typeof c.background === 'string' ? c.background : c.background.name || c.background.trait || 'Unknown';
        backgrounds.add(backgroundName);
      }
    });
    return Array.from(backgrounds).sort();
  }, [characters]);
  
  // Calculate filtered count in real-time
  const filteredCount = useMemo(() => {
    return characters.filter(character => {
      // Type filter
      if (tempFilters.type && tempFilters.type !== 'all' && character.type !== tempFilters.type) {
        return false;
      }
      
      // Class filter
      if (tempFilters.class && tempFilters.class !== 'all' && character.class !== tempFilters.class) {
        return false;
      }
      
      // Race filter
      if (tempFilters.race && tempFilters.race !== 'all' && character.race !== tempFilters.race) {
        return false;
      }
      
      // Background filter
      if (tempFilters.background && tempFilters.background !== 'all') {
        const characterBackgroundName = typeof character.background === 'string'
          ? character.background
          : character.background?.name || character.background?.trait || '';
        if (characterBackgroundName !== tempFilters.background) {
          return false;
        }
      }
      
      // Level range
      if (tempFilters.levelMin && character.level < tempFilters.levelMin) {
        return false;
      }
      if (tempFilters.levelMax && character.level > tempFilters.levelMax) {
        return false;
      }
      
      return true;
    }).length;
  }, [characters, tempFilters]);
  
  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };
  
  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };
  
  const handleReset = () => {
    const resetFilters = {
      search: '',
      type: 'all',
      class: 'all',
      race: 'all',
      background: 'all',
      levelMin: null,
      levelMax: null
    };
    setTempFilters(resetFilters);
  };
  
  return (
    <FloatingFilterWindow
      title="Filter Characters"
      category="characters"
      isOpen={true}
      onClose={handleCancel}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredCount}
      totalCount={characters.length}
      storageKey="characterFilter"
    >
      {/* Type Filter */}
      <div className="filter-section">
        <label className="filter-label">Type</label>
        <select
          className="filter-select"
          value={tempFilters.type}
          onChange={(e) => setTempFilters(prev => ({ ...prev, type: e.target.value }))}
        >
          <option value="all">All Types</option>
          <option value="PC">Player Characters</option>
          <option value="NPC">NPCs</option>
        </select>
      </div>
      
      {/* Class Filter */}
      <div className="filter-section">
        <label className="filter-label">Class</label>
        <select
          className="filter-select"
          value={tempFilters.class}
          onChange={(e) => setTempFilters(prev => ({ ...prev, class: e.target.value }))}
        >
          <option value="all">All Classes</option>
          {uniqueClasses.map(className => (
            <option key={className} value={className}>
              {className}
            </option>
          ))}
        </select>
      </div>
      
      {/* Race Filter */}
      <div className="filter-section">
        <label className="filter-label">Race</label>
        <select
          className="filter-select"
          value={tempFilters.race}
          onChange={(e) => setTempFilters(prev => ({ ...prev, race: e.target.value }))}
        >
          <option value="all">All Races</option>
          {uniqueRaces.map(race => (
            <option key={race} value={race}>
              {race}
            </option>
          ))}
        </select>
      </div>
      
      {/* Background Filter */}
      <div className="filter-section">
        <label className="filter-label">Background</label>
        <select
          className="filter-select"
          value={tempFilters.background}
          onChange={(e) => setTempFilters(prev => ({ ...prev, background: e.target.value }))}
        >
          <option value="all">All Backgrounds</option>
          {uniqueBackgrounds.map(backgroundName => (
            <option key={backgroundName} value={backgroundName}>
              {backgroundName}
            </option>
          ))}
        </select>
      </div>
      
      {/* Level Range */}
      <div className="filter-section">
        <label className="filter-label">Level Range</label>
        <div className="level-range-inputs">
          <input
            type="number"
            className="filter-input"
            placeholder="Min"
            min="1"
            max="20"
            value={tempFilters.levelMin || ''}
            onChange={(e) => setTempFilters(prev => ({
              ...prev,
              levelMin: e.target.value ? parseInt(e.target.value) : null
            }))}
          />
          <span>to</span>
          <input
            type="number"
            className="filter-input"
            placeholder="Max"
            min="1"
            max="20"
            value={tempFilters.levelMax || ''}
            onChange={(e) => setTempFilters(prev => ({
              ...prev,
              levelMax: e.target.value ? parseInt(e.target.value) : null
            }))}
          />
        </div>
      </div>
      
      {/* Results Count */}
      <div className="filter-results">
        <span className="results-count">
          {filteredCount} character{filteredCount !== 1 ? 's' : ''} match
        </span>
      </div>
    </FloatingFilterWindow>
  );
};

export default CharacterFilterPanel;