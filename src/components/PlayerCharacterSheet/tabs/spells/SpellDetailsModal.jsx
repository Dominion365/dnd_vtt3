import React from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';

/**
 * SpellDetailsModal - Full spell description modal
 * 
 * Features:
 * - Complete spell information
 * - School, components, material requirements
 * - Full effect description
 * - Upcast scaling information
 * - Remove spell option
 */
const SpellDetailsModal = ({ spell, character, onClose }) => {
  const { dispatch } = useGame();

  // Get spell school color
  const getSchoolColor = (school) => {
    const schools = {
      'abjuration': '#4A90E2',
      'conjuration': '#F5A623',
      'divination': '#50E3C2',
      'enchantment': '#BD10E0',
      'evocation': '#D0021B',
      'illusion': '#7ED321',
      'necromancy': '#8B572A',
      'transmutation': '#417505'
    };
    return schools[school?.toLowerCase()] || '#999';
  };

  // Format spell level
  const formatLevel = (level) => {
    if (level === 0) return 'Cantrip';
    const suffix = level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th';
    return `${level}${suffix} Level`;
  };

  // Format components
  const formatComponents = (components) => {
    if (!components) return 'None';
    if (typeof components === 'string') return components;
    
    const parts = [];
    if (components.v || components.V) parts.push('V');
    if (components.s || components.S) parts.push('S');
    if (components.m || components.M) {
      const material = typeof components.m === 'string' ? components.m : 
                       typeof components.M === 'string' ? components.M : '';
      parts.push(material ? `M (${material})` : 'M');
    }
    return parts.join(', ') || 'None';
  };

  // Handle remove spell
  const handleRemove = () => {
    if (confirm(`Remove ${spell.name} from your spell list?`)) {
      dispatch({
        type: 'REMOVE_SPELL',
        payload: {
          characterId: character.id,
          spellId: spell.id
        }
      });
      onClose();
    }
  };

  const schoolColor = getSchoolColor(spell.school);

  return (
    <div className="pc-modal-overlay" onClick={onClose}>
      <div className="pc-spell-details-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="pc-spell-details-header">
          <div className="pc-spell-details-title-row">
            <h2>{spell.name}</h2>
            <button className="pc-modal-close" onClick={onClose}>×</button>
          </div>
          <div className="pc-spell-details-subtitle">
            <span 
              className="pc-spell-details-school"
              style={{ color: schoolColor }}
            >
              {formatLevel(spell.level)} {spell.school ? spell.school.charAt(0).toUpperCase() + spell.school.slice(1) : ''}
            </span>
            {spell.ritual && <span className="pc-spell-tag">Ritual</span>}
            {spell.concentration && <span className="pc-spell-tag">Concentration</span>}
          </div>
        </div>

        {/* Spell Stats */}
        <div className="pc-spell-details-stats">
          <div className="pc-spell-stat-item">
            <strong>Casting Time:</strong> {spell.castingTime}
          </div>
          <div className="pc-spell-stat-item">
            <strong>Range:</strong> {spell.range}
          </div>
          <div className="pc-spell-stat-item">
            <strong>Components:</strong> {formatComponents(spell.components)}
          </div>
          <div className="pc-spell-stat-item">
            <strong>Duration:</strong> {spell.duration}
          </div>
        </div>

        {/* Attack/Save Info */}
        {(spell.attackRoll || spell.savingThrow || spell.damage) && (
          <div className="pc-spell-details-mechanics">
            {spell.attackRoll && (
              <div className="pc-spell-mechanic-item">
                <strong>Attack Roll:</strong> Spell attack roll required
              </div>
            )}
            {spell.savingThrow && (
              <div className="pc-spell-mechanic-item">
                <strong>Saving Throw:</strong> {spell.savingThrow}
              </div>
            )}
            {spell.damage && (
              <div className="pc-spell-mechanic-item">
                <strong>Damage:</strong> {spell.damage} {spell.damageType ? `(${spell.damageType})` : ''}
              </div>
            )}
          </div>
        )}

        {/* Description */}
        <div className="pc-spell-details-description">
          <h3>Description</h3>
          <p>{spell.description || 'No description available.'}</p>
        </div>

        {/* Upcast Info */}
        {spell.upcastDamage && spell.level > 0 && (
          <div className="pc-spell-details-upcast">
            <h3>At Higher Levels</h3>
            <p>{spell.upcastDamage}</p>
          </div>
        )}

        {/* Actions */}
        <div className="pc-spell-details-actions">
          <button 
            className="pc-spell-remove-button"
            onClick={handleRemove}
          >
            Remove Spell
          </button>
          <button 
            className="pc-spell-close-button"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default SpellDetailsModal;