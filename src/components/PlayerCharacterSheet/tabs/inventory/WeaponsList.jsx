import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useDice } from '../../../../hooks/useDice';
import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../../../models/PlayerCharacter';
import { expandWeaponProperties } from '../../../../utils/5etoolsTransformers';
import CompendiumItemWindow from '../../../Compendium/CompendiumItemWindow';
import CharacterSelectionModal from '../../../shared/CharacterSelectionModal';
import '../../PCSheet.css';

/**
 * WeaponsList - Display equipped weapons with attack/damage rolls
 * Phase 7-8: Shows attack bonus, damage, equipped status, quick roll buttons
 */
const WeaponsList = ({ character, weapons, onEditItem }) => {
  const { state, dispatch } = useGame();
  const isEditMode = state.editMode || false;
  const { roll } = useDice();
  const [selectedWeapon, setSelectedWeapon] = useState(null);
  const [showCharacterModal, setShowCharacterModal] = useState(false);
  const [itemToGive, setItemToGive] = useState(null);

  const handleDragStart = (e, payload) => {
    const payloadString = JSON.stringify(payload);
    e.dataTransfer.setData('application/json', payloadString);
    e.dataTransfer.effectAllowed = 'move';

    // Set global data for robustness
    window.globalDragData = payloadString;
    console.log('[WeaponsList] Global drag data set:', payload.data?.name);
  };

  const handleViewInfo = (weapon) => {
    setSelectedWeapon(weapon);
  };

  const calculateWeaponAttackBonus = (weapon) => {
    const weaponData = weapon.weaponData || {};
    const properties = weaponData.properties || [];
    const isFinesse = properties.some(prop => typeof prop === 'string' && prop.toLowerCase().includes('finesse'));
    const strMod = character.abilityScores?.strength ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength)) : 0;
    const dexMod = character.abilityScores?.dexterity ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity)) : 0;
    const abilityMod = isFinesse ? Math.max(strMod, dexMod) : strMod;
    const profBonus = weapon.equipped ? calculateProficiencyBonus(character.level) : 0;
    return abilityMod + profBonus + (weaponData.attackBonus || 0);
  };

  const calculateWeaponDamageBonus = (weapon) => {
    const weaponData = weapon.weaponData || {};
    const properties = weaponData.properties || [];
    const isFinesse = properties.some(prop => typeof prop === 'string' && prop.toLowerCase().includes('finesse'));
    const strMod = character.abilityScores?.strength ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength)) : 0;
    const dexMod = character.abilityScores?.dexterity ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity)) : 0;
    const abilityMod = isFinesse ? Math.max(strMod, dexMod) : strMod;
    return abilityMod + (weaponData.attackBonus || 0);
  };

  const handleEquipToggle = (weapon) => {
    dispatch({ type: 'TOGGLE_EQUIPMENT', payload: { characterId: character.id, itemId: weapon.id } });
  };

  const handleAttackRoll = (weapon) => {
    const attackBonus = calculateWeaponAttackBonus(weapon);
    const notation = attackBonus >= 0 ? `1d20+${attackBonus}` : `1d20${attackBonus}`;
    const result = roll(notation, { character, forceRoll: true });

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

  const handleDamageRoll = (weapon) => {
    const weaponData = weapon.weaponData || {};
    const damageBonus = calculateWeaponDamageBonus(weapon);
    const damage = weaponData.damage || '1d6';
    const notation = damageBonus > 0 ? `${damage}+${damageBonus}` : damageBonus < 0 ? `${damage}${damageBonus}` : damage;
    const result = roll(notation, { character, forceRoll: true });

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

  const handleRemoveWeapon = (weapon) => {
    if (confirm(`Remove ${weapon.name}?`)) {
      dispatch({ type: 'REMOVE_INVENTORY_ITEM', payload: { characterId: character.id, itemId: weapon.id } });
    }
  };

  const handleGiveWeapon = (weapon) => {
    setItemToGive(weapon);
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

  if (weapons.length === 0) {
    return (
      <div className="pc-weapons-empty">
        <p className="pc-empty-message">No weapons equipped</p>
        <button className="pc-add-weapon-btn" onClick={() => onEditItem(null)}>+ Add Weapon</button>
      </div>
    );
  }

  return (
    <div className="pc-weapons-list">
      {weapons.filter(item => !item.equipped).map(weapon => {
        const weaponData = weapon.weaponData || {};
        const attackBonus = calculateWeaponAttackBonus(weapon);
        const damageBonus = calculateWeaponDamageBonus(weapon);
        const damage = weaponData.damage || '1d6';
        const damageType = weaponData.damageType || 'slashing';
        const properties = weaponData.properties || [];

        return (
          <div key={weapon.id} className="pc-weapon-row" draggable={!isEditMode} onDragStart={(e) => handleDragStart(e, {
            type: 'INVENTORY_ITEM',
            data: weapon
          })}>
            <div className="pc-weapon-header">
              <label className="pc-weapon-equipped">
                <input type="checkbox" checked={weapon.equipped || false} onChange={() => handleEquipToggle(weapon)} />
                <span className="pc-weapon-name">{weapon.name}</span>
              </label>
              <button className="pc-weapon-remove-btn" onClick={() => handleRemoveWeapon(weapon)} title="Remove weapon">×</button>
            </div>

            <div className="pc-weapon-stats">
              <span className="pc-weapon-attack">Attack: {attackBonus >= 0 ? '+' : ''}{attackBonus}</span>
              <span className="pc-weapon-damage">Damage: {damage}{damageBonus > 0 ? '+' : ''}{damageBonus !== 0 ? damageBonus : ''} {damageType}</span>
              <div className="pc-item-quantity-controls">
                <button className="pc-quantity-btn" onClick={() => dispatch({ type: 'UPDATE_INVENTORY_ITEM', payload: { characterId: character.id, itemId: weapon.id, updates: { quantity: Math.max(0, (weapon.quantity || 1) - 1) } } })}>-</button>
                <span className="pc-quantity-display">x{weapon.quantity || 1}</span>
                <button className="pc-quantity-btn" onClick={() => dispatch({ type: 'UPDATE_INVENTORY_ITEM', payload: { characterId: character.id, itemId: weapon.id, updates: { quantity: (weapon.quantity || 1) + 1 } } })}>+</button>
              </div>
            </div>

            {properties.length > 0 && (
              <div className="pc-weapon-properties">
                {(() => {
                  const formatted = expandWeaponProperties(properties);
                  return Array.isArray(formatted.display) ? formatted.display.map((prop, idx) => (<span key={idx} className="pc-weapon-property">{prop}</span>)) : formatted.display;
                })()}
              </div>
            )}

            <div className="pc-weapon-actions">
              <button className="pc-weapon-info-btn" onClick={() => handleViewInfo(weapon)} title="View weapon information">📖</button>
              <button className="pc-weapon-give-btn" onClick={() => handleGiveWeapon(weapon)} title="Give to another character">🤝</button>
              <button className="pc-weapon-edit-btn" onClick={() => onEditItem(weapon)} title="Edit weapon">✏️</button>
            </div>
          </div>
        );
      })}

      {selectedWeapon && (
        <CompendiumItemWindow item={selectedWeapon} category="items" onClose={() => setSelectedWeapon(null)} onPinWindow={(isPinned) => console.log(`Weapon window ${isPinned ? 'pinned' : 'unpinned'}: ${selectedWeapon.name}`)} />
      )}

      {showCharacterModal && (
        <CharacterSelectionModal characters={getAvailableCharacters()} onSelect={handleCharacterSelect} onClose={() => setShowCharacterModal(false)} title="Give Weapon" message="Choose which character should receive this weapon:" maxQuantity={itemToGive?.quantity || 1} />
      )}
    </div>
  );
};

export default WeaponsList;