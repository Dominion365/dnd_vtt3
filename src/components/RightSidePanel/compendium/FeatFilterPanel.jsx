import React, { useState, useMemo, useEffect } from 'react';
import FloatingFilterWindow from '../../shared/FloatingFilterWindow';
import { FilterSection, FilterCheckboxGroup, FilterRadioGroup } from '../../shared/filters';
import { 
  getDefaultFeatFilters, 
  applyFeatFilters, 
  getFeatFilterOptions,
  ABILITY_SCORES
} from '../../../utils/featFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import '../BestiaryFilterPanel.css';

const FeatFilterPanel = ({ filters, setFilters, feats, onClose, isOpen }) => {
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

  // Extract filter options from feat data
  const filterOptions = useMemo(() => getFeatFilterOptions(feats), [feats]);

  // Calculate filtered count in real-time
  const filteredCount = useMemo(() => {
    return applyFeatFilters(feats, tempFilters).length;
  }, [feats, tempFilters]);

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };

  const handleReset = () => {
    setTempFilters(getDefaultFeatFilters());
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    sources: true,
    prerequisites: true,
    abilityScoreIncrease: false,
    abilityScoreOptions: false,
    featCategories: false,
    grants: false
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

  // Prerequisites handlers
  const handlePrerequisiteToggle = (prereq) => {
    setTempFilters(prev => ({
      ...prev,
      prerequisites: prev.prerequisites.includes(prereq)
        ? prev.prerequisites.filter(p => p !== prereq)
        : [...prev.prerequisites, prereq]
    }));
  };

  const handlePrerequisiteCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      prerequisites: filterOptions.prerequisites.map(p => p.value)
    }));
  };

  const handlePrerequisiteUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, prerequisites: [] }));
  };

  // Ability Score Increase handlers
  const handleAbilityScoreIncreaseChange = (value) => {
    setTempFilters(prev => ({
      ...prev,
      abilityScoreIncrease: value
    }));
  };

  // Ability Score Options handlers
  const handleAbilityScoreOptionToggle = (ability) => {
    setTempFilters(prev => ({
      ...prev,
      abilityScoreOptions: prev.abilityScoreOptions.includes(ability)
        ? prev.abilityScoreOptions.filter(a => a !== ability)
        : [...prev.abilityScoreOptions, ability]
    }));
  };

  const handleAbilityScoreOptionCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      abilityScoreOptions: filterOptions.abilityScoreOptions.map(a => a.value)
    }));
  };

  const handleAbilityScoreOptionUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, abilityScoreOptions: [] }));
  };

  // Feat Category handlers
  const handleFeatCategoryToggle = (category) => {
    setTempFilters(prev => ({
      ...prev,
      featCategories: prev.featCategories.includes(category)
        ? prev.featCategories.filter(c => c !== category)
        : [...prev.featCategories, category]
    }));
  };

  const handleFeatCategoryCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      featCategories: filterOptions.featCategories.map(c => c.value)
    }));
  };

  const handleFeatCategoryUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, featCategories: [] }));
  };

  // Grants handlers
  const handleGrantToggle = (grant) => {
    setTempFilters(prev => ({
      ...prev,
      grants: prev.grants.includes(grant)
        ? prev.grants.filter(g => g !== grant)
        : [...prev.grants, grant]
    }));
  };

  const handleGrantCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      grants: filterOptions.grants.map(g => g.value)
    }));
  };

  const handleGrantUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, grants: [] }));
  };

  return (
    <FloatingFilterWindow
      title="Filter Feats"
      category="feats"
      isOpen={isOpen}
      onClose={onClose}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredCount}
      totalCount={feats.length}
      storageKey="featFilter"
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

      {/* Prerequisites Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('prerequisites')}
        >
          <span className="filter-section-title">
            {expandedSections.prerequisites ? '▼' : '▶'} Prerequisites
          </span>
          {tempFilters.prerequisites.length > 0 && (
            <span className="filter-active-badge">{tempFilters.prerequisites.length}</span>
          )}
        </div>
        {expandedSections.prerequisites && (
          <div className="filter-section-content">
            <div className="filter-action-buttons">
              <button className="filter-action-btn" onClick={handlePrerequisiteCheckAll}>
                Check All
              </button>
              <button className="filter-action-btn" onClick={handlePrerequisiteUncheckAll}>
                Uncheck All
              </button>
            </div>
            <div className="filter-checkbox-group">
              {filterOptions.prerequisites.map(prereq => (
                <label key={prereq.value} className="filter-checkbox-item" htmlFor={`prereq-${prereq.value}`}>
                  <input
                    id={`prereq-${prereq.value}`}
                    type="checkbox"
                    checked={tempFilters.prerequisites.includes(prereq.value)}
                    onChange={() => handlePrerequisiteToggle(prereq.value)}
                  />
                  <span className="filter-checkbox-label">
                    {prereq.label} ({prereq.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Ability Score Increase Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('abilityScoreIncrease')}
        >
          <span className="filter-section-title">
            {expandedSections.abilityScoreIncrease ? '▼' : '▶'} Ability Score Increase
          </span>
          {tempFilters.abilityScoreIncrease !== 'any' && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.abilityScoreIncrease && (
          <div className="filter-section-content">
            <div className="filter-radio-group">
              <label className="filter-radio-item" htmlFor="asi-any">
                <input
                  id="asi-any"
                  type="radio"
                  name="abilityScoreIncrease"
                  value="any"
                  checked={tempFilters.abilityScoreIncrease === 'any'}
                  onChange={(e) => handleAbilityScoreIncreaseChange(e.target.value)}
                />
                <span className="filter-radio-label">Any</span>
              </label>
              <label className="filter-radio-item" htmlFor="asi-grants">
                <input
                  id="asi-grants"
                  type="radio"
                  name="abilityScoreIncrease"
                  value="grants"
                  checked={tempFilters.abilityScoreIncrease === 'grants'}
                  onChange={(e) => handleAbilityScoreIncreaseChange(e.target.value)}
                />
                <span className="filter-radio-label">Grants ASI</span>
              </label>
              <label className="filter-radio-item" htmlFor="asi-none">
                <input
                  id="asi-none"
                  type="radio"
                  name="abilityScoreIncrease"
                  value="none"
                  checked={tempFilters.abilityScoreIncrease === 'none'}
                  onChange={(e) => handleAbilityScoreIncreaseChange(e.target.value)}
                />
                <span className="filter-radio-label">No ASI</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Ability Score Options Filter */}
      {filterOptions.abilityScoreOptions.length > 0 && (
        <div className="filter-section">
          <div 
            className="filter-section-header"
            onClick={() => toggleSection('abilityScoreOptions')}
          >
            <span className="filter-section-title">
              {expandedSections.abilityScoreOptions ? '▼' : '▶'} Ability Score Options
            </span>
            {tempFilters.abilityScoreOptions.length > 0 && (
              <span className="filter-active-badge">{tempFilters.abilityScoreOptions.length}</span>
            )}
          </div>
          {expandedSections.abilityScoreOptions && (
            <div className="filter-section-content">
              <div className="filter-action-buttons">
                <button className="filter-action-btn" onClick={handleAbilityScoreOptionCheckAll}>
                  Check All
                </button>
                <button className="filter-action-btn" onClick={handleAbilityScoreOptionUncheckAll}>
                  Uncheck All
                </button>
              </div>
              <div className="filter-checkbox-group">
                {filterOptions.abilityScoreOptions.map(ability => (
                  <label key={ability.value} className="filter-checkbox-item" htmlFor={`ability-${ability.value}`}>
                    <input
                      id={`ability-${ability.value}`}
                      type="checkbox"
                      checked={tempFilters.abilityScoreOptions.includes(ability.value)}
                      onChange={() => handleAbilityScoreOptionToggle(ability.value)}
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
      )}

      {/* Feat Category Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('featCategories')}
        >
          <span className="filter-section-title">
            {expandedSections.featCategories ? '▼' : '▶'} Feat Category
          </span>
          {tempFilters.featCategories.length > 0 && (
            <span className="filter-active-badge">{tempFilters.featCategories.length}</span>
          )}
        </div>
        {expandedSections.featCategories && (
          <div className="filter-section-content">
            <div className="filter-action-buttons">
              <button className="filter-action-btn" onClick={handleFeatCategoryCheckAll}>
                Check All
              </button>
              <button className="filter-action-btn" onClick={handleFeatCategoryUncheckAll}>
                Uncheck All
              </button>
            </div>
            <div className="filter-checkbox-group">
              {filterOptions.featCategories.map(category => (
                <label key={category.value} className="filter-checkbox-item" htmlFor={`category-${category.value}`}>
                  <input
                    id={`category-${category.value}`}
                    type="checkbox"
                    checked={tempFilters.featCategories.includes(category.value)}
                    onChange={() => handleFeatCategoryToggle(category.value)}
                  />
                  <span className="filter-checkbox-label">
                    {category.label} ({category.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Grants Filter */}
      {filterOptions.grants.length > 0 && (
        <div className="filter-section">
          <div 
            className="filter-section-header"
            onClick={() => toggleSection('grants')}
          >
            <span className="filter-section-title">
              {expandedSections.grants ? '▼' : '▶'} Grants
            </span>
            {tempFilters.grants.length > 0 && (
              <span className="filter-active-badge">{tempFilters.grants.length}</span>
            )}
          </div>
          {expandedSections.grants && (
            <div className="filter-section-content">
              <div className="filter-action-buttons">
                <button className="filter-action-btn" onClick={handleGrantCheckAll}>
                  Check All
                </button>
                <button className="filter-action-btn" onClick={handleGrantUncheckAll}>
                  Uncheck All
                </button>
              </div>
              <div className="filter-checkbox-group">
                {filterOptions.grants.map(grant => (
                  <label key={grant.value} className="filter-checkbox-item" htmlFor={`grant-${grant.value}`}>
                    <input
                      id={`grant-${grant.value}`}
                      type="checkbox"
                      checked={tempFilters.grants.includes(grant.value)}
                      onChange={() => handleGrantToggle(grant.value)}
                    />
                    <span className="filter-checkbox-label">
                      {grant.label} ({grant.count})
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

export default FeatFilterPanel;