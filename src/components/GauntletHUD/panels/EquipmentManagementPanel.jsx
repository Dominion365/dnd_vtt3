/**
 * EquipmentManagementPanel.jsx
 * Equipment management interface for Gauntlet mode
 * Allows players to equip/unequip items from inventory
 */

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  getItemType,
  isItemCompatibleWithSlot,
  getRarityClass,
  extractItemFromDragData
} from '../../../utils/itemUtils';
import './EquipmentManagementPanel.css';

// Equipment slot configuration
const EQUIPMENT_SLOTS = [
  { key: 'mainHand', label: 'Main Hand', icon: '⚔️', types: ['weapon'] },
  { key: 'offHand', label: 'Off Hand', icon: '✋', types: ['weapon', 'shield'] },
  { key: 'armor', label: 'Armor', icon: '🛡️', types: ['armor'] },
  { key: 'shield', label: 'Shield', icon: '🛡️', types: ['shield'] },
  { key: 'headband', label: 'Head', icon: '👑', types: ['wondrous'] },
  { key: 'necklace', label: 'Necklace', icon: '📿', types: ['wondrous'] },
  { key: 'cloak', label: 'Cloak', icon: '🧥', types: ['wondrous'] },
  { key: 'gloves', label: 'Gloves', icon: '🧤', types: ['wondrous'] },
  { key: 'ring1', label: 'Ring 1', icon: '💍', types: ['ring'] },
  { key: 'ring2', label: 'Ring 2', icon: '💍', types: ['ring'] },
  { key: 'belt', label: 'Belt', icon: '🎗️', types: ['wondrous'] },
  { key: 'boots', label: 'Boots', icon: '👢', types: ['wondrous'] }
];

// getItemType moved to itemUtils.js

// getRarityClass moved to itemUtils.js

// Get damage dice string
const getDamageInfo = (item) => {
  if (!item) return null;
  if (item.dmg1) return item.dmg1;
  if (item.damage) return item.damage;
  if (item.damageDice) return item.damageDice;
  return null;
};

// Get AC bonus
const getACInfo = (item) => {
  if (!item) return null;
  if (item.ac) return item.ac;
  if (item.armorClass) return item.armorClass;
  return null;
};

// Draggable Modal Hook - for touch/mouse drag support on modals
const useDraggableModal = (initialPosition = null) => {
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const modalRef = useRef(null);

  const handleDragStart = useCallback((clientX, clientY) => {
    if (!modalRef.current) return;

    const rect = modalRef.current.getBoundingClientRect();
    setDragOffset({
      x: clientX - rect.left,
      y: clientY - rect.top
    });
    setIsDragging(true);

    // Initialize position if not already set
    if (!position) {
      setPosition({ x: rect.left, y: rect.top });
    }
  }, [position]);

  const handleDragMove = useCallback((clientX, clientY) => {
    if (!isDragging) return;

    const newX = clientX - dragOffset.x;
    const newY = clientY - dragOffset.y;

    // Keep modal within viewport bounds
    const maxX = window.innerWidth - (modalRef.current?.offsetWidth || 350);
    const maxY = window.innerHeight - (modalRef.current?.offsetHeight || 400);

    setPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    });
  }, [isDragging, dragOffset]);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Mouse event handlers
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    handleDragStart(e.clientX, e.clientY);
  }, [handleDragStart]);

  // Touch event handlers
  const handleTouchStart = useCallback((e) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      handleDragStart(touch.clientX, touch.clientY);
    }
  }, [handleDragStart]);

  // Global move/end handlers
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => {
      handleDragMove(e.clientX, e.clientY);
    };

    const handleMouseUp = () => {
      handleDragEnd();
    };

    const handleTouchMove = (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        handleDragMove(touch.clientX, touch.clientY);
      }
    };

    const handleTouchEnd = () => {
      handleDragEnd();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  return {
    modalRef,
    position,
    isDragging,
    handleMouseDown,
    handleTouchStart,
    modalStyle: position ? {
      position: 'fixed',
      left: `${position.x}px`,
      top: `${position.y}px`,
      right: 'auto',
      bottom: 'auto',
      transform: 'none'
    } : {}
  };
};

