import React, { useState, useEffect } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useDice } from '../../../../hooks/useDice';
import { getMagicSchoolImage, getSpellImage } from '../../../../utils/compendiumImageLoader';
import { SpellCastingSystem } from '../../../../systems/SpellCastingSystem';
import '../../PCSheet.css';

/**
 * SpellCard - Individual spell display component
 * 
 * Features:
 * - Spell name, school, level
 * - Casting time, range, components, duration
 * - Prepare/unprepare checkbox (for preparation classes)
 * - Cast button with spell slot level selection (upcasting)
 * - Concentration indicator
 * - Ritual tag
 * - Remove spell button (edit mode)
 * - Add to favorites button
 */
const SpellCard = ({ spell, character, isPreparationClass, onSpellClick }) => {
  const { state, dispatch } = useGame();
  const { roll } = useDice();
  const [showUpcastOptions, setShowUpcastOptions] = useState(false);
  const [spellImage, setSpellImage] = useState(null);

  // Check if spell is prepared
  const preparedSpells = character.spellcasting.preparedSpells || [];
  const isPrepared = preparedSpells.includes(spell.id) || spell.level === 0; // Cantrips always prepared

  // Get spell school color/icon
  const getSchoolBadge = (school) => {
    const schools = {
      'abjuration': { label: 'Abjuration', color: '#4A90E2' },
      'conjuration': { label: 'Conjuration', color: '#F5A623' },
      'divination': { label: 'Divination', color: '#50E3C2' },
      'enchantment': { label: 'Enchantment', color: '#BD10E0' },
      'evocation': { label: 'Evocation', color: '#D0021B' },
      'illusion': { label: 'Illusion', color: '#7ED321' },
      'necromancy': { label: 'Necromancy', color: '#8B572A' },
      'transmutation': { label: 'Transmutation', color: '#417505' }
    };
    return schools[school?.toLowerCase()] || { label: 'Unknown', color: '#999' };
  };

  // Load spell image (specific > school)
  useEffect(() => {
    const loadSpellImage = async () => {
      try {
        // Try to get specific spell image first
        const specificImage = await getSpellImage(spell);
        if (specificImage) {
          setSpellImage(specificImage);
          return;
        }
        
        // Fallback to school image
        if (spell.school) {
          const schoolImg = getMagicSchoolImage(spell.school);
          setSpellImage(schoolImg);
        }
      } catch (error) {
        console.error("Failed to load spell image:", error);
        // Fallback to school image on error
        if (spell.school) {
          const schoolImg = getMagicSchoolImage(spell.school);
          setSpellImage(schoolImg);
        }
      }
    };
    
    loadSpellImage();
  }, [spell.name, spell.school, spell._compendiumSource]); // Re-run if name/school changes

  const schoolBadge = getSchoolBadge(spell.school);

  // Handle prepare/unprepare toggle
  const handlePrepareToggle = (e) => {
    e.stopPropagation();
    
    if (spell.level === 0) return; // Can't unprepare cantrips

    if (isPrepared) {
      dispatch({
        type: 'UNPREPARE_SPELL',
        payload: {
          characterId: character.id,
          spellId: spell.id
        }
      });
    } else {
      dispatch({
        type: 'PREPARE_SPELL',
        payload: {
          characterId: character.id,
          spellId: spell.id
        }
      });
    }
  };

  // Handle spell cast - triggers SpellCastingOverlay (Phase 7)
  const handleCast = (e, upcastLevel = null) => {
    e.stopPropagation();
    setShowUpcastOptions(false);

    const castLevel = upcastLevel || spell.level;

    // Check if spell is prepared (for preparation classes)
    if (isPreparationClass && !isPrepared && spell.level > 0) {
      console.warn('Cannot cast unprepared spell');
      return;
    }

    // Check if slot available (for non-cantrips)
    if (spell.level > 0) {
      const slots = character.spellcasting.spellSlots[castLevel];
      if (!slots) {
        console.warn('No spell slots available at level', castLevel);
        return;
      }
      
      // Handle different slot formats:
      // Format 1: { max: 4, current: 2 } where current = remaining
      // Format 2: { max: 4, used: 2 } where used = consumed
      // Format 3: Just a number (total slots)
      let remaining = 0;
      if (typeof slots === 'number') {
        remaining = slots; // Assume all available if just a number
      } else if (slots.remaining !== undefined) {
        remaining = slots.remaining;
      } else if (slots.current !== undefined) {
        // 'current' typically means remaining slots in D&D VTTs
        remaining = slots.current;
      } else if (slots.used !== undefined && slots.max !== undefined) {
        remaining = slots.max - slots.used;
      } else if (slots.max !== undefined) {
        remaining = slots.max; // Assume all available
      }
      
      if (remaining <= 0) {
        console.warn('No spell slots available at level', castLevel, '- remaining:', remaining);
        return;
      }
    }

    // Initiate spell cast - use direct dispatch to START_SPELL_TARGETING
    // This triggers the targeting flow in combatReducer
    try {
      dispatch({
        type: 'START_SPELL_TARGETING',
        payload: {
          casterId: character.id,
          caster: character,
          spell: spell,
          spellLevel: castLevel,
          isCantrip: spell.level === 0,
          consumeSlot: spell.level > 0,
          outOfCombat: state.combatState !== 'active' && state.combatState !== 'rolling_initiative'
        }
      });
      console.log(`[SpellCard] Started spell targeting for ${spell.name} at level ${castLevel}`);
    } catch (error) {
      console.error('Failed to initiate spell cast:', error);
    }
  };

  // Handle ritual cast
  const handleRitualCast = (e) => {
    e.stopPropagation();
    console.log(`[SpellCard] Ritual casting ${spell.name} (no slot required, +10 minutes)`);
    // Perform cast logic here if needed
  };

  // Handle remove spell
  const handleRemove = (e) => {
    e.stopPropagation();
    if (confirm(`Remove ${spell.name}?`)) {
      dispatch({
        type: 'REMOVE_SPELL',
        payload: {
          characterId: character.id,
          spellId: spell.id
        }
      });
    }
  };

  // Handle add to favorites
  const handleAddToFavorites = (e) => {
    e.stopPropagation();
    
    // Fallback icon (school badge usually) if image not loaded
    const iconToUse = spellImage || '/assets/icons/spell-scroll.png';

    dispatch({
      type: 'ADD_FAVORITE',
      payload: {
        pcId: character.id,
        favorite: {
          type: 'spell',
          name: spell.name,
          icon: iconToUse,
          data: { spellId: spell.id },
          id: `spell-${spell.id}`
        }
      }
    });
  };

  // Format components
  const formatComponents = (components) => {
    if (!components) return '';
    if (typeof components === 'string') return components;
    
    const parts = [];
    if (components.v || components.V || components.verbal) parts.push('V');
    if (components.s || components.S || components.somatic) parts.push('S');
    if (components.m || components.M || components.material) {
      const material = typeof components.m === 'string' ? ` (${components.m})` : 
                       typeof components.materials === 'string' ? ` (${components.materials})` : '';
      parts.push(`M${material}`);
    }
    return parts.join(', ');
  };

  // Can upcast if spell level < 9 and has higher level slots
  const canUpcast = spell.level > 0 && spell.level < 9;
  const upcastLevels = canUpcast 
    ? [spell.level + 1, spell.level + 2, spell.level + 3, spell.level + 4, spell.level + 5]
        .filter(level => level <= 9 && character.spellcasting.spellSlots[level]?.max > 0)
    : [];

  return (
    <div className="pc-spell-card" onClick={() => onSpellClick(spell)}>
      <div className="pc-spell-card-header">
        <div className="pc-spell-card-name-row">
          {/* Preparation checkbox */}
          {isPreparationClass && spell.level > 0 && (
            <input
              type="checkbox"
              className="pc-spell-prepare-checkbox"
              checked={isPrepared}
              onChange={handlePrepareToggle}
              onClick={(e) => e.stopPropagation()}
              title={isPrepared ? 'Unprepare spell' : 'Prepare spell'}
            />
          )}

          {/* Spell Image / Badge */}
          {spellImage ? (
            <img
              src={spellImage}
              alt={spell.school}
              className="pc-spell-school-image"
              title={spell.school ? spell.school.charAt(0).toUpperCase() + spell.school.slice(1) : ''}
              style={{ width: '24px', height: '24px', borderRadius: '4px', border: '1px solid rgba(255, 255, 255, 0.2)', objectFit: 'cover' }}
            />
          ) : (
            <span
              className="pc-spell-school-badge"
              style={{ backgroundColor: schoolBadge.color }}
              title={spell.school}
            >
              {schoolBadge.label.charAt(0)}
            </span>
          )}

          {/* Spell name */}
          <span className="pc-spell-name" title="Click for details">{spell.name}</span>

          {/* Concentration indicator */}
          {spell.concentration && (
            <span className="pc-spell-concentration-badge" title="Concentration">C</span>
          )}

          {/* Ritual tag */}
          {spell.ritual && (
            <span className="pc-spell-ritual-badge" title="Ritual">R</span>
          )}
          
          {/* Favorites Button (Visible on hover or when favorite) */}
          <button
            className="pc-spell-favorite-btn"
            onClick={handleAddToFavorites}
            title="Add to Quickbar"
            style={{ 
              background: 'transparent', 
              border: 'none', 
              color: 'gold', 
              cursor: 'pointer', 
              fontSize: '14px',
              marginLeft: 'auto',
              display: 'none' // Show on hover via CSS or always if favored (logic needed for 'isFavored')
            }}
          >
            ★
          </button>
          
          {/* Remove Button (Edit Mode) */}
          {state.editMode && (
            <button
              className="pc-spell-remove-inline-btn"
              onClick={handleRemove}
              title="Remove Spell"
              style={{
                background: 'rgba(220, 38, 38, 0.2)',
                border: '1px solid rgba(220, 38, 38, 0.5)',
                color: '#fca5a5',
                borderRadius: '4px',
                width: '20px',
                height: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                marginLeft: '8px'
              }}
            >
              ×
            </button>
          )}
        </div>

        <div className="pc-spell-card-meta">
          <span className="pc-spell-meta-item" title="Casting Time">{spell.castingTime}</span>
          <span className="pc-spell-meta-separator">•</span>
          <span className="pc-spell-meta-item" title="Range">{spell.range}</span>
          <span className="pc-spell-meta-separator">•</span>
          <span className="pc-spell-meta-item" title="Components">{formatComponents(spell.components)}</span>
          
          {/* Damage Type Display */}
          {spell.damageType && (
            <>
              <span className="pc-spell-meta-separator">•</span>
              <span className="pc-spell-meta-item" title="Damage Type" style={{ color: '#ffaaaa' }}>
                {spell.damageType}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="pc-spell-card-actions">
        {/* Cast button */}
        <button
          className="pc-spell-cast-button"
          onClick={(e) => handleCast(e)}
          disabled={spell.level > 0 && isPreparationClass && !isPrepared}
          title={spell.level > 0 && isPreparationClass && !isPrepared ? 'Spell not prepared' : 'Cast spell'}
        >
          Cast
        </button>

        {/* Upcast dropdown */}
        {canUpcast && upcastLevels.length > 0 && (
          <div className="pc-spell-upcast-container">
            <button
              className="pc-spell-upcast-toggle"
              onClick={(e) => {
                e.stopPropagation();
                setShowUpcastOptions(!showUpcastOptions);
              }}
              title="Cast at higher level"
            >
              ▼
            </button>
            {showUpcastOptions && (
              <div className="pc-spell-upcast-options">
                {upcastLevels.map(level => {
                  const slots = character.spellcasting.spellSlots[level];
                  // Calculate available slots - handle multiple formats
                  let available = 0;
                  if (typeof slots === 'number') {
                    available = slots;
                  } else if (slots?.remaining !== undefined) {
                    available = slots.remaining;
                  } else if (slots?.current !== undefined) {
                    // 'current' means remaining slots
                    available = slots.current;
                  } else if (slots?.used !== undefined && slots?.max !== undefined) {
                    available = slots.max - slots.used;
                  } else if (slots?.max !== undefined) {
                    available = slots.max;
                  }
                  return (
                    <button
                      key={level}
                      className="pc-spell-upcast-option"
                      onClick={(e) => handleCast(e, level)}
                      disabled={available === 0}
                    >
                      Level {level} ({available} slots)
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Ritual cast button */}
        {spell.ritual && (
          <button
            className="pc-spell-ritual-button"
            onClick={handleRitualCast}
            title="Ritual cast (no slot, +10 min)"
          >
            Ritual
          </button>
        )}
        
        {/* Add to Quickbar Button (Visible) */}
        <button
            className="pc-spell-quickbar-button"
            onClick={handleAddToFavorites}
            title="Add to Quickbar"
            style={{
                marginLeft: 'auto',
                background: 'transparent',
                border: '1px solid rgba(255, 215, 0, 0.3)',
                color: 'gold',
                borderRadius: '4px',
                padding: '4px 8px',
                fontSize: '12px',
                cursor: 'pointer'
            }}
        >
            ★ Quickbar
        </button>
      </div>
    </div>
  );
};

export default SpellCard;
