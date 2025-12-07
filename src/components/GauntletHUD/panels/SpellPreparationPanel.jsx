/**
 * SpellPreparationPanel.jsx
 * Spell preparation interface for Gauntlet mode
 * Allows prepared casters to swap prepared spells during rest
 */

import React, { useState, useMemo, useEffect } from 'react';
import { getClassSpells, getMaxSpellLevel } from '../../../utils/spellReference';
import './SpellPreparationPanel.css';

// Caster types
const PREPARED_CASTERS = ['Cleric', 'Druid', 'Paladin', 'Wizard'];
const KNOWN_CASTERS = ['Bard', 'Ranger', 'Sorcerer', 'Warlock'];

// Get spell school icon
const getSchoolIcon = (school) => {
  const schools = {
    'Abjuration': '🛡️',
    'Conjuration': '🌀',
    'Divination': '👁️',
    'Enchantment': '💫',
    'Evocation': '💥',
    'Illusion': '🌫️',
    'Necromancy': '💀',
    'Transmutation': '🔄'
  };
  return schools[school] || '✨';
};

// Get concentration indicator
const getConcentrationIcon = (spell) => {
  if (spell.concentration || spell.duration?.concentration) return '🎯';
  return null;
};

// Get ritual indicator
const getRitualIcon = (spell) => {
  if (spell.ritual) return '📖';
  return null;
};

