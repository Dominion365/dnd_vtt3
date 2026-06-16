/**
 * StoragePanel.jsx - UI Component for Player Storage/Layaway System
 * 
 * Displays the player's reserved items from merchants.
 * Allows purchasing or removing reserved items.
 */

import React, { useState, useRef } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useGauntletOptional } from '../../../../context/GauntletContext';
import {
  getStorageStats,
  formatStorageSlot,
  getMerchantDisplayName,
  STORAGE_CONFIG
} from './StorageSystem';
import { getRarityClass } from '../merchants/MerchantData';
import { useDragScroll } from '../../../../hooks/useDragScroll';
import './StoragePanel.css';

/**
 * Empty Slot Component
 */
const EmptySlot = ({ slotIndex }) => (
  <div className="storage-slot empty">
    <div className="empty-slot-content">
      <span className="empty-icon">+</span>
      <span className="empty-text">Empty Slot</span>
    </div>
  </div>
);

/**
 * Filled Slot Component
 */
const FilledSlot = ({ 
  slot, 
  slotIndex, 
  currentWave, 
  playerGold, 
  onPurchase, 
  onRemove 
}) => {
  const formatted = formatStorageSlot(slot, currentWave);
  const canAfford = playerGold >= slot.reservedPrice;
  
  return (
    <div className={`storage-slot filled ${getRarityClass(slot.item.rarity)}`}>
      <div className="slot-item-icon">{slot.item.icon}</div>
      
      <div className="slot-item-info">
        <div className="slot-item-name">{slot.item.name}</div>
        <div className="slot-item-merchant">
          From: {getMerchantDisplayName(slot.merchantId)}
        </div>
        <div className="slot-item-price">
          <span className="gold-icon">💰</span>
          <span className={`price-value ${!canAfford ? 'cannot-afford' : ''}`}>
            {slot.reservedPrice} gp
          </span>
        </div>
        {formatted.wavesHeld > 0 && (
          <div className="slot-item-held">
            Reserved {formatted.wavesHeld} wave{formatted.wavesHeld !== 1 ? 's' : ''} ago
          </div>
        )}
        {formatted.isExpiring && (
          <div className="slot-expiring-warning">
            ⚠️ Expires in {formatted.expiresIn} wave{formatted.expiresIn !== 1 ? 's' : ''}!
          </div>
        )}
      </div>
      
      <div className="slot-actions">
        <button 
          className="buy-btn"
          onClick={() => onPurchase(slotIndex)}
          disabled={!canAfford}
          title={canAfford ? 'Purchase this item' : 'Not enough gold'}
        >
          {canAfford ? 'Buy' : '💰'}
        </button>
        <button 
          className="remove-btn"
          onClick={() => onRemove(slotIndex)}
          title="Remove from storage"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

/**
 * StoragePanel - Main Component
 */
const StoragePanel = ({ 
  characterId, 
  character,
  onClose,
  onPurchaseComplete
}) => {
  const { state: gameState, dispatch: gameDispatch } = useGame();
  const gauntlet = useGauntletOptional();
  const [notification, setNotification] = useState(null);
  
  // Use gauntlet context if available, otherwise fall back to game context
  const state = gauntlet?.state || gameState.gauntletState || {};
  const dispatch = gauntlet?.dispatch || gameDispatch;
  
  // Get player storage
  const storage = state.playerStorage?.[characterId] || [];
  const stats = getStorageStats(storage);
  
  // Get player gold (from party gold in gauntlet mode)
  const playerGold = state.partyGold || 0;
  const currentWave = state.wave || 1;
  
  // Show notification
  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };
  
  // Handle purchase
  const handlePurchase = (slotIndex) => {
    const slot = storage[slotIndex];
    if (!slot) return;
    
    if (playerGold < slot.reservedPrice) {
      showNotification('Not enough gold!', 'error');
      return;
    }
    
    // Dispatch purchase actions
    dispatch({ type: 'SPEND_GOLD', payload: slot.reservedPrice });
    dispatch({ 
      type: 'REMOVE_FROM_STORAGE', 
      payload: { characterId, slotIndex } 
    });
    
    showNotification(`Purchased ${slot.item.name}!`, 'success');
    
    // Callback for parent component (e.g., to add item to inventory)
    if (onPurchaseComplete) {
      onPurchaseComplete(slot.item, slot.reservedPrice);
    }
  };
  
  // Handle remove
  const handleRemove = (slotIndex) => {
    const slot = storage[slotIndex];
    if (!slot) return;

    dispatch({
      type: 'REMOVE_FROM_STORAGE',
      payload: { characterId, slotIndex }
    });

    showNotification(`Removed ${slot.item.name} from storage`, 'info');
  };

  // Add touch scrolling to storage grid
  const storageGridRef = useRef(null);
  useDragScroll({
    containerRef: storageGridRef,
    enabled: true,
    direction: 'vertical',
    friction: 0.92
  });

  // Render slot array (always show 4 slots)
  const renderSlots = () => {
    const slots = [];
    
    for (let i = 0; i < STORAGE_CONFIG.maxSlots; i++) {
      const slot = storage[i];
      
      if (slot) {
        slots.push(
          <FilledSlot
            key={i}
            slot={slot}
            slotIndex={i}
            currentWave={currentWave}
            playerGold={playerGold}
            onPurchase={handlePurchase}
            onRemove={handleRemove}
          />
        );
      } else {
        slots.push(<EmptySlot key={i} slotIndex={i} />);
      }
    }
    
    return slots;
  };
  
  return (
    <div className="storage-panel">
      {/* Header */}
      <div className="storage-header">
        <h3>📦 Reserved Items</h3>
        <span className="storage-slots-count">
          {stats.usedSlots}/{stats.maxSlots} slots used
        </span>
      </div>
      
      {/* Notification */}
      {notification && (
        <div className={`storage-notification ${notification.type}`}>
          {notification.message}
        </div>
      )}
      
      {/* Storage Grid */}
      <div className="storage-grid" ref={storageGridRef}>
        {renderSlots()}
      </div>
      
      {/* Footer Stats */}
      <div className="storage-footer">
        <div className="storage-stats">
          {stats.totalValue > 0 && (
            <span className="total-value">
              Total Value: 💰 {stats.totalValue} gp
            </span>
          )}
        </div>
        <div className="gold-display">
          <span className="gold-icon">💰</span>
          <span className="gold-value">{playerGold} gp</span>
        </div>
      </div>
      
      {/* Help Text */}
      {stats.isEmpty && (
        <div className="storage-help">
          <p>
            Reserve items from merchants to purchase later.
            Prices are locked when you reserve an item.
          </p>
        </div>
      )}
    </div>
  );
};

export default StoragePanel;
