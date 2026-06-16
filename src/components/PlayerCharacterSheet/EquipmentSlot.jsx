import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { useDice } from '../../hooks/useDice';
import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../models/PlayerCharacter';
import DropZone from '../shared/DropZone';
import CompendiumItemWindow from '../../components/Compendium/CompendiumItemWindow';
import { transformCompendiumItem } from '../../utils/compendiumTransformers';
import { expandWeaponProperties, getWeaponPropertyDescription } from '../../utils/5etoolsTransformers';
import { isItemCompatibleWithSlot } from '../../utils/itemUtils';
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
  const { roll } = useDice();
  const [isDragOver, setIsDragOver] = useState(false);
  const [isValidDrag, setIsValidDrag] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [showItemInfo, setShowItemInfo] = useState(false);

  // Get the character to access current AC
  const character = state?.playerCharacters?.get(characterId);

  // Check for Two-Handed weapon in Main Hand if this is the Off Hand slot
  const isOffHandBlocked = (() => {
    if (slotType !== 'offHand' || !character?.equipment?.mainHand) return false;

    // Check main hand item properties
    const mainHandItem = character.equipment.mainHand;
    const properties = mainHandItem.properties || mainHandItem.property || [];
    const propsArray = Array.isArray(properties)
      ? properties
      : (typeof properties === 'string' ? properties.split(',') : []);

    // Check for "Two-Handed" or "2H"
    return propsArray.some(p => {
      const pStr = String(p).toLowerCase().trim();
      return pStr === 'two-handed' || pStr === '2h'; // 2H is the code, Two-Handed is the expanded name
    });
  })();

  // Helper to get item type consistently
  const getItemType = (item) => {
    return item?.type || item?.itemType || 'unknown';
  };

  /**
   * Determine if an item can be equipped in this slot
   */
  const canEquipItemInSlot = (item) => {
    if (!item) {
      return false;
    }
    const compatible = isItemCompatibleWithSlot(item, slotType);

    return compatible;
  };

  const calculateWeaponAttackBonus = (weapon) => {
    const weaponData = weapon.weaponData || {};
    const properties = weaponData.properties || [];
    const isFinesse = properties.some(prop => typeof prop === 'string' && prop.toLowerCase().includes('finesse'));
    const strMod = character?.abilityScores?.strength ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength)) : 0;
    const dexMod = character?.abilityScores?.dexterity ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity)) : 0;
    const abilityMod = isFinesse ? Math.max(strMod, dexMod) : strMod;
    const profBonus = weapon.equipped ? calculateProficiencyBonus(character?.level || 1) : 0;
    const weaponAtkBonus = parseInt(weaponData.attackBonus || 0, 10);
    return abilityMod + profBonus + weaponAtkBonus;
  };

  const calculateWeaponDamageBonus = (weapon) => {
    const weaponData = weapon.weaponData || {};
    const properties = weaponData.properties || [];
    const isFinesse = properties.some(prop => typeof prop === 'string' && prop.toLowerCase().includes('finesse'));
    const strMod = character?.abilityScores?.strength ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength)) : 0;
    const dexMod = character?.abilityScores?.dexterity ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity)) : 0;
    const abilityMod = isFinesse ? Math.max(strMod, dexMod) : strMod;
    const weaponDmgBonus = parseInt(weaponData.attackBonus || 0, 10);
    return abilityMod + weaponDmgBonus;
  };

  const handleAttackRoll = (e, weapon) => {
    e.stopPropagation(); // Prevent drag/click propagation
    const attackBonus = calculateWeaponAttackBonus(weapon);
    const notation = attackBonus >= 0 ? `1d20+${attackBonus}` : `1d20${attackBonus}`;
    const result = roll(notation, {
      character,
      forceRoll: true,
      rollLabel: `${weapon.name} Attack`,
      modifier: attackBonus,
      rollType: 'attack'
    });

    const processResult = (res) => {
      if (res && res.rolls && res.rolls.length > 0) {
        dispatch({
          type: 'ADD_DICE_ROLL_LOG',
          payload: {
            id: `roll-${Date.now()}-${Math.random()}`,
            user: character.name || 'Player',
            character: character,
            purpose: `${weapon.name} Attack`,
            rollType: 'attack',
            dieType: 'd20',
            notation: notation,
            modifier: attackBonus,
            result: res,
            total: res.total,
            timestamp: Date.now()
          }
        });
      }
    };

    if (result && typeof result.then === 'function') {
      result.then(processResult);
    } else {
      processResult(result);
    }
  };

  const handleDamageRoll = (e, weapon) => {
    e.stopPropagation();
    const weaponData = weapon.weaponData || {};
    const damageBonus = calculateWeaponDamageBonus(weapon);
    const damage = weaponData.damage || '1d6';
    const notation = damageBonus > 0 ? `${damage}+${damageBonus}` : damageBonus < 0 ? `${damage}${damageBonus}` : damage;
    const result = roll(notation, {
      character,
      forceRoll: true,
      rollLabel: `${weapon.name} Damage`,
      modifier: damageBonus,
      rollType: 'damage'
    });

    const processResult = (res) => {
      if (res && res.rolls && res.rolls.length > 0) {
        dispatch({
          type: 'ADD_DICE_ROLL_LOG',
          payload: {
            id: `roll-${Date.now()}-${Math.random()}`,
            user: character.name || 'Player',
            character: character,
            purpose: `${weapon.name} Damage (${weaponData.damageType || 'physical'})`,
            rollType: 'damage',
            dieType: damage,
            notation: notation,
            modifier: damageBonus,
            result: res,
            total: res.total,
            timestamp: Date.now()
          }
        });
      }
    };

    if (result && typeof result.then === 'function') {
      result.then(processResult);
    } else {
      processResult(result);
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

  const handleDrop = (item, detectedType, payloadType) => {
    setIsDragOver(false);
    setIsValidDrag(false);

    try {
      if (!item) return;

      const isCompendiumItem = payloadType === 'COMPENDIUM_ITEM';

      // Transform ONLY if it's a raw compendium item, otherwise use as-is (inventory item)
      const inventoryItem = isCompendiumItem ? transformCompendiumItem(item) : item;

      if (!inventoryItem) {
        console.error('Failed to transform item for equipment');
        return;
      }

      // Dispatch EQUIP_ITEM directly. 
      // The enhanced reducer will handle adding it to inventory if it's new.
      dispatch({
        type: 'EQUIP_ITEM',
        payload: {
          characterId,
          item: inventoryItem,
          slot: slotType
        }
      });

      console.log(`Equipped ${item.name} in ${slotType} slot`);
    } catch (error) {
      console.error('Error handling drop:', error);
    }
  };

  const handleUnequip = (e) => {
    e.stopPropagation();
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

  const handleShowInfo = (e) => {
    e.stopPropagation();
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

    // Extract data from nested objects if they exist (used for edited items)
    const weaponData = item.weaponData || {};
    const armorData = item.armorData || {};

    switch (slotType) {
      case 'armor':
        const armorAC = armorData.ac || item.armorClass || item.ac || 0;
        const armorType = armorData.armorType || item.armorType || itemSubtype || 'unknown';
        const armorDexBonus = item.dex || 0;
        const armorStrReq = armorData.strength || item.strength || null;
        const armorStealthDisadv = armorData.stealthDisadvantage || item.stealthDisadvantage || false;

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
        const shieldAC = armorData.ac || item.armorClass || item.ac || 0;
        const shieldType = armorData.armorType || itemSubtype || 'shield';
        return {
          primary: `AC: +${shieldAC}`,
          secondary: `${shieldType.charAt(0).toUpperCase() + shieldType.slice(1)}`,
          icon: '🛡️'
        };

      case 'mainHand':
      case 'offHand':
        const weaponDamage = weaponData.damage || item.damage || '1d6';
        const weaponDamageType = weaponData.damageType || item.damageType || 'slashing';
        const weaponProperties = Array.isArray(itemProperties) ? itemProperties.join(', ') : itemProperties;
        const isTwoHanded = weaponProperties.includes('two-handed') || weaponProperties.includes('2h');
        const isRanged = weaponProperties.includes('ranged') || weaponProperties.includes('ammunition');
        const weaponTypeDisplay = weaponData.weaponType || (isRanged ? 'Ranged' : (isTwoHanded ? '2H Weapon' : '1H Weapon'));

        // Pre-calculate bonuses for display
        const atkBonus = calculateWeaponAttackBonus(equippedItem);
        const dmgBonus = calculateWeaponDamageBonus(equippedItem);
        const dmgDisplay = dmgBonus > 0 ? `+${dmgBonus}` : (dmgBonus < 0 ? `${dmgBonus}` : '');

        return {
          primary: (
            <div className="equipment-slot__weapon-info">
              <div className="equipment-slot__weapon-stat">
                {/* Attack Button */}
                <button
                  className="equipment-slot__roll-btn equipment-slot__roll-btn--attack"
                  onClick={(e) => handleAttackRoll(e, equippedItem)}
                  title="Roll Attack"
                >
                  ⚔️ Attack {atkBonus >= 0 ? '+' : ''}{atkBonus}
                </button>
              </div>
              <div className="equipment-slot__weapon-stat">
                {/* Damage Button */}
                <button
                  className="equipment-slot__roll-btn equipment-slot__roll-btn--damage"
                  onClick={(e) => handleDamageRoll(e, equippedItem)}
                  title="Roll Damage"
                >
                  🎲 Damage {weaponDamage}{dmgDisplay}
                </button>
              </div>
            </div>
          ),
          secondary: null, // We used all space in primary
          icon: null, // Icon integrated into buttons/layout if needed, or we keep it to the left
          tags: Array.isArray(itemProperties)
            ? (expandWeaponProperties(itemProperties).display || itemProperties).map(tag => ({
              label: tag,
              description: getWeaponPropertyDescription(tag)
            }))
            : [],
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
    isDragOver && !isValidDrag ? 'equipment-slot--invalid' : '',
    equippedItem ? 'equipment-slot--filled' : (isOffHandBlocked ? 'equipment-slot--blocked' : 'equipment-slot--empty')
  ].filter(Boolean).join(' ');

  // Get rarity class for styling (only if not blocked)
  const rarityClass = equippedItem?.rarity ? `rarity-${equippedItem.rarity.toLowerCase()}` : '';

  // Render BLOCKED slot (Two-Handed Weapon)
  if (isOffHandBlocked && !equippedItem) {
    const mainHandItem = character.equipment.mainHand;
    return (
      <div className="equipment-slot-container">
        <div className={`equipment-slot ${slotClasses}`}>
          <div className="equipment-slot__placeholder equipment-slot__placeholder--blocked">
            <div className="equipment-slot__icon" style={{ opacity: 0.3 }}>✋</div>
            <div className="equipment-slot__label" style={{ color: 'rgba(255,100,100,0.7)', fontSize: '0.75rem' }}>
              Occupied by<br />
              <span style={{ fontWeight: 'bold', color: 'rgba(255,200,200,0.9)' }}>{mainHandItem.name}</span>
              <div style={{ fontSize: '0.65rem', marginTop: '2px', opacity: 0.8 }}>(Two-Handed)</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="equipment-slot-container">
      <DropZone
        onDrop={handleDrop}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        acceptedTypes={['item', 'weapon', 'armor', 'shield', 'ring', 'wondrous']}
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

              {/* Weapon Tags/Keywords Column */}
              {(() => {
                const displayInfo = getItemDisplayInfo(equippedItem);
                if (displayInfo && displayInfo.tags && displayInfo.tags.length > 0) {
                  return (
                    <div className="equipment-slot__keywords">
                      {displayInfo.tags.map((tagObj, i) => (
                        <span
                          key={i}
                          className="equipment-slot__keyword"
                          title={tagObj.description || tagObj.label}
                        >
                          {tagObj.label}
                        </span>
                      ))}
                    </div>
                  );
                }
                return null;
              })()}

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
    armor: '🛡️',  // Shield icon for armor
    shield: '🛡️',  // Shield icon for shield
    mainHand: '⚔️',  // Crossed swords for main hand
    offHand: '✋',   // Hand emoji for off-hand slot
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
