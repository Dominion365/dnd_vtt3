/**
 * TradePanel.jsx
 * Item trading interface between party members
 * Allows players to exchange items, gold, and equipment
 */

import React, { useState } from 'react';

const TradePanel = ({ 
  character,
  partyMembers = [],
  onTradeItem,
  onTradeGold,
  onClose 
}) => {
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [goldToTrade, setGoldToTrade] = useState(0);
  const [tradeMode, setTradeMode] = useState('give'); // 'give' or 'request'
  const [showConfirm, setShowConfirm] = useState(false);

  // Get character's gold - check both token data and playerCharacters Map
  // This fixes the discrepancy with InventoryTab
  const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  
  // Also check playerCharacters Map directly (this is where UPDATE_PC_CURRENCY updates gold)
  // Note: TradePanel may not have access to state.playerCharacters, so we'll use the character object
  // The character object passed in should already be from the correct source
  const playerGold = tokenGold;
  const playerInventory = character?.inventory?.items || [];

  // Filter out current character from party members
  const availablePartners = partyMembers.filter(
    member => member.id !== character?.id
  );

  const toggleItemSelection = (item) => {
    setSelectedItems(prev => {
      const exists = prev.find(i => i.id === item.id);
      if (exists) {
        return prev.filter(i => i.id !== item.id);
      }
      return [...prev, item];
    });
  };

  const handleConfirmTrade = () => {
    if (!selectedPartner) return;

    // Execute trade
    if (selectedItems.length > 0) {
      selectedItems.forEach(item => {
        onTradeItem?.(character.id, selectedPartner.id, item, tradeMode);
      });
    }

    if (goldToTrade > 0) {
      onTradeGold?.(character.id, selectedPartner.id, goldToTrade, tradeMode);
    }

    // Reset state
    setSelectedItems([]);
    setGoldToTrade(0);
    setShowConfirm(false);
  };

  const getTotalValue = () => {
    const itemValue = selectedItems.reduce((sum, item) => sum + (item.price || item.value || 0), 0);
    return itemValue + goldToTrade;
  };

  return (
    <div className="trade-panel">
      {/* Trade Header */}
      <div className="trade-header">
        <div className="trade-title">Trade Items</div>
        <div className="trade-subtitle">
          Exchange items and gold with party members
        </div>
      </div>

      {/* Partner Selection */}
      <div className="trade-section">
        <div className="trade-section-label">Trade With</div>
        <div className="trade-partners">
          {availablePartners.length === 0 ? (
            <div className="trade-no-partners">
              No party members nearby
            </div>
          ) : (
            availablePartners.map(partner => (
              <div
                key={partner.id}
                className={`trade-partner ${selectedPartner?.id === partner.id ? 'selected' : ''}`}
                onClick={() => setSelectedPartner(partner)}
              >
                <div className="trade-partner-token">
                  <img 
                    src={partner.images?.token || partner.tokenPath || '/assets/portraits/default.png'}
                    alt={partner.name}
                  />
                </div>
                <div className="trade-partner-info">
                  <div className="trade-partner-name">{partner.name}</div>
                  <div className="trade-partner-class">{partner.class}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {selectedPartner && (
        <>
          {/* Trade Mode Toggle */}
          <div className="trade-section">
            <div className="trade-mode-toggle">
              <button
                className={`trade-mode-btn ${tradeMode === 'give' ? 'active' : ''}`}
                onClick={() => setTradeMode('give')}
              >
                Give Items
              </button>
              <button
                className={`trade-mode-btn ${tradeMode === 'request' ? 'active' : ''}`}
                onClick={() => setTradeMode('request')}
              >
                Request Items
              </button>
            </div>
          </div>

          {/* Gold Trading */}
          <div className="trade-section">
            <div className="trade-section-label">
              {tradeMode === 'give' ? 'Gold to Give' : 'Gold to Request'}
            </div>
            <div className="trade-gold-input">
              <button
                className="trade-gold-btn"
                onClick={() => setGoldToTrade(prev => Math.max(0, prev - 10))}
                disabled={goldToTrade < 10}
              >
                -10
              </button>
              <button
                className="trade-gold-btn"
                onClick={() => setGoldToTrade(prev => Math.max(0, prev - 1))}
                disabled={goldToTrade < 1}
              >
                -1
              </button>
              <div className="trade-gold-display">
                <span className="trade-gold-icon">💰</span>
                <span className="trade-gold-value">{goldToTrade}</span>
                <span className="trade-gold-label">gp</span>
              </div>
              <button
                className="trade-gold-btn"
                onClick={() => setGoldToTrade(prev => tradeMode === 'give' ? Math.min(playerGold, prev + 1) : prev + 1)}
                disabled={tradeMode === 'give' && goldToTrade >= playerGold}
              >
                +1
              </button>
              <button
                className="trade-gold-btn"
                onClick={() => setGoldToTrade(prev => tradeMode === 'give' ? Math.min(playerGold, prev + 10) : prev + 10)}
                disabled={tradeMode === 'give' && goldToTrade >= playerGold}
              >
                +10
              </button>
            </div>
            {tradeMode === 'give' && (
              <div className="trade-gold-available">
                Available: {playerGold} gp
              </div>
            )}
          </div>

          {/* Items Selection */}
          <div className="trade-section">
            <div className="trade-section-label">
              {tradeMode === 'give' ? 'Your Items' : `${selectedPartner.name}'s Items`}
            </div>
            <div className="trade-items-list">
              {tradeMode === 'give' ? (
                playerInventory.length === 0 ? (
                  <div className="trade-empty">No items to trade</div>
                ) : (
                  playerInventory.map((item, idx) => {
                    const isSelected = selectedItems.find(i => i.id === item.id);
                    return (
                      <div
                        key={item.id || idx}
                        className={`trade-item ${isSelected ? 'selected' : ''}`}
                        onClick={() => toggleItemSelection(item)}
                      >
                        <div className="trade-item-check">
                          {isSelected ? '☑' : '☐'}
                        </div>
                        <div className="trade-item-icon">{item.icon || '📦'}</div>
                        <div className="trade-item-info">
                          <div className="trade-item-name">{item.name}</div>
                          <div className="trade-item-value">
                            {item.price || item.value || 0} gp
                          </div>
                        </div>
                        {item.quantity > 1 && (
                          <div className="trade-item-qty">x{item.quantity}</div>
                        )}
                      </div>
                    );
                  })
                )
              ) : (
                <div className="trade-request-note">
                  Select items to request from {selectedPartner.name}
                </div>
              )}
            </div>
          </div>

          {/* Trade Summary */}
          {(selectedItems.length > 0 || goldToTrade > 0) && (
            <div className="trade-summary">
              <div className="trade-summary-title">Trade Summary</div>
              <div className="trade-summary-content">
                <div className="trade-summary-direction">
                  {tradeMode === 'give' 
                    ? `You → ${selectedPartner.name}`
                    : `${selectedPartner.name} → You`
                  }
                </div>
                {selectedItems.length > 0 && (
                  <div className="trade-summary-items">
                    {selectedItems.length} item(s)
                  </div>
                )}
                {goldToTrade > 0 && (
                  <div className="trade-summary-gold">
                    {goldToTrade} gold
                  </div>
                )}
                <div className="trade-summary-total">
                  Total Value: ~{getTotalValue()} gp
                </div>
              </div>
            </div>
          )}

          {/* Trade Actions */}
          <div className="trade-actions">
            <button className="trade-cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              className="trade-confirm-btn"
              onClick={() => setShowConfirm(true)}
              disabled={selectedItems.length === 0 && goldToTrade === 0}
            >
              {tradeMode === 'give' ? 'Give Items' : 'Request Items'}
            </button>
          </div>
        </>
      )}

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="trade-confirm-overlay" onClick={() => setShowConfirm(false)}>
          <div className="trade-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="trade-confirm-title">Confirm Trade</div>
            <div className="trade-confirm-content">
              <p>
                {tradeMode === 'give' 
                  ? `Give the following to ${selectedPartner?.name}?`
                  : `Request the following from ${selectedPartner?.name}?`
                }
              </p>
              {selectedItems.length > 0 && (
                <ul className="trade-confirm-items">
                  {selectedItems.map((item, idx) => (
                    <li key={idx}>{item.name}</li>
                  ))}
                </ul>
              )}
              {goldToTrade > 0 && (
                <p className="trade-confirm-gold">💰 {goldToTrade} gold</p>
              )}
            </div>
            <div className="trade-confirm-actions">
              <button 
                className="trade-confirm-no"
                onClick={() => setShowConfirm(false)}
              >
                No, Cancel
              </button>
              <button 
                className="trade-confirm-yes"
                onClick={handleConfirmTrade}
              >
                Yes, Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TradePanel;
