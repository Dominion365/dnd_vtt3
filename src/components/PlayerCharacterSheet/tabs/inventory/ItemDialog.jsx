import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import { createInventoryItem } from '../../../../models/PlayerCharacter';
import '../../PCSheet.css';

/**
 * ItemDialog - Modal dialog for adding/editing inventory items
 * Phase 7-8: Handles weapons, armor, and general equipment
 */
const ItemDialog = ({ character, item, onClose }) => {
  const { dispatch } = useGame();
  const isEditing = !!item;

  // Initialize form state
  const [formData, setFormData] = useState({
    name: item?.name || '',
    type: item?.type || 'gear',
    quantity: item?.quantity || 1,
    weight: item?.weight || 0,
    description: item?.description || '',
    equipped: item?.equipped || false,
    
    // Weapon-specific
    weaponData: item?.weaponData || {
      attackBonus: 0,
      damage: '1d6',
      damageType: 'slashing',
      properties: []
    },
    
    // Armor-specific
    armorData: item?.armorData || {
      ac: 10,
      armorType: 'light',
      stealthDisadvantage: false
    }
  });

  const [propertyInput, setPropertyInput] = useState('');

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleWeaponDataChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      weaponData: {
        ...prev.weaponData,
        [field]: value
      }
    }));
  };

  const handleArmorDataChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      armorData: {
        ...prev.armorData,
        [field]: value
      }
    }));
  };

  const handleAddProperty = () => {
    if (propertyInput.trim()) {
      setFormData(prev => ({
        ...prev,
        weaponData: {
          ...prev.weaponData,
          properties: [...prev.weaponData.properties, propertyInput.trim()]
        }
      }));
      setPropertyInput('');
    }
  };

  const handleRemoveProperty = (index) => {
    setFormData(prev => ({
      ...prev,
      weaponData: {
        ...prev.weaponData,
        properties: prev.weaponData.properties.filter((_, i) => i !== index)
      }
    }));
  };

  const handleSave = () => {
    if (!formData.name.trim()) {
      alert('Item name is required');
      return;
    }

    if (isEditing) {
      // Update existing item
      dispatch({
        type: 'UPDATE_INVENTORY_ITEM',
        payload: {
          characterId: character.id,
          itemId: item.id,
          updates: formData
        }
      });
    } else {
      // Add new item
      const newItem = createInventoryItem(formData);
      dispatch({
        type: 'ADD_INVENTORY_ITEM',
        payload: {
          characterId: character.id,
          item: newItem
        }
      });
    }

    onClose();
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="pc-dialog-backdrop" onClick={handleBackdropClick}>
      <div className="pc-dialog pc-item-dialog">
        <div className="pc-dialog-header">
          <h2 className="pc-dialog-title">
            {isEditing ? 'Edit Item' : 'Add Item'}
          </h2>
          <button className="pc-dialog-close-btn" onClick={onClose}>×</button>
        </div>

        <div className="pc-dialog-content">
          {/* Basic Info */}
          <div className="pc-dialog-section">
            <label className="pc-dialog-label">
              Item Name *
              <input
                type="text"
                className="pc-dialog-input"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g., Longsword"
              />
            </label>

            <label className="pc-dialog-label">
              Item Type
              <select
                className="pc-dialog-select"
                value={formData.type}
                onChange={(e) => handleChange('type', e.target.value)}
              >
                <option value="weapon">Weapon</option>
                <option value="armor">Armor</option>
                <option value="gear">Gear</option>
                <option value="consumable">Consumable</option>
                <option value="treasure">Treasure</option>
              </select>
            </label>

            <div className="pc-dialog-row">
              <label className="pc-dialog-label">
                Quantity
                <input
                  type="number"
                  className="pc-dialog-input"
                  value={formData.quantity}
                  onChange={(e) => handleChange('quantity', parseInt(e.target.value) || 1)}
                  min="1"
                />
              </label>

              <label className="pc-dialog-label">
                Weight (lbs)
                <input
                  type="number"
                  className="pc-dialog-input"
                  value={formData.weight}
                  onChange={(e) => handleChange('weight', parseFloat(e.target.value) || 0)}
                  min="0"
                  step="0.1"
                />
              </label>
            </div>

            <label className="pc-dialog-label">
              <input
                type="checkbox"
                checked={formData.equipped}
                onChange={(e) => handleChange('equipped', e.target.checked)}
              />
              {' '}Equipped
            </label>
          </div>

          {/* Weapon-specific fields */}
          {formData.type === 'weapon' && (
            <div className="pc-dialog-section">
              <h3 className="pc-dialog-section-title">Weapon Properties</h3>

              <label className="pc-dialog-label">
                Damage
                <input
                  type="text"
                  className="pc-dialog-input"
                  value={formData.weaponData.damage}
                  onChange={(e) => handleWeaponDataChange('damage', e.target.value)}
                  placeholder="e.g., 1d8, 2d6"
                />
              </label>

              <label className="pc-dialog-label">
                Damage Type
                <select
                  className="pc-dialog-select"
                  value={formData.weaponData.damageType}
                  onChange={(e) => handleWeaponDataChange('damageType', e.target.value)}
                >
                  <option value="slashing">Slashing</option>
                  <option value="piercing">Piercing</option>
                  <option value="bludgeoning">Bludgeoning</option>
                  <option value="fire">Fire</option>
                  <option value="cold">Cold</option>
                  <option value="lightning">Lightning</option>
                  <option value="thunder">Thunder</option>
                  <option value="poison">Poison</option>
                  <option value="acid">Acid</option>
                  <option value="psychic">Psychic</option>
                  <option value="necrotic">Necrotic</option>
                  <option value="radiant">Radiant</option>
                  <option value="force">Force</option>
                </select>
              </label>

              <label className="pc-dialog-label">
                Magic Bonus
                <input
                  type="number"
                  className="pc-dialog-input"
                  value={formData.weaponData.attackBonus}
                  onChange={(e) => handleWeaponDataChange('attackBonus', parseInt(e.target.value) || 0)}
                  min="-5"
                  max="5"
                />
              </label>

              <div className="pc-dialog-label">
                Properties
                <div className="pc-weapon-properties-input">
                  <input
                    type="text"
                    className="pc-dialog-input"
                    value={propertyInput}
                    onChange={(e) => setPropertyInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddProperty()}
                    placeholder="e.g., finesse, versatile (1d10)"
                  />
                  <button 
                    className="pc-add-property-btn"
                    onClick={handleAddProperty}
                  >
                    Add
                  </button>
                </div>
                <div className="pc-weapon-properties-list">
                  {formData.weaponData.properties.map((prop, idx) => (
                    <span key={idx} className="pc-weapon-property-tag">
                      {prop}
                      <button 
                        className="pc-remove-property-btn"
                        onClick={() => handleRemoveProperty(idx)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Armor-specific fields */}
          {formData.type === 'armor' && (
            <div className="pc-dialog-section">
              <h3 className="pc-dialog-section-title">Armor Properties</h3>

              <label className="pc-dialog-label">
                Armor Class (AC)
                <input
                  type="number"
                  className="pc-dialog-input"
                  value={formData.armorData.ac}
                  onChange={(e) => handleArmorDataChange('ac', parseInt(e.target.value) || 10)}
                  min="10"
                  max="20"
                />
              </label>

              <label className="pc-dialog-label">
                Armor Type
                <select
                  className="pc-dialog-select"
                  value={formData.armorData.armorType}
                  onChange={(e) => handleArmorDataChange('armorType', e.target.value)}
                >
                  <option value="light">Light</option>
                  <option value="medium">Medium</option>
                  <option value="heavy">Heavy</option>
                  <option value="shield">Shield</option>
                </select>
              </label>

              <label className="pc-dialog-label">
                <input
                  type="checkbox"
                  checked={formData.armorData.stealthDisadvantage}
                  onChange={(e) => handleArmorDataChange('stealthDisadvantage', e.target.checked)}
                />
                {' '}Stealth Disadvantage
              </label>
            </div>
          )}

          {/* Description */}
          <div className="pc-dialog-section">
            <label className="pc-dialog-label">
              Description
              <textarea
                className="pc-dialog-textarea"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Item description..."
                rows="3"
              />
            </label>
          </div>
        </div>

        <div className="pc-dialog-footer">
          <button className="pc-dialog-btn pc-dialog-btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="pc-dialog-btn pc-dialog-btn-primary" onClick={handleSave}>
            {isEditing ? 'Save' : 'Add Item'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ItemDialog;