import React, { useState, useMemo, useEffect } from 'react';
import FloatingFilterWindow from '../../shared/FloatingFilterWindow';
import { FilterSection, FilterCheckboxGroup, FilterRangeInput } from '../../shared/filters';
import { 
  getDefaultBackgroundFilters, 
  applyBackgroundFilters, 
  getBackgroundFilterOptions,
  ALL_SKILLS
} from '../../../utils/backgroundFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import '../BestiaryFilterPanel.css';

const BackgroundFilterPanel = ({ filters, setFilters, backgrounds, onClose, isOpen }) => {
  // Local state for temporary filters (Apply/Cancel pattern)
  const [tempFilters, setTempFilters] = useState(filters);
  const [sourceNames, setSourceNames] = useState({});

  // Load source names from sources.json on mount
  useEffect(() => {
    fetch('/assets/compendium/data/sources.json')
      .then(res => {
        if (!res.ok) throw new Error('Sources file not found');
        return res.json();
      })
      .then(data => {
        const names = {};
        Object.entries(data.sources || {}).forEach(([code, info]) => {
          names[code] = info.name;
        });
        setSourceNames(names);
      })
      .catch(err => {
        console.warn('Sources file not available, using source codes as display names');
      });
  }, []);

  // Extract filter options from background data
  const filterOptions = useMemo(() => getBackgroundFilterOptions(backgrounds), [backgrounds]);

  // Calculate filtered count in real-time
  const filteredCount = useMemo(() => {
    return applyBackgroundFilters(backgrounds, tempFilters).length;
  }, [backgrounds, tempFilters]);

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };

  const handleReset = () => {
    setTempFilters(getDefaultBackgroundFilters());
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    sources: true,
    skillProficiencies: true,
    toolProficiencies: false,
    languages: false,
    numLanguages: false,
    specialFeatures: false
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Source handlers
  const handleSourceToggle = (sourceCode) => {
    setTempFilters(prev => ({
      ...prev,
      sources: prev.sources.includes(sourceCode)
        ? prev.sources.filter(s => s !== sourceCode)
        : [...prev.sources, sourceCode]
    }));
  };

  const handleSourceCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      sources: filterOptions.sources.map(s => s.value)
    }));
  };

  const handleSourceUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, sources: [] }));
  };

  // Skill proficiency handlers
  const handleSkillToggle = (skill) => {
    setTempFilters(prev => ({
      ...prev,
      skillProficiencies: prev.skillProficiencies.includes(skill)
        ? prev.skillProficiencies.filter(s => s !== skill)
        : [...prev.skillProficiencies, skill]
    }));
  };

  const handleSkillCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      skillProficiencies: filterOptions.skillProficiencies.map(s => s.value)
    }));
  };

  const handleSkillUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, skillProficiencies: [] }));
  };

  // Tool proficiency handlers
  const handleToolToggle = (tool) => {
    setTempFilters(prev => ({
      ...prev,
      toolProficiencies: prev.toolProficiencies.includes(tool)
        ? prev.toolProficiencies.filter(t => t !== tool)
        : [...prev.toolProficiencies, tool]
    }));
  };

  const handleToolCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      toolProficiencies: filterOptions.toolProficiencies.map(t => t.value)
    }));
  };

  const handleToolUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, toolProficiencies: [] }));
  };

  // Language handlers
  const handleLanguageToggle = (language) => {
    setTempFilters(prev => ({
      ...prev,
      languages: prev.languages.includes(language)
        ? prev.languages.filter(l => l !== language)
        : [...prev.languages, language]
    }));
  };

  const handleLanguageCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      languages: filterOptions.languages.map(l => l.value)
    }));
  };

  const handleLanguageUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, languages: [] }));
  };

  // Number of languages range handler
  const handleNumLanguagesChange = (newValue) => {
    setTempFilters(prev => ({
      ...prev,
      numLanguagesMin: newValue.min,
      numLanguagesMax: newValue.max
    }));
  };

  // Special features handlers
  const handleFeatureToggle = (feature) => {
    setTempFilters(prev => ({
      ...prev,
      specialFeatures: prev.specialFeatures.includes(feature)
        ? prev.specialFeatures.filter(f => f !== feature)
        : [...prev.specialFeatures, feature]
    }));
  };

  const handleFeatureCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      specialFeatures: filterOptions.specialFeatures.map(f => f.value)
    }));
  };

  const handleFeatureUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, specialFeatures: [] }));
  };

  return (
    <FloatingFilterWindow
      title="Filter Backgrounds"
      category="backgrounds"
      isOpen={isOpen}
      onClose={onClose}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredCount}
      totalCount={backgrounds.length}
      storageKey="backgroundFilter"
    >
      {/* Sourcebooks Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('sources')}
        >
          <span className="filter-section-title">
            {expandedSections.sources ? '▼' : '▶'} Sourcebooks
          </span>
          {tempFilters.sources.length > 0 && (
            <span className="filter-active-badge">{tempFilters.sources.length}</span>
          )}
        </div>
        {expandedSections.sources && (
          <div className="filter-section-content">
            <div className="filter-action-buttons">
              <button className="filter-action-btn" onClick={handleSourceCheckAll}>
                Check All
              </button>
              <button className="filter-action-btn" onClick={handleSourceUncheckAll}>
                Uncheck All
              </button>
            </div>
            <div className="filter-checkbox-group">
              {filterOptions.sources.map(source => (
                <label key={source.value} className="filter-checkbox-item" htmlFor={`source-${source.value}`}>
                  <input
                    id={`source-${source.value}`}
                    type="checkbox"
                    checked={tempFilters.sources.includes(source.value)}
                    onChange={() => handleSourceToggle(source.value)}
                  />
                  <span className="filter-checkbox-label">
                    {sourceNames[source.value] || source.label} ({source.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Skill Proficiencies Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('skillProficiencies')}
        >
          <span className="filter-section-title">
            {expandedSections.skillProficiencies ? '▼' : '▶'} Skill Proficiencies
          </span>
          {tempFilters.skillProficiencies.length > 0 && (
            <span className="filter-active-badge">{tempFilters.skillProficiencies.length}</span>
          )}
        </div>
        {expandedSections.skillProficiencies && (
          <div className="filter-section-content">
            <div className="filter-action-buttons">
              <button className="filter-action-btn" onClick={handleSkillCheckAll}>
                Check All
              </button>
              <button className="filter-action-btn" onClick={handleSkillUncheckAll}>
                Uncheck All
              </button>
            </div>
            <div className="filter-checkbox-group">
              {filterOptions.skillProficiencies.map(skill => (
                <label key={skill.value} className="filter-checkbox-item" htmlFor={`skill-${skill.value}`}>
                  <input
                    id={`skill-${skill.value}`}
                    type="checkbox"
                    checked={tempFilters.skillProficiencies.includes(skill.value)}
                    onChange={() => handleSkillToggle(skill.value)}
                  />
                  <span className="filter-checkbox-label">
                    {skill.label} ({skill.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tool Proficiencies Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('toolProficiencies')}
        >
          <span className="filter-section-title">
            {expandedSections.toolProficiencies ? '▼' : '▶'} Tool Proficiencies
          </span>
          {tempFilters.toolProficiencies.length > 0 && (
            <span className="filter-active-badge">{tempFilters.toolProficiencies.length}</span>
          )}
        </div>
        {expandedSections.toolProficiencies && (
          <div className="filter-section-content">
            <div className="filter-action-buttons">
              <button className="filter-action-btn" onClick={handleToolCheckAll}>
                Check All
              </button>
              <button className="filter-action-btn" onClick={handleToolUncheckAll}>
                Uncheck All
              </button>
            </div>
            <div className="filter-checkbox-group">
              {filterOptions.toolProficiencies.map(tool => (
                <label key={tool.value} className="filter-checkbox-item" htmlFor={`tool-${tool.value}`}>
                  <input
                    id={`tool-${tool.value}`}
                    type="checkbox"
                    checked={tempFilters.toolProficiencies.includes(tool.value)}
                    onChange={() => handleToolToggle(tool.value)}
                  />
                  <span className="filter-checkbox-label">
                    {tool.label} ({tool.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Languages Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('languages')}
        >
          <span className="filter-section-title">
            {expandedSections.languages ? '▼' : '▶'} Languages
          </span>
          {tempFilters.languages.length > 0 && (
            <span className="filter-active-badge">{tempFilters.languages.length}</span>
          )}
        </div>
        {expandedSections.languages && (
          <div className="filter-section-content">
            <div className="filter-action-buttons">
              <button className="filter-action-btn" onClick={handleLanguageCheckAll}>
                Check All
              </button>
              <button className="filter-action-btn" onClick={handleLanguageUncheckAll}>
                Uncheck All
              </button>
            </div>
            <div className="filter-checkbox-group">
              {filterOptions.languages.map(lang => (
                <label key={lang.value} className="filter-checkbox-item" htmlFor={`lang-${lang.value}`}>
                  <input
                    id={`lang-${lang.value}`}
                    type="checkbox"
                    checked={tempFilters.languages.includes(lang.value)}
                    onChange={() => handleLanguageToggle(lang.value)}
                  />
                  <span className="filter-checkbox-label">
                    {lang.label} ({lang.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Number of Languages Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('numLanguages')}
        >
          <span className="filter-section-title">
            {expandedSections.numLanguages ? '▼' : '▶'} Number of Languages
          </span>
          {(tempFilters.numLanguagesMin !== null || tempFilters.numLanguagesMax !== null) && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.numLanguages && (
          <div className="filter-section-content">
            <FilterRangeInput
              min={0}
              max={10}
              value={{ min: tempFilters.numLanguagesMin, max: tempFilters.numLanguagesMax }}
              onChange={handleNumLanguagesChange}
              label="Languages"
              step={1}
            />
          </div>
        )}
      </div>

      {/* Special Features Filter */}
      {filterOptions.specialFeatures.length > 0 && (
        <div className="filter-section">
          <div 
            className="filter-section-header"
            onClick={() => toggleSection('specialFeatures')}
          >
            <span className="filter-section-title">
              {expandedSections.specialFeatures ? '▼' : '▶'} Special Features
            </span>
            {tempFilters.specialFeatures.length > 0 && (
              <span className="filter-active-badge">{tempFilters.specialFeatures.length}</span>
            )}
          </div>
          {expandedSections.specialFeatures && (
            <div className="filter-section-content">
              <div className="filter-action-buttons">
                <button className="filter-action-btn" onClick={handleFeatureCheckAll}>
                  Check All
                </button>
                <button className="filter-action-btn" onClick={handleFeatureUncheckAll}>
                  Uncheck All
                </button>
              </div>
              <div className="filter-checkbox-group">
                {filterOptions.specialFeatures.map(feature => (
                  <label key={feature.value} className="filter-checkbox-item" htmlFor={`feature-${feature.value}`}>
                    <input
                      id={`feature-${feature.value}`}
                      type="checkbox"
                      checked={tempFilters.specialFeatures.includes(feature.value)}
                      onChange={() => handleFeatureToggle(feature.value)}
                    />
                    <span className="filter-checkbox-label">
                      {feature.label} ({feature.count})
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </FloatingFilterWindow>
  );
};

export default BackgroundFilterPanel;