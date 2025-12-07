import React, { useState, useEffect } from 'react';
import { renderEntry } from '../../utils/5etoolsRenderer';
import { getCompendiumImageWithFallback } from '../../utils/compendiumImageLoader';
import { expandArmorTypeCode, formatSpeedObject, ITEM_TYPES, DAMAGE_TYPES } from '../../utils/5etoolsTransformers';
import { parseProperties, parseMastery } from '../../utils/weaponProperties';
import './CompendiumItemModal.css';

/**
 * CompendiumItemModal
 * Modal for displaying detailed information about compendium items
 * Supports: items, spells, classes, races, backgrounds, feats
 */
const CompendiumItemModal = ({ item, category, onClose }) => {
  const [imagePath, setImagePath] = useState(null);
  const [imageLoading, setImageLoading] = useState(true);

  useEffect(() => {
    if (item && category) {
      loadImage();
    }
  }, [item, category]);

  const loadImage = async () => {
    try {
      setImageLoading(true);
      const path = await getCompendiumImageWithFallback(item, category);
      setImagePath(path);
    } catch (error) {
      console.warn('Failed to load compendium image:', error);
      setImagePath(null);
    } finally {
      setImageLoading(false);
    }
  };

  if (!item) return null;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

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
    const levelText = item.level === 0 ? 'Cantrip' : `Level ${item.level}`;
    const schoolText = item.school ? capitalizeFirstLetter(item.school) : '';
    
    return (
      <>
        <div className="compendium-modal-header-info">
          <div className="compendium-modal-subtitle">
            {levelText} {schoolText}
          </div>
          <div className="compendium-modal-meta">
            {item.time && <span>⏱ {Array.isArray(item.time) ? item.time[0].number + ' ' + item.time[0].unit : item.time}</span>}
            {item.range && <span>📍 {typeof item.range === 'object' ? item.range.distance?.amount + ' ' + item.range.distance?.type : item.range}</span>}
            {item.components && <span>🔮 {Object.keys(item.components).map(c => c.toUpperCase()).join(', ')}</span>}
          </div>
          {item.duration && (
            <div className="compendium-modal-meta">
              ⏳ Duration: {Array.isArray(item.duration) ? (item.duration[0].concentration ? 'Concentration, ' : '') + item.duration[0].duration?.amount + ' ' + item.duration[0].duration?.type : item.duration}
            </div>
          )}
        </div>
        
        <div className="compendium-modal-section">
          <h3>Description</h3>
          <div className="compendium-modal-text">
            {item.entries && renderEntry(item.entries)}
          </div>
        </div>

        {item.entriesHigherLevel && (
          <div className="compendium-modal-section">
            <h3>At Higher Levels</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.entriesHigherLevel)}
            </div>
          </div>
        )}

        {item.classes && (
          <div className="compendium-modal-section">
            <h3>Classes</h3>
            <div className="compendium-modal-tags">
              {item.classes.fromClassList && item.classes.fromClassList.map((cls, idx) => (
                <span key={idx} className="compendium-tag">{cls.name}</span>
              ))}
            </div>
          </div>
        )}
      </>
    );
  };

  const capitalizeFirstLetter = (string) => {
    if (!string) return '';
    return string.charAt(0).toUpperCase() + string.slice(1);
  };

  const renderClassContent = () => {
    return (
      <>
        <div className="compendium-modal-header-info">
          {item.hd && <div className="compendium-modal-subtitle">Hit Die: d{item.hd.faces}</div>}
          {item.source && <div className="compendium-modal-meta">Source: {item.source}</div>}
        </div>

        {item.proficiency && (
          <div className="compendium-modal-section">
            <h3>Proficiencies</h3>
            <div className="compendium-modal-text">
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
          <div className="compendium-modal-section">
            <h3>Starting Proficiencies</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.startingProficiencies)}
            </div>
          </div>
        )}

        {item.classFeatures && (
          <div className="compendium-modal-section">
            <h3>Class Features</h3>
            <div className="compendium-modal-text">
              {item.classFeatures.map((feature, idx) => (
                <div key={idx} className="feature-entry">
                  {typeof feature === 'string' ? feature : feature.name}
                </div>
              ))}
            </div>
          </div>
        )}

        {item.fluff && item.fluff.entries && (
          <div className="compendium-modal-section">
            <h3>Description</h3>
            <div className="compendium-modal-text">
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
        <div className="compendium-modal-header-info">
          {item.size && <div className="compendium-modal-subtitle">Size: {Array.isArray(item.size) ? item.size.join(', ') : item.size}</div>}
          {item.speed && (
            <div className="compendium-modal-meta">
              Speed: {typeof item.speed === 'object' ? formatSpeedObject(item.speed).display : `${item.speed} ft.`}
            </div>
          )}
        </div>

        {item.ability && (
          <div className="compendium-modal-section">
            <h3>Ability Score Increase</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.ability)}
            </div>
          </div>
        )}

        {item.entries && (
          <div className="compendium-modal-section">
            <h3>Traits</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.entries)}
            </div>
          </div>
        )}

        {item.age && (
          <div className="compendium-modal-section">
            <h3>Age</h3>
            <div className="compendium-modal-text">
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
    
    // Helper to format item type - uses centralized ITEM_TYPES mapping
  const formatItemType = (type) => {
    if (!type) return 'Unknown';
    
    // Extract just the type code part (before the |) if it contains source reference
    const typeCode = type.includes('|') ? type.split('|')[0] : type;
    return ITEM_TYPES[typeCode] || typeCode || 'Unknown';
  };
    
    // Helper to format damage type code
    const formatDamageType = (code) => {
      return DAMAGE_TYPES[code] || code;
    };
    
    // Check if it's a weapon (has damage dice)
    const isWeapon = item.dmg1 || item.weapon;
    
    // Check if it's armor (has AC and armor flag)
    const isArmor = item.armor && item.ac !== undefined;
    
    // Check if it's a shield
    const isShield = item.type === 'S' && item.ac !== undefined;
    
    return (
      <>
        <div className="compendium-modal-header-info">
          {item.rarity && item.rarity !== 'none' && (
            <div className="compendium-modal-subtitle">Rarity: {capitalizeFirstLetter(item.rarity)}</div>
          )}
          {item.type && <div className="compendium-modal-meta">Type: {formatItemType(item.type)}</div>}
          {item.weaponCategory && (
            <div className="compendium-modal-meta">
              Category: {capitalizeFirstLetter(item.weaponCategory)} Weapon
            </div>
          )}
          {item.weight && <div className="compendium-modal-meta">Weight: {item.weight} lb.</div>}
          {item.value !== undefined && item.value > 0 && (
            <div className="compendium-modal-meta">
              Value: {item.value >= 100 ? `${item.value / 100} gp` : item.value >= 10 ? `${item.value / 10} sp` : `${item.value} cp`}
            </div>
          )}
        </div>

        {/* Weapon Stats */}
        {isWeapon && (
          <div className="compendium-modal-section">
            <h3>Weapon Stats</h3>
            <div className="compendium-modal-text">
              {item.dmg1 && (
                <div><strong>Damage:</strong> {item.dmg1} {item.dmgType && formatDamageType(item.dmgType)}</div>
              )}
              {item.dmg2 && (
                <div><strong>Versatile:</strong> {item.dmg2} {item.dmgType && formatDamageType(item.dmgType)}</div>
              )}
              {item.range && (
                <div><strong>Range:</strong> {item.range} ft.</div>
              )}
              {item.ammoType && (
                <div><strong>Ammunition:</strong> {item.ammoType.split('|')[0]}</div>
              )}
            </div>
          </div>
        )}

        {/* Armor Stats */}
        {isArmor && (
          <div className="compendium-modal-section">
            <h3>Armor Stats</h3>
            <div className="compendium-modal-text">
              <div>
                <strong>Armor Class:</strong> {item.ac}
                {(() => {
                  // Extract type code from source reference if needed
                  const typeCode = item.type && item.type.includes('|') ? item.type.split('|')[0] : item.type;
                  if (typeCode === 'LA') return ' + Dex modifier';
                  if (typeCode === 'MA') return ' + Dex modifier (max 2)';
                  return ''; // Heavy armor has no Dex bonus
                })()}
              </div>
              {item.strength && (
                <div><strong>Strength Required:</strong> {item.strength}</div>
              )}
              {item.stealth && (
                <div><strong>Stealth:</strong> Disadvantage</div>
              )}
            </div>
          </div>
        )}

        {/* Shield Stats */}
        {isShield && !isArmor && (
          <div className="compendium-modal-section">
            <h3>Shield Stats</h3>
            <div className="compendium-modal-text">
              <div><strong>Armor Class:</strong> +{item.ac}</div>
            </div>
          </div>
        )}

        {item.entries && (
          <div className="compendium-modal-section">
            <h3>Description</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.entries)}
            </div>
          </div>
        )}

        {properties.length > 0 && (
          <div className="compendium-modal-section">
            <h3>Weapon Properties</h3>
            <div className="compendium-modal-text">
              {properties.map((prop, idx) => (
                <div key={idx} style={{ marginBottom: '8px' }}>
                  <strong>{prop.name}.</strong> {prop.description}
                </div>
              ))}
            </div>
          </div>
        )}

        {mastery.length > 0 && (
          <div className="compendium-modal-section">
            <h3>Weapon Mastery</h3>
            <div className="compendium-modal-text">
              {mastery.map((m, idx) => (
                <div key={idx} style={{ marginBottom: '8px' }}>
                  <strong>Mastery: {m.name}.</strong> {m.description}
                </div>
              ))}
            </div>
          </div>
        )}

        {item.bonusWeapon && (
          <div className="compendium-modal-section">
            <h3>Weapon Bonus</h3>
            <div className="compendium-modal-text">+{item.bonusWeapon}</div>
          </div>
        )}

        {item.fluff && item.fluff.entries && (
          <div className="compendium-modal-section">
            <h3>Additional Information</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.fluff.entries)}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderBackgroundContent = () => {
    return (
      <>
        {item.skillProficiencies && (
          <div className="compendium-modal-section">
            <h3>Skill Proficiencies</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.skillProficiencies)}
            </div>
          </div>
        )}

        {item.toolProficiencies && (
          <div className="compendium-modal-section">
            <h3>Tool Proficiencies</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.toolProficiencies)}
            </div>
          </div>
        )}

        {item.entries && (
          <div className="compendium-modal-section">
            <h3>Description</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.entries)}
            </div>
          </div>
        )}

        {item.feature && (
          <div className="compendium-modal-section">
            <h3>Feature</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.feature)}
            </div>
          </div>
        )}
      </>
    );
  };

  const renderFeatContent = () => {
    return (
      <>
        {item.prerequisite && (
          <div className="compendium-modal-section">
            <h3>Prerequisites</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.prerequisite)}
            </div>
          </div>
        )}

        {item.entries && (
          <div className="compendium-modal-section">
            <h3>Description</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.entries)}
            </div>
          </div>
        )}

        {item.ability && (
          <div className="compendium-modal-section">
            <h3>Ability Score Improvement</h3>
            <div className="compendium-modal-text">
              {renderEntry(item.ability)}
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <div className="compendium-modal-overlay" onClick={handleOverlayClick}>
      <div className="compendium-modal">
        <div className="compendium-modal-header">
          <div className="compendium-modal-header-content">
            <h2>{item.name}</h2>
            <button className="compendium-modal-close" onClick={onClose}>
              ✕
            </button>
          </div>
          
          {imagePath && !imageLoading && (
            <div className="compendium-modal-image-container">
              <img 
                src={imagePath} 
                alt={item.name} 
                className="compendium-modal-image"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}
        </div>

        <div className="compendium-modal-body">
          {renderContent()}
        </div>

        {item.source && (
          <div className="compendium-modal-footer">
            <div className="compendium-modal-source">
              Source: {item.source}
              {item.page && ` • Page ${item.page}`}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CompendiumItemModal;
