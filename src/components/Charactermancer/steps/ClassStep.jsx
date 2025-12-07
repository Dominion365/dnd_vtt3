import React, { useState, useEffect } from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import { loadAllClasses } from '../../../utils/classDataLoader';
import { renderEntry, createRenderContext } from '../../../utils/5etoolsRenderer';
import { formatProficiencyObject, formatEquipmentArray, expandArmorTypeCode, parseSourceReference, capitalizeFirst } from '../../../utils/5etoolsTransformers';
import classChoiceParser from '../../../utils/classChoiceParser';

// Create local variables to maintain existing function calls
const { extractClassChoices, classHasChoices, parseEquipmentTypeChoice } = classChoiceParser;
import SelectionCard from '../shared/SelectionCard';
import ValidationWarning from '../shared/ValidationWarning';
import FilterButton from '../shared/FilterButton';
import SourcebookFilter from '../shared/SourcebookFilter';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import './StepStyles.css';

/**
 * ClassStep.jsx
 * 
 * Step 5: Class Selection
 * Full implementation with compendium integration and skill selection
 */

function ClassStep({ validationWarning }) {
  const { state, actions } = useCharactermancer();
  
  // Local state
 const [classes, setClasses] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSource, setSelectedSource] = useState('all');
  const [selectedClass, setSelectedClass] = useState(null);
  const [expandedClass, setExpandedClass] = useState(null);
  const [availableSources, setAvailableSources] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [showSkillSelection, setShowSkillSelection] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState({});
  const [showEquipmentSelection, setShowEquipmentSelection] = useState(false);
  const [showLineageSelection, setShowLineageSelection] = useState(false);
 const [selectedLineage, setSelectedLineage] = useState(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [subEquipmentChoices, setSubEquipmentChoices] = useState({});
  const [showSubEquipmentSelection, setShowSubEquipmentSelection] = useState(false);
  const [currentSubChoice, setCurrentSubChoice] = useState(null);
  const [compendiumItem, setCompendiumItem] = useState(null);
  const [compendiumCategory, setCompendiumCategory] = useState(null);

  // Load all classes on mount
  useEffect(() => {
    const loadClasses = async () => {
      setLoading(true);
      try {
        const allClasses = await loadAllClasses();
        setClasses(allClasses);
        setFilteredClasses(allClasses);
        
        // Extract unique sources
        const sources = [...new Set(allClasses.map(c => c.source))].sort();
        setAvailableSources(sources);
        
        // Restore selection if exists
        if (state.step5_class.characterClass) {
          setSelectedClass(state.step5_class.characterClass);
          setSelectedSkills(state.step5_class.skills || []);
        }
      } catch (error) {
        console.error('Failed to load classes:', error);
      } finally {
        setLoading(false);
      }
    };

    loadClasses();
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = classes;
    
    // Apply sourcebook filter from context (if enabled)
    if (state.sourcebookFilters?.classes) {
      const enabledSources = state.sourcebookFilters.classes;
      if (enabledSources.length > 0) {
        filtered = filtered.filter(cls => enabledSources.includes(cls.source));
      }
    }
    
    // Apply search
    if (searchTerm.trim()) {
      filtered = filtered.filter(cls =>
        cls.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply source filter
    if (selectedSource !== 'all') {
      filtered = filtered.filter(cls => cls.source === selectedSource);
    }
    
    setFilteredClasses(filtered);
  }, [searchTerm, selectedSource, classes, state.sourcebookFilters]);

  // Handle class selection
  const handleSelectClass = (classData) => {
    setSelectedClass(classData);
    setSelectedSkills([]);
    setSelectedEquipment({});
    
    // Check if class requires lineage/subclass selection
    const lineageCount = getLineageChoiceCount(classData);
    const skillCount = getSkillChoiceCount(classData);
    const equipmentChoices = getEquipmentChoiceCount(classData);
    
    if (lineageCount > 0) {
      setShowLineageSelection(true);
    } else if (skillCount > 0) {
      setShowSkillSelection(true);
    } else if (equipmentChoices > 0) {
      setShowEquipmentSelection(true);
    } else {
      // No lineage, skills, or equipment to choose, save immediately
      actions.updateStepData('step5_class', {
        characterClass: classData,
        skills: [],
        equipment: {},
        features: [],
        choices: {},
        spellcasting: null
      });
    }
  };

  // Handle expand for details
  const handleExpandClass = (classData) => {
    setExpandedClass(classData);
  };

  // Close detail panel
  const handleCloseDetails = () => {
    setExpandedClass(null);
  };

  // Select from detail panel
  const handleSelectFromDetails = () => {
    if (expandedClass) {
      handleSelectClass(expandedClass);
      handleCloseDetails();
    }
  };

  // Handle skill selection
  const handleSkillToggle = (skill) => {
    const skillCount = getSkillChoiceCount(selectedClass);
    
    if (selectedSkills.includes(skill)) {
      // Remove skill
      const newSkills = selectedSkills.filter(s => s !== skill);
      setSelectedSkills(newSkills);
    } else {
      // Add skill if under limit
      if (selectedSkills.length < skillCount) {
        const newSkills = [...selectedSkills, skill];
        setSelectedSkills(newSkills);
      }
    }
  };

  // Handle lineage selection
  const handleLineageToggle = (lineage) => {
    if (selectedLineage === lineage) {
      setSelectedLineage(null);
    } else {
      setSelectedLineage(lineage);
    }
  };

  // Confirm lineage selection
  const handleConfirmLineage = () => {
    if (selectedLineage) {
      // Check if skill choices are needed after lineage
      const skillCount = getSkillChoiceCount(selectedClass);
      
      if (skillCount > 0) {
        setShowLineageSelection(false);
        setShowSkillSelection(true);
      } else {
        // Store lineage choice and proceed to ability score selection
        actions.updateStepData('step5_class', {
          characterClass: selectedClass,
          lineage: selectedLineage,
          skills: [],
          equipment: {},
          features: [],
          choices: {},
          spellcasting: null
        });
        setShowLineageSelection(false);
      }
    }
  };

  // Cancel lineage selection
  const handleCancelLineage = () => {
    setSelectedClass(null);
    setSelectedLineage(null);
    setSelectedSkills([]);
    setSelectedEquipment({});
    setShowLineageSelection(false);
    setShowSkillSelection(false);
    setShowEquipmentSelection(false);
  };

  // Confirm skill selection
  const handleConfirmSkills = () => {
    if (isSkillSelectionValid()) {
      // Check if equipment choices are needed after skills
      const equipmentChoices = getEquipmentChoiceCount(selectedClass);
      
      if (equipmentChoices > 0) {
        setShowSkillSelection(false);
        setShowEquipmentSelection(true);
      } else {
        actions.updateStepData('step5_class', {
          characterClass: selectedClass,
          lineage: selectedLineage,
          skills: selectedSkills,
          equipment: {},
          features: [],
          choices: {},
          spellcasting: null
        });
        setShowSkillSelection(false);
      }
    }
  };

  // Cancel skill selection
  const handleCancelSkills = () => {
    setSelectedClass(null);
    setSelectedLineage(null);
    setSelectedSkills([]);
    setSelectedEquipment({});
    setShowLineageSelection(false);
    setShowSkillSelection(false);
    setShowEquipmentSelection(false);
  };

  // Check if skill selection is valid
  const isSkillSelectionValid = () => {
    if (!selectedClass) return false;
    const required = getSkillChoiceCount(selectedClass);
    return selectedSkills.length === required;
  };

  // Handle equipment selection
  const handleEquipmentChoice = (choiceIndex, optionKey) => {
    setSelectedEquipment(prev => ({
      ...prev,
      [choiceIndex]: optionKey
    }));
    
    // Check if the selected option contains equipmentType objects that need sub-choices
    const choices = extractClassChoices(selectedClass);
    const equipmentChoices = choices.filter(choice => choice.type === 'equipment');
    if (equipmentChoices[choiceIndex]) {
      const selectedOption = equipmentChoices[choiceIndex].optionDetails.find(opt => opt.id === optionKey);
      if (selectedOption && selectedOption.items) {
        // Check if any item in the selected option has an equipmentType
        const equipmentTypeItems = selectedOption.items.filter(item =>
          typeof item === 'object' && item !== null && item.equipmentType
        );
        
        if (equipmentTypeItems.length > 0) {
          // For each equipmentType item, we need to show sub-choices
          // For now, let's handle the first equipmentType item
          const equipmentTypeItem = equipmentTypeItems[0];
          
          // Use the parseEquipmentTypeChoice function to get the sub-choices
          const subChoice = parseEquipmentTypeChoice(equipmentTypeItem);
          
          if (subChoice && subChoice.length > 0) {
            const choice = subChoice[0]; // Get the first choice
            setCurrentSubChoice({
              choiceIndex,
              optionKey,
              equipmentType: equipmentTypeItem.equipmentType,
              options: choice.options,
              label: choice.label
            });
            setShowSubEquipmentSelection(true);
          }
        }
      }
    }
  };

  // Handle sub-equipment selection
  const handleSubEquipmentChoice = (choice) => {
    if (currentSubChoice) {
      // Store the selected sub-equipment choice
      setSubEquipmentChoices(prev => ({
        ...prev,
        [`${currentSubChoice.choiceIndex}-${currentSubChoice.optionKey}`]: choice
      }));
      
      // Close the sub-equipment selection
      setShowSubEquipmentSelection(false);
      setCurrentSubChoice(null);
    }
  };
  
  // Confirm equipment selection
  const handleConfirmEquipment = () => {
    if (isEquipmentSelectionValid()) {
      actions.updateStepData('step5_class', {
        characterClass: selectedClass,
        skills: selectedSkills,
        equipment: selectedEquipment,
        subEquipment: subEquipmentChoices, // Store sub-equipment choices
        features: [],
        choices: {},
        spellcasting: null
      });
      setShowEquipmentSelection(false);
    }
  };

  // Cancel equipment selection
  const handleCancelEquipment = () => {
    setSelectedClass(null);
    setSelectedSkills([]);
    setSelectedEquipment({});
    setShowSkillSelection(false);
    setShowEquipmentSelection(false);
  };

  // Check if equipment selection is valid
  const isEquipmentSelectionValid = () => {
    if (!selectedClass) return false;
    const equipmentChoices = getEquipmentChoices(selectedClass);
    
    for (const choice of equipmentChoices) {
      if (!selectedEquipment[choice.index]) {
        return false;
      }
    }
    
    return true;
  };

  // Check if lineage selection is valid
  const isLineageSelectionValid = () => {
    if (!selectedClass) return false;
    const required = getLineageChoiceCount(selectedClass);
    return required === 0 || (selectedLineage !== null);
  };

  // Show lineage info dialog
  const showLineageInfo = (lineage) => {
    if (!lineage) return;
    
    const renderContext = createRenderContext();
    const content = (
      <div>
        <h3>{lineage.name}</h3>
        {lineage.source && <p><strong>Source:</strong> {lineage.source}</p>}
        {lineage.shortName && <p><strong>Short Name:</strong> {lineage.shortName}</p>}
        {lineage.entries && (
          <div className="rendered-content">
            {renderEntry(lineage.entries, renderContext)}
          </div>
        )}
      </div>
    );
    
    // For now, just log the info since actions.showChoiceDialog doesn't exist
    console.log(`Lineage Info: ${lineage.name}`, lineage);
  };

  // Show equipment info dialog
  const showEquipmentInfo = (item, event) => {
    console.log('showEquipmentInfo called with item:', item); // Debug log
    event.stopPropagation(); // Prevent triggering the equipment selection
    
    // The item might be a string in format "name|source", an object with item property, or a full equipment object
    let itemName = '';
    let itemSource = '';
    
    if (typeof item === 'string') {
      // Parse string format like "greataxe|phb"
      const parts = item.split('|');
      itemName = parts[0] || 'Unknown Item';
      itemSource = parts[1] || 'Unknown Source';
    } else if (typeof item === 'object') {
      // Handle object format - check for different possible properties
      if (item.item) {
        // Handle object with item property like {item: 'handaxe|phb', quantity: 2}
        const itemParts = item.item.split('|');
        itemName = itemParts[0] || 'Unknown Item';
        itemSource = itemParts[1] || 'Unknown Source';
      } else if (item.name) {
        // Handle object with name property
        itemName = item.name;
        itemSource = item.source || 'Unknown Source';
      } else {
        // Try to get name from formatted display
        itemName = formatEquipmentArray([item]).display.join(', ') || 'Unknown Item';
        itemSource = item.source || 'Unknown Source';
      }
    } else {
      itemName = 'Unknown Item';
      itemSource = 'Unknown Source';
    }
    
    const formattedItem = {
      name: itemName.charAt(0).toUpperCase() + itemName.slice(1), // Capitalize first letter
      type: 'equipment',
      source: itemSource,
      entries: [`Starting Equipment: ${itemName}`]
    };
    
    console.log('Setting compendium item:', formattedItem); // Debug log
    setCompendiumItem(formattedItem);
    setCompendiumCategory('items');
  };

  // Show ability scores info
  const showAbilityScoresInfo = () => {
    const currentScores = state.step2_abilityScores.abilityScores;
    // For now, just log the scores since actions.showChoiceDialog doesn't exist
    console.log('Current Ability Scores', currentScores);
  };

  if (loading) {
    return (
      <div className="step-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading classes from compendium...</p>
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
      <p className="flavor-text">
        Your class is your profession, the source of your adventuring abilities,
        and the foundation of your combat prowess.
      </p>

      {/* Search and Filter Controls */}
      {!showSkillSelection && !showEquipmentSelection && (
        <>
          <div className="selection-controls">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search classes..."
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
            Showing {filteredClasses.length} of {classes.length} classes
          </div>

          {/* Lineage Selection UI */}
          {showLineageSelection && selectedClass && (
            <div className="lineage-selection-container">
              <h3 className="lineage-selection-title">
                Choose Lineage for {selectedClass.name}
              </h3>
              
              <p className="lineage-selection-info">
                Select {getLineageChoiceCount(selectedClass)} lineage from the list below:
              </p>
    
              <div className="lineage-selection-grid">
                {selectedClass.subclasses?.filter(subclass => subclass.name && subclass.name !== selectedClass.name).map((lineage, index) => (
                  <div
                    key={index}
                    className={`lineage-option ${selectedLineage === lineage ? 'selected' : ''}`}
                    onClick={() => handleLineageToggle(lineage)}
                  >
                    <div className="lineage-checkbox">
                      {selectedLineage === lineage && '✓'}
                    </div>
                    <div className="lineage-name">{lineage.name}</div>
                  </div>
                ))}
              </div>
    
              <div className="lineage-selection-counter">
                {selectedLineage ? '1' : '0'} / {getLineageChoiceCount(selectedClass)} selected
              </div>
    
              <div className="lineage-selection-actions">
                <button
                  onClick={handleCancelLineage}
                  className="cancel-button"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmLineage}
                  className="confirm-button"
                  disabled={!selectedLineage}
                >
                  Confirm Selection
                </button>
                <button
                  className="info-button"
                  onClick={() => showLineageInfo(selectedLineage)}
                  title="View Lineage Details"
                  disabled={!selectedLineage}
                >
                  ℹ️
                </button>
              </div>
            </div>
          )}
    
          {/* Class Grid */}
          {!showLineageSelection && (
            <div className="selection-grid">
              {filteredClasses.map((classData, index) => (
                <SelectionCard
                  key={`${classData.name}-${classData.source}-${index}`}
                  item={classData}
                  category="classes"
                  isSelected={selectedClass?.name === classData.name && selectedClass?.source === classData.source}
                  onSelect={handleSelectClass}
                  onExpand={handleExpandClass}
                />
              ))}
            </div>
          )}
    
          {/* Skill Selection UI */}

          {filteredClasses.length === 0 && (
            <div className="no-results">
              <p>No classes found matching your filters.</p>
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
        </>
      )}

      {/* Skill Selection UI */}
      {showSkillSelection && selectedClass && (
        <div className="skill-selection-container">
          <h3 className="skill-selection-title">
            Choose Skills for {selectedClass.name}
          </h3>
          
          <p className="skill-selection-info">
            Select {getSkillChoiceCount(selectedClass)} skills from the list below:
          </p>

          <div className="skill-selection-grid">
            {getAvailableSkills(selectedClass).map((skill) => (
              <div
                key={skill}
                className={`skill-option ${selectedSkills.includes(skill) ? 'selected' : ''}`}
                onClick={() => handleSkillToggle(skill)}
              >
                <div className="skill-checkbox">
                  {selectedSkills.includes(skill) && '✓'}
                </div>
                <div className="skill-name">{skill}</div>
              </div>
            ))}
          </div>

          <div className="skill-selection-counter">
            {selectedSkills.length} / {getSkillChoiceCount(selectedClass)} selected
          </div>

          <div className="skill-selection-actions">
            <button
              onClick={handleCancelSkills}
              className="cancel-button"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmSkills}
              className="confirm-button"
              disabled={!isSkillSelectionValid()}
            >
              Confirm Selection
            </button>
            <button
              className="info-button"
              onClick={showAbilityScoresInfo}
              title="View Current Ability Scores"
            >
              ℹ️
            </button>
          </div>
        </div>
      )}

      {/* Equipment Selection UI */}
      {showEquipmentSelection && selectedClass && (
        <div className="equipment-selection-container">
          <h3 className="equipment-selection-title">
            Choose Starting Equipment for {selectedClass.name}
          </h3>
          
          <p className="equipment-selection-info">
            Select one option from each equipment choice below:
          </p>

          <div className="equipment-selection-grid">
            {getEquipmentChoices(selectedClass).map((choiceData) => (
              <div key={choiceData.index} className="equipment-choice-group">
                <h4 className="equipment-choice-title">Choice {choiceData.index + 1}</h4>
                <div className="equipment-options">
                  {choiceData.options.map((optionKey) => {
                    const equipment = choiceData.choice[optionKey];
                    const isSelected = selectedEquipment[choiceData.index] === optionKey;
                    
                    return (
                      <div
                        key={optionKey}
                        className={`equipment-option ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleEquipmentChoice(choiceData.index, optionKey)}
                      >
                        <div className="equipment-checkbox">
                          {isSelected && '✓'}
                        </div>
                        <div className="equipment-items">
                          {Array.isArray(equipment) ? equipment.map((item, idx) => (
                            <div
                              key={idx}
                              className="equipment-item clickable-item"
                              onClick={(e) => showEquipmentInfo(item, e)}
                              title="Click for details"
                            >
                              {formatEquipmentArray([item]).display.join(', ') || 'Unknown'}
                            </div>
                          )) : (
                            <div
                              className="equipment-item clickable-item"
                              onClick={(e) => showEquipmentInfo(equipment, e)}
                              title="Click for details"
                            >
                              {formatEquipmentArray([equipment]).display.join(', ') || 'Unknown'}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="equipment-selection-counter">
            {Object.keys(selectedEquipment).length} / {getEquipmentChoiceCount(selectedClass)} choices made
          </div>

          <div className="equipment-selection-actions">
            <button
              onClick={handleCancelEquipment}
              className="cancel-button"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmEquipment}
              className="confirm-button"
              disabled={!isEquipmentSelectionValid()}
            >
              Confirm Selection
            </button>
          </div>
        </div>
      )}
      
      {/* Sub-Equipment Selection UI */}
      {showSubEquipmentSelection && currentSubChoice && (
        <div className="sub-equipment-selection-container">
          <div className="modal-overlay" onClick={() => setShowSubEquipmentSelection(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h3 className="sub-equipment-selection-title">
                {currentSubChoice.label}
              </h3>
              
              <div className="sub-equipment-options">
                {currentSubChoice.options.map((option, index) => (
                  <div
                    key={index}
                    className="sub-equipment-option"
                    onClick={() => handleSubEquipmentChoice(option)}
                  >
                    <div className="sub-equipment-name">{option}</div>
                  </div>
                ))}
              </div>
              
              <div className="sub-equipment-selection-actions">
                <button
                  onClick={() => setShowSubEquipmentSelection(false)}
                  className="cancel-button"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detail Panel */}
      {expandedClass && (
        <div className="detail-panel-overlay" onClick={handleCloseDetails}>
          <div className="detail-panel" onClick={(e) => e.stopPropagation()}>
            <button className="close-button" onClick={handleCloseDetails}>✕</button>
            
            <div className="detail-content">
              {/* Class Progression Tables */}
              {expandedClass.classTableGroups && expandedClass.classTableGroups.length > 0 && (
                <div className="detail-section">
                  <h3>Class Progression</h3>
                  <div className="progression-tables">
                    {expandedClass.classTableGroups.map((tableGroup, groupIndex) => (
                      <div key={groupIndex} className="table-group">
                        {tableGroup.title && (
                          <h4>{tableGroup.title}</h4>
                        )}
                        <table className="progression-table">
                          <thead>
                            <tr>
                              {tableGroup.colLabels && tableGroup.colLabels.map((label, colIndex) => (
                                <th key={colIndex}>{label}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tableGroup.rows && tableGroup.rows.map((row, rowIndex) => (
                              <tr key={rowIndex}>
                                {row.map((cell, cellIndex) => (
                                  <td key={cellIndex}>{typeof cell === 'string' ? cell : JSON.stringify(cell)}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <h2 className="detail-title">{expandedClass.name}</h2>
              <div className="detail-source">{expandedClass.source}</div>

              {/* Basic Stats */}
              <div className="detail-section">
                <h3>Basic Information</h3>
                <div className="stat-grid">
                  {expandedClass.hd && (
                    <div className="stat-item">
                      <span className="stat-label">Hit Die:</span>
                      <span className="stat-value">d{expandedClass.hd.faces}</span>
                    </div>
                  )}
                  {expandedClass.proficiency && (
                    <div className="stat-item">
                      <span className="stat-label">Saving Throws:</span>
                      <span className="stat-value">{expandedClass.proficiency.join(', ')}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Proficiencies */}
              {expandedClass.startingProficiencies && (
                <div className="detail-section">
                  <h3>Proficiencies</h3>
                  <div className="proficiency-list">
                    {renderProficiencies(expandedClass.startingProficiencies)}
                  </div>
                </div>
              )}

              {/* Class Lore */}
              {expandedClass.fluff?.entries && (
                <div className="detail-section">
                  <h3>Class Lore</h3>
                  <div className="rendered-content">
                    {renderEntry(expandedClass.fluff.entries, createRenderContext())}
                  </div>
                </div>
              )}

              {/* Class Features at Level 1 */}
              {expandedClass.classFeatures && (
                <div className="detail-section">
                  <h3>Level 1 Features</h3>
                  <div className="feature-list">
                    {renderLevel1Features(expandedClass)}
                  </div>
                </div>
              )}

              {/* Spellcasting Info */}
              {expandedClass.spellcastingAbility && (
                <div className="detail-section">
                  <h3>Spellcasting</h3>
                  <p>This class can cast spells using {expandedClass.spellcastingAbility} as their spellcasting ability.</p>
                </div>
              )}
              
              {/* Subclass Preview */}
              {expandedClass.subclassTitle && expandedClass.subclasses && expandedClass.subclasses.length > 0 && (
                <div className="detail-section">
                  <h3>{expandedClass.subclassTitle}</h3>
                  <div className="subclass-list">
                    {expandedClass.subclasses.slice(0, 3).map((subclass, idx) => (
                      <div key={idx} className="subclass-preview">
                        <strong>{subclass.name}</strong> ({subclass.source})
                      </div>
                    ))}
                    {expandedClass.subclasses.length > 3 && (
                      <p>... and more</p>
                    )}
                  </div>
                </div>
              )}
              
              {/* Multiclassing Info */}
              {expandedClass.multiclassing && (
                <div className="detail-section">
                  <h3>Multiclassing</h3>
                  {expandedClass.multiclassing.requirements && (
                    <div>
                      <strong>Requirements:</strong>
                      <ul>
                        {Object.entries(expandedClass.multiclassing.requirements).map(([ability, value]) => (
                          <li key={ability}>{ability.toUpperCase()}: {value}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {expandedClass.multiclassing.proficienciesGained && (
                    <div>
                      <strong>Proficiencies Gained:</strong>
                      {expandedClass.multiclassing.proficienciesGained.armor && (
                        <p>Armor: {expandedClass.multiclassing.proficienciesGained.armor.join(', ')}</p>
                      )}
                      {expandedClass.multiclassing.proficienciesGained.weapons && (
                        <p>Weapons: {expandedClass.multiclassing.proficienciesGained.weapons.join(', ')}</p>
                      )}
                      {expandedClass.multiclassing.proficienciesGained.skills && (
                        <p>Skills: Choose from available options</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Starting Equipment */}
              {expandedClass.startingEquipment && (
                <div className="detail-section">
                  <h3>Starting Equipment</h3>
                  <div className="rendered-content">
                    {renderStartingEquipment(expandedClass.startingEquipment)}
                  </div>
                </div>
              )}

              {/* Select Button */}
              <div className="detail-actions">
                <button 
                  className="select-this-button"
                  onClick={handleSelectFromDetails}
                >
                  Select {expandedClass.name}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Validation message */}
      {!selectedClass && !showSkillSelection && !showEquipmentSelection && !showLineageSelection && (
        <div className="help-text" style={{ marginTop: '20px', textAlign: 'center' }}>
          Please select a class to continue
        </div>
      )}
    </div>
  );
  {/* Compendium Item Window - rendered as part of the component */}
  {compendiumItem && (
    <CompendiumItemWindow
      item={compendiumItem}
      category={compendiumCategory}
      onClose={() => {
        console.log('Closing compendium window'); // Debug log
        setCompendiumItem(null);
        setCompendiumCategory(null);
      }}
    />
  )}
}

// Helper functions

// Helper functions

// Helper functions

const getLineageChoiceCount = (classData) => {
  if (!classData?.subclasses) return 0;
  
  // Filter out the base class name and count remaining subclasses
  const lineages = classData.subclasses.filter(subclass =>
    subclass.name && subclass.name !== classData.name
  );
  
  return lineages.length > 0 ? 1 : 0; // Choose 1 lineage if available
};

const getSkillChoiceCount = (classData) => {
  if (!classData?.startingProficiencies?.skills) return 0;
  
  const skills = classData.startingProficiencies.skills;
  
  if (Array.isArray(skills)) {
    const chooseOption = skills.find(s => s.choose);
    return chooseOption?.choose?.count || 0;
  }
  
  if (skills.choose) {
    return skills.choose.count || 0;
  }
  
  return 0;
};

const getEquipmentChoiceCount = (classData) => {
  const choices = extractClassChoices(classData);
  const equipmentChoices = choices.filter(choice => choice.type === 'equipment');
  return equipmentChoices.length;
};

const getEquipmentChoices = (classData) => {
  const choices = extractClassChoices(classData);
  const equipmentChoices = choices.filter(choice => choice.type === 'equipment');
  
  return equipmentChoices.map((choice, index) => ({
    index,
    choice: choice.optionDetails ? choice.optionDetails.reduce((acc, opt) => {
      acc[opt.id] = opt.items || [];
      return acc;
    }, {}) : {},
    options: choice.optionDetails ? choice.optionDetails.map(opt => opt.id) : []
  }));
};

const getAvailableSkills = (classData) => {
  if (!classData?.startingProficiencies?.skills) return [];
  
  const skills = classData.startingProficiencies.skills;
  
  if (Array.isArray(skills)) {
    const chooseOption = skills.find(s => s.choose);
    if (chooseOption?.choose?.from) {
      return chooseOption.choose.from.map(s => typeof s === 'string' ? s : s.name);
    }
  }
  
  if (skills.choose?.from) {
    return skills.choose.from.map(s => typeof s === 'string' ? s : s.name);
  }
  
  return [];
};

const renderProficiencies = (profs) => {
  const sections = [];
  
  if (profs.armor) {
    sections.push(
      <div key="armor" className="prof-item">
        <strong>Armor:</strong> {Array.isArray(profs.armor) ? profs.armor.map(code => expandArmorTypeCode(code).display).join(', ') : profs.armor}
      </div>
    );
  }
  
  if (profs.weapons) {
    sections.push(
      <div key="weapons" className="prof-item">
        <strong>Weapons:</strong> {Array.isArray(profs.weapons) ? profs.weapons.map(w => typeof w === 'string' ? w : w.name || 'Unknown').join(', ') : profs.weapons}
      </div>
    );
  }
  
  if (profs.tools) {
    sections.push(
      <div key="tools" className="prof-item">
        <strong>Tools:</strong> {Array.isArray(profs.tools) ? profs.tools.map(t => typeof t === 'string' ? t : t.name || 'Unknown').join(', ') : profs.tools}
      </div>
    );
  }
  
  if (profs.skills) {
    const skillText = renderSkillProfs(profs.skills);
    sections.push(
      <div key="skills" className="prof-item">
        <strong>Skills:</strong> {skillText}
      </div>
    );
  }
  
  return sections;
};

const renderSkillProfs = (skills) => {
  if (Array.isArray(skills)) {
    const chooseOption = skills.find(s => s.choose);
    if (chooseOption) {
      const count = chooseOption.choose.count || 2;
      const from = chooseOption.choose.from || [];
      return `Choose ${count} from ${from.join(', ')}`;
    }
    return skills.map(s => s.name || s).join(', ');
  }
  
  if (skills.choose) {
    const count = skills.choose.count || 2;
    const from = skills.choose.from || [];
    return `Choose ${count} from ${from.join(', ')}`;
  }
  
  const formatted = formatProficiencyObject(skills);
  return formatted.display.join(', ') || 'Unknown';
};

const renderLevel1Features = (classData) => {
  if (!classData.classFeatures) return <p>No features listed.</p>;
  
  // Try to extract level 1 features
  const level1Features = classData.classFeatures.filter(f => 
    f.level === 1 || f.classLevel === 1
  );
  
  if (level1Features.length === 0) {
    return <p>Level 1 features will be available during character creation.</p>;
  }
  
  return level1Features.map((feature, idx) => (
    <div key={idx} className="feature-item">
      <h4>{feature.name}</h4>
      {feature.entries && (
        <div className="rendered-content">
          {renderEntry(feature.entries)}
        </div>
      )}
    </div>
  ));
};

const renderStartingEquipment = (equipment) => {
  if (!equipment) return null;
  
  if (equipment.defaultData) {
    const choices = extractClassChoices({ startingEquipment: equipment });
    const equipmentChoices = choices.filter(choice => choice.type === 'equipment');
    
    if (equipmentChoices.length > 0) {
      return (
        <div>
          <p>Choose your starting equipment:</p>
          {equipmentChoices.map((choice, choiceIndex) => (
            <div key={choiceIndex} className="equipment-choice-display">
              <p><strong>Choice {choiceIndex + 1}:</strong></p>
              <ul>
                {choice.optionDetails && choice.optionDetails.map((option, optIndex) => (
                  <li key={optIndex}>
                    ({option.id}) {option.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    }
  }
  
  // Fallback for default equipment (non-choice)
  if (equipment.default) {
    return (
      <div>
        <p>Default Equipment:</p>
        <ul>
          {equipment.default.map((item, idx) => (
            <li key={idx}>{typeof item === 'string' ? item : (() => {
              const formatted = formatEquipmentArray([item]);
              return item.name || formatted.display.join(', ') || 'Unknown';
            })()}</li>
          ))}
        </ul>
      </div>
    );
  }
  
  // Final fallback - try to format as equipment array
  try {
    const formatted = formatEquipmentArray(equipment);
    if (formatted.display && formatted.display.length > 0) {
      return (
        <div>
          <p>Starting Equipment:</p>
          <ul>
            {formatted.display.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      );
    }
  } catch (error) {
    console.warn('Failed to format equipment:', error);
  }
  
  return null;
};

export default ClassStep;