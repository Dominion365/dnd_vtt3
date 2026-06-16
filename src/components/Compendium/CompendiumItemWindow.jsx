import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useGame } from '../../context/GameContext';
import { renderEntry } from '../../utils/5etoolsRenderer';
import { getCompendiumImageWithFallback } from '../../utils/compendiumImageLoader';
import { expandArmorTypeCode, formatSpeedObject, DAMAGE_TYPES, ARMOR_TYPES, ITEM_TYPES } from '../../utils/5etoolsTransformers';
import { parseProperties, parseMastery } from '../../utils/weaponProperties';
import './CompendiumItemWindow.css';

import { getSpell, loadAllSpells } from '../../utils/spellDataLoader';

// Storage key for remembering popup positions per corner
const POPUP_POSITION_STORAGE_KEY = 'compendiumPopupPositions';

// Get saved positions from localStorage
const getSavedPositions = () => {
  try {
    const saved = localStorage.getItem(POPUP_POSITION_STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch (e) {
    return {};
  }
};

// Save position to localStorage
const savePosition = (corner, position) => {
  try {
    const positions = getSavedPositions();
    positions[corner] = position;
    localStorage.setItem(POPUP_POSITION_STORAGE_KEY, JSON.stringify(positions));
  } catch (e) {
    console.warn('Failed to save popup position:', e);
  }
};

/**
 * CompendiumItemWindow - Draggable, resizable window for compendium items
 * Supports: items, spells, classes, races, backgrounds, feats
 * 
 * Props:
 * - compact: boolean - Smaller window size for HUD usage
 * - hudCorner: string - Which HUD corner opened this ('topLeft', 'topRight', 'bottomLeft', 'bottomRight')
 * - rotated: boolean - Flip 180 degrees for top HUD corners
 */
const CompendiumItemWindow = ({
  item,
  category,
  onClose,
  initialPosition,
  initiallyPinned = false,
  onPinWindow,
  compact = false,
  hudCorner = null,
  rotated = false
}) => {
  const { state, dispatch } = useGame();
  const [imagePath, setImagePath] = useState(null);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageExists, setImageExists] = useState(false);
  const [fullItemData, setFullItemData] = useState(item);

  // Calculate initial position based on HUD corner or default
  // Check for saved position first
  const calculateDefaultPosition = () => {
    // First check if there's a saved position for this corner
    if (hudCorner) {
      const savedPositions = getSavedPositions();
      if (savedPositions[hudCorner]) {
        return savedPositions[hudCorner];
      }

      // Default positions for each corner
      const windowWidth = compact ? 400 : 600;
      const windowHeight = compact ? 400 : 500;

      switch (hudCorner) {
        case 'bottomLeft':
          return { x: 420, y: window.innerHeight - windowHeight - 100 };
        case 'bottomRight':
          return { x: window.innerWidth - windowWidth - 420, y: window.innerHeight - windowHeight - 100 };
        case 'topLeft':
          return { x: 420, y: 100 };
        case 'topRight':
          return { x: window.innerWidth - windowWidth - 420, y: 100 };
        default:
          break;
      }
    }
    // Default: left of the right sidebar (400px wide)
    return {
      x: Math.max(20, window.innerWidth - 1050),
      y: 80
    };
  };

  const [position, setPosition] = useState(initialPosition || calculateDefaultPosition());
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isPinned, setIsPinned] = useState(initiallyPinned);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [zIndex, setZIndex] = useState(state.maxWindowZIndex + 1);
  const nodeRef = useRef(null);

  // Load full spell data if entries are missing (for character spell references)
  useEffect(() => {
    const loadFullSpellData = async () => {
      if (category === 'spells' && item && !item.entries) {
        try {
          // Try to load from spell data loader
          const allSpells = await loadAllSpells();
          const fullSpell = allSpells.find(s =>
            s.name.toLowerCase() === item.name.toLowerCase() &&
            (!item.source || s.source === item.source)
          );
          if (fullSpell) {
            setFullItemData({ ...item, ...fullSpell });
          }
        } catch (err) {
          console.warn('Failed to load full spell data:', err);
        }
      }
    };
    loadFullSpellData();
  }, [item, category]);

  useEffect(() => {
    if (item && category) {
      loadImage();
    }
  }, [item, category]);

  const loadImage = async () => {
    try {
      setImageLoading(true);
      setImageExists(false);
      const path = await getCompendiumImageWithFallback(item, category);
      if (path) {
        setImagePath(path);
        setImageExists(true);
      } else {
        setImagePath(null);
        setImageExists(false);
      }
    } catch (error) {
      console.warn('Failed to load compendium image:', error);
      setImagePath(null);
      setImageExists(false);
    } finally {
      setImageLoading(false);
    }
  };

  if (!item) return null;

  // Manual dragging handlers
  const handleMouseDown = (e) => {
    // Bring window to front on any click using global maxWindowZIndex
    const newZIndex = state.maxWindowZIndex + 1;

    setZIndex(newZIndex);
    dispatch({ type: 'UPDATE_MAX_WINDOW_ZINDEX', payload: newZIndex });

    // Only drag from header
    if (!e.target.classList.contains('compendium-window-header') &&
      !e.target.closest('.compendium-window-title-area')) {
      return;
    }

    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
    e.preventDefault(); // Prevent text selection
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;

    let newX = e.clientX - dragOffset.x;
    const newY = e.clientY - dragOffset.y;

    // Prevent collision with right sidebar (400px wide)
    const maxX = window.innerWidth - 400 - (isMaximized ? 1000 : 600);
    newX = Math.min(newX, maxX);
    newX = Math.max(0, newX);

    setPosition({ x: newX, y: newY });
    e.preventDefault();
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch dragging handlers
  const handleTouchStart = (e) => {
    // Bring window to front on any touch using global maxWindowZIndex
    const newZIndex = state.maxWindowZIndex + 1;

    setZIndex(newZIndex);
    dispatch({ type: 'UPDATE_MAX_WINDOW_ZINDEX', payload: newZIndex });

    // Only drag from header
    const touchTarget = document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY);
    if (!touchTarget?.classList?.contains('compendium-window-header') &&
      !touchTarget?.closest?.('.compendium-window-title-area')) {
      return;
    }

    setIsDragging(true);
    setDragOffset({
      x: e.touches[0].clientX - position.x,
      y: e.touches[0].clientY - position.y
    });
    e.preventDefault(); // Prevent scrolling
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;

    let newX = e.touches[0].clientX - dragOffset.x;
    const newY = e.touches[0].clientY - dragOffset.y;

    // Prevent collision with right sidebar (400px wide)
    const maxX = window.innerWidth - 400 - (isMaximized ? 1000 : 600);
    newX = Math.min(newX, maxX);
    newX = Math.max(0, newX);

    setPosition({ x: newX, y: newY });
    e.preventDefault();
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Add/remove global mouse and touch listeners for dragging
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleTouchEnd);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleTouchEnd);
      };
    }
  }, [isDragging, dragOffset, position]);

  // Window control handlers
  const handleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  const handleMaximize = () => {
    setIsMaximized(!isMaximized);
  };

  const handlePin = () => {
    const newPinState = !isPinned;
    setIsPinned(newPinState);
    if (onPinWindow) {
      onPinWindow(newPinState);
    }
  };

  // Handle close - save position for this corner before closing
  const handleClose = () => {
    if (hudCorner && position) {
      savePosition(hudCorner, position);
    }
    onClose();
  };

  const capitalizeFirstLetter = (string) => {
    if (!string) return '';
    return string.charAt(0).toUpperCase() + string.slice(1);
  };

  // Use fullItemData (which may have loaded full spell data) or fall back to item
  const displayItem = fullItemData || item;

  const renderContent = () => {
    switch (category) {
      case 'spells':
        return renderSpellContent();
      case 'classes':
        return renderClassContent();
      case 'races':
        return renderRaceContent();
      case 'items':
        return renderItemContent();
      case 'backgrounds':
        return renderBackgroundContent();
      case 'feats':
        return renderFeatContent();
      default:
        return <div>Unknown category: {category}</div>;
    }
  };

  const renderSpellContent = () => {
    const levelText = displayItem.level === 0 ? 'Cantrip' : `Level ${displayItem.level}`;
    const schoolText = displayItem.school ? capitalizeFirstLetter(displayItem.school) : '';

    return (
      <>
        <div className="compendium-window-info">
          <div className="compendium-window-subtitle">
            {levelText} {schoolText}
          </div>
          <div className="compendium-window-meta">
            {displayItem.time && <span>⏱ {Array.isArray(displayItem.time) ? displayItem.time[0].number + ' ' + displayItem.time[0].unit : displayItem.time}</span>}
            {displayItem.range && <span>📍 {typeof displayItem.range === 'object' ? displayItem.range.distance?.amount + ' ' + displayItem.range.distance?.type : displayItem.range}</span>}
            {displayItem.components && <span>🔮 {Object.keys(displayItem.components).map(c => c.toUpperCase()).join(', ')}</span>}
          </div>
          {displayItem.duration && (
            <div className="compendium-window-meta">
              ⏳ Duration: {Array.isArray(displayItem.duration) ? (displayItem.duration[0].concentration ? 'Concentration, ' : '') + (displayItem.duration[0].duration?.amount || '') + ' ' + (displayItem.duration[0].duration?.type || displayItem.duration[0].type || '') : displayItem.duration}
            </div>
          )}
        </div>

        <div className="compendium-window-section">
          <h3>Description</h3>
          <div className="compendium-window-text">
            {displayItem.entries ? renderEntry(displayItem.entries) : <p style={{ color: 'rgba(200,200,200,0.6)', fontStyle: 'italic' }}>Loading spell description...</p>}
          </div>
        </div>

        {displayItem.entriesHigherLevel && (
          <div className="compendium-window-section">
            <h3>At Higher Levels</h3>
            <div className="compendium-window-text">
              {renderEntry(displayItem.entriesHigherLevel)}
            </div>
          </div>
        )}

        {displayItem.classes && (
          <div className="compendium-window-section">
            <h3>Classes</h3>
            <div className="compendium-window-tags">
              {displayItem.classes.fromClassList && displayItem.classes.fromClassList.map((cls, idx) => (
                <span key={idx} className="compendium-tag">{cls.name}</span>
              ))}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderClassContent = () => {
    return (
      <>
        <div className="compendium-window-info">
          {item.hd && <div className="compendium-window-subtitle">Hit Die: d{item.hd.faces}</div>}
          {item.source && <div className="compendium-window-meta">Source: {item.source}</div>}
        </div>

        {item.proficiency && (
          <div className="compendium-window-section">
            <h3>Proficiencies</h3>
            <div className="compendium-window-text">
              {item.proficiency.armor && (
                <div>
                  <strong>Armor:</strong> {item.proficiency.armor.map(code => expandArmorTypeCode(code).display).join(', ')}
                </div>
              )}
              {item.proficiency.weapons && <div><strong>Weapons:</strong> {item.proficiency.weapons.join(', ')}</div>}
              {item.proficiency.tools && <div><strong>Tools:</strong> {item.proficiency.tools.join(', ')}</div>}
              {item.proficiency.savingThrows && <div><strong>Saving Throws:</strong> {item.proficiency.savingThrows.join(', ')}</div>}
            </div>
          </div>
        )}

        {item.startingProficiencies && (
          <div className="compendium-window-section">
            <h3>Starting Proficiencies</h3>
            <div className="compendium-window-text">
              {renderEntry(item.startingProficiencies)}
            </div>
          </div>
        )}

        {item.classFeatures && (
          <div className="compendium-window-section">
            <h3>Class Features</h3>
            <div className="compendium-window-text">
              {item.classFeatures.map((feature, idx) => (
                <div key={idx} className="feature-entry">
                  {typeof feature === 'string' ? feature : feature.name}
                </div>
              ))}
            </div>
          </div>
        )}

        {item.fluff && item.fluff.entries && (
          <div className="compendium-window-section">
            <h3>Description</h3>
            <div className="compendium-window-text">
              {renderEntry(item.fluff.entries)}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderRaceContent = () => {
    return (
      <>
        <div className="compendium-window-info">
          {item.size && <div className="compendium-window-subtitle">Size: {Array.isArray(item.size) ? item.size.join(', ') : item.size}</div>}
          {item.speed && (
            <div className="compendium-window-meta">
              Speed: {typeof item.speed === 'object' ? formatSpeedObject(item.speed).display : `${item.speed} ft.`}
            </div>
          )}
        </div>

        {item.ability && (
          <div className="compendium-window-section">
            <h3>Ability Score Increase</h3>
            <div className="compendium-window-text">
              {renderEntry(item.ability)}
            </div>
          </div>
        )}

        {item.entries && (
          <div className="compendium-window-section">
            <h3>Traits</h3>
            <div className="compendium-window-text">
              {renderEntry(item.entries)}
            </div>
          </div>
        )}

        {item.age && (
          <div className="compendium-window-section">
            <h3>Age</h3>
            <div className="compendium-window-text">
              {renderEntry(item.age)}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderItemContent = () => {
    const properties = parseProperties(item);
    const mastery = parseMastery(item);

    // Helper to format damage type code
    const formatDamageType = (code) => {
      return DAMAGE_TYPES[code] || code;
    };

    // Helper to format item type - uses centralized ITEM_TYPES mapping
    const formatItemType = (type) => {
      if (!type) return 'Unknown';

      // Extract just the type code part (before the |) if it contains source reference
      const typeCode = type.includes('|') ? type.split('|')[0] : type;
      return ITEM_TYPES[typeCode] || typeCode || 'Unknown';
    };

    // Check if it's a weapon (has damage dice)
    const isWeapon = item.dmg1 || item.weapon || (item.weaponData && item.weaponData.damage);

    // Check if it's armor (has AC and armor flag)
    const isArmor = (item.armor && item.ac !== undefined) || (item.armorData && item.armorData.ac !== undefined);

    // Check if it's a shield
    const isShield = (item.type === 'S' && item.ac !== undefined) || (item.armorData && item.armorData.armorType === 'shield');

    // Prioritize edited data
    const weaponData = item.weaponData || {};
    const armorData = item.armorData || {};

    return (
      <>
        <div className="compendium-window-info">
          {item.rarity && item.rarity !== 'none' && (
            <div className="compendium-window-subtitle">Rarity: {capitalizeFirstLetter(item.rarity)}</div>
          )}
          {item.type && <div className="compendium-window-meta">Type: {formatItemType(item.type)}</div>}
          {(item.weaponCategory || weaponData.weaponType) && (
            <div className="compendium-window-meta">
              Category: {capitalizeFirstLetter(weaponData.weaponType || item.weaponCategory)} Weapon
            </div>
          )}
          {item.weight && <div className="compendium-window-meta">Weight: {item.weight} lb.</div>}
          {item.value !== undefined && item.value > 0 && (
            <div className="compendium-window-meta">
              Value: {item.value >= 100 ? `${item.value / 100} gp` : item.value >= 10 ? `${item.value / 10} sp` : `${item.value} cp`}
            </div>
          )}
        </div>

        {/* Weapon Stats */}
        {isWeapon && (
          <div className="compendium-window-section">
            <h3>Weapon Stats</h3>
            <div className="compendium-window-text">
              {(weaponData.damage || item.dmg1) && (
                <div><strong>Damage:</strong> {weaponData.damage || item.dmg1} {(weaponData.damageType || item.dmgType) && formatDamageType(weaponData.damageType || item.dmgType)}</div>
              )}
              {item.dmg2 && (
                <div><strong>Versatile:</strong> {item.dmg2} {item.dmgType && formatDamageType(item.dmgType)}</div>
              )}
              {(weaponData.range || item.range) && (
                <div><strong>Range:</strong> {weaponData.range || item.range} ft.</div>
              )}
              {item.ammoType && (
                <div><strong>Ammunition:</strong> {item.ammoType.split('|')[0]}</div>
              )}
              {weaponData.attackBonus !== undefined && weaponData.attackBonus !== 0 && (
                <div><strong>Attack Bonus:</strong> +{weaponData.attackBonus}</div>
              )}
            </div>
          </div>
        )}

        {/* Armor Stats */}
        {isArmor && (
          <div className="compendium-window-section">
            <h3>Armor Stats</h3>
            <div className="compendium-window-text">
              <div>
                <strong>Armor Class:</strong> {armorData.ac !== undefined ? armorData.ac : item.ac}
                {(() => {
                  // Extract type code from source reference if needed
                  const typeCode = (armorData.armorType) || (item.type && item.type.includes('|') ? item.type.split('|')[0] : item.type);
                  if (typeCode === 'LA' || typeCode === 'light') return ' + Dex modifier';
                  if (typeCode === 'MA' || typeCode === 'medium') return ' + Dex modifier (max 2)';
                  return ''; // Heavy armor has no Dex bonus
                })()}
              </div>
              {(armorData.strength || item.strength) && (
                <div><strong>Strength Required:</strong> {armorData.strength || item.strength}</div>
              )}
              {(armorData.stealthDisadvantage || item.stealth) && (
                <div><strong>Stealth:</strong> Disadvantage</div>
              )}
            </div>
          </div>
        )}

        {/* Shield Stats */}
        {isShield && !isArmor && (
          <div className="compendium-window-section">
            <h3>Shield Stats</h3>
            <div className="compendium-window-text">
              <div><strong>Armor Class:</strong> +{armorData.ac !== undefined ? armorData.ac : item.ac}</div>
            </div>
          </div>
        )}

        {(item.description || item.entries) && (
          <div className="compendium-window-section">
            <h3>Description</h3>
            <div className="compendium-window-text">
              {item.description ? item.description : renderEntry(item.entries)}
            </div>
          </div>
        )}

        {properties.length > 0 && (
          <div className="compendium-window-section">
            <h3>Weapon Properties</h3>
            <div className="compendium-window-text">
              {properties.map((prop, idx) => (
                <div key={idx} style={{ marginBottom: '8px' }}>
                  <strong>{prop.name}.</strong> {prop.description}
                </div>
              ))}
            </div>
          </div>
        )}

        {mastery.length > 0 && (
          <div className="compendium-window-section">
            <h3>Weapon Mastery</h3>
            <div className="compendium-window-text">
              {mastery.map((m, idx) => (
                <div key={idx} style={{ marginBottom: '8px' }}>
                  <strong>Mastery: {m.name}.</strong> {m.description}
                </div>
              ))}
            </div>
          </div>
        )}

        {item.bonusWeapon && (
          <div className="compendium-window-section">
            <h3>Weapon Bonus</h3>
            <div className="compendium-window-text">+{item.bonusWeapon}</div>
          </div>
        )}

        {item.bonusAc && (
          <div className="compendium-window-section">
            <h3>Armor Bonus</h3>
            <div className="compendium-window-text">+{item.bonusAc} AC</div>
          </div>
        )}

        {item.fluff && item.fluff.entries && (
          <div className="compendium-window-section">
            <h3>Additional Information</h3>
            <div className="compendium-window-text">
              {renderEntry(item.fluff.entries)}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderBackgroundContent = () => {
    // Separate features from other entries
    const features = [];
    const otherEntries = [];

    if (item.entries && Array.isArray(item.entries)) {
      item.entries.forEach(entry => {
        if (entry && typeof entry === 'object' && entry.data && entry.data.isFeature) {
          features.push(entry);
        } else {
          otherEntries.push(entry);
        }
      });
    }

    return (
      <>
        {item.fluff && item.fluff.entries && (
          <div className="compendium-window-section">
            <h3>Flavor Text</h3>
            <div className="compendium-window-text">
              {renderEntry(item.fluff.entries)}
            </div>
          </div>
        )}

        {otherEntries.length > 0 && (
          <div className="compendium-window-section">
            <h3>Description</h3>
            <div className="compendium-window-text">
              {renderEntry(otherEntries)}
            </div>
          </div>
        )}

        {features.map((feature, idx) => (
          <div key={idx} className="compendium-window-section">
            <h3>{feature.name || 'Feature'}</h3>
            <div className="compendium-window-text">
              {feature.entries && renderEntry(feature.entries)}
            </div>
          </div>
        ))}

        {item.feature && (
          <div className="compendium-window-section">
            <h3>Feature</h3>
            <div className="compendium-window-text">
              {renderEntry(item.feature)}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderFeatContent = () => {
    // Format prerequisites - parse 5etools tags
    const formatPrerequisites = (prerequisites) => {
      if (!prerequisites) return null;

      const parts = [];

      if (Array.isArray(prerequisites)) {
        prerequisites.forEach(prereq => {
          if (prereq.level) {
            parts.push(`Level ${prereq.level}+`);
          }
          if (prereq.feat && Array.isArray(prereq.feat)) {
            prereq.feat.forEach(f => {
              // Format: "strike of the giants|BGG|strike of the giants (fire strike)"
              const featParts = f.split('|');
              const displayName = featParts[2] || featParts[0];
              parts.push(displayName);
            });
          }
          if (prereq.spellcastingFeature) {
            parts.push('Spellcasting or Pact Magic feature');
          }
          if (prereq.background && Array.isArray(prereq.background)) {
            prereq.background.forEach(bg => {
              if (bg.displayEntry) {
                // Parse {@background Name|Source} format
                const match = bg.displayEntry.match(/{@\w+\s+([^|}]+)(?:\|[^}]+)?}/);
                if (match) {
                  parts.push(match[1]);
                } else {
                  parts.push(bg.displayEntry);
                }
              } else if (bg.name) {
                parts.push(bg.name);
              }
            });
          }
          if (prereq.proficiency && Array.isArray(prereq.proficiency)) {
            prereq.proficiency.forEach(prof => {
              if (prof.weaponGroup) {
                parts.push(`Proficiency with ${prof.weaponGroup} weapons`);
              }
            });
          }
        });
      }

      return parts.length > 0 ? parts.join(', ') : null;
    };

    // Format ability score increases
    const formatAbilityIncrease = (ability) => {
      if (!ability) return null;

      const parts = [];
      if (Array.isArray(ability)) {
        ability.forEach(ab => {
          Object.entries(ab).forEach(([key, value]) => {
            if (key === 'choose') {
              // Handle choose syntax
              const amount = value.amount || 1;
              const from = value.from || [];
              if (from.length > 0) {
                parts.push(`Increase your ${from.map(a => a.toUpperCase()).join(', ')} by ${amount}, to a maximum of 20`);
              } else {
                parts.push(`Increase one ability score by ${amount}`);
              }
            } else if (typeof value === 'number') {
              // Direct ability increase (str: 1, etc.)
              parts.push(`${key.toUpperCase()} +${value}`);
            }
          });
        });
      } else if (typeof ability === 'object') {
        Object.entries(ability).forEach(([key, value]) => {
          if (key === 'choose') {
            const amount = value.amount || 1;
            parts.push(`Increase one ability score by ${amount}`);
          } else if (typeof value === 'number') {
            parts.push(`${key.toUpperCase()} +${value}`);
          }
        });
      }

      return parts.length > 0 ? parts.join(', ') : null;
    };

    const prerequisiteText = formatPrerequisites(item.prerequisite);
    const abilityText = formatAbilityIncrease(item.ability);

    return (
      <>
        {/* Show info section at top if there are prerequisites or ability increases */}
        {(prerequisiteText || abilityText) && (
          <div className="compendium-window-info">
            {prerequisiteText && (
              <div className="compendium-window-subtitle">
                <strong>Prerequisites:</strong> {prerequisiteText}
              </div>
            )}
            {abilityText && (
              <div className="compendium-window-meta">
                <strong>Ability Score Increase:</strong> {abilityText}
              </div>
            )}
          </div>
        )}

        {item.entries && (
          <div className="compendium-window-section">
            <h3>Description</h3>
            <div className="compendium-window-text">
              {renderEntry(item.entries)}
            </div>
          </div>
        )}
      </>
    );
  };

  // Build window classes
  const windowClasses = [
    'compendium-window',
    'fablecraft-glass-elevated',
    isMaximized ? 'maximized' : '',
    isMinimized ? 'minimized' : '',
    isPinned ? 'pinned' : '',
    compact ? 'compact' : '',
    rotated ? 'rotated' : ''
  ].filter(Boolean).join(' ');

  // Render the window at the document body level using a portal
  return ReactDOM.createPortal(
    <div
      ref={nodeRef}
      className={windowClasses}
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: isPinned ? 9999 : zIndex,
        cursor: isDragging ? 'grabbing' : 'default'
      }}
      onMouseDownCapture={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      {/* Header */}
      <div className="compendium-window-header" style={{ cursor: isDragging ? 'grabbing' : 'grab' }}>
        <div className="compendium-window-title-area">
          <h2>{item.name}</h2>
        </div>

        {/* Window Controls */}
        <div className="window-controls">
          <button className="window-btn minimize-btn" onClick={handleMinimize} title="Minimize">
            −
          </button>
          <button className="window-btn maximize-btn" onClick={handleMaximize} title={isMaximized ? 'Restore' : 'Maximize'}>
            {isMaximized ? '❐' : '□'}
          </button>
          <button className={`window-btn pin-btn ${isPinned ? 'pinned' : ''}`} onClick={handlePin} title={isPinned ? 'Unpin' : 'Pin'}>
            📌
          </button>
          <button className="window-btn close-btn" onClick={onClose} title="Close">
            ✕
          </button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div className="compendium-window-content fablecraft-scrollbar">
          {/* Image Header (if available) - hide for items and feats if no image */}
          {imagePath && !imageLoading && imageExists && (
            <div className="compendium-window-image-container">
              <img
                src={imagePath}
                alt={item.name}
                className="compendium-window-image"
                onLoad={(e) => {
                  e.target.style.display = 'block';
                  setImageExists(true);
                }}
                onError={(e) => {
                  e.target.style.display = 'none';
                  setImageExists(false);
                }}
              />
            </div>
          )}

          {renderContent()}

          {/* Footer */}
          {item.source && (
            <div className="compendium-window-footer">
              <div className="compendium-window-source">
                Source: {item.source}
                {item.page && ` • Page ${item.page}`}
              </div>
            </div>
          )}
        </div>
      )}
    </div>,
    document.body
  );
};

export default CompendiumItemWindow;
