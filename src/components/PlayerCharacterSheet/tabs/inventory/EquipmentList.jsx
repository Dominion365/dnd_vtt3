import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import CompendiumItemWindow from '../../../../components/Compendium/CompendiumItemWindow';
import CharacterSelectionModal from '../../../shared/CharacterSelectionModal';
import { getItemType, getEquipSlotForItem } from '../../../../utils/itemUtils';
import '../../PCSheet.css';

/**
 * EquipmentList - Enhanced inventory management with collapsed/expanded views
 * Features: Edit mode awareness, comprehensive actions, equipment validation
 */
const EquipmentList = ({ character, equipment, onEditItem }) => {
  const { state, dispatch } = useGame();
  const [expandedItems, setExpandedItems] = useState(new Set());
  const [selectedItem, setSelectedItem] = useState(null);
  const [showCharacterModal, setShowCharacterModal] = useState(false);
  const [itemToGive, setItemToGive] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  // Check if character sheet is in edit mode
  const isEditMode = state.editMode || false;

  const toggleExpanded = (itemId) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  const handleRemoveItem = (item) => {
    dispatch({
      type: 'REMOVE_INVENTORY_ITEM',
      payload: {
        characterId: character.id,
        itemId: item.id
      }
    });
  };

  const handleQuantityChange = (item, newQuantity) => {
    const quantity = Math.max(0, parseInt(newQuantity) || 0);

    if (quantity === 0) {
      handleRemoveItem(item);
      return;
    }

    dispatch({
      type: 'UPDATE_INVENTORY_ITEM',
      payload: {
        characterId: character.id,
        itemId: item.id,
        updates: { quantity }
      }
    });
  };

  // Equipment validation - use shared utility logic
  const isEquippable = (item) => {
    const type = getItemType(item);
    return ['weapon', 'armor', 'shield', 'ring', 'wondrous'].includes(type);
  };

  const getEquipmentSlot = (item) => {
    return getEquipSlotForItem(item);
  };

  const handleEquipItem = (item) => {
    const slot = getEquipmentSlot(item);
    if (!slot) {
      alert('This item cannot be equipped');
      return;
    }

    dispatch({
      type: 'EQUIP_ITEM',
      payload: {
        characterId: character.id,
        item: item,
        slot: slot
      }
    });
  };

  const handleUnequipItem = (item) => {
    const slot = item.equippedSlot || getEquipmentSlot(item);
    if (!slot) return;

    dispatch({
      type: 'UNEQUIP_ITEM',
      payload: {
        characterId: character.id,
        slot: slot,
        itemId: item.id
      }
    });
  };

  const handleGiveItem = (item) => {
    setItemToGive(item);
    setShowCharacterModal(true);
  };

  const handleCharacterSelect = (targetCharacter, quantity) => {
    if (!itemToGive) return;

    // Use TRANSFER_ITEM action for consistency and partial quantity support
    dispatch({
      type: 'TRANSFER_ITEM',
      payload: {
        fromId: character.id,
        toId: targetCharacter.id,
        itemId: itemToGive.id,
        quantity: quantity
      }
    });

    console.log(`Gave ${quantity > 1 ? `x${quantity} ` : ''}${itemToGive.name} from ${character.name} to ${targetCharacter.name}`);

    setShowCharacterModal(false);
    setItemToGive(null);
  };

  const handleCloseCharacterModal = () => {
    setShowCharacterModal(false);
    setItemToGive(null);
  };

  const getAvailableCharacters = () => {
    return Array.from(state.playerCharacters.values())
      .filter(pc => pc.id !== character.id) // Exclude current character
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

  const handleViewInfo = (item) => {
    // Use original compendium data if available for full information display
    let itemData = item;

    // For aggregated items in non-edit mode, get the original data from the first instance
    if (item.instances && item.instances.length > 0) {
      itemData = item.instances[0]._compendiumSource?.original || item.instances[0];
    } else {
      // For individual items, use the original compendium data if available
      itemData = item._compendiumSource?.original || item;
    }

    setSelectedItem(itemData);
  };

  const aggregateEquipmentByName = (equipment) => {
    const aggregated = {};

    equipment.forEach(item => {
      const key = `${item.name}-${item.type}-${item.subtype || ''}`;
      if (!aggregated[key]) {
        aggregated[key] = {
          ...item,
          instances: [item],
          totalQuantity: item.quantity || 1,
          totalWeight: (item.weight || 0) * (item.quantity || 1)
        };
      } else {
        aggregated[key].instances.push(item);
        aggregated[key].totalQuantity += item.quantity || 1;
        aggregated[key].totalWeight += (item.weight || 0) * (item.quantity || 1);
      }
    });

    return Object.values(aggregated);
  };

  if (equipment.length === 0) {
    return (
      <div className="pc-equipment-empty">
        <p className="pc-empty-message">No equipment items</p>
      </div>
    );
  }

  const inventoryEquipment = equipment.filter(item => !item.equipped);
  const displayItems = isEditMode ? inventoryEquipment : aggregateEquipmentByName(inventoryEquipment);

  const handleDragStart = (e, item) => {
    // If it's an aggregated item, use the first instance for the drag data
    const dragItem = item.isAggregated ? item.instances[0] : item;

    const payload = {
      type: 'INVENTORY_ITEM',
      data: dragItem
    };
    const payloadString = JSON.stringify(payload);

    // Set global data for robustness
    window.globalDragData = payloadString;
  };

  return (
    <div className="pc-equipment-list">
      {displayItems.map((displayItem, index) => {
        const isExpanded = expandedItems.has(displayItem.id || `agg-${index}`);
        const item = isEditMode ? displayItem : displayItem;
        const quantity = isEditMode ? (item.quantity || 1) : displayItem.totalQuantity;
        const weight = item.weight || 0;
        const totalWeight = isEditMode ? weight * quantity : displayItem.totalWeight;

        return (
          <div key={item.id || `agg-${index}`} className={`pc-equipment-row ${isExpanded ? 'expanded' : ''}`}>
            <div
              className="pc-equipment-main"
              onClick={() => toggleExpanded(item.id || `agg-${index}`)}
              draggable={!isEditMode}
              onDragStart={(e) => handleDragStart(e, item)}
            >
              <div className="pc-equipment-name-section">
                <span className="pc-equipment-name">
                  {item.name}
                  {!isEditMode && quantity > 1 && (
                    <span className="pc-equipment-aggregate-indicator"> (x{quantity})</span>
                  )}
                </span>
                <div className="pc-equipment-weight-badge">
                  {totalWeight.toFixed(1)} lbs
                  {!isEditMode && quantity > 1 && (
                    <span className="pc-equipment-unit-weight"> ({weight} lbs each)</span>
                  )}
                </div>
              </div>
              <div className="pc-equipment-expand-icon">
                {isExpanded ? '▼' : '▶'}
              </div>

              <div className="pc-equipment-stats">
                <div className="pc-item-quantity-controls">
                  <button
                    className="pc-quantity-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuantityChange(item, quantity - 1);
                    }}
                  >
                    -
                  </button>
                  <span className="pc-quantity-display">x{quantity}</span>
                  <button
                    className="pc-quantity-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuantityChange(item, quantity + 1);
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {isExpanded && (
              <div className="pc-equipment-expanded-content">
                <div className="pc-equipment-meta">
                  <span className="pc-equipment-type">Type: {item.type}</span>
                  {item.rarity && <span className="pc-equipment-rarity">Rarity: {item.rarity}</span>}
                  {item.value > 0 && <span className="pc-equipment-value">Value: {item.value / 100} gp</span>}
                </div>

                {/* Action Panel - Available in both modes */}
                <div className="pc-equipment-actions-panel">
                  <div className="pc-equipment-action-buttons">
                    {/* Book Icon - View Info Button */}
                    <button
                      className="pc-equipment-action-btn info-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewInfo(item);
                      }}
                      title="View item information"
                    >
                      📖
                    </button>

                    {/* Give Button */}
                    <button
                      className="pc-equipment-action-btn give-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleGiveItem(item);
                      }}
                      title="Give to another character"
                    >
                      🤝
                    </button>

                    {/* Equip Button - Only for equippable items */}
                    {isEquippable(item) && (
                      <button
                        className={`pc-equipment-action-btn equip-btn ${item.equipped ? 'unequip' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.equipped) {
                            handleUnequipItem(item);
                          } else {
                            handleEquipItem(item);
                          }
                        }}
                        title={item.equipped ? 'Unequip item' : 'Equip item'}
                        disabled={!isEquippable(item)}
                      >
                        {item.equipped ? '🥾' : '⚔️'}
                      </button>
                    )}

                    {/* Delete Button - Trash Icon */}
                    <button
                      className="pc-equipment-action-btn delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDeleteConfirm(item);
                      }}
                      title="Delete item"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Character Selection Modal for Give Functionality */}
      {showCharacterModal && (
        <CharacterSelectionModal
          characters={getAvailableCharacters()}
          onSelect={handleCharacterSelect}
          onClose={handleCloseCharacterModal}
          title="Give Item"
          message="Choose which character should receive this item:"
          maxQuantity={itemToGive?.quantity || 1}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="pc-dialog-backdrop" onClick={() => setShowDeleteConfirm(null)}>
          <div className="pc-dialog pc-confirm-dialog">
            <div className="pc-dialog-header">
              <h3 className="pc-dialog-title">Confirm Delete</h3>
            </div>
            <div className="pc-dialog-content">
              <p>Are you sure you want to delete "{showDeleteConfirm.name}"?</p>
              <p className="pc-confirm-warning">This action cannot be undone.</p>
            </div>
            <div className="pc-dialog-footer">
              <button
                className="pc-dialog-btn pc-dialog-btn-secondary"
                onClick={() => setShowDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="pc-dialog-btn pc-dialog-btn-danger"
                onClick={() => {
                  handleRemoveItem(showDeleteConfirm);
                  setShowDeleteConfirm(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Item Information Window - Show in both edit and non-edit modes */}
      {selectedItem && (
        <CompendiumItemWindow
          item={selectedItem}
          category="items"
          onClose={() => setSelectedItem(null)}
          onPinWindow={(isPinned) => {
            // Handle pinning if needed - for now just log it
            console.log(`Item window ${isPinned ? 'pinned' : 'unpinned'}: ${selectedItem.name}`);
          }}
        />
      )}
    </div>
  );
};

export default EquipmentList;