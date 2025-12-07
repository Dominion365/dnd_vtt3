import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { loadAllClasses } from '../../../utils/classDataLoader';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import ClassFilterPanel from './ClassFilterPanel';
import { getDefaultClassFilters, applyClassFilters } from '../../../utils/classFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import { useDragScroll } from '../../../hooks/useDragScroll';
import './CompendiumView.css';

const ClassesView = ({ onPinWindow, pinnedWindows = [] }) => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedClass, setExpandedClass] = useState(null);
  const [viewMode, setViewMode] = useState('compact');
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Virtual scrolling state
   const [scrollTop, setScrollTop] = useState(0);
   const [containerHeight, setContainerHeight] = useState(400); // Initialize with reasonable default
   const containerRef = useRef(null);
   const itemHeight = 60;

  // Initialize drag-to-scroll for classes list
  const classesScroll = useDragScroll({
    containerRef: containerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => console.log('Classes list drag started'),
    onDragEnd: () => console.log('Classes list drag ended'),
    onScroll: ({ scrollTop }) => setScrollTop(scrollTop)
  });

  // Load filters from localStorage
  const [filters, setFilters] = useState(() => {
    try {
      const savedFilters = localStorage.getItem('classFilters');
      if (savedFilters) {
        const parsed = JSON.parse(savedFilters);
        // Merge with defaults to ensure all properties exist
        return { ...getDefaultClassFilters(), ...parsed };
      }
    } catch (error) {
      console.error('Failed to load saved filters:', error);
    }
    return getDefaultClassFilters();
  });

  // Save filters to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('classFilters', JSON.stringify(filters));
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

  // Load classes
  useEffect(() => {
    loadClassesData();
  }, []);

  const loadClassesData = async () => {
    try {
      setLoading(true);
      const allClasses = await loadAllClasses();
      setClasses(allClasses);
    } catch (error) {
      console.error('Failed to load classes:', error);
      setClasses([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter classes with combined search
  const filteredClasses = useMemo(() => {
    const filtersWithSearch = { ...filters, search: searchTerm || filters.search };
    return applyClassFilters(classes, filtersWithSearch);
  }, [classes, searchTerm, filters]);

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    return getActiveFilterCount(filters, getDefaultClassFilters());
  }, [filters]);

  // Virtual scrolling calculations
  const calculateVisibleRange = useCallback((filteredClassesLength) => {
    const buffer = 10;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const visibleCount = Math.ceil(containerHeight / itemHeight) + (buffer * 2);
    const endIndex = Math.min(filteredClassesLength, startIndex + visibleCount);
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight]);

  const getItemOffset = useCallback((index) => {
    return index * itemHeight;
  }, [itemHeight]);

  const handleClassClick = (classData) => {
    const classId = `${classData.name}-${classData.source}`;
    const expandedId = expandedClass ? `${expandedClass.name}-${expandedClass.source}` : null;
    const newExpanded = expandedId === classId ? null : classData;
    setExpandedClass(newExpanded);
  };

  const handleDragStart = (e, classData) => {
    console.log('🎯 Class drag start triggered for:', classData.name);
    
    const payload = {
      type: 'COMPENDIUM_CLASS',
      data: classData // Pass the complete class object with all properties needed by bonus engine
    };
    
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
    
    // Store globally for fallback mechanism
    window.globalDragData = JSON.stringify(payload);
    console.log('🎯 Class drag data stored globally:', JSON.stringify(payload));
    
    // Add visual feedback
    e.target.style.opacity = '0.5';
    
    console.log('🎯 Class drag data set:', payload);
  };

  const handleDragEnd = (e) => {
    console.log('🎯 Class drag ended');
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
            <div>Loading Classes...</div>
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
          placeholder="Search classes..."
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
        {filteredClasses.length === 0 ? (
          <div className="compendium-empty-state">No classes found</div>
        ) : (
          <div style={{
            height: filteredClasses.length * itemHeight,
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
              const endIndex = Math.min(filteredClasses.length, startIndex + visibleCount);
              const visibleItems = filteredClasses.slice(startIndex, endIndex);
              
              // Always render at least some items to ensure scrollability
              const itemsToRender = visibleItems.length === 0 && filteredClasses.length > 0
                ? filteredClasses.slice(0, Math.min(10, filteredClasses.length))
                : visibleItems;

              return itemsToRender.map((classData, idx) => {
                const actualIndex = visibleItems.length === 0 && filteredClasses.length > 0 ? idx : startIndex + idx;
                const isExpanded = expandedClass ? `${expandedClass.name}-${expandedClass.source}` === `${classData.name}-${classData.source}` : false;
                const topOffset = actualIndex * itemHeight;

                return (
                  <div
                    key={`${classData.name}-${classData.source}-${actualIndex}`}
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
                      onClick={() => handleClassClick(classData)}
                    >
                      <div
                        className="compendium-item-icon"
                        draggable="true"
                        onDragStart={(e) => handleDragStart(e, classData)}
                        onDragEnd={handleDragEnd}
                        style={{ cursor: 'grab' }}
                      >
                        ⚔️
                      </div>
                      <div className="compendium-item-info">
                        <div className="compendium-item-name">{classData.name}</div>
                        <div className="compendium-item-stats">
                          Hit Die: d{classData.hd?.number || 8} • {classData.source}
                        </div>
                      </div>
                      {isExpanded && (
                        <button
                          className="compendium-info-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItem(classData);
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
                            <span className="detail-label">Hit Die</span>
                            <span className="detail-value">d{classData.hd?.number || 8}</span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Primary Ability</span>
                            <span className="detail-value">
                              {classData.primaryAbility?.join(', ') || 'Varies'}
                            </span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Saves</span>
                            <span className="detail-value">
                              {classData.proficiency?.join(', ') || 'N/A'}
                            </span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Subclasses</span>
                            <span className="detail-value">
                              {classData.subclasses?.length || 0}
                            </span>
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

      {selectedItem && !pinnedWindows.some(w => w.id === `classes-${selectedItem.name}`) && (
        <CompendiumItemWindow
          item={selectedItem}
          category="classes"
          onClose={() => setSelectedItem(null)}
          onPinWindow={(isPinned) => onPinWindow && onPinWindow(selectedItem, 'classes', isPinned)}
        />
      )}

      {isFilterPanelOpen && (
        <ClassFilterPanel
          filters={filters}
          setFilters={setFilters}
          classes={classes}
          onClose={() => setIsFilterPanelOpen(false)}
          isOpen={isFilterPanelOpen}
        />
      )}
    </div>
  );
};

export default ClassesView;