/**
 * EquipmentManagementPanel.jsx
 * Equipment management interface for Gauntlet mode
 * Allows players to equip/unequip items from inventory
 */

import React, { useState, useMemo } from 'react';
import './EquipmentManagementPanel.css';

// Equipment slot configuration
const EQUIPMENT_SLOTS = [
  { key: 'mainHand', label: 'Main Hand', icon: '⚔️', types: ['weapon'] },
  { key: 'offHand', label: 'Off Hand', icon: '🛡️', types: ['weapon', 'shield'] },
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

// Get item type from item data
const getItemType = (item) => {
  if (!item) return null;
  
  // Check explicit type
  if (item.type) {
    const type = item.type.toLowerCase();
    if (type.includes('weapon') || type === 'sword' || type === 'axe' || type === 'mace') return 'weapon';
    if (type.includes('armor') || type.includes('mail') || type.includes('plate')) return 'armor';
    if (type.includes('shield')) return 'shield';
    if (type.includes('ring')) return 'ring';
    if (type.includes('wondrous') || type.includes('magic')) return 'wondrous';
  }
  
  // Check category
  if (item.weaponCategory) return 'weapon';
  if (item.armorCategory || item.ac) return 'armor';
  
  return 'gear';
};

// Get item rarity class
const getRarityClass = (item) => {
  if (!item?.rarity) return '';
  const rarity = typeof item.rarity === 'string' ? item.rarity.toLowerCase() : '';
  if (rarity.includes('legendary')) return 'legendary';
  if (rarity.includes('very rare')) return 'very-rare';
  if (rarity.includes('rare')) return 'rare';
  if (rarity.includes('uncommon')) return 'uncommon';
  return '';
};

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

const EquipmentManagementPanel = ({ 
  character, 
  onEquip,
  onUnequip,
  onClose 
}) => {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showItemDetails, setShowItemDetails] = useState(null);
  const [filter, setFilter] = useState('all');

  // Get current equipment
  const equipment = character?.equipment || {};
  
  // Get inventory items
  const inventoryItems = character?.inventory?.items || [];
  
  // Filter items that can be equipped
  const equippableItems = useMemo(() => {
    return inventoryItems.filter(item => {
      const type = getItemType(item);
      return ['weapon', 'armor', 'shield', 'ring', 'wondrous'].includes(type);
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

  // Render equipment slot
  const renderSlot = (slot) => {
    const equippedItem = equipment[slot.key];
    const isEmpty = !equippedItem;
    const isSelected = selectedSlot === slot.key;
    
    return (
      <div 
        key={slot.key}
        className={`equipment-slot-card ${isEmpty ? 'empty' : ''} ${isSelected ? 'selected' : ''} ${getRarityClass(equippedItem)}`}
        onClick={() => setSelectedSlot(isSelected ? null : slot.key)}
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
        <div className="item-details-modal" onClick={e => e.stopPropagation()}>
          <div className={`item-details-header ${getRarityClass(item)}`}>
            <span className="item-details-name">{item.name}</span>
            <button className="close-details" onClick={() => setShowItemDetails(null)}>✕</button>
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
