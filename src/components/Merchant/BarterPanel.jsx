/**
 * BarterPanel.jsx
 * Three-column barter popup: player inventory | trade offers | merchant stock.
 * Items are added to either offer (click or drag), totals + net are shown,
 * and a single Confirm button executes all transactions in one go.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import {
    BARTER_MODES, BARTER_SKILLS,
    calculateBuyPrice, calculateSellPrice,
    performBarterCheck, calculateBarterBonus,
} from '../../systems/BarterSystem';
import './BarterPanel.css';

const DRAG_MIME = 'application/x-barter-item';

// ─── Token Portrait ──────────────────────────────────────────────────────────
const TokenPortrait = ({ name, tokenImage, side }) => (
    <div className={`bp-portrait ${side}`}>
        <div className="bp-portrait-frame">
            {tokenImage ? (
                <img src={tokenImage} alt={name} className="bp-portrait-img" />
            ) : (
                <div className="bp-portrait-placeholder">{name?.[0] || '?'}</div>
            )}
        </div>
        <div className="bp-portrait-name">{name || 'Unknown'}</div>
    </div>
);

// ─── Currency Bar ────────────────────────────────────────────────────────────
const CurrencyBar = ({ currency, label }) => (
    <div className="bp-currency-bar">
        <span className="bp-currency-label">{label}</span>
        <div className="bp-currency-coins">
            {currency.pp > 0 && <span className="bp-coin pp">{currency.pp} PP</span>}
            <span className="bp-coin gp">{currency.gp || 0} GP</span>
            {currency.sp > 0 && <span className="bp-coin sp">{currency.sp} SP</span>}
            {currency.cp > 0 && <span className="bp-coin cp">{currency.cp} CP</span>}
        </div>
    </div>
);

// ─── Item Row (inventory side) ───────────────────────────────────────────────
const ItemRow = ({ item, price, onAdd, draggable, onDragStart }) => (
    <div
        className={`bp-item-row ${item.rarity || 'common'}`}
        draggable={draggable}
        onDragStart={onDragStart}
        onDoubleClick={onAdd}
        title="Click + or drag to the trade column"
    >
        <div className="bp-item-details">
            <span className="bp-item-name">{item.name}</span>
            {item.description && <span className="bp-item-desc">{item.description}</span>}
        </div>
        <span className="bp-item-price">{price} gp</span>
        <button
            className="bp-item-action add"
            onClick={onAdd}
            title={`Add to trade for ${price} gp`}
        >
            +
        </button>
    </div>
);

// ─── Offer Item (in trade basket) ────────────────────────────────────────────
const OfferItem = ({ item, price, onRemove, draggable, onDragStart }) => (
    <div
        className={`bp-offer-item ${item.rarity || 'common'}`}
        draggable={draggable}
        onDragStart={onDragStart}
        onDoubleClick={onRemove}
        title="Click − or drag back out to remove"
    >
        <span className="bp-offer-item-name">{item.name}</span>
        <span className="bp-offer-item-price">{price} gp</span>
        <button
            className="bp-item-action remove"
            onClick={onRemove}
            title="Remove from trade"
        >
            −
        </button>
    </div>
);

// ─── Skill Check Modal ───────────────────────────────────────────────────────
const SkillCheckModal = ({ character, dc, onResult, onCancel }) => {
    const [selectedSkill, setSelectedSkill] = useState(null);
    const [result, setResult] = useState(null);
    const [rolling, setRolling] = useState(false);

    const handleRoll = () => {
        if (!selectedSkill) return;
        setRolling(true);
        setTimeout(() => {
            const checkResult = performBarterCheck(character, selectedSkill, dc);
            const bonus = calculateBarterBonus(checkResult);
            setResult({ ...checkResult, barterBonus: bonus });
            setRolling(false);
        }, 800);
    };

    return (
        <div className="bp-skill-overlay" onClick={onCancel}>
            <div className="bp-skill-modal" onClick={e => e.stopPropagation()}>
                <h3>🎲 Barter Skill Check</h3>
                {!result ? (
                    <>
                        <div className="bp-skill-list">
                            {BARTER_SKILLS.map(skill => (
                                <button
                                    key={skill.id}
                                    className={`bp-skill-btn ${selectedSkill === skill.id ? 'selected' : ''}`}
                                    onClick={() => setSelectedSkill(skill.id)}
                                >
                                    <span className="bp-skill-icon">{skill.icon}</span>
                                    <span className="bp-skill-name">{skill.name}</span>
                                    <span className="bp-skill-flavor">{skill.flavor}</span>
                                </button>
                            ))}
                        </div>
                        <div className="bp-skill-actions">
                            <button className="bp-btn-cancel" onClick={onCancel}>Cancel</button>
                            <button className="bp-btn-roll" onClick={handleRoll} disabled={!selectedSkill || rolling}>
                                {rolling ? '🎲 Rolling...' : '🎲 Roll Check'}
                            </button>
                        </div>
                    </>
                ) : (
                    <div className={`bp-skill-result ${result.success ? 'success' : 'failure'}`}>
                        <div className="bp-roll-display">
                            <span className="bp-roll-die">{result.roll}</span>
                            <span className="bp-roll-mod">+ {result.modifier}</span>
                            <span className="bp-roll-eq">= {result.total}</span>
                            <span className="bp-roll-vs">vs DC {result.dc}</span>
                        </div>
                        <div className="bp-roll-outcome">
                            {result.critical === 'success' && '🌟 Critical Success!'}
                            {result.critical === 'failure' && '💀 Critical Failure!'}
                            {!result.critical && result.success && '✅ Success!'}
                            {!result.critical && !result.success && '❌ Failed'}
                        </div>
                        {result.barterBonus !== 0 && (
                            <div className="bp-bonus-display">
                                {result.barterBonus > 0
                                    ? `${(result.barterBonus * 100).toFixed(0)}% discount applied!`
                                    : `Prices increased by ${(Math.abs(result.barterBonus) * 100).toFixed(0)}%!`}
                            </div>
                        )}
                        <button className="bp-btn-roll" onClick={() => onResult(result.barterBonus)}>
                            Continue
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

// ═════════════════════════════════════════════════════════════════════════════
// MAIN BARTER PANEL
// ═════════════════════════════════════════════════════════════════════════════

const BarterPanel = () => {
    const { state, dispatch } = useGame();
    const panelRef = useRef(null);

    // Panel-position drag state
    const [dragPos, setDragPos] = useState(null);
    const [dragging, setDragging] = useState(false);
    const dragRef = useRef({ startX: 0, startY: 0, origX: 0, origY: 0 });

    // UI state
    const [notification, setNotification] = useState(null);
    const [barterBonus, setBarterBonus] = useState(0);
    const [showSkillCheck, setShowSkillCheck] = useState(false);

    // Trade-basket: sets of selected item ids on each side.
    // Player items use item.id; merchant items use item.instanceId.
    const [playerOfferIds, setPlayerOfferIds] = useState(() => new Set());
    const [merchantOfferIds, setMerchantOfferIds] = useState(() => new Set());

    // Drop-zone hover hint (which zone is currently being dragged-over)
    const [hoverZone, setHoverZone] = useState(null);

    const barter = state.activeBarter;
    if (!barter) return null;

    const { merchantEntityId, playerCharacterId } = barter;

    const merchantEntity = (state.characters || []).find(c => c.id === merchantEntityId);
    const merchantData = merchantEntity?.merchantData;
    const playerCharacter = state.playerCharacters?.get?.(playerCharacterId);
    if (!merchantData || !playerCharacter) return null;

    // Player gold can live under inventory.gp, inventory.gold, or root .gold
    // depending on how the PC was created (gauntlet init vs. UPDATE_PC_CURRENCY
    // vs. imported sheet). Normalize so the bar and affordability check agree.
    const playerCurrency = {
        pp: playerCharacter.inventory?.pp || playerCharacter.pp || 0,
        gp: playerCharacter.inventory?.gp
            || playerCharacter.inventory?.gold
            || playerCharacter.gp
            || playerCharacter.gold
            || 0,
        sp: playerCharacter.inventory?.sp || playerCharacter.sp || 0,
        cp: playerCharacter.inventory?.cp || playerCharacter.cp || 0,
    };
    const merchantCurrency = merchantData.currency || { pp: 0, gp: 0, sp: 0, cp: 0 };
    const merchantItems = merchantData.items || [];
    const playerItems = playerCharacter.inventory?.items || [];
    const playerTokenImage = playerCharacter.tokenImage
        || playerCharacter.portraitPath
        || playerCharacter.portrait
        || playerCharacter.images?.token
        || playerCharacter.images?.portrait;
    const barterMode = merchantData.barterMode || BARTER_MODES.AUTOMATIC;

    const effectiveBonus = barterMode === BARTER_MODES.FRIENDLY
        ? merchantData.friendlyDiscount || 0.1
        : barterBonus;

    const merchantConfig = {
        markup: merchantData.markup || 1.0,
        disposition: merchantData.disposition || 'neutral',
        barterBonus: effectiveBonus,
        sellRatio: merchantData.sellRatio || 0.5,
    };
    const getBuyPrice = (item) => calculateBuyPrice(item, merchantConfig);
    const getSellPrice = (item) => calculateSellPrice(item, merchantConfig);

    // Selected items resolved against current inventories
    const sellableItems = playerItems.filter(i => !i.equipped);
    const playerOfferItems = sellableItems.filter(i => playerOfferIds.has(i.id));
    const merchantOfferItems = merchantItems.filter(i => merchantOfferIds.has(i.instanceId));

    const playerOfferTotal = playerOfferItems.reduce((s, i) => s + getSellPrice(i), 0);
    const merchantOfferTotal = merchantOfferItems.reduce((s, i) => s + getBuyPrice(i), 0);
    const netCost = merchantOfferTotal - playerOfferTotal; // >0 means player pays

    const hasItems = playerOfferItems.length + merchantOfferItems.length > 0;
    const playerCanAfford = netCost <= 0 || (playerCurrency.gp || 0) >= netCost;
    const merchantCanAfford = playerOfferTotal === 0 || (merchantCurrency.gp || 0) >= playerOfferTotal;
    const canConfirm = hasItems && playerCanAfford && merchantCanAfford;

    // Notifications
    const showNotif = (msg, type = 'info') => {
        setNotification({ msg, type });
        setTimeout(() => setNotification(null), 3000);
    };

    // Basket toggles
    const togglePlayerOffer = (item) => setPlayerOfferIds(prev => {
        const next = new Set(prev);
        if (next.has(item.id)) next.delete(item.id); else next.add(item.id);
        return next;
    });
    const toggleMerchantOffer = (item) => setMerchantOfferIds(prev => {
        const next = new Set(prev);
        if (next.has(item.instanceId)) next.delete(item.instanceId); else next.add(item.instanceId);
        return next;
    });

    const clearOffers = () => {
        setPlayerOfferIds(new Set());
        setMerchantOfferIds(new Set());
    };

    // Confirm trade — sells first so gold accumulates before buys are deducted.
    const handleConfirm = () => {
        if (!canConfirm) return;
        playerOfferItems.forEach(item => {
            dispatch({
                type: 'BARTER_SELL_ITEM',
                payload: { playerCharacterId, merchantEntityId, itemId: item.id, price: getSellPrice(item) },
            });
        });
        merchantOfferItems.forEach(item => {
            dispatch({
                type: 'BARTER_BUY_ITEM',
                payload: { playerCharacterId, merchantEntityId, itemInstanceId: item.instanceId, price: getBuyPrice(item) },
            });
        });
        const summary = netCost === 0
            ? 'Trade complete (even exchange)'
            : netCost > 0
                ? `Trade complete — paid ${netCost} gp`
                : `Trade complete — received ${-netCost} gp`;
        showNotif(summary, 'success');
        clearOffers();
    };

    const handleClose = () => dispatch({ type: 'CLOSE_BARTER_SESSION' });
    const handleSkillCheckResult = (bonus) => {
        setBarterBonus(bonus);
        setShowSkillCheck(false);
    };

    // ─── Drag-and-drop ──────────────────────────────────────────────────────
    // side: 'player' | 'merchant' (inventory) or 'playerOffer' | 'merchantOffer' (basket)
    const onItemDragStart = (e, side, item) => {
        e.stopPropagation(); // don't trigger panel-drag
        const id = (side === 'player' || side === 'playerOffer') ? item.id : item.instanceId;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData(DRAG_MIME, JSON.stringify({ side, id }));
        // Some browsers require text/plain to actually allow the drop.
        e.dataTransfer.setData('text/plain', item.name || '');
    };
    const onZoneDragOver = (e, zone) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (hoverZone !== zone) setHoverZone(zone);
    };
    const onZoneDragLeave = () => setHoverZone(null);
    const onZoneDrop = (e, zone) => {
        e.preventDefault();
        setHoverZone(null);
        let payload;
        try { payload = JSON.parse(e.dataTransfer.getData(DRAG_MIME)); }
        catch { return; }
        if (!payload || !payload.side) return;
        const { side, id } = payload;

        if (zone === 'playerOffer' && side === 'player') {
            setPlayerOfferIds(prev => new Set(prev).add(id));
        } else if (zone === 'merchantOffer' && side === 'merchant') {
            setMerchantOfferIds(prev => new Set(prev).add(id));
        } else if (zone === 'playerInv' && side === 'playerOffer') {
            setPlayerOfferIds(prev => { const n = new Set(prev); n.delete(id); return n; });
        } else if (zone === 'merchantInv' && side === 'merchantOffer') {
            setMerchantOfferIds(prev => { const n = new Set(prev); n.delete(id); return n; });
        }
    };

    // ─── Panel position drag (whole window) ────────────────────────────────
    const handlePanelDragStart = (e) => {
        // Don't start a panel-drag when grabbing items, buttons, or inputs.
        if (e.target.closest(
            '.bp-item-action, .bp-btn-roll, .bp-btn-confirm, .bp-btn-clear, ' +
            '.bp-btn-cancel, .bp-skill-btn, .bp-skill-check-btn, ' +
            '.bp-item-row, .bp-offer-item, button, input, select'
        )) return;
        setDragging(true);
        const rect = panelRef.current.getBoundingClientRect();
        dragRef.current = { startX: e.clientX, startY: e.clientY, origX: rect.left, origY: rect.top };
    };

    useEffect(() => {
        if (!dragging) return;
        const onMove = (e) => {
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            setDragPos({ x: dragRef.current.origX + dx, y: dragRef.current.origY + dy });
        };
        const onUp = () => setDragging(false);
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    }, [dragging]);

    const getPosition = () => {
        if (dragPos) return { left: `${dragPos.x}px`, top: `${dragPos.y}px`, transform: 'none' };
        if (barter.position) return { left: `${barter.position.x}px`, top: `${barter.position.y}px`, transform: 'none' };
        return { left: '50%', bottom: '20px', transform: 'translateX(-50%)' };
    };

    return (
        <>
            <div className="bp-backdrop" onClick={handleClose} />
            <div
                ref={panelRef}
                className={`barter-panel ${dragging ? 'dragging' : ''}`}
                style={{ position: 'fixed', zIndex: 8500, ...getPosition() }}
                onMouseDown={handlePanelDragStart}
            >
                {/* Header with portraits */}
                <div className="bp-header">
                    <TokenPortrait
                        name={playerCharacter.name}
                        tokenImage={playerTokenImage}
                        side="left"
                    />
                    <div className="bp-header-center">
                        <span className="bp-title">⚖️ BARTER</span>
                        {effectiveBonus !== 0 && (
                            <span className={`bp-bonus-tag ${effectiveBonus > 0 ? 'discount' : 'markup'}`}>
                                {effectiveBonus > 0
                                    ? `${(effectiveBonus * 100).toFixed(0)}% OFF`
                                    : `${(Math.abs(effectiveBonus) * 100).toFixed(0)}% ↑`}
                            </span>
                        )}
                    </div>
                    <TokenPortrait
                        name={merchantEntity.name}
                        tokenImage={merchantEntity.tokenImage || merchantEntity.portrait}
                        side="right"
                    />
                    <button className="bp-close" onClick={handleClose}>✕</button>
                </div>

                {notification && (
                    <div className={`bp-notification ${notification.type}`}>{notification.msg}</div>
                )}

                <div className="bp-currencies">
                    <CurrencyBar currency={playerCurrency} label={playerCharacter.name} />
                    <CurrencyBar currency={merchantCurrency} label={merchantEntity.name} />
                </div>

                {barterMode === BARTER_MODES.SKILL_CHECK && barterBonus === 0 && (
                    <div className="bp-controls">
                        <button className="bp-skill-check-btn" onClick={() => setShowSkillCheck(true)}>
                            🎲 Attempt Skill Check for Discount
                        </button>
                    </div>
                )}

                {/* Three columns: player inventory | offers | merchant stock */}
                <div className="bp-columns">
                    {/* Player inventory ─────────────────────────────────── */}
                    <div
                        className={`bp-column bp-player-col ${hoverZone === 'playerInv' ? 'drop-hover' : ''}`}
                        onDragOver={(e) => onZoneDragOver(e, 'playerInv')}
                        onDragLeave={onZoneDragLeave}
                        onDrop={(e) => onZoneDrop(e, 'playerInv')}
                    >
                        <h3 className="bp-col-title">Your Items</h3>
                        <div className="bp-item-list">
                            {(() => {
                                const list = sellableItems.filter(i => !playerOfferIds.has(i.id));
                                if (list.length === 0) return <div className="bp-empty">No items to sell</div>;
                                return list.map(item => (
                                    <ItemRow
                                        key={item.id}
                                        item={item}
                                        price={getSellPrice(item)}
                                        onAdd={() => togglePlayerOffer(item)}
                                        draggable
                                        onDragStart={(e) => onItemDragStart(e, 'player', item)}
                                    />
                                ));
                            })()}
                        </div>
                    </div>

                    {/* Trade offers (middle) ────────────────────────────── */}
                    <div className="bp-column bp-offers-col">
                        <h3 className="bp-col-title">Trade</h3>

                        <div
                            className={`bp-offer-section bp-offer-player ${hoverZone === 'playerOffer' ? 'drop-hover' : ''}`}
                            onDragOver={(e) => onZoneDragOver(e, 'playerOffer')}
                            onDragLeave={onZoneDragLeave}
                            onDrop={(e) => onZoneDrop(e, 'playerOffer')}
                        >
                            <div className="bp-offer-header">
                                <span className="bp-offer-label">Your offer</span>
                                <span className="bp-offer-total">{playerOfferTotal} gp</span>
                            </div>
                            <div className="bp-offer-list">
                                {playerOfferItems.length === 0 ? (
                                    <div className="bp-offer-empty">Drop or click items to sell</div>
                                ) : (
                                    playerOfferItems.map(item => (
                                        <OfferItem
                                            key={item.id}
                                            item={item}
                                            price={getSellPrice(item)}
                                            onRemove={() => togglePlayerOffer(item)}
                                            draggable
                                            onDragStart={(e) => onItemDragStart(e, 'playerOffer', item)}
                                        />
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="bp-net">
                            <span className="bp-net-label">
                                {netCost > 0 ? 'You pay' : netCost < 0 ? 'You receive' : 'Even exchange'}
                            </span>
                            <span className={`bp-net-value ${netCost > 0 ? 'pay' : netCost < 0 ? 'gain' : 'even'}`}>
                                {Math.abs(netCost)} gp
                            </span>
                        </div>

                        <div
                            className={`bp-offer-section bp-offer-merchant ${hoverZone === 'merchantOffer' ? 'drop-hover' : ''}`}
                            onDragOver={(e) => onZoneDragOver(e, 'merchantOffer')}
                            onDragLeave={onZoneDragLeave}
                            onDrop={(e) => onZoneDrop(e, 'merchantOffer')}
                        >
                            <div className="bp-offer-header">
                                <span className="bp-offer-label">{merchantEntity.name}'s offer</span>
                                <span className="bp-offer-total">{merchantOfferTotal} gp</span>
                            </div>
                            <div className="bp-offer-list">
                                {merchantOfferItems.length === 0 ? (
                                    <div className="bp-offer-empty">Drop or click items to buy</div>
                                ) : (
                                    merchantOfferItems.map(item => (
                                        <OfferItem
                                            key={item.instanceId}
                                            item={item}
                                            price={getBuyPrice(item)}
                                            onRemove={() => toggleMerchantOffer(item)}
                                            draggable
                                            onDragStart={(e) => onItemDragStart(e, 'merchantOffer', item)}
                                        />
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="bp-confirm-row">
                            <button className="bp-btn-clear" onClick={clearOffers} disabled={!hasItems}>
                                Clear
                            </button>
                            <button
                                className="bp-btn-confirm"
                                onClick={handleConfirm}
                                disabled={!canConfirm}
                                title={
                                    !hasItems ? 'Add items to trade'
                                    : !playerCanAfford ? `Need ${netCost} gp to complete trade`
                                    : !merchantCanAfford ? `Merchant cannot afford ${playerOfferTotal} gp`
                                    : 'Confirm trade'
                                }
                            >
                                Confirm Trade
                            </button>
                        </div>
                    </div>

                    {/* Merchant stock ───────────────────────────────────── */}
                    <div
                        className={`bp-column bp-merchant-col ${hoverZone === 'merchantInv' ? 'drop-hover' : ''}`}
                        onDragOver={(e) => onZoneDragOver(e, 'merchantInv')}
                        onDragLeave={onZoneDragLeave}
                        onDrop={(e) => onZoneDrop(e, 'merchantInv')}
                    >
                        <h3 className="bp-col-title">{merchantEntity.name}'s Stock</h3>
                        <div className="bp-item-list">
                            {(() => {
                                const list = merchantItems.filter(i => !merchantOfferIds.has(i.instanceId));
                                if (list.length === 0) return <div className="bp-empty">No items in stock</div>;
                                return list.map(item => (
                                    <ItemRow
                                        key={item.instanceId}
                                        item={item}
                                        price={getBuyPrice(item)}
                                        onAdd={() => toggleMerchantOffer(item)}
                                        draggable
                                        onDragStart={(e) => onItemDragStart(e, 'merchant', item)}
                                    />
                                ));
                            })()}
                        </div>
                    </div>
                </div>

                {showSkillCheck && (
                    <SkillCheckModal
                        character={playerCharacter}
                        dc={merchantData.skillCheckDC || 15}
                        onResult={handleSkillCheckResult}
                        onCancel={() => setShowSkillCheck(false)}
                    />
                )}
            </div>
        </>
    );
};

export default BarterPanel;
