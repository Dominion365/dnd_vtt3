import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { loadAllFeats } from '../../../utils/featDataLoader';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import FeatFilterPanel from './FeatFilterPanel';
import { getDefaultFeatFilters, applyFeatFilters } from '../../../utils/featFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import { useDragScroll } from '../../../hooks/useDragScroll';
import './CompendiumView.css';

// Helper function to format prerequisites for display
const formatPrerequisites = (prerequisites) => {
  if (!prerequisites) return 'None';
  
  const parts = [];
  
  if (Array.isArray(prerequisites)) {
    prerequisites.forEach(prereq => {
      if (prereq.level) {
        parts.push(`Level ${prereq.level}+`);
      }
      if (prereq.feat && Array.isArray(prereq.feat)) {
        prereq.feat.forEach(f => {
          // Format: "strike of the giants|BGG|strike of the giants (fire strike)"
          const featParts = f.split('|');
          const displayName = featParts[2] || featParts[0];
          parts.push(displayName);
        });
      }
      if (prereq.spellcastingFeature) {
        parts.push('Spellcasting or Pact Magic feature');
      }
      if (prereq.background && Array.isArray(prereq.background)) {
        prereq.background.forEach(bg => {
          if (bg.displayEntry) {
            // Parse {@background Name|Source} format
            const match = bg.displayEntry.match(/{@\w+\s+([^|}]+)(?:\|[^}]+)?}/);
            if (match) {
              parts.push(match[1]);
            } else {
              parts.push(bg.displayEntry);
            }
          } else if (bg.name) {
            parts.push(bg.name);
          }
        });
      }
      if (prereq.proficiency && Array.isArray(prereq.proficiency)) {
        prereq.proficiency.forEach(prof => {
          if (prof.weaponGroup) {
            parts.push(`Proficiency with ${prof.weaponGroup} weapons`);
          }
        });
      }
    });
  }
  
  return parts.length > 0 ? parts.join(', ') : 'None';
};

const FeatsView = ({ onPinWindow, pinnedWindows = [] }) => {
  const [feats, setFeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFeat, setExpandedFeat] = useState(null);
  const [viewMode, setViewMode] = useState('compact');
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Virtual scrolling state
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400); // Initialize with reasonable default
  const containerRef = useRef(null);
  const itemHeight = 60;

  // Initialize drag-to-scroll for feats list
  const featsScroll = useDragScroll({
    containerRef: containerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => console.log('Feats list drag started'),
    onDragEnd: () => console.log('Feats list drag ended'),
    onScroll: ({ scrollTop }) => setScrollTop(scrollTop)
  });

  // Load filters from localStorage
  const [filters, setFilters] = useState(() => {
    try {
      const savedFilters = localStorage.getItem('featFilters');
      if (savedFilters) {
        const parsed = JSON.parse(savedFilters);
        // Merge with defaults to ensure all properties exist
        return { ...getDefaultFeatFilters(), ...parsed };
      }
    } catch (error) {
      console.error('Failed to load saved filters:', error);
    }
    return getDefaultFeatFilters();
  });

  // Save filters to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('featFilters', JSON.stringify(filters));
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

  // Load feats
  useEffect(() => {
    loadFeatsData();
  }, []);

  const loadFeatsData = async () => {
    try {
      setLoading(true);
      const allFeats = await loadAllFeats();
      setFeats(allFeats);
    } catch (error) {
      console.error('Failed to load feats:', error);
      setFeats([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter feats using the comprehensive filter logic
  const filteredFeats = useMemo(() => {
    // Combine search term with filters
    const combinedFilters = {
      ...filters,
      search: searchTerm || filters.search
    };
    
    return applyFeatFilters(feats, combinedFilters);
  }, [feats, searchTerm, filters]);

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    return getActiveFilterCount(filters, getDefaultFeatFilters());
  }, [filters]);

  // Virtual scrolling calculations
  const calculateVisibleRange = useCallback((filteredFeatsLength) => {
    const buffer = 10;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const visibleCount = Math.ceil(containerHeight / itemHeight) + (buffer * 2);
    const endIndex = Math.min(filteredFeatsLength, startIndex + visibleCount);
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight]);

  const getItemOffset = useCallback((index) => {
    return index * itemHeight;
  }, [itemHeight]);

  const handleFeatClick = (feat) => {
    const newExpanded = expandedFeat?.name === feat.name ? null : feat;
    setExpandedFeat(newExpanded);
  };

  const handleDragStart = (e, feat) => {
    const payload = {
      type: 'COMPENDIUM_FEAT',
      data: {
        name: feat.name,
        source: feat.source,
        prerequisite: feat.prerequisite,
        ...feat
      }
    };
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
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
            <div>Loading Feats...</div>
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
          placeholder="Search feats..."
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
        {filteredFeats.length === 0 ? (
          <div className="compendium-empty-state">No feats found</div>
        ) : (
          <div style={{
            height: filteredFeats.length * itemHeight,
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
              const endIndex = Math.min(filteredFeats.length, startIndex + visibleCount);
              const visibleItems = filteredFeats.slice(startIndex, endIndex);
              
              // Always render at least some items to ensure scrollability
              const itemsToRender = visibleItems.length === 0 && filteredFeats.length > 0
                ? filteredFeats.slice(0, Math.min(10, filteredFeats.length))
                : visibleItems;

              return itemsToRender.map((feat, idx) => {
                const actualIndex = visibleItems.length === 0 && filteredFeats.length > 0 ? idx : startIndex + idx;
                const isExpanded = expandedFeat?.name === feat.name;
                const topOffset = actualIndex * itemHeight;

                return (
                  <div
                    key={`${feat.name}-${feat.source}-${actualIndex}`}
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
                      onClick={() => handleFeatClick(feat)}
                    >
                      <div
                        className="compendium-item-icon"
                        draggable="true"
                        onDragStart={(e) => handleDragStart(e, feat)}
                        style={{ cursor: 'grab' }}
                      >
                        🌟
                      </div>
                      <div className="compendium-item-info">
                        <div className="compendium-item-name">{feat.name}</div>
                        <div className="compendium-item-stats">
                          {feat.prerequisite ? 'Has Prerequisites' : 'No Prerequisites'} • {feat.source}
                        </div>
                      </div>
                      {isExpanded && (
                        <button
                          className="compendium-info-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItem(feat);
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
                            <span className="detail-label">Source</span>
                            <span className="detail-value">{feat.source}</span>
                          </div>
                          {feat.prerequisite && (
                            <div className="spell-detail-item">
                              <span className="detail-label">Prerequisites</span>
                              <span className="detail-value">
                                {formatPrerequisites(feat.prerequisite)}
                              </span>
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

      {selectedItem && !pinnedWindows.some(w => w.id === `feats-${selectedItem.name}`) && (
        <CompendiumItemWindow
          item={selectedItem}
          category="feats"
          onClose={() => setSelectedItem(null)}
          onPinWindow={(isPinned) => onPinWindow && onPinWindow(selectedItem, 'feats', isPinned)}
        />
      )}

      {isFilterPanelOpen && (
        <FeatFilterPanel
          filters={filters}
          setFilters={setFilters}
          feats={feats}
          onClose={() => setIsFilterPanelOpen(false)}
          isOpen={isFilterPanelOpen}
        />
      )}
    </div>
  );
};

export default FeatsView;