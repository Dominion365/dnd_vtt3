/**
 * MerchantPanel.jsx
 * Merchant interface for rest phase shopping
 * Includes buy, sell, and haggle functionality
 */

import React, { useState } from 'react';
import './MerchantPanel.css';

// Sample merchant inventory - in production this would come from GauntletContext
const SAMPLE_MERCHANT_ITEMS = [
  { id: 'potion-healing', name: 'Potion of Healing', price: 50, icon: '🧪', type: 'consumable', description: 'Heals 2d4+2 HP', quantity: 5 },
  { id: 'longsword', name: 'Longsword', price: 15, icon: '⚔️', type: 'weapon', description: 'Versatile (1d10)' },
  { id: 'shield', name: 'Shield', price: 10, icon: '🛡️', type: 'armor', description: '+2 AC' },
  { id: 'chain-mail', name: 'Chain Mail', price: 75, icon: '🥋', type: 'armor', description: 'AC 16, Stealth Disadvantage' },
  { id: 'scroll-fireball', name: 'Scroll of Fireball', price: 150, icon: '📜', type: 'consumable', description: 'One-time 8d6 fire damage', rarity: 'rare', limited: true },
  { id: 'longsword-plus-1', name: '+1 Longsword', price: 350, icon: '⚔️', type: 'weapon', description: '+1 to attack and damage', rarity: 'rare', limited: true },
  { id: 'rope-50ft', name: 'Rope (50 ft)', price: 1, icon: '🪢', type: 'gear', description: 'Hemp rope' },
  { id: 'torch-5', name: 'Torches (5)', price: 1, icon: '🔥', type: 'gear', description: 'Light for 1 hour each', quantity: 10 },
];

