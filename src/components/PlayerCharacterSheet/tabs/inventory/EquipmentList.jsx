import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import CompendiumItemWindow from '../../../../components/Compendium/CompendiumItemWindow';
import CharacterSelectionModal from '../../../shared/CharacterSelectionModal';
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

  // Equipment validation - matches requirements exactly
  const isEquippable = (item) => {
    const equippableTypes = ['weapon', 'armor'];
    const equippableSubtypes = ['ring', 'necklace', 'cloak', 'shield'];
    const clothingTypes = ['clothing']; // Added clothing category
    
    return equippableTypes.includes(item.type) ||
           equippableSubtypes.includes(item.subtype) ||
           ['LA', 'MA', 'HA', 'S'].includes(item.type) || // Armor types
           clothingTypes.includes(item.type) || // Clothing items
           clothingTypes.includes(item.subtype); // Clothing subtypes
  };

  const getEquipmentSlot = (item) => {
    if (item.type === 'weapon' || ['LA', 'MA', 'HA', 'S'].includes(item.type)) {
      // Determine weapon slot or armor type
      if (item.properties && item.properties.includes('two-handed')) {
        return 'mainHand';
      }
      return 'mainHand'; // Default to main hand for single weapons
    }
    
    if (item.subtype === 'shield' || item.type === 'shield') {
      return 'shield';
    }
    
    if (item.subtype === 'ring') {
      return character.equipment?.ring1 ? 'ring2' : 'ring1';
    }
    
    if (item.subtype === 'necklace') {
      return 'necklace';
    }
    
    if (item.subtype === 'cloak') {
      return 'cloak';
    }
    
    return null;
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

  const handleCharacterSelect = (targetCharacter) => {
    if (!itemToGive) return;

    // Remove from current character
    dispatch({
      type: 'REMOVE_INVENTORY_ITEM',
      payload: {
        characterId: character.id,
        itemId: itemToGive.id
      }
    });

    // Add to target character
    dispatch({
      type: 'ADD_INVENTORY_ITEM',
      payload: {
        characterId: targetCharacter.id,
        item: itemToGive
      }
    });

    console.log(`Gave ${itemToGive.name} from ${character.name} to ${targetCharacter.name}`);
    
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

  const displayItems = isEditMode ? equipment : aggregateEquipmentByName(equipment);

  const handleDragStart = (e, item) => {
    let dragItem;
    if (isEditMode) {
      dragItem = item;
    } else {
      // For aggregated items, drag the first instance
      dragItem = item.instances && item.instances.length > 0 ? item.instances[0] : item;
    }
    e.dataTransfer.setData('application/json', JSON.stringify(dragItem));
    e.dataTransfer.effectAllowed = 'move';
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
              
              {isEditMode && (
                <div className="pc-equipment-stats">
                  <span className="pc-equipment-quantity">
                    Qty:
                    <input
                      type="number"
                      className="pc-equipment-quantity-input"
                      value={quantity}
                      onChange={(e) => handleQuantityChange(item, e.target.value)}
                      min="0"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </span>
                </div>
              )}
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