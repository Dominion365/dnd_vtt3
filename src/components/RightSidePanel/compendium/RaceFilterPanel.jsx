import React, { useState, useMemo, useEffect } from 'react';
import FloatingFilterWindow from '../../shared/FloatingFilterWindow';
import { FilterSection, FilterCheckboxGroup, FilterRadioGroup } from '../../shared/filters';
import { 
  getDefaultRaceFilters, 
  applyRaceFilters, 
  getRaceFilterOptions,
  SIZE_NAMES,
  ABILITY_SCORES
} from '../../../utils/raceFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import '../BestiaryFilterPanel.css';

const RaceFilterPanel = ({ filters, setFilters, races, onClose, isOpen }) => {
  // Local state for temporary filters (Apply/Cancel pattern)
  const [tempFilters, setTempFilters] = useState(filters);
  const [sourceNames, setSourceNames] = useState({});

  // Load source names from sources.json on mount
  useEffect(() => {
    fetch('/assets/compendium/data/races/sources.json')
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

  // Extract filter options from race data
  const filterOptions = useMemo(() => getRaceFilterOptions(races), [races]);

  // Calculate filtered count in real-time
  const filteredCount = useMemo(() => {
    return applyRaceFilters(races, tempFilters).length;
  }, [races, tempFilters]);

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };

  const handleReset = () => {
    setTempFilters(getDefaultRaceFilters());
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    sources: true,
    sizes: true,
    speed: false,
    abilityScores: false,
    traits: false,
    languages: false,
    proficiencies: false,
    subraces: false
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

  // Size handlers
  const handleSizeToggle = (size) => {
    setTempFilters(prev => ({
      ...prev,
      sizes: prev.sizes.includes(size)
        ? prev.sizes.filter(s => s !== size)
        : [...prev.sizes, size]
    }));
  };

  // Ability score handlers
  const handleAbilityScoreToggle = (ability) => {
    setTempFilters(prev => ({
      ...prev,
      abilityScores: prev.abilityScores.includes(ability)
        ? prev.abilityScores.filter(a => a !== ability)
        : [...prev.abilityScores, ability]
    }));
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

  // Proficiency handlers
  const handleProficiencyToggle = (proficiency) => {
    setTempFilters(prev => ({
      ...prev,
      proficiencies: prev.proficiencies.includes(proficiency)
        ? prev.proficiencies.filter(p => p !== proficiency)
        : [...prev.proficiencies, proficiency]
    }));
  };

  return (
    <FloatingFilterWindow
      title="Filter Races"
      category="races"
      isOpen={isOpen}
      onClose={onClose}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredCount}
      totalCount={races.length}
      storageKey="raceFilter"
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

      {/* Size Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('sizes')}
        >
          <span className="filter-section-title">
            {expandedSections.sizes ? '▼' : '▶'} Size
          </span>
          {tempFilters.sizes.length > 0 && (
            <span className="filter-active-badge">{tempFilters.sizes.length}</span>
          )}
        </div>
        {expandedSections.sizes && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.sizes.map(size => (
                <label key={size.value} className="filter-checkbox-item" htmlFor={`size-${size.value}`}>
                  <input
                    id={`size-${size.value}`}
                    type="checkbox"
                    checked={tempFilters.sizes.includes(size.value)}
                    onChange={() => handleSizeToggle(size.value)}
                  />
                  <span className="filter-checkbox-label">
                    {size.label} ({size.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Base Speed Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('speed')}
        >
          <span className="filter-section-title">
            {expandedSections.speed ? '▼' : '▶'} Base Speed (ft)
          </span>
          {(tempFilters.speedRange.min !== null || tempFilters.speedRange.max !== null) && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.speed && (
          <div className="filter-section-content">
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="number"
                placeholder="Min"
                value={tempFilters.speedRange.min ?? ''}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  speedRange: { ...prev.speedRange, min: e.target.value ? parseInt(e.target.value) : null }
                }))}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(218, 165, 32, 0.3)',
                  borderRadius: '4px',
                  color: 'rgba(218, 165, 32, 0.9)',
                  fontSize: '12px'
                }}
              />
              <span style={{ color: 'rgba(218, 165, 32, 0.7)' }}>to</span>
              <input
                type="number"
                placeholder="Max"
                value={tempFilters.speedRange.max ?? ''}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  speedRange: { ...prev.speedRange, max: e.target.value ? parseInt(e.target.value) : null }
                }))}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(218, 165, 32, 0.3)',
                  borderRadius: '4px',
                  color: 'rgba(218, 165, 32, 0.9)',
                  fontSize: '12px'
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Ability Score Increases Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('abilityScores')}
        >
          <span className="filter-section-title">
            {expandedSections.abilityScores ? '▼' : '▶'} Ability Score Increases
          </span>
          {tempFilters.abilityScores.length > 0 && (
            <span className="filter-active-badge">{tempFilters.abilityScores.length}</span>
          )}
        </div>
        {expandedSections.abilityScores && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.abilityScores.map(ability => (
                <label key={ability.value} className="filter-checkbox-item" htmlFor={`ability-${ability.value}`}>
                  <input
                    id={`ability-${ability.value}`}
                    type="checkbox"
                    checked={tempFilters.abilityScores.includes(ability.value)}
                    onChange={() => handleAbilityScoreToggle(ability.value)}
                  />
                  <span className="filter-checkbox-label">
                    {ability.label} ({ability.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Special Traits Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('traits')}
        >
          <span className="filter-section-title">
            {expandedSections.traits ? '▼' : '▶'} Special Traits
          </span>
          {tempFilters.traits.darkvision && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.traits && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              <label className="filter-checkbox-item" htmlFor="trait-darkvision">
                <input
                  id="trait-darkvision"
                  type="checkbox"
                  checked={tempFilters.traits.darkvision}
                  onChange={() => setTempFilters(prev => ({
                    ...prev,
                    traits: { ...prev.traits, darkvision: !prev.traits.darkvision }
                  }))}
                />
                <span className="filter-checkbox-label">Darkvision</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Languages Filter */}
      {filterOptions.languages.length > 0 && (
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
              <div className="filter-checkbox-group">
                {filterOptions.languages.map(language => (
                  <label key={language.value} className="filter-checkbox-item" htmlFor={`language-${language.value}`}>
                    <input
                      id={`language-${language.value}`}
                      type="checkbox"
                      checked={tempFilters.languages.includes(language.value)}
                      onChange={() => handleLanguageToggle(language.value)}
                    />
                    <span className="filter-checkbox-label">
                      {language.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Proficiencies Filter */}
      {filterOptions.proficiencies.length > 0 && (
        <div className="filter-section">
          <div 
            className="filter-section-header"
            onClick={() => toggleSection('proficiencies')}
          >
            <span className="filter-section-title">
              {expandedSections.proficiencies ? '▼' : '▶'} Proficiencies
            </span>
            {tempFilters.proficiencies.length > 0 && (
              <span className="filter-active-badge">{tempFilters.proficiencies.length}</span>
            )}
          </div>
          {expandedSections.proficiencies && (
            <div className="filter-section-content">
              <div className="filter-checkbox-group">
                {filterOptions.proficiencies.map(proficiency => (
                  <label key={proficiency.value} className="filter-checkbox-item" htmlFor={`proficiency-${proficiency.value}`}>
                    <input
                      id={`proficiency-${proficiency.value}`}
                      type="checkbox"
                      checked={tempFilters.proficiencies.includes(proficiency.value)}
                      onChange={() => handleProficiencyToggle(proficiency.value)}
                    />
                    <span className="filter-checkbox-label">
                      {proficiency.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subraces Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('subraces')}
        >
          <span className="filter-section-title">
            {expandedSections.subraces ? '▼' : '▶'} Subraces
          </span>
          {tempFilters.subraces !== 'any' && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.subraces && (
          <div className="filter-section-content">
            <div className="filter-radio-group">
              {[
                { value: 'any', label: 'Any' },
                { value: 'has', label: 'Has Subraces' },
                { value: 'none', label: 'No Subraces' }
              ].map(option => (
                <label key={option.value} className="filter-radio-item" htmlFor={`subraces-${option.value}`}>
                  <input
                    id={`subraces-${option.value}`}
                    type="radio"
                    name="subraces"
                    checked={tempFilters.subraces === option.value}
                    onChange={() => setTempFilters(prev => ({ ...prev, subraces: option.value }))}
                  />
                  <span className="filter-radio-label">{option.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </FloatingFilterWindow>
  );
};

export default RaceFilterPanel;