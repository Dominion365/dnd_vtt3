import React, { useState, useEffect } from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import './SourcebookFilter.css';

/**
 * SourcebookFilter.jsx
 * 
 * Modal component for filtering sourcebooks used in the Charactermancer
 * Provides granular control over which books are enabled for each content type
 */

// Sourcebook metadata with categorization
const SOURCEBOOK_INFO = {
  // 2014 Core Books
  PHB: { name: "Player's Handbook (2014)", year: 2014, official: true, core: true },
  DMG: { name: "Dungeon Master's Guide (2014)", year: 2014, official: true, core: true },
  MM: { name: "Monster Manual (2014)", year: 2014, official: true, core: true },
  
  // 2024 Core Books
  XPHB: { name: "Player's Handbook (2024)", year: 2024, official: true, core: true },
  XDMG: { name: "Dungeon Master's Guide (2024)", year: 2024, official: true, core: true },
  XMM: { name: "Monster Manual (2024)", year: 2024, official: true, core: true },
  
  // Official Expansions
  MPMM: { name: "Mordenkainen Presents: Monsters of the Multiverse", year: 2022, official: true },
  VGM: { name: "Volo's Guide to Monsters", year: 2016, official: true },
  MTF: { name: "Mordenkainen's Tome of Foes", year: 2018, official: true },
  SCAG: { name: "Sword Coast Adventurer's Guide", year: 2015, official: true },
  XGTE: { name: "Xanathar's Guide to Everything", year: 2017, official: true },
  TCE: { name: "Tasha's Cauldron of Everything", year: 2020, official: true },
  FTD: { name: "Fizban's Treasury of Dragons", year: 2021, official: true },
  
  // Setting Books
  GGTR: { name: "Guildmasters' Guide to Ravnica", year: 2018, official: true },
  ERLW: { name: "Eberron: Rising from the Last War", year: 2019, official: true },
  MOT: { name: "Mythic Odysseys of Theros", year: 2020, official: true },
  VRGR: { name: "Van Richten's Guide to Ravenloft", year: 2021, official: true },
  EGW: { name: "Explorer's Guide to Wildemount", year: 2020, official: true },
  SCC: { name: "Strixhaven: A Curriculum of Chaos", year: 2021, official: true },
  AAG: { name: "Astral Adventurer's Guide", year: 2022, official: true },
  DSotDQ: { name: "Dragonlance: Shadow of the Dragon Queen", year: 2022, official: true },
  BGG: { name: "Bigby Presents: Glory of the Giants", year: 2023, official: true },
  
  // Adventures with Character Options
  WBtW: { name: "The Wild Beyond the Witchlight", year: 2021, official: true },
  BGDIA: { name: "Baldur's Gate: Descent into Avernus", year: 2019, official: true },
  ToA: { name: "Tomb of Annihilation", year: 2017, official: true },
  GoS: { name: "Ghosts of Saltmarsh", year: 2019, official: true },
  TDCSR: { name: "Tal'Dorei Campaign Setting Reborn", year: 2022, official: true },
  
  // Plane Shift (Unofficial)
  PSA: { name: "Plane Shift: Amonkhet", year: 2017, official: false },
  PSK: { name: "Plane Shift: Kaladesh", year: 2017, official: false },
  PSZ: { name: "Plane Shift: Zendikar", year: 2016, official: false },
  PSX: { name: "Plane Shift: Ixalan", year: 2018, official: false },
  PSD: { name: "Plane Shift: Dominaria", year: 2018, official: false },
  PSI: { name: "Plane Shift: Innistrad", year: 2016, official: false },
  
  // Other
  AI: { name: "Acquisitions Incorporated", year: 2019, official: true },
  BMT: { name: "The Book of Many Things", year: 2023, official: true },
  SatO: { name: "Spelljammer: Adventures in Space", year: 2022, official: true },
  TTP: { name: "The Tortle Package", year: 2017, official: true },
  EEPC: { name: "Elemental Evil Player's Companion", year: 2015, official: true },
  
  // Adventurer's League
  ALCurseOfStrahd: { name: "AL: Curse of Strahd", year: 2016, official: true },
  ALElementalEvil: { name: "AL: Elemental Evil", year: 2015, official: true },
  ALRageOfDemons: { name: "AL: Rage of Demons", year: 2015, official: true },
  
  // Unearthed Arcana
  UATheMysticClass: { name: "UA: The Mystic Class", year: 2017, official: false },
  
  // Other sources
  LR: { name: "Locathah Rising", year: 2019, official: true },
  OGA: { name: "One Grung Above", year: 2017, official: true },
  AWM: { name: "Adventure with Muk", year: 2019, official: true },
  LLK: { name: "Lost Laboratory of Kwalish", year: 2018, official: true },
  IDRotF: { name: "Icewind Dale: Rime of the Frostmaiden", year: 2020, official: true },
};

