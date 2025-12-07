import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getMonsterImageWithFallback } from '../../utils/monsterImageLoader';
import {
  loadSourceIndex,
  loadAllMonsters,
  loadMonstersBySource
} from '../../utils/monsterDataLoader';
import { parse5eToolsMonster, createEntityInstance } from '../../utils/monsterDataParser';
import { useGame } from '../../context/GameContext';
import './BestiaryBrowser.css';

const BestiaryBrowser = ({ onSelectMonster, onClose }) => {
  const { dispatch } = useGame();
  const [monsters, setMonsters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonster, setSelectedMonster] = useState(null);
  const [availableSources, setAvailableSources] = useState([]);
  const [filters, setFilters] = useState({
    type: 'all',
    size: 'all',
    cr: 'all',
    source: 'all'
  });

  // Virtual scrolling state
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const containerRef = useRef(null);
  const itemHeight = 80; // Height for each monster list item

  useEffect(() => {
    loadMonsters();
  }, []);

  // Enhanced container height calculation with better initialization
  useEffect(() => {
    const calculateContainerHeight = () => {
      if (containerRef.current) {
        console.log('[BestiaryBrowser] Calculating container height...');
        // Try multiple methods to get height
        let height = 0;
        
        // Method 1: getBoundingClientRect
        const rect = containerRef.current.getBoundingClientRect();
        console.log('[BestiaryBrowser] getBoundingClientRect height:', rect.height);
        if (rect.height > 0) {
          height = rect.height;
        } else {
          // Method 2: clientHeight
          height = containerRef.current.clientHeight;
          console.log('[BestiaryBrowser] clientHeight:', height);
          
          // Method 3: offsetHeight
          if (height === 0) {
            height = containerRef.current.offsetHeight;
            console.log('[BestiaryBrowser] offsetHeight:', height);
          }
          
          // Method 4: Estimate from parent
          if (height === 0 && containerRef.current.parentElement) {
            const parentRect = containerRef.current.parentElement.getBoundingClientRect();
            const siblingElements = Array.from(containerRef.current.parentElement.children);
            const siblingIndex = siblingElements.indexOf(containerRef.current);
            
            // Estimate height as parent's height minus other elements
            let usedHeight = 0;
            siblingElements.forEach((sibling, index) => {
              if (index !== siblingIndex) {
                const siblingRect = sibling.getBoundingClientRect();
                usedHeight += siblingRect.height;
              }
            });
            
            height = Math.max(parentRect.height - usedHeight - 40, 200); // 40px for padding/margins
            console.log('[BestiaryBrowser] Estimated from parent:', height);
          }
          
          // Fallback
          if (height === 0) {
            height = 300; // Default fallback
            console.log('[BestiaryBrowser] Using fallback height:', height);
          }
        }
        
        height = Math.max(height, 200); // Ensure minimum height
        console.log('[BestiaryBrowser] Final calculated height:', height);
        
        if (height !== containerHeight) {
          setContainerHeight(height);
        }
      }
    };

    // Force calculation multiple times to catch different layout stages
    const scheduleCalculation = (delay = 0) => {
      setTimeout(() => {
        calculateContainerHeight();
      }, delay);
    };

    // Multiple attempts with different delays
    calculateContainerHeight(); // Immediate
    scheduleCalculation(16);    // After next frame
    scheduleCalculation(50);    // After layout
    scheduleCalculation(100);   // After paint
    scheduleCalculation(200);   // Final attempt
    scheduleCalculation(500);   // Safety net

    // Set up ResizeObserver for dynamic height updates
    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const height = Math.max(entry.contentRect.height, 200);
          setContainerHeight(height);
        }
      });
      
      if (containerRef.current) {
        resizeObserver.observe(containerRef.current);
      }
    }

    // Fallback to window resize listener
    const handleResize = () => {
      calculateContainerHeight();
    };

    // Also recalculate when window gains focus (like when switching back to tab)
    const handleFocus = () => {
      setTimeout(calculateContainerHeight, 100);
    };

    // Handle visibility change (when switching tabs)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        setTimeout(calculateContainerHeight, 100);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Recalculate height when loading completes
  useEffect(() => {
    if (!loading) {
      const recalcAfterLoad = () => {
        setTimeout(() => {
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            if (rect.height > 0) {
              setContainerHeight(Math.max(rect.height, 200));
            }
          }
        }, 100);
      };
      
      recalcAfterLoad();
    }
  }, [loading]);

  // Debug logging for state changes
  useEffect(() => {
    console.log('[BestiaryBrowser] Container height changed:', containerHeight);
  }, [containerHeight]);

  useEffect(() => {
    console.log('[BestiaryBrowser] Scroll top changed:', scrollTop);
  }, [scrollTop]);

  const loadMonsters = async () => {
    try {
      setLoading(true);
      
      // Try to load from new structure first
      try {
        const sourceIndex = await loadSourceIndex();
        
        if (sourceIndex && sourceIndex.sources && Object.keys(sourceIndex.sources).length > 0) {
          // New structure available - load all monsters
          const allMonsters = await loadAllMonsters();
          setMonsters(allMonsters);
          
          // Set available sources for filter
          const sources = Object.keys(sourceIndex.sources).map(code => ({
            code,
            name: sourceIndex.sources[code].name
          }));
          setAvailableSources(sources);
        } else {
          // Fall back to legacy structure
          await loadLegacyMonsters();
        }
      } catch (error) {
        console.warn('New monster structure not available, falling back to legacy:', error);
        await loadLegacyMonsters();
      }
    } catch (error) {
      console.error('Failed to load monsters:', error);
      setMonsters([]);
    } finally {
      setLoading(false);
    }
  };

  const loadLegacyMonsters = async () => {
    try {
      const response = await fetch('/assets/5etools-src/data/bestiary/bestiary-mm.json');
      const data = await response.json();
      setMonsters(data.monster || []);
      setAvailableSources([{ code: 'MM', name: 'Monster Manual' }]);
    } catch (error) {
      console.error('Failed to load legacy monsters:', error);
      setMonsters([]);
    }
  };

  const filteredMonsters = useMemo(() => {
    return monsters.filter(monster => {
      const matchesSearch = monster.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filters.type === 'all' || monster.type?.type === filters.type || monster.type === filters.type;
      const matchesSize = filters.size === 'all' || monster.size?.includes(filters.size);
      const matchesCR = filters.cr === 'all' || monster.cr?.toString() === filters.cr;
      const matchesSource = filters.source === 'all' || monster.source === filters.source;

      return matchesSearch && matchesType && matchesSize && matchesCR && matchesSource;
    });
  }, [monsters, searchTerm, filters]);

  const uniqueTypes = useMemo(() => {
    const types = new Set();
    monsters.forEach(m => {
      if (m.type?.type) types.add(m.type.type);
      else if (typeof m.type === 'string') types.add(m.type);
    });
    return Array.from(types).sort();
  }, [monsters]);

  const uniqueSources = useMemo(() => {
    return availableSources.sort((a, b) => a.name.localeCompare(b.name));
  }, [availableSources]);

  const uniqueSizes = useMemo(() => {
    const sizes = new Set();
    monsters.forEach(m => {
      if (Array.isArray(m.size)) {
        m.size.forEach(s => sizes.add(s));
      }
    });
    return Array.from(sizes).sort();
  }, [monsters]);

  // Virtual scrolling calculations
  const calculateVisibleRange = useCallback((filteredMonstersLength) => {
    const buffer = 5;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const visibleCount = Math.ceil(containerHeight / itemHeight) + (buffer * 2);
    const endIndex = Math.min(filteredMonstersLength, startIndex + visibleCount);
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight]);

  const getItemOffset = useCallback((index) => {
    return index * itemHeight;
  }, [itemHeight]);

  const getCRDisplay = (cr) => {
    if (!cr) return '0';
    const crMap = {
      '0.125': '1/8',
      '0.25': '1/4',
      '0.5': '1/2'
    };
    return crMap[cr] || cr.toString();
  };

  const getSizeDisplay = (size) => {
    const sizeMap = {
      'T': 'Tiny',
      'S': 'Small',
      'M': 'Medium',
      'L': 'Large',
      'H': 'Huge',
      'G': 'Gargantuan'
    };
    if (Array.isArray(size)) {
      return size.map(s => sizeMap[s] || s).join(', ');
    }
    return sizeMap[size] || size;
  };

  const getTypeDisplay = (type) => {
    if (typeof type === 'string') return type;
    if (type?.type) {
      const tags = type.tags?.join(', ') || '';
      return tags ? `${type.type} (${tags})` : type.type;
    }
    return 'Unknown';
  };

  const getSourceDisplay = (sourceCode) => {
    const sourceInfo = availableSources.find(s => s.code === sourceCode);
    return sourceInfo ? sourceInfo.name : sourceCode;
  };

  const handleMonsterSelect = (monster) => {
    setSelectedMonster(monster);
  };

  const handleAddToMap = () => {
    if (selectedMonster && onSelectMonster) {
      onSelectMonster(selectedMonster);
      onClose?.();
    }
  };

  const handleViewCharacterSheet = (monster) => {
    const template = parse5eToolsMonster(monster);
    const instance = createEntityInstance(template.id, template);
    
    // Add template and instance to context
    dispatch({ type: 'ADD_ENTITY_TEMPLATE', payload: { id: template.id, template } });
    dispatch({ type: 'ADD_ENTITY_INSTANCE', payload: { id: instance.id, instance } });
    
    // Open character sheet
    dispatch({
      type: 'OPEN_CHARACTER_SHEET',
      payload: {
        instanceId: instance.id,
        position: { x: 200, y: 100 }
      }
    });
  };

  const renderMonsterDetails = () => {
    if (!selectedMonster) {
      return (
        <div className="no-selection">
          <p className="fablecraft-text-secondary">Select a monster to view details</p>
        </div>
      );
    }

    const monster = selectedMonster;

    return (
      <div className="monster-details fablecraft-scrollbar">
        <div className="monster-header">
          <div className="monster-portrait">
            <img src={getMonsterImageWithFallback(monster)} alt={monster.name} />
          </div>
          <div className="monster-header-info">
            <h2 className="dnd-fantasy-header">{monster.name}</h2>
            <div className="monster-subtitle fablecraft-text-secondary">
              {getSizeDisplay(monster.size)} {getTypeDisplay(monster.type)}
              {monster.alignment && <span> • {monster.alignment.join(' ')}</span>}
            </div>
            {monster.source && (
              <div className="monster-source-badge">
                {getSourceDisplay(monster.source)}
              </div>
            )}
          </div>
        </div>

        <div className="dnd-divider"></div>

        <div className="monster-stats-row">
          <div className="stat-item">
            <span className="stat-label">AC</span>
            <span className="stat-value">{Array.isArray(monster.ac) ? monster.ac[0] : monster.ac}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">HP</span>
            <span className="stat-value">{monster.hp?.average || 0}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Speed</span>
            <span className="stat-value">{monster.speed?.walk || 30} ft.</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">CR</span>
            <span className="stat-value">{getCRDisplay(monster.cr)}</span>
          </div>
        </div>

        <div className="dnd-divider"></div>

        <div className="ability-scores-grid">
          <div className="ability-score-item">
            <div className="ability-label">STR</div>
            <div className="ability-value">{monster.str || 10}</div>
            <div className="ability-mod">({Math.floor(((monster.str || 10) - 10) / 2) >= 0 ? '+' : ''}{Math.floor(((monster.str || 10) - 10) / 2)})</div>
          </div>
          <div className="ability-score-item">
            <div className="ability-label">DEX</div>
            <div className="ability-value">{monster.dex || 10}</div>
            <div className="ability-mod">({Math.floor(((monster.dex || 10) - 10) / 2) >= 0 ? '+' : ''}{Math.floor(((monster.dex || 10) - 10) / 2)})</div>
          </div>
          <div className="ability-score-item">
            <div className="ability-label">CON</div>
            <div className="ability-value">{monster.con || 10}</div>
            <div className="ability-mod">({Math.floor(((monster.con || 10) - 10) / 2) >= 0 ? '+' : ''}{Math.floor(((monster.con || 10) - 10) / 2)})</div>
          </div>
          <div className="ability-score-item">
            <div className="ability-label">INT</div>
            <div className="ability-value">{monster.int || 10}</div>
            <div className="ability-mod">({Math.floor(((monster.int || 10) - 10) / 2) >= 0 ? '+' : ''}{Math.floor(((monster.int || 10) - 10) / 2)})</div>
          </div>
          <div className="ability-score-item">
            <div className="ability-label">WIS</div>
            <div className="ability-value">{monster.wis || 10}</div>
            <div className="ability-mod">({Math.floor(((monster.wis || 10) - 10) / 2) >= 0 ? '+' : ''}{Math.floor(((monster.wis || 10) - 10) / 2)})</div>
          </div>
          <div className="ability-score-item">
            <div className="ability-label">CHA</div>
            <div className="ability-value">{monster.cha || 10}</div>
            <div className="ability-mod">({Math.floor(((monster.cha || 10) - 10) / 2) >= 0 ? '+' : ''}{Math.floor(((monster.cha || 10) - 10) / 2)})</div>
          </div>
        </div>

        <div className="dnd-divider"></div>

        {monster.save && (
          <div className="monster-info-section">
            <strong className="info-label">Saving Throws:</strong>
            <span className="info-value">{Object.entries(monster.save).map(([k, v]) => `${k.toUpperCase()} +${v}`).join(', ')}</span>
          </div>
        )}

        {monster.skill && (
          <div className="monster-info-section">
            <strong className="info-label">Skills:</strong>
            <span className="info-value">{Object.entries(monster.skill).map(([k, v]) => `${k} +${v}`).join(', ')}</span>
          </div>
        )}

        {monster.senses && (
          <div className="monster-info-section">
            <strong className="info-label">Senses:</strong>
            <span className="info-value">{Array.isArray(monster.senses) ? monster.senses.join(', ') : monster.senses}</span>
          </div>
        )}

        {monster.languages && (
          <div className="monster-info-section">
            <strong className="info-label">Languages:</strong>
            <span className="info-value">{Array.isArray(monster.languages) ? monster.languages.join(', ') : monster.languages}</span>
          </div>
        )}

        {monster.trait && (
          <div className="monster-abilities-section">
            <h4 className="section-header">Traits</h4>
            {monster.trait.map((trait, idx) => (
              <div key={idx} className="ability-entry">
                <strong className="ability-name">{trait.name}.</strong>
                <span className="ability-text"> {trait.entries?.join(' ')}</span>
              </div>
            ))}
          </div>
        )}

        {monster.action && (
          <div className="monster-abilities-section">
            <h4 className="section-header">Actions</h4>
            {monster.action.map((action, idx) => (
              <div key={idx} className="ability-entry">
                <strong className="ability-name">{action.name}.</strong>
                <span className="ability-text"> {action.entries?.join(' ')}</span>
              </div>
            ))}
          </div>
        )}

        {monster.legendary && (
          <div className="monster-abilities-section">
            <h4 className="section-header">Legendary Actions</h4>
            {monster.legendary.map((action, idx) => (
              <div key={idx} className="ability-entry">
                <strong className="ability-name">{action.name}.</strong>
                <span className="ability-text"> {action.entries?.join(' ')}</span>
              </div>
            ))}
          </div>
        )}

        <div className="monster-actions">
          <button className="fablecraft-button view-sheet-button" onClick={() => handleViewCharacterSheet(selectedMonster)}>
            📋 View Character Sheet
          </button>
          <button className="fablecraft-button" onClick={handleAddToMap}>
            Add to Map
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="bestiary-overlay" onClick={onClose}>
      <div className="bestiary-modal fablecraft-glass-elevated" onClick={(e) => e.stopPropagation()}>
        <div className="bestiary-header">
          <h2 className="dnd-fantasy-header">Monster Compendium</h2>
          <button className="close-button fablecraft-button" onClick={onClose}>✕</button>
        </div>

        <div className="bestiary-content">
          <div className="bestiary-sidebar fablecraft-glass">
            <div className="search-section">
              <input
                type="text"
                className="fablecraft-input"
                placeholder="Search monsters..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="filters-section">
              <div className="filter-group">
                <label className="filter-label">Type</label>
                <select
                  className="fablecraft-input"
                  value={filters.type}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                >
                  <option value="all">All Types</option>
                  {uniqueTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label">Size</label>
                <select
                  className="fablecraft-input"
                  value={filters.size}
                  onChange={(e) => setFilters({ ...filters, size: e.target.value })}
                >
                  <option value="all">All Sizes</option>
                  {uniqueSizes.map(size => (
                    <option key={size} value={size}>{getSizeDisplay(size)}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label">Challenge Rating</label>
                <select
                  className="fablecraft-input"
                  value={filters.cr}
                  onChange={(e) => setFilters({ ...filters, cr: e.target.value })}
                >
                  <option value="all">All CRs</option>
                  {[0, 0.125, 0.25, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 30].map(cr => (
                    <option key={cr} value={cr}>{getCRDisplay(cr)}</option>
                  ))}
                </select>
              </div>

              {availableSources.length > 1 && (
                <div className="filter-group">
                  <label className="filter-label">Source</label>
                  <select
                    className="fablecraft-input"
                    value={filters.source}
                    onChange={(e) => setFilters({ ...filters, source: e.target.value })}
                  >
                    <option value="all">All Sources</option>
                    {uniqueSources.map(source => (
                      <option key={source.code} value={source.code}>{source.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="monster-list fablecraft-scrollbar" ref={containerRef} onScroll={(e) => {
              const newScrollTop = e.target.scrollTop;
              console.log('[BestiaryBrowser] Scroll event - scrollTop:', newScrollTop);
              setScrollTop(newScrollTop);
            }}>
              {loading ? (
                <div className="loading-state">Loading monsters...</div>
              ) : filteredMonsters.length === 0 ? (
                <div className="empty-state">No monsters found</div>
              ) : (
                <div style={{
                  height: filteredMonsters.length * itemHeight,
                  position: 'relative'
                }}>
                  {(() => {
                    // Calculate visible range with robust fallback for containerHeight
                    const effectiveContainerHeight = containerHeight > 0 ? containerHeight : 300; // Fallback to reasonable height
                    const buffer = 5;
                    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
                    // Ensure we always show at least 5 items even with tiny container height
                    const minVisibleCount = Math.max(5, Math.ceil(effectiveContainerHeight / itemHeight));
                    const visibleCount = minVisibleCount + (buffer * 2);
                    const endIndex = Math.min(filteredMonsters.length, startIndex + visibleCount);
                    const visibleMonsters = filteredMonsters.slice(startIndex, endIndex);
                    
                    console.log('[BestiaryBrowser] Virtual scroll calc:', {
                      filteredMonstersLength: filteredMonsters.length,
                      containerHeight,
                      effectiveContainerHeight,
                      scrollTop,
                      itemHeight,
                      startIndex,
                      endIndex,
                      visibleCount,
                      visibleMonstersLength: visibleMonsters.length
                    });
                    
                    // Always render at least some items to ensure scrollability
                    const monstersToRender = visibleMonsters.length === 0 && filteredMonsters.length > 0
                      ? filteredMonsters.slice(0, Math.min(10, filteredMonsters.length))
                      : visibleMonsters;

                    return monstersToRender.map((monster, idx) => {
                      const actualIndex = visibleMonsters.length === 0 && filteredMonsters.length > 0 ? idx : startIndex + idx;
                      const topOffset = actualIndex * itemHeight;

                      return (
                        <div
                          key={`${monster.name}-${monster.source}-${actualIndex}`}
                          className={`monster-list-item ${selectedMonster?.name === monster.name ? 'selected' : ''}`}
                          onClick={() => handleMonsterSelect(monster)}
                          style={{
                            position: 'absolute',
                            top: topOffset,
                            left: 0,
                            right: 0,
                            height: itemHeight,
                            width: '100%'
                          }}
                        >
                          <div className="monster-list-icon">
                            <img src={getMonsterImageWithFallback(monster)} alt={monster.name} />
                          </div>
                          <div className="monster-list-content">
                            <div className="monster-list-name">{monster.name}</div>
                            <div className="monster-list-info">
                              CR {getCRDisplay(monster.cr)} • {getSizeDisplay(monster.size)} {getTypeDisplay(monster.type).split(' ')[0]}
                              {monster.source && availableSources.length > 1 && (
                                <span className="monster-list-source"> • {monster.source}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          </div>

          <div className="bestiary-main">
            {renderMonsterDetails()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BestiaryBrowser;