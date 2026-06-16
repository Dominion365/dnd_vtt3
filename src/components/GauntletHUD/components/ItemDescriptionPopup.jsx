/**
 * ItemDescriptionPopup.jsx
 * Item description popup for long-press on inventory/equipment items
 * Shows item details similar to CompendiumItemWindow but adapted for HUD usage
 * Handles standard items, custom items with modifications, and spell scrolls
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { renderEntry } from '../../../utils/5etoolsRenderer';
import { parseProperties, parseMastery } from '../../../utils/weaponProperties';
import { DAMAGE_TYPES, ITEM_TYPES } from '../../../utils/5etoolsTransformers';
import { getSpell, loadAllSpells } from '../../../utils/spellDataLoader';
import { getSpellIcon } from '../../../config/spellIconMapping';
import { getItemByNameWithSource } from '../../../utils/itemDataLoader';
import './ItemDescriptionPopup.css';

/**
 * Determine if an item is a spell scroll
 */
const isSpellScroll = (item) => {
  if (!item) return false;
  const name = (item.name || '').toLowerCase();
  const type = (item.type || '').toLowerCase();
  
  return (
    type === 'scroll' ||
    name.includes('scroll of') ||
    name.includes('spell scroll') ||
    item.isSpellScroll === true
  );
};

/**
 * Extract spell name from scroll
 */
const getSpellNameFromScroll = (item) => {
  if (!item?.name) return null;
  
  // Try various patterns
  let spellName = item.name
    .replace(/^scroll of\s+/i, '')
    .replace(/^spell scroll:\s*/i, '')
    .replace(/^spell scroll\s*\(([^)]+)\)/i, '$1')
    .replace(/\s*\(.*?\)\s*$/, '') // Remove parenthetical suffixes
    .trim();
  
  // Also check for explicit spellName property
  if (item.spellName) {
    spellName = item.spellName;
  }
  
  return spellName;
};

/**
 * Check if item has custom modifications
 */
const hasCustomModifications = (item) => {
  if (!item) return false;
  return !!(
    item.isGenerated ||
    item.isCustom ||
    item.skillBonuses ||
    item.crowdFavorBonus ||
    item.customEnchantments ||
    item.modifiers ||
    item.bonusEffects ||
    item.generatedBy
  );
};

/**
 * Format damage type code
 */
const formatDamageType = (code) => {
  return DAMAGE_TYPES[code] || code;
};

/**
 * Format item type
 */
const formatItemType = (type) => {
  if (!type) return 'Unknown';
  const typeCode = type.includes('|') ? type.split('|')[0] : type;
  return ITEM_TYPES[typeCode] || typeCode || 'Unknown';
};

/**
 * Get rarity color class
 */
const getRarityClass = (rarity) => {
  if (!rarity) return '';
  const r = rarity.toLowerCase();
  if (r.includes('legendary')) return 'legendary';
  if (r.includes('very rare')) return 'very-rare';
  if (r.includes('rare')) return 'rare';
  if (r.includes('uncommon')) return 'uncommon';
  if (r.includes('common')) return 'common';
  return '';
};

/**
 * Spell Scroll Content Component
 */
