/**
 * SpellCastingInfo.jsx
 * Spell casting information popup for Gauntlet mode
 * 
 * Displays spell details next to the HUD during spell targeting:
 * - Spell name, school, and DC
 * - Targeting rules (range, area, type)
 * - Cancel button
 * 
 * Does NOT dim the game board - allows player to see targets and markers
 */

import React, { useMemo } from 'react';
import { useGame } from '../../../context/GameContext';
import './SpellCastingInfo.css';

const SpellCastingInfo = ({ corner, isRotated, characterId }) => {
  const { state, dispatch } = useGame();
  
  // Use spellCastingState from combatReducer's START_SPELL_TARGETING
  const spellCasting = state.spellCastingState;
  
  if (!spellCasting?.active) {
    return null;
  }
  
  const { spell, casterId, spellLevel } = spellCasting;
  const slotLevel = spellLevel; // Alias for compatibility
  
  if (!spell) {
    return null;
  }
  
  // Only show in the HUD that belongs to the caster
  // This prevents showing 4 identical popups (one per corner)
  if (characterId && casterId && characterId !== casterId) {
    return null;
  }
  
  // Get caster for calculating DC - prefer from spellCastingState, fallback to lookup
  const caster = spellCasting.caster || 
                 state.characters?.find(c => c.id === casterId) || 
                 state.playerCharacters?.get(casterId);
  
  // Calculate spell DC
  const getSpellDC = () => {
    if (!caster) return 10;
    
    const spellcastingAbility = caster.spellcasting?.ability || 'intelligence';
    const abilityScore = caster.abilityScores?.[spellcastingAbility]?.base || 
                         caster.abilityScores?.[spellcastingAbility] || 10;
    const abilityMod = Math.floor((abilityScore - 10) / 2);
    const profBonus = caster.proficiencyBonus || Math.ceil(1 + (caster.level || 1) / 4);
    
    return 8 + abilityMod + profBonus;
  };
  
  const spellDC = getSpellDC();
  
  // Format targeting rules
  const formatTargetingRules = () => {
    const rules = [];
    
    // Range
    if (spell.range) {
      if (typeof spell.range === 'object') {
        if (spell.range.type === 'self') {
          rules.push('Self');
        } else if (spell.range.distance?.type === 'touch') {
          rules.push('Touch (5 ft)');
        } else if (spell.range.distance?.amount) {
          rules.push(`Range: ${spell.range.distance.amount} ft`);
        }
      } else if (typeof spell.range === 'string') {
        if (spell.range.toLowerCase().includes('self')) {
          rules.push('Self');
        } else if (spell.range.toLowerCase().includes('touch')) {
          rules.push('Touch (5 ft)');
        } else {
          const match = spell.range.match(/(\d+)/);
          if (match) {
            rules.push(`Range: ${match[1]} ft`);
          }
        }
      }
    }
    
    // Area of effect
    if (spell.range?.type && ['sphere', 'cone', 'line', 'radius', 'cube'].includes(spell.range.type)) {
      const aoeType = spell.range.type;
      const aoeSize = spell.range.distance?.amount || 10;
      rules.push(`${aoeSize} ft ${aoeType} (centered on self)`);
    } else if (spell.aoe) {
      const aoeType = spell.aoe.type;
      const aoeSize = spell.aoe.size || 10;
      rules.push(`${aoeSize} ft ${aoeType}`);
    }
    
    // Targets
    if (spell.targets) {
      rules.push(`${spell.targets} target${spell.targets > 1 ? 's' : ''}`);
    } else if (!spell.aoe && !spell.range?.type?.match(/sphere|cone|line|radius|cube/)) {
      rules.push('1 target');
    }
    
    return rules.length > 0 ? rules.join(' • ') : 'See spell description';
  };
  
  const targetingRules = formatTargetingRules();
  
  // Get spell school icon
  const getSchoolIcon = () => {
    const school = spell.school;
    const icons = {
      'Abjuration': '🛡️',
      'Conjuration': '🌀',
      'Divination': '👁️',
      'Enchantment': '💫',
      'Evocation': '💥',
      'Illusion': '🌫️',
      'Necromancy': '💀',
      'Transmutation': '🔄'
    };
    return icons[school] || '✨';
  };
  
  // Handle cancel
  const handleCancel = () => {
    dispatch({ type: 'CANCEL_SPELL_TARGETING' });
  };
  
  // Determine position based on corner
  const isLeftHud = corner === 'bottomLeft' || corner === 'topLeft';
  const isTopHud = corner === 'topLeft' || corner === 'topRight';
  
  const positionClasses = [
    'spell-casting-info',
    corner,
    isRotated ? 'rotated' : '',
    isLeftHud ? 'position-right' : 'position-left',
    isTopHud ? 'anchor-top' : 'anchor-bottom'
  ].filter(Boolean).join(' ');
  
  return (
    <div className={positionClasses}>
      <div className="spell-casting-info-header">
        <span className="spell-school-icon">{getSchoolIcon()}</span>
        <div className="spell-casting-info-title">
          <div className="spell-name">{spell.name}</div>
          <div className="spell-level">
            {slotLevel === 0 ? 'Cantrip' : `Level ${slotLevel}`} {spell.school}
          </div>
        </div>
        <button 
          className="spell-cancel-btn" 
          onClick={handleCancel}
          title="Cancel spell casting"
        >
          ✕
        </button>
      </div>
      
      <div className="spell-casting-info-content">
        <div className="spell-info-row">
          <span className="spell-info-label">DC:</span>
          <span className="spell-info-value">{spellDC}</span>
        </div>
        
        <div className="spell-info-row targeting-rules">
          <span className="spell-info-label">Targeting:</span>
          <span className="spell-info-value">{targetingRules}</span>
        </div>
        
        {/* Attack or Save info */}
        {spell.savingThrow && (
          <div className="spell-info-row">
            <span className="spell-info-label">Save:</span>
            <span className="spell-info-value">
              {Array.isArray(spell.savingThrow) 
                ? spell.savingThrow[0].toUpperCase() 
                : spell.savingThrow.toUpperCase()}
            </span>
          </div>
        )}
        
        {(spell.attackRoll || spell.spellAttack) && (
          <div className="spell-info-row">
            <span className="spell-info-label">Attack:</span>
            <span className="spell-info-value">Spell Attack Roll</span>
          </div>
        )}
        
        {/* Concentration indicator */}
        {spell.concentration && (
          <div className="spell-tag concentration">
            🎯 Concentration
          </div>
        )}
      </div>
      
      <div className="spell-casting-info-footer">
        <div className="spell-instruction">
          {spell.aoe || spell.range?.type?.match(/sphere|cone|line|radius|cube/) 
            ? 'Area template shown on map'
            : 'Click a valid target on the map'}
        </div>
      </div>
    </div>
  );
};

export default SpellCastingInfo;
