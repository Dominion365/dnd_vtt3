import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import { createSpell } from '../../../../models/PlayerCharacter';
import '../../PCSheet.css';

/**
 * AddSpellDialog - Modal for adding new spells to character
 * 
 * Features:
 * - Search/filter by name, level, school
 * - Manual spell entry fields
 * - Validation before adding
 */
const AddSpellDialog = ({ character, onClose }) => {
  const { dispatch } = useGame();
  const [spellData, setSpellData] = useState({
    name: '',
    level: 0,
    school: 'evocation',
    castingTime: '1 action',
    range: 'Self',
    components: { v: false, s: false, m: '' },
    duration: 'Instantaneous',
    description: '',
    damage: '',
    damageType: '',
    attackRoll: false,
    savingThrow: '',
    concentration: false,
    ritual: false
  });

  const handleInputChange = (field, value) => {
    setSpellData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleComponentToggle = (component) => {
    setSpellData(prev => ({
      ...prev,
      components: {
        ...prev.components,
        [component]: !prev.components[component]
      }
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validate required fields
    if (!spellData.name.trim()) {
      alert('Spell name is required');
      return;
    }

    // Create spell object
    const newSpell = createSpell({
      name: spellData.name.trim(),
      level: parseInt(spellData.level),
      school: spellData.school,
      castingTime: spellData.castingTime,
      range: spellData.range,
      components: spellData.components,
      duration: spellData.duration,
      description: spellData.description,
      damage: spellData.damage || null,
      damageType: spellData.damageType || null,
      attackRoll: spellData.attackRoll,
      savingThrow: spellData.savingThrow || null,
      concentration: spellData.concentration,
      ritual: spellData.ritual
    });

    // Dispatch add spell action
    dispatch({
      type: 'ADD_SPELL',
      payload: {
        characterId: character.id,
        spell: newSpell
      }
    });

    onClose();
  };

  const schools = [
    'abjuration',
    'conjuration',
    'divination',
    'enchantment',
    'evocation',
    'illusion',
    'necromancy',
    'transmutation'
  ];

  const damageTypes = [
    'acid', 'bludgeoning', 'cold', 'fire', 'force',
    'lightning', 'necrotic', 'piercing', 'poison',
    'psychic', 'radiant', 'slashing', 'thunder'
  ];

  const savingThrows = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

  return (
    <div className="pc-modal-overlay" onClick={onClose}>
      <div className="pc-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="pc-modal-header">
          <h2>Add Spell</h2>
          <button className="pc-modal-close" onClick={onClose}>×</button>
        </div>

        <form className="pc-add-spell-form" onSubmit={handleSubmit}>
          {/* Spell Name */}
          <div className="pc-form-row">
            <label>Spell Name *</label>
            <input
              type="text"
              value={spellData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="e.g., Fireball"
              required
            />
          </div>

          {/* Level and School */}
          <div className="pc-form-row pc-form-row-split">
            <div className="pc-form-field">
              <label>Level</label>
              <select
                value={spellData.level}
                onChange={(e) => handleInputChange('level', e.target.value)}
              >
                <option value="0">Cantrip</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
            <div className="pc-form-field">
              <label>School</label>
              <select
                value={spellData.school}
                onChange={(e) => handleInputChange('school', e.target.value)}
              >
                {schools.map(school => (
                  <option key={school} value={school}>
                    {school.charAt(0).toUpperCase() + school.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Casting Time and Range */}
          <div className="pc-form-row pc-form-row-split">
            <div className="pc-form-field">
              <label>Casting Time</label>
              <input
                type="text"
                value={spellData.castingTime}
                onChange={(e) => handleInputChange('castingTime', e.target.value)}
                placeholder="1 action"
              />
            </div>
            <div className="pc-form-field">
              <label>Range</label>
              <input
                type="text"
                value={spellData.range}
                onChange={(e) => handleInputChange('range', e.target.value)}
                placeholder="60 feet"
              />
            </div>
          </div>

          {/* Components */}
          <div className="pc-form-row">
            <label>Components</label>
            <div className="pc-components-row">
              <label className="pc-checkbox-label">
                <input
                  type="checkbox"
                  checked={spellData.components.v}
                  onChange={() => handleComponentToggle('v')}
                />
                Verbal
              </label>
              <label className="pc-checkbox-label">
                <input
                  type="checkbox"
                  checked={spellData.components.s}
                  onChange={() => handleComponentToggle('s')}
                />
                Somatic
              </label>
              <label className="pc-checkbox-label">
                <input
                  type="checkbox"
                  checked={spellData.components.m !== ''}
                  onChange={() => handleInputChange('components', {
                    ...spellData.components,
                    m: spellData.components.m === '' ? 'material' : ''
                  })}
                />
                Material
              </label>
              {spellData.components.m !== '' && (
                <input
                  type="text"
                  value={spellData.components.m}
                  onChange={(e) => handleInputChange('components', {
                    ...spellData.components,
                    m: e.target.value
                  })}
                  placeholder="Material component"
                  className="pc-material-input"
                />
              )}
            </div>
          </div>

          {/* Duration */}
          <div className="pc-form-row">
            <label>Duration</label>
            <input
              type="text"
              value={spellData.duration}
              onChange={(e) => handleInputChange('duration', e.target.value)}
              placeholder="Instantaneous"
            />
          </div>

          {/* Damage and Type */}
          <div className="pc-form-row pc-form-row-split">
            <div className="pc-form-field">
              <label>Damage</label>
              <input
                type="text"
                value={spellData.damage}
                onChange={(e) => handleInputChange('damage', e.target.value)}
                placeholder="e.g., 8d6"
              />
            </div>
            <div className="pc-form-field">
              <label>Damage Type</label>
              <select
                value={spellData.damageType}
                onChange={(e) => handleInputChange('damageType', e.target.value)}
              >
                <option value="">None</option>
                {damageTypes.map(type => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Attack/Save */}
          <div className="pc-form-row pc-form-row-split">
            <div className="pc-form-field">
              <label className="pc-checkbox-label">
                <input
                  type="checkbox"
                  checked={spellData.attackRoll}
                  onChange={(e) => handleInputChange('attackRoll', e.target.checked)}
                />
                Requires Attack Roll
              </label>
            </div>
            <div className="pc-form-field">
              <label>Saving Throw</label>
              <select
                value={spellData.savingThrow}
                onChange={(e) => handleInputChange('savingThrow', e.target.value)}
              >
                <option value="">None</option>
                {savingThrows.map(save => (
                  <option key={save} value={save}>{save}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Flags */}
          <div className="pc-form-row">
            <label className="pc-checkbox-label">
              <input
                type="checkbox"
                checked={spellData.concentration}
                onChange={(e) => handleInputChange('concentration', e.target.checked)}
              />
              Concentration
            </label>
            <label className="pc-checkbox-label">
              <input
                type="checkbox"
                checked={spellData.ritual}
                onChange={(e) => handleInputChange('ritual', e.target.checked)}
              />
              Ritual
            </label>
          </div>

          {/* Description */}
          <div className="pc-form-row">
            <label>Description</label>
            <textarea
              value={spellData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Spell description..."
              rows="4"
            />
          </div>

          {/* Buttons */}
          <div className="pc-form-actions">
            <button type="button" className="pc-cancel-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="pc-submit-button">
              Add Spell
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddSpellDialog;