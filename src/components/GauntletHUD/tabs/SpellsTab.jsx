/**
 * SpellsTab.jsx
 * Spells tab component for GauntletPlayerHUD
 * Includes spell list, spell info popups, and equipment tab
 */

import React, { useState, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../../context/GameContext';
import { getSpellIcon } from '../../../config/spellIconMapping';
import { canCastSpell } from '../../../utils/characterActions';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import ItemDescriptionPopup from '../components/ItemDescriptionPopup';
import { EQUIPMENT_SLOTS, getSchoolIcon, getCantripDamageScaling } from '../hudConstants';

// Spell Info Popup Component - Opens as a floating popup, not dimming the HUD
// Uses portal to render outside HUD for proper positioning
const SpellInfoPopup = ({ spell, character, corner, isRotated, anchorRef, onClose, onCast }) => {
  const [selectedSlotLevel, setSelectedSlotLevel] = useState(spell.level || 1);
  const spellcasting = character?.spellcasting || {};
  const slots = spellcasting.spellSlots || {};

  const getSlotInfo = (level) => {
    const slot = slots[level];
    if (!slot || typeof slot !== 'object') return { total: 0, used: 0, remaining: 0 };
    const total = slot.max || slot.total || 0;
    const remaining = slot.current || slot.remaining || 0;
    const used = total - remaining;
    return { total, used, remaining };
  };
  
  // Determine popup position based on HUD corner
  const isLeftHud = corner === 'bottomLeft' || corner === 'topLeft';
  
  // Get available slots at each level
  const availableSlots = useMemo(() => {
    const result = {};
    for (let level = spell.level || 1; level <= 9; level++) {
      const info = getSlotInfo(level);
      if (info.total > 0) {
        result[level] = info;
      }
    }
    return result;
  }, [slots, spell.level]);
  
  // Check if it's a cantrip
  const isCantrip = (spell.level || 0) === 0;
  const characterLevel = character?.level || 1;
  const cantripScaling = getCantripDamageScaling(characterLevel);
  
  // Get spell icon
  const iconPath = getSpellIcon(spell);
  
  // Format spell duration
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
  
  // Format spell range
  const formatRange = () => {
    const range = spell.range;
    if (!range) return 'Touch';
    if (range.distance?.type === 'self') return 'Self';
    if (range.distance?.amount) {
      return `${range.distance.amount} ${range.distance.type || 'feet'}`;
    }
    return range.type || 'Touch';
  };
  
  // Format components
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
  
  // Handle cast
  const handleCast = () => {
    onCast(spell, isCantrip ? 0 : selectedSlotLevel);
    onClose();
  };
  
  // Check if can cast
  const scriptoriumUses = spell._scriptoriumUsesRemaining || 0;
  const hasScriptoriumCast = spell._castFromScriptorium === true && scriptoriumUses > 0;
  const canCast = isCantrip || (spell._castFromScriptorium === true
    ? hasScriptoriumCast
    : getSlotInfo(selectedSlotLevel).remaining > 0);

  const hudRect = anchorRef?.current?.getBoundingClientRect();
  const popupStyle = hudRect ? {
    width: `${hudRect.width}px`,
    maxWidth: `${hudRect.width}px`,
    maxHeight: `${hudRect.height}px`,
    ...(isLeftHud
      ? { left: `${hudRect.right + 10}px`, right: 'auto' }
      : { right: `${window.innerWidth - hudRect.left + 10}px`, left: 'auto' }),
    ...(corner === 'topLeft' || corner === 'topRight'
      ? { top: `${hudRect.top}px`, bottom: 'auto' }
      : { bottom: `${window.innerHeight - hudRect.bottom}px`, top: 'auto' })
  } : undefined;
  
  const positionClasses = [
    'spell-info-popup', corner,
    isRotated ? 'rotated' : '',
    isLeftHud ? 'position-right' : 'position-left'
  ].filter(Boolean).join(' ');
  
  // Use portal to render outside the HUD's overflow container
  // The backdrop is pointer-transparent so every HUD remains independently usable.
  return createPortal(
    <div className="spell-info-backdrop">
      <div 
        className={positionClasses}
        style={popupStyle}
      >
        {/* Header */}
        <div className="spell-info-header">
          <div className="spell-info-title">
            <img 
              src={iconPath} 
              alt={spell.name}
              className="spell-info-icon"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
            <span className="spell-info-icon-fallback" style={{display: 'none'}}>
              {getSchoolIcon(spell.school)}
            </span>
            <span className="spell-info-name">{spell.name}</span>
          </div>
          <button className="spell-info-close" onClick={onClose}>✕</button>
        </div>
        
        {/* Spell Details */}
        <div className="spell-info-content">
          <div className="spell-info-row">
            <span className="spell-info-label">Level:</span>
            <span className="spell-info-value">
              {isCantrip ? 'Cantrip' : `${spell.level}${spell.level === 1 ? 'st' : spell.level === 2 ? 'nd' : spell.level === 3 ? 'rd' : 'th'} Level`}
            </span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">School:</span>
            <span className="spell-info-value">{spell.school}</span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">Casting Time:</span>
            <span className="spell-info-value">
              {spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}
            </span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">Range:</span>
            <span className="spell-info-value">{formatRange()}</span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">Components:</span>
            <span className="spell-info-value">{formatComponents()}</span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">Duration:</span>
            <span className="spell-info-value">{formatDuration()}</span>
          </div>
          
          {/* Tags */}
          <div className="spell-info-tags">
            {spell.concentration && (
              <span className="spell-info-tag concentration">🎯 Concentration</span>
            )}
            {spell.ritual && (
              <span className="spell-info-tag ritual">📖 Ritual</span>
            )}
            {isCantrip && (
              <span className="spell-info-tag cantrip-scaling">
                ⚡ Scales: {cantripScaling.label} at level {characterLevel}
              </span>
            )}
          </div>
          
          {/* Description */}
          <div className="spell-info-description">
            {spell.entries?.map((entry, i) => (
              <p key={i}>
                {typeof entry === 'string' ? entry : 
                 entry.entries?.join(' ') || 
                 JSON.stringify(entry)}
              </p>
            ))}
          </div>
          
          {/* Higher Level */}
          {spell.entriesHigherLevel && (
            <div className="spell-info-higher-level">
              <strong>At Higher Levels:</strong>
              {spell.entriesHigherLevel.map((entry, i) => (
                <p key={i}>
                  {typeof entry === 'string' ? entry :
                   entry.entries?.join(' ') || ''}
                </p>
              ))}
            </div>
          )}
        </div>
        
        {/* Slot Selection & Cast Button */}
        <div className="spell-info-actions">
          {!isCantrip && Object.keys(availableSlots).length > 0 && (
            <div className="slot-selection">
              <span className="slot-selection-label">Cast at level:</span>
              <div className="slot-buttons">
                {Object.entries(availableSlots).map(([level, data]) => (
                  <button
                    key={level}
                    className={`slot-btn ${parseInt(level) === selectedSlotLevel ? 'selected' : ''} ${data.remaining === 0 ? 'empty' : ''}`}
                    onClick={() => setSelectedSlotLevel(parseInt(level))}
                    disabled={data.remaining === 0}
                    title={`Level ${level}: ${data.remaining}/${data.total} slots remaining`}
                  >
                    {level}
                    <span className="slot-remaining">({data.remaining})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          
          <button 
            className={`cast-spell-btn ${!canCast ? 'disabled' : ''}`}
            onClick={handleCast}
            disabled={!canCast}
          >
            {isCantrip
              ? 'Cast Cantrip'
              : hasScriptoriumCast
                ? 'Cast with Scriptorium'
                : `Cast at Level ${selectedSlotLevel}`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

// Spells Tab Component
const SpellsTab = ({ character, onOpenSpellPrep, isRestPhase, corner, isRotated, hudRef }) => {
  const { dispatch } = useGame();
  const [showSpellInfo, setShowSpellInfo] = useState(null);
  const [showCompendiumPopup, setShowCompendiumPopup] = useState(null);
  
  if (!character) {
    return <div className="chat-message system">Assign a character to view spells.</div>;
  }
  
  const spellcasting = character.spellcasting;
  if (!spellcasting?.knownSpells?.length && !spellcasting?.ability) {
    return <div className="chat-message system">No spells available.</div>;
  }
  
  const slots = spellcasting.spellSlots || {};

  const getSlotInfo = (level) => {
    const slot = slots[level];
    if (!slot || typeof slot !== 'object') return { total: 0, used: 0, remaining: 0 };
    const total = slot.max || slot.total || 0;
    const remaining = slot.current || slot.remaining || 0;
    const used = total - remaining;
    return { total, used, remaining };
  };
  
  // Check if character is a prepared caster
  const characterClass = character?.characterClass || character?.class || '';
  const isPreparedCaster = ['Cleric', 'Druid', 'Paladin', 'Wizard'].some(c => 
    characterClass.toLowerCase().includes(c.toLowerCase())
  );
  
  // Get character level for cantrip scaling
  const characterLevel = character?.level || 1;
  const cantripScaling = getCantripDamageScaling(characterLevel);
  
  // Group spells by level
  const spellsByLevel = {};
  (spellcasting.knownSpells || []).forEach(spell => {
    const level = spell.level || 0;
    if (!spellsByLevel[level]) spellsByLevel[level] = [];
    spellsByLevel[level].push(spell);
  });
  
  // Handle spell cast
  const handleCastSpell = (spell, slotLevel) => {
    // Dispatch spell casting action
    dispatch({
      type: 'START_SPELL_TARGETING',
      payload: {
        spell,
        slotLevel,
        casterId: character.id,
        casterName: character.name,
        hudCorner: corner  // Pass HUD corner for popup positioning
      }
    });
    
    // Log the casting initiation
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `is casting ${spell.name}${slotLevel > 0 ? ` at level ${slotLevel}` : ''}...`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };
  
  // Quick cast without opening modal (for cantrips)
  const handleQuickCast = (spell) => {
    if ((spell.level || 0) === 0) {
      handleCastSpell(spell, 0);
    } else {
      setShowSpellInfo(spell);
    }
  };
  
  // Check if spell can be cast
  const canCastSpellCheck = (spell) => {
    const level = spell.level || 0;
    if (level === 0) return true; // Cantrips always available
    if (spell._castFromScriptorium === true) {
      return (spell._scriptoriumUsesRemaining || 0) > 0;
    }
    
    // Check if there's an available slot at this level or higher
    for (let l = level; l <= 9; l++) {
      if (getSlotInfo(l).remaining > 0) return true;
    }
    return false;
  };
  
  return (
    <div className="spells-tab-content">
      {/* Spell Preparation Header */}
      <div className="spells-tab-header">
        <span className="spells-tab-title">Spells</span>
        {isPreparedCaster && (
          <button 
            className={`prepare-spells-btn ${isRestPhase ? 'available' : 'disabled'}`}
            onClick={onOpenSpellPrep}
            disabled={!isRestPhase}
            title={isRestPhase ? "Prepare your spells" : "Can only prepare spells during rest"}
          >
            📚 {isRestPhase ? 'Prepare' : 'Prep (Rest)'}
          </button>
        )}
      </div>
      
      {/* Spell Slots */}
      {Object.keys(slots).length > 0 && (
        <div className="spell-slots-section">
          <div className="spell-slots-title">Spell Slots</div>
          <div className="spell-slots-row">
            {Object.entries(slots).map(([level]) => {
              const info = getSlotInfo(level);
              if (info.total === 0) return null;
              
              return (
                <div key={level} className="spell-slot-level">
                  <span className="spell-slot-label">{level}:</span>
                  <div className="spell-slot-dots">
                    {Array.from({ length: info.total }, (_, i) => (
                      <div 
                        key={i}
                        className={`spell-slot-dot ${i >= info.remaining ? 'used' : ''}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      {/* Spells List */}
      <div className="spells-list-section" data-tutorial-id="spells-list">
        {Object.entries(spellsByLevel)
          .sort(([a], [b]) => parseInt(a) - parseInt(b))
          .map(([level, spells]) => {
            const isCantrip = level === '0';
            
            return (
              <div key={level} className="spell-level-group">
                <div className="spell-level-header">
                  {isCantrip ? `Cantrips (${cantripScaling.label})` : `Level ${level}`}
                </div>
                {spells.map((spell, i) => {
                  const iconPath = getSpellIcon(spell);
                  const canCast = canCastSpellCheck(spell);
                  
                  return (
                    <div 
                      key={spell.id || i} 
                      className={`spell-row ${!canCast ? 'no-slots' : ''}`}
                    >
                      <div className="spell-icon-container">
                        <img 
                          src={iconPath}
                          alt={spell.name}
                          className="spell-icon-img"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) {
                              e.target.nextSibling.style.display = 'flex';
                            }
                          }}
                        />
                        <span className="spell-icon-fallback" style={{display: 'none'}}>
                          {getSchoolIcon(spell.school)}
                        </span>
                      </div>
                      <div className="spell-details">
                        <div className="spell-name">
                          {spell.name}
                          {spell.concentration && <span className="spell-conc-indicator">🎯</span>}
                          {spell.ritual && <span className="spell-ritual-indicator">📖</span>}
                        </div>
                        <div className="spell-meta">
                          {spell.school} • {spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}
                          {spell._castFromScriptorium === true && ` • Scriptorium ${spell._scriptoriumUsesRemaining || 0}/1`}
                        </div>
                      </div>
                      <div className="spell-actions">
                        <button 
                          className={`spell-action-btn cast ${!canCast ? 'disabled' : ''}`}
                          onClick={() => handleQuickCast(spell)}
                          disabled={!canCast}
                          title={canCast ? (isCantrip ? 'Cast cantrip' : 'Select slot and cast') : 'No spell slots available'}
                        >
                          Cast
                        </button>
                        <button 
                          className="spell-action-btn info"
                          onClick={() => setShowCompendiumPopup(spell)}
                          title="Open spell compendium"
                        >
                          ℹ️
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
      </div>
      
      {/* Spell Info Popup - Opens as floating popup outside HUD */}
      {showSpellInfo && (
        <SpellInfoPopup
          spell={showSpellInfo}
          character={character}
          corner={corner}
          isRotated={isRotated}
          anchorRef={hudRef}
          onClose={() => setShowSpellInfo(null)}
          onCast={handleCastSpell}
        />
      )}
      
      {/* Spell Compendium Window - Uses existing compendium component */}
      {showCompendiumPopup && (
        <CompendiumItemWindow
          item={showCompendiumPopup}
          category="spells"
          onClose={() => setShowCompendiumPopup(null)}
          compact={true}
          hudCorner={corner}
          rotated={isRotated}
          anchorRef={hudRef}
          matchAnchorSize={true}
        />
      )}
    </div>
  );
};

// Equipment Tab Component
export const EquipmentTab = ({ character, onOpenManagement, crowdFavor = 0, crowdFavorState = null, nextFightHeatBonuses = [], gauntletMode = false, secretGoal = null, corner = 'bottomLeft', isRotated = false }) => {
  const [showItemDescription, setShowItemDescription] = useState(null);
  const [showHeatDetails, setShowHeatDetails] = useState(false);
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);
  
  // Long-press handlers for equipment icons
  const handleEquipmentTouchStart = (item, e) => {
    if (!item) return;
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setShowItemDescription(item);
    }, 500);
  };
  
  const handleEquipmentTouchEnd = (e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (isLongPressRef.current) {
      e.preventDefault();
    }
    isLongPressRef.current = false;
  };
  
  const handleEquipmentMouseDown = (item, e) => {
    if (!item) return;
    e.preventDefault();
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setShowItemDescription(item);
    }, 500);
  };
  
  const handleEquipmentMouseUp = (e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    isLongPressRef.current = false;
  };
  
  const handleEquipmentMouseLeave = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };
  
  if (!character) {
    return <div className="chat-message system">Assign a character to view equipment.</div>;
  }
  
  const equipped = character.equipment || character.inventory?.equipped || {};
  const startingHeat = crowdFavorState?.starting ?? crowdFavor;
  const startingModifiers = crowdFavorState?.startingBreakdown?.modifiers || [];
  const lastHeatChange = [...(crowdFavorState?.history || [])]
    .reverse()
    .find(entry => entry.source !== 'initialization' && Number(entry.change) !== 0);
  
  return (
    <div className="equipment-tab-content">
      {gauntletMode && secretGoal && (
        <div className="secret-goal-widget">
          <div className="secret-goal-title">🎯 Secret Goal</div>
          <div className="secret-goal-text">{secretGoal.text}</div>
          <div className={`secret-goal-status ${secretGoal.completed ? 'completed' : ''}`}>
            {secretGoal.completed ? '✓ Completed!' : 'In Progress'}
          </div>
        </div>
      )}

      {/* Compact Crowd Favor Widget - Gauntlet Mode Only */}
      {gauntletMode && (
        <>
          <button
            type="button"
            className={`crowd-favor-compact heat-details-toggle ${showHeatDetails ? 'expanded' : ''}`}
            onClick={() => setShowHeatDetails(value => !value)}
            aria-expanded={showHeatDetails}
            title="Show Heat details"
          >
            <span className="crowd-favor-icon">🏟️</span>
            <div className="crowd-favor-bar-compact">
              <div
                className="crowd-favor-fill-compact"
                style={{ width: `${Math.min(100, crowdFavor)}%` }}
              />
            </div>
            <span className="crowd-favor-value-compact">{crowdFavor}</span>
            <span className="heat-details-chevron" aria-hidden="true">▾</span>
          </button>

          {showHeatDetails && (
            <div className="heat-details-panel">
              <div className="heat-details-heading">
                <span>Starting Heat</span>
                <strong>{startingHeat}</strong>
              </div>
              <div className="heat-modifier-list">
                {startingModifiers.map((modifier, index) => (
                  <div className="heat-modifier-row" key={`${modifier.label}-${index}`}>
                    <span>{modifier.label}</span>
                    <strong className={modifier.amount >= 0 ? 'gain' : 'loss'}>
                      {modifier.amount >= 0 ? '+' : ''}{modifier.amount}
                    </strong>
                  </div>
                ))}
              </div>
              {nextFightHeatBonuses.length > 0 && (
                <div className="heat-upcoming-bonuses">
                  <span className="heat-upcoming-heading">Next fight</span>
                  {nextFightHeatBonuses.map((bonus, index) => (
                    <div className="heat-modifier-row" key={`${bonus.id || bonus.label}-${index}`}>
                      <span>{bonus.label} (one fight)</span>
                      <strong className={bonus.amount >= 0 ? 'gain' : 'loss'}>
                        {bonus.amount >= 0 ? '+' : ''}{bonus.amount}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
              <div className={`heat-last-change ${lastHeatChange?.change > 0 ? 'gain' : lastHeatChange?.change < 0 ? 'loss' : ''}`}>
                <span className="heat-last-change-label">Latest change</span>
                {lastHeatChange ? (
                  <span>
                    <strong>{lastHeatChange.change > 0 ? '+' : ''}{lastHeatChange.change}</strong>
                    {' — '}{lastHeatChange.reason}
                  </span>
                ) : (
                  <span>No gains or losses yet.</span>
                )}
              </div>
            </div>
          )}
        </>
      )}
      
      {/* Manage Equipment Button */}
      <div className="equipment-tab-header">
        <span className="equipment-tab-title">Equipped Items</span>
        <button 
          className="manage-equipment-btn"
          onClick={onOpenManagement}
          title="Open full equipment management"
        >
          ⚙️ Manage
        </button>
      </div>
      
      <div className="equipment-grid" data-tutorial-id="equipment-grid">
        {EQUIPMENT_SLOTS.map(({ key, label, icon }) => {
          const item = equipped[key];
          const isEmpty = !item;
          
          return (
            <div 
              key={key}
              className={`equipment-slot ${isEmpty ? 'empty' : ''} ${key === 'body' ? 'full-width' : ''}`}
            >
              <div className="equipment-slot-label">{label}</div>
              <div 
                className={`equipment-slot-content ${item ? 'long-press-target' : ''}`}
                onMouseDown={(e) => handleEquipmentMouseDown(item, e)}
                onMouseUp={handleEquipmentMouseUp}
                onMouseLeave={handleEquipmentMouseLeave}
                onTouchStart={(e) => handleEquipmentTouchStart(item, e)}
                onTouchEnd={handleEquipmentTouchEnd}
                title={item ? "Hold for item details" : ""}
              >
                <div className="equipment-slot-icon">{item?.icon || icon}</div>
                {item ? (
                  <span className="equipment-slot-name">{item.name}</span>
                ) : (
                  <span className="equipment-slot-empty">Empty</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Item Description Popup (long-press) */}
      {showItemDescription && (
        <ItemDescriptionPopup
          item={showItemDescription}
          corner={corner}
          isRotated={isRotated}
          onClose={() => setShowItemDescription(null)}
        />
      )}
    </div>
  );
};

export default SpellsTab;
