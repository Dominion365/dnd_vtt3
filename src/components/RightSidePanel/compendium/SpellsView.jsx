import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { loadAllSpells } from '../../../utils/spellDataLoader';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import { formatDuration } from '../../../utils/5etoolsTransformers';
import { getSpellImage } from '../../../utils/compendiumImageLoader';
import { getSpellIcon } from '../../../config/spellIconMapping';
import { useDragScroll } from '../../../hooks/useDragScroll';
import SpellFilterPanel from './SpellFilterPanel';
import { getDefaultSpellFilters, applySpellFilters } from '../../../utils/spellFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import DraggableItem from '../../shared/DraggableItem';
import './CompendiumView.css';

const SpellsView = ({ onPinWindow, pinnedWindows = [] }) => {
  const [spells, setSpells] = useState([]);
 const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedSpell, setExpandedSpell] = useState(null);
  const [selectedSpell, setSelectedSpell] = useState(null);
  const [viewMode, setViewMode] = useState('compact'); // 'compact' or 'card'
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [spellImages, setSpellImages] = useState({});
  const [sourceNames, setSourceNames] = useState({});

  // Virtual scrolling state
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400); // Initialize with reasonable default
  const containerRef = useRef(null);
  const itemHeight = 60;

  // Initialize drag-to-scroll for spells list
  const spellsScroll = useDragScroll({
    containerRef: containerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => {},
    onDragEnd: () => {},
    onScroll: ({ scrollTop }) => setScrollTop(scrollTop)
  });

  // Load filters from localStorage
  const [filters, setFilters] = useState(() => {
    try {
      const savedFilters = localStorage.getItem('spellFilters');
      if (savedFilters) {
        const parsed = JSON.parse(savedFilters);
        // Merge with defaults to ensure all properties exist
        return { ...getDefaultSpellFilters(), ...parsed };
      }
    } catch (error) {
      console.error('Failed to load saved filters:', error);
    }
    return getDefaultSpellFilters();
  });

  // Save filters to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('spellFilters', JSON.stringify(filters));
    } catch (error) {
      console.error('Failed to save filters:', error);
    }
  }, [filters]);

  // Load source names for sourcebook attribution
  useEffect(() => {
    const loadSourceNames = async () => {
      try {
        const response = await fetch('/assets/compendium/data/spells/sources.json');
        if (!response.ok) throw new Error('Sources file not found');
        
        const text = await response.text();
        // Check if the response is actually JSON before parsing
        if (text.trim().startsWith('{')) {
          const data = JSON.parse(text);
          const names = {};
          Object.entries(data.sources || {}).forEach(([code, info]) => {
            names[code] = info.name;
          });
          setSourceNames(names);
        } else {
          throw new Error('Response is not JSON');
        }
      } catch (err) {
        // Sources file not found or invalid JSON, use codes as display names
        console.warn('Sources file not available, using source codes as display names', err);
        // Set empty source names, will fallback to using source codes directly
        setSourceNames({});
      }
    };

    loadSourceNames();
  }, []);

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

 // Load spells
 useEffect(() => {
   loadSpellsData();
 }, []);

  const loadSpellsData = async () => {
    try {
      setLoading(true);
      const allSpells = await loadAllSpells();
      setSpells(allSpells);
    } catch (error) {
      console.error('Failed to load spells:', error);
      setSpells([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter spells using the comprehensive filter logic
  const filteredSpells = useMemo(() => {
    // Combine search term with filters
    const combinedFilters = {
      ...filters,
      search: searchTerm || filters.search
    };
    
    return applySpellFilters(spells, combinedFilters);
  }, [spells, searchTerm, filters]);

  // Load spell images when filteredSpells change
  useEffect(() => {
    const loadSpellImages = async () => {
      const newSpellImages = {};
      const batchSize = 15;
      
      for (let i = 0; i < filteredSpells.length; i += batchSize) {
        const batch = filteredSpells.slice(i, i + batchSize);
        const batchPromises = batch.map(async (spell) => {
          const image = await getSpellImage(spell);
          newSpellImages[`${spell.name}-${spell.source}`] = image;
        });
        
        await Promise.all(batchPromises);
        
        // Update state after each batch to show progressive loading
        setSpellImages(prevImages => ({
          ...prevImages,
          ...newSpellImages
        }));
        
        // Add small delay between batches to prevent overwhelming the browser
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    };

    if (filteredSpells.length > 0) {
      loadSpellImages();
    }
  }, [filteredSpells]);

  // Virtual scrolling calculations
  const calculateVisibleRange = useCallback((filteredSpellsLength) => {
    const buffer = 10;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const visibleCount = Math.ceil(containerHeight / itemHeight) + (buffer * 2);
    const endIndex = Math.min(filteredSpellsLength, startIndex + visibleCount);
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight]);

  const getItemOffset = useCallback((index) => {
    return index * itemHeight;
  }, [itemHeight]);

  const handleSpellClick = (spell) => {
    const newExpanded = expandedSpell?.name === spell.name ? null : spell;
    setExpandedSpell(newExpanded);
  };

  const handleViewInfo = (spell) => {
    setSelectedSpell(spell);
  };

  const handleDragStart = (e, spell) => {
    const payload = {
      type: 'COMPENDIUM_SPELL',
      data: {
        name: spell.name,
        level: spell.level,
        school: spell.school,
        source: spell.source,
        ...spell
      }
    };
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const getSchoolDisplay = (school) => {
    const schoolMap = {
      'A': 'Abjuration',
      'C': 'Conjuration',
      'D': 'Divination',
      'E': 'Enchantment',
      'I': 'Illusion',
      'N': 'Necromancy',
      'T': 'Transmutation',
      'V': 'Evocation'
    };
    return schoolMap[school] || school;
  };

  const getLevelDisplay = (level) => {
    if (level === 0) return 'Cantrip';
    const suffix = level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th';
    return `${level}${suffix}`;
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
            <div>Loading Spells...</div>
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
          placeholder="Search spells..."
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
          {(() => {
            const activeCount = getActiveFilterCount(filters, getDefaultSpellFilters());
            return activeCount > 0 && (
              <span className="filter-active-indicator"> ({activeCount})</span>
            );
          })()}
        </button>
        <button
          className="compendium-view-toggle"
          onClick={() => setViewMode(viewMode === 'compact' ? 'card' : 'compact')}
          title={`Switch to ${viewMode === 'compact' ? 'card' : 'compact'} view`}
        >
          {viewMode === 'compact' ? '▦' : '☰'}
        </button>
      </div>

      <div
        className="compendium-item-list fablecraft-scrollbar"
        ref={containerRef}
        onScroll={(e) => setScrollTop(e.target.scrollTop)}
        tabIndex={0} // Enable keyboard navigation
        aria-label="Spells list"
      >
        {filteredSpells.length === 0 ? (
          <div className="compendium-empty-state">No spells found</div>
        ) : (
          <div style={{
            height: filteredSpells.length * itemHeight,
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
              const endIndex = Math.min(filteredSpells.length, startIndex + visibleCount);
              const visibleItems = filteredSpells.slice(startIndex, endIndex);
              
              // Always render at least some items to ensure scrollability
              const itemsToRender = visibleItems.length === 0 && filteredSpells.length > 0
                ? filteredSpells.slice(0, Math.min(10, filteredSpells.length))
                : visibleItems;

              return itemsToRender.map((spell, idx) => {
                const actualIndex = visibleItems.length === 0 && filteredSpells.length > 0 ? idx : startIndex + idx;
                const isExpanded = expandedSpell?.name === spell.name;
                const topOffset = actualIndex * itemHeight;
                const spellImageKey = `${spell.name}-${spell.source}`;
                const spellImage = spellImages[spellImageKey];
                const hasImage = spellImage !== undefined;
                const imageLoaded = hasImage && spellImage !== null;

                return (
                  <div
                    key={`${spell.name}-${spell.source}-${actualIndex}`}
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
                      onClick={() => handleSpellClick(spell)}
                    >
                      <DraggableItem
                        item={spell}
                        itemType="COMPENDIUM_SPELL"
                        onDragStart={handleDragStart}
                      >
                        <div className="compendium-item-icon">
                          <img
                            src={getSpellIcon(spell)}
                            alt={spell.name}
                            className="spell-icon"
                            onError={(e) => {
                              // Fallback to school icon if primary icon fails
                              const schoolIcons = {
                                'A': 'public/assets/icons/schools/abjuration.svg',
                                'C': 'public/assets/icons/schools/conjuration.svg',
                                'D': 'public/assets/icons/schools/divination.svg',
                                'E': 'public/assets/icons/schools/enchantment.svg',
                                'I': 'public/assets/icons/schools/illusion.svg',
                                'N': 'public/assets/icons/schools/necromancy.svg',
                                'T': 'public/assets/icons/schools/transmutation.svg',
                                'V': 'public/assets/icons/schools/schools/evocation.svg'
                              };
                              e.target.src = schoolIcons[spell.school] || 'public/assets/icons/schools/evocation.svg';
                            }}
                          />
                        </div>
                      </DraggableItem>
                      <div className="compendium-item-info">
                        <div className="compendium-item-name">{spell.name}</div>
                        <div className="compendium-item-stats">
                          {getLevelDisplay(spell.level)} • {getSchoolDisplay(spell.school)}
                          {spell.source && (
                            <span className="compendium-source-attribution" title={sourceNames[spell.source] || spell.source}>
                              {' • '}{spell.source}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        className="compendium-view-info-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewInfo(spell);
                        }}
                        title="View detailed information"
                      >
                        ℹ️
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="compendium-item-details">
                        <div className="spell-details-grid">
                          <div className="spell-detail-item">
                            <span className="detail-label">Level</span>
                            <span className="detail-value">{getLevelDisplay(spell.level)}</span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">School</span>
                            <span className="detail-value">{getSchoolDisplay(spell.school)}</span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Casting Time</span>
                            <span className="detail-value">
                              {spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}
                            </span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Range</span>
                            <span className="detail-value">
                              {spell.range?.distance?.amount || 0} {spell.range?.distance?.type || 'ft'}
                            </span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Duration</span>
                            <span className="detail-value">
                              {spell.duration?.[0] ? formatDuration(spell.duration[0]).display : 'Instantaneous'}
                            </span>
                          </div>
                          {spell.ritual && (
                            <div className="spell-detail-item">
                              <span className="detail-label">Ritual</span>
                              <span className="detail-value">Yes</span>
                            </div>
                          )}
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

      {/* Spell Filter Panel */}
      {isFilterPanelOpen && (
        <SpellFilterPanel
          filters={filters}
          setFilters={setFilters}
          spells={spells}
          onClose={() => setIsFilterPanelOpen(false)}
          isOpen={isFilterPanelOpen}
        />
      )}

      {/* Spell Details Modal */}
      {selectedSpell && !pinnedWindows.some(w => w.id === `spells-${selectedSpell.name}`) && (
        <CompendiumItemWindow
          item={selectedSpell}
          category="spells"
          onClose={() => setSelectedSpell(null)}
          onPinWindow={(isPinned) => onPinWindow && onPinWindow(selectedSpell, 'spells', isPinned)}
        />
      )}
    </div>
  );
};

export default SpellsView;