const EquipmentManagementPanel = ({
  character,
  onEquip,
  onUnequip,
  onClose
}) => {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showItemDetails, setShowItemDetails] = useState(null);
  const [filter, setFilter] = useState('all');
  const [draggedItem, setDraggedItem] = useState(null);
  const [dropTargetSlot, setDropTargetSlot] = useState(null);

  // Draggable hook for item details modal
  const { modalRef: detailsModalRef, isDragging: detailsDragging, handleMouseDown: detailsMouseDown, handleTouchStart: detailsTouchStart, modalStyle: detailsModalStyle } = useDraggableModal();

  // Get current equipment
  const equipment = character?.equipment || {};

  // Get inventory items
  const inventoryItems = character?.inventory?.items || [];

  // Filter items that can be equipped
  const equippableItems = useMemo(() => {
    return inventoryItems.filter(item => {
      const type = getItemType(item);
      return ['weapon', 'armor', 'shield', 'ring', 'wondrous', 'gear'].includes(type) && !item.equipped;
    });
  }, [inventoryItems]);

  // Filter items for selected slot
  const itemsForSlot = useMemo(() => {
    if (!selectedSlot) return [];

    const slot = EQUIPMENT_SLOTS.find(s => s.key === selectedSlot);
    if (!slot) return [];

    return equippableItems.filter(item => {
      const type = getItemType(item);
      return slot.types.includes(type);
    });
  }, [selectedSlot, equippableItems]);

  // Handle equipping an item
  const handleEquip = (item) => {
    if (!selectedSlot || !item) return;

    // Get currently equipped item to swap to inventory
    const currentItem = equipment[selectedSlot];

    onEquip?.(selectedSlot, item, currentItem);
    setSelectedSlot(null);
  };

  // Handle unequipping an item
  const handleUnequip = (slotKey) => {
    const item = equipment[slotKey];
    if (!item) return;

    onUnequip?.(slotKey, item);
  };

  // Drag and Drop handlers
  const handleDragStart = (e, item) => {
    setDraggedItem(item);
    console.log('[EquipmentManagementPanel] Drag start for item:', item.name);

    // Set both dataTransfer and global fallback
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: 'INVENTORY_ITEM',
      data: item
    }));
    e.dataTransfer.effectAllowed = 'move';

    window.globalDragData = JSON.stringify({
      type: 'INVENTORY_ITEM',
      data: item
    });
    console.log('[EquipmentManagementPanel] Global drag data set');
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    window.globalDragData = null;
  };

  const handleDragOver = (e, slotKey) => {
    e.preventDefault();

    // Use draggedItem if it exists (local drag) or check global data for external drag
    const itemToValidate = draggedItem || extractItemFromDragData(window.globalDragData);

    if (itemToValidate) {
      const isCompatible = isItemCompatibleWithSlot(itemToValidate, slotKey);
      if (isCompatible) {
        setDropTargetSlot(slotKey);
        e.dataTransfer.dropEffect = 'move';
        return;
      }
    }

    e.dataTransfer.dropEffect = 'none';
  };

  const handleDragLeave = () => {
    setDropTargetSlot(null);
  };

  const handleDrop = (e, slotKey) => {
    e.preventDefault();
    setDropTargetSlot(null);

    // Try to get item from local state first, then dataTransfer, then global
    let itemToEquip = draggedItem;

    if (!itemToEquip) {
      try {
        const dataStr = e.dataTransfer.getData('application/json') || window.globalDragData;
        itemToEquip = extractItemFromDragData(dataStr);
      } catch (err) {
        console.error('Failed to extract dropped item data:', err);
      }
    }

    if (itemToEquip && isItemCompatibleWithSlot(itemToEquip, slotKey)) {
      const currentItem = equipment[slotKey];
      onEquip?.(slotKey, itemToEquip, currentItem);
    }

    setDraggedItem(null);
    window.globalDragData = null;
  };

  // Render equipment slot
  const renderSlot = (slot) => {
    const equippedItem = equipment[slot.key];
    const isEmpty = !equippedItem;
    const isSelected = selectedSlot === slot.key;
    const isDropTarget = dropTargetSlot === slot.key;

    return (
      <div
        key={slot.key}
        className={`equipment-slot-card ${isEmpty ? 'empty' : ''} ${isSelected ? 'selected' : ''} ${isDropTarget ? 'drop-target' : ''} ${getRarityClass(equippedItem)}`}
        onClick={() => setSelectedSlot(isSelected ? null : slot.key)}
        onDragOver={(e) => handleDragOver(e, slot.key)}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, slot.key)}
      >
        <div className="slot-header">
          <span className="slot-icon">{slot.icon}</span>
          <span className="slot-label">{slot.label}</span>
        </div>

        <div className="slot-content">
          {equippedItem ? (
            <>
              <div className="equipped-item-name">{equippedItem.name}</div>
              <div className="equipped-item-stats">
                {getDamageInfo(equippedItem) && (
                  <span className="item-damage">⚔️ {getDamageInfo(equippedItem)}</span>
                )}
                {getACInfo(equippedItem) && (
                  <span className="item-ac">🛡️ {getACInfo(equippedItem)}</span>
                )}
              </div>
              <div className="slot-actions">
                <button
                  className="slot-action-btn info"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowItemDetails(equippedItem);
                  }}
                >
                  ℹ️
                </button>
                <button
                  className="slot-action-btn unequip"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleUnequip(slot.key);
                  }}
                >
                  ✖
                </button>
              </div>
            </>
          ) : (
            <div className="empty-slot-text">Empty</div>
          )}
        </div>
      </div>
    );
  };

  // Render item selection list
  const renderItemSelection = () => {
    if (!selectedSlot) return null;

    const slot = EQUIPMENT_SLOTS.find(s => s.key === selectedSlot);

    return (
      <div className="item-selection-panel">
        <div className="item-selection-header">
          <span>Select {slot?.label || 'Item'}</span>
          <button className="close-selection" onClick={() => setSelectedSlot(null)}>✕</button>
        </div>

        <div className="item-selection-list">
          {itemsForSlot.length === 0 ? (
            <div className="no-items-message">
              No compatible items in inventory.
            </div>
          ) : (
            itemsForSlot.map((item, idx) => (
              <div
                key={item.id || idx}
                className={`selectable-item ${getRarityClass(item)}`}
                onClick={() => handleEquip(item)}
              >
                <div className="selectable-item-icon">
                  {item.icon || (getItemType(item) === 'weapon' ? '⚔️' : '📦')}
                </div>
                <div className="selectable-item-info">
                  <div className="selectable-item-name">{item.name}</div>
                  <div className="selectable-item-stats">
                    {getDamageInfo(item) && <span>⚔️ {getDamageInfo(item)}</span>}
                    {getACInfo(item) && <span>🛡️ +{getACInfo(item)}</span>}
                    {item.properties && <span className="item-props">{item.properties.join(', ')}</span>}
                  </div>
                </div>
                <button className="equip-btn">Equip</button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // Render item details modal
  const renderItemDetails = () => {
    if (!showItemDetails) return null;
    const item = showItemDetails;

    return (
      <div className="item-details-overlay" onClick={() => setShowItemDetails(null)}>
        <div
          ref={detailsModalRef}
          className={`item-details-modal ${detailsDragging ? 'dragging' : ''}`}
          style={detailsModalStyle}
          onClick={e => e.stopPropagation()}
        >
          <div
            className={`item-details-header ${getRarityClass(item)} draggable`}
            onMouseDown={detailsMouseDown}
            onTouchStart={detailsTouchStart}
          >
            <span className="drag-indicator">⠿</span>
            <span className="item-details-name">{item.name}</span>
            <button className="close-details" onClick={() => setShowItemDetails(null)} onMouseDown={e => e.stopPropagation()}>✕</button>
          </div>

          <div className="item-details-content">
            <div className="item-details-type">
              {item.type || getItemType(item)}
              {item.rarity && <span className="item-rarity">({item.rarity})</span>}
            </div>

            {getDamageInfo(item) && (
              <div className="item-stat-row">
                <span className="stat-label">Damage:</span>
                <span className="stat-value">{getDamageInfo(item)} {item.dmgType || ''}</span>
              </div>
            )}

            {getACInfo(item) && (
              <div className="item-stat-row">
                <span className="stat-label">AC:</span>
                <span className="stat-value">{getACInfo(item)}</span>
              </div>
            )}

            {item.properties && item.properties.length > 0 && (
              <div className="item-stat-row">
                <span className="stat-label">Properties:</span>
                <span className="stat-value">{item.properties.join(', ')}</span>
              </div>
            )}

            {item.range && (
              <div className="item-stat-row">
                <span className="stat-label">Range:</span>
                <span className="stat-value">{item.range}</span>
              </div>
            )}

            {item.weight && (
              <div className="item-stat-row">
                <span className="stat-label">Weight:</span>
                <span className="stat-value">{item.weight} lb.</span>
              </div>
            )}

            {item.description && (
              <div className="item-description">
                {item.description}
              </div>
            )}

            {item.entries && (
              <div className="item-description">
                {item.entries.map((entry, i) => (
                  <p key={i}>{typeof entry === 'string' ? entry : entry.entries?.join(' ') || ''}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="equipment-management-panel">
      {/* Character Summary */}
      <div className="equipment-character-summary">
        <div className="summary-portrait">
          <img
            src={character?.images?.token || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
            alt={character?.name}
          />
        </div>
        <div className="summary-info">
          <div className="summary-name">{character?.name || 'Unknown'}</div>
          <div className="summary-class">{character?.race} {character?.characterClass || character?.class}</div>
          <div className="summary-stats">
            <span className="summary-ac">🛡️ AC {character?.armorClass?.total || 10}</span>
            <span className="summary-hp">❤️ {character?.hitPoints?.current}/{character?.hitPoints?.max}</span>
          </div>
        </div>
      </div>

      {/* Equipment Grid */}
      <div className="equipment-grid-section">
        <div className="section-title">Equipment Slots</div>
        <div className="equipment-slots-grid">
          {EQUIPMENT_SLOTS.map(slot => renderSlot(slot))}
        </div>
      </div>

      {/* Item Selection Panel (when slot selected) */}
      {renderItemSelection()}

      {/* Inventory Quick View */}
      <div className="inventory-quick-section">
        <div className="section-title">
          Inventory ({equippableItems.length} equippable)
        </div>
        <div className="inventory-filter-row">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button
            className={`filter-btn ${filter === 'weapon' ? 'active' : ''}`}
            onClick={() => setFilter('weapon')}
          >
            ⚔️
          </button>
          <button
            className={`filter-btn ${filter === 'armor' ? 'active' : ''}`}
            onClick={() => setFilter('armor')}
          >
            🛡️
          </button>
          <button
            className={`filter-btn ${filter === 'wondrous' ? 'active' : ''}`}
            onClick={() => setFilter('wondrous')}
          >
            ✨
          </button>
        </div>
        <div className="inventory-quick-list">
          {equippableItems
            .filter(item => filter === 'all' || getItemType(item) === filter)
            .map((item, idx) => (
              <div
                key={item.id || idx}
                className={`inventory-quick-item ${getRarityClass(item)}`}
                onClick={() => setShowItemDetails(item)}
                draggable="true"
                onDragStart={(e) => handleDragStart(e, item)}
                onDragEnd={handleDragEnd}
              >
                <span className="quick-item-icon">
                  {item.icon || (getItemType(item) === 'weapon' ? '⚔️' : '📦')}
                </span>
                <span className="quick-item-name">{item.name}</span>
              </div>
            ))}
          {equippableItems.length === 0 && (
            <div className="no-items-message">No equippable items.</div>
          )}
        </div>
      </div>

      {/* Item Details Modal */}
      {renderItemDetails()}
    </div>
  );
};

export default EquipmentManagementPanel;
