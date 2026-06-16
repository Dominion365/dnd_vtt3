/**
 * EnhancedMerchantPanel.jsx - Full Merchant Shopping Interface
 * 
 * The main merchant UI component that allows players to:
 * - Browse merchant inventory
 * - Buy and sell items
 * - Haggle for better prices
 * - Reserve items for later purchase
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useGauntlet } from '../../../../context/GauntletContext';
import { getMerchant, getRarityClass, formatPrice } from './MerchantData';
import { generateMerchantInventory } from '../../../../systems/MerchantInventoryGenerator';
import {
  attemptHaggle,
  canHaggle,
  HAGGLE_SKILLS,
  formatHaggleResult,
  getMerchantResponse,
  getSkillBonus
} from './HaggleSystem';
import { canAddToStorage, getStorageStats } from '../storage/StorageSystem';
import { useDragScroll } from '../../../../hooks/useDragScroll';
import './EnhancedMerchantPanel.css';

// ═══════════════════════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Merchant Header - Shows merchant info and portrait
 */
const MerchantHeader = ({ merchant, relation }) => (
  <div className="merchant-header">
    <div className="merchant-portrait">
      <span className="merchant-icon">{merchant.icon}</span>
    </div>
    <div className="merchant-info">
      <h2 className="merchant-name">{merchant.name}</h2>
      <p className="merchant-race">{merchant.race}</p>
      <p className="merchant-quote">"{merchant.quote}"</p>
    </div>
    {relation?.priceModifier !== 1 && (
      <div className={`merchant-relation ${relation.priceModifier < 1 ? 'discount' : 'markup'}`}>
        {relation.priceModifier < 1 
          ? `${Math.round((1 - relation.priceModifier) * 100)}% OFF`
          : `${Math.round((relation.priceModifier - 1) * 100)}% ↑`
        }
      </div>
    )}
  </div>
);

/**
 * Item Row - Single item in the inventory list
 */
