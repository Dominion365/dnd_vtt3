import React, { useState } from 'react';
import { useGame } from '../../../context/GameContext';
import CarryingCapacity from './inventory/CarryingCapacity';
import WealthTracker from './inventory/WealthTracker';
import WeaponsList from './inventory/WeaponsList';
import ArmorDisplay from './inventory/ArmorDisplay';
import EquipmentList from './inventory/EquipmentList';
import ItemDialog from './inventory/ItemDialog';
import DropZone from '../../shared/DropZone';
import EquipmentSlot from '../EquipmentSlot';
import StatusEffectsDisplay from '../StatusEffectsDisplay';
import { transformCompendiumItem } from '../../../utils/compendiumTransformers';
import { getItemType } from '../../../utils/itemUtils';
import '../PCSheet.css';

/**
 * InventoryTab - Main Inventory tab container
 * Phase 6: Equipment management with drag-and-drop integration
 *
 * Layout: Three-column (Equipment Slots | Inventory Lists | Stats & Capacity)
 */
const InventoryTab = ({ character }) => {
  const { dispatch } = useGame();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Get inventory items by type using shared utility
  const weapons = character.inventory?.items?.filter(item =>
    getItemType(item) === 'weapon'
  ) || [];
  const armor = character.inventory?.items?.filter(item =>
    ['armor', 'shield'].includes(getItemType(item))
  ) || [];
  const equipment = character.inventory?.items?.filter(item => {
    const type = getItemType(item);
    return !['weapon', 'armor', 'shield'].includes(type);
  }) || [];

  const handleAddItem = () => {
    setEditingItem(null);
    setDialogOpen(true);
  };

  const handleEditItem = (item) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingItem(null);
  };

  /**
   * Handle dropping items from compendium into general inventory
   */
  const handleInventoryDrop = (droppedItem) => {
    // Guard against same-sheet duplication. If this exact item (by id) is
    // already in the character's inventory or equipped in any slot, the user
    // is dragging from one part of their own sheet to another — that should
    // be a no-op, not a copy/quantity-increment. Without this guard, dragging
    // a sword from the Weapons list onto the inventory drop zone would either
    // stack by name (silently doubling quantity) or add a fresh duplicate.
    if (droppedItem?.id) {
      const items = character.inventory?.items || [];
      const equipment = character.equipment || {};
      const idInInventory = items.some(i => i.id === droppedItem.id);
      const idInEquipment = Object.entries(equipment).some(([slot, val]) => {
        if (slot === 'wondrous') return (val || []).some(i => i.id === droppedItem.id);
        return val && val.id === droppedItem.id;
      });
      if (idInInventory || idInEquipment) {
        console.log('[InventoryTab] Ignored same-sheet drop:', droppedItem.name);
        return;
      }
    }

    // Transform compendium item to inventory format
    const newItem = transformCompendiumItem(droppedItem);


    if (!newItem) {
      console.error('[InventoryTab] Failed to transform item');
      return;
    }

    const items = character.inventory?.items || [];
    const key = `${newItem.name}-${newItem.type}-${newItem.subtype || ''}`;

    // Check for existing stackable item
    const existingItem = items.find(item =>
      `${item.name}-${item.type}-${item.subtype || ''}` === key
    );

    if (existingItem) {
      // Increment quantity of existing item
      const newQuantity = (existingItem.quantity || 1) + (newItem.quantity || 1);
      dispatch({
        type: 'UPDATE_INVENTORY_ITEM',
        payload: {
          characterId: character.id,
          itemId: existingItem.id,
          updates: { quantity: newQuantity }
        }
      });
    } else {
      // Add new item
      dispatch({
        type: 'ADD_INVENTORY_ITEM',
        payload: {
          characterId: character.id,
          item: newItem
        }
      });
    }
  };

  return (
    <div className={`pc-inventory-tab pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
      {/* Equipment Slots Column */}
      <div className="pc-inventory-column pc-equipment-slots-column">
        <div className="pc-inventory-section">
          <div className="pc-inventory-section-header">
            <h3 className="pc-inventory-section-title">Equipment Slots</h3>
          </div>

          <div className="equipment-slots-grid">
            {/* Weapon Slots */}
            <EquipmentSlot
              slotType="mainHand"
              equippedItem={character.equipment?.mainHand}
              characterId={character.id}
            />
            <EquipmentSlot
              slotType="offHand"
              equippedItem={character.equipment?.offHand}
              characterId={character.id}
            />

            {/* Armor Slots */}
            <EquipmentSlot
              slotType="armor"
              equippedItem={character.equipment?.armor}
              characterId={character.id}
            />
            <EquipmentSlot
              slotType="shield"
              equippedItem={character.equipment?.shield}
              characterId={character.id}
            />

            {/* Wondrous Item Slots */}
            <EquipmentSlot
              slotType="headband"
              equippedItem={character.equipment?.headband}
              characterId={character.id}
            />
            <EquipmentSlot
              slotType="necklace"
              equippedItem={character.equipment?.necklace}
              characterId={character.id}
            />
            <EquipmentSlot
              slotType="cloak"
              equippedItem={character.equipment?.cloak}
              characterId={character.id}
            />
            <EquipmentSlot
              slotType="gloves"
              equippedItem={character.equipment?.gloves}
              characterId={character.id}
            />

            {/* Ring Slots */}
            <EquipmentSlot
              slotType="ring1"
              equippedItem={character.equipment?.ring1}
              characterId={character.id}
            />
            <EquipmentSlot
              slotType="ring2"
              equippedItem={character.equipment?.ring2}
              characterId={character.id}
            />

            {/* Lower Body Slots */}
            <EquipmentSlot
              slotType="belt"
              equippedItem={character.equipment?.belt}
              characterId={character.id}
            />
            <EquipmentSlot
              slotType="boots"
              equippedItem={character.equipment?.boots}
              characterId={character.id}
            />
          </div>
        </div>

        {/* Currency & Capacity under equipment slots */}
        <WealthTracker character={character} />
        <CarryingCapacity character={character} />

        {/* Status Effects under currency/capacity */}
        <StatusEffectsDisplay characterId={character.id} />
      </div>

      {/* Inventory Lists Column - Expanded */}
      <div className="pc-inventory-column pc-inventory-equipment-column pc-inventory-equipment-expanded">
        <div className="pc-inventory-section">
          <div className="pc-inventory-section-header">
            <h3 className="pc-inventory-section-title">Weapons</h3>
          </div>
          <WeaponsList
            character={character}
            weapons={weapons}
            onEditItem={handleEditItem}
          />
        </div>

        <div className="pc-inventory-section">
          <div className="pc-inventory-section-header">
            <h3 className="pc-inventory-section-title">Armor</h3>
          </div>
          <ArmorDisplay
            character={character}
            armor={armor}
            onEditItem={handleEditItem}
          />
        </div>

        <div className="pc-inventory-section">
          <div className="pc-inventory-section-header">
            <h3 className="pc-inventory-section-title">Equipment</h3>
            <button
              className="pc-inventory-add-btn"
              onClick={handleAddItem}
              title="Add Item"
            >
              + Add Item
            </button>
          </div>

          {/* Drop Zone for General Inventory */}
          <DropZone
            onDrop={handleInventoryDrop}
            acceptedTypes={['COMPENDIUM_ITEM', 'item', 'weapon', 'armor', 'adventuring gear', 'wondrous', 'gear', 'Explosive']}
            label="Drop items here"
            className="inventory-drop-zone"
            showDragPreview={true}
          />

          <EquipmentList
            character={character}
            equipment={equipment}
            onEditItem={handleEditItem}
          />
        </div>
      </div>


      {dialogOpen && (
        <ItemDialog
          character={character}
          item={editingItem}
          onClose={handleCloseDialog}
        />
      )}
    </div>
  );
};

export default InventoryTab;