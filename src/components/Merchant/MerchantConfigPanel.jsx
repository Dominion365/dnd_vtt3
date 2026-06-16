/**
 * MerchantConfigPanel.jsx
 * GM-only modal for configuring a token as a merchant.
 * Allows selecting template, editing inventory, setting currency, barter mode, and disposition.
 */

import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { MERCHANT_TEMPLATES, MERCHANT_TEMPLATE_LIST, generateMerchantFromTemplate, rerollRandomSlots } from '../../config/MerchantTemplates';
import { BARTER_MODES, DISPOSITIONS, createDefaultMerchantData } from '../../systems/BarterSystem';
import './MerchantConfigPanel.css';

const MerchantConfigPanel = ({ entityId, onClose }) => {
    const { state, dispatch } = useGame();
    const panelRef = useRef(null);

    // Find the entity
    const entity = (state.characters || []).find(c => c.id === entityId);
    const existingData = entity?.merchantData;

    // Local state for editing
    const [templateId, setTemplateId] = useState(existingData?.templateId || '');
    const [items, setItems] = useState(existingData?.items || []);
    const [currency, setCurrency] = useState(existingData?.currency || { pp: 0, gp: 100, sp: 50, cp: 100 });
    const [markup, setMarkup] = useState(existingData?.markup ?? 1.0);
    const [sellRatio, setSellRatio] = useState(existingData?.sellRatio ?? 0.5);
    const [barterMode, setBarterMode] = useState(existingData?.barterMode || BARTER_MODES.AUTOMATIC);
    const [disposition, setDisposition] = useState(existingData?.disposition || 'neutral');
    const [skillCheckDC, setSkillCheckDC] = useState(existingData?.skillCheckDC ?? 15);
    const [friendlyDiscount, setFriendlyDiscount] = useState(existingData?.friendlyDiscount ?? 0.1);
    const [randomSlotCount, setRandomSlotCount] = useState(existingData?.randomSlotCount ?? 4);

    // Apply template
    const handleApplyTemplate = (id) => {
        if (!id) return;
        setTemplateId(id);
        const generated = generateMerchantFromTemplate(id, { randomSlots: randomSlotCount });
        setItems(generated.items);
        setCurrency(generated.currency);
        setMarkup(generated.markup);
        setSellRatio(generated.sellRatio);
    };

    // Re-roll random items
    const handleRerollRandom = () => {
        if (!templateId) return;
        const newItems = rerollRandomSlots(items, templateId, randomSlotCount);
        setItems(newItems);
    };

    // Remove an item
    const handleRemoveItem = (instanceId) => {
        setItems(prev => prev.filter(i => i.instanceId !== instanceId));
    };

    // Save
    const handleSave = () => {
        const merchantData = {
            isMerchant: true,
            templateId,
            items,
            currency,
            markup,
            sellRatio,
            barterMode,
            disposition,
            skillCheckDC,
            friendlyDiscount,
            randomSlotCount,
        };

        if (existingData) {
            dispatch({ type: 'UPDATE_MERCHANT_CONFIG', payload: { entityId, updates: merchantData } });
            dispatch({ type: 'UPDATE_MERCHANT_INVENTORY', payload: { entityId, items } });
            dispatch({ type: 'UPDATE_MERCHANT_CURRENCY', payload: { entityId, currency } });
        } else {
            dispatch({ type: 'SET_TOKEN_MERCHANT', payload: { entityId, merchantData } });
        }

        onClose();
    };

    if (!entity) return null;

    return (
        <div className="merchant-config-overlay" onClick={onClose}>
            <div className="merchant-config-panel" ref={panelRef} onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="mcp-header">
                    <div className="mcp-header-info">
                        <span className="mcp-icon">🏪</span>
                        <h2>Merchant Configuration</h2>
                    </div>
                    <div className="mcp-entity-name">{entity.name || 'NPC'}</div>
                    <button className="mcp-close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="mcp-body">
                    {/* Template Selector */}
                    <div className="mcp-section">
                        <h3 className="mcp-section-title">Template</h3>
                        <div className="mcp-template-selector">
                            <select
                                value={templateId}
                                onChange={(e) => handleApplyTemplate(e.target.value)}
                                className="mcp-select"
                            >
                                <option value="">— Select a template —</option>
                                {MERCHANT_TEMPLATE_LIST.map(t => (
                                    <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
                                ))}
                            </select>
                            {templateId && (
                                <p className="mcp-template-desc">{MERCHANT_TEMPLATES[templateId]?.description}</p>
                            )}
                        </div>
                    </div>

                    {/* Currency Editor */}
                    <div className="mcp-section">
                        <h3 className="mcp-section-title">Currency</h3>
                        <div className="mcp-currency-grid">
                            {[
                                { key: 'pp', label: 'PP', color: '#e5e7eb' },
                                { key: 'gp', label: 'GP', color: '#fbbf24' },
                                { key: 'sp', label: 'SP', color: '#d1d5db' },
                                { key: 'cp', label: 'CP', color: '#fb923c' },
                            ].map(({ key, label, color }) => (
                                <div key={key} className="mcp-currency-row">
                                    <label style={{ color }}>{label}</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={currency[key] || 0}
                                        onChange={(e) => setCurrency(prev => ({ ...prev, [key]: parseInt(e.target.value) || 0 }))}
                                        className="mcp-currency-input"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Barter Mode */}
                    <div className="mcp-section">
                        <h3 className="mcp-section-title">Barter Mode</h3>
                        <div className="mcp-radio-group">
                            {Object.entries(BARTER_MODES).map(([key, value]) => (
                                <label key={key} className={`mcp-radio-label ${barterMode === value ? 'active' : ''}`}>
                                    <input
                                        type="radio"
                                        name="barterMode"
                                        value={value}
                                        checked={barterMode === value}
                                        onChange={(e) => setBarterMode(e.target.value)}
                                    />
                                    {key.charAt(0) + key.slice(1).toLowerCase().replace('_', ' ')}
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Disposition */}
                    <div className="mcp-section">
                        <h3 className="mcp-section-title">Disposition</h3>
                        <div className="mcp-radio-group">
                            {Object.entries(DISPOSITIONS).map(([key, val]) => (
                                <label key={key} className={`mcp-radio-label ${disposition === key ? 'active' : ''}`}>
                                    <input
                                        type="radio"
                                        name="disposition"
                                        value={key}
                                        checked={disposition === key}
                                        onChange={(e) => setDisposition(e.target.value)}
                                    />
                                    {val.label}
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Pricing */}
                    <div className="mcp-section">
                        <h3 className="mcp-section-title">Pricing</h3>
                        <div className="mcp-pricing-grid">
                            <div className="mcp-field">
                                <label>Markup ({(markup * 100).toFixed(0)}%)</label>
                                <input type="range" min="50" max="300" value={markup * 100}
                                    onChange={(e) => setMarkup(parseInt(e.target.value) / 100)} />
                            </div>
                            <div className="mcp-field">
                                <label>Sell Ratio ({(sellRatio * 100).toFixed(0)}%)</label>
                                <input type="range" min="10" max="100" value={sellRatio * 100}
                                    onChange={(e) => setSellRatio(parseInt(e.target.value) / 100)} />
                            </div>
                            {barterMode === BARTER_MODES.SKILL_CHECK && (
                                <div className="mcp-field">
                                    <label>Skill Check DC</label>
                                    <input type="number" min="5" max="30" value={skillCheckDC}
                                        onChange={(e) => setSkillCheckDC(parseInt(e.target.value) || 15)}
                                        className="mcp-number-input" />
                                </div>
                            )}
                            {barterMode === BARTER_MODES.FRIENDLY && (
                                <div className="mcp-field">
                                    <label>Friendly Discount ({(friendlyDiscount * 100).toFixed(0)}%)</label>
                                    <input type="range" min="5" max="50" value={friendlyDiscount * 100}
                                        onChange={(e) => setFriendlyDiscount(parseInt(e.target.value) / 100)} />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Random Slots */}
                    <div className="mcp-section">
                        <h3 className="mcp-section-title">Random Stock</h3>
                        <div className="mcp-random-controls">
                            <div className="mcp-field">
                                <label>Random Slots</label>
                                <input type="number" min="0" max="10" value={randomSlotCount}
                                    onChange={(e) => setRandomSlotCount(parseInt(e.target.value) || 0)}
                                    className="mcp-number-input" />
                            </div>
                            <button className="mcp-reroll-btn" onClick={handleRerollRandom} disabled={!templateId}>
                                🎲 Re-roll Random Items
                            </button>
                        </div>
                    </div>

                    {/* Inventory List */}
                    <div className="mcp-section mcp-inventory-section">
                        <h3 className="mcp-section-title">Inventory ({items.length} items)</h3>
                        <div className="mcp-inventory-list">
                            {items.length === 0 ? (
                                <div className="mcp-empty">Select a template to populate inventory</div>
                            ) : (
                                items.map(item => (
                                    <div key={item.instanceId} className={`mcp-item-row ${item.rarity || 'common'}`}>
                                        <div className="mcp-item-info">
                                            <span className="mcp-item-name">{item.name}</span>
                                            <span className="mcp-item-price">{item.price} gp</span>
                                            {item.isBaseStock && <span className="mcp-base-badge">Base</span>}
                                        </div>
                                        <button
                                            className="mcp-remove-btn"
                                            onClick={() => handleRemoveItem(item.instanceId)}
                                            title="Remove item"
                                        >×</button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="mcp-footer">
                    <button className="mcp-cancel-btn" onClick={onClose}>Cancel</button>
                    <button className="mcp-save-btn" onClick={handleSave}>
                        {existingData ? '💾 Save Changes' : '🏪 Create Merchant'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MerchantConfigPanel;