function SourcebookFilter({ isOpen, onClose }) {
  const { state, actions } = useCharactermancer();
  
  // Local state for editing (only applied on "Apply")
  const [localFilters, setLocalFilters] = useState({
    races: [],
    backgrounds: [],
    classes: [],
    subclasses: []
  });
  
  // Available sources by category
  const [availableSources, setAvailableSources] = useState({
    races: [],
    backgrounds: [],
    classes: [],
    subclasses: []
  });
  
  // Initialize local filters from context or set all sources as default
  useEffect(() => {
    if (state.sourcebookFilters) {
      setLocalFilters({ ...state.sourcebookFilters });
    } else if (isOpen && availableSources.races.length > 0) {
      // Set all sources as enabled by default
      setLocalFilters({
        races: [...availableSources.races],
        backgrounds: [...availableSources.backgrounds],
        classes: [...availableSources.classes],
        subclasses: [...availableSources.subclasses]
      });
    }
  }, [state.sourcebookFilters, isOpen, availableSources]);
  
  // Load available sources from compendium
  useEffect(() => {
    const loadSources = async () => {
      try {
        const response = await fetch('/assets/compendium/sources.json');
        const sourcesData = await response.json();
        
        const sources = {
          races: [],
          backgrounds: [],
          classes: [],
          subclasses: []
        };
        
        Object.keys(sourcesData).forEach(code => {
          const source = sourcesData[code];
          if (source.categories?.races?.races > 0) {
            sources.races.push(code);
          }
          if (source.categories?.backgrounds?.backgrounds > 0) {
            sources.backgrounds.push(code);
          }
          if (source.categories?.classes?.classes > 0) {
            sources.classes.push(code);
            sources.subclasses.push(code); // Subclasses come from same books
          }
        });
        
        setAvailableSources(sources);
      } catch (error) {
        console.error('Failed to load sources:', error);
      }
    };
    
    loadSources();
  }, []);
  
  // Toggle a single source for a category
  const toggleSource = (category, sourceCode) => {
    setLocalFilters(prev => {
      const categoryFilters = prev[category] || [];
      const isEnabled = categoryFilters.includes(sourceCode);
      
      return {
        ...prev,
        [category]: isEnabled
          ? categoryFilters.filter(code => code !== sourceCode)
          : [...categoryFilters, sourceCode]
      };
    });
  };
  
  // Check/Uncheck all for a category
  const toggleAllInCategory = (category, enable) => {
    setLocalFilters(prev => ({
      ...prev,
      [category]: enable ? [...availableSources[category]] : []
    }));
  };
  
  // Quick presets
  const applyPreset = (presetName) => {
    let newFilters = { races: [], backgrounds: [], classes: [], subclasses: [] };
    
    switch (presetName) {
      case 'all':
        // Enable all sources
        newFilters = {
          races: [...availableSources.races],
          backgrounds: [...availableSources.backgrounds],
          classes: [...availableSources.classes],
          subclasses: [...availableSources.subclasses]
        };
        break;
        
      case '2014-core':
        // Only 2014 core books
        const core2014 = ['PHB', 'DMG', 'MM'];
        newFilters = {
          races: availableSources.races.filter(s => core2014.includes(s)),
          backgrounds: availableSources.backgrounds.filter(s => core2014.includes(s)),
          classes: availableSources.classes.filter(s => core2014.includes(s)),
          subclasses: availableSources.subclasses.filter(s => core2014.includes(s))
        };
        break;
        
      case '2024-core':
        // Only 2024 core books
        const core2024 = ['XPHB', 'XDMG', 'XMM'];
        newFilters = {
          races: availableSources.races.filter(s => core2024.includes(s)),
          backgrounds: availableSources.backgrounds.filter(s => core2024.includes(s)),
          classes: availableSources.classes.filter(s => core2024.includes(s)),
          subclasses: availableSources.subclasses.filter(s => core2024.includes(s))
        };
        break;
        
      case 'official':
        // All official D&D sources
        newFilters = {
          races: availableSources.races.filter(s => SOURCEBOOK_INFO[s]?.official !== false),
          backgrounds: availableSources.backgrounds.filter(s => SOURCEBOOK_INFO[s]?.official !== false),
          classes: availableSources.classes.filter(s => SOURCEBOOK_INFO[s]?.official !== false),
          subclasses: availableSources.subclasses.filter(s => SOURCEBOOK_INFO[s]?.official !== false)
        };
        break;
    }
    
    setLocalFilters(newFilters);
  };
  
  // Apply changes and close
  const handleApply = () => {
    actions.updateSourcebookFilters(localFilters);
    onClose();
  };
  
  // Cancel and close
  const handleCancel = () => {
    setLocalFilters({ ...state.sourcebookFilters });
    onClose();
  };
  
  if (!isOpen) return null;
  
  const renderCategorySection = (category, title) => {
    const sources = availableSources[category] || [];
    const enabledSources = localFilters[category] || [];
    
    if (sources.length === 0) return null;
    
    return (
      <div className="sourcebook-category">
        <div className="category-header">
          <h3>{title}</h3>
          <div className="category-controls">
            <button
              className="btn-text"
              onClick={() => toggleAllInCategory(category, true)}
            >
              Check All
            </button>
            <button
              className="btn-text"
              onClick={() => toggleAllInCategory(category, false)}
            >
              Uncheck All
            </button>
            <span className="source-count">
              {enabledSources.length} / {sources.length} enabled
            </span>
          </div>
        </div>
        
        <div className="source-list">
          {sources.map(sourceCode => {
            const info = SOURCEBOOK_INFO[sourceCode] || { name: sourceCode, official: true };
            const isEnabled = enabledSources.includes(sourceCode);
            
            return (
              <label key={sourceCode} className="source-checkbox">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={() => toggleSource(category, sourceCode)}
                />
                <span className="source-label">
                  <span className="source-code">{sourceCode}</span>
                  <span className="source-name">{info.name}</span>
                  {!info.official && <span className="unofficial-tag">Unofficial</span>}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    );
  };
  
  return (
    <div className="sourcebook-filter-overlay" onClick={handleCancel}>
      <div className="sourcebook-filter-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Filter Sourcebooks</h2>
          <button className="btn-close" onClick={handleCancel}>×</button>
        </div>
        
        <div className="modal-body">
          {/* Quick Presets */}
          <div className="preset-section">
            <h3>Quick Presets</h3>
            <div className="preset-buttons">
              <button className="btn-preset" onClick={() => applyPreset('all')}>
                All Sources
              </button>
              <button className="btn-preset" onClick={() => applyPreset('2014-core')}>
                2014 Core Books Only
              </button>
              <button className="btn-preset" onClick={() => applyPreset('2024-core')}>
                2024 Core Books Only
              </button>
              <button className="btn-preset" onClick={() => applyPreset('official')}>
                Official D&D Only
              </button>
            </div>
          </div>
          
          <div className="filter-divider"></div>
          
          {/* Category Sections */}
          <div className="categories-container">
            {renderCategorySection('races', 'Races/Species')}
            {renderCategorySection('backgrounds', 'Backgrounds')}
            {renderCategorySection('classes', 'Classes')}
            {renderCategorySection('subclasses', 'Subclasses')}
          </div>
        </div>
        
        <div className="modal-footer">
          <button className="btn-cancel" onClick={handleCancel}>
            Cancel
          </button>
          <button className="btn-apply" onClick={handleApply}>
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}

export default SourcebookFilter;