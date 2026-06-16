import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../../models/PlayerCharacter';
import { expandArmorTypeCode } from '../../../../utils/5etoolsTransformers';
import CompendiumItemWindow from '../../../Compendium/CompendiumItemWindow';
import CharacterSelectionModal from '../../../shared/CharacterSelectionModal';
import '../../PCSheet.css';

/**
 * ArmorDisplay - Display equipped armor with AC contributions
 * Phase 7-8: Shows armor pieces, AC per piece, total AC, equip/unequip toggles
 */
const ArmorDisplay = ({ character, armor, onEditItem }) => {
  const { state, dispatch } = useGame();
  const isEditMode = state.editMode || false;
  const [selectedArmor, setSelectedArmor] = useState(null);
  const [showCharacterModal, setShowCharacterModal] = useState(false);
  const [itemToGive, setItemToGive] = useState(null);

  const handleDragStart = (e, payload) => {
    const payloadString = JSON.stringify(payload);
    e.dataTransfer.setData('application/json', payloadString);
    e.dataTransfer.effectAllowed = 'move';

    // Set global data for robustness
    window.globalDragData = payloadString;
    console.log('[ArmorDisplay] Global drag data set:', payload.data?.name);
  };

  const handleViewInfo = (armorItem) => {
    setSelectedArmor(armorItem);
  };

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

  const handleGiveArmor = (armorItem) => {
    setItemToGive(armorItem);
    setShowCharacterModal(true);
  };

  const handleCharacterSelect = (targetCharacter, quantity) => {
    if (!itemToGive) return;

    dispatch({
      type: 'TRANSFER_ITEM',
      payload: {
        fromId: character.id,
        toId: targetCharacter.id,
        itemId: itemToGive.id,
        quantity: quantity
      }
    });

    setShowCharacterModal(false);
    setItemToGive(null);
  };

  const getAvailableCharacters = () => {
    return Array.from(state.playerCharacters.values())
      .filter(pc => pc.id !== character.id)
      .map(pc => ({
        id: pc.id,
        name: pc.name,
        level: pc.level || 1,
        class: pc.class || (pc.classes?.[0]?.name) || 'Unknown Class',
        race: pc.race?.name || pc.race || null,
        folder: pc.folder || 'Player Characters'
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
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
        {armor.filter(item => !item.equipped).map(armorItem => {
          const armorData = armorItem.armorData || {};
          const ac = calculateArmorAC(armorItem);
          const armorType = armorData.armorType || 'armor';
          const stealthDisadvantage = armorData.stealthDisadvantage || false;

          return (
            <div
              key={armorItem.id}
              className="pc-armor-row"
              draggable={!isEditMode}
              onDragStart={(e) => handleDragStart(e, {
                type: 'INVENTORY_ITEM',
                data: armorItem
              })}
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
                <div className="pc-item-quantity-controls">
                  <button
                    className="pc-quantity-btn"
                    onClick={() => {
                      const newQty = Math.max(0, (armorItem.quantity || 1) - 1);
                      dispatch({
                        type: 'UPDATE_INVENTORY_ITEM',
                        payload: { characterId: character.id, itemId: armorItem.id, updates: { quantity: newQty } }
                      });
                    }}
                  >
                    -
                  </button>
                  <span className="pc-quantity-display">x{armorItem.quantity || 1}</span>
                  <button
                    className="pc-quantity-btn"
                    onClick={() => {
                      const newQty = (armorItem.quantity || 1) + 1;
                      dispatch({
                        type: 'UPDATE_INVENTORY_ITEM',
                        payload: { characterId: character.id, itemId: armorItem.id, updates: { quantity: newQty } }
                      });
                    }}
                  >
                    +
                  </button>
                </div>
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
                  className="pc-armor-info-btn"
                  onClick={() => handleViewInfo(armorItem)}
                  title="View armor information"
                >
                  📖
                </button>
                <button
                  className="pc-armor-give-btn"
                  onClick={() => handleGiveArmor(armorItem)}
                  title="Give to another character"
                >
                  🤝
                </button>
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

      {/* Armor Information Window */}
      {selectedArmor && (
        <CompendiumItemWindow
          item={selectedArmor}
          category="items"
          onClose={() => setSelectedArmor(null)}
          onPinWindow={(isPinned) => {
            // Handle pinning if needed
            console.log(`Armor window ${isPinned ? 'pinned' : 'unpinned'}: ${selectedArmor.name}`);
          }}
        />
      )}

      {/* Character Selection Modal for Give Functionality */}
      {showCharacterModal && (
        <CharacterSelectionModal
          characters={getAvailableCharacters()}
          onSelect={handleCharacterSelect}
          onClose={() => setShowCharacterModal(false)}
          title="Give Armor"
          message="Choose which character should receive this armor:"
          maxQuantity={itemToGive?.quantity || 1}
        />
      )}
    </div>
  );
};

export default ArmorDisplay;