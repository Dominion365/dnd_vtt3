/**
 * CalimportMerchantPanel.jsx — Faction Wars district merchant shopping UI
 * 
 * Shows a merchant's permanent stock + tenday rotating stock.
 * Allows purchasing items. Shows a "Refreshes in X days" timer for rotating items.
 */

import React, { useState, useMemo, useCallback } from 'react';
import { CALIMPORT_MERCHANTS, generateMerchantStock } from './CalimportMerchantData';
import { useFactionWars } from '../../context/FactionWarsContext';
import './FactionWars.css';

// Rarity color map
const RARITY_COLORS = {
    common: '#9d9d9d',
    uncommon: '#1eff00',
    rare: '#0070dd',
    veryRare: '#a335ee',
    legendary: '#ff8000',
};

const CalimportMerchantPanel = ({ merchantId, onClose, playerGold = 0, onPurchase }) => {
    const { state } = useFactionWars();
    const [selectedItem, setSelectedItem] = useState(null);
    const [purchasedItems, setPurchasedItems] = useState(new Set());
    const [showConfirm, setShowConfirm] = useState(null);

    const merchant = CALIMPORT_MERCHANTS[merchantId];
    if (!merchant) return null;

    // Calculate current tenday number
    const tendayNumber = Math.floor(state.daysElapsed / 10);
    // Days until next restock
    const daysUntilRestock = 10 - (state.daysElapsed % 10);

    // Generate stock (memoized by tenday)
    const stock = useMemo(() => {
        return generateMerchantStock(merchantId, tendayNumber);
    }, [merchantId, tendayNumber]);

    const handleBuy = useCallback((item) => {
        if (purchasedItems.has(item.instanceId)) return;
        setShowConfirm(item);
    }, [purchasedItems]);

    const confirmPurchase = useCallback(() => {
        if (!showConfirm) return;
        setPurchasedItems(prev => new Set([...prev, showConfirm.instanceId]));
        if (onPurchase) {
            onPurchase(showConfirm);
        }
        setShowConfirm(null);
    }, [showConfirm, onPurchase]);

    const getRarityColor = (rarity) => RARITY_COLORS[rarity] || '#9d9d9d';

    const renderItem = (item) => {
        const isPurchased = purchasedItems.has(item.instanceId);
        const canAfford = playerGold >= item.price;
        const isSelected = selectedItem?.instanceId === item.instanceId;

        return (
            <div
                key={item.instanceId}
                className={`fw-merchant-item ${isPurchased ? 'purchased' : ''} ${isSelected ? 'selected' : ''} ${!canAfford && !isPurchased ? 'too-expensive' : ''}`}
                onClick={() => setSelectedItem(isSelected ? null : item)}
                style={{ borderLeftColor: getRarityColor(item.rarity) }}
            >
                <div className="fw-merchant-item-icon">{item.icon}</div>
                <div className="fw-merchant-item-info">
                    <span className="fw-merchant-item-name" style={{ color: getRarityColor(item.rarity) }}>
                        {item.name}
                    </span>
                    <span className="fw-merchant-item-effect">{item.effect}</span>
                </div>
                <div className="fw-merchant-item-price">
                    {isPurchased ? (
                        <span className="fw-sold">SOLD</span>
                    ) : (
                        <>
                            <span className={`fw-gold ${!canAfford ? 'insufficient' : ''}`}>
                                {item.price} gp
                            </span>
                            <button
                                className="fw-buy-btn"
                                disabled={!canAfford}
                                onClick={(e) => { e.stopPropagation(); handleBuy(item); }}
                            >
                                Buy
                            </button>
                        </>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="fw-merchant-panel">
            {/* Header */}
            <div className="fw-merchant-header">
                <img
                    src={merchant.portrait}
                    alt={merchant.name}
                    className="fw-merchant-portrait"
                />
                <div className="fw-merchant-header-info">
                    <h2 className="fw-merchant-name">{merchant.name}</h2>
                    <span className="fw-merchant-specialty">{merchant.specialty}</span>
                    <p className="fw-merchant-quote">"{merchant.quote}"</p>
                </div>
                <button className="fw-merchant-close" onClick={onClose}>✕</button>
            </div>

            {/* Gold display */}
            <div className="fw-merchant-gold-bar">
                <span>💰 Your Gold: <strong>{playerGold} gp</strong></span>
                <span className="fw-restock-timer">🔄 Restock in {daysUntilRestock} day{daysUntilRestock !== 1 ? 's' : ''}</span>
            </div>

            {/* Permanent Stock */}
            <div className="fw-merchant-section">
                <h3 className="fw-merchant-section-title">📦 Always Available</h3>
                <div className="fw-merchant-items">
                    {stock.permanent.map(renderItem)}
                </div>
            </div>

            {/* Rotating Stock */}
            <div className="fw-merchant-section">
                <h3 className="fw-merchant-section-title">
                    ✨ This Tenday's Special Stock
                    <span className="fw-tenday-badge">Tenday {tendayNumber + 1}</span>
                </h3>
                <div className="fw-merchant-items">
                    {stock.rotating.length > 0 ? (
                        stock.rotating.map(renderItem)
                    ) : (
                        <div className="fw-merchant-empty">No special items this tenday.</div>
                    )}
                </div>
            </div>

            {/* Selected Item Detail */}
            {selectedItem && (
                <div className="fw-merchant-detail">
                    <div className="fw-detail-header">
                        <span className="fw-detail-icon">{selectedItem.icon}</span>
                        <span className="fw-detail-name" style={{ color: getRarityColor(selectedItem.rarity) }}>
                            {selectedItem.name}
                        </span>
                        <span className="fw-detail-rarity" style={{ color: getRarityColor(selectedItem.rarity) }}>
                            [{selectedItem.rarity}]
                        </span>
                    </div>
                    <p className="fw-detail-effect">{selectedItem.effect}</p>
                    {selectedItem.damage && <p className="fw-detail-damage">⚔️ Damage: {selectedItem.damage}</p>}
                    {selectedItem.weight && <p className="fw-detail-weight">⚖️ Weight: {selectedItem.weight} lbs</p>}
                    <p className="fw-detail-price">💰 Price: {selectedItem.price} gp</p>
                </div>
            )}

            {/* Purchase Confirmation */}
            {showConfirm && (
                <div className="fw-merchant-confirm-overlay" onClick={() => setShowConfirm(null)}>
                    <div className="fw-merchant-confirm" onClick={e => e.stopPropagation()}>
                        <p>Purchase <strong style={{ color: getRarityColor(showConfirm.rarity) }}>{showConfirm.name}</strong> for <strong>{showConfirm.price} gp</strong>?</p>
                        <div className="fw-confirm-buttons">
                            <button className="fw-confirm-yes" onClick={confirmPurchase}>✅ Buy</button>
                            <button className="fw-confirm-no" onClick={() => setShowConfirm(null)}>❌ Cancel</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CalimportMerchantPanel;
