import React from 'react';
import { useGame } from '../../../../context/GameContext';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../../models/PlayerCharacter';
import { expandArmorTypeCode } from '../../../../utils/5etoolsTransformers';
import '../../PCSheet.css';

/**
 * ArmorDisplay - Display equipped armor with AC contributions
 * Phase 7-8: Shows armor pieces, AC per piece, total AC, equip/unequip toggles
 */
const ArmorDisplay = ({ character, armor, onEditItem }) => {
  const { state } = useGame();
  const isEditMode = state.editMode || false;

  const handleDragStart = (e, armorItem) => {
    e.dataTransfer.setData('application/json', JSON.stringify(armorItem));
    e.dataTransfer.effectAllowed = 'move';
  };
  const { dispatch } = useGame();

  // Calculate AC contribution from armor
  const calculateArmorAC = (armorItem) => {
    const armorData = armorItem.armorData || {};
    return armorData.ac || 0;
  };

  // Calculate total AC
  const calculateTotalAC = () => {
    let baseAC = 10;
    const dexMod = calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity));
    
    // Find equipped armor
    const equippedArmor = armor.filter(item => item.equipped);
    
    if (equippedArmor.length > 0) {
      // Get the highest AC armor (typically only one armor piece, but shields add bonus)
      const mainArmor = equippedArmor.find(item => {
        const armorData = item.armorData || {};
        return armorData.armorType && armorData.armorType !== 'shield';
      });
      
      const shield = equippedArmor.find(item => {
        const armorData = item.armorData || {};
        return armorData.armorType === 'shield';
      });
      
      if (mainArmor) {
        const armorData = mainArmor.armorData || {};
        baseAC = armorData.ac || 10;
        
        // Add DEX modifier based on armor type
        if (armorData.armorType === 'light') {
          baseAC += dexMod;
        } else if (armorData.armorType === 'medium') {
          baseAC += Math.min(dexMod, 2); // Max +2 DEX for medium armor
        }
        // Heavy armor doesn't add DEX
      } else {
        // No armor, use 10 + DEX
        baseAC = 10 + dexMod;
      }
      
      // Add shield bonus
      if (shield) {
        const shieldData = shield.armorData || {};
        baseAC += shieldData.ac || 2;
      }
    } else {
      // No armor equipped, use 10 + DEX
      baseAC = 10 + dexMod;
    }
    
    // Add any misc AC bonuses from character
    if (character.armorClass?.bonus) {
      baseAC += character.armorClass.bonus;
    }
    
    return baseAC;
  };

  const handleEquipToggle = (armorItem) => {
    dispatch({
      type: 'TOGGLE_EQUIPMENT',
      payload: {
        characterId: character.id,
        itemId: armorItem.id
      }
    });
  };

  const handleRemoveArmor = (armorItem) => {
    if (confirm(`Remove ${armorItem.name}?`)) {
      dispatch({
        type: 'REMOVE_INVENTORY_ITEM',
        payload: {
          characterId: character.id,
          itemId: armorItem.id
        }
      });
    }
  };

  const totalAC = calculateTotalAC();

  if (armor.length === 0) {
    return (
      <div className="pc-armor-empty">
        <p className="pc-empty-message">No armor in inventory</p>
        <button 
          className="pc-add-armor-btn"
          onClick={() => onEditItem(null)}
        >
          + Add Armor
        </button>
      </div>
    );
  }

  return (
    <div className="pc-armor-display">
      <div className="pc-armor-total-ac">
        <span className="pc-armor-ac-label">Total AC:</span>
        <span className="pc-armor-ac-value">{totalAC}</span>
      </div>

      <div className="pc-armor-list">
        {armor.map(armorItem => {
          const armorData = armorItem.armorData || {};
          const ac = calculateArmorAC(armorItem);
          const armorType = armorData.armorType || 'armor';
          const stealthDisadvantage = armorData.stealthDisadvantage || false;

          return (
            <div
              key={armorItem.id}
              className="pc-armor-row"
              draggable={!isEditMode}
              onDragStart={(e) => handleDragStart(e, armorItem)}
            >
              <div className="pc-armor-header">
                <label className="pc-armor-equipped">
                  <input
                    type="checkbox"
                    checked={armorItem.equipped || false}
                    onChange={() => handleEquipToggle(armorItem)}
                  />
                  <span className="pc-armor-name">{armorItem.name}</span>
                </label>
                <button
                  className="pc-armor-remove-btn"
                  onClick={() => handleRemoveArmor(armorItem)}
                  title="Remove armor"
                >
                  ×
                </button>
              </div>

              <div className="pc-armor-stats">
                <span className="pc-armor-ac-contribution">
                  AC: {ac}
                </span>
                <span className="pc-armor-type">
                  {['LA', 'MA', 'HA', 'S'].includes(armorType)
                    ? expandArmorTypeCode(armorType).display
                    : armorType.charAt(0).toUpperCase() + armorType.slice(1)}
                </span>
                {stealthDisadvantage && (
                  <span 
                    className="pc-armor-stealth-disadvantage"
                    title="Stealth Disadvantage"
                  >
                    👁️ Stealth Disadv.
                  </span>
                )}
              </div>

              <div className="pc-armor-actions">
                <button
                  className="pc-armor-edit-btn"
                  onClick={() => onEditItem(armorItem)}
                  title="Edit armor"
                >
                  ✏️ Edit
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ArmorDisplay;