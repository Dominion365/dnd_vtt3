import React, { useState, useMemo, useEffect } from 'react';
import FloatingFilterWindow from '../../shared/FloatingFilterWindow';
import { FilterSection, FilterCheckboxGroup, FilterRadioGroup } from '../../shared/filters';
import { 
  getDefaultSpellFilters, 
  applySpellFilters, 
  getSpellFilterOptions,
  SCHOOL_NAMES 
} from '../../../utils/spellFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import '../BestiaryFilterPanel.css';

const SpellFilterPanel = ({ filters, setFilters, spells, onClose, isOpen }) => {
  // Local state for temporary filters (Apply/Cancel pattern)
  const [tempFilters, setTempFilters] = useState(filters);
  const [sourceNames, setSourceNames] = useState({});

  // Load source names from sources.json on mount
  useEffect(() => {
    fetch('/assets/spells/data/sources.json')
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

  // Extract filter options from spell data
  const filterOptions = useMemo(() => getSpellFilterOptions(spells), [spells]);

  // Calculate filtered count in real-time
  const filteredCount = useMemo(() => {
    return applySpellFilters(spells, tempFilters).length;
  }, [spells, tempFilters]);

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };

  const handleReset = () => {
    setTempFilters(getDefaultSpellFilters());
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    sources: true,
    schools: true,
    levels: true,
    castingTimes: false,
    ranges: false,
    components: false,
    durations: false,
    classes: false,
    special: false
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

  // School handlers
  const handleSchoolToggle = (school) => {
    setTempFilters(prev => ({
      ...prev,
      schools: prev.schools.includes(school)
        ? prev.schools.filter(s => s !== school)
        : [...prev.schools, school]
    }));
  };

  // Level handlers
  const handleLevelToggle = (level) => {
    setTempFilters(prev => ({
      ...prev,
      levels: prev.levels.includes(level)
        ? prev.levels.filter(l => l !== level)
        : [...prev.levels, level]
    }));
  };

  // Casting time handlers
  const handleCastingTimeToggle = (time) => {
    setTempFilters(prev => ({
      ...prev,
      castingTimes: prev.castingTimes.includes(time)
        ? prev.castingTimes.filter(t => t !== time)
        : [...prev.castingTimes, time]
    }));
  };

  // Range handlers
  const handleRangeToggle = (range) => {
    setTempFilters(prev => ({
      ...prev,
      ranges: prev.ranges.includes(range)
        ? prev.ranges.filter(r => r !== range)
        : [...prev.ranges, range]
    }));
  };

  // Component handlers
  const handleComponentToggle = (component) => {
    setTempFilters(prev => ({
      ...prev,
      components: {
        ...prev.components,
        [component]: !prev.components[component]
      }
    }));
  };

  // Duration handlers
  const handleDurationToggle = (duration) => {
    setTempFilters(prev => ({
      ...prev,
      durations: prev.durations.includes(duration)
        ? prev.durations.filter(d => d !== duration)
        : [...prev.durations, duration]
    }));
  };

  // Class handlers
  const handleClassToggle = (className) => {
    setTempFilters(prev => ({
      ...prev,
      classes: prev.classes.includes(className)
        ? prev.classes.filter(c => c !== className)
        : [...prev.classes, className]
    }));
  };

  return (
    <FloatingFilterWindow
      title="Filter Spells"
      category="spells"
      isOpen={isOpen}
      onClose={onClose}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredCount}
      totalCount={spells.length}
      storageKey="spellFilter"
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

      {/* School of Magic Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('schools')}
        >
          <span className="filter-section-title">
            {expandedSections.schools ? '▼' : '▶'} School of Magic
          </span>
          {tempFilters.schools.length > 0 && (
            <span className="filter-active-badge">{tempFilters.schools.length}</span>
          )}
        </div>
        {expandedSections.schools && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.schools.map(school => (
                <label key={school.value} className="filter-checkbox-item" htmlFor={`school-${school.value}`}>
                  <input
                    id={`school-${school.value}`}
                    type="checkbox"
                    checked={tempFilters.schools.includes(school.value)}
                    onChange={() => handleSchoolToggle(school.value)}
                  />
                  <span className="filter-checkbox-label">
                    {school.label} ({school.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Spell Level Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('levels')}
        >
          <span className="filter-section-title">
            {expandedSections.levels ? '▼' : '▶'} Spell Level
          </span>
          {tempFilters.levels.length > 0 && (
            <span className="filter-active-badge">{tempFilters.levels.length}</span>
          )}
        </div>
        {expandedSections.levels && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.levels.map(level => (
                <label key={level.value} className="filter-checkbox-item" htmlFor={`level-${level.value}`}>
                  <input
                    id={`level-${level.value}`}
                    type="checkbox"
                    checked={tempFilters.levels.includes(level.value)}
                    onChange={() => handleLevelToggle(level.value)}
                  />
                  <span className="filter-checkbox-label">
                    {level.label} ({level.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Casting Time Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('castingTimes')}
        >
          <span className="filter-section-title">
            {expandedSections.castingTimes ? '▼' : '▶'} Casting Time
          </span>
          {tempFilters.castingTimes.length > 0 && (
            <span className="filter-active-badge">{tempFilters.castingTimes.length}</span>
          )}
        </div>
        {expandedSections.castingTimes && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.castingTimes.map(time => (
                <label key={time} className="filter-checkbox-item" htmlFor={`time-${time}`}>
                  <input
                    id={`time-${time}`}
                    type="checkbox"
                    checked={tempFilters.castingTimes.includes(time)}
                    onChange={() => handleCastingTimeToggle(time)}
                  />
                  <span className="filter-checkbox-label">
                    {time}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Range Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('ranges')}
        >
          <span className="filter-section-title">
            {expandedSections.ranges ? '▼' : '▶'} Range
          </span>
          {tempFilters.ranges.length > 0 && (
            <span className="filter-active-badge">{tempFilters.ranges.length}</span>
          )}
        </div>
        {expandedSections.ranges && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.ranges.map(range => (
                <label key={range} className="filter-checkbox-item" htmlFor={`range-${range}`}>
                  <input
                    id={`range-${range}`}
                    type="checkbox"
                    checked={tempFilters.ranges.includes(range)}
                    onChange={() => handleRangeToggle(range)}
                  />
                  <span className="filter-checkbox-label">
                    {range}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Components Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('components')}
        >
          <span className="filter-section-title">
            {expandedSections.components ? '▼' : '▶'} Components
          </span>
          {Object.values(tempFilters.components).some(v => v === true) && (
            <span className="filter-active-badge">
              {Object.values(tempFilters.components).filter(v => v === true).length}
            </span>
          )}
        </div>
        {expandedSections.components && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              <label className="filter-checkbox-item" htmlFor="component-v">
                <input
                  id="component-v"
                  type="checkbox"
                  checked={tempFilters.components.v}
                  onChange={() => handleComponentToggle('v')}
                />
                <span className="filter-checkbox-label">Verbal (V)</span>
              </label>
              <label className="filter-checkbox-item" htmlFor="component-s">
                <input
                  id="component-s"
                  type="checkbox"
                  checked={tempFilters.components.s}
                  onChange={() => handleComponentToggle('s')}
                />
                <span className="filter-checkbox-label">Somatic (S)</span>
              </label>
              <label className="filter-checkbox-item" htmlFor="component-m">
                <input
                  id="component-m"
                  type="checkbox"
                  checked={tempFilters.components.m}
                  onChange={() => handleComponentToggle('m')}
                />
                <span className="filter-checkbox-label">Material (M)</span>
              </label>
              <label className="filter-checkbox-item" htmlFor="component-concentration">
                <input
                  id="component-concentration"
                  type="checkbox"
                  checked={tempFilters.components.concentration}
                  onChange={() => handleComponentToggle('concentration')}
                />
                <span className="filter-checkbox-label">Concentration</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Duration Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('durations')}
        >
          <span className="filter-section-title">
            {expandedSections.durations ? '▼' : '▶'} Duration
          </span>
          {tempFilters.durations.length > 0 && (
            <span className="filter-active-badge">{tempFilters.durations.length}</span>
          )}
        </div>
        {expandedSections.durations && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.durations.map(duration => (
                <label key={duration} className="filter-checkbox-item" htmlFor={`duration-${duration}`}>
                  <input
                    id={`duration-${duration}`}
                    type="checkbox"
                    checked={tempFilters.durations.includes(duration)}
                    onChange={() => handleDurationToggle(duration)}
                  />
                  <span className="filter-checkbox-label">
                    {duration}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Class Availability Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('classes')}
        >
          <span className="filter-section-title">
            {expandedSections.classes ? '▼' : '▶'} Class Availability
          </span>
          {tempFilters.classes.length > 0 && (
            <span className="filter-active-badge">{tempFilters.classes.length}</span>
          )}
        </div>
        {expandedSections.classes && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.classes.map(className => (
                <label key={className} className="filter-checkbox-item" htmlFor={`class-${className}`}>
                  <input
                    id={`class-${className}`}
                    type="checkbox"
                    checked={tempFilters.classes.includes(className)}
                    onChange={() => handleClassToggle(className)}
                  />
                  <span className="filter-checkbox-label">
                    {className}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Special Properties Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('special')}
        >
          <span className="filter-section-title">
            {expandedSections.special ? '▼' : '▶'} Special Properties
          </span>
          {(tempFilters.ritual !== null || tempFilters.concentration !== null) && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.special && (
          <div className="filter-section-content">
            <div className="filter-radio-group">
              <div style={{ marginBottom: '12px', fontWeight: 'bold', color: 'rgba(218, 165, 32, 0.9)' }}>
                Ritual Casting
              </div>
              {[
                { value: null, label: 'Any' },
                { value: true, label: 'Ritual Only' },
                { value: false, label: 'Non-Ritual Only' }
              ].map(option => (
                <label key={String(option.value)} className="filter-radio-item" htmlFor={`ritual-${option.value}`}>
                  <input
                    id={`ritual-${option.value}`}
                    type="radio"
                    name="ritual"
                    checked={tempFilters.ritual === option.value}
                    onChange={() => setTempFilters(prev => ({ ...prev, ritual: option.value }))}
                  />
                  <span className="filter-radio-label">{option.label}</span>
                </label>
              ))}
            </div>
            <div className="filter-radio-group" style={{ marginTop: '16px' }}>
              <div style={{ marginBottom: '12px', fontWeight: 'bold', color: 'rgba(218, 165, 32, 0.9)' }}>
                Concentration
              </div>
              {[
                { value: null, label: 'Any' },
                { value: true, label: 'Concentration Only' },
                { value: false, label: 'Non-Concentration Only' }
              ].map(option => (
                <label key={String(option.value)} className="filter-radio-item" htmlFor={`concentration-${option.value}`}>
                  <input
                    id={`concentration-${option.value}`}
                    type="radio"
                    name="concentration"
                    checked={tempFilters.concentration === option.value}
                    onChange={() => setTempFilters(prev => ({ ...prev, concentration: option.value }))}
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

export default SpellFilterPanel;