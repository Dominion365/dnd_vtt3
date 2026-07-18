/**
 * StoragePanel.jsx - UI Component for Player Storage/Layaway System
 * 
 * Displays the player's reserved items from merchants.
 * Allows purchasing or removing reserved items.
 */

import React, { useEffect, useState, useRef } from 'react';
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
import CompendiumItemWindow from '../../../Compendium/CompendiumItemWindow';
import ItemArtwork from '../../../GauntletHUD/components/ItemArtwork';
import { getDepositCreditForPurchase } from '../../../../systems/MerchantReservationSystem';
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
  onRemove,
  onInspect
}) => {
  const formatted = formatStorageSlot(slot, currentWave);
  const availableQuantity = Math.max(1, Math.floor(Number(slot.reservedQuantity ?? slot.item?.quantity) || 1));
  const [purchaseQuantity, setPurchaseQuantity] = useState(1);
  const payment = getDepositCreditForPurchase(slot, purchaseQuantity);
  const totalPrice = payment.dueNow;
  const canAfford = playerGold >= payment.dueNow;
  const longPressTimerRef = useRef(null);
  const longPressStartRef = useRef(null);

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressStartRef.current = null;
  };

  const startLongPress = (clientX, clientY) => {
    cancelLongPress();
    longPressStartRef.current = { x: clientX, y: clientY };
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null;
      onInspect?.(slot.item);
    }, 500);
  };

  const moveLongPress = (clientX, clientY) => {
    const start = longPressStartRef.current;
    if (start && Math.hypot(clientX - start.x, clientY - start.y) >= 8) {
      cancelLongPress();
    }
  };

  useEffect(() => () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
  }, []);

  useEffect(() => {
    setPurchaseQuantity(current => Math.max(1, Math.min(current, availableQuantity)));
  }, [availableQuantity]);
  
  return (
    <div className={`storage-slot filled ${getRarityClass(slot.item.rarity)}`}>
      <div
        className="slot-item-icon long-press-target"
        onMouseDown={(event) => startLongPress(event.clientX, event.clientY)}
        onMouseMove={(event) => moveLongPress(event.clientX, event.clientY)}
        onMouseUp={cancelLongPress}
        onMouseLeave={cancelLongPress}
        onTouchStart={(event) => {
          const touch = event.touches[0];
          if (touch) startLongPress(touch.clientX, touch.clientY);
        }}
        onTouchMove={(event) => {
          const touch = event.touches[0];
          if (touch) moveLongPress(touch.clientX, touch.clientY);
        }}
        onTouchEnd={cancelLongPress}
        onTouchCancel={cancelLongPress}
        title="Hold for item details"
        role="button"
        aria-label={`Hold to inspect ${slot.item.name}`}
      >
        <ItemArtwork item={slot.item} fallback={slot.item.icon || '📦'} />
      </div>
      
      <div className="slot-item-info">
        <div className="slot-item-name">{slot.item.name}</div>
        <div className="slot-item-merchant">
          From: {getMerchantDisplayName(slot.merchantId)}
        </div>
        <div className="slot-item-price">
          <span className="gold-icon">💰</span>
          <span className={`price-value ${!canAfford ? 'cannot-afford' : ''}`}>
            {slot.reservedPrice} gp each
          </span>
        </div>
        <div className="slot-item-stock">
          Reserved stock: {availableQuantity}
        </div>
        {Number(slot.depositPaid) > 0 && (
          <div className="slot-item-deposit">Deposit credit remaining: {slot.depositPaid} gp</div>
        )}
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
        {availableQuantity > 1 && (
          <div className="storage-quantity-control" aria-label={`Quantity of ${slot.item.name} to buy`}>
            <button
              type="button"
              onClick={() => setPurchaseQuantity(quantity => Math.max(1, quantity - 1))}
              disabled={purchaseQuantity <= 1}
              aria-label={`Buy fewer ${slot.item.name}`}
            >−</button>
            <span>{purchaseQuantity}</span>
            <button
              type="button"
              onClick={() => setPurchaseQuantity(quantity => Math.min(availableQuantity, quantity + 1))}
              disabled={purchaseQuantity >= availableQuantity}
              aria-label={`Buy more ${slot.item.name}`}
            >+</button>
          </div>
        )}
        <button 
          className="buy-btn"
          onClick={() => onPurchase(slotIndex, purchaseQuantity)}
          disabled={!canAfford}
          title={canAfford ? 'Purchase this item' : 'Not enough gold'}
        >
          {canAfford ? `Buy ${totalPrice} gp` : `Need ${totalPrice} gp`}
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
  onPurchaseComplete,
  corner = 'bottomLeft',
  isRotated = false,
  anchorRef = null
}) => {
  const { state: gameState, dispatch: gameDispatch } = useGame();
  const gauntlet = useGauntletOptional();
  const [notification, setNotification] = useState(null);
  const [inspectedItem, setInspectedItem] = useState(null);
  
  // Use gauntlet context if available, otherwise fall back to game context
  const state = gauntlet?.state || gameState.gauntletState || {};
  const dispatch = gauntlet?.dispatch || gameDispatch;
  
  // Get player storage
  const storage = state.playerStorage?.[characterId] || [];
  const stats = getStorageStats(storage);
  
  // Match the merchant panel: use the character's purse, with party gold as a legacy fallback.
  const pcFromMap = gameState.playerCharacters?.get?.(characterId);
  const characterGold = Math.max(
    Number(character?.inventory?.gold ?? character?.inventory?.gp ?? character?.gold) || 0,
    Number(pcFromMap?.inventory?.gold ?? pcFromMap?.inventory?.gp ?? pcFromMap?.gold) || 0
  );
  const playerGold = characterGold > 0 ? characterGold : (state.partyGold || 0);
  const currentWave = state.wave || 1;
  
  // Show notification
  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };
  
  // Handle purchase
  const handlePurchase = (slotIndex, requestedQuantity = 1) => {
    const slot = storage[slotIndex];
    if (!slot) return;

    const availableQuantity = Math.max(1, Math.floor(Number(slot.reservedQuantity ?? slot.item?.quantity) || 1));
    const purchaseQuantity = Math.max(1, Math.min(availableQuantity, Math.floor(Number(requestedQuantity) || 1)));
    const payment = getDepositCreditForPurchase(slot, purchaseQuantity);
    const totalPrice = payment.dueNow;

    if (playerGold < totalPrice) {
      showNotification('Not enough gold!', 'error');
      return;
    }

    const purchasedItem = { ...slot.item, quantity: purchaseQuantity };
    const remainingQuantity = availableQuantity - purchaseQuantity;

    // Dispatch purchase actions
    if (characterGold > 0) {
      gameDispatch({
        type: 'UPDATE_PC_CURRENCY',
        payload: { characterId, currencyType: 'gold', value: characterGold - totalPrice }
      });
    } else {
      dispatch({ type: 'SPEND_GOLD', payload: totalPrice });
    }
    dispatch({
      type: remainingQuantity > 0 ? 'UPDATE_STORAGE_QUANTITY' : 'REMOVE_FROM_STORAGE',
      payload: remainingQuantity > 0
        ? { characterId, slotIndex, quantity: remainingQuantity, depositPaid: payment.creditRemaining }
        : { characterId, slotIndex }
    });

    showNotification(
      `Purchased ${slot.item.name}${purchaseQuantity > 1 ? ` ×${purchaseQuantity}` : ''}!`,
      'success'
    );
    
    // Callback for parent component (e.g., to add item to inventory)
    if (onPurchaseComplete) {
      onPurchaseComplete(purchasedItem, totalPrice, purchaseQuantity);
    } else {
      gameDispatch({
        type: 'ADD_INVENTORY_ITEM',
        payload: { characterId, item: purchasedItem }
      });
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
            onInspect={setInspectedItem}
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

      {inspectedItem && (
        <CompendiumItemWindow
          item={inspectedItem}
          category="items"
          onClose={() => setInspectedItem(null)}
          compact={true}
          hudCorner={corner}
          rotated={isRotated}
          anchorRef={anchorRef}
          matchAnchorSize={true}
        />
      )}
    </div>
  );
};

export default StoragePanel;
