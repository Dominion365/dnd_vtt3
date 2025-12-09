/**
 * GiftPanel.jsx - Gift Selection Panel for Sponsor Interactions
 * 
 * Allows players to select items from their inventory to gift to faction sponsors.
 */

import React, { useState, useMemo } from 'react';
import { 
  calculateGiftValue, 
  isGiftable, 
  getGiftCategory,
  getGiftCategoryColor,
  getGiftableItems,
  getGiftPreview 
} from './GiftingSystem';
import { FACTION_DATA } from './SponsorDialogueData';
import './GiftPanel.css';

const GiftPanel = ({ 
  factionId, 
  character, 
  inventory = [],
  onGift, 
  onClose 
}) => {
  const [selectedItem, setSelectedItem] = useState(null);
  
  const faction = FACTION_DATA[factionId];
  
  // Get all giftable items with calculated values
  const giftableItems = useMemo(() => {
    return getGiftableItems(inventory, factionId);
  }, [inventory, factionId]);
  
  // Get preview for selected item
  const selectedPreview = useMemo(() => {
    if (!selectedItem) return null;
    return getGiftPreview(selectedItem, factionId);
  }, [selectedItem, factionId]);
  
  const handleSelectItem = (item) => {
    setSelectedItem(item);
  };
  
  const handleConfirmGift = () => {
    if (selectedItem) {
      onGift(selectedItem);
    }
  };
  
  const getRarityClass = (rarity) => {
    if (!rarity) return '';
    return rarity.toLowerCase().replace(/\s+/g, '-');
  };
  
  const getItemIcon = (item) => {
    // Return appropriate icon based on item type
    if (item.icon) return item.icon;
    
    const type = item.type?.toLowerCase() || '';
    if (type.includes('weapon')) return '⚔️';
    if (type.includes('armor')) return '🛡️';
    if (type.includes('potion')) return '🧪';
    if (type.includes('scroll')) return '📜';
    if (type.includes('ring')) return '💍';
    if (type.includes('gem')) return '💎';
    if (type.includes('art')) return '🖼️';
    if (type.includes('treasure')) return '👑';
    if (type.includes('gold')) return '🪙';
    return '📦';
  };
  
  return (
    <div className="gift-panel-overlay" onClick={onClose}>
      <div className="gift-panel" onClick={e => e.stopPropagation()}>
        <div className="gift-panel-header">
          <h3>Select a Gift</h3>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        
        <p className="gift-hint">
          <span className="hint-icon">💡</span>
          Magic items and treasure impress {faction?.shortName || 'sponsors'}. 
          Mundane items do not.
        </p>
        
        {giftableItems.length === 0 ? (
          <div className="no-gifts">
            <span className="no-gifts-icon">📭</span>
            <p>You have nothing worthy to offer.</p>
            <p className="no-gifts-hint">
              Find magic items or treasure to gift to sponsors.
            </p>
          </div>
        ) : (
          <>
            <div className="gift-item-grid">
              {giftableItems.map((item, index) => {
                const isSelected = selectedItem?.id === item.id || 
                                   (selectedItem && !selectedItem.id && selectedItem.name === item.name && index === giftableItems.indexOf(selectedItem));
                const value = item.giftValue || calculateGiftValue(item, factionId);
                const category = item.giftCategory || getGiftCategory(value);
                
                return (
                  <div 
                    key={item.id || `${item.name}-${index}`}
                    className={`gift-item ${isSelected ? 'selected' : ''} ${getRarityClass(item.rarity)} ${category}`}
                    onClick={() => handleSelectItem(item)}
                  >
                    <div className="item-icon">{getItemIcon(item)}</div>
                    <div className="item-info">
                      <span className={`item-name ${getRarityClass(item.rarity)}`}>
                        {item.name}
                      </span>
                      <span 
                        className="item-value"
                        style={{ color: getGiftCategoryColor(category) }}
                      >
                        +{value} Standing
                      </span>
                    </div>
                    {item.rarity && (
                      <span className={`rarity-badge ${getRarityClass(item.rarity)}`}>
                        {item.rarity}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            
            {/* Selected Item Preview */}
            {selectedPreview && (
              <div className="gift-preview">
                <div className="preview-header">
                  <span className="preview-icon">{getItemIcon(selectedItem)}</span>
                  <span className="preview-name">{selectedItem.name}</span>
                </div>
                <div 
                  className="preview-value"
                  style={{ color: selectedPreview.color }}
                >
                  {selectedPreview.description}
                </div>
                <div className={`preview-category ${selectedPreview.category}`}>
                  Expected Reaction: {selectedPreview.category.replace(/_/g, ' ').toUpperCase()}
                </div>
              </div>
            )}
          </>
        )}
        
        <div className="gift-actions">
          <button className="cancel-btn" onClick={onClose}>
            Cancel
          </button>
          <button 
            className="gift-btn"
            onClick={handleConfirmGift}
            disabled={!selectedItem}
          >
            Offer Gift
          </button>
        </div>
      </div>
    </div>
  );
};

export default GiftPanel;
