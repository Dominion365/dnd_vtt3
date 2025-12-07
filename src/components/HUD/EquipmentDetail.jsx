import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { formatSpecialProperty, getSpecialPropertyDescription } from '../../config/specialProperties';
import './CharacterHUD.css';

const EquipmentDetail = ({ item, onClose, corner, character }) => {
  if (!item) return null;

  const contentRef = useRef(null);
  const [isDraggingScroll, setIsDraggingScroll] = useState(false);
  const [scrollStart, setScrollStart] = useState({ y: 0, scrollTop: 0 });
  const [hoveredProperty, setHoveredProperty] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const tooltipRef = useRef(null);

  const themeColor = character?.themeColor || '#00FFFF';
  
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '0, 255, 255';
  };

  const getRarityColor = (rarity) => {
    const colors = {
      common: '#888',
      uncommon: '#00FF00',
      rare: '#0080FF',
      epic: '#A020F0',
      legendary: '#FFA500'
    };
    return colors[rarity] || colors.common;
  };

  const renderWeaponStats = (weapon) => (
    <>
      <div className="equipment-stat">
        <span className="stat-label">Type:</span>
        <span className="stat-value">{weapon.weaponType.toUpperCase()}</span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Hands:</span>
        <span className="stat-value">
          {weapon.hands === 2 ? '✋✋ 2H' : '✋ 1H'}
        </span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Damage:</span>
        <span className="stat-value">{weapon.damage}</span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Range:</span>
        <span className="stat-value">{weapon.range} tiles</span>
      </div>
      {weapon.attackBonus !== 0 && (
        <div className="equipment-stat">
          <span className="stat-label">Attack Bonus:</span>
          <span className="stat-value">+{weapon.attackBonus}</span>
        </div>
      )}
      {weapon.magazineSize && (
        <div className="equipment-stat">
          <span className="stat-label">Magazine:</span>
          <span className="stat-value">{weapon.currentAmmo}/{weapon.magazineSize}</span>
        </div>
      )}
      {weapon.specialProperties && weapon.specialProperties.length > 0 && (
        <div className="equipment-stat special-properties">
          <span className="stat-label">Special:</span>
          <div className="stat-value">
            {weapon.specialProperties.map((prop, i) => (
              <div
                key={i}
                className="property-tag"
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const viewportWidth = window.innerWidth;
                  const viewportHeight = window.innerHeight;
                  const isTopHUD = corner.includes('top');
                  
                  let top, left;
                  
                  if (isTopHUD) {
                    top = rect.top - 10;
                    left = rect.left + rect.width / 2;
                  } else {
                    top = rect.bottom + 10;
                    left = rect.left + rect.width / 2;
                    
                    if (top + 100 > viewportHeight) {
                      top = rect.top - 10;
                    }
                  }
                  
                  setTooltipPosition({ top, left });
                  setHoveredProperty(prop);
                }}
                onMouseLeave={() => setHoveredProperty(null)}
              >
                {formatSpecialProperty(prop)}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  const renderArmorStats = (armor) => (
    <>
      <div className="equipment-stat">
        <span className="stat-label">Type:</span>
        <span className="stat-value">{armor.armorType.toUpperCase()}</span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Armor Value:</span>
        <span className="stat-value">+{armor.armorValue}</span>
      </div>
      {armor.specialProperties && armor.specialProperties.length > 0 && (
        <div className="equipment-stat special-properties">
          <span className="stat-label">Special:</span>
          <div className="stat-value">
            {armor.specialProperties.map((prop, i) => (
              <div
                key={i}
                className="property-tag"
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const viewportWidth = window.innerWidth;
                  const viewportHeight = window.innerHeight;
                  const isTopHUD = corner.includes('top');
                  
                  let top, left;
                  
                  if (isTopHUD) {
                    top = rect.top - 10;
                    left = rect.left + rect.width / 2;
                  } else {
                    top = rect.bottom + 10;
                    left = rect.left + rect.width / 2;
                    
                    if (top + 100 > viewportHeight) {
                      top = rect.top - 10;
                    }
                  }
                  
                  setTooltipPosition({ top, left });
                  setHoveredProperty(prop);
                }}
                onMouseLeave={() => setHoveredProperty(null)}
              >
                {formatSpecialProperty(prop)}
              </div>
            ))}
          </div>
        </div>
      )}
      {armor.bonuses && Object.keys(armor.bonuses).length > 0 && (
        <div className="equipment-stat bonuses">
          <span className="stat-label">Bonuses:</span>
          <div className="stat-value">
            {Object.entries(armor.bonuses).map(([key, value], i) => (
              <div key={i} className="bonus-tag">
                {key}: {value > 0 ? '+' : ''}{value}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  const renderUtilityStats = (utility) => (
    <>
      <div className="equipment-stat">
        <span className="stat-label">Charges:</span>
        <span className="stat-value">{utility.currentCharges}/{utility.maxCharges}</span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Effect:</span>
        <span className="stat-value">{utility.effect}</span>
      </div>
      {utility.specialProperties && utility.specialProperties.length > 0 && (
        <div className="equipment-stat special-properties">
          <span className="stat-label">Special:</span>
          <div className="stat-value">
            {utility.specialProperties.map((prop, i) => (
              <div
                key={i}
                className="property-tag"
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const viewportWidth = window.innerWidth;
                  const viewportHeight = window.innerHeight;
                  const isTopHUD = corner.includes('top');
                  
                  let top, left;
                  
                  if (isTopHUD) {
                    top = rect.top - 10;
                    left = rect.left + rect.width / 2;
                  } else {
                    top = rect.bottom + 10;
                    left = rect.left + rect.width / 2;
                    
                    if (top + 100 > viewportHeight) {
                      top = rect.top - 10;
                    }
                  }
                  
                  setTooltipPosition({ top, left });
                  setHoveredProperty(prop);
                }}
                onMouseLeave={() => setHoveredProperty(null)}
              >
                {formatSpecialProperty(prop)}
              </div>
            ))}
          </div>
        </div>
      )}
      {utility.bonuses && Object.keys(utility.bonuses).length > 0 && (
        <div className="equipment-stat bonuses">
          <span className="stat-label">Bonuses:</span>
          <div className="stat-value">
            {Object.entries(utility.bonuses).map(([key, value], i) => (
              <div key={i} className="bonus-tag">
                {key}: {value > 0 ? '+' : ''}{value}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  const renderGrenadeStats = (grenade) => (
    <>
      <div className="equipment-stat">
        <span className="stat-label">Damage:</span>
        <span className="stat-value">{grenade.damage || 'N/A'}</span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Range:</span>
        <span className="stat-value">{grenade.range} tiles</span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Radius:</span>
        <span className="stat-value">{grenade.radius} tiles</span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Effect:</span>
        <span className="stat-value">{grenade.effect}</span>
      </div>
      {grenade.specialProperties && grenade.specialProperties.length > 0 && (
        <div className="equipment-stat special-properties">
          <span className="stat-label">Special:</span>
          <div className="stat-value">
            {grenade.specialProperties.map((prop, i) => (
              <div
                key={i}
                className="property-tag"
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const viewportWidth = window.innerWidth;
                  const viewportHeight = window.innerHeight;
                  const isTopHUD = corner.includes('top');
                  
                  let top, left;
                  
                  if (isTopHUD) {
                    top = rect.top - 10;
                    left = rect.left + rect.width / 2;
                  } else {
                    top = rect.bottom + 10;
                    left = rect.left + rect.width / 2;
                    
                    if (top + 100 > viewportHeight) {
                      top = rect.top - 10;
                    }
                  }
                  
                  setTooltipPosition({ top, left });
                  setHoveredProperty(prop);
                }}
                onMouseLeave={() => setHoveredProperty(null)}
              >
                {formatSpecialProperty(prop)}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  const renderConsumableStats = (consumable) => (
    <>
      <div className="equipment-stat">
        <span className="stat-label">Uses:</span>
        <span className="stat-value">{consumable.uses || 'Single Use'}</span>
      </div>
      <div className="equipment-stat">
        <span className="stat-label">Effect:</span>
        <span className="stat-value">{consumable.effect}</span>
      </div>
      {consumable.healAmount && (
        <div className="equipment-stat">
          <span className="stat-label">Healing:</span>
          <span className="stat-value">{consumable.healAmount} HP</span>
        </div>
      )}
      {consumable.specialProperties && consumable.specialProperties.length > 0 && (
        <div className="equipment-stat special-properties">
          <span className="stat-label">Special:</span>
          <div className="stat-value">
            {consumable.specialProperties.map((prop, i) => (
              <div
                key={i}
                className="property-tag"
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const viewportWidth = window.innerWidth;
                  const viewportHeight = window.innerHeight;
                  const isTopHUD = corner.includes('top');
                  
                  let top, left;
                  
                  if (isTopHUD) {
                    top = rect.top - 10;
                    left = rect.left + rect.width / 2;
                  } else {
                    top = rect.bottom + 10;
                    left = rect.left + rect.width / 2;
                    
                    if (top + 100 > viewportHeight) {
                      top = rect.top - 10;
                    }
                  }
                  
                  setTooltipPosition({ top, left });
                  setHoveredProperty(prop);
                }}
                onMouseLeave={() => setHoveredProperty(null)}
              >
                {formatSpecialProperty(prop)}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  const renderTooltip = () => {
    if (!hoveredProperty) return null;
    
    const isTopHUD = corner.includes('top');
    const transform = isTopHUD
      ? 'translate(-50%, 100%) rotate(180deg)'
      : 'translate(-50%, -100%)';
    
    return createPortal(
      <div
        ref={tooltipRef}
        className="property-tooltip"
        style={{
          position: 'fixed',
          top: `${tooltipPosition.top}px`,
          left: `${tooltipPosition.left}px`,
          transform: transform,
          '--theme-color': themeColor,
          '--theme-color-rgb': hexToRgb(themeColor),
          zIndex: 10001
        }}
      >
        {getSpecialPropertyDescription(hoveredProperty)}
      </div>,
      document.body
    );
  };

  return (
    <>
      {renderTooltip()}
      <div
        className={`equipment-detail-popup ${corner}`}
        style={{
          '--theme-color': themeColor,
          '--theme-color-rgb': hexToRgb(themeColor)
        }}
      >
      <button
        className="equipment-detail-x-button"
        onClick={onClose}
        title="Close"
      >
        ✕
      </button>

      <div
        ref={contentRef}
        className="equipment-detail-content"
        onMouseDown={(e) => {
          if (!contentRef.current) return;
          const target = e.target;
          if (target.closest('.equipment-detail-x-button')) return;
          e.stopPropagation();
          setIsDraggingScroll(true);
          setScrollStart({
            y: e.clientY,
            scrollTop: contentRef.current.scrollTop
          });
        }}
        onMouseMove={(e) => {
          if (!isDraggingScroll || !contentRef.current) return;
          e.preventDefault();
          e.stopPropagation();
          const deltaY = e.clientY - scrollStart.y;
          contentRef.current.scrollTop = scrollStart.scrollTop - deltaY;
        }}
        onMouseUp={(e) => {
          e.stopPropagation();
          setIsDraggingScroll(false);
        }}
        onMouseLeave={(e) => {
          e.stopPropagation();
          setIsDraggingScroll(false);
        }}
        onWheel={(e) => {
          e.stopPropagation();
        }}
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <div className="equipment-detail-header">
        <div 
          className="equipment-name"
          style={{ color: getRarityColor(item.rarity) }}
        >
          {item.name}
        </div>
        <div className="equipment-rarity">
          {item.rarity?.toUpperCase() || 'COMMON'}
        </div>
      </div>

      <div className="equipment-description">
        {item.description}
      </div>

        <div className="equipment-stats">
          {item.type === 'weapon' && renderWeaponStats(item)}
          {item.type === 'armor' && renderArmorStats(item)}
          {item.type === 'utility' && renderUtilityStats(item)}
          {item.type === 'grenade' && renderGrenadeStats(item)}
          {item.type === 'consumable' && renderConsumableStats(item)}
        </div>
      </div>
    </div>
    </>
  );
};

export default EquipmentDetail;