const SpellScrollContent = ({ item, spellData, corner }) => {
  const spellName = getSpellNameFromScroll(item);
  const spell = spellData;
  
  if (!spell) {
    return (
      <div className="item-popup-section">
        <p className="item-popup-loading">Loading spell data...</p>
      </div>
    );
  }
  
  const levelText = spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`;
  const iconPath = getSpellIcon(spell);
  
  // Format spell components
  const formatComponents = () => {
    const comps = [];
    if (spell.components?.v) comps.push('V');
    if (spell.components?.s) comps.push('S');
    if (spell.components?.m) {
      const mat = typeof spell.components.m === 'string' ? spell.components.m : 'material';
      comps.push(`M (${mat})`);
    }
    return comps.join(', ') || 'None';
  };
  
  // Format duration
  const formatDuration = () => {
    const dur = spell.duration?.[0];
    if (!dur) return 'Instantaneous';
    if (dur.concentration) {
      const amount = dur.duration?.amount || 1;
      const type = dur.duration?.type || 'minute';
      return `Concentration, up to ${amount} ${type}${amount > 1 ? 's' : ''}`;
    }
    if (dur.type === 'instant') return 'Instantaneous';
    if (dur.duration?.amount) {
      return `${dur.duration.amount} ${dur.duration.type}${dur.duration.amount > 1 ? 's' : ''}`;
    }
    return dur.type || 'Instantaneous';
  };
  
  // Format range
  const formatRange = () => {
    const range = spell.range;
    if (!range) return 'Touch';
    if (range.distance?.type === 'self') return 'Self';
    if (range.distance?.amount) {
      return `${range.distance.amount} ${range.distance.type || 'feet'}`;
    }
    return range.type || 'Touch';
  };
  
  return (
    <>
      <div className="item-popup-spell-header">
        <img 
          src={iconPath} 
          alt={spell.name}
          className="item-popup-spell-icon"
          onError={(e) => { e.target.style.display = 'none'; }}
        />
        <div className="item-popup-spell-info">
          <div className="item-popup-spell-level">{levelText} {spell.school}</div>
        </div>
      </div>
      
      <div className="item-popup-section">
        <div className="item-popup-stat-row">
          <span className="item-popup-stat-label">Casting Time:</span>
          <span className="item-popup-stat-value">
            {spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}
          </span>
        </div>
        <div className="item-popup-stat-row">
          <span className="item-popup-stat-label">Range:</span>
          <span className="item-popup-stat-value">{formatRange()}</span>
        </div>
        <div className="item-popup-stat-row">
          <span className="item-popup-stat-label">Components:</span>
          <span className="item-popup-stat-value">{formatComponents()}</span>
        </div>
        <div className="item-popup-stat-row">
          <span className="item-popup-stat-label">Duration:</span>
          <span className="item-popup-stat-value">{formatDuration()}</span>
        </div>
      </div>
      
      {/* Spell tags */}
      {(spell.concentration || spell.ritual) && (
        <div className="item-popup-tags">
          {spell.concentration && (
            <span className="item-popup-tag concentration">🎯 Concentration</span>
          )}
          {spell.ritual && (
            <span className="item-popup-tag ritual">📖 Ritual</span>
          )}
        </div>
      )}
      
      {/* Spell description */}
      {spell.entries && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">Effect</h4>
          <div className="item-popup-description">
            {typeof renderEntry === 'function' ? renderEntry(spell.entries) : 
              spell.entries.map((entry, i) => (
                <p key={i}>
                  {typeof entry === 'string' ? entry : 
                   entry.entries?.join(' ') || JSON.stringify(entry)}
                </p>
              ))
            }
          </div>
        </div>
      )}
      
      {/* Higher levels */}
      {spell.entriesHigherLevel && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">At Higher Levels</h4>
          <div className="item-popup-description higher-level">
            {typeof renderEntry === 'function' ? renderEntry(spell.entriesHigherLevel) :
              spell.entriesHigherLevel.map((entry, i) => (
                <p key={i}>
                  {typeof entry === 'string' ? entry : 
                   entry.entries?.join(' ') || ''}
                </p>
              ))
            }
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Standard Item Content Component - Enhanced for Merchant Items
 */
const StandardItemContent = ({ item }) => {
  const properties = useMemo(() => parseProperties(item), [item]);
  const mastery = useMemo(() => parseMastery(item), [item]);
  
  const isWeapon = item.dmg1 || item.weapon;
  const isArmor = item.armor && item.ac !== undefined;
  const isShield = item.type === 'S' && item.ac !== undefined;
  const hasCustomMods = hasCustomModifications(item);
  const isMerchantItem = item.isMerchantItem === true;
  
  // Check for merchant-specific properties for highlighting
  const hasMerchantSkillBonuses = item._merchantSkillBonuses && Object.keys(item._merchantSkillBonuses).length > 0;
  const hasMerchantFavorBonus = item._merchantFavorBonus > 0;
  
  return (
    <>
      {/* Merchant Item Badge */}
      {isMerchantItem && (
        <div className="item-popup-merchant-badge">
          🏪 Merchant Item
        </div>
      )}
      
      {/* Merchant-specific Properties Highlight */}
      {isMerchantItem && (
        <div className="item-popup-merchant-section">
          <h4 className="item-popup-section-title merchant">🏪 Merchant Benefits</h4>
          
          {/* Merchant Skill Bonuses */}
          {item._merchantSkillBonuses && Object.keys(item._merchantSkillBonuses).length > 0 && (
            <div className="item-popup-mod-group merchant">
              <span className="item-popup-mod-label">Skill Bonuses:</span>
              <div className="item-popup-mod-list">
                {Object.entries(item._merchantSkillBonuses).map(([skill, bonus]) => (
                  <span key={skill} className="item-popup-mod-item skill merchant">
                    {skill}: +{bonus}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {/* Merchant Crowd Favor Bonus */}
          {item._merchantFavorBonus > 0 && (
            <div className="item-popup-mod-group merchant">
              <span className="item-popup-mod-label">Crowd Favor:</span>
              <span className="item-popup-mod-item crowd-favor merchant">
                🏟️ +{item._merchantFavorBonus} starting favor
              </span>
            </div>
          )}
        </div>
      )}
      
      {/* Basic Info */}
      <div className="item-popup-section">
        {item.type && (
          <div className="item-popup-stat-row">
            <span className="item-popup-stat-label">Type:</span>
            <span className="item-popup-stat-value">{formatItemType(item.type)}</span>
          </div>
        )}
        {item.weaponCategory && (
          <div className="item-popup-stat-row">
            <span className="item-popup-stat-label">Category:</span>
            <span className="item-popup-stat-value">{item.weaponCategory} Weapon</span>
          </div>
        )}
        {item.weight && (
          <div className="item-popup-stat-row">
            <span className="item-popup-stat-label">Weight:</span>
            <span className="item-popup-stat-value">{item.weight} lb.</span>
          </div>
        )}
        {item.value !== undefined && item.value > 0 && (
          <div className="item-popup-stat-row">
            <span className="item-popup-stat-label">Value:</span>
            <span className="item-popup-stat-value">
              {item.value >= 100 ? `${item.value / 100} gp` : 
               item.value >= 10 ? `${item.value / 10} sp` : `${item.value} cp`}
            </span>
          </div>
        )}
      </div>
      
      {/* Weapon Stats */}
      {isWeapon && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">⚔️ Weapon Stats</h4>
          {item.dmg1 && (
            <div className="item-popup-stat-row">
              <span className="item-popup-stat-label">Damage:</span>
              <span className="item-popup-stat-value">
                {item.dmg1} {item.dmgType && formatDamageType(item.dmgType)}
              </span>
            </div>
          )}
          {item.dmg2 && (
            <div className="item-popup-stat-row">
              <span className="item-popup-stat-label">Versatile:</span>
              <span className="item-popup-stat-value">
                {item.dmg2} {item.dmgType && formatDamageType(item.dmgType)}
              </span>
            </div>
          )}
          {item.range && (
            <div className="item-popup-stat-row">
              <span className="item-popup-stat-label">Range:</span>
              <span className="item-popup-stat-value">{item.range} ft.</span>
            </div>
          )}
          {item.bonusWeapon && (
            <div className="item-popup-stat-row bonus">
              <span className="item-popup-stat-label">Attack/Damage Bonus:</span>
              <span className="item-popup-stat-value bonus">+{item.bonusWeapon}</span>
            </div>
          )}
        </div>
      )}
      
      {/* Armor Stats */}
      {isArmor && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">🛡️ Armor Stats</h4>
          <div className="item-popup-stat-row">
            <span className="item-popup-stat-label">Armor Class:</span>
            <span className="item-popup-stat-value">
              {item.ac}
              {(() => {
                const typeCode = item.type?.includes('|') ? item.type.split('|')[0] : item.type;
                if (typeCode === 'LA') return ' + Dex modifier';
                if (typeCode === 'MA') return ' + Dex modifier (max 2)';
                return '';
              })()}
            </span>
          </div>
          {item.strength && (
            <div className="item-popup-stat-row">
              <span className="item-popup-stat-label">Strength Required:</span>
              <span className="item-popup-stat-value">{item.strength}</span>
            </div>
          )}
          {item.stealth && (
            <div className="item-popup-stat-row">
              <span className="item-popup-stat-label">Stealth:</span>
              <span className="item-popup-stat-value warning">Disadvantage</span>
            </div>
          )}
        </div>
      )}
      
      {/* Shield Stats */}
      {isShield && !isArmor && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">🛡️ Shield Stats</h4>
          <div className="item-popup-stat-row">
            <span className="item-popup-stat-label">Armor Class:</span>
            <span className="item-popup-stat-value">+{item.ac}</span>
          </div>
        </div>
      )}
      
      {/* Bonus AC */}
      {item.bonusAc && (
        <div className="item-popup-section">
          <div className="item-popup-stat-row bonus">
            <span className="item-popup-stat-label">AC Bonus:</span>
            <span className="item-popup-stat-value bonus">+{item.bonusAc}</span>
          </div>
        </div>
      )}
      
      {/* Weapon Properties */}
      {properties.length > 0 && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">Properties</h4>
          <div className="item-popup-properties">
            {properties.map((prop, idx) => (
              <div key={idx} className="item-popup-property">
                <strong>{prop.name}.</strong> {prop.description}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Weapon Mastery */}
      {mastery.length > 0 && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">Weapon Mastery</h4>
          <div className="item-popup-properties">
            {mastery.map((m, idx) => (
              <div key={idx} className="item-popup-property mastery">
                <strong>Mastery: {m.name}.</strong> {m.description}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Custom Modifications Section */}
      {hasCustomMods && (
        <div className="item-popup-section custom-mods">
          <h4 className="item-popup-section-title">✨ Modifications</h4>
          
          {/* Skill Bonuses */}
          {item.skillBonuses && Object.keys(item.skillBonuses).length > 0 && (
            <div className="item-popup-mod-group">
              <span className="item-popup-mod-label">Skill Bonuses:</span>
              <div className="item-popup-mod-list">
                {Object.entries(item.skillBonuses).map(([skill, bonus]) => (
                  <span key={skill} className="item-popup-mod-item skill">
                    {skill}: +{bonus}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {/* Crowd Favor Bonus */}
          {item.crowdFavorBonus && (
            <div className="item-popup-mod-group">
              <span className="item-popup-mod-label">Crowd Favor:</span>
              <span className="item-popup-mod-item crowd-favor">
                🏟️ +{item.crowdFavorBonus} Crowd Favor on use
              </span>
            </div>
          )}
          
          {/* Custom Enchantments */}
          {item.customEnchantments && item.customEnchantments.length > 0 && (
            <div className="item-popup-mod-group">
              <span className="item-popup-mod-label">Enchantments:</span>
              <div className="item-popup-mod-list">
                {item.customEnchantments.map((ench, idx) => (
                  <span key={idx} className="item-popup-mod-item enchantment">
                    ✨ {ench.name || ench}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {/* Generic Modifiers */}
          {item.modifiers && item.modifiers.length > 0 && (
            <div className="item-popup-mod-group">
              <span className="item-popup-mod-label">Effects:</span>
              <div className="item-popup-mod-list">
                {item.modifiers.map((mod, idx) => (
                  <span key={idx} className="item-popup-mod-item">
                    {mod.description || mod.name || JSON.stringify(mod)}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {/* Generation Source */}
          {item.generatedBy && (
            <div className="item-popup-generated-by">
              Generated by: {item.generatedBy}
            </div>
          )}
        </div>
      )}
      
      {/* Description */}
      {(item.description || item.entries) && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">Description</h4>
          <div className="item-popup-description">
            {item.description && <p>{item.description}</p>}
            {item.entries && (
              typeof renderEntry === 'function' ? renderEntry(item.entries) :
              item.entries.map((entry, i) => (
                <p key={i}>
                  {typeof entry === 'string' ? entry : 
                   entry.entries?.join(' ') || JSON.stringify(entry)}
                </p>
              ))
            )}
          </div>
        </div>
      )}
      
      {/* Additional Fluff/Lore */}
      {item.fluff?.entries && (
        <div className="item-popup-section">
          <h4 className="item-popup-section-title">Lore</h4>
          <div className="item-popup-description lore">
            {typeof renderEntry === 'function' ? renderEntry(item.fluff.entries) :
              item.fluff.entries.map((entry, i) => (
                <p key={i}>{typeof entry === 'string' ? entry : ''}</p>
              ))
            }
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Main ItemDescriptionPopup Component
 */
const ItemDescriptionPopup = ({ 
  item, 
  corner = 'bottomLeft', 
  isRotated = false, 
  onClose 
}) => {
  const popupRef = useRef(null);
  const [spellData, setSpellData] = useState(null);
  const [loadingSpell, setLoadingSpell] = useState(false);
  const [compendiumData, setCompendiumData] = useState(null);
  const [loadingCompendium, setLoadingCompendium] = useState(false);
  
  // Draggable state
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [position, setPosition] = useState(null); // null = use default CSS positioning
  
  const isScroll = isSpellScroll(item);
  const spellName = isScroll ? getSpellNameFromScroll(item) : null;
  const hasCustomMods = hasCustomModifications(item);
  const isMerchantItem = item.isMerchantItem === true;
  
  // Determine popup position based on HUD corner
  const isLeftHud = corner === 'bottomLeft' || corner === 'topLeft';
  const isTopHud = corner === 'topLeft' || corner === 'topRight';
  
  // Load compendium data for merchant items
  useEffect(() => {
    if (isMerchantItem && item.baseItemName) {
      setLoadingCompendium(true);
      // Try to load full compendium data (synchronous function)
      try {
        const compendiumItem = getItemByNameWithSource(item.baseItemName, item.baseItemSource || 'XPHB');
        if (compendiumItem) {
          console.log('Loaded compendium data for merchant item:', item.baseItemName);
          setCompendiumData(compendiumItem);
        } else {
          console.log('No compendium data found for:', item.baseItemName);
          setCompendiumData(null);
        }
      } catch (err) {
        console.warn('Failed to load compendium data:', err);
        setCompendiumData(null);
      }
      setLoadingCompendium(false);
    }
  }, [isMerchantItem, item.baseItemName, item.baseItemSource]);
  
  // Load spell data for scrolls
  useEffect(() => {
    if (isScroll && spellName) {
      setLoadingSpell(true);
      loadAllSpells().then(allSpells => {
        const foundSpell = allSpells.find(s => 
          s.name.toLowerCase() === spellName.toLowerCase()
        );
        setSpellData(foundSpell || null);
        setLoadingSpell(false);
      }).catch(err => {
        console.warn('Failed to load spell data for scroll:', err);
        setLoadingSpell(false);
      });
    }
  }, [isScroll, spellName]);
  
  // Merge compendium data with merchant properties for hybrid display
  const mergedItem = useMemo(() => {
    if (!isMerchantItem) return item;
    
    // Start with compendium data if available, otherwise use merchant item
    const base = compendiumData ? { ...compendiumData } : { ...item };
    
    // Merge merchant-specific properties (these take precedence)
    if (item.merchantProperties) {
      const mp = item.merchantProperties;
      
      // Add merchant-specific properties with clear identification
      if (mp.skillBonuses) {
        base.skillBonuses = { ...mp.skillBonuses };
        base._merchantSkillBonuses = mp.skillBonuses; // For highlighting
      }
      
      if (mp.favorBonus) {
        base.favorBonus = mp.favorBonus;
        base._merchantFavorBonus = mp.favorBonus; // For highlighting
      }
      
      if (mp.customEnchantments) {
        base.customEnchantments = mp.customEnchantments;
      }
      
      if (mp.modifiers) {
        base.modifiers = mp.modifiers;
      }
      
      if (mp.bonusEffects) {
        base.bonusEffects = mp.bonusEffects;
      }
      
      if (mp.generatedBy) {
        base.generatedBy = mp.generatedBy;
      }
      
      // Keep merchant price and rarity
      if (mp.price) base.price = mp.price;
      if (mp.rarity) base.rarity = mp.rarity;
      
      // Mark as merchant item for display
      base.isMerchantItem = true;
      base.merchantId = item.merchantId;
    }
    
    return base;
  }, [item, compendiumData, isMerchantItem]);
  
  // Drag handlers for making the popup moveable
  const handleDragStart = (clientX, clientY) => {
    if (!popupRef.current) return;
    
    const rect = popupRef.current.getBoundingClientRect();
    setDragOffset({
      x: clientX - rect.left,
      y: clientY - rect.top
    });
    setIsDragging(true);
    
    // Initialize position if not already set
    if (!position) {
      setPosition({ x: rect.left, y: rect.top });
    }
  };
  
  const handleDragMove = (clientX, clientY) => {
    if (!isDragging) return;
    
    const newX = clientX - dragOffset.x;
    const newY = clientY - dragOffset.y;
    
    // Keep popup within viewport bounds
    const maxX = window.innerWidth - (popupRef.current?.offsetWidth || 380);
    const maxY = window.innerHeight - (popupRef.current?.offsetHeight || 400);
    
    setPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    });
  };
  
  const handleDragEnd = () => {
    setIsDragging(false);
  };
  
  // Mouse event handlers
  const handleMouseDown = (e) => {
    e.preventDefault();
    handleDragStart(e.clientX, e.clientY);
  };
  
  // Touch event handlers
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      handleDragStart(touch.clientX, touch.clientY);
    }
  };
  
  // Global mouse/touch move and end handlers
  useEffect(() => {
    if (!isDragging) return;
    
    const handleMouseMove = (e) => {
      handleDragMove(e.clientX, e.clientY);
    };
    
    const handleMouseUp = () => {
      handleDragEnd();
    };
    
    const handleTouchMove = (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        handleDragMove(touch.clientX, touch.clientY);
      }
    };
    
    const handleTouchEnd = () => {
      handleDragEnd();
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, dragOffset]);
  
  // Prevent propagation to parent elements
  const handlePopupClick = (e) => {
    e.stopPropagation();
  };
  
  // Build display name for scroll
  const displayName = isScroll 
    ? `Scroll of ${spellName || 'Unknown Spell'}` 
    : item.name;
  
  // Build position classes - the CSS already handles corner positioning
  const positionClasses = [
    'item-description-popup',
    corner,
    isRotated ? 'rotated' : ''
  ].filter(Boolean).join(' ');
  
  const rarityClass = getRarityClass(item.rarity);
  
  // Build inline styles for custom position (when dragged)
  const popupStyle = position ? {
    left: `${position.x}px`,
    top: `${position.y}px`,
    right: 'auto',
    bottom: 'auto'
  } : {};
  
  return createPortal(
    <div 
      className="item-popup-backdrop no-close-on-click"
    >
      <div 
        ref={popupRef}
        className={`${positionClasses}${position ? ' custom-position' : ''}${isDragging ? ' dragging' : ''}`}
        style={popupStyle}
        onClick={handlePopupClick}
        onTouchEnd={handlePopupClick}
      >
        {/* Header - Draggable */}
        <div 
          className={`item-popup-header ${rarityClass} draggable`}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          <div className="item-popup-title">
            <span className="item-popup-icon">
              {isScroll ? '📜' : (item.icon || '📦')}
            </span>
            <span className="item-popup-name">{displayName}</span>
            {hasCustomMods && (
              <span className="item-popup-custom-badge" title="Custom modifications">✨</span>
            )}
          </div>
          <button className="item-popup-close" onClick={onClose} onMouseDown={(e) => e.stopPropagation()}>✕</button>
        </div>
        
        {/* Rarity */}
        {item.rarity && item.rarity !== 'none' && (
          <div className={`item-popup-rarity ${rarityClass}`}>
            {item.rarity}
          </div>
        )}
        
        {/* Content */}
        <div className="item-popup-content fablecraft-scrollbar">
          {isScroll ? (
            <SpellScrollContent 
              item={mergedItem} 
              spellData={spellData} 
              corner={corner}
            />
          ) : (
            <StandardItemContent item={mergedItem} />
          )}
        </div>
        
        {/* Footer */}
        {item.source && (
          <div className="item-popup-footer">
            Source: {item.source}
            {item.page && ` • Page ${item.page}`}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default ItemDescriptionPopup;
