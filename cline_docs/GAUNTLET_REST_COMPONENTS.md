# 🧩 Gauntlet Rest Screen - Component Specifications

## Overview

This document provides detailed specifications for all React components in the Rest Phase system, including props, state management, styling, and integration points.

---

## Table of Contents

1. [Core Components](#core-components)
2. [HUD Popup System](#hud-popup-system)
3. [Central Rest Screen](#central-rest-screen)
4. [Merchant Components](#merchant-components)
5. [Tavern Components](#tavern-components)
6. [Sponsor Components](#sponsor-components)
7. [Utility Components](#utility-components)
8. [CSS Styling Guide](#css-styling-guide)

---

## Core Components

### HudPopup

The base draggable popup component used by all HUD panels.

```jsx
/**
 * HudPopup - Draggable, closable popup window that spawns from player HUDs
 * 
 * @param {string} title - Header title text
 * @param {ReactNode} children - Content to render inside
 * @param {'topLeft'|'topRight'|'bottomLeft'|'bottomRight'} corner - Parent HUD corner
 * @param {Function} onClose - Callback when close button clicked
 * @param {{x: number, y: number}} initialPosition - Optional starting position
 * @param {number} width - Popup width in pixels (default: 350)
 * @param {string|number} height - Popup height (default: 'auto')
 * @param {number} zIndex - Stack order (default: 1000)
 */

// Props interface
interface HudPopupProps {
  title: string;
  children: ReactNode;
  corner: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
  onClose: () => void;
  initialPosition?: { x: number; y: number };
  width?: number;
  height?: string | number;
  zIndex?: number;
}

// Usage example
<HudPopup
  title="⚗️ Alchemy Shop"
  corner="bottomLeft"
  onClose={() => setShowMerchant(false)}
  width={400}
>
  <MerchantPanel merchantId="zyraxis" character={character} />
</HudPopup>
```

### Implementation

```jsx
// HudPopup.jsx
import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import './HudPopup.css';

const HudPopup = ({ 
  title,
  children, 
  corner,
  onClose,
  initialPosition,
  width = 350,
  height = 'auto',
  zIndex = 1000
}) => {
  const isRotated = corner === 'topLeft' || corner === 'topRight';
  const popupRef = useRef(null);
  
  // Calculate default position based on corner
  const getDefaultPosition = () => {
    const hudWidth = 320;
    const hudHeight = 400;
    const margin = 20;
    
    switch (corner) {
      case 'bottomLeft':
        return { x: hudWidth + margin, y: window.innerHeight - hudHeight - margin };
      case 'bottomRight':
        return { x: window.innerWidth - hudWidth - width - margin, y: window.innerHeight - hudHeight - margin };
      case 'topLeft':
        return { x: hudWidth + margin, y: margin };
      case 'topRight':
        return { x: window.innerWidth - hudWidth - width - margin, y: margin };
      default:
        return { x: 100, y: 100 };
    }
  };
  
  const [position, setPosition] = useState(initialPosition || getDefaultPosition());
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  // Drag handlers
  const handleMouseDown = (e) => {
    if (e.target.closest('.hud-popup-close')) return;
    
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };
  
  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    setPosition({
      x: Math.max(0, Math.min(window.innerWidth - width, e.clientX - dragOffset.x)),
      y: Math.max(0, Math.min(window.innerHeight - 100, e.clientY - dragOffset.y))
    });
  };
  
  const handleMouseUp = () => {
    setIsDragging(false);
  };
  
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);
  
  // Touch support
  const handleTouchStart = (e) => {
    if (e.target.closest('.hud-popup-close')) return;
    
    const touch = e.touches[0];
    setIsDragging(true);
    setDragOffset({
      x: touch.clientX - position.x,
      y: touch.clientY - position.y
    });
  };
  
  const handleTouchMove = (e) => {
    if (!isDragging) return;
    
    const touch = e.touches[0];
    setPosition({
      x: Math.max(0, Math.min(window.innerWidth - width, touch.clientX - dragOffset.x)),
      y: Math.max(0, Math.min(window.innerHeight - 100, touch.clientY - dragOffset.y))
    });
  };
  
  return createPortal(
    <div 
      ref={popupRef}
      className={`hud-popup ${corner} ${isRotated ? 'rotated' : ''} ${isDragging ? 'dragging' : ''}`}
      style={{
        left: position.x,
        top: position.y,
        width,
        height,
        zIndex,
        transform: isRotated ? 'rotate(180deg)' : 'none'
      }}
    >
      <div 
        className="hud-popup-header"
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUp}
      >
        <span className="hud-popup-title">{title}</span>
        <button 
          className="hud-popup-close" 
          onClick={onClose}
          aria-label="Close"
        >
          ✕
        </button>
      </div>
      <div className="hud-popup-content">
        {children}
      </div>
    </div>,
    document.body
  );
};

export default HudPopup;
```

---

## Central Rest Screen

### RestPhaseScreen

The main central hub showing wave info, party status, and the "Begin Combat" button.

```jsx
/**
 * RestPhaseScreen - Central rest phase interface
 * 
 * @param {number} currentWave - Current wave number
 * @param {object} nextEncounter - Preview of next encounter
 * @param {boolean} isRotated - Whether screen should be flipped 180°
 * @param {Function} onRotate - Toggle rotation callback
 * @param {Function} onBeginCombat - Start next fight callback
 * @param {Array} partyMembers - List of player characters
 */

const RestPhaseScreen = ({ 
  currentWave, 
  nextEncounter, 
  isRotated, 
  onRotate, 
  onBeginCombat,
  partyMembers 
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  
  return (
    <div className={`rest-phase-screen ${isRotated ? 'rotated' : ''}`}>
      {/* Header */}
      <div className="rest-screen-header">
        <h1>Rest Phase - Wave {currentWave}</h1>
        <div className="header-actions">
          <button className="rotate-btn" onClick={onRotate}>
            🔄 Rotate
          </button>
        </div>
      </div>
      
      {/* Tab Navigation */}
      <div className="rest-screen-tabs">
        <button 
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={activeTab === 'party' ? 'active' : ''}
          onClick={() => setActiveTab('party')}
        >
          Party Status
        </button>
        <button 
          className={activeTab === 'modifiers' ? 'active' : ''}
          onClick={() => setActiveTab('modifiers')}
        >
          Modifiers
        </button>
      </div>
      
      {/* Content */}
      <div className="rest-screen-content">
        {activeTab === 'overview' && (
          <OverviewTab wave={currentWave} encounter={nextEncounter} />
        )}
        {activeTab === 'party' && (
          <PartyStatusTab members={partyMembers} />
        )}
        {activeTab === 'modifiers' && (
          <ModifiersTab wave={currentWave} />
        )}
      </div>
      
      {/* Footer */}
      <div className="rest-screen-footer">
        <div className="party-gold">
          💰 Party Gold: {partyMembers.reduce((sum, m) => sum + (m.gold || 0), 0)} gp
        </div>
        <button 
          className="begin-combat-btn"
          onClick={onBeginCombat}
        >
          ⚔️ Begin Combat
        </button>
      </div>
    </div>
  );
};
```

---

## Merchant Components

### MerchantSelector

Tab interface for selecting which merchant to visit.

```jsx
const MerchantSelector = ({ onSelect, currentMerchant }) => {
  const merchants = [
    { id: 'zyraxis', name: 'Zyraxis', icon: '⚗️', type: 'Alchemy' },
    { id: 'velindra', name: 'Velindra', icon: '✨', type: 'Magic Items' },
    { id: 'brom', name: 'Brom', icon: '⚔️', type: 'General Goods' }
  ];
  
  return (
    <div className="merchant-selector">
      {merchants.map(m => (
        <button
          key={m.id}
          className={`merchant-tab ${currentMerchant === m.id ? 'active' : ''}`}
          onClick={() => onSelect(m.id)}
        >
          <span className="merchant-icon">{m.icon}</span>
          <span className="merchant-name">{m.name}</span>
          <span className="merchant-type">{m.type}</span>
        </button>
      ))}
    </div>
  );
};
```

### MerchantItemRow

Individual item row in the buy/sell list.

```jsx
const MerchantItemRow = ({ 
  item, 
  mode, // 'buy' | 'sell'
  priceModifier,
  playerGold,
  onBuy,
  onSell,
  onHaggle,
  onReserve,
  storageAvailable
}) => {
  const finalPrice = Math.floor(item.price * priceModifier);
  const canAfford = playerGold >= finalPrice;
  
  return (
    <div className={`merchant-item-row ${item.rarity || 'common'} ${!canAfford && mode === 'buy' ? 'unaffordable' : ''}`}>
      <div className="item-icon">{item.icon || '📦'}</div>
      
      <div className="item-details">
        <div className="item-name">{item.name}</div>
        {item.effect && <div className="item-effect">{item.effect}</div>}
        {item.damage && <div className="item-damage">Damage: {item.damage}</div>}
      </div>
      
      <div className="item-price">
        {mode === 'buy' ? (
          <span className={canAfford ? '' : 'too-expensive'}>{finalPrice} gp</span>
        ) : (
          <span>{Math.floor(item.price * 0.3)} gp</span>
        )}
      </div>
      
      <div className="item-actions">
        {mode === 'buy' ? (
          <>
            <button 
              className="buy-btn"
              onClick={onBuy}
              disabled={!canAfford}
              title="Buy"
            >
              Buy
            </button>
            <button 
              className="haggle-btn"
              onClick={onHaggle}
              title="Attempt to haggle"
            >
              💬
            </button>
            {storageAvailable && (
              <button 
                className="reserve-btn"
                onClick={onReserve}
                title="Reserve for later"
              >
                📦
              </button>
            )}
          </>
        ) : (
          <>
            <button 
              className="sell-btn"
              onClick={onSell}
            >
              Sell
            </button>
            <button 
              className="haggle-btn"
              onClick={onHaggle}
              title="Negotiate price"
            >
              💬
            </button>
          </>
        )}
      </div>
    </div>
  );
};
```

---

## Tavern Components

### ActivityCard

Reusable card for tavern activities.

```jsx
const ActivityCard = ({
  icon,
  title,
  description,
  disabled,
  disabledText,
  onClick,
  variant = 'normal' // 'normal' | 'risky' | 'premium'
}) => {
  return (
    <div className={`activity-card ${variant} ${disabled ? 'disabled' : ''}`}>
      <div className="activity-icon">{icon}</div>
      <div className="activity-info">
        <h4 className="activity-title">{title}</h4>
        <p className="activity-desc">{description}</p>
      </div>
      {disabled ? (
        <span className="disabled-text">{disabledText}</span>
      ) : (
        <button className="activity-btn" onClick={onClick}>
          {variant === 'risky' ? '⚠️ Try It' : 'Start'}
        </button>
      )}
    </div>
  );
};
```

### SkillCheckModal

Reusable modal for skill check resolution.

```jsx
const SkillCheckModal = ({
  title,
  description,
  skill,
  dc,
  character,
  onRoll,
  onCancel
}) => {
  const [result, setResult] = useState(null);
  const skillBonus = calculateSkillModifier(character, skill);
  
  const handleRoll = () => {
    const roll = rollD20();
    const total = roll + skillBonus;
    const success = total >= dc;
    const critical = roll === 20 || roll === 1;
    
    const rollResult = {
      roll,
      bonus: skillBonus,
      total,
      dc,
      success: roll === 20 ? true : roll === 1 ? false : success,
      critical
    };
    
    setResult(rollResult);
    onRoll(rollResult);
  };
  
  return (
    <div className="skill-check-modal">
      <h3>{title}</h3>
      <p className="check-description">{description}</p>
      
      <div className="check-info">
        <span className="skill-name">{skill}</span>
        <span className="skill-bonus">
          {skillBonus >= 0 ? '+' : ''}{skillBonus}
        </span>
        <span className="check-dc">vs DC {dc}</span>
      </div>
      
      {!result ? (
        <div className="check-actions">
          <button onClick={onCancel}>Cancel</button>
          <button onClick={handleRoll} className="roll-btn">
            🎲 Roll
          </button>
        </div>
      ) : (
        <div className={`check-result ${result.success ? 'success' : 'failure'} ${result.critical ? 'critical' : ''}`}>
          <div className="roll-breakdown">
            <span className="roll-value">🎲 {result.roll}</span>
            <span className="plus">+</span>
            <span className="bonus-value">{result.bonus}</span>
            <span className="equals">=</span>
            <span className="total-value">{result.total}</span>
          </div>
          <div className="result-text">
            {result.critical && result.roll === 20 && '🌟 CRITICAL SUCCESS!'}
            {result.critical && result.roll === 1 && '💀 CRITICAL FAILURE!'}
            {!result.critical && result.success && '✓ Success!'}
            {!result.critical && !result.success && '✗ Failed'}
          </div>
        </div>
      )}
    </div>
  );
};
```

---

## Sponsor Components

### FactionCard

Compact faction display for selection.

```jsx
const FactionCard = ({
  faction,
  standing,
  isSelected,
  onClick
}) => {
  const standingClass = standing >= 50 ? 'favored' : standing >= 25 ? 'friendly' : standing < 0 ? 'hostile' : 'neutral';
  
  return (
    <div 
      className={`faction-card ${isSelected ? 'selected' : ''} ${standingClass}`}
      onClick={onClick}
      style={{ '--faction-color': faction.colors.primary }}
    >
      <div className="faction-portrait">
        <img src={faction.image} alt={faction.name} />
      </div>
      <div className="faction-info">
        <span className="faction-name">{faction.shortName}</span>
        <span className="faction-standing">{standing}</span>
      </div>
      <div className="faction-theme">{faction.theme}</div>
    </div>
  );
};
```

### DialogueOption

Individual dialogue choice button.

```jsx
const DialogueOption = ({
  text,
  disabled,
  requirement,
  onClick
}) => {
  return (
    <button 
      className={`dialogue-option ${disabled ? 'disabled' : ''}`}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
    >
      <span className="option-text">{text}</span>
      {requirement && (
        <span className="option-requirement">
          (Requires: {requirement})
        </span>
      )}
    </button>
  );
};
```

---

## Utility Components

### GoldDisplay

Consistent gold amount display.

```jsx
const GoldDisplay = ({ amount, size = 'medium' }) => (
  <span className={`gold-display ${size}`}>
    <span className="gold-icon">💰</span>
    <span className="gold-amount">{amount.toLocaleString()}</span>
    <span className="gold-label">gp</span>
  </span>
);
```

### RarityBadge

Item rarity indicator.

```jsx
const RarityBadge = ({ rarity }) => {
  const rarityColors = {
    common: '#9ca3af',
    uncommon: '#22c55e',
    rare: '#3b82f6',
    veryRare: '#a855f7',
    legendary: '#f59e0b'
  };
  
  return (
    <span 
      className="rarity-badge"
      style={{ '--rarity-color': rarityColors[rarity] || rarityColors.common }}
    >
      {rarity}
    </span>
  );
};
```

### StandingBar

Visual standing progress bar.

```jsx
const StandingBar = ({ standing, showLabel = true }) => {
  // Standing ranges from -100 to +100
  const normalizedValue = (standing + 100) / 200 * 100;
  
  const getColor = () => {
    if (standing >= 50) return '#22c55e'; // Green
    if (standing >= 25) return '#84cc16'; // Lime
    if (standing >= 0) return '#94a3b8';  // Gray
    if (standing >= -25) return '#f97316'; // Orange
    return '#ef4444'; // Red
  };
  
  return (
    <div className="standing-bar">
      <div className="standing-track">
        <div 
          className="standing-fill"
          style={{ 
            width: `${normalizedValue}%`,
            backgroundColor: getColor()
          }}
        />
        <div className="standing-marker neutral" style={{ left: '50%' }} />
      </div>
      {showLabel && (
        <span className="standing-value">{standing}</span>
      )}
    </div>
  );
};
```

---

## CSS Styling Guide

### Global Variables

```css
/* Rest Phase CSS Variables */
:root {
  /* Colors */
  --rest-bg-primary: rgba(20, 10, 40, 0.95);
  --rest-bg-secondary: rgba(30, 15, 60, 0.85);
  --rest-border: rgba(147, 112, 219, 0.3);
  --rest-border-active: rgba(147, 112, 219, 0.6);
  --rest-glow: rgba(147, 112, 219, 0.4);
  
  /* Text */
  --rest-text-primary: #e2e8f0;
  --rest-text-secondary: #94a3b8;
  --rest-text-gold: #fbbf24;
  --rest-text-success: #22c55e;
  --rest-text-danger: #ef4444;
  
  /* Spacing */
  --rest-spacing-xs: 4px;
  --rest-spacing-sm: 8px;
  --rest-spacing-md: 16px;
  --rest-spacing-lg: 24px;
  --rest-spacing-xl: 32px;
  
  /* Borders */
  --rest-radius-sm: 4px;
  --rest-radius-md: 8px;
  --rest-radius-lg: 12px;
  --rest-radius-xl: 16px;
  
  /* Transitions */
  --rest-transition-fast: 150ms ease;
  --rest-transition-normal: 250ms ease;
  --rest-transition-slow: 400ms ease;
}
```

### HUD Popup Styles

```css
.hud-popup {
  position: fixed;
  background: var(--rest-bg-primary);
  backdrop-filter: blur(16px);
  border: 1px solid var(--rest-border);
  border-radius: var(--rest-radius-lg);
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.6),
    0 0 60px var(--rest-glow);
  overflow: hidden;
  animation: popup-appear 0.2s ease-out;
}

@keyframes popup-appear {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.hud-popup.rotated {
  transform: rotate(180deg);
}

.hud-popup.rotated .hud-popup-header,
.hud-popup.rotated .hud-popup-content {
  /* Content already reads correctly due to parent rotation */
}

.hud-popup.dragging {
  cursor: grabbing;
  user-select: none;
}

.hud-popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--rest-spacing-sm) var(--rest-spacing-md);
  background: linear-gradient(135deg, rgba(147, 112, 219, 0.2), transparent);
  border-bottom: 1px solid var(--rest-border);
  cursor: grab;
}

.hud-popup-title {
  font-weight: 600;
  color: var(--rest-text-primary);
  font-size: 14px;
}

.hud-popup-close {
  width: 28px;
  height: 28px;
  border: none;
  background: rgba(239, 68, 68, 0.2);
  color: #ff6b6b;
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
  transition: all var(--rest-transition-fast);
}

.hud-popup-close:hover {
  background: rgba(239, 68, 68, 0.4);
  transform: scale(1.1);
}

.hud-popup-content {
  padding: var(--rest-spacing-md);
  max-height: 60vh;
  overflow-y: auto;
}
```

### Rarity Colors

```css
/* Item Rarity Colors */
.rarity-common { --rarity-color: #9ca3af; }
.rarity-uncommon { --rarity-color: #22c55e; }
.rarity-rare { --rarity-color: #3b82f6; }
.rarity-very-rare { --rarity-color: #a855f7; }
.rarity-legendary { --rarity-color: #f59e0b; }

.merchant-item-row.common { border-left: 3px solid #9ca3af; }
.merchant-item-row.uncommon { border-left: 3px solid #22c55e; }
.merchant-item-row.rare { border-left: 3px solid #3b82f6; }
.merchant-item-row.veryRare { border-left: 3px solid #a855f7; }
.merchant-item-row.legendary { border-left: 3px solid #f59e0b; }
```

### Button Styles

```css
/* Base Button */
.rest-btn {
  padding: var(--rest-spacing-sm) var(--rest-spacing-md);
  border: 1px solid var(--rest-border);
  background: rgba(147, 112, 219, 0.15);
  color: var(--rest-text-primary);
  border-radius: var(--rest-radius-md);
  cursor: pointer;
  transition: all var(--rest-transition-fast);
  font-size: 13px;
}

.rest-btn:hover:not(:disabled) {
  background: rgba(147, 112, 219, 0.3);
  border-color: var(--rest-border-active);
}

.rest-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Primary Button */
.rest-btn-primary {
  background: linear-gradient(135deg, rgba(147, 112, 219, 0.4), rgba(147, 112, 219, 0.2));
  border-color: var(--rest-border-active);
}

.rest-btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(147, 112, 219, 0.6), rgba(147, 112, 219, 0.3));
  box-shadow: 0 0 15px var(--rest-glow);
}

/* Danger Button */
.rest-btn-danger {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.4);
  color: #fca5a5;
}

.rest-btn-danger:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.3);
}

/* Gold/Purchase Button */
.rest-btn-gold {
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.3), rgba(251, 191, 36, 0.1));
  border-color: rgba(251, 191, 36, 0.5);
  color: var(--rest-text-gold);
}
```

---

## Integration Checklist

### Adding a New Popup to HUD

1. ✅ Create component file in `src/components/Gauntlet/RestPhase/`
2. ✅ Import and use `HudPopup` wrapper
3. ✅ Pass correct `corner` prop from parent HUD
4. ✅ Handle `onClose` to update parent state
5. ✅ Test rotation for top HUDs (180°)
6. ✅ Test drag functionality
7. ✅ Add CSS file following style guide

### State Management Connection

1. ✅ Add required state to `GauntletContext`
2. ✅ Create action types for user interactions
3. ✅ Update reducer with action handlers
4. ✅ Create custom hooks for data access
5. ✅ Test state persistence across re-renders

---

*Last Updated: December 2025*