const MerchantPanel = ({ 
  character, 
  merchantName = "Forge-Boss Dranvek", 
  merchantQuote = "Your gold, my goods. Simple transaction.",
  onBuyItem,
  onSellItem,
  onClose 
}) => {
  const [activeTab, setActiveTab] = useState('buy');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showHaggle, setShowHaggle] = useState(false);
  const [haggleResult, setHaggleResult] = useState(null);
  const [priceModifier, setPriceModifier] = useState(1); // 1 = normal, <1 = discount, >1 = markup

  const playerGold = character?.inventory?.gold || character?.gold || 0;
  const playerInventory = character?.inventory?.items || [];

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
    setSelectedItem(item);
    setShowHaggle(true);
    setHaggleResult(null);
  };

  const attemptHaggle = () => {
    // Simulate haggle check
    const chaMod = character?.abilityScores?.charisma 
      ? Math.floor((character.abilityScores.charisma.base - 10) / 2)
      : 0;
    const profBonus = character?.proficiencyBonus || 2;
    const persuasionProf = character?.skills?.persuasion?.proficient ? profBonus : 0;
    const bonus = chaMod + persuasionProf;
    
    const roll = Math.floor(Math.random() * 20) + 1;
    const total = roll + bonus;
    
    // DC based on item rarity
    const dc = selectedItem?.rarity === 'rare' ? 15 : 12;
    
    if (roll === 1) {
      // Critical fail - prices increase
      setPriceModifier(1.1);
      setHaggleResult({
        success: false,
        critical: true,
        roll,
        total,
        dc,
        message: "The merchant is offended! Prices increased by 10%."
      });
    } else if (total >= dc) {
      // Success - discount
      const discount = roll === 20 ? 0.8 : 0.9;
      setPriceModifier(discount);
      setHaggleResult({
        success: true,
        roll,
        total,
        dc,
        message: `Success! ${roll === 20 ? '20%' : '10%'} discount applied.`
      });
    } else {
      // Fail
      setHaggleResult({
        success: false,
        roll,
        total,
        dc,
        message: "The merchant won't budge on the price."
      });
    }
  };

  const getRarityClass = (item) => {
    if (item.rarity === 'rare') return 'rarity-rare';
    if (item.rarity === 'magic') return 'rarity-magic';
    return '';
  };

  return (
    <div className="merchant-panel">
      {/* Merchant Header */}
      <div className="merchant-header">
        <div className="merchant-portrait">🧔</div>
        <div className="merchant-info">
          <div className="merchant-name">{merchantName}</div>
          <div className="merchant-quote">"{merchantQuote}"</div>
        </div>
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

      {/* Price Modifier Notice */}
      {priceModifier !== 1 && (
        <div className={`merchant-price-notice ${priceModifier < 1 ? 'discount' : 'markup'}`}>
          {priceModifier < 1 
            ? `✓ ${Math.round((1 - priceModifier) * 100)}% Discount Active!`
            : `⚠ ${Math.round((priceModifier - 1) * 100)}% Price Increase`
          }
        </div>
      )}

      {/* Items List */}
      <div className="merchant-items-list">
        {activeTab === 'buy' ? (
          SAMPLE_MERCHANT_ITEMS.map(item => {
            const finalPrice = Math.floor(item.price * priceModifier);
            const canAfford = playerGold >= finalPrice;
            
            return (
              <div 
                key={item.id} 
                className={`merchant-item ${getRarityClass(item)} ${!canAfford ? 'cannot-afford' : ''}`}
              >
                <div className="merchant-item-icon">{item.icon}</div>
                <div className="merchant-item-details">
                  <div className="merchant-item-name">
                    {item.name}
                    {item.limited && <span className="limited-tag">★ Limited</span>}
                  </div>
                  <div className="merchant-item-desc">{item.description}</div>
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
                    onClick={() => handleBuy(item)}
                    disabled={!canAfford}
                  >
                    Buy
                  </button>
                  <button 
                    className="merchant-btn haggle"
                    onClick={() => handleHaggle(item)}
                    title="Attempt to haggle"
                  >
                    💬
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          playerInventory.length === 0 ? (
            <div className="merchant-empty">No items to sell.</div>
          ) : (
            playerInventory.map((item, idx) => {
              const sellPrice = Math.floor((item.price || item.value || 10) * 0.5 * (1 / priceModifier));
              
              return (
                <div key={item.id || idx} className="merchant-item">
                  <div className="merchant-item-icon">{item.icon || '📦'}</div>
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

      {/* Haggle Modal */}
      {showHaggle && (
        <div className="haggle-modal-overlay" onClick={() => setShowHaggle(false)}>
          <div className="haggle-modal" onClick={e => e.stopPropagation()}>
            <div className="haggle-title">Haggle Attempt</div>
            
            <div className="haggle-item-info">
              <div className="haggle-item-icon">{selectedItem?.icon}</div>
              <div className="haggle-item-name">{selectedItem?.name}</div>
              <div className="haggle-item-price">Current: {Math.floor(selectedItem?.price * priceModifier)} gp</div>
            </div>

            {!haggleResult ? (
              <>
                <div className="haggle-stats">
                  <div>Your Persuasion Bonus: +{
                    (character?.abilityScores?.charisma 
                      ? Math.floor((character.abilityScores.charisma.base - 10) / 2)
                      : 0) + (character?.skills?.persuasion?.proficient ? (character?.proficiencyBonus || 2) : 0)
                  }</div>
                  <div>Difficulty: DC {selectedItem?.rarity === 'rare' ? 15 : 12}</div>
                </div>

                <div className="haggle-warning">
                  ⚠️ Warning: Failed haggle may increase prices!
                </div>

                <div className="haggle-actions">
                  <button className="haggle-cancel" onClick={() => setShowHaggle(false)}>
                    Cancel
                  </button>
                  <button className="haggle-attempt" onClick={attemptHaggle}>
                    Attempt Haggle
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className={`haggle-result ${haggleResult.success ? 'success' : 'failure'}`}>
                  <div className="haggle-roll">
                    🎲 Rolled: [{haggleResult.roll}] + bonus = {haggleResult.total} vs DC {haggleResult.dc}
                  </div>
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
    </div>
  );
};

export default MerchantPanel;
