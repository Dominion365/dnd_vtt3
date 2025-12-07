import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { loadAllItems } from '../../../utils/itemDataLoader';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import { expandArmorTypeCode, ITEM_TYPES } from '../../../utils/5etoolsTransformers';
import ItemFilterPanel from './ItemFilterPanel';
import { getDefaultItemFilters, applyItemFilters } from '../../../utils/itemFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import { useDragScroll } from '../../../hooks/useDragScroll';
import { useGame } from '../../../context/GameContext';
import { transformCompendiumItem } from '../../../utils/compendiumTransformers';
import CharacterSelectionModal from '../../shared/CharacterSelectionModal';
import DraggableItem from '../../shared/DraggableItem';
import './CompendiumView.css';

const ItemsView = ({ onPinWindow, pinnedWindows = [] }) => {
  const { state, dispatch } = useGame();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedItem, setExpandedItem] = useState(null);
  const [viewMode, setViewMode] = useState('compact');
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showCharacterModal, setShowCharacterModal] = useState(false);
  const [pendingItem, setPendingItem] = useState(null);

  // Virtual scrolling state
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const containerRef = useRef(null);
  const itemHeight = 60;

  // Initialize drag-to-scroll for items list
  const itemsScroll = useDragScroll({
    containerRef: containerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => console.log('Items list drag started'),
    onDragEnd: () => console.log('Items list drag ended'),
    onScroll: ({ scrollTop }) => setScrollTop(scrollTop)
  });

  // Load filters from localStorage
  const [filters, setFilters] = useState(() => {
    // Always start with default filters (showing all items)
    // Don't load from localStorage to ensure all items are visible by default
    return getDefaultItemFilters();
  });

  // Don't save filters to localStorage to prevent hiding items on reload
  // Users can apply filters each session as needed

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

  // Clear any legacy persisted filters on mount
  useEffect(() => {
    try {
      localStorage.removeItem('itemFilters');
    } catch (error) {
      console.error('Failed to clear legacy filters:', error);
    }
  }, []);

  // Load items
  useEffect(() => {
    loadItemsData();
  }, []);

  const loadItemsData = async () => {
    try {
      setLoading(true);
      const allItems = await loadAllItems();
      setItems(allItems);
    } catch (error) {
      console.error('Failed to load items:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter items
  const filteredItems = useMemo(() => {
    // Apply search term first
    const searchFilters = { ...filters, search: searchTerm || filters.search };
    return applyItemFilters(items, searchFilters);
  }, [items, searchTerm, filters]);

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    return getActiveFilterCount(filters, getDefaultItemFilters());
  }, [filters]);

  // Virtual scrolling calculations
  const calculateVisibleRange = useCallback((filteredItemsLength) => {
    const buffer = 10;
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const visibleCount = Math.ceil(containerHeight / itemHeight) + (buffer * 2);
    const endIndex = Math.min(filteredItemsLength, startIndex + visibleCount);
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight]);

  const getItemOffset = useCallback((index) => {
    return index * itemHeight;
  }, [itemHeight]);

  const handleItemClick = (item) => {
    const newExpanded = expandedItem?.name === item.name ? null : item;
    setExpandedItem(newExpanded);
  };

  const handleDragStart = (e, item) => {
    console.log('[ItemsView] Drag start for item:', item.name);
    console.log('[ItemsView] Item type:', item.type);
    console.log('[ItemsView] Item data:', item);
    
    // Use the same payload structure as DraggableItem
    const payload = {
      type: 'COMPENDIUM_ITEM',
      data: item
    };
    const payloadString = JSON.stringify(payload);
    
    // Set data on the drag event
    e.dataTransfer.setData('application/json', payloadString);
    e.dataTransfer.effectAllowed = 'copy';
    
    // Also store globally for cross-component compatibility
    window.globalDragData = payloadString;
    
    console.log('[ItemsView] Drag data set:', payloadString);
    console.log('[ItemsView] Global drag data set:', window.globalDragData);
  };
  
    /**
       * Resolve the active character for inventory operations
       * Priority:
       * 1. Check for open character sheet with highest z-index (most in front)
       * 2. Check activeCharacterId if set
       * 3. Return null if no suitable character found
       */
      const resolveActiveCharacter = useCallback(() => {
        // First, check for open character sheets with focus priority (highest z-index)
        const openSheets = Array.from(state.pcSheets.entries())
          .filter(([characterId, sheetData]) => !sheetData.minimized)
          .sort(([, a], [, b]) => (b.zIndex || 0) - (a.zIndex || 0));
        
        if (openSheets.length > 0) {
          const [topSheetCharacterId] = openSheets[0];
          const character = state.playerCharacters.get(topSheetCharacterId);
          if (character) {
            return character;
          }
        }
        
        // Fallback to activeCharacterId if no focused sheet found
        const activeCharacter = state.activeCharacterId ?
          state.playerCharacters.get(state.activeCharacterId) : null;
        
        return activeCharacter;
      }, [state.pcSheets, state.playerCharacters, state.activeCharacterId]);
    
      /**
       * Get all available characters for selection modal
       */
      const getAvailableCharacters = useCallback(() => {
        return Array.from(state.playerCharacters.values())
          .map(character => ({
            id: character.id,
            name: character.name,
            level: character.level || 1,
            class: character.class || (character.classes?.[0]?.name) || 'Unknown Class',
            race: character.race?.name || character.race || null,
            folder: character.folder || 'Player Characters'
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
      }, [state.playerCharacters]);
    
      const handleAddToInventory = (item, e) => {
        e.stopPropagation();
        
        // Try to resolve the active character
        const activeCharacter = resolveActiveCharacter();
        
        if (!activeCharacter) {
          // No active character found, show selection modal
          setPendingItem(item);
          setShowCharacterModal(true);
          return;
        }
    
        // Transform and add the item to the character's inventory
        addItemToCharacter(item, activeCharacter);
      };
    
      const addItemToCharacter = (item, character) => {
        // Transform the compendium item to inventory format
        const inventoryItem = transformCompendiumItem(item);
        
        if (!inventoryItem) {
          console.error('Failed to transform item for inventory');
          return;
        }
    
        // Add the item to the character's inventory
        dispatch({
          type: 'ADD_INVENTORY_ITEM',
          payload: {
            characterId: character.id,
            item: inventoryItem
          }
        });
    
        console.log(`Added ${item.name} to ${character.name}'s inventory`);
      };
    
      const handleCharacterSelect = (character) => {
        if (pendingItem) {
          addItemToCharacter(pendingItem, character);
          setPendingItem(null);
        }
        setShowCharacterModal(false);
      };
    
      const handleCloseCharacterModal = () => {
        setShowCharacterModal(false);
        setPendingItem(null);
      };

  // Format item type code to human-readable text
  const formatItemType = (type) => {
    if (!type) return 'Unknown';
    
    // Extract just the type code part (before the |) if it contains source reference
    const typeCode = type.includes('|') ? type.split('|')[0] : type;
    return ITEM_TYPES[typeCode] || typeCode || 'Unknown';
  };

  const getRarityDisplay = (rarity) => {
    const rarityMap = {
      'none': 'Common',
      'common': 'Common',
      'uncommon': 'Uncommon',
      'rare': 'Rare',
      'very rare': 'Very Rare',
      'legendary': 'Legendary',
      'artifact': 'Artifact'
    };
    return rarityMap[rarity?.toLowerCase()] || rarity || 'Common';
  };

  // Format weapon damage display
  const getWeaponDamageDisplay = (item) => {
    const damageParts = [];
    if (item.dmg1) {
      damageParts.push(item.dmg1);
      if (item.dmgType) {
        damageParts.push(item.dmgType);
      }
    }
    if (item.dmg2) {
      damageParts.push(`(${item.dmg2})`);
    }
    return damageParts.length > 0 ? damageParts.join(' ') : null;
  };

  // Format armor stats display
  const getArmorStatsDisplay = (item) => {
    const stats = [];
    if (item.ac) {
      let acText = `AC ${item.ac}`;
      
      // Add Dex modifier info based on armor type
      if (item.type === 'LA') {
        acText += ' + Dex modifier';
      } else if (item.type === 'MA') {
        acText += ' + Dex modifier (max 2)';
      }
      // Heavy armor has no Dex bonus
      
      stats.push(acText);
    }
    if (item.stealth) {
      stats.push('Stealth disadvantage');
    }
    if (item.strength) {
      stats.push(`Str ${item.strength}`);
    }
    return stats.length > 0 ? stats.join(', ') : null;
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
            <div>Loading Items...</div>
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
          placeholder="Search items..."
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
        {filteredItems.length === 0 ? (
          <div className="compendium-empty-state">No items found</div>
        ) : (
          <div style={{
            height: filteredItems.length * itemHeight,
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
              const endIndex = Math.min(filteredItems.length, startIndex + visibleCount);
              const visibleItems = filteredItems.slice(startIndex, endIndex);
              
              // Always render at least some items to ensure scrollability
              const itemsToRender = visibleItems.length === 0 && filteredItems.length > 0
                ? filteredItems.slice(0, Math.min(10, filteredItems.length))
                : visibleItems;

              return itemsToRender.map((item, idx) => {
                const actualIndex = visibleItems.length === 0 && filteredItems.length > 0 ? idx : startIndex + idx;
                const isExpanded = expandedItem?.name === item.name;
                const topOffset = actualIndex * itemHeight;

                return (
                  <div
                    key={`${item.name}-${item.source}-${actualIndex}`}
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
                      onClick={() => handleItemClick(item)}
                    >
                      <DraggableItem
                        item={item}
                        itemType="COMPENDIUM_ITEM"
                        onDragStart={handleDragStart}
                      >
                        <div className="compendium-item-icon">
                          🎒
                        </div>
                      </DraggableItem>
                      <div className="compendium-item-info">
                        <div className="compendium-item-name">{item.name}</div>
                        <div className="compendium-item-stats">
                          {formatItemType(item.type)} • {getRarityDisplay(item.rarity)}
                        </div>
                      </div>
                      {isExpanded && (
                        <button
                          className="compendium-info-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItem(item);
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
                            <span className="detail-label">Type</span>
                            <span className="detail-value">{formatItemType(item.type)}</span>
                          </div>
                          <div className="spell-detail-item">
                            <span className="detail-label">Rarity</span>
                            <span className="detail-value">{getRarityDisplay(item.rarity)}</span>
                          </div>
                          {getWeaponDamageDisplay(item) && (
                            <div className="spell-detail-item">
                              <span className="detail-label">Damage</span>
                              <span className="detail-value">{getWeaponDamageDisplay(item)}</span>
                            </div>
                          )}
                          {getArmorStatsDisplay(item) && (
                            <div className="spell-detail-item">
                              <span className="detail-label">Armor</span>
                              <span className="detail-value">{getArmorStatsDisplay(item)}</span>
                            </div>
                          )}
                          {item.weight && (
                            <div className="spell-detail-item">
                              <span className="detail-label">Weight</span>
                              <span className="detail-value">{item.weight} lb</span>
                            </div>
                          )}
                          {item.value && (
                            <div className="spell-detail-item">
                              <span className="detail-label">Value</span>
                              <span className="detail-value">{item.value / 100} gp</span>
                            </div>
                          )}
                        </div>
                        
                        {/* Add to Inventory Button */}
                        <div className="compendium-item-actions">
                          <button
                            className="add-to-inventory-btn"
                            onClick={(e) => handleAddToInventory(item, e)}
                            title="Add this item to the active character's inventory"
                          >
                            ➕ Add to Inventory
                          </button>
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

      {selectedItem && !pinnedWindows.some(w => w.id === `items-${selectedItem.name}`) && (
        <CompendiumItemWindow
          item={selectedItem}
          category="items"
          onClose={() => setSelectedItem(null)}
          onPinWindow={(isPinned) => onPinWindow && onPinWindow(selectedItem, 'items', isPinned)}
        />
      )}

      {/* Item Filter Panel */}
      {isFilterPanelOpen && (
        <ItemFilterPanel
          filters={filters}
          setFilters={setFilters}
          items={items}
          onClose={() => setIsFilterPanelOpen(false)}
          isOpen={isFilterPanelOpen}
        />
      )}

      {/* Character Selection Modal */}
      {showCharacterModal && (
        <CharacterSelectionModal
          characters={getAvailableCharacters()}
          onSelect={handleCharacterSelect}
          onClose={handleCloseCharacterModal}
          title="Add Item to Character"
          message="No character sheet has focus. Choose which character should receive this item:"
        />
      )}
    </div>
  );
};

export default ItemsView;