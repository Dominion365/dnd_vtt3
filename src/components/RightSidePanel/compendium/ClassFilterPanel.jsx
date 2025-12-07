import React, { useState, useMemo, useEffect } from 'react';
import FloatingFilterWindow from '../../shared/FloatingFilterWindow';
import { FilterSection, FilterCheckboxGroup, FilterRadioGroup } from '../../shared/filters';
import { 
  getDefaultClassFilters, 
  applyClassFilters, 
  getClassFilterOptions,
  HIT_DIE_NAMES,
  PRIMARY_ABILITIES,
  SAVING_THROWS,
  ARMOR_PROFICIENCY,
  WEAPON_PROFICIENCY,
  SPELLCASTING_TYPES
} from '../../../utils/classFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import '../BestiaryFilterPanel.css';

const ClassFilterPanel = ({ filters, setFilters, classes, onClose, isOpen }) => {
  // Local state for temporary filters (Apply/Cancel pattern)
  const [tempFilters, setTempFilters] = useState(filters);
  const [sourceNames, setSourceNames] = useState({});

  // Load source names from sources.json on mount
  useEffect(() => {
    fetch('/assets/compendium/data/classes/sources.json')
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

  // Extract filter options from class data
  const filterOptions = useMemo(() => getClassFilterOptions(classes), [classes]);

  // Calculate filtered count in real-time
  const filteredCount = useMemo(() => {
    return applyClassFilters(classes, tempFilters).length;
  }, [classes, tempFilters]);

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };

  const handleReset = () => {
    setTempFilters(getDefaultClassFilters());
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    sources: true,
    hitDice: true,
    primaryAbility: false,
    savingThrows: false,
    armorProficiency: false,
    weaponProficiency: false,
    spellcasting: false,
    subclasses: false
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

  // Hit die handlers
  const handleHitDieToggle = (hitDie) => {
    setTempFilters(prev => ({
      ...prev,
      hitDice: prev.hitDice.includes(hitDie)
        ? prev.hitDice.filter(h => h !== hitDie)
        : [...prev.hitDice, hitDie]
    }));
  };

  // Primary ability handlers
  const handlePrimaryAbilityToggle = (ability) => {
    setTempFilters(prev => ({
      ...prev,
      primaryAbility: prev.primaryAbility.includes(ability)
        ? prev.primaryAbility.filter(a => a !== ability)
        : [...prev.primaryAbility, ability]
    }));
  };

  // Saving throw handlers
  const handleSavingThrowToggle = (save) => {
    setTempFilters(prev => ({
      ...prev,
      savingThrows: prev.savingThrows.includes(save)
        ? prev.savingThrows.filter(s => s !== save)
        : [...prev.savingThrows, save]
    }));
  };

  // Armor proficiency handlers
  const handleArmorProficiencyToggle = (armor) => {
    setTempFilters(prev => ({
      ...prev,
      armorProficiency: prev.armorProficiency.includes(armor)
        ? prev.armorProficiency.filter(a => a !== armor)
        : [...prev.armorProficiency, armor]
    }));
  };

  // Weapon proficiency handlers
  const handleWeaponProficiencyToggle = (weapon) => {
    setTempFilters(prev => ({
      ...prev,
      weaponProficiency: prev.weaponProficiency.includes(weapon)
        ? prev.weaponProficiency.filter(w => w !== weapon)
        : [...prev.weaponProficiency, weapon]
    }));
  };

  // Spellcasting handlers
  const handleSpellcastingToggle = (type) => {
    setTempFilters(prev => ({
      ...prev,
      spellcasting: prev.spellcasting.includes(type)
        ? prev.spellcasting.filter(s => s !== type)
        : [...prev.spellcasting, type]
    }));
  };

  return (
    <FloatingFilterWindow
      title="Filter Classes"
      category="classes"
      isOpen={isOpen}
      onClose={onClose}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredCount}
      totalCount={classes.length}
      storageKey="classFilter"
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

      {/* Hit Die Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('hitDice')}
        >
          <span className="filter-section-title">
            {expandedSections.hitDice ? '▼' : '▶'} Hit Die
          </span>
          {tempFilters.hitDice.length > 0 && (
            <span className="filter-active-badge">{tempFilters.hitDice.length}</span>
          )}
        </div>
        {expandedSections.hitDice && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.hitDice.map(hitDie => (
                <label key={hitDie.value} className="filter-checkbox-item" htmlFor={`hitdie-${hitDie.value}`}>
                  <input
                    id={`hitdie-${hitDie.value}`}
                    type="checkbox"
                    checked={tempFilters.hitDice.includes(hitDie.value)}
                    onChange={() => handleHitDieToggle(hitDie.value)}
                  />
                  <span className="filter-checkbox-label">
                    {hitDie.label} ({hitDie.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Primary Ability Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('primaryAbility')}
        >
          <span className="filter-section-title">
            {expandedSections.primaryAbility ? '▼' : '▶'} Primary Ability
          </span>
          {tempFilters.primaryAbility.length > 0 && (
            <span className="filter-active-badge">{tempFilters.primaryAbility.length}</span>
          )}
        </div>
        {expandedSections.primaryAbility && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.primaryAbility.map(ability => (
                <label key={ability.value} className="filter-checkbox-item" htmlFor={`primary-${ability.value}`}>
                  <input
                    id={`primary-${ability.value}`}
                    type="checkbox"
                    checked={tempFilters.primaryAbility.includes(ability.value)}
                    onChange={() => handlePrimaryAbilityToggle(ability.value)}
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

      {/* Saving Throw Proficiencies Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('savingThrows')}
        >
          <span className="filter-section-title">
            {expandedSections.savingThrows ? '▼' : '▶'} Saving Throw Proficiencies
          </span>
          {tempFilters.savingThrows.length > 0 && (
            <span className="filter-active-badge">{tempFilters.savingThrows.length}</span>
          )}
        </div>
        {expandedSections.savingThrows && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.savingThrows.map(save => (
                <label key={save.value} className="filter-checkbox-item" htmlFor={`save-${save.value}`}>
                  <input
                    id={`save-${save.value}`}
                    type="checkbox"
                    checked={tempFilters.savingThrows.includes(save.value)}
                    onChange={() => handleSavingThrowToggle(save.value)}
                  />
                  <span className="filter-checkbox-label">
                    {save.label} ({save.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Armor Proficiency Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('armorProficiency')}
        >
          <span className="filter-section-title">
            {expandedSections.armorProficiency ? '▼' : '▶'} Armor Proficiency
          </span>
          {tempFilters.armorProficiency.length > 0 && (
            <span className="filter-active-badge">{tempFilters.armorProficiency.length}</span>
          )}
        </div>
        {expandedSections.armorProficiency && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.armorProficiency.map(armor => (
                <label key={armor.value} className="filter-checkbox-item" htmlFor={`armor-${armor.value}`}>
                  <input
                    id={`armor-${armor.value}`}
                    type="checkbox"
                    checked={tempFilters.armorProficiency.includes(armor.value)}
                    onChange={() => handleArmorProficiencyToggle(armor.value)}
                  />
                  <span className="filter-checkbox-label">
                    {armor.label} ({armor.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Weapon Proficiency Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('weaponProficiency')}
        >
          <span className="filter-section-title">
            {expandedSections.weaponProficiency ? '▼' : '▶'} Weapon Proficiency
          </span>
          {tempFilters.weaponProficiency.length > 0 && (
            <span className="filter-active-badge">{tempFilters.weaponProficiency.length}</span>
          )}
        </div>
        {expandedSections.weaponProficiency && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.weaponProficiency.map(weapon => (
                <label key={weapon.value} className="filter-checkbox-item" htmlFor={`weapon-${weapon.value}`}>
                  <input
                    id={`weapon-${weapon.value}`}
                    type="checkbox"
                    checked={tempFilters.weaponProficiency.includes(weapon.value)}
                    onChange={() => handleWeaponProficiencyToggle(weapon.value)}
                  />
                  <span className="filter-checkbox-label">
                    {weapon.label} ({weapon.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Spellcasting Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('spellcasting')}
        >
          <span className="filter-section-title">
            {expandedSections.spellcasting ? '▼' : '▶'} Spellcasting
          </span>
          {tempFilters.spellcasting.length > 0 && (
            <span className="filter-active-badge">{tempFilters.spellcasting.length}</span>
          )}
        </div>
        {expandedSections.spellcasting && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.spellcasting.map(type => (
                <label key={type.value} className="filter-checkbox-item" htmlFor={`spellcasting-${type.value}`}>
                  <input
                    id={`spellcasting-${type.value}`}
                    type="checkbox"
                    checked={tempFilters.spellcasting.includes(type.value)}
                    onChange={() => handleSpellcastingToggle(type.value)}
                  />
                  <span className="filter-checkbox-label">
                    {type.label} ({type.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Subclasses Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('subclasses')}
        >
          <span className="filter-section-title">
            {expandedSections.subclasses ? '▼' : '▶'} Subclasses
          </span>
          {tempFilters.subclasses !== 'any' && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.subclasses && (
          <div className="filter-section-content">
            <div className="filter-radio-group">
              {[
                { value: 'any', label: 'Any' },
                { value: 'has', label: 'Has Subclasses' },
                { value: 'none', label: 'No Subclasses' }
              ].map(option => (
                <label key={option.value} className="filter-radio-item" htmlFor={`subclasses-${option.value}`}>
                  <input
                    id={`subclasses-${option.value}`}
                    type="radio"
                    name="subclasses"
                    checked={tempFilters.subclasses === option.value}
                    onChange={() => setTempFilters(prev => ({ ...prev, subclasses: option.value }))}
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

export default ClassFilterPanel;