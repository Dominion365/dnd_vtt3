import React, { useState, useMemo, useEffect } from 'react';
import FloatingFilterWindow from '../shared/FloatingFilterWindow';
import './BestiaryFilterPanel.css';

const BestiaryFilterPanel = ({ filters, setFilters, monsters, onClose, isOpen }) => {
  // Local state for temporary filters (Apply/Cancel pattern)
  const [tempFilters, setTempFilters] = useState(filters);
  const [sourceNames, setSourceNames] = useState({});

  // Load source names from sources.json on mount
  useEffect(() => {
    fetch('/assets/monsters/data/sources.json')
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
        // Sources file not found, use codes as display names
        console.warn('Sources file not available, using source codes as display names');
      });
  }, []);

  // Helper function to parse CR values
  const parseCR = (cr) => {
    if (cr === '1/8') return 0.125;
    if (cr === '1/4') return 0.25;
    if (cr === '1/2') return 0.5;
    return parseFloat(cr) || 0;
  };

  // Extract unique sourcebooks with counts
  const uniqueSources = useMemo(() => {
    const sourceCounts = {};
    monsters.forEach(m => {
      if (m.source) {
        sourceCounts[m.source] = (sourceCounts[m.source] || 0) + 1;
      }
    });
    return Object.entries(sourceCounts)
      .map(([code, count]) => ({
        code,
        name: sourceNames[code] || code,
        count
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [monsters, sourceNames]);

  // Calculate filtered count in real-time
  const filteredCount = useMemo(() => {
    return monsters.filter(monster => {
      // Search filter
      if (tempFilters.search && !monster.name.toLowerCase().includes(tempFilters.search.toLowerCase())) {
        return false;
      }

      // Sourcebooks filter
      if (tempFilters.sourcebooks.length > 0 && !tempFilters.sourcebooks.includes(monster.source)) {
        return false;
      }

      // Types filter (empty = all enabled)
      if (tempFilters.types.length > 0) {
        const monsterType = typeof monster.type === 'string' ? monster.type : monster.type?.type || '';
        if (!tempFilters.types.includes(monsterType.toLowerCase())) {
          return false;
        }
      }

      // CR filter
      const cr = parseCR(monster.cr);
      if (tempFilters.cr.min !== null && cr < tempFilters.cr.min) {
        return false;
      }
      if (tempFilters.cr.max !== null && cr > tempFilters.cr.max) {
        return false;
      }

      // Size filter (empty = all enabled)
      if (tempFilters.sizes.length > 0) {
        const monsterSizes = Array.isArray(monster.size) ? monster.size : [monster.size];
        const hasMatchingSize = monsterSizes.some(size =>
          typeof size === 'string' && tempFilters.sizes.includes(size)
        );
        if (!hasMatchingSize) {
          return false;
        }
      }

      // Environment filter
      if (tempFilters.environments?.length > 0) {
        if (!monster.environment || monster.environment.length === 0) {
          return false;
        }
        const hasMatchingEnv = monster.environment.some(env =>
          tempFilters.environments.includes(env.toLowerCase())
        );
        if (!hasMatchingEnv) {
          return false;
        }
      }

      // Alignment filter
      if (tempFilters.alignments?.length > 0) {
        const monsterAlignments = Array.isArray(monster.alignment) ? monster.alignment : [monster.alignment];
        if (!monster.alignment || monster.alignment.length === 0) {
          if (!tempFilters.includeUnaligned) return false;
        } else {
          const hasMatchingAlignment = monsterAlignments.some(align =>
            tempFilters.alignments.includes(typeof align === 'object' ? JSON.stringify(align) : align)
          );
          if (!hasMatchingAlignment) {
            return false;
          }
        }
      }

      // Tags filter
      const tags = tempFilters.tags || {};
      if (tags.flying && (!monster.speed?.fly || monster.speed.fly === 0)) {
        return false;
      }
      if (tags.legendary && !monster.legendary) {
        return false;
      }
      if (tags.spellcaster && !monster.spellcasting) {
        return false;
      }
      if (tags.lairActions && !monster.lairActions) {
        return false;
      }
      if (tags.regionalEffects && !monster.regionalEffects) {
        return false;
      }
      if (tags.multiattack && !monster.action?.some(action =>
        action.name.toLowerCase().includes('multiattack')
      )) {
        return false;
      }
      if (tags.shapeChanger && !monster.trait?.some(trait =>
        trait.name.toLowerCase().includes('shapechang')
      )) {
        return false;
      }

      // Homebrew filter
      const officialSources = ['MM', 'VGM', 'MTF', 'MPMM', 'BGDIA', 'MOT', 'FTD', 'TCE', 'XGE',
        'PHB', 'DMG', 'SCAG', 'XPHB', 'COS', 'SKT', 'ToA', 'WDMM', 'WDH', 'GGR', 'AI', 'ERLW',
        'EGW', 'IDRotF', 'CM', 'WBtW', 'CRCOTN', 'DSotDQ', 'SCC', 'VRGR', 'GOS', 'POTA', 'OOTA',
        'LMoP', 'HOTDQ', 'ROT', 'TftYP', 'BAM', 'JTTRC', 'KFTGV', 'PAbtSO', 'BMT', 'BGG'];
      const isHomebrew = !officialSources.includes(monster.source);
      
      if (tempFilters.homebrew === 'only' && !isHomebrew) {
        return false;
      }
      if (tempFilters.homebrew === 'hide' && isHomebrew) {
        return false;
      }

      return true;
    }).length;
  }, [monsters, tempFilters]);

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };

  const handleReset = () => {
    const defaultFilters = {
      search: '',
      sourcebooks: ['MM'],
      types: [],
      cr: { min: null, max: null },
      sizes: [],
      environments: [],
      alignments: [],
      includeUnaligned: true,
      tags: {
        flying: false,
        legendary: false,
        spellcaster: false,
        lairActions: false,
        regionalEffects: false,
        multiattack: false,
        shapeChanger: false
      },
      homebrew: 'include'
    };
    setTempFilters(defaultFilters);
  };

  // Sourcebook handlers
  const handleSourceToggle = (sourceCode) => {
    setTempFilters(prev => ({
      ...prev,
      sourcebooks: prev.sourcebooks.includes(sourceCode)
        ? prev.sourcebooks.filter(s => s !== sourceCode)
        : [...prev.sourcebooks, sourceCode]
    }));
  };

  const handleSourceCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      sourcebooks: uniqueSources.map(s => s.code)
    }));
  };

  const handleSourceUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, sourcebooks: [] }));
  };

  // Type handlers
  const creatureTypes = ['aberration', 'beast', 'celestial', 'construct', 'dragon', 'elemental', 'fey', 'fiend', 'giant', 'humanoid', 'monstrosity', 'ooze', 'plant', 'undead'];

  const handleTypeToggle = (type) => {
    setTempFilters(prev => ({
      ...prev,
      types: prev.types.includes(type)
        ? prev.types.filter(t => t !== type)
        : [...prev.types, type]
    }));
  };

  // Size handlers
  const sizes = [
    { code: 'T', name: 'Tiny' },
    { code: 'S', name: 'Small' },
    { code: 'M', name: 'Medium' },
    { code: 'L', name: 'Large' },
    { code: 'H', name: 'Huge' },
    { code: 'G', name: 'Gargantuan' }
  ];

  const handleSizeToggle = (sizeCode) => {
    setTempFilters(prev => ({
      ...prev,
      sizes: prev.sizes.includes(sizeCode)
        ? prev.sizes.filter(s => s !== sizeCode)
        : [...prev.sizes, sizeCode]
    }));
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    sourcebooks: true,
    types: true,
    cr: true,
    sizes: true,
    environments: false,
    alignments: false,
    tags: false,
    homebrew: false
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  return (
    <FloatingFilterWindow
      title="Filter Monsters"
      category="bestiary"
      isOpen={isOpen}
      onClose={onClose}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredCount}
      totalCount={monsters.length}
      storageKey="bestiaryFilter"
    >
          
          {/* Sourcebooks Filter */}
          <div className="filter-section">
            <div 
              className="filter-section-header"
              onClick={() => toggleSection('sourcebooks')}
            >
              <span className="filter-section-title">
                {expandedSections.sourcebooks ? '▼' : '▶'} Sourcebooks
              </span>
              {tempFilters.sourcebooks.length > 0 && (
                <span className="filter-active-badge">{tempFilters.sourcebooks.length}</span>
              )}
            </div>
            {expandedSections.sourcebooks && (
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
                  {uniqueSources.map(source => (
                    <label key={source.code} className="filter-checkbox-item" htmlFor={`source-${source.code}`}>
                      <input
                        id={`source-${source.code}`}
                        type="checkbox"
                        checked={tempFilters.sourcebooks.includes(source.code)}
                        onChange={() => handleSourceToggle(source.code)}
                      />
                      <span className="filter-checkbox-label">
                        {source.name} ({source.count})
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Creature Type Filter */}
          <div className="filter-section">
            <div 
              className="filter-section-header"
              onClick={() => toggleSection('types')}
            >
              <span className="filter-section-title">
                {expandedSections.types ? '▼' : '▶'} Creature Type
              </span>
              {tempFilters.types.length > 0 && (
                <span className="filter-active-badge">{tempFilters.types.length}</span>
              )}
            </div>
            {expandedSections.types && (
              <div className="filter-section-content">
                <div className="filter-checkbox-group">
                  {creatureTypes.map(type => (
                    <label key={type} className="filter-checkbox-item" htmlFor={`type-${type}`}>
                      <input
                        id={`type-${type}`}
                        type="checkbox"
                        checked={tempFilters.types.includes(type)}
                        onChange={() => handleTypeToggle(type)}
                      />
                      <span className="filter-checkbox-label">
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Challenge Rating Filter */}
          <div className="filter-section">
            <div 
              className="filter-section-header"
              onClick={() => toggleSection('cr')}
            >
              <span className="filter-section-title">
                {expandedSections.cr ? '▼' : '▶'} Challenge Rating
              </span>
              {(tempFilters.cr.min !== null || tempFilters.cr.max !== null) && (
                <span className="filter-active-badge">✓</span>
              )}
            </div>
            {expandedSections.cr && (
              <div className="filter-section-content">
                <div className="filter-cr-inputs">
                  <div className="filter-input-group">
                    <label htmlFor="cr-min">Min CR</label>
                    <input
                      id="cr-min"
                      type="number"
                      min="0"
                      max="30"
                      step="0.125"
                      value={tempFilters.cr.min ?? ''}
                      onChange={(e) => setTempFilters(prev => ({
                        ...prev,
                        cr: { ...prev.cr, min: e.target.value ? parseFloat(e.target.value) : null }
                      }))}
                      placeholder="0"
                      className="filter-number-input"
                    />
                  </div>
                  <div className="filter-input-group">
                    <label htmlFor="cr-max">Max CR</label>
                    <input
                      id="cr-max"
                      type="number"
                      min="0"
                      max="30"
                      step="0.125"
                      value={tempFilters.cr.max ?? ''}
                      onChange={(e) => setTempFilters(prev => ({
                        ...prev,
                        cr: { ...prev.cr, max: e.target.value ? parseFloat(e.target.value) : null }
                      }))}
                      placeholder="30"
                      className="filter-number-input"
                    />
                  </div>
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
                <div className="filter-checkbox-group filter-size-grid">
                  {sizes.map(size => (
                    <label key={size.code} className="filter-checkbox-item" htmlFor={`size-${size.code}`}>
                      <input
                        id={`size-${size.code}`}
                        type="checkbox"
                        checked={tempFilters.sizes.includes(size.code)}
                        onChange={() => handleSizeToggle(size.code)}
                      />
                      <span className="filter-checkbox-label">{size.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Environment Filter */}
          <div className="filter-section">
            <div
              className="filter-section-header"
              onClick={() => toggleSection('environments')}
            >
              <span className="filter-section-title">
                {expandedSections.environments ? '▼' : '▶'} Environment
              </span>
              {tempFilters.environments?.length > 0 && (
                <span className="filter-active-badge">{tempFilters.environments.length}</span>
              )}
            </div>
            {expandedSections.environments && (
              <div className="filter-section-content">
                <div className="filter-checkbox-group">
                  {['arctic', 'coastal', 'desert', 'forest', 'grassland', 'hill', 'mountain', 'swamp', 'underdark', 'underwater', 'urban'].map(env => (
                    <label key={env} className="filter-checkbox-item" htmlFor={`env-${env}`}>
                      <input
                        id={`env-${env}`}
                        type="checkbox"
                        checked={tempFilters.environments?.includes(env) || false}
                        onChange={() => {
                          setTempFilters(prev => ({
                            ...prev,
                            environments: prev.environments?.includes(env)
                              ? prev.environments.filter(e => e !== env)
                              : [...(prev.environments || []), env]
                          }));
                        }}
                      />
                      <span className="filter-checkbox-label">
                        {env.charAt(0).toUpperCase() + env.slice(1)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Alignment Filter */}
          <div className="filter-section">
            <div
              className="filter-section-header"
              onClick={() => toggleSection('alignments')}
            >
              <span className="filter-section-title">
                {expandedSections.alignments ? '▼' : '▶'} Alignment
              </span>
              {tempFilters.alignments?.length > 0 && (
                <span className="filter-active-badge">{tempFilters.alignments.length}</span>
              )}
            </div>
            {expandedSections.alignments && (
              <div className="filter-section-content">
                <div className="filter-checkbox-group filter-alignment-grid">
                  {['L', 'N', 'C'].map(law => (
                    ['G', 'N', 'E'].map(good => {
                      const alignment = law + good;
                      if (alignment === 'NN') return null;
                      return (
                        <label key={alignment} className="filter-checkbox-item" htmlFor={`align-${alignment}`}>
                          <input
                            id={`align-${alignment}`}
                            type="checkbox"
                            checked={tempFilters.alignments?.includes(alignment) || false}
                            onChange={() => {
                              setTempFilters(prev => ({
                                ...prev,
                                alignments: prev.alignments?.includes(alignment)
                                  ? prev.alignments.filter(a => a !== alignment)
                                  : [...(prev.alignments || []), alignment]
                              }));
                            }}
                          />
                          <span className="filter-checkbox-label">{alignment}</span>
                        </label>
                      );
                    })
                  ))}
                  <label className="filter-checkbox-item" htmlFor="align-N">
                    <input
                      id="align-N"
                      type="checkbox"
                      checked={tempFilters.alignments?.includes('N') || false}
                      onChange={() => {
                        setTempFilters(prev => ({
                          ...prev,
                          alignments: prev.alignments?.includes('N')
                            ? prev.alignments.filter(a => a !== 'N')
                            : [...(prev.alignments || []), 'N']
                        }));
                      }}
                    />
                    <span className="filter-checkbox-label">N</span>
                  </label>
                  <label className="filter-checkbox-item filter-checkbox-full-width" htmlFor="align-unaligned">
                    <input
                      id="align-unaligned"
                      type="checkbox"
                      checked={tempFilters.includeUnaligned ?? true}
                      onChange={() => {
                        setTempFilters(prev => ({
                          ...prev,
                          includeUnaligned: !(prev.includeUnaligned ?? true)
                        }));
                      }}
                    />
                    <span className="filter-checkbox-label">Include Unaligned</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Tags & Keywords Filter */}
          <div className="filter-section">
            <div
              className="filter-section-header"
              onClick={() => toggleSection('tags')}
            >
              <span className="filter-section-title">
                {expandedSections.tags ? '▼' : '▶'} Tags & Keywords
              </span>
              {Object.values(tempFilters.tags || {}).some(v => v === true) && (
                <span className="filter-active-badge">
                  {Object.values(tempFilters.tags || {}).filter(v => v === true).length}
                </span>
              )}
            </div>
            {expandedSections.tags && (
              <div className="filter-section-content">
                <div className="filter-checkbox-group">
                  {[
                    { key: 'flying', label: 'Flying' },
                    { key: 'legendary', label: 'Legendary' },
                    { key: 'spellcaster', label: 'Spellcaster' },
                    { key: 'lairActions', label: 'Lair Actions' },
                    { key: 'regionalEffects', label: 'Regional Effects' },
                    { key: 'multiattack', label: 'Multiattack' },
                    { key: 'shapeChanger', label: 'Shapechanger' }
                  ].map(tag => (
                    <label key={tag.key} className="filter-checkbox-item" htmlFor={`tag-${tag.key}`}>
                      <input
                        id={`tag-${tag.key}`}
                        type="checkbox"
                        checked={tempFilters.tags?.[tag.key] || false}
                        onChange={() => {
                          setTempFilters(prev => ({
                            ...prev,
                            tags: {
                              ...(prev.tags || {}),
                              [tag.key]: !(prev.tags?.[tag.key] || false)
                            }
                          }));
                        }}
                      />
                      <span className="filter-checkbox-label">{tag.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Homebrew Filter */}
          <div className="filter-section">
            <div
              className="filter-section-header"
              onClick={() => toggleSection('homebrew')}
            >
              <span className="filter-section-title">
                {expandedSections.homebrew ? '▼' : '▶'} Homebrew
              </span>
              {tempFilters.homebrew !== 'include' && (
                <span className="filter-active-badge">✓</span>
              )}
            </div>
            {expandedSections.homebrew && (
              <div className="filter-section-content">
                <div className="filter-radio-group">
                  {[
                    { value: 'include', label: 'Include All' },
                    { value: 'only', label: 'Show Only Homebrew' },
                    { value: 'hide', label: 'Hide Homebrew' }
                  ].map(option => (
                    <label key={option.value} className="filter-radio-item" htmlFor={`homebrew-${option.value}`}>
                      <input
                        id={`homebrew-${option.value}`}
                        type="radio"
                        name="homebrew"
                        value={option.value}
                        checked={tempFilters.homebrew === option.value}
                        onChange={() => {
                          setTempFilters(prev => ({
                            ...prev,
                            homebrew: option.value
                          }));
                        }}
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

export default BestiaryFilterPanel;