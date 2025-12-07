import React, { useState, useEffect } from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import { loadAllRaces, searchRaces, filterBySource } from '../../../utils/raceDataLoader';
import { loadAllFeats } from '../../../utils/featDataLoader';
import { renderEntry, createRenderContext } from '../../../utils/5etoolsRenderer';
import { formatLanguageProficiency } from '../../../utils/5etoolsTransformers';
import { extractRaceChoices, raceHasChoices, raceHasLineageSelection, extractLineageSelection, extractLineageSpecificChoices } from '../../../utils/raceChoiceParser';
import { getRaceImage } from '../../../utils/compendiumImageLoader';
import SelectionCard from '../shared/SelectionCard';
import ValidationWarning from '../shared/ValidationWarning';
import FilterButton from '../shared/FilterButton';
import SourcebookFilter from '../shared/SourcebookFilter';
import ChoiceDialog from '../../shared/ChoiceDialog';
import LineageInfoDisplay from '../shared/LineageInfoDisplay';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import './StepStyles.css';

/**
 * RaceStep.jsx
 * 
 * Step 3: Species/Race Selection
 * Full implementation with compendium integration
 */

function RaceStep({ validationWarning }) {
  const { state, actions } = useCharactermancer();
  
  // Local state
  const [races, setRaces] = useState([]);
  const [filteredRaces, setFilteredRaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSource, setSelectedSource] = useState('all');
  const [selectedRace, setSelectedRace] = useState(null);
  const [expandedRace, setExpandedRace] = useState(null);
  const [expandedRaceImage, setExpandedRaceImage] = useState(null);
  const [availableSources, setAvailableSources] = useState([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showChoiceDialog, setShowChoiceDialog] = useState(false);
  const [currentRaceChoices, setCurrentRaceChoices] = useState([]);
  const [pendingRace, setPendingRace] = useState(null);
  const [selectedLineage, setSelectedLineage] = useState(null);
  const [showLineageDialog, setShowLineageDialog] = useState(false);
  const [showLineageInfoDialog, setShowLineageInfoDialog] = useState(false);
  const [compendiumItem, setCompendiumItem] = useState(null);
  const [compendiumCategory, setCompendiumCategory] = useState(null);
  const [choiceLoading, setChoiceLoading] = useState(false);

  // Load all races on mount
  useEffect(() => {
    const loadRaces = async () => {
      setLoading(true);
      try {
        const allRaces = await loadAllRaces();
        setRaces(allRaces);
        setFilteredRaces(allRaces);
        
        // Extract unique sources
        const sources = [...new Set(allRaces.map(r => r.source))].sort();
        setAvailableSources(sources);
        
        // Restore selection if exists
        if (state.step3_species.species) {
          setSelectedRace(state.step3_species.species);
        }
      } catch (error) {
        console.error('Failed to load races:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRaces();
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = races;
    
    // Apply sourcebook filter from context (if enabled)
    if (state.sourcebookFilters?.races) {
      const enabledSources = state.sourcebookFilters.races;
      if (enabledSources.length > 0) {
        filtered = filtered.filter(race => enabledSources.includes(race.source));
      }
    }
    
    // Apply search
    if (searchTerm.trim()) {
      filtered = filtered.filter(race =>
        race.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply source filter
    if (selectedSource !== 'all') {
      filtered = filtered.filter(race => race.source === selectedSource);
    }
    
    setFilteredRaces(filtered);
  }, [searchTerm, selectedSource, races, state.sourcebookFilters]);
  const populateFeatChoices = async (choices) => {
    const newChoices = choices.map(c => ({ ...c }));
    for (let i = 0; i < newChoices.length; i++) {
      if (newChoices[i].type === 'feat') {
        try {
          // Load all feats first
          const allFeats = await loadAllFeats();
          
          // Filter for category "O" (Origin feats) - this is what Human race uses
          let feats = allFeats.filter(feat => feat.category === 'O');
          
          // Apply sourcebook filters if they exist in the state
          if (state.sourcebookFilters?.feats && state.sourcebookFilters.feats.length > 0) {
            const enabledSources = state.sourcebookFilters.feats;
            feats = feats.filter(feat => enabledSources.includes(feat.source));
          }
          
          // Store both name and full feat data for later use
          newChoices[i].options = feats.map(f => f.name);
          newChoices[i].fullFeatData = feats.reduce((acc, feat) => {
            acc[feat.name] = feat;
            return acc;
          }, {});
        } catch (error) {
          console.error('Failed to load feats:', error);
          newChoices[i].options = [];
          newChoices[i].fullFeatData = {};
        }
      }
    }
    return newChoices;
  };

  // Handle race selection
  const handleSelectRace = async (race) => {
    // Check if race has lineage selection (like Elf)
    if (raceHasLineageSelection(race)) {
      setPendingRace(race);
      setShowLineageInfoDialog(true);
    } else if (raceHasChoices(race)) {
      // Regular choices (not lineage-based)
      let choices = extractRaceChoices(race);
      
      // Populate feat choices with actual feat names
      if (choices.some(c => c.type === 'feat')) {
        choices = await populateFeatChoices(choices);
      }
      
      setPendingRace(race);
      setCurrentRaceChoices(choices);
      setShowChoiceDialog(true);
    } else {
      // No choices needed, apply immediately
      setSelectedRace(race);
      actions.updateStepData('step3_species', {
        species: race,
        subrace: null,
        choices: {}
      });
    }
  };

  // Handle lineage selection from info display
  const handleLineageSelect = async (lineageName) => {
    setSelectedLineage(lineageName);
    
    // Now get the specific choices for this lineage
    let lineageChoices = extractLineageSpecificChoices(pendingRace, lineageName);
    
    // Populate feat choices with actual feat names
    if (lineageChoices.some(c => c.type === 'feat')) {
      lineageChoices = await populateFeatChoices(lineageChoices);
    }
    
    if (lineageChoices.length > 0) {
      // Show second dialog for lineage-specific choices
      setCurrentRaceChoices(lineageChoices);
      setShowLineageInfoDialog(false);
      setShowChoiceDialog(true);
    } else {
      // No additional choices needed for this lineage
      setSelectedRace(pendingRace);
      actions.updateStepData('step3_species', {
        species: pendingRace,
        subrace: lineageName,
        choices: { lineage: lineageName }
      });
      
      setShowLineageInfoDialog(false);
      setPendingRace(null);
      setCurrentRaceChoices([]);
    }
  };

  // Handle lineage selection confirmation (for backward compatibility)
  const handleLineageConfirm = (choices) => {
    if (!pendingRace || !choices['lineage-selection']) return;
    
    const selectedLineageName = choices['lineage-selection'][0];
    handleLineageSelect(selectedLineageName);
  };

  // Handle choice dialog confirmation
  const handleChoiceConfirm = (choices) => {
    if (!pendingRace) return;
    
    setSelectedRace(pendingRace);
    actions.updateStepData('step3_species', {
      species: pendingRace,
      subrace: selectedLineage,
      choices: { ...choices, lineage: selectedLineage }
    });
    
    setShowChoiceDialog(false);
    setPendingRace(null);
    setCurrentRaceChoices([]);
    setSelectedLineage(null);
  };

  // Handle feat selection in the choice dialog to show compendium info
  const handleFeatOptionClick = (featName) => {
    // Find the feat in the current choices that has fullFeatData
    const featChoice = currentRaceChoices.find(choice => choice.type === 'feat' && choice.fullFeatData);
    if (featChoice && featChoice.fullFeatData[featName]) {
      setCompendiumItem(featChoice.fullFeatData[featName]);
      setCompendiumCategory('feats');
    }
  };

  // Handle choice dialog cancellation
  const handleChoiceCancel = () => {
    setShowChoiceDialog(false);
    setPendingRace(null);
    setCurrentRaceChoices([]);
    setSelectedLineage(null);
  };

  // Handle lineage dialog cancellation
  const handleLineageCancel = () => {
    setShowLineageDialog(false);
    setShowLineageInfoDialog(false);
    setPendingRace(null);
    setCurrentRaceChoices([]);
    setSelectedLineage(null);
  };

  // Handle lineage info dialog cancellation
  const handleLineageInfoCancel = () => {
    setShowLineageInfoDialog(false);
    setPendingRace(null);
    setSelectedLineage(null);
  };

  // Handle expand for details
  const handleExpandRace = async (race) => {
    setExpandedRace(race);
    // Load the race image for the detail panel
    try {
      const imageUrl = await getRaceImage(race);
      setExpandedRaceImage(imageUrl);
    } catch (error) {
      console.error('Failed to load race image:', error);
      setExpandedRaceImage(null);
    }
  };

  // Close detail panel
  const handleCloseDetails = () => {
    setExpandedRace(null);
    setExpandedRaceImage(null);
  };

  // Select from detail panel
  const handleSelectFromDetails = () => {
    if (expandedRace) {
      handleSelectRace(expandedRace);
      handleCloseDetails();
    }
  };

  // Create render context with click handlers
     const renderContext = createRenderContext({
       onItemClick: async (itemName, source) => {
         // Load item from compendium and show in window
         try {
           const { safeImport } = await import('../../../utils/resourceLoader');
           const { loadAllItems } = await safeImport('../../../utils/itemDataLoader');
           const items = await loadAllItems();
           const item = items.find(i =>
             i.name.toLowerCase() === itemName.toLowerCase() &&
             (!source || i.source.toLowerCase() === source.toLowerCase())
           );
           if (item) {
             setCompendiumItem(item);
             setCompendiumCategory('items');
           }
         } catch (error) {
           console.error('Failed to load item:', error);
         }
       },
       onVariantRuleClick: (rule) => {
         // Handle variant rule clicks if needed
         console.log('Variant rule clicked:', rule);
       },
       onD20Click: (test) => {
         // Handle D20 test clicks if needed
         console.log('D20 test clicked:', test);
       }
     });

  if (loading) {
    return (
      <div className="step-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading races from compendium...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="step-container">
      <ValidationWarning
        message={validationWarning}
        isVisible={!!validationWarning}
        onDismiss={() => actions.clearValidationWarning()}
      />

      {/* Search and Filter Controls */}
      <div className="selection-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search races..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-box">
          <label htmlFor="source-filter">Source:</label>
          <select
            id="source-filter"
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value)}
            className="source-filter"
          >
            <option value="all">All Sources</option>
            {availableSources.map(source => (
              <option key={source} value={source}>{source}</option>
            ))}
          </select>
        </div>

        <FilterButton onClick={() => setShowFilterModal(true)} />
      </div>

      {/* Sourcebook Filter Modal */}
      <SourcebookFilter
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
      />

      {/* Results count */}
      <div className="results-info">
        Showing {filteredRaces.length} of {races.length} races
      </div>

      {/* Race Grid */}
      <div className="selection-grid">
        {filteredRaces.map((race, index) => (
          <SelectionCard
            key={`${race.name}-${race.source}-${index}`}
            item={race}
            category="races"
            isSelected={selectedRace?.name === race.name && selectedRace?.source === race.source}
            onSelect={handleSelectRace}
            onExpand={handleExpandRace}
          />
        ))}
      </div>

      {filteredRaces.length === 0 && (
        <div className="no-results">
          <p>No races found matching your filters.</p>
          <button 
            onClick={() => {
              setSearchTerm('');
              setSelectedSource('all');
            }}
            className="reset-filters-button"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Detail Panel */}
      {expandedRace && (
        <div className="detail-panel-overlay" onClick={handleCloseDetails}>
          <div className="detail-panel" onClick={(e) => e.stopPropagation()}>
            <button className="close-button" onClick={handleCloseDetails}>✕</button>
            
            <div className="detail-content">
              <h2 className="detail-title">{expandedRace.name}</h2>
              <div className="detail-source">{expandedRace.source}</div>

              {/* Full Race Image */}
              {expandedRaceImage && (
                <div className="detail-section">
                  <div className="detail-race-image-container">
                    <img
                      src={expandedRaceImage}
                      alt={expandedRace.name}
                      className="detail-race-image"
                    />
                  </div>
                </div>
              )}

              {/* Basic Stats */}
              <div className="detail-section">
                <h3>Basic Information</h3>
                <div className="stat-grid">
                  {expandedRace.creatureTypes && (
                    <div className="stat-item">
                      <span className="stat-label">Creature Type:</span>
                      <span className="stat-value">{getCreatureTypeText(expandedRace.creatureTypes)}</span>
                    </div>
                  )}
                  {expandedRace.size && (
                    <div className="stat-item">
                      <span className="stat-label">Size:</span>
                      <span className="stat-value">{getSizeText(expandedRace.size)}</span>
                    </div>
                  )}
                  {expandedRace.speed && (
                    <div className="stat-item">
                      <span className="stat-label">Speed:</span>
                      <span className="stat-value">{getSpeedText(expandedRace.speed)}</span>
                    </div>
                  )}
                  {expandedRace.age && (
                    <div className="stat-item">
                      <span className="stat-label">Age:</span>
                      <span className="stat-value">{getAgeText(expandedRace.age)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Ability Score Increases */}
              {expandedRace.ability && (
                <div className="detail-section">
                  <h3>Ability Score Increases</h3>
                  <div className="ability-increases">
                    {renderAbilityIncreases(expandedRace.ability)}
                  </div>
                </div>
              )}

              {/* Description */}
              {expandedRace.entries && (
                <div className="detail-section">
                  <h3>Description</h3>
                  <div className="rendered-content">
                    {renderEntry(expandedRace.entries, renderContext)}
                  </div>
                </div>
              )}

              {/* Traits */}
              {expandedRace.entries && (
                <div className="detail-section">
                  <h3>Racial Traits</h3>
                  <div className="trait-list">
                    {renderRacialTraits(expandedRace, renderContext)}
                  </div>
                </div>
              )}

              {/* Languages */}
              {expandedRace.languageProficiencies && (
                <div className="detail-section">
                  <h3>Languages</h3>
                  <div className="rendered-content">
                    {renderLanguages(expandedRace.languageProficiencies)}
                  </div>
                </div>
              )}

              {/* Subraces */}
              {expandedRace.subraces && expandedRace.subraces.length > 0 && (
                <div className="detail-section">
                  <h3>Subraces</h3>
                  <div className="subrace-list">
                    {expandedRace.subraces.map((subrace, idx) => (
                      <div key={idx} className="subrace-item">
                        <h4>{subrace.name}</h4>
                        {subrace.entries && (
                          <div className="rendered-content">
                            {renderEntry(subrace.entries, renderContext)}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Select Button */}
              <div className="detail-actions">
                <button 
                  className="select-this-button"
                  onClick={handleSelectFromDetails}
                >
                  Select {expandedRace.name}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Validation message */}
      {!selectedRace && (
        <div className="help-text" style={{ marginTop: '20px', textAlign: 'center' }}>
          Please select a race to continue
        </div>
      )}

      {/* Lineage Information Dialog */}
      {showLineageInfoDialog && pendingRace && (
        <div className="lineage-info-dialog-overlay" onClick={handleLineageInfoCancel}>
          <div className="lineage-info-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="lineage-info-dialog-header">
              <h2>Choose Your Lineage</h2>
              <div className="lineage-info-dialog-source">{pendingRace.name} ({pendingRace.source})</div>
              <button
                className="lineage-info-dialog-close-btn"
                onClick={handleLineageInfoCancel}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>
            
            <div className="lineage-info-dialog-content">
              <LineageInfoDisplay
                race={pendingRace}
                onLineageSelect={handleLineageSelect}
                selectedLineage={selectedLineage}
                showChoices={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* Lineage Selection Dialog (fallback) */}
      <ChoiceDialog
        isOpen={showLineageDialog}
        onClose={handleLineageCancel}
        onConfirm={handleLineageConfirm}
        choices={currentRaceChoices}
        source={pendingRace ? `${pendingRace.name} (${pendingRace.source})` : ''}
        description={pendingRace ? `Choose your lineage for ${pendingRace.name}` : ''}
      />

      {/* Choice Dialog */}
      <ChoiceDialog
        isOpen={showChoiceDialog}
        onClose={handleChoiceCancel}
        onConfirm={handleChoiceConfirm}
        onOptionClick={handleFeatOptionClick} // Pass the feat option click handler
        choices={currentRaceChoices}
        source={pendingRace ? `${pendingRace.name} (${pendingRace.source})` : ''}
        description={pendingRace ? `Make your selections for ${selectedLineage || pendingRace.name}` : ''}
      />

      {/* Compendium Item Window */}
      {compendiumItem && (
        <CompendiumItemWindow
          item={compendiumItem}
          category={compendiumCategory}
          onClose={() => {
            setCompendiumItem(null);
            setCompendiumCategory(null);
          }}
        />
      )}
    </div>
  );
}

// Helper functions

const getSizeText = (size) => {
  if (!size) return '';
  
  const sizeMap = {
    'T': 'Tiny',
    'S': 'Small',
    'M': 'Medium',
    'L': 'Large',
    'H': 'Huge',
    'G': 'Gargantuan',
    'V': 'Varies'
  };
  
  if (Array.isArray(size)) {
    return size.map(s => {
      if (typeof s === 'string') {
        return sizeMap[s] || s;
      }
      return s.value || s;
    }).join('/');
  }
  
  if (typeof size === 'string') {
    return sizeMap[size] || size;
  }
  
  return size.value || '';
};

const getCreatureTypeText = (creatureTypes) => {
  if (!creatureTypes) return '';
  
  if (Array.isArray(creatureTypes)) {
    return creatureTypes.map(ct => {
      if (typeof ct === 'string') {
        return ct.charAt(0).toUpperCase() + ct.slice(1);
      }
      if (ct.name) {
        return ct.name.charAt(0).toUpperCase() + ct.name.slice(1);
      }
      return '';
    }).filter(Boolean).join(', ');
  }
  
  if (typeof creatureTypes === 'string') {
    return creatureTypes.charAt(0).toUpperCase() + creatureTypes.slice(1);
  }
  
  return '';
};

const getSpeedText = (speed) => {
  if (!speed) return '';
  
  if (typeof speed === 'number') {
    return `${speed} ft.`;
  }
  
  if (typeof speed === 'object') {
    const speeds = [];
    if (speed.walk) speeds.push(`${speed.walk} ft. walk`);
    if (speed.fly) speeds.push(`${speed.fly} ft. fly`);
    if (speed.swim) speeds.push(`${speed.swim} ft. swim`);
    if (speed.climb) speeds.push(`${speed.climb} ft. climb`);
    return speeds.join(', ');
  }
  
  return '';
};

const getAgeText = (age) => {
  if (!age) return '';
  
  // If it's already a string, return it
  if (typeof age === 'string') return age;
  
  // If it's an object with age properties
  if (typeof age === 'object') {
    const parts = [];
    if (age.mature) parts.push(`Mature at ${age.mature}`);
    if (age.max) parts.push(`Live up to ${age.max} years`);
    return parts.join(', ') || JSON.stringify(age);
  }
  
  return '';
};

const renderAbilityIncreases = (ability) => {
  if (!ability) return null;
  
  const increases = [];
  
  const processAbility = (ab) => {
    Object.entries(ab).forEach(([key, value]) => {
      if (key === 'choose') {
        increases.push(
          <div key="choose" className="ability-choice">
            Choose +{value.amount || 1} to {value.count || 1} abilities
          </div>
        );
      } else if (typeof value === 'number') {
        const abilityName = key.charAt(0).toUpperCase() + key.slice(1);
        increases.push(
          <div key={key} className="ability-increase">
            {abilityName}: +{value}
          </div>
        );
      }
    });
  };
  
  if (Array.isArray(ability)) {
    ability.forEach(processAbility);
  } else {
    processAbility(ability);
  }
  
  return increases;
};

const renderRacialTraits = (race, context) => {
  if (!race.entries) return null;
  
  // Extract trait entries (typically nested in the entries array)
  const traits = [];
  
  const extractTraits = (entries) => {
    if (!Array.isArray(entries)) return;
    
    entries.forEach(entry => {
      if (typeof entry === 'object' && entry.name && entry.entries) {
        traits.push(
          <div key={entry.name} className="trait-item">
            <h4>{entry.name}</h4>
            <div className="rendered-content">
              {renderEntry(entry.entries, context)}
            </div>
          </div>
        );
      } else if (typeof entry === 'object' && entry.entries) {
        extractTraits(entry.entries);
      }
    });
  };
  
  extractTraits(race.entries);
  
  return traits.length > 0 ? traits : <p>No specific traits listed.</p>;
};

const renderLanguages = (languageProficiencies) => {
  if (!languageProficiencies) return null;
  
  if (Array.isArray(languageProficiencies)) {
    return languageProficiencies.map((lang, idx) => {
      if (typeof lang === 'string') {
        return <div key={idx}>{lang}</div>;
      }
      if (lang.choose) {
        return <div key={idx}>Choose {lang.choose.count || 1} from {lang.choose.from?.join(', ') || 'any'}</div>;
      }
      const formatted = formatLanguageProficiency(lang);
      return <div key={idx}>{lang.name || formatted.display || 'Unknown'}</div>;
    });
  }
  
  if (languageProficiencies.choose) {
    return <div>Choose {languageProficiencies.choose.count || 1} languages</div>;
  }
  
  const formatted = formatLanguageProficiency(languageProficiencies);
  return <div>{formatted.display || 'Unknown'}</div>;
};

export default RaceStep;