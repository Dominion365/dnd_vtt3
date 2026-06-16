/**
 * MerchantPanel.jsx
 * Merchant interface for rest phase shopping
 * Includes buy, sell, haggle, and storage functionality
 * 
 * Now uses GauntletContext for:
 * - Per-player randomized inventory
 * - Persistent haggle results across merchant visits
 * - Storage/layaway system integration
 * - 3D dice support for haggling
 */

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useGame } from '../../../context/GameContext/GameProvider';
import { useGauntletOptional } from '../../../context/GauntletContext';
import { useDice } from '../../../hooks/useDice';
import { generateMerchantInventory } from '../../../systems/MerchantInventoryGenerator';
import { RARITY_CONFIG } from '../../../config/gauntletMerchantItems';
import { MERCHANTS, getMerchant } from '../../Gauntlet/RestPhase/merchants/MerchantData';
import MerchantDialogue from '../../Gauntlet/RestPhase/merchants/MerchantDialogue';
import ItemDescriptionPopup from '../components/ItemDescriptionPopup';
import './MerchantPanel.css';

// Fallback sample items if no inventory is provided
const SAMPLE_MERCHANT_ITEMS = [
  { id: 'potion-healing', name: 'Potion of Healing', price: 50, icon: '🧪', type: 'consumable', description: 'Heals 2d4+2 HP', quantity: 5 },
  { id: 'longsword', name: 'Longsword', price: 15, icon: '⚔️', type: 'weapon', description: 'Versatile (1d10)' },
  { id: 'shield', name: 'Shield', price: 10, icon: '🛡️', type: 'armor', description: '+2 AC' },
];

// Icon mapping for item types
const TYPE_ICONS = {
  potion: '🧪',
  consumable: '🧪',
  elixir: '⚗️',
  scroll: '📜',
  ring: '💍',
  necklace: '📿',
  amulet: '📿',
  cloak: '🧥',
  circlet: '👑',
  headband: '🎀',
  bracers: '🦾',
  boots: '👢',
  weapon: '⚔️',
  armor: '🛡️',
  shield: '🛡️',
  throwable: '💣',
  poison: '☠️',
  gear: '🎒',
  equipment: '⚔️'
};

// Get icon for an item
const getItemIcon = (item) => {
  if (item.icon) return item.icon;
  return TYPE_ICONS[item.type] || TYPE_ICONS[item.slot] || '📦';
};

