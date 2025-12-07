import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { loadAllBackgrounds } from '../../../utils/backgroundDataLoader';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import { formatProficiencyObject } from '../../../utils/5etoolsTransformers';
import BackgroundFilterPanel from './BackgroundFilterPanel';
import { getDefaultBackgroundFilters, applyBackgroundFilters } from '../../../utils/backgroundFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import { useDragScroll } from '../../../hooks/useDragScroll';
import './CompendiumView.css';

const BackgroundsView = ({ onPinWindow, pinnedWindows = [] }) => {
  const [backgrounds, setBackgrounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedBackground, setExpandedBackground] = useState(null);
  const [viewMode, setViewMode] = useState('compact');
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Virtual scrolling state
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400); // Initialize with reasonable default
  const containerRef = useRef(null);
  const itemHeight = 60;

  // Initialize drag-to-scroll for backgrounds list
  const backgroundsScroll = useDragScroll({
    containerRef: containerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => console.log('Backgrounds list drag started'),
    onDragEnd: () => console.log('Backgrounds list drag ended'),
    onScroll: ({ scrollTop }) => setScrollTop(scrollTop)
  });

  // Load filters from localStorage
  const [filters, setFilters] = useState(() => {
    try {
      const savedFilters = localStorage.getItem('backgroundFilters');
      if (savedFilters) {
        const parsed = JSON.parse(savedFilters);
        // Merge with defaults to ensure all properties exist
        return { ...getDefaultBackgroundFilters(), ...parsed };
      }
    } catch (error) {
      console.error('Failed to load saved filters:', error);
    }
    return getDefaultBackgroundFilters();
  });

  // Save filters to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('backgroundFilters', JSON.stringify(filters));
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

  // Load backgrounds
  useEffect(() => {
    loadBackgroundsData();
  }, []);

  const loadBackgroundsData = async () => {
    try {
      setLoading(true);
      const allBackgrounds = await loadAllBackgrounds();
      setBackgrounds(allBackgrounds);
    } catch (error) {
      console.error('Failed to load backgrounds:', error);
      setBackgrounds([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter backgrounds using the comprehensive filter logic
  const filteredBackgrounds = useMemo(() => {
    // Combine search term with filters
    const combinedFilters = {
      ...filters,
      search: searchTerm || filters.search
    };
    
    return applyBackgroundFilters(backgrounds, combinedFilters);
  }, [backgrounds, searchTerm, filters]);

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    return getActiveFilterCount(filters, getDefaultBackgroundFilters());
  }, [filters]);

  // Virtual scrolling calculations
  const calculateVisibleRange = useCallback((filteredBackgroundsLength) => {
    const buffer = 10;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const visibleCount = Math.ceil(containerHeight / itemHeight) + (buffer * 2);
    const endIndex = Math.min(filteredBackgroundsLength, startIndex + visibleCount);
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight]);

  const getItemOffset = useCallback((index) => {
    return index * itemHeight;
  }, [itemHeight]);

  const handleBackgroundClick = (background) => {
    const backgroundId = `${background.name}-${background.source}`;
    const expandedId = expandedBackground ? `${expandedBackground.name}-${expandedBackground.source}` : null;
    const newExpanded = expandedId === backgroundId ? null : background;
    setExpandedBackground(newExpanded);
  };

  const handleDragStart = (e, background) => {
    console.log('🎯 Background drag start triggered for:', background.name);
    
    const payload = {
      type: 'COMPENDIUM_BACKGROUND',
      data: background // Pass the complete background object with all properties needed by bonus engine
    };
    
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
    
    // Store globally for fallback mechanism
    window.globalDragData = JSON.stringify(payload);
    console.log('🎯 Background drag data stored globally:', JSON.stringify(payload));
    
    // Add visual feedback
    e.target.style.opacity = '0.5';
    
    console.log('🎯 Background drag data set:', payload);
  };

  const handleDragEnd = (e) => {
    console.log('🎯 Background drag ended');
    e.target.style.opacity = '1';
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
            <div>Loading Backgrounds...</div>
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
          placeholder="Search backgrounds..."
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
        {filteredBackgrounds.length === 0 ? (
          <div className="compendium-empty-state">No backgrounds found</div>
        ) : (
          <div style={{
            height: filteredBackgrounds.length * itemHeight,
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
              const endIndex = Math.min(filteredBackgrounds.length, startIndex + visibleCount);
              const visibleItems = filteredBackgrounds.slice(startIndex, endIndex);
              
              // Always render at least some items to ensure scrollability
              const itemsToRender = visibleItems.length === 0 && filteredBackgrounds.length > 0
                ? filteredBackgrounds.slice(0, Math.min(10, filteredBackgrounds.length))
                : visibleItems;

              return itemsToRender.map((background, idx) => {
                const actualIndex = visibleItems.length === 0 && filteredBackgrounds.length > 0 ? idx : startIndex + idx;
                const isExpanded = expandedBackground ? `${expandedBackground.name}-${expandedBackground.source}` === `${background.name}-${background.source}` : false;
                const topOffset = actualIndex * itemHeight;

                return (
                  <div
                    key={`${background.name}-${background.source}-${actualIndex}`}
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
                      onClick={() => handleBackgroundClick(background)}
                    >
                      <div
                        className="compendium-item-icon"
                        draggable="true"
                        onDragStart={(e) => handleDragStart(e, background)}
                        onDragEnd={handleDragEnd}
                        style={{ cursor: 'grab' }}
                      >
                        📜
                      </div>
                      <div className="compendium-item-info">
                        <div className="compendium-item-name">{background.name}</div>
                        <div className="compendium-item-stats">
                          {background.source}
                        </div>
                      </div>
                      {isExpanded && (
                        <button
                          className="compendium-info-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItem(background);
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
                            <span className="detail-value">{background.source}</span>
                          </div>
                          {background.skillProficiencies && (
                            <div className="spell-detail-item">
                              <span className="detail-label">Skill Proficiencies</span>
                              <span className="detail-value">
                                {background.skillProficiencies.map(s =>
                                  typeof s === 'string' ? s : formatProficiencyObject(s).display.join(', ')
                                ).join(', ')}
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

      {selectedItem && !pinnedWindows.some(w => w.id === `backgrounds-${selectedItem.name}`) && (
        <CompendiumItemWindow
          item={selectedItem}
          category="backgrounds"
          onClose={() => setSelectedItem(null)}
          onPinWindow={(isPinned) => onPinWindow && onPinWindow(selectedItem, 'backgrounds', isPinned)}
        />
      )}

      {isFilterPanelOpen && (
        <BackgroundFilterPanel
          filters={filters}
          setFilters={setFilters}
          backgrounds={backgrounds}
          onClose={() => setIsFilterPanelOpen(false)}
          isOpen={isFilterPanelOpen}
        />
      )}
    </div>
  );
};

export default BackgroundsView;