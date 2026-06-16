/**
 * CityConditionsPanel.jsx — GM-controlled city weather/condition image selector
 * 
 * Floating draggable panel that lets the GM change the city backdrop image
 * to reflect weather, time of day, or special events.
 */

import React, { useState, useRef, useCallback } from 'react';
import { CITY_CONDITIONS } from './TendayEvents';
import './FactionWars.css';

const CityConditionsPanel = ({ currentCondition, onSetCondition, onClose }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [position, setPosition] = useState({ x: 20, y: 100 });
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [activeCategory, setActiveCategory] = useState('all');
    const panelRef = useRef(null);

    // Drag handlers
    const handleMouseDown = useCallback((e) => {
        if (e.target.closest('.conditions-grid') || e.target.closest('.conditions-categories')) return;
        setIsDragging(true);
        setDragOffset({ x: e.clientX - position.x, y: e.clientY - position.y });
    }, [position]);

    const handleMouseMove = useCallback((e) => {
        if (!isDragging) return;
        setPosition({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
    }, [isDragging, dragOffset]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
    }, []);

    // Filter by category
    const categories = ['all', 'time', 'weather', 'event'];
    const filteredConditions = activeCategory === 'all'
        ? CITY_CONDITIONS
        : CITY_CONDITIONS.filter(c => c.category === activeCategory);

    return (
        <div
            className="conditions-panel"
            ref={panelRef}
            style={{ left: position.x, top: position.y }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
        >
            <div className="conditions-header">
                <span className="conditions-title">🌤️ City Conditions</span>
                <button className="conditions-close" onClick={onClose}>✕</button>
            </div>

            <div className="conditions-categories">
                {categories.map(cat => (
                    <button
                        key={cat}
                        className={`conditions-cat-btn ${activeCategory === cat ? 'active' : ''}`}
                        onClick={() => setActiveCategory(cat)}
                    >
                        {cat === 'all' ? '📋 All' : cat === 'time' ? '🕐 Time' : cat === 'weather' ? '🌦️ Weather' : '⚡ Events'}
                    </button>
                ))}
            </div>

            <div className="conditions-grid">
                {filteredConditions.map(cond => (
                    <button
                        key={cond.id}
                        className={`condition-thumb ${currentCondition === cond.id ? 'active' : ''}`}
                        onClick={() => onSetCondition(cond.id)}
                        title={cond.name}
                    >
                        {cond.image ? (
                            <img
                                src={cond.image}
                                alt={cond.name}
                                className="condition-thumb-img"
                            />
                        ) : (
                            <div className="condition-thumb-placeholder">
                                <span>{cond.icon}</span>
                            </div>
                        )}
                        <span className="condition-thumb-label">
                            {cond.icon} {cond.name}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default CityConditionsPanel;
