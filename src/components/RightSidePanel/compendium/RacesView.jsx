import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { loadAllRaces } from '../../../utils/raceDataLoader';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import RaceFilterPanel from './RaceFilterPanel';
import { getDefaultRaceFilters, applyRaceFilters } from '../../../utils/raceFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import { useDragScroll } from '../../../hooks/useDragScroll';
import './CompendiumView.css';

const RacesView = ({ onPinWindow, pinnedWindows = [] }) => {
  const [races, setRaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRace, setExpandedRace] = useState(null);
  const [viewMode, setViewMode] = useState('compact');
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Virtual scrolling state
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400); // Initialize with reasonable default
  const containerRef = useRef(null);
  const itemHeight = 60;

  // Initialize drag-to-scroll for races list
  const racesScroll = useDragScroll({
    containerRef: containerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => console.log('Races list drag started'),
    onDragEnd: () => console.log('Races list drag ended'),
    onScroll: ({ scrollTop }) => setScrollTop(scrollTop)
  });

  // Load filters from localStorage
  const [filters, setFilters] = useState(() => {
    try {
      const savedFilters = localStorage.getItem('raceFilters');
      if (savedFilters) {
        const parsed = JSON.parse(savedFilters);
        // Merge with defaults to ensure all properties exist
        return { ...getDefaultRaceFilters(), ...parsed };
      }
    } catch (error) {
      console.error('Failed to load saved filters:', error);
    }
    return getDefaultRaceFilters();
  });

  // Save filters to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('raceFilters', JSON.stringify(filters));
    } catch (error) {
      console.error('Failed to save filters:', error);
    }
  }, [filters]);

  // Initialize container height with multiple strategies - same as BestiaryPanel
  useEffect(() => {
    // Strategy 1: Set immediate fallback to prevent 0 state
    const immediateHeight = Math.max(window.innerHeight * 0.6, 400);
    setContainerHeight(immediateHeight);
    
    // Strategy 2: Use requestAnimationFrame for DOM-ready calculation
    const calculateWhenDOMReady = () => {
      requestAnimationFrame(() => {
        if (containerRef.current) {
          let measuredHeight = 0;
          
          try {
            const rect = containerRef.current.getBoundingClientRect();
            measuredHeight = rect.height || containerRef.current.clientHeight || containerRef.current.offsetHeight;
          } catch (e) {
            // Ignore measurement errors
          }
          
          if (measuredHeight > 0 && measuredHeight !== containerHeight) {
            setContainerHeight(measuredHeight);
          }
        }
      });
    };
    
    // Strategy 3: Delayed calculation for layout completion
    const calculateAfterLayout = () => {
      setTimeout(() => {
        if (containerRef.current) {
          let measuredHeight = 0;
          
          try {
            // Try multiple measurement methods
            const rect = containerRef.current.getBoundingClientRect();
            measuredHeight = rect.height;
            
            if (measuredHeight === 0) {
              measuredHeight = containerRef.current.clientHeight;
            }
            if (measuredHeight === 0) {
              measuredHeight = containerRef.current.offsetHeight;
            }
            
            // If still 0, estimate from parent
            if (measuredHeight === 0 && containerRef.current.parentElement) {
              const parentRect = containerRef.current.parentElement.getBoundingClientRect();
              measuredHeight = Math.max(parentRect.height - 100, 300);
            }
          } catch (e) {
            // Fallback to immediate height
            measuredHeight = immediateHeight;
          }
          
          if (measuredHeight > 0 && measuredHeight !== containerHeight) {
            setContainerHeight(measuredHeight);
          }
        }
      }, 100);
    };
    
    // Execute all strategies
    calculateWhenDOMReady();
    calculateAfterLayout();
    
    // Additional attempts with increasing delays
    setTimeout(calculateAfterLayout, 300);
    setTimeout(calculateAfterLayout, 600);

    // Set up ResizeObserver for dynamic updates
    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const height = Math.max(entry.contentRect.height, 200);
          if (height !== containerHeight && height > 0) {
            setContainerHeight(height);
          }
        }
      });
      
      resizeObserver.observe(containerRef.current);
    }

    // Window resize handler
    const handleResize = () => {
      const newHeight = Math.max(window.innerHeight * 0.6, 400);
      if (newHeight !== containerHeight) {
        setContainerHeight(newHeight);
      }
    };
    
    window.addEventListener('resize', handleResize);

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Load races
  useEffect(() => {
    loadRacesData();
  }, []);

  const loadRacesData = async () => {
    try {
      setLoading(true);
      const allRaces = await loadAllRaces();
      setRaces(allRaces);
    } catch (error) {
      console.error('Failed to load races:', error);
      setRaces([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter races with combined search
  const filteredRaces = useMemo(() => {
    const filtersWithSearch = { ...filters, search: searchTerm || filters.search };
    return applyRaceFilters(races, filtersWithSearch);
  }, [races, searchTerm, filters]);

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    return getActiveFilterCount(filters, getDefaultRaceFilters());
  }, [filters]);

  // Virtual scrolling calculations
  const calculateVisibleRange = useCallback((filteredRacesLength) => {
    const buffer = 10;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const visibleCount = Math.ceil(containerHeight / itemHeight) + (buffer * 2);
    const endIndex = Math.min(filteredRacesLength, startIndex + visibleCount);
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight]);

  const getItemOffset = useCallback((index) => {
    return index * itemHeight;
  }, [itemHeight]);

  const handleRaceClick = (race) => {
    const raceId = `${race.name}-${race.source}`;
    const expandedId = expandedRace ? `${expandedRace.name}-${expandedRace.source}` : null;
    const newExpanded = expandedId === raceId ? null : race;
    setExpandedRace(newExpanded);
  };

  const handleDragStart = (e, race) => {
    console.log('🎯 Race drag start triggered for:', race.name);
    
    const payload = {
      type: 'COMPENDIUM_RACE',
      data: race // Pass the complete race object with all properties needed by bonus engine
    };
    
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
    
    // Store globally for fallback mechanism
    window.globalDragData = JSON.stringify(payload);
    console.log('🎯 Race drag data stored globally:', JSON.stringify(payload));
    
    // Add visual feedback
    e.target.style.opacity = '0.5';
    
    console.log('🎯 Race drag data set:', payload);
  };

  const handleDragEnd = (e) => {
    console.log('🎯 Race drag ended');
    if (e.target) {
      e.target.style.opacity = '1';
    }
    // Clear global drag data after a short delay
    setTimeout(() => {
      window.globalDragData = null;
      console.log('🎯 Race global drag data cleared');
    }, 100);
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
    return sizeMap[size] || size;
  };

  if (loading) {
    return (
      <div className="compendium-view">
        <div className="compendium-search-section">
          <div className="compendium-search-input skeleton-input"></div>
        </div>
        <div className="compendium-filters-section">
          <div className="compendium-filter-button skeleton-button">⚙ Filters</div>
        </div>
        <div className="compendium-loading">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</div>
            <div>Loading Races...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="compendium-view">
      <div className="compendium-search-section">
        <input
          type="text"
          className="compendium-search-input"
          placeholder="Search races..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="compendium-filters-section">
        <button
          className="compendium-filter-button"
          onClick={() => setIsFilterPanelOpen(true)}
        >
          ⚙ Filters
          {activeFilterCount > 0 && (
            <span className="filter-active-indicator"> ({activeFilterCount})</span>
          )}
        </button>
        <button
          className="compendium-view-toggle"
          onClick={() => setViewMode(viewMode === 'compact' ? 'card' : 'compact')}
          title={`Switch to ${viewMode === 'compact' ? 'card' : 'compact'} view`}
        >
          {viewMode === 'compact' ? '▦' : '☰'}
        </button>
      </div>

      <div className="compendium-item-list fablecraft-scrollbar" ref={containerRef} onScroll={(e) => setScrollTop(e.target.scrollTop)}>
        {filteredRaces.length === 0 ? (
          <div className="compendium-empty-state">No races found</div>
        ) : (
          <div style={{
            height: filteredRaces.length * itemHeight,
            position: 'relative'
          }}>
            {(() => {
              // Calculate visible range with robust fallback for containerHeight
              const effectiveContainerHeight = containerHeight > 0 ? containerHeight : 300; // Fallback to reasonable height
              const buffer = 10;
              const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
              // Ensure we always show at least 5 items even with tiny container height
              const minVisibleCount = Math.max(5, Math.ceil(effectiveContainerHeight / itemHeight));
              const visibleCount = minVisibleCount + (buffer * 2);
              const endIndex = Math.min(filteredRaces.length, startIndex + visibleCount);
              const visibleItems = filteredRaces.slice(startIndex, endIndex);
              
              // Always render at least some items to ensure scrollability
              const itemsToRender = visibleItems.length === 0 && filteredRaces.length > 0
                ? filteredRaces.slice(0, Math.min(10, filteredRaces.length))
                : visibleItems;

              return itemsToRender.map((race, idx) => {
                const actualIndex = visibleItems.length === 0 && filteredRaces.length > 0 ? idx : startIndex + idx;
                const isExpanded = expandedRace ? `${expandedRace.name}-${expandedRace.source}` === `${race.name}-${race.source}` : false;
                const topOffset = actualIndex * itemHeight;

                return (
                  <div
                    key={`${race.name}-${race.source}-${actualIndex}`}
                    className={`compendium-item ${isExpanded ? 'expanded' : ''}`}
                    style={{
                      position: 'absolute',
                      top: topOffset,
                      left: 0,
                      right: 0,
                      height: isExpanded ? 'auto' : itemHeight,
                      minHeight: itemHeight,
                      width: '100%',
                      zIndex: isExpanded ? 10 : 1
                    }}
                  >
                    <div
                      className="compendium-item-header"
                      onClick={() => handleRaceClick(race)}
                    >
                      <div
                        className="compendium-item-icon"
                        draggable="true"
                        onDragStart={(e) => handleDragStart(e, race)}
                        onDragEnd={handleDragEnd}
                        style={{ cursor: 'grab' }}
                      >
                        👤
                      </div>
                      <div className="compendium-item-info">
                        <div className="compendium-item-name">{race.name}</div>
                        <div className="compendium-item-stats">
                          {getSizeDisplay(race.size)} • Speed: {race.speed?.walk || 30} ft
                        </div>
                      </div>
                      {isExpanded && (
                        <button
                          className="compendium-info-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItem(race);
                          }}
                          title="View Information"
                        >
                          ℹ️
                        </button>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="compendium-item-details">
                        <div className="spell-details-grid">
                          <div className="spell-detail-item">
                            <span className="detail-label">Size</span>
                            <span className="detail-value">{getSizeDisplay(race.size)}</span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Speed</span>
                            <span className="detail-value">{race.speed?.walk || 30} ft</span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Ability Scores</span>
                            <span className="detail-value">
                              {(() => {
                                // Handle races with ability field
                                if (race.ability && race.ability.length > 0) {
                                  return race.ability.map((abilityEntry, idx) => {
                                    // Handle choice-based ability bonuses
                                    if (abilityEntry.choose) {
                                      const { from, count, amount, weighted } = abilityEntry.choose;
                                      if (weighted) {
                                        // e.g., "Choose +2 and +1"
                                        const amounts = Object.keys(weighted).map(amt => `+${amt}`).join(' and ');
                                        return `Flexible (${amounts})`;
                                      } else if (from && count) {
                                        // e.g., "Choose 1: +1 to any"
                                        return `Choose ${count}: +${amount || 1}`;
                                      }
                                      return 'Flexible';
                                    }
                                    
                                    // Handle fixed ability bonuses
                                    return Object.entries(abilityEntry)
                                      .filter(([key]) => ['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(key))
                                      .map(([key, val]) => `${key.toUpperCase()} +${val}`)
                                      .join(', ');
                                  }).filter(Boolean).join(', ');
                                }
                                
                                // Handle 2024 PHB races without ability field (origin-based)
                                if (race.source === 'XPHB' || race.source === 'VRGR' || race.source === 'MPMM') {
                                  return 'Origin-based (+2, +1)';
                                }
                                
                                // Fallback for races without ability scores
                                return 'None';
                              })()}
                            </span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Source</span>
                            <span className="detail-value">{race.source}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        )}
      </div>

      {selectedItem && !pinnedWindows.some(w => w.id === `races-${selectedItem.name}`) && (
        <CompendiumItemWindow
          item={selectedItem}
          category="races"
          onClose={() => setSelectedItem(null)}
          onPinWindow={(isPinned) => onPinWindow && onPinWindow(selectedItem, 'races', isPinned)}
        />
      )}

      {isFilterPanelOpen && (
        <RaceFilterPanel
          filters={filters}
          setFilters={setFilters}
          races={races}
          onClose={() => setIsFilterPanelOpen(false)}
          isOpen={isFilterPanelOpen}
        />
      )}
    </div>
  );
};

export default RacesView;