const SpellPreparationPanel = ({
  character,
  onPrepareSpells,
  onClose,
  isRestPhase = true
}) => {
  // Get class info
  const characterClass = character?.characterClass || character?.class || '';
  const isPreparedCaster = PREPARED_CASTERS.some(c => 
    characterClass.toLowerCase().includes(c.toLowerCase())
  );
  const isKnownCaster = KNOWN_CASTERS.some(c => 
    characterClass.toLowerCase().includes(c.toLowerCase())
  );
  
  // State
  const [availableSpells, setAvailableSpells] = useState([]);
  const [selectedSpells, setSelectedSpells] = useState(new Set());
  const [filter, setFilter] = useState({ level: 'all', school: 'all', search: '' });
  const [showSpellDetails, setShowSpellDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Get spellcasting info
  const spellcasting = character?.spellcasting || {};
  const spellcastingAbility = spellcasting.ability || 'intelligence';
  const abilityMod = useMemo(() => {
    const abilityScore = character?.abilityScores?.[spellcastingAbility];
    if (!abilityScore) return 0;
    const total = (abilityScore.base || 10) + (abilityScore.bonus || 0);
    return Math.floor((total - 10) / 2);
  }, [character, spellcastingAbility]);
  
  // Calculate max prepared spells
  const maxPreparedSpells = useMemo(() => {
    const level = character?.level || 1;
    
    // Different classes have different preparation formulas
    if (characterClass.toLowerCase().includes('wizard')) {
      return Math.max(1, level + abilityMod);
    } else if (characterClass.toLowerCase().includes('cleric') || 
               characterClass.toLowerCase().includes('druid')) {
      return Math.max(1, level + abilityMod);
    } else if (characterClass.toLowerCase().includes('paladin')) {
      return Math.max(1, Math.floor(level / 2) + abilityMod);
    }
    
    // Default for other classes
    return Math.max(1, level + abilityMod);
  }, [character, characterClass, abilityMod]);
  
  // Get max spell level character can cast
  const maxSpellLevel = useMemo(() => {
    return getMaxSpellLevel(characterClass, character?.level || 1);
  }, [characterClass, character?.level]);
  
  // Load available spells for the class
  useEffect(() => {
    const loadSpells = async () => {
      setIsLoading(true);
      try {
        const spells = await getClassSpells(characterClass, maxSpellLevel);
        // Filter out cantrips (level 0) - those are always known
        const leveledSpells = spells.filter(s => (s.level || 0) > 0);
        setAvailableSpells(leveledSpells);
      } catch (error) {
        console.error('Failed to load class spells:', error);
        setAvailableSpells([]);
      }
      setIsLoading(false);
    };
    
    if (characterClass) {
      loadSpells();
    }
  }, [characterClass, maxSpellLevel]);
  
  // Initialize selected spells from character's prepared spells
  useEffect(() => {
    const prepared = spellcasting.preparedSpells || [];
    const known = spellcasting.knownSpells || [];
    
    // Get IDs of currently prepared spells
    const preparedIds = new Set(
      prepared.map(s => typeof s === 'string' ? s : s.id || s.name?.toLowerCase().replace(/\s+/g, '-'))
    );
    
    // For known casters, all known spells are "prepared"
    if (isKnownCaster) {
      known.forEach(s => {
        const id = typeof s === 'string' ? s : s.id || s.name?.toLowerCase().replace(/\s+/g, '-');
        if ((s.level || 0) > 0) preparedIds.add(id);
      });
    }
    
    setSelectedSpells(preparedIds);
  }, [spellcasting, isKnownCaster]);
  
  // Filter spells
  const filteredSpells = useMemo(() => {
    return availableSpells.filter(spell => {
      // Level filter
      if (filter.level !== 'all' && spell.level !== parseInt(filter.level)) {
        return false;
      }
      
      // School filter
      if (filter.school !== 'all' && spell.school?.toLowerCase() !== filter.school.toLowerCase()) {
        return false;
      }
      
      // Search filter
      if (filter.search) {
        const search = filter.search.toLowerCase();
        if (!spell.name?.toLowerCase().includes(search) &&
            !spell.description?.toLowerCase().includes(search)) {
          return false;
        }
      }
      
      return true;
    });
  }, [availableSpells, filter]);
  
  // Group spells by level
  const spellsByLevel = useMemo(() => {
    const grouped = {};
    filteredSpells.forEach(spell => {
      const level = spell.level || 0;
      if (!grouped[level]) grouped[level] = [];
      grouped[level].push(spell);
    });
    return grouped;
  }, [filteredSpells]);
  
  // Handle spell selection toggle
  const toggleSpell = (spellId) => {
    if (!isPreparedCaster || !isRestPhase) return;
    
    const newSelected = new Set(selectedSpells);
    
    if (newSelected.has(spellId)) {
      newSelected.delete(spellId);
    } else if (newSelected.size < maxPreparedSpells) {
      newSelected.add(spellId);
    }
    
    setSelectedSpells(newSelected);
  };
  
  // Handle save preparation
  const handleSave = () => {
    const preparedSpellsList = availableSpells.filter(s => 
      selectedSpells.has(s.id || s.name?.toLowerCase().replace(/\s+/g, '-'))
    );
    onPrepareSpells?.(preparedSpellsList);
  };
  
  // Check if spell is currently prepared
  const isSpellPrepared = (spell) => {
    const spellId = spell.id || spell.name?.toLowerCase().replace(/\s+/g, '-');
    return selectedSpells.has(spellId);
  };
  
  // Render spell card
  const renderSpellCard = (spell) => {
    const spellId = spell.id || spell.name?.toLowerCase().replace(/\s+/g, '-');
    const isPrepared = isSpellPrepared(spell);
    const canToggle = isPreparedCaster && isRestPhase && (isPrepared || selectedSpells.size < maxPreparedSpells);
    
    return (
      <div 
        key={spellId}
        className={`spell-prep-card ${isPrepared ? 'prepared' : ''} ${!canToggle && !isPrepared ? 'disabled' : ''}`}
        onClick={() => canToggle && toggleSpell(spellId)}
      >
        <div className="spell-prep-checkbox">
          <input 
            type="checkbox" 
            checked={isPrepared} 
            onChange={() => canToggle && toggleSpell(spellId)}
            disabled={!canToggle}
          />
        </div>
        
        <div className="spell-prep-icon">
          {getSchoolIcon(spell.school)}
        </div>
        
        <div className="spell-prep-info">
          <div className="spell-prep-name">
            {spell.name}
            <span className="spell-indicators">
              {getConcentrationIcon(spell)}
              {getRitualIcon(spell)}
            </span>
          </div>
          <div className="spell-prep-meta">
            <span className="spell-school">{spell.school}</span>
            <span className="spell-casting-time">{spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}</span>
          </div>
        </div>
        
        <button 
          className="spell-info-btn"
          onClick={(e) => {
            e.stopPropagation();
            setShowSpellDetails(spell);
          }}
        >
          ℹ️
        </button>
      </div>
    );
  };
  
  // Render spell details modal
  const renderSpellDetails = () => {
    if (!showSpellDetails) return null;
    const spell = showSpellDetails;
    
    return (
      <div className="spell-details-overlay" onClick={() => setShowSpellDetails(null)}>
        <div className="spell-details-modal" onClick={e => e.stopPropagation()}>
          <div className="spell-details-header">
            <div className="spell-details-title">
              <span className="spell-details-icon">{getSchoolIcon(spell.school)}</span>
              <span className="spell-details-name">{spell.name}</span>
            </div>
            <button className="close-spell-details" onClick={() => setShowSpellDetails(null)}>✕</button>
          </div>
          
          <div className="spell-details-content">
            <div className="spell-detail-row">
              <span className="detail-label">Level:</span>
              <span className="detail-value">{spell.level === 0 ? 'Cantrip' : `${spell.level}${spell.level === 1 ? 'st' : spell.level === 2 ? 'nd' : spell.level === 3 ? 'rd' : 'th'} Level`}</span>
            </div>
            
            <div className="spell-detail-row">
              <span className="detail-label">School:</span>
              <span className="detail-value">{spell.school}</span>
            </div>
            
            <div className="spell-detail-row">
              <span className="detail-label">Casting Time:</span>
              <span className="detail-value">
                {spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}
              </span>
            </div>
            
            <div className="spell-detail-row">
              <span className="detail-label">Range:</span>
              <span className="detail-value">
                {spell.range?.distance?.type === 'self' ? 'Self' :
                 spell.range?.distance?.amount ? `${spell.range.distance.amount} ${spell.range.distance.type || 'feet'}` :
                 spell.range?.type || 'Touch'}
              </span>
            </div>
            
            <div className="spell-detail-row">
              <span className="detail-label">Components:</span>
              <span className="detail-value">
                {[
                  spell.components?.v && 'V',
                  spell.components?.s && 'S',
                  spell.components?.m && (typeof spell.components.m === 'string' ? `M (${spell.components.m})` : 'M')
                ].filter(Boolean).join(', ')}
              </span>
            </div>
            
            <div className="spell-detail-row">
              <span className="detail-label">Duration:</span>
              <span className="detail-value">
                {spell.duration?.[0]?.concentration && 'Concentration, '}
                {spell.duration?.[0]?.type === 'instant' ? 'Instantaneous' :
                 spell.duration?.[0]?.duration?.amount ? `${spell.duration[0].duration.amount} ${spell.duration[0].duration.type}` :
                 spell.duration?.[0]?.type || 'Instantaneous'}
              </span>
            </div>
            
            {spell.concentration && (
              <div className="spell-tag concentration">🎯 Concentration</div>
            )}
            
            {spell.ritual && (
              <div className="spell-tag ritual">📖 Ritual</div>
            )}
            
            <div className="spell-description">
              {spell.entries?.map((entry, i) => (
                <p key={i}>
                  {typeof entry === 'string' ? entry : 
                   entry.entries?.join(' ') || 
                   JSON.stringify(entry)}
                </p>
              ))}
            </div>
            
            {spell.entriesHigherLevel && (
              <div className="spell-higher-level">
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
        </div>
      </div>
    );
  };

  // If character doesn't have spellcasting
  if (!spellcasting.ability && !spellcasting.knownSpells?.length) {
    return (
      <div className="spell-prep-panel no-spells">
        <div className="no-spells-message">
          <span className="no-spells-icon">🚫</span>
          <span className="no-spells-text">{character?.name || 'This character'} does not have spellcasting.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="spell-prep-panel">
      {/* Header */}
      <div className="spell-prep-header">
        <div className="prep-character-info">
          <img 
            src={character?.images?.token || '/assets/characterportraits/character_portraits_hero_tokens/wizard_female_highelf_token.webp'} 
            alt={character?.name}
            className="prep-character-portrait"
          />
          <div className="prep-character-details">
            <div className="prep-character-name">{character?.name}</div>
            <div className="prep-character-class">
              Level {character?.level} {characterClass}
            </div>
          </div>
        </div>
        
        <div className="prep-counter">
          <div className="prep-counter-label">Prepared Spells</div>
          <div className="prep-counter-value">
            <span className={selectedSpells.size >= maxPreparedSpells ? 'full' : ''}>
              {selectedSpells.size}
            </span>
            <span className="prep-counter-max">/ {maxPreparedSpells}</span>
          </div>
        </div>
      </div>

      {/* Status Message */}
      {!isRestPhase && (
        <div className="prep-warning">
          ⚠️ Spell preparation is only available during rest phases.
        </div>
      )}
      
      {isKnownCaster && (
        <div className="prep-info">
          ℹ️ As a {characterClass}, your spells are fixed. You cannot swap spells until you level up.
        </div>
      )}

      {/* Cantrips Section */}
      {spellcasting.cantrips?.length > 0 && (
        <div className="spell-prep-section cantrips-section">
          <div className="section-header">
            <span className="section-title">✨ Cantrips (Always Prepared)</span>
            <span className="section-count">{spellcasting.cantrips.length}</span>
          </div>
          <div className="cantrips-list">
            {spellcasting.cantrips.map((cantrip, idx) => (
              <div key={cantrip.id || idx} className="cantrip-badge">
                {getSchoolIcon(cantrip.school)} {cantrip.name}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="spell-prep-filters">
        <div className="filter-row">
          <select 
            className="filter-select"
            value={filter.level}
            onChange={(e) => setFilter(f => ({ ...f, level: e.target.value }))}
          >
            <option value="all">All Levels</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].filter(l => l <= maxSpellLevel).map(level => (
              <option key={level} value={level}>Level {level}</option>
            ))}
          </select>
          
          <select
            className="filter-select"
            value={filter.school}
            onChange={(e) => setFilter(f => ({ ...f, school: e.target.value }))}
          >
            <option value="all">All Schools</option>
            <option value="Abjuration">🛡️ Abjuration</option>
            <option value="Conjuration">🌀 Conjuration</option>
            <option value="Divination">👁️ Divination</option>
            <option value="Enchantment">💫 Enchantment</option>
            <option value="Evocation">💥 Evocation</option>
            <option value="Illusion">🌫️ Illusion</option>
            <option value="Necromancy">💀 Necromancy</option>
            <option value="Transmutation">🔄 Transmutation</option>
          </select>
        </div>
        
        <input
          type="text"
          className="filter-search"
          placeholder="🔍 Search spells..."
          value={filter.search}
          onChange={(e) => setFilter(f => ({ ...f, search: e.target.value }))}
        />
      </div>

      {/* Spell List */}
      <div className="spell-prep-list">
        {isLoading ? (
          <div className="loading-spells">Loading spells...</div>
        ) : (
          Object.entries(spellsByLevel)
            .sort(([a], [b]) => parseInt(a) - parseInt(b))
            .map(([level, spells]) => (
              <div key={level} className="spell-level-group">
                <div className="spell-level-header">
                  Level {level} Spells ({spells.length})
                </div>
                <div className="spell-level-list">
                  {spells.map(spell => renderSpellCard(spell))}
                </div>
              </div>
            ))
        )}
        
        {!isLoading && filteredSpells.length === 0 && (
          <div className="no-spells-found">
            No spells found matching your filters.
          </div>
        )}
      </div>

      {/* Actions */}
      {isPreparedCaster && isRestPhase && (
        <div className="spell-prep-actions">
          <button className="prep-action-btn cancel" onClick={onClose}>
            Cancel
          </button>
          <button 
            className="prep-action-btn save" 
            onClick={handleSave}
            disabled={selectedSpells.size === 0}
          >
            Confirm Preparation ({selectedSpells.size})
          </button>
        </div>
      )}

      {/* Spell Details Modal */}
      {renderSpellDetails()}
    </div>
  );
};

export default SpellPreparationPanel;