const MerchantPanel = ({ 
  character, 
  characterId = null,
  merchantId: initialMerchantId = 'brom',
  merchantData = null, // Merchant data from MerchantInventoryGenerator
  merchantName = "Forge-Boss Dranvek", 
  merchantQuote = "Your gold, my goods. Simple transaction.",
  hudSettings = {},
  onBuyItem,
  onSellItem,
  onClose,
  onChangeMerchant // Callback when merchant changes
}) => {
  const gauntlet = useGauntletOptional();
  const { state, dispatch } = useGame();
  const { trigger3DDiceRoll, isRolling: diceIsRolling } = useDice();
  const [activeTab, setActiveTab] = useState('buy');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showHaggle, setShowHaggle] = useState(false);
  const [haggleResult, setHaggleResult] = useState(null);
  const [purchasedItems, setPurchasedItems] = useState(new Set()); // Track purchased items this session
  const [isRolling, setIsRolling] = useState(false); // Track if dice are rolling
  const [merchantId, setMerchantId] = useState(initialMerchantId);
  const [showDialogue, setShowDialogue] = useState(false); // Track dialogue popup visibility
  const [storageMessage, setStorageMessage] = useState(null); // Fading message for storage feedback
  const [showItemDescription, setShowItemDescription] = useState(null); // Item description popup (long-press)
  
  // Long-press handling refs for item info popup
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);

  // Get current merchant data from MERCHANTS config
  const currentMerchant = useMemo(() => getMerchant(merchantId), [merchantId]);
  const allMerchants = useMemo(() => Object.values(MERCHANTS), []);

  // Resolve character ID
  const effectiveCharacterId = characterId || character?.id;
  const currentWave = gauntlet?.state?.wave || 1;
  
  // Get per-player haggle results from context
  const playerHaggleData = gauntlet?.state?.playerHaggleResults?.[effectiveCharacterId]?.[merchantId];
  const haggledThisPhase = playerHaggleData?.haggledThisPhase || false;
  const cannotShopThisRound = playerHaggleData?.cannotShopThisRound || false;
  
  // Use context price modifier if available, otherwise default to 1
  const priceModifier = playerHaggleData?.priceModifier || 1;

  // Get or generate per-player merchant inventory
  const merchantItems = useMemo(() => {
    // First check if we already have generated inventory for this player/merchant
    const existingInventory = gauntlet?.state?.playerMerchantInventories?.[effectiveCharacterId]?.[merchantId];
    
    if (existingInventory && existingInventory.length > 0) {
      // Filter out already purchased items
      return existingInventory.filter(item => 
        !item.purchased && !purchasedItems.has(item.instanceId)
      );
    }
    
    // Generate new inventory for this player
    if (effectiveCharacterId && merchantId) {
      const newInventory = generateMerchantInventory(merchantId, effectiveCharacterId, currentWave);
      
      // Store the generated inventory in context
      if (gauntlet?.setPlayerMerchantInventory) {
        gauntlet.setPlayerMerchantInventory(effectiveCharacterId, merchantId, newInventory);
      }
      
      return newInventory.filter(item => 
        !item.purchased && !purchasedItems.has(item.instanceId)
      );
    }
    
    // Fallback to provided merchantData or sample items
    if (merchantData?.inventory && merchantData.inventory.length > 0) {
      return merchantData.inventory.filter(item => 
        !item.purchased && !purchasedItems.has(item.instanceId)
      );
    }
    
    return SAMPLE_MERCHANT_ITEMS;
  }, [gauntlet?.state?.playerMerchantInventories, effectiveCharacterId, merchantId, merchantData, purchasedItems, currentWave]);

  // Use merchant data if provided, otherwise fallback to MERCHANTS config
  const displayMerchantName = currentMerchant?.name || merchantData?.name || merchantName;
  const displayMerchantQuote = currentMerchant?.quote || merchantData?.quote || merchantQuote;
  const displayMerchantTitle = currentMerchant?.race || merchantData?.title || '';
  const displayMerchantIcon = currentMerchant?.icon || '🧔';
  const displayMerchantLocation = currentMerchant?.location || '';

  // Handle merchant change
  const handleMerchantChange = useCallback((newMerchantId) => {
    setMerchantId(newMerchantId);
    setPurchasedItems(new Set()); // Reset purchased items when switching merchants
    setSelectedItem(null);
    setShowHaggle(false);
    setHaggleResult(null);
    onChangeMerchant?.(newMerchantId);
  }, [onChangeMerchant]);

  // Check for gold in multiple places - sync token and playerCharacters data
  const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  
  // Check playerCharacters Map (source of truth for currency)
  const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
  const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;
  
  const characterGold = Math.max(tokenGold, pcMapGold);
  const partyGold = gauntlet?.state?.partyGold || 0;
  const playerGold = characterGold > 0 ? characterGold : partyGold;
  const playerInventory = character?.inventory?.items || [];

  // Get player storage to check if items are already reserved
  const playerStorage = gauntlet?.state?.playerStorage?.[effectiveCharacterId] || [];
  const storageSlotsFull = playerStorage.length >= 4;

  // Check if item is in storage
  const isInStorage = useCallback((item) => {
    return playerStorage.some(slot => slot.item.id === item.id);
  }, [playerStorage]);

  const handleBuy = (item) => {
    const finalPrice = Math.floor(item.price * priceModifier);
    if (playerGold >= finalPrice) {
      onBuyItem?.(item, finalPrice);
    }
  };

  const handleSell = (item) => {
    const sellPrice = Math.floor((item.price || item.value || 0) * 0.5 * (1 / priceModifier));
    onSellItem?.(item, sellPrice);
  };

  const handleHaggle = (item) => {
    // Don't allow haggling if already haggled this phase
    if (haggledThisPhase) {
      return;
    }
    setSelectedItem(item);
    setShowHaggle(true);
    setHaggleResult(null);
  };

  // Calculate haggle bonuses
  const getHaggleBonuses = useCallback(() => {
    const chaMod = character?.abilityScores?.charisma 
      ? Math.floor((character.abilityScores.charisma.base - 10) / 2)
      : 0;
    const profBonus = character?.proficiencyBonus || 2;
    const persuasionProf = character?.skills?.persuasion?.proficient ? profBonus : 0;
    const persuasionExpert = character?.skills?.persuasion?.expertise ? profBonus : 0;
    const totalBonus = chaMod + persuasionProf + persuasionExpert;
    
    return {
      chaMod,
      profBonus,
      persuasionProf,
      persuasionExpert,
      totalBonus
    };
  }, [character]);

  const attemptHaggle = async () => {
    const bonuses = getHaggleBonuses();
    
    // DC based on item rarity
    const dc = selectedItem?.rarity === 'rare' ? 15 : 
               selectedItem?.rarity === 'veryRare' ? 18 : 
               selectedItem?.rarity === 'epic' ? 20 : 12;
    
    // Check if 3D dice is enabled in HUD settings
    const use3DDice = hudSettings.diceMode === 'digital' && state.settings?.use3DDice;
    
    if (use3DDice) {
      // Use the useDice hook's trigger3DDiceRoll for proper dicebox integration
      setIsRolling(true);
      
      // Create the notation with modifier
      const notation = bonuses.totalBonus >= 0 
        ? `1d20+${bonuses.totalBonus}` 
        : `1d20${bonuses.totalBonus}`;
      
      trigger3DDiceRoll(notation, (result) => {
        setIsRolling(false);
        // result.rolls[0] contains the natural d20 roll
        const naturalRoll = result.rolls ? result.rolls[0] : result.total - bonuses.totalBonus;
        processHaggleResult(naturalRoll, bonuses, dc);
      });
    } else {
      // Instant roll without 3D dice
      const roll = Math.floor(Math.random() * 20) + 1;
      processHaggleResult(roll, bonuses, dc);
    }
  };

  const processHaggleResult = (roll, bonuses, dc) => {
    const total = roll + bonuses.totalBonus;
    let newPriceModifier = 1;
    let resultMessage = '';
    let success = false;
    let critical = false;
    let cannotShop = false;
    
    // New haggling system based on total roll:
    // 4 or lower: Cannot shop that round
    // 5-8: +15% to +5% price increase (scaled)
    // 9-12: No change
    // 13+: Better prices, up to 30% cheaper
    
    if (roll === 1) {
      // Critical fail - cannot shop this round
      cannotShop = true;
      newPriceModifier = 1;
      resultMessage = "Critical failure! The merchant refuses to deal with you this round!";
      critical = true;
    } else if (roll === 20) {
      // Critical success - maximum 30% discount
      newPriceModifier = 0.7;
      resultMessage = "Critical success! 30% discount applied!";
      success = true;
      critical = true;
    } else if (total <= 4) {
      // Cannot shop this round
      cannotShop = true;
      newPriceModifier = 1;
      resultMessage = "The merchant is insulted! They refuse to deal with you this round.";
    } else if (total <= 8) {
      // Price increase: 5-8 gives +15% to +5%
      // 5 = +15%, 6 = +12%, 7 = +8%, 8 = +5%
      const increasePercent = 15 - ((total - 5) * 3.33);
      newPriceModifier = 1 + (Math.max(5, Math.round(increasePercent)) / 100);
      resultMessage = `Poor haggling! Prices increased by ${Math.round((newPriceModifier - 1) * 100)}%.`;
    } else if (total <= 12) {
      // No change
      newPriceModifier = 1;
      resultMessage = "The merchant won't budge on the price.";
    } else if (total <= 15) {
      // Small discount: 13-15 = 5-10% off
      const discountPercent = 5 + ((total - 13) * 2.5);
      newPriceModifier = 1 - (Math.round(discountPercent) / 100);
      resultMessage = `Good haggling! ${Math.round((1 - newPriceModifier) * 100)}% discount applied.`;
      success = true;
    } else if (total <= 18) {
      // Medium discount: 16-18 = 12-20% off
      const discountPercent = 12 + ((total - 16) * 4);
      newPriceModifier = 1 - (Math.round(discountPercent) / 100);
      resultMessage = `Great haggling! ${Math.round((1 - newPriceModifier) * 100)}% discount applied!`;
      success = true;
    } else {
      // High discount: 19+ = 22-30% off
      const discountPercent = Math.min(30, 22 + ((total - 19) * 4));
      newPriceModifier = 1 - (Math.round(discountPercent) / 100);
      resultMessage = `Masterful haggling! ${Math.round((1 - newPriceModifier) * 100)}% discount applied!`;
      success = true;
    }
    
    const haggleResultData = {
      success,
      critical,
      cannotShop,
      roll,
      total,
      dc,
      bonuses,
      message: resultMessage
    };
    
    setHaggleResult(haggleResultData);
    
    // Store the haggle result in context for persistence
    if (gauntlet?.updateHaggleResult && effectiveCharacterId) {
      gauntlet.updateHaggleResult(effectiveCharacterId, merchantId, newPriceModifier, haggleResultData, cannotShop);
    }
  };

  // Show fading storage message
  const showStorageMessage = (message, type = 'success') => {
    setStorageMessage({ message, type });
    // Auto-hide after 2 seconds
    setTimeout(() => {
      setStorageMessage(null);
    }, 2000);
  };

  // Handle reserve item for later purchase
  const handleReserveItem = (item) => {
    console.log('[MerchantPanel] handleReserveItem called:', {
      item: item?.name,
      storageSlotsFull,
      effectiveCharacterId,
      hasGauntlet: !!gauntlet,
      hasAddToStorage: !!gauntlet?.addToStorage
    });
    
    if (storageSlotsFull) {
      console.log('[MerchantPanel] Storage is full, cannot reserve');
      showStorageMessage('Storage is full!', 'error');
      return;
    }
    
    if (isInStorage(item)) {
      console.log('[MerchantPanel] Item already in storage');
      showStorageMessage('Item already in storage!', 'warning');
      return;
    }
    
    const reservePrice = Math.floor(item.price * priceModifier);
    
    if (gauntlet?.addToStorage && effectiveCharacterId) {
      console.log('[MerchantPanel] Calling gauntlet.addToStorage with:', {
        characterId: effectiveCharacterId,
        itemName: item.name,
        merchantId,
        reservePrice
      });
      gauntlet.addToStorage(effectiveCharacterId, item, merchantId, reservePrice);
      showStorageMessage(`${item.name} added to storage!`, 'success');
    } else {
      console.warn('[MerchantPanel] Cannot add to storage - missing gauntlet context or characterId', {
        hasGauntlet: !!gauntlet,
        hasAddToStorage: !!gauntlet?.addToStorage,
        effectiveCharacterId
      });
      
      // Fallback: Try using dispatch directly if gauntlet context is not available
      if (effectiveCharacterId) {
        console.log('[MerchantPanel] Using dispatch fallback for ADD_TO_STORAGE');
        dispatch({
          type: 'ADD_TO_STORAGE',
          payload: { 
            characterId: effectiveCharacterId, 
            item, 
            merchantId, 
            price: reservePrice 
          }
        });
        showStorageMessage(`${item.name} added to storage!`, 'success');
      }
    }
  };

  const getRarityClass = (item) => {
    const rarity = item.rarity || 'common';
    if (rarity === 'mythic') return 'rarity-mythic';
    if (rarity === 'legendary') return 'rarity-legendary';
    if (rarity === 'epic') return 'rarity-epic';
    if (rarity === 'veryRare') return 'rarity-very-rare';
    if (rarity === 'rare') return 'rarity-rare';
    if (rarity === 'uncommon') return 'rarity-uncommon';
    if (rarity === 'magic') return 'rarity-magic';
    return '';
  };

  const getRarityColor = (item) => {
    const rarity = item.rarity || 'common';
    const config = RARITY_CONFIG[rarity];
    return config?.color || '#9d9d9d';
  };

  // Handle buy with tracking of purchased items
  const handleBuyWithTracking = (item) => {
    const finalPrice = Math.floor(item.price * priceModifier);
    if (playerGold >= finalPrice) {
      // Track the purchase
      if (item.instanceId) {
        setPurchasedItems(prev => new Set([...prev, item.instanceId]));
      }
      onBuyItem?.(item, finalPrice);
    }
  };

  // Format bonus display
  const formatBonusBreakdown = (bonuses) => {
    const parts = [];
    if (bonuses.chaMod !== 0) {
      parts.push(`CHA ${bonuses.chaMod >= 0 ? '+' : ''}${bonuses.chaMod}`);
    }
    if (bonuses.persuasionProf > 0) {
      parts.push(`Prof +${bonuses.persuasionProf}`);
    }
    if (bonuses.persuasionExpert > 0) {
      parts.push(`Expert +${bonuses.persuasionExpert}`);
    }
    return parts.length > 0 ? parts.join(', ') : '+0';
  };

  // Long-press handlers for item icons to show item description popup
  const handleItemIconTouchStart = (item, e) => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setShowItemDescription(item);
    }, 500); // 500ms for long-press
  };
  
  const handleItemIconTouchEnd = (e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    // Prevent default only if it was a long press (to avoid closing immediately)
    if (isLongPressRef.current) {
      e.preventDefault();
    }
    isLongPressRef.current = false;
  };
  
  const handleItemIconMouseDown = (item, e) => {
    e.preventDefault();
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setShowItemDescription(item);
    }, 500);
  };
  
  const handleItemIconMouseUp = (e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    isLongPressRef.current = false;
  };
  
  const handleItemIconMouseLeave = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <div className="merchant-panel">
      {/* Merchant Selector */}
      <div className="merchant-selector">
        <div className="merchant-selector-label">Choose Merchant:</div>
        <div className="merchant-selector-buttons">
          {allMerchants.map(merchant => (
            <button
              key={merchant.id}
              className={`merchant-selector-btn ${merchantId === merchant.id ? 'active' : ''}`}
              onClick={() => handleMerchantChange(merchant.id)}
              title={`${merchant.name} - ${merchant.specialty}`}
            >
              <span className="merchant-selector-icon">{merchant.icon}</span>
              <span className="merchant-selector-name">{merchant.name.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Merchant Header */}
      <div className="merchant-header">
        <div className="merchant-portrait">{displayMerchantIcon}</div>
        <div className="merchant-info">
          <div className="merchant-name">{displayMerchantName}</div>
          {displayMerchantTitle && <div className="merchant-title">{displayMerchantTitle}</div>}
          {displayMerchantLocation && <div className="merchant-location">📍 {displayMerchantLocation}</div>}
          <div className="merchant-quote">"{displayMerchantQuote}"</div>
          {currentMerchant?.specialInfo && (
            <div className="merchant-special-info">💡 {currentMerchant.specialInfo}</div>
          )}
        </div>
        <button 
          className="merchant-talk-btn"
          onClick={() => setShowDialogue(true)}
          title="Talk to merchant"
        >
          💬 Talk
        </button>
      </div>

      {/* Tab Bar */}
      <div className="merchant-tabs">
        <button 
          className={`merchant-tab ${activeTab === 'buy' ? 'active' : ''}`}
          onClick={() => setActiveTab('buy')}
        >
          Buy
        </button>
        <button 
          className={`merchant-tab ${activeTab === 'sell' ? 'active' : ''}`}
          onClick={() => setActiveTab('sell')}
        >
          Sell
        </button>
      </div>

      {/* Gold Display */}
      <div className="merchant-gold-display">
        <span>Your Gold:</span>
        <span className="merchant-gold-value">💰 {playerGold} gp</span>
      </div>

      {/* Storage Feedback Message */}
      {storageMessage && (
        <div className={`storage-message storage-message-${storageMessage.type}`}>
          {storageMessage.message}
        </div>
      )}

      {/* Cannot Shop Notice */}
      {cannotShopThisRound && (
        <div className="merchant-cannot-shop-notice">
          🚫 The merchant refuses to deal with you this round!
        </div>
      )}

      {/* Price Modifier Notice */}
      {priceModifier !== 1 && !cannotShopThisRound && (
        <div className={`merchant-price-notice ${priceModifier < 1 ? 'discount' : 'markup'}`}>
          {priceModifier < 1 
            ? `✓ ${Math.round((1 - priceModifier) * 100)}% Discount Active!`
            : `⚠ ${Math.round((priceModifier - 1) * 100)}% Price Increase`
          }
        </div>
      )}

      {/* Items List */}
      <div className={`merchant-items-list ${cannotShopThisRound ? 'shopping-disabled' : ''}`}>
        {cannotShopThisRound ? (
          <div className="merchant-empty cannot-shop">
            <div className="cannot-shop-icon">🚫</div>
            <div className="cannot-shop-text">The merchant won't do business with you this round.</div>
            <div className="cannot-shop-hint">Try again after the next combat.</div>
          </div>
        ) : activeTab === 'buy' ? (
          merchantItems.length === 0 ? (
            <div className="merchant-empty">No items available.</div>
          ) : (
            merchantItems.map(item => {
              const finalPrice = Math.floor(item.price * priceModifier);
              const canAfford = playerGold >= finalPrice;
              const itemKey = item.instanceId || item.id;
              const itemIcon = getItemIcon(item);
              const itemInStorage = isInStorage(item);
              
              return (
                <div 
                  key={itemKey} 
                  className={`merchant-item ${getRarityClass(item)} ${!canAfford ? 'cannot-afford' : ''} ${itemInStorage ? 'in-storage' : ''}`}
                  style={{ '--rarity-color': getRarityColor(item) }}
                >
                  <div 
                    className="merchant-item-icon long-press-target"
                    onMouseDown={(e) => handleItemIconMouseDown(item, e)}
                    onMouseUp={handleItemIconMouseUp}
                    onMouseLeave={handleItemIconMouseLeave}
                    onTouchStart={(e) => handleItemIconTouchStart(item, e)}
                    onTouchEnd={handleItemIconTouchEnd}
                    title="Hold for item details"
                  >
                    {itemIcon}
                  </div>
                  <div className="merchant-item-details">
                    <div className="merchant-item-name" style={{ color: getRarityColor(item) }}>
                      {item.name}
                      {item.limited && <span className="limited-tag">★ Limited</span>}
                      {itemInStorage && <span className="reserved-tag">📦 Reserved</span>}
                    </div>
                    <div className="merchant-item-desc">{item.description}</div>
                    {item.skillBonuses && Object.keys(item.skillBonuses).length > 0 && (
                      <div className="merchant-item-bonuses">
                        {Object.entries(item.skillBonuses).map(([skill, bonus]) => (
                          <span key={skill} className="skill-bonus">+{bonus} {skill}</span>
                        ))}
                      </div>
                    )}
                    {item.favorBonus && (
                      <div className="merchant-item-favor">+{item.favorBonus} Crowd Favor</div>
                    )}
                  </div>
                  <div className="merchant-item-price">
                    {priceModifier !== 1 && (
                      <span className="original-price">{item.price}</span>
                    )}
                    <span className={priceModifier < 1 ? 'discounted' : priceModifier > 1 ? 'increased' : ''}>
                      {finalPrice} gp
                    </span>
                  </div>
                  <div className="merchant-item-actions">
                    <button 
                      className="merchant-btn buy"
                      onClick={() => handleBuyWithTracking(item)}
                      disabled={!canAfford}
                    >
                      Buy
                    </button>
                    <button 
                      className={`merchant-btn reserve ${itemInStorage ? 'reserved' : ''} ${storageSlotsFull ? 'full' : ''}`}
                      onClick={() => handleReserveItem(item)}
                      disabled={itemInStorage || storageSlotsFull}
                      title={itemInStorage ? 'Already reserved' : storageSlotsFull ? 'Storage full' : 'Reserve for later'}
                    >
                      {itemInStorage ? '📦' : '💾'}
                    </button>
                    <button 
                      className={`merchant-btn haggle ${haggledThisPhase ? 'disabled' : ''}`}
                      onClick={() => handleHaggle(item)}
                      disabled={haggledThisPhase}
                      title={haggledThisPhase ? 'Already haggled this rest phase' : 'Attempt to haggle'}
                    >
                      💬
                    </button>
                  </div>
                </div>
              );
            })
          )
        ) : (
          playerInventory.length === 0 ? (
            <div className="merchant-empty">No items to sell.</div>
          ) : (
            playerInventory.map((item, idx) => {
              const sellPrice = Math.floor((item.price || item.value || 10) * 0.5 * (1 / priceModifier));
              
              return (
                <div key={item.id || idx} className="merchant-item">
                  <div 
                    className="merchant-item-icon long-press-target"
                    onMouseDown={(e) => handleItemIconMouseDown(item, e)}
                    onMouseUp={handleItemIconMouseUp}
                    onMouseLeave={handleItemIconMouseLeave}
                    onTouchStart={(e) => handleItemIconTouchStart(item, e)}
                    onTouchEnd={handleItemIconTouchEnd}
                    title="Hold for item details"
                  >
                    {item.icon || '📦'}
                  </div>
                  <div className="merchant-item-details">
                    <div className="merchant-item-name">{item.name}</div>
                    <div className="merchant-item-desc">{item.type}</div>
                  </div>
                  <div className="merchant-item-price">
                    <span className="sell-price">{sellPrice} gp</span>
                  </div>
                  <div className="merchant-item-actions">
                    <button 
                      className="merchant-btn sell"
                      onClick={() => handleSell(item)}
                    >
                      Sell
                    </button>
                  </div>
                </div>
              );
            })
          )
        )}
      </div>

      {/* Merchant Dialogue Popup */}
      {showDialogue && (
        <MerchantDialogue
          merchantId={merchantId}
          character={character}
          isFlipped={hudSettings.isFlipped || false}
          onClose={() => setShowDialogue(false)}
          onReturnToShop={() => setShowDialogue(false)}
        />
      )}

      {/* Haggle Modal */}
      {showHaggle && (
        <div className="haggle-modal-overlay" onClick={() => !isRolling && setShowHaggle(false)}>
          <div className="haggle-modal" onClick={e => e.stopPropagation()}>
            <div className="haggle-title">Haggle Attempt</div>
            
            <div className="haggle-item-info">
              <div className="haggle-item-icon">{selectedItem?.icon || getItemIcon(selectedItem)}</div>
              <div className="haggle-item-name">{selectedItem?.name}</div>
              <div className="haggle-item-price">Current: {Math.floor(selectedItem?.price * priceModifier)} gp</div>
            </div>

            {!haggleResult ? (
              <>
                <div className="haggle-stats">
                  <div className="haggle-stat-row">
                    <span className="haggle-stat-label">Skill Check:</span>
                    <span className="haggle-stat-value">Persuasion</span>
                  </div>
                  
                  {/* Detailed bonus breakdown */}
                  <div className="haggle-bonus-breakdown">
                    <div className="bonus-header">Your Bonuses:</div>
                    <div className="bonus-row">
                      <span className="bonus-label">🎭 Charisma Modifier:</span>
                      <span className="bonus-value">{getHaggleBonuses().chaMod >= 0 ? '+' : ''}{getHaggleBonuses().chaMod}</span>
                    </div>
                    {getHaggleBonuses().persuasionProf > 0 && (
                      <div className="bonus-row">
                        <span className="bonus-label">✓ Proficiency (Persuasion):</span>
                        <span className="bonus-value">+{getHaggleBonuses().persuasionProf}</span>
                      </div>
                    )}
                    {getHaggleBonuses().persuasionExpert > 0 && (
                      <div className="bonus-row">
                        <span className="bonus-label">⭐ Expertise (Persuasion):</span>
                        <span className="bonus-value">+{getHaggleBonuses().persuasionExpert}</span>
                      </div>
                    )}
                    <div className="bonus-row total">
                      <span className="bonus-label">Total Bonus:</span>
                      <span className="bonus-value">+{getHaggleBonuses().totalBonus}</span>
                    </div>
                  </div>
                  
                  <div className="haggle-stat-row">
                    <span className="haggle-stat-label">Difficulty:</span>
                    <span className="haggle-stat-value">
                      DC {selectedItem?.rarity === 'rare' ? 15 : 
                          selectedItem?.rarity === 'veryRare' ? 18 : 
                          selectedItem?.rarity === 'epic' ? 20 : 12}
                      <span className="dc-rarity">({selectedItem?.rarity || 'common'})</span>
                    </span>
                  </div>
                  {hudSettings.diceMode === 'digital' && state.settings?.use3DDice && (
                    <div className="haggle-dice-mode">
                      🎲 3D Dice Enabled
                    </div>
                  )}
                </div>

                <div className="haggle-warning">
                  ⚠️ Warning: Failed haggle may increase prices!
                  {haggledThisPhase && (
                    <div className="haggle-already-done">
                      You've already haggled this rest phase.
                    </div>
                  )}
                </div>

                <div className="haggle-actions">
                  <button className="haggle-cancel" onClick={() => setShowHaggle(false)} disabled={isRolling}>
                    Cancel
                  </button>
                  <button 
                    className="haggle-attempt" 
                    onClick={attemptHaggle}
                    disabled={isRolling || haggledThisPhase}
                  >
                    {isRolling ? 'Rolling...' : 'Attempt Haggle'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className={`haggle-result ${haggleResult.success ? 'success' : 'failure'} ${haggleResult.critical ? 'critical' : ''}`}>
                  <div className="haggle-roll">
                    <span className="roll-dice">🎲</span>
                    <span className="roll-natural">[{haggleResult.roll}]</span>
                    <span className="roll-bonus">
                      + {haggleResult.bonuses.totalBonus} ({formatBonusBreakdown(haggleResult.bonuses)})
                    </span>
                    <span className="roll-equals">=</span>
                    <span className={`roll-total ${haggleResult.roll === 20 ? 'crit' : ''} ${haggleResult.roll === 1 ? 'fumble' : ''}`}>
                      {haggleResult.total}
                    </span>
                    <span className="roll-vs">vs DC {haggleResult.dc}</span>
                  </div>
                  {haggleResult.roll === 20 && <div className="crit-banner">⭐ CRITICAL SUCCESS! ⭐</div>}
                {haggleResult.roll === 1 && <div className="fumble-banner">💀 CRITICAL FAILURE! 💀</div>}
                {haggleResult.cannotShop && (
                  <div className="cannot-shop-banner">🚫 Cannot shop this round!</div>
                )}
                <div className="haggle-message">{haggleResult.message}</div>
                </div>

                <div className="haggle-actions">
                  <button className="haggle-close" onClick={() => setShowHaggle(false)}>
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Item Description Popup (long-press on item icon) */}
      {showItemDescription && (
        <ItemDescriptionPopup
          item={showItemDescription}
          corner={hudSettings.corner || 'bottomLeft'}
          isRotated={hudSettings.isRotated || false}
          onClose={() => setShowItemDescription(null)}
        />
      )}
    </div>
  );
};

export default MerchantPanel;
