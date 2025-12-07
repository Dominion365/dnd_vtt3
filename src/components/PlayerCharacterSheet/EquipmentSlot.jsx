import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import DropZone from '../shared/DropZone';
import CompendiumItemWindow from '../../components/Compendium/CompendiumItemWindow';
import './EquipmentSlot.css';

/**
 * EquipmentSlot - Individual equipment slot component with drag-and-drop
 * 
 * Features:
 * - Visual slot representation
 * - Accepts drag-and-drop from compendium OR inventory
 * - Shows equipped item with icon/name
 * - Unequip button
 * - Tooltip with item details
 * - Slot types: armor, shield, mainHand, offHand, accessories (rings, necklace, cloak, etc.)
 * 
 * @param {Object} props
 * @param {string} props.slotType - Type of equipment slot (armor, shield, mainHand, offHand, ring1, ring2, necklace, cloak, boots, gloves, belt, headband)
 * @param {Object} props.equippedItem - Currently equipped item (null if empty)
 * @param {string} props.characterId - Character ID
 * @param {string} [props.label] - Display label for the slot
 */
const EquipmentSlot = ({ slotType, equippedItem, characterId, label }) => {
  const { dispatch, state } = useGame();
  const [isDragOver, setIsDragOver] = useState(false);
  const [isValidDrag, setIsValidDrag] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [showItemInfo, setShowItemInfo] = useState(false);

  // Get the character to access current AC
  const character = state?.playerCharacters?.get(characterId);

  /**
   * Determine if an item can be equipped in this slot
   */
  const canEquipItemInSlot = (item) => {
    if (!item) return false;

    const itemType = item.type || item.itemType;
    const itemSubtype = item.subtype || item.itemSubtype;
    const itemProperty = item.property || item.properties;

    switch (slotType) {
      case 'armor':
        // Accept both 'armor' type and armor type codes (LA, MA, HA)
        return (itemType === 'armor' && itemSubtype !== 'shield') ||
               ['LA', 'MA', 'HA', 'light', 'medium', 'heavy', 'LA|DMG', 'MA|DMG', 'HA|DMG'].includes(itemType) ||
               (itemType && itemType.split('|')[0] && ['LA', 'MA', 'HA'].includes(itemType.split('|')[0]));
      
      case 'shield':
        const baseShieldType = itemType ? itemType.split('|')[0] : itemType; // Extract base type before pipe
        return (itemType === 'armor' && itemSubtype === 'shield') ||
               itemType === 'shield' ||
               baseShieldType === 'S' || // Shield type code
               (itemType === 'weapon' && itemProperty && itemProperty.includes('shield'));
      
      case 'mainHand':
        // Main hand can accept any weapon, two-handed weapons, or shields
        const mainHandWeaponType = itemType ? itemType.split('|')[0] : itemType; // Extract base type before pipe
        return itemType === 'weapon' ||
               ['M', 'S', 'R', 'T', 'PS', 'P', 'M/S', 'M/R', 'S/R', 'S/M', 'R/M', 'R/S'].includes(mainHandWeaponType) || // Weapon type codes (handle M|XPHB format)
               (itemType === 'armor' && itemSubtype === 'shield') ||
               itemType === 'shield' ||
               (itemType === 'weapon' && itemProperty && !itemProperty.includes('two-handed'));
      
      case 'offHand':
        // Off hand can accept light weapons, shields, or off-hand specific items
        const offHandWeaponType = itemType ? itemType.split('|')[0] : itemType; // Extract base type before pipe
        return itemType === 'weapon' ||
               ['M', 'S', 'R', 'T', 'PS', 'P', 'M/S', 'M/R', 'S/R', 'S/M', 'R/M', 'R/S'].includes(offHandWeaponType) || // Weapon type codes (handle M|XPHB format)
               (itemType === 'armor' && itemSubtype === 'shield') ||
               itemType === 'shield' ||
               (itemType === 'weapon' && itemProperty &&
                (itemProperty.includes('light') || itemProperty.includes('finesse') || itemProperty.includes('off-hand')));
      
      case 'ring1':
      case 'ring2':
        const baseItemType = itemType ? itemType.split('|')[0] : itemType; // Extract base type before pipe
        return (itemType === 'wondrous' && (itemSubtype === 'ring' || item.name && item.name.toLowerCase().includes('ring'))) ||
               (baseItemType && baseItemType.includes('RG')) || // Handle RG|DMG format
               (baseItemType && baseItemType.includes('RD')) || // Handle RD|DMG format (rods can also be worn)
               (item.name && item.name.toLowerCase().includes('ring')); // Fallback to name matching
      
      case 'necklace':
        return itemType === 'wondrous' &&
               (itemSubtype === 'necklace' ||
                itemSubtype === 'amulet' ||
                item.name && (item.name.toLowerCase().includes('necklace') ||
                             item.name.toLowerCase().includes('amulet') ||
                             item.name.toLowerCase().includes('pendant')));
      
      case 'cloak':
        return itemType === 'wondrous' &&
               (itemSubtype === 'cloak' ||
                item.name && item.name.toLowerCase().includes('cloak'));
      
      case 'boots':
        return itemType === 'wondrous' &&
               (itemSubtype === 'boots' ||
                item.name && (item.name.toLowerCase().includes('boots') ||
                             item.name.toLowerCase().includes('shoes')));
      
      case 'gloves':
        return itemType === 'wondrous' &&
               (itemSubtype === 'gloves' ||
                item.name && (item.name.toLowerCase().includes('gloves') ||
                             item.name.toLowerCase().includes('gauntlets')));
      
      case 'belt':
        return itemType === 'wondrous' &&
               (itemSubtype === 'belt' ||
                item.name && (item.name.toLowerCase().includes('belt') ||
                             item.name.toLowerCase().includes('sash')));
      
      case 'headband':
        return itemType === 'wondrous' &&
               (itemSubtype === 'headband' ||
                itemSubtype === 'circlet' ||
                item.name && (item.name.toLowerCase().includes('headband') ||
                             item.name.toLowerCase().includes('circlet') ||
                             item.name.toLowerCase().includes('crown') ||
                             item.name.toLowerCase().includes('helmet')));
      
      default:
        return false;
    }
  };


  const handleDragEnter = (isValid) => {
    setIsDragOver(true);
    setIsValidDrag(isValid);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
    setIsValidDrag(false);
  };

  const handleDrop = (item) => {
    setIsDragOver(false);
    setIsValidDrag(false);

    try {
      // Validate item can be equipped in this slot
      if (!canEquipItemInSlot(item)) {
        console.warn(`Cannot equip ${item.name} in ${slotType} slot`);
        return;
      }

      // Dispatch EQUIP_ITEM action
      dispatch({
        type: 'EQUIP_ITEM',
        payload: {
          characterId,
          item,
          slot: slotType
        }
      });

      console.log(`Equipped ${item.name} to ${slotType} slot`);
    } catch (error) {
      console.error('Error handling drop:', error);
    }
  };

  const handleUnequip = () => {
    if (!equippedItem) return;

    dispatch({
      type: 'UNEQUIP_ITEM',
      payload: {
        characterId,
        slot: slotType,
        itemId: equippedItem.id
      }
    });

    console.log(`Unequipped ${equippedItem.name} from ${slotType} slot`);
  };

  const handleShowInfo = () => {
    setShowItemInfo(true);
  };

  const handleCloseInfo = () => {
    setShowItemInfo(false);
  };

  // Format item information for display
  const getItemDisplayInfo = (item) => {
    if (!item) return null;

    const itemType = item.type || item.itemType;
    const itemSubtype = item.subtype || item.itemSubtype;
    const itemProperties = item.property || item.properties || [];
    
    switch (slotType) {
      case 'armor':
        const armorAC = item.armorClass || item.ac || 0;
        const armorType = item.armorType || itemSubtype || 'unknown';
        const armorDexBonus = item.dex || 0;
        const armorStrReq = item.strength || null;
        const armorStealthDisadv = item.stealthDisadvantage || false;
        
        let armorDetails = `AC: ${armorAC}`;
        if (armorDexBonus > 0) armorDetails += ` (Dex ${armorDexBonus})`;
        if (armorStrReq) armorDetails += ` • Str ${armorStrReq}+`;
        if (armorStealthDisadv) armorDetails += ' • Stealth Disadv.';
        
        return {
          primary: `AC: ${armorAC}`,
          secondary: `${armorType.charAt(0).toUpperCase() + armorType.slice(1)} Armor`,
          icon: '🛡️'
        };
      
      case 'shield':
        const shieldAC = item.armorClass || item.ac || 0;
        const shieldType = itemSubtype || 'shield';
        return {
          primary: `AC: +${shieldAC}`,
          secondary: `${shieldType.charAt(0).toUpperCase() + shieldType.slice(1)}`,
          icon: '🛡️'
        };
      
      case 'mainHand':
      case 'offHand':
        const weaponDamage = item.damage || '1d6';
        const weaponBonus = item.bonus || item.attackBonus || 0;
        const weaponDamageType = item.damageType || 'slashing';
        const weaponProperties = Array.isArray(itemProperties) ? itemProperties.join(', ') : itemProperties;
        const isTwoHanded = weaponProperties.includes('two-handed') || weaponProperties.includes('2h');
        const isRanged = weaponProperties.includes('ranged') || weaponProperties.includes('ammunition');
        
        const formattedDamage = weaponBonus > 0 ? `${weaponDamage}+${weaponBonus}` : weaponDamage;
        const weaponType = isRanged ? 'Ranged' : (isTwoHanded ? '2H Weapon' : '1H Weapon');
        
        return {
          primary: formattedDamage,
          secondary: `${weaponDamageType} ${weaponType}`,
          icon: isRanged ? '🏹' : '⚔️'
        };
      
      case 'ring1':
      case 'ring2':
        const ringBonus = item.bonus || 0;
        const ringName = item.name || 'Ring';
        return {
          primary: ringBonus > 0 ? `+${ringBonus}` : ringName,
          secondary: item.rarity || 'Ring',
          icon: '💍'
        };
      
      case 'necklace':
        const necklaceType = item.name || 'Necklace';
        const necklaceBonus = item.bonus || 0;
        return {
          primary: necklaceBonus > 0 ? `+${necklaceBonus}` : necklaceType,
          secondary: item.rarity || 'Amulet',
          icon: '📿'
        };
      
      case 'cloak':
        const cloakType = item.name || 'Cloak';
        const cloakBonus = item.bonus || 0;
        return {
          primary: cloakBonus > 0 ? `+${cloakBonus}` : cloakType,
          secondary: item.rarity || 'Magic Cloak',
          icon: '🧥'
        };
      
      case 'boots':
        const bootsType = item.name || 'Boots';
        const bootsBonus = item.bonus || 0;
        return {
          primary: bootsBonus > 0 ? `+${bootsBonus}` : bootsType,
          secondary: item.rarity || 'Magic Boots',
          icon: '👢'
        };
      
      case 'gloves':
        const glovesType = item.name || 'Gloves';
        const glovesBonus = item.bonus || 0;
        return {
          primary: glovesBonus > 0 ? `+${glovesBonus}` : glovesType,
          secondary: item.rarity || 'Magic Gloves',
          icon: '🧤'
        };
      
      case 'belt':
        const beltType = item.name || 'Belt';
        const beltBonus = item.bonus || 0;
        return {
          primary: beltBonus > 0 ? `+${beltBonus}` : beltType,
          secondary: item.rarity || 'Magic Belt',
          icon: '🎗️'
        };
      
      case 'headband':
        const headbandType = item.name || 'Headband';
        const headbandBonus = item.bonus || 0;
        return {
          primary: headbandBonus > 0 ? `+${headbandBonus}` : headbandType,
          secondary: item.rarity || 'Magic Headband',
          icon: '👑'
        };
      
      default:
        return {
          primary: item.name || 'Item',
          secondary: item.type || 'Unknown',
          icon: getSlotIcon(slotType)
        };
    }
  };

  const slotClasses = [
    'equipment-slot',
    `equipment-slot--${slotType}`,
    isDragOver ? 'equipment-slot--drag-over' : '',
    isValidDrag ? 'equipment-slot--valid' : '',
    isDragOver && !isValidDrag ? 'equipment-slot--invalid' : '',
    equippedItem ? 'equipment-slot--filled' : 'equipment-slot--empty'
  ].filter(Boolean).join(' ');

  // Get rarity class for styling
  const rarityClass = equippedItem?.rarity ? `rarity-${equippedItem.rarity.toLowerCase()}` : '';

  return (
    <div className="equipment-slot-container">
      <DropZone
        onDrop={handleDrop}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        acceptedTypes={['COMPENDIUM_ITEM', 'item', 'weapon', 'armor', 'shield', 'wondrous']}
        className={`equipment-slot-dropzone ${slotClasses}`}
        dropHint={`Equip ${formatSlotName(slotType)}`}
        invalidHint={`This item cannot be equipped in ${formatSlotName(slotType)}`}
        onValidate={canEquipItemInSlot}
        showDragPreview={true}
      >
        {equippedItem ? (
          <div className={`equipment-slot__content ${rarityClass}`}>
            <div className="equipment-slot__item">
              <div className="equipment-slot__item-info">
                <div className="equipment-slot__name">{equippedItem.name}</div>
                {equippedItem.rarity && (
                  <div className="equipment-slot__rarity">{equippedItem.rarity}</div>
                )}
                <div className="equipment-slot__stats">
                  {(() => {
                    const displayInfo = getItemDisplayInfo(equippedItem);
                    return (
                      <>
                        <div className="equipment-slot__primary-stat">
                          {displayInfo.icon} {displayInfo.primary}
                        </div>
                        <div className="equipment-slot__secondary-stat">
                          {displayInfo.secondary}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
              <div className="equipment-slot__actions">
                <button
                  className="equipment-slot__info-btn"
                  onClick={handleShowInfo}
                  title="View item information"
                >
                  📖
                </button>
                <button
                  className="equipment-slot__unequip-btn"
                  onClick={handleUnequip}
                  title="Unequip"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="equipment-slot__placeholder">
            <div className="equipment-slot__icon">
              {getSlotIcon(slotType)}
            </div>
            <div className="equipment-slot__label">
              {label || formatSlotName(slotType)}
            </div>
          </div>
        )}

        {/* Item Information Modal */}
        {showItemInfo && equippedItem && (
          <CompendiumItemWindow
            item={equippedItem}
            category="items"
            onClose={handleCloseInfo}
            onPinWindow={(isPinned) => {
              console.log(`Item window ${isPinned ? 'pinned' : 'unpinned'}: ${equippedItem.name}`);
            }}
          />
        )}

        {/* Tooltip */}
        {showTooltip && equippedItem && (
          <div className="equipment-slot__tooltip">
            <div className="tooltip__header">
              <strong>{equippedItem.name}</strong>
              {equippedItem.rarity && (
                <span className={`tooltip__rarity ${rarityClass}`}>
                  {equippedItem.rarity}
                </span>
              )}
            </div>
            {equippedItem.type && (
              <div className="tooltip__type">
                {equippedItem.type}
                {equippedItem.subtype && ` (${equippedItem.subtype})`}
              </div>
            )}
            {equippedItem.armorClass && (
              <div className="tooltip__ac">AC: {equippedItem.armorClass}</div>
            )}
            {equippedItem.damage && (
              <div className="tooltip__damage">Damage: {equippedItem.damage}</div>
            )}
            {equippedItem.properties && equippedItem.properties.length > 0 && (
              <div className="tooltip__properties">
                {equippedItem.properties.join(', ')}
              </div>
            )}
          </div>
        )}
      </DropZone>
    </div>
  );
};

/**
 * Get icon for slot type
 */
function getSlotIcon(slotType) {
  const icons = {
    armor: '🦺',  // More armor-like icon
    shield: '🛡️',  // Current armor icon becomes shield
    mainHand: '⚔️',
    offHand: '🗡️',
    ring1: '💍',
    ring2: '💍',
    necklace: '📿',
    cloak: '🧥',
    boots: '👢',
    gloves: '🧤',
    belt: '🎗️',
    headband: '👑'
  };
  return icons[slotType] || '📦';
}

/**
 * Format slot name for display
 */
function formatSlotName(slotType) {
  const names = {
    armor: 'Armor',
    shield: 'Shield',
    mainHand: 'Main Hand',
    offHand: 'Off Hand',
    ring1: 'Ring 1',
    ring2: 'Ring 2',
    necklace: 'Necklace',
    cloak: 'Cloak',
    boots: 'Boots',
    gloves: 'Gloves',
    belt: 'Belt',
    headband: 'Headband'
  };
  return names[slotType] || slotType;
}

export default EquipmentSlot;