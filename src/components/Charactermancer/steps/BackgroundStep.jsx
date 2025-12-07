import React, { useState, useEffect } from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import { loadAllBackgrounds } from '../../../utils/backgroundDataLoader';
import { renderEntry, createRenderContext } from '../../../utils/5etoolsRenderer';
import { formatProficiencyObject, formatLanguageProficiency, formatEquipmentArray } from '../../../utils/5etoolsTransformers';
import { extractBackgroundChoices, backgroundHasChoices } from '../../../utils/backgroundChoiceParser';
import { updateBackgroundChoicesWithRaceInfo } from '../../../utils/charactermancerUtils';
import SelectionCard from '../shared/SelectionCard';
import ValidationWarning from '../shared/ValidationWarning';
import FilterButton from '../shared/FilterButton';
import SourcebookFilter from '../shared/SourcebookFilter';
import ChoiceDialog from '../../shared/ChoiceDialog';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import './StepStyles.css';

/**
 * BackgroundStep.jsx
 * 
 * Step 4: Background Selection
 * Full implementation with compendium integration and optional personality traits
 */

function BackgroundStep({ validationWarning }) {
  const { state, actions } = useCharactermancer();
  
  // Local state
  const [backgrounds, setBackgrounds] = useState([]);
  const [filteredBackgrounds, setFilteredBackgrounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSource, setSelectedSource] = useState('all');
  const [selectedBackground, setSelectedBackground] = useState(null);
  const [expandedBackground, setExpandedBackground] = useState(null);
  const [availableSources, setAvailableSources] = useState([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showChoiceDialog, setShowChoiceDialog] = useState(false);
  const [currentBackgroundChoices, setCurrentBackgroundChoices] = useState([]);
  const [pendingBackground, setPendingBackground] = useState(null);
  const [compendiumItem, setCompendiumItem] = useState(null);
  const [compendiumCategory, setCompendiumCategory] = useState(null);
  const [showPersonalitySelection, setShowPersonalitySelection] = useState(false);
  const [personalityTraits, setPersonalityTraits] = useState({
    personalityTrait: '',
    ideal: '',
    bond: '',
    flaw: '',
    specialty: ''
  });
  const [rolledCharacteristics, setRolledCharacteristics] = useState({});

  // Load all backgrounds on mount
  useEffect(() => {
    const loadBackgrounds = async () => {
      setLoading(true);
      try {
        const allBackgrounds = await loadAllBackgrounds();
        setBackgrounds(allBackgrounds);
        setFilteredBackgrounds(allBackgrounds);
        
        // Extract unique sources
        const sources = [...new Set(allBackgrounds.map(b => b.source))].sort();
        setAvailableSources(sources);
        
        // Restore selection if exists
        if (state.step4_background.background) {
          setSelectedBackground(state.step4_background.background);
          if (state.step4_background.personalityTraits) {
            setPersonalityTraits(state.step4_background.personalityTraits);
          }
        }
      } catch (error) {
        console.error('Failed to load backgrounds:', error);
      } finally {
        setLoading(false);
      }
    };

    loadBackgrounds();
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = backgrounds;
    
    // Apply sourcebook filter from context (if enabled)
    if (state.sourcebookFilters?.backgrounds) {
      const enabledSources = state.sourcebookFilters.backgrounds;
      if (enabledSources.length > 0) {
        filtered = filtered.filter(bg => enabledSources.includes(bg.source));
      }
    }
    
    // Apply search
    if (searchTerm.trim()) {
      filtered = filtered.filter(bg =>
        bg.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply source filter
    if (selectedSource !== 'all') {
      filtered = filtered.filter(bg => bg.source === selectedSource);
    }
    
    setFilteredBackgrounds(filtered);
  }, [searchTerm, selectedSource, backgrounds, state.sourcebookFilters]);

  // Handle background selection
  const handleSelectBackground = (background) => {
    // Check if background has choices that need to be made
    if (backgroundHasChoices(background)) {
      const choices = extractBackgroundChoices(background);
      
      // Filter out duplicate languages/tools from race
      const filteredChoices = updateBackgroundChoicesWithRaceInfo(choices, state);
      
      setPendingBackground(background);
      setCurrentBackgroundChoices(filteredChoices);
      setShowChoiceDialog(true);
    } else {
      // No choices needed, check if personality traits need to be selected
      const hasPersonalityTraits = background.personalityTrait || background.ideal || background.bond || background.flaw || background.specialty;
      
      if (hasPersonalityTraits) {
        setPendingBackground(background);
        setShowPersonalitySelection(true);
        rollCharacteristics(background);
      } else {
        // No choices needed, apply immediately
        setSelectedBackground(background);
        actions.updateStepData('step4_background', {
          background: background,
          choices: {},
          personalityTraits: {}
        });
      }
    }
  };

  // Handle choice dialog confirmation
  const handleChoiceConfirm = (choices) => {
    if (!pendingBackground) return;
    
    // Check if personality traits need to be selected after background choices
    const hasPersonalityTraits = pendingBackground.personalityTrait || pendingBackground.ideal || pendingBackground.bond || pendingBackground.flaw || pendingBackground.specialty;
    
    if (hasPersonalityTraits) {
      setShowChoiceDialog(false);
      setShowPersonalitySelection(true);
      rollCharacteristics(pendingBackground);
    } else {
      setSelectedBackground(pendingBackground);
      actions.updateStepData('step4_background', {
        background: pendingBackground,
        choices: choices,
        personalityTraits: {}
      });
      
      setShowChoiceDialog(false);
      setPendingBackground(null);
      setCurrentBackgroundChoices([]);
    }
  };

  // Handle choice dialog cancellation
  const handleChoiceCancel = () => {
    setShowChoiceDialog(false);
    setPendingBackground(null);
    setCurrentBackgroundChoices([]);
  };

  // Roll characteristics for personality selection
  const rollCharacteristics = (background) => {
    const rolled = {};
    
    const rollForCharacteristic = (options, characteristicName) => {
      if (!options || !Array.isArray(options)) return null;
      
      const roll = Math.floor(Math.random() * options.length) + 1;
      const selectedOption = options[roll - 1];
      
      return {
        roll,
        total: options.length,
        selected: selectedOption,
        options: options
      };
    };
    
    if (background.personalityTrait) {
      rolled.personalityTrait = rollForCharacteristic(background.personalityTrait, 'personalityTrait');
    }
    
    if (background.ideal) {
      rolled.ideal = rollForCharacteristic(background.ideal, 'ideal');
    }
    
    if (background.bond) {
      rolled.bond = rollForCharacteristic(background.bond, 'bond');
    }
    
    if (background.flaw) {
      rolled.flaw = rollForCharacteristic(background.flaw, 'flaw');
    }
    
    if (background.specialty) {
      rolled.specialty = rollForCharacteristic(background.specialty, 'specialty');
    }
    
    setRolledCharacteristics(rolled);
  };

  // Handle personality trait selection
  const handlePersonalityTraitChange = (characteristic, value) => {
    setPersonalityTraits(prev => ({
      ...prev,
      [characteristic]: value
    }));
  };

  // Handle characteristic option click (from rolled results)
  const handleCharacteristicOptionClick = (characteristic, option) => {
    setPersonalityTraits(prev => ({
      ...prev,
      [characteristic]: typeof option === 'string' ? option : (option.text || option)
    }));
  };

  // Confirm personality selection
  const handleConfirmPersonality = () => {
    if (!pendingBackground) return;
    
    setSelectedBackground(pendingBackground);
    actions.updateStepData('step4_background', {
      background: pendingBackground,
      choices: state.step4_background.choices || {},
      personalityTraits: personalityTraits
    });
    
    setShowPersonalitySelection(false);
    setPendingBackground(null);
    setRolledCharacteristics({});
  };

  // Cancel personality selection
  const handleCancelPersonality = () => {
    setShowPersonalitySelection(false);
    setPendingBackground(null);
    setRolledCharacteristics({});
    setPersonalityTraits({
      personalityTrait: '',
      ideal: '',
      bond: '',
      flaw: '',
      specialty: ''
    });
  };

  // Handle expand for details
  const handleExpandBackground = (background) => {
    setExpandedBackground(background);
  };

  // Close detail panel
  const handleCloseDetails = () => {
    setExpandedBackground(null);
  };

  // Select from detail panel
  const handleSelectFromDetails = () => {
    if (expandedBackground) {
      handleSelectBackground(expandedBackground);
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
    }
  });

  if (loading) {
    return (
      <div className="step-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading backgrounds from compendium...</p>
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
      <h2 className="section-title">Define Your Past</h2>
      <p className="flavor-text">
        Your background reveals where you came from, how you became an adventurer,
        and your place in the world.
      </p>

      {/* Search and Filter Controls */}
      {!showPersonalitySelection && (
        <div className="selection-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search backgrounds..."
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
      )}

      {/* Sourcebook Filter Modal */}
      <SourcebookFilter
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
      />

      {/* Results count */}
      {!showPersonalitySelection && (
        <div className="results-info">
          Showing {filteredBackgrounds.length} of {backgrounds.length} backgrounds
        </div>
      )}

      {/* Background Grid */}
      {!showPersonalitySelection && (
        <div className="selection-grid">
          {filteredBackgrounds.map((background, index) => (
            <SelectionCard
              key={`${background.name}-${background.source}-${index}`}
              item={background}
              category="backgrounds"
              isSelected={selectedBackground?.name === background.name && selectedBackground?.source === background.source}
              onSelect={handleSelectBackground}
              onExpand={handleExpandBackground}
            />
          ))}
        </div>
      )}

      {!showPersonalitySelection && filteredBackgrounds.length === 0 && (
        <div className="no-results">
          <p>No backgrounds found matching your filters.</p>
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
      {!showPersonalitySelection && expandedBackground && (
        <div className="detail-panel-overlay" onClick={handleCloseDetails}>
          <div className="detail-panel" onClick={(e) => e.stopPropagation()}>
            <button className="close-button" onClick={handleCloseDetails}>✕</button>
            
            <div className="detail-content">
              <h2 className="detail-title">{expandedBackground.name}</h2>
              <div className="detail-source">{expandedBackground.source}</div>

              {/* Skill Proficiencies */}
              {expandedBackground.skillProficiencies && (
                <div className="detail-section">
                  <h3>Skill Proficiencies</h3>
                  <div className="proficiency-list">
                    {renderSkillProficiencies(expandedBackground.skillProficiencies)}
                  </div>
                </div>
              )}

              {/* Tool Proficiencies */}
              {expandedBackground.toolProficiencies && (
                <div className="detail-section">
                  <h3>Tool Proficiencies</h3>
                  <div className="proficiency-list">
                    {renderToolProficiencies(expandedBackground.toolProficiencies)}
                  </div>
                </div>
              )}

              {/* Language Proficiencies */}
              {expandedBackground.languageProficiencies && (
                <div className="detail-section">
                  <h3>Languages</h3>
                  <div className="proficiency-list">
                    {renderLanguageProficiencies(expandedBackground.languageProficiencies)}
                  </div>
                </div>
              )}

              {/* Starting Equipment */}
              {expandedBackground.startingEquipment && (
                <div className="detail-section">
                  <h3>Starting Equipment</h3>
                  <div className="rendered-content">
                    {renderStartingEquipment(expandedBackground.startingEquipment)}
                  </div>
                </div>
              )}

              {/* Feature */}
              {expandedBackground.entries && (
                <div className="detail-section">
                  <h3>Background Feature</h3>
                  <div className="rendered-content">
                    {renderBackgroundFeature(expandedBackground.entries, renderContext)}
                  </div>
                </div>
              )}

              {/* Description */}
              {expandedBackground.entries && (
                <div className="detail-section">
                  <h3>Description</h3>
                  <div className="rendered-content">
                    {renderEntry(expandedBackground.entries, renderContext)}
                  </div>
                </div>
              )}

              {/* Suggested Characteristics */}
              {(expandedBackground.personalityTrait || 
                expandedBackground.ideal || 
                expandedBackground.bond || 
                expandedBackground.flaw) && (
                <div className="detail-section">
                  <h3>Suggested Characteristics</h3>
                  <div className="characteristics-list">
                    {renderCharacteristics(expandedBackground)}
                  </div>
                </div>
              )}

              {/* Select Button */}
              <div className="detail-actions">
                <button 
                  className="select-this-button"
                  onClick={handleSelectFromDetails}
                >
                  Select {expandedBackground.name}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Validation message */}
      {!selectedBackground && !showPersonalitySelection && (
        <div className="help-text" style={{ marginTop: '20px', textAlign: 'center' }}>
          Please select a background to continue
        </div>
      )}

      {/* Choice Dialog */}
      <ChoiceDialog
        isOpen={showChoiceDialog}
        onClose={handleChoiceCancel}
        onConfirm={handleChoiceConfirm}
        choices={currentBackgroundChoices}
        source={pendingBackground ? `${pendingBackground.name} (${pendingBackground.source})` : ''}
        description={pendingBackground ? `Make your selections for ${pendingBackground.name}` : ''}
      />

      {/* Personality Selection UI */}
      {showPersonalitySelection && pendingBackground && (
        <div className="personality-selection-container">
          <h3 className="personality-selection-title">
            Define Your Character's Personality
          </h3>
          
          <p className="personality-selection-info">
            Choose your character's personality traits for {pendingBackground.name}.
            You can roll the dice to get suggestions, click on any option to select it, or write your own custom trait.
          </p>

          <div className="personality-selection-grid">
            {rolledCharacteristics.personalityTrait && (
              <div className="personality-characteristic">
                <h4 className="characteristic-title">Personality Trait</h4>
                <div className="characteristic-options">
                  <div className="dice-roll-info">
                    <span className="dice-result">
                      Rolled {rolledCharacteristics.personalityTrait.roll} of {rolledCharacteristics.personalityTrait.total}
                    </span>
                    <button
                      className="reroll-button"
                      onClick={() => {
                        const roll = Math.floor(Math.random() * rolledCharacteristics.personalityTrait.options.length) + 1;
                        setRolledCharacteristics(prev => ({
                          ...prev,
                          personalityTrait: {
                            ...prev.personalityTrait,
                            roll,
                            selected: prev.personalityTrait.options[roll - 1]
                          }
                        }));
                      }}
                    >
                      🎲 Reroll
                    </button>
                  </div>
                  <div className="characteristic-list">
                    {rolledCharacteristics.personalityTrait.options.map((option, idx) => (
                      <div
                        key={idx}
                        className={`characteristic-option ${idx + 1 === rolledCharacteristics.personalityTrait.roll ? 'highlighted' : ''} ${personalityTraits.personalityTrait === (typeof option === 'string' ? option : option.text || option) ? 'selected' : ''}`}
                        onClick={() => handleCharacteristicOptionClick('personalityTrait', option)}
                      >
                        {typeof option === 'string' ? option : renderEntry(option)}
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    className="custom-input"
                    placeholder="Or write your own personality trait..."
                    value={personalityTraits.personalityTrait}
                    onChange={(e) => handlePersonalityTraitChange('personalityTrait', e.target.value)}
                  />
                </div>
              </div>
            )}

            {rolledCharacteristics.ideal && (
              <div className="personality-characteristic">
                <h4 className="characteristic-title">Ideal</h4>
                <div className="characteristic-options">
                  <div className="dice-roll-info">
                    <span className="dice-result">
                      Rolled {rolledCharacteristics.ideal.roll} of {rolledCharacteristics.ideal.total}
                    </span>
                    <button
                      className="reroll-button"
                      onClick={() => {
                        const roll = Math.floor(Math.random() * rolledCharacteristics.ideal.options.length) + 1;
                        setRolledCharacteristics(prev => ({
                          ...prev,
                          ideal: {
                            ...prev.ideal,
                            roll,
                            selected: prev.ideal.options[roll - 1]
                          }
                        }));
                      }}
                    >
                      🎲 Reroll
                    </button>
                  </div>
                  <div className="characteristic-list">
                    {rolledCharacteristics.ideal.options.map((option, idx) => (
                      <div
                        key={idx}
                        className={`characteristic-option ${idx + 1 === rolledCharacteristics.ideal.roll ? 'highlighted' : ''} ${personalityTraits.ideal === (typeof option === 'string' ? option : option.text || option) ? 'selected' : ''}`}
                        onClick={() => handleCharacteristicOptionClick('ideal', option)}
                      >
                        {typeof option === 'string' ? option : renderEntry(option)}
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    className="custom-input"
                    placeholder="Or write your own ideal..."
                    value={personalityTraits.ideal}
                    onChange={(e) => handlePersonalityTraitChange('ideal', e.target.value)}
                  />
                </div>
              </div>
            )}

            {rolledCharacteristics.bond && (
              <div className="personality-characteristic">
                <h4 className="characteristic-title">Bond</h4>
                <div className="characteristic-options">
                  <div className="dice-roll-info">
                    <span className="dice-result">
                      Rolled {rolledCharacteristics.bond.roll} of {rolledCharacteristics.bond.total}
                    </span>
                    <button
                      className="reroll-button"
                      onClick={() => {
                        const roll = Math.floor(Math.random() * rolledCharacteristics.bond.options.length) + 1;
                        setRolledCharacteristics(prev => ({
                          ...prev,
                          bond: {
                            ...prev.bond,
                            roll,
                            selected: prev.bond.options[roll - 1]
                          }
                        }));
                      }}
                    >
                      🎲 Reroll
                    </button>
                  </div>
                  <div className="characteristic-list">
                    {rolledCharacteristics.bond.options.map((option, idx) => (
                      <div
                        key={idx}
                        className={`characteristic-option ${idx + 1 === rolledCharacteristics.bond.roll ? 'highlighted' : ''} ${personalityTraits.bond === (typeof option === 'string' ? option : option.text || option) ? 'selected' : ''}`}
                        onClick={() => handleCharacteristicOptionClick('bond', option)}
                      >
                        {typeof option === 'string' ? option : renderEntry(option)}
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    className="custom-input"
                    placeholder="Or write your own bond..."
                    value={personalityTraits.bond}
                    onChange={(e) => handlePersonalityTraitChange('bond', e.target.value)}
                  />
                </div>
              </div>
            )}

            {rolledCharacteristics.flaw && (
              <div className="personality-characteristic">
                <h4 className="characteristic-title">Flaw</h4>
                <div className="characteristic-options">
                  <div className="dice-roll-info">
                    <span className="dice-result">
                      Rolled {rolledCharacteristics.flaw.roll} of {rolledCharacteristics.flaw.total}
                    </span>
                    <button
                      className="reroll-button"
                      onClick={() => {
                        const roll = Math.floor(Math.random() * rolledCharacteristics.flaw.options.length) + 1;
                        setRolledCharacteristics(prev => ({
                          ...prev,
                          flaw: {
                            ...prev.flaw,
                            roll,
                            selected: prev.flaw.options[roll - 1]
                          }
                        }));
                      }}
                    >
                      🎲 Reroll
                    </button>
                  </div>
                  <div className="characteristic-list">
                    {rolledCharacteristics.flaw.options.map((option, idx) => (
                      <div
                        key={idx}
                        className={`characteristic-option ${idx + 1 === rolledCharacteristics.flaw.roll ? 'highlighted' : ''} ${personalityTraits.flaw === (typeof option === 'string' ? option : option.text || option) ? 'selected' : ''}`}
                        onClick={() => handleCharacteristicOptionClick('flaw', option)}
                      >
                        {typeof option === 'string' ? option : renderEntry(option)}
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    className="custom-input"
                    placeholder="Or write your own flaw..."
                    value={personalityTraits.flaw}
                    onChange={(e) => handlePersonalityTraitChange('flaw', e.target.value)}
                  />
                </div>
              </div>
            )}

            {rolledCharacteristics.specialty && (
              <div className="personality-characteristic">
                <h4 className="characteristic-title">Specialty</h4>
                <div className="characteristic-options">
                  <div className="dice-roll-info">
                    <span className="dice-result">
                      Rolled {rolledCharacteristics.specialty.roll} of {rolledCharacteristics.specialty.total}
                    </span>
                    <button
                      className="reroll-button"
                      onClick={() => {
                        const roll = Math.floor(Math.random() * rolledCharacteristics.specialty.options.length) + 1;
                        setRolledCharacteristics(prev => ({
                          ...prev,
                          specialty: {
                            ...prev.specialty,
                            roll,
                            selected: prev.specialty.options[roll - 1]
                          }
                        }));
                      }}
                    >
                      🎲 Reroll
                    </button>
                  </div>
                  <div className="characteristic-list">
                    {rolledCharacteristics.specialty.options.map((option, idx) => (
                      <div
                        key={idx}
                        className={`characteristic-option ${idx + 1 === rolledCharacteristics.specialty.roll ? 'highlighted' : ''} ${personalityTraits.specialty === (typeof option === 'string' ? option : option.text || option) ? 'selected' : ''}`}
                        onClick={() => handleCharacteristicOptionClick('specialty', option)}
                      >
                        {typeof option === 'string' ? option : renderEntry(option)}
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    className="custom-input"
                    placeholder="Or write your own specialty..."
                    value={personalityTraits.specialty}
                    onChange={(e) => handlePersonalityTraitChange('specialty', e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="personality-selection-actions">
            <button
              onClick={handleCancelPersonality}
              className="cancel-button"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmPersonality}
              className="confirm-button"
            >
              Confirm Personality
            </button>
          </div>
        </div>
      )}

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

const renderSkillProficiencies = (skillProfs) => {
  if (!skillProfs) return null;
  
  if (Array.isArray(skillProfs)) {
    return (
      <div>
        {skillProfs.map((skill, idx) => {
          if (typeof skill === 'string') {
            return <div key={idx} className="prof-item">{skill}</div>;
          }
          if (skill.choose) {
            return (
              <div key={idx} className="prof-item">
                Choose {skill.choose.count || 2} from: {skill.choose.from?.join(', ') || 'any'}
              </div>
            );
          }
          const formatted = formatProficiencyObject(skill);
          return <div key={idx} className="prof-item">{skill.name || formatted.display.join(', ') || 'Unknown'}</div>;
        })}
      </div>
    );
  }
  
  if (skillProfs.choose) {
    return (
      <div className="prof-item">
        Choose {skillProfs.choose.count || 2} from: {skillProfs.choose.from?.join(', ') || 'any'}
      </div>
    );
  }
  
  const formatted = formatProficiencyObject(skillProfs);
  return <div className="prof-item">{formatted.display.join(', ') || 'Unknown'}</div>;
};

const renderToolProficiencies = (toolProfs) => {
  if (!toolProfs) return null;
  
  if (Array.isArray(toolProfs)) {
    return (
      <div>
        {toolProfs.map((tool, idx) => {
          if (typeof tool === 'string') {
            return <div key={idx} className="prof-item">{tool}</div>;
          }
          if (tool.choose) {
            return (
              <div key={idx} className="prof-item">
                Choose {tool.choose.count || 1} from: {tool.choose.from?.join(', ') || 'any'}
              </div>
            );
          }
          const formatted = formatProficiencyObject(tool);
          return <div key={idx} className="prof-item">{tool.name || formatted.display.join(', ') || 'Unknown'}</div>;
        })}
      </div>
    );
  }
  
  if (toolProfs.choose) {
    return (
      <div className="prof-item">
        Choose {toolProfs.choose.count || 1} from: {toolProfs.choose.from?.join(', ') || 'any'}
      </div>
    );
  }
  
  const formatted = formatProficiencyObject(toolProfs);
  return <div className="prof-item">{formatted.display.join(', ') || 'Unknown'}</div>;
};

const renderLanguageProficiencies = (langProfs) => {
  if (!langProfs) return null;
  
  if (Array.isArray(langProfs)) {
    return (
      <div>
        {langProfs.map((lang, idx) => {
          if (typeof lang === 'string') {
            return <div key={idx} className="prof-item">{lang}</div>;
          }
          if (lang.choose) {
            return (
              <div key={idx} className="prof-item">
                Choose {lang.choose.count || 2} from: {lang.choose.from?.join(', ') || 'any'}
              </div>
            );
          }
          const formatted = formatLanguageProficiency(lang);
          return <div key={idx} className="prof-item">{lang.name || formatted.display || 'Unknown'}</div>;
        })}
      </div>
    );
  }
  
  if (langProfs.choose) {
    return (
      <div className="prof-item">
        Choose {langProfs.choose.count || 2} languages
      </div>
    );
  }
  
  const formatted = formatLanguageProficiency(langProfs);
  return <div className="prof-item">{formatted.display || 'Unknown'}</div>;
};

const renderStartingEquipment = (equipment) => {
  if (!equipment) return null;

  const renderEquipmentSet = (equipSet) => {
    if (!equipSet || typeof equipSet !== 'object') {
      return typeof equipSet === 'string' ? equipSet : 'Unknown';
    }

    // Check for choice packs like {a: [...], b: [...]}
    const choiceKeys = Object.keys(equipSet).filter(k => /^[a-dA-D]$/.test(k));
    if (choiceKeys.length > 0) {
      return (
        <div>
          Choose one:
          {choiceKeys.map(key => (
            <div key={key}>
              <strong>{key.toUpperCase()}:</strong>{' '}
              {formatEquipmentArray(equipSet[key]).display.join(', ')}
            </div>
          ))}
        </div>
      );
    }

    // Single equipment list
    return formatEquipmentArray(Array.isArray(equipSet) ? equipSet : [equipSet]).display.join(', ');
  };

  if (Array.isArray(equipment)) {
    return (
      <ul>
        {equipment.map((equipSet, idx) => (
          <li key={idx}>{renderEquipmentSet(equipSet)}</li>
        ))}
      </ul>
    );
  }

  return renderEquipmentSet(equipment);
};

const renderBackgroundFeature = (entries, context) => {
  if (!entries) return null;
  
  // Try to find the feature entry by common names
  const featureNames = ['feature', 'specialty', 'military rank', 'position of privilege', 'criminal contact', 'folk hero', 'noble', 'outlander', 'sage', 'sailor', 'soldier', 'urchin'];
  
  if (Array.isArray(entries)) {
    const featureEntry = entries.find(e =>
      typeof e === 'object' &&
      e.type === 'entries' &&
      featureNames.some(name => e.name?.toLowerCase().includes(name))
    );
    
    if (featureEntry) {
      return (
        <div>
          <h4>{featureEntry.name}</h4>
          <div>{renderEntry(featureEntry.entries, context)}</div>
        </div>
      );
    }
  }
  
  return <p>See full description below for background feature details.</p>;
};

const renderCharacteristics = (background) => {
  const characteristics = [];
  
  if (background.personalityTrait) {
    characteristics.push(
      <div key="personality" className="characteristic-section">
        <h4>Personality Traits</h4>
        {renderCharacteristicOptions(background.personalityTrait)}
      </div>
    );
  }
  
  if (background.ideal) {
    characteristics.push(
      <div key="ideal" className="characteristic-section">
        <h4>Ideals</h4>
        {renderCharacteristicOptions(background.ideal)}
      </div>
    );
  }
  
  if (background.bond) {
    characteristics.push(
      <div key="bond" className="characteristic-section">
        <h4>Bonds</h4>
        {renderCharacteristicOptions(background.bond)}
      </div>
    );
  }
  
  if (background.flaw) {
    characteristics.push(
      <div key="flaw" className="characteristic-section">
        <h4>Flaws</h4>
        {renderCharacteristicOptions(background.flaw)}
      </div>
    );
  }
  
  return characteristics.length > 0 ? characteristics : <p>No suggested characteristics available.</p>;
};

const renderCharacteristicOptions = (options) => {
  if (!options) return null;
  
  if (Array.isArray(options)) {
    return (
      <ul className="characteristic-options">
        {options.map((option, idx) => (
          <li key={idx}>
            {typeof option === 'string' ? option : renderEntry(option)}
          </li>
        ))}
      </ul>
    );
  }
  
  return <div>{renderEntry(options)}</div>;
};

export default BackgroundStep;