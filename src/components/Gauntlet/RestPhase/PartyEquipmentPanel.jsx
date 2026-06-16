/**
 * PartyEquipmentPanel.jsx
 * Displays all party members' equipped items in a grid overview
 * Live-updated from state.playerCharacters Map
 * Clicking items shows detailed info popup
 */

import React, { useState } from 'react';
import { useGame } from '../../../context/GameContext';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import './PartyEquipmentPanel.css';

/**
 * Equipment Slot Display Component
 * Shows a single equipment slot with item or placeholder
 */
const EquipmentSlotDisplay = ({ item, slotName, onItemClick }) => {
  const getSlotIcon = () => {
    const icons = {
      armor: '🦺',
      shield: '🛡️',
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
    return icons[slotName] || '📦';
  };

  const getItemDetail = () => {
    if (!item) return null;

    // Armor
    if (item.armorClass || item.ac) {
      const ac = item.armorClass || item.ac || 0;
      const armorType = item.armorType || item.subtype || 'Armor';
      return `AC: ${ac} ${armorType}`;
    }

    // Shield
    if (slotName === 'shield' && (item.armorClass || item.ac)) {
      return `+${item.armorClass || item.ac} AC`;
    }

    // Weapon
    if (item.damage) {
      const damage = item.damage || '';
      const bonus = item.bonus || item.attackBonus || 0;
      const damageType = item.damageType || '';
      const formattedDamage = bonus > 0 ? `${damage}+${bonus}` : damage;
      return damageType ? `${formattedDamage} ${damageType}` : formattedDamage;
    }

    // Ring/Accessory
    if (item.bonus) {
      return `+${item.bonus} ${item.rarity || ''}`;
    }

    return item.rarity || item.type || '';
  };

  const getSlotLabel = () => {
    const labels = {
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
    return labels[slotName] || slotName;
  };

  const rarityClass = item?.rarity ? `rarity-${item.rarity.toLowerCase()}` : '';
  const isEmpty = !item;

  return (
    <div
      className={`equipment-slot ${isEmpty ? 'empty' : ''} ${rarityClass}`}
      onClick={!isEmpty ? () => onItemClick(item) : undefined}
      title={item ? item.name : getSlotLabel()}
    >
      <div className="equipment-slot-icon">
        {isEmpty ? getSlotIcon() : (item.icon || '📦')}
      </div>
      <div className="equipment-slot-info">
        {isEmpty ? (
          <div className="equipment-slot-label">{getSlotLabel()}</div>
        ) : (
          <>
            <div className="equipment-slot-name" title={item.name}>
              {item.name}
            </div>
            <div className="equipment-slot-detail">
              {getItemDetail()}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Character Card Component
 * Shows a single character's portrait and equipment
 * Clicking the portrait/name toggles flip for that character
 */
const CharacterCard = ({ character, onItemClick, isFlipped, onToggleFlip }) => {
  if (!character) return null;

  const equipment = character.equipment || {};

  // Define slot order for display
  const slotOrder = [
    'mainHand',
    'offHand',
    'armor',
    'shield',
    'ring1',
    'ring2',
    'necklace',
    'cloak',
    'boots',
    'gloves',
    'belt',
    'headband'
  ];

  const handleFlipToggle = () => {
    if (onToggleFlip) {
      onToggleFlip(character.id);
    }
  };

  return (
    <div className={`party-character-card ${isFlipped ? 'character-flipped' : ''}`}>
      {/* Character Header - Clickable to flip */}
      <div className="party-character-header" onClick={handleFlipToggle} style={{ cursor: 'pointer' }} title="Click to flip character">
        <div className="party-character-portrait">
          <img
            src={character.images?.token || character.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
            alt={character.name}
            onError={(e) => {
              e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
            }}
          />
        </div>
        <div className="party-character-info">
          <div className="party-character-name" title={character.name}>
            {character.name}
          </div>
          <div className="party-character-class">
            {character.race} {character.class}
          </div>
        </div>
      </div>

      {/* Equipment Grid */}
      <div className="party-equipment-grid">
        {slotOrder.map(slot => (
          <EquipmentSlotDisplay
            key={slot}
            slotName={slot}
            item={equipment[slot]}
            onItemClick={onItemClick}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * PartyEquipmentPanel - Main Panel Component
 */
const PartyEquipmentPanel = ({ onClose, isRotated = false }) => {
  const { state } = useGame();
  const [selectedItem, setSelectedItem] = useState(null);
  const [flippedCharacters, setFlippedCharacters] = useState(new Set());

  // Get all player characters from Map
  const partyMembers = React.useMemo(() => {
    return Array.from(state.playerCharacters?.values() || []);
  }, [state.playerCharacters]);

  // Handle item click - show info popup
  const handleItemClick = (item) => {
    setSelectedItem(item);
  };

  // Handle closing item popup
  const handleCloseItemInfo = () => {
    setSelectedItem(null);
  };

  // Handle toggling flip for a specific character
  const handleToggleFlip = (characterId) => {
    setFlippedCharacters(prev => {
      const newFlipped = new Set(prev);
      if (newFlipped.has(characterId)) {
        newFlipped.delete(characterId);
      } else {
        newFlipped.add(characterId);
      }
      return newFlipped;
    });
  };

  return (
    <div className={`party-equipment-panel ${isRotated ? 'rotated' : ''}`}>
      {/* Header */}
      <div className="party-equipment-header">
        <div className="party-equipment-title">
          <span className="party-equipment-title-icon">⚔️</span>
          Party Equipment Overview
        </div>
        <button className="party-equipment-close" onClick={onClose}>
          Close
        </button>
      </div>

      {/* Content */}
      <div className="party-equipment-content">
        {partyMembers.length === 0 ? (
          <div className="party-equipment-empty">
            <span className="party-equipment-empty-icon">👥</span>
            <div>No party members found</div>
          </div>
        ) : (
          partyMembers.map(member => (
            <CharacterCard
              key={member.id}
              character={member}
              onItemClick={handleItemClick}
              isFlipped={flippedCharacters.has(member.id)}
              onToggleFlip={handleToggleFlip}
            />
          ))
        )}
      </div>

      {/* Item Info Popup */}
      {selectedItem && (
        <CompendiumItemWindow
          item={selectedItem}
          category="items"
          onClose={handleCloseItemInfo}
          onPinWindow={(isPinned) => {
            console.log(`Item window ${isPinned ? 'pinned' : 'unpinned'}: ${selectedItem.name}`);
          }}
        />
      )}
    </div>
  );
};

export default PartyEquipmentPanel;
