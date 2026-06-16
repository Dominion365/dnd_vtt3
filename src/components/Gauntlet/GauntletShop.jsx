import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import './Gauntlet.css';

const GauntletShop = ({ inventory, onClose, onBuy }) => {
  const { state, dispatch } = useGame();
  const [activeTab, setActiveTab] = useState('buy'); // 'buy' or 'sell'

  // Helper to get first player's inventory (simplified for single-screen coop)
  // Ideally this would select a specific character
  const pc = Array.from(state.playerCharacters.values())[0];
  const playerItems = pc ? pc.inventory.items : [];
  const playerGold = pc ? (pc.inventory.gold || pc.inventory.gp || 0) : 0;

  const handleSell = (item) => {
      // Logic handled here since it's specific to the sell tab, or pass up?
      // GauntletManager generally handles 'Buy', let's implement 'Sell' dispatch here for simplicity
      // or pass 'onSell' prop. The prompt implied updating GauntletShop to have the tab.
      // Let's do the dispatch here to avoid cluttering Manager if possible, but Manager holds the logic.
      // Better: Dispatch standard inventory actions.

      if (!pc) return;

      const sellValue = Math.floor(item.cost ? item.cost / 2 : 0);

      if (confirm(`Sell ${item.name} for ${sellValue} GP?`)) {
          // 1. Remove Item
          dispatch({
              type: 'REMOVE_INVENTORY_ITEM',
              payload: {
                  characterId: pc.id,
                  itemId: item.id
              }
          });

          // 2. Add Gold
          dispatch({
              type: 'UPDATE_PC_CURRENCY',
              payload: {
                  characterId: pc.id,
                  currencyType: 'gold',
                  value: playerGold + sellValue
              }
          });
      }
  };

  return (
    <div className="gauntlet-shop-overlay">
        <div className="gauntlet-shop-container">
            <div className="shop-header">
                <h2>Arena Market</h2>
                <div className="shop-tabs">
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
                <div className="shop-gold">Gold: {playerGold} GP</div>
                <button className="close-button" onClick={onClose}>×</button>
            </div>

            <div className="shop-content">
                {activeTab === 'buy' && (
                    <div className="shop-items-grid">
                        {inventory.map(item => (
                            <div key={item.id || item.name} className="shop-item-card">
                                <div className="item-name">{item.name}</div>
                                <div className="item-desc">{item.rarity} {item.type}</div>
                                <div className="item-cost">{item.cost} GP</div>
                                <button
                                    className="gauntlet-btn small"
                                    onClick={() => onBuy(item)}
                                    disabled={playerGold < item.cost}
                                >
                                    Buy
                                </button>
                            </div>
                        ))}
                        {inventory.length === 0 && <div className="empty-msg">Shop is empty!</div>}
                    </div>
                )}

                {activeTab === 'sell' && (
                    <div className="shop-items-grid">
                        {playerItems.map(item => (
                            <div key={item.id} className="shop-item-card">
                                <div className="item-name">{item.name}</div>
                                <div className="item-desc">{item.type}</div>
                                <div className="item-cost">Value: {Math.floor((item.cost || 0)/2)} GP</div>
                                <button
                                    className="gauntlet-btn small secondary"
                                    onClick={() => handleSell(item)}
                                >
                                    Sell
                                </button>
                            </div>
                        ))}
                        {playerItems.length === 0 && <div className="empty-msg">Inventory is empty!</div>}
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default GauntletShop;
