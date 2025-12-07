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

  // Get inventory items by type
  const weapons = character.inventory?.items?.filter(item => item.type === 'weapon') || [];
  const armor = character.inventory?.items?.filter(item => item.type === 'armor') || [];
  const equipment = character.inventory?.items?.filter(item =>
    item.type !== 'weapon' && item.type !== 'armor'
  ) || [];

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
    console.log('[InventoryTab] Item dropped:', droppedItem);
    console.log('[InventoryTab] Character ID:', character.id);

    // Transform compendium item to inventory format
    const newItem = transformCompendiumItem(droppedItem);
    
    console.log('[InventoryTab] Transformed item:', newItem);
    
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
      const newQuantity = (existingItem.quantity || 1) + 1;
      dispatch({
        type: 'UPDATE_INVENTORY_ITEM',
        payload: {
          characterId: character.id,
          itemId: existingItem.id,
          updates: { quantity: newQuantity }
        }
      });
      console.log(`[InventoryTab] Incremented quantity of ${newItem.name} to ${newQuantity}`);
    } else {
      // Add new item
      dispatch({
        type: 'ADD_INVENTORY_ITEM',
        payload: {
          characterId: character.id,
          item: newItem
        }
      });
      console.log(`[InventoryTab] Added new ${newItem.name} to inventory`);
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
            
            {/* Accessory Slots */}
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
            acceptedTypes={['COMPENDIUM_ITEM', 'item', 'weapon', 'armor', 'adventuring gear', 'wondrous']}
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