const ItemRow = ({ 
  item, 
  mode, 
  priceModifier, 
  playerGold, 
  onBuy, 
  onHaggle, 
  onReserve,
  storageAvailable,
  canHaggleItem
}) => {
  const displayPrice = mode === 'buy' 
    ? Math.floor(item.price * priceModifier)
    : Math.floor(item.price * 0.3); // 30% sell value
  
  const canAfford = playerGold >= displayPrice;
  const isPurchased = item.purchased;
  
  if (isPurchased) return null;
  
  return (
    <div className={`item-row ${getRarityClass(item.rarity)} ${!canAfford && mode === 'buy' ? 'cannot-afford' : ''}`}>
      <div className="item-icon">{item.icon}</div>
      
      <div className="item-details">
        <div className="item-name-row">
          <span className="item-name">{item.name}</span>
          {item.limited && <span className="limited-badge">Limited</span>}
          {item.factionBonus && <span className="faction-badge">Faction</span>}
        </div>
        <div className="item-effect">{item.effect}</div>
        {item.damage && <div className="item-damage">Damage: {item.damage}</div>}
        {item.ac && <div className="item-ac">AC: {item.ac}</div>}
      </div>
      
      <div className="item-price">
        <span className="gold-icon">💰</span>
        <span className={`price-value ${!canAfford && mode === 'buy' ? 'red' : ''}`}>
          {displayPrice}
        </span>
      </div>
      
      <div className="item-actions">
        {mode === 'buy' ? (
          <>
            <button 
              className="buy-btn"
              onClick={() => onBuy(item, displayPrice)}
              disabled={!canAfford}
              title={canAfford ? 'Buy this item' : 'Not enough gold'}
            >
              Buy
            </button>
            {canHaggleItem && (
              <button 
                className="haggle-btn"
                onClick={() => onHaggle(item)}
                title="Attempt to haggle for a better price"
              >
                Haggle
              </button>
            )}
            {storageAvailable && (
              <button 
                className="reserve-btn"
                onClick={() => onReserve(item, displayPrice)}
                title="Reserve for later purchase"
              >
                📦
              </button>
            )}
          </>
        ) : (
          <button 
            className="sell-btn"
            onClick={() => onBuy(item, displayPrice)}
            title="Sell this item"
          >
            Sell
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * Haggle Modal - Skill selection and result display
 */
const HaggleModal = ({ 
  item, 
  character, 
  merchantId, 
  merchantRelation,
  onResult, 
  onCancel 
}) => {
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [result, setResult] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  
  const skills = Object.values(HAGGLE_SKILLS).map(skill => ({
    ...skill,
    bonus: getSkillBonus(character, skill.id)
  }));
  
  const handleAttempt = () => {
    if (!selectedSkill) return;
    
    setIsRolling(true);
    
    // Add dramatic delay
    setTimeout(() => {
      const haggleResult = attemptHaggle(
        character, 
        merchantId, 
        selectedSkill, 
        item, 
        merchantRelation
      );
      setResult(haggleResult);
      setIsRolling(false);
    }, 1000);
  };
  
  const handleConfirm = () => {
    onResult(result);
  };
  
  const formatted = result ? formatHaggleResult(result) : null;
  
  return (
    <div className="haggle-modal-overlay" onClick={onCancel}>
      <div className="haggle-modal" onClick={e => e.stopPropagation()}>
        <div className="haggle-header">
          <h3>Haggle for {item.name}</h3>
          <button className="close-btn" onClick={onCancel}>✕</button>
        </div>
        
        <div className="haggle-info">
          <div className="haggle-item">
            <span className="item-icon">{item.icon}</span>
            <span className="item-name">{item.name}</span>
          </div>
          <div className="price-info">
            <span>Current Price: </span>
            <span className="price">💰 {item.price} gp</span>
          </div>
        </div>
        
        {!result ? (
          <>
            <div className="skill-selection">
              <p className="skill-prompt">Choose your approach:</p>
              <div className="skill-buttons">
                {skills.map(skill => (
                  <button
                    key={skill.id}
                    className={`skill-btn ${selectedSkill === skill.id ? 'selected' : ''}`}
                    onClick={() => setSelectedSkill(skill.id)}
                  >
                    <span className="skill-icon">{skill.icon}</span>
                    <div className="skill-info">
                      <span className="skill-name">{skill.name}</span>
                      <span className="skill-flavor">{skill.flavor}</span>
                    </div>
                    <span className="skill-bonus">
                      {skill.bonus >= 0 ? '+' : ''}{skill.bonus}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            
            <div className="haggle-warning">
              ⚠️ Failed haggle attempts may increase prices!
            </div>
            
            <div className="haggle-actions">
              <button className="cancel-btn" onClick={onCancel}>Cancel</button>
              <button 
                className="attempt-btn"
                onClick={handleAttempt}
                disabled={!selectedSkill || isRolling}
              >
                {isRolling ? '🎲 Rolling...' : 'Attempt Haggle'}
              </button>
            </div>
          </>
        ) : (
          <div className={`haggle-result ${formatted.isSuccess ? 'success' : 'failure'} ${formatted.isCritical ? 'critical' : ''}`}>
            <div className="result-title">{formatted.title}</div>
            <div className="roll-display">{formatted.rollDisplay}</div>
            <div className="dc-display">vs {formatted.dcDisplay}</div>
            
            <div className="merchant-response">
              "{getMerchantResponse(merchantId, result)}"
            </div>
            
            {formatted.isSuccess && (
              <div className="new-price">
                <span className="label">New Price:</span>
                <span className="old-price">💰 {formatted.originalPrice}</span>
                <span className="arrow">→</span>
                <span className="discounted-price">💰 {formatted.newPrice}</span>
                <span className="savings">({formatted.priceChange})</span>
              </div>
            )}
            
            {!formatted.isSuccess && result.type === 'criticalFailure' && (
              <div className="penalty-warning">
                ⚠️ Prices increased! Cannot haggle next rest phase.
              </div>
            )}
            
            <div className="result-actions">
              <button className="confirm-btn" onClick={handleConfirm}>
                {formatted.isSuccess ? 'Accept Deal' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * EnhancedMerchantPanel - Main merchant shopping interface
 */
const EnhancedMerchantPanel = ({ 
  merchantId, 
  character, 
  corner,
  onClose,
  onPurchaseComplete
}) => {
  const { state, dispatch } = useGauntlet();
  
  // State
  const [activeTab, setActiveTab] = useState('buy');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showHaggle, setShowHaggle] = useState(false);
  const [notification, setNotification] = useState(null);
  const [haggleResult, setHaggleResult] = useState(null);
  
  // Get merchant data
  const merchant = getMerchant(merchantId);
  const merchantRelation = state.merchantRelations?.[merchantId] || { priceModifier: 1.0 };
  
  // Get or generate inventory (system-level generator uses seeded RNG)
  const inventory = useMemo(() => {
    const merchantEntry = state.merchantInventories?.[merchantId];
    // merchantInventories stores { ...config, inventory: [...] } per merchant
    const existingInventory = Array.isArray(merchantEntry) ? merchantEntry : merchantEntry?.inventory;
    if (existingInventory && existingInventory.length > 0) {
      return existingInventory;
    }
    // Generate new seeded inventory if none exists
    return generateMerchantInventory(
      merchantId,
      character?.id || 'party',
      state.wave || 1,
      { previousPurchases: state.merchantPreviousPurchases || [] }
    );
  }, [merchantId, state.merchantInventories, state.wave, character?.id, state.merchantPreviousPurchases]);
  
  // Apply haggle result to inventory item
  const displayInventory = useMemo(() => {
    if (!haggleResult || !haggleResult.isSuccess) return inventory;
    
    return inventory.map(item => {
      if (item.instanceId === selectedItem?.instanceId) {
        return {
          ...item,
          price: haggleResult.finalPrice,
          haggled: true
        };
      }
      return item;
    });
  }, [inventory, haggleResult, selectedItem]);
  
  // Get player data
  const playerGold = state.partyGold || 0;
  const playerStorage = state.playerStorage?.[character?.id] || [];
  const storageStats = getStorageStats(playerStorage);
  
  // Check if can haggle
  const haggleCheck = canHaggle(character?.id, merchantId, merchantRelation);
  
  // Show notification
  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };
  
  // Handle buy
  const handleBuy = (item, finalPrice) => {
    if (playerGold < finalPrice) {
      showNotification('Not enough gold!', 'error');
      return;
    }
    
    // Dispatch purchase
    dispatch({ type: 'SPEND_GOLD', payload: finalPrice });
    
    // Mark item as purchased in inventory
    const merchantEntry = state.merchantInventories?.[merchantId];
    if (merchantEntry) {
      const existingInventory = Array.isArray(merchantEntry) ? merchantEntry : merchantEntry?.inventory;
      if (existingInventory) {
        const updatedInventory = existingInventory.map(i =>
          i.instanceId === item.instanceId ? { ...i, purchased: true } : i
        );
        // Preserve the merchant config object shape if present
        const updatedMerchantEntry = Array.isArray(merchantEntry)
          ? updatedInventory
          : { ...merchantEntry, inventory: updatedInventory };
        dispatch({
          type: 'SET_MERCHANT_INVENTORIES',
          payload: {
            ...state.merchantInventories,
            [merchantId]: updatedMerchantEntry
          }
        });
      }
    }

    // Track limited item purchases to prevent reappearing
    if (item.limited) {
      dispatch({
        type: 'TRACK_MERCHANT_PURCHASE',
        payload: item.id
      });
    }
    
    showNotification(`Purchased ${item.name} for ${finalPrice} gp!`, 'success');
    
    // Clear haggle result
    setHaggleResult(null);
    setSelectedItem(null);
    
    // Callback
    if (onPurchaseComplete) {
      onPurchaseComplete(item, finalPrice);
    }
  };
  
  // Handle haggle
  const handleHaggle = (item) => {
    setSelectedItem(item);
    setShowHaggle(true);
  };
  
  // Handle haggle result
  const handleHaggleResult = (result) => {
    setShowHaggle(false);
    
    if (result.type === 'success' || result.type === 'criticalSuccess') {
      setHaggleResult(result);
      showNotification(`Haggle successful! New price: ${result.finalPrice} gp`, 'success');
    } else if (result.type === 'criticalFailure') {
      // Update merchant relation
      dispatch({
        type: 'UPDATE_MERCHANT_RELATION',
        payload: {
          merchantId,
          changes: {
            priceModifier: (merchantRelation.priceModifier || 1) * result.nextPurchaseModifier,
            lockedUntilWave: (state.wave || 1) + (result.lockedTurns || 1)
          }
        }
      });
      showNotification('Haggle failed! Prices increased.', 'error');
    } else {
      showNotification('Haggle failed. Price unchanged.', 'info');
    }
    
    setSelectedItem(null);
  };
  
  // Handle reserve
  const handleReserve = (item, price) => {
    const check = canAddToStorage(playerStorage, item);
    if (!check.canAdd) {
      showNotification(check.reason, 'error');
      return;
    }

    dispatch({
      type: 'ADD_TO_STORAGE',
      payload: {
        characterId: character?.id,
        item,
        merchantId,
        price
      }
    });

    showNotification(`Reserved ${item.name} for later purchase`, 'success');
  };

  // Add touch scrolling to item list
  const itemListRef = useRef(null);
  useDragScroll({
    containerRef: itemListRef,
    enabled: true,
    direction: 'vertical',
    friction: 0.92
  });

  if (!merchant) {
    return <div className="merchant-error">Merchant not found</div>;
  }
  
  return (
    <div className="enhanced-merchant-panel">
      {/* Merchant Header */}
      <MerchantHeader merchant={merchant} relation={merchantRelation} />
      
      {/* Tabs */}
      <div className="merchant-tabs">
        <button 
          className={`tab-btn ${activeTab === 'buy' ? 'active' : ''}`}
          onClick={() => setActiveTab('buy')}
        >
          Buy
        </button>
        <button 
          className={`tab-btn ${activeTab === 'sell' ? 'active' : ''}`}
          onClick={() => setActiveTab('sell')}
        >
          Sell
        </button>
      </div>
      
      {/* Gold Bar */}
      <div className="gold-bar">
        <span className="gold-label">Your Gold:</span>
        <span className="gold-value">💰 {playerGold} gp</span>
        <span className="storage-indicator">
          📦 {storageStats.usedSlots}/{storageStats.maxSlots}
        </span>
      </div>
      
      {/* Notification */}
      {notification && (
        <div className={`merchant-notification ${notification.type}`}>
          {notification.message}
        </div>
      )}
      
      {/* Item List */}
      <div className="item-list" ref={itemListRef}>
        {activeTab === 'buy' ? (
          displayInventory.filter(i => !i.purchased).length > 0 ? (
            displayInventory
              .filter(i => !i.purchased)
              .map(item => (
                <ItemRow
                  key={item.instanceId}
                  item={item}
                  mode="buy"
                  priceModifier={item.haggled ? 1 : merchantRelation.priceModifier}
                  playerGold={playerGold}
                  onBuy={handleBuy}
                  onHaggle={handleHaggle}
                  onReserve={handleReserve}
                  storageAvailable={!storageStats.isFull}
                  canHaggleItem={haggleCheck.canHaggle && !item.haggled}
                />
              ))
          ) : (
            <div className="empty-inventory">
              <p>No items available</p>
            </div>
          )
        ) : (
          <div className="sell-section">
            <p className="sell-info">
              Sell items from your inventory for 30% of their value.
              Successful haggling can increase this to 40-50%.
            </p>
            {/* TODO: Show character's inventory items for selling */}
            <div className="empty-inventory">
              <p>Selling coming soon...</p>
            </div>
          </div>
        )}
      </div>
      
      {/* Haggle Modal */}
      {showHaggle && selectedItem && (
        <HaggleModal
          item={selectedItem}
          character={character}
          merchantId={merchantId}
          merchantRelation={merchantRelation}
          onResult={handleHaggleResult}
          onCancel={() => {
            setShowHaggle(false);
            setSelectedItem(null);
          }}
        />
      )}
    </div>
  );
};

export default EnhancedMerchantPanel;
