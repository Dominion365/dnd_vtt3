import React from 'react';
import { useGame } from '../../../../context/GameContext';
import { useDice } from '../../../../hooks/useDice';
import { calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../../../models/PlayerCharacter';
import { expandWeaponProperties } from '../../../../utils/5etoolsTransformers';
import '../../PCSheet.css';

/**
 * WeaponsList - Display equipped weapons with attack/damage rolls
 * Phase 7-8: Shows attack bonus, damage, equipped status, quick roll buttons
 */
const WeaponsList = ({ character, weapons, onEditItem }) => {
  const { state } = useGame();
  const isEditMode = state.editMode || false;

  const handleDragStart = (e, weapon) => {
    e.dataTransfer.setData('application/json', JSON.stringify(weapon));
    e.dataTransfer.effectAllowed = 'move';
  };
  const { dispatch } = useGame();
  const { roll } = useDice();

  // Calculate weapon attack bonus
  const calculateWeaponAttackBonus = (weapon) => {
    const weaponData = weapon.weaponData || {};
    const properties = weaponData.properties || [];
    
    // Determine if finesse weapon
    const isFinesse = properties.some(prop => 
      typeof prop === 'string' && prop.toLowerCase().includes('finesse')
    );
    
    // Get STR and DEX modifiers with safety checks
    const strMod = character.abilityScores?.strength
      ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength))
      : 0;
    const dexMod = character.abilityScores?.dexterity
      ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity))
      : 0;
    
    // Use higher modifier for finesse weapons, otherwise STR
    const abilityMod = isFinesse ? Math.max(strMod, dexMod) : strMod;
    
    // Check if proficient (simplified - assumes proficient with equipped weapons)
    const profBonus = weapon.equipped ? calculateProficiencyBonus(character.level) : 0;
    
    // Add magic bonus
    const magicBonus = weaponData.attackBonus || 0;
    
    return abilityMod + profBonus + magicBonus;
  };

  // Calculate weapon damage bonus
  const calculateWeaponDamageBonus = (weapon) => {
    const weaponData = weapon.weaponData || {};
    const properties = weaponData.properties || [];
    
    const isFinesse = properties.some(prop => 
      typeof prop === 'string' && prop.toLowerCase().includes('finesse')
    );
    
    const strMod = character.abilityScores?.strength
      ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.strength))
      : 0;
    const dexMod = character.abilityScores?.dexterity
      ? calculateAbilityModifier(getTotalAbilityScore(character.abilityScores.dexterity))
      : 0;
    
    const abilityMod = isFinesse ? Math.max(strMod, dexMod) : strMod;
    const magicBonus = weaponData.attackBonus || 0;
    
    return abilityMod + magicBonus;
  };

  const handleEquipToggle = (weapon) => {
    dispatch({
      type: 'TOGGLE_EQUIPMENT',
      payload: {
        characterId: character.id,
        itemId: weapon.id
      }
    });
  };

  const handleAttackRoll = (weapon) => {
    const attackBonus = calculateWeaponAttackBonus(weapon);
    const notation = attackBonus >= 0 ? `1d20+${attackBonus}` : `1d20${attackBonus}`;
    const result = roll(notation, { character, forceRoll: true });
    
    // Handle both Promise (confirmation dialog) and direct result
    if (result && typeof result.then === 'function') {
      result.then(resolvedResult => {
        if (resolvedResult && resolvedResult.rolls && resolvedResult.rolls.length > 0) {
          console.log(`[Attack Roll] ${weapon.name}: ${resolvedResult.total}`);
          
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
              result: resolvedResult,
              total: resolvedResult.total,
              timestamp: Date.now()
            }
          });
        }
      });
    } else if (result && result.rolls && result.rolls.length > 0) {
      console.log(`[Attack Roll] ${weapon.name}: ${result.total}`);
      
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
          result: result,
          total: result.total,
          timestamp: Date.now()
        }
      });
    }
  };

  const handleDamageRoll = (weapon) => {
    const weaponData = weapon.weaponData || {};
    const damageBonus = calculateWeaponDamageBonus(weapon);
    const damage = weaponData.damage || '1d6';
    const notation = damageBonus > 0 ? `${damage}+${damageBonus}` : damageBonus < 0 ? `${damage}${damageBonus}` : damage;
    
    const result = roll(notation, { character, forceRoll: true });
    
    // Handle both Promise (confirmation dialog) and direct result
    if (result && typeof result.then === 'function') {
      result.then(resolvedResult => {
        if (resolvedResult && resolvedResult.rolls && resolvedResult.rolls.length > 0) {
          console.log(`[Damage Roll] ${weapon.name}: ${resolvedResult.total} ${weaponData.damageType || ''}`);
          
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
              result: resolvedResult,
              total: resolvedResult.total,
              timestamp: Date.now()
            }
          });
        }
      });
    } else if (result && result.rolls && result.rolls.length > 0) {
      console.log(`[Damage Roll] ${weapon.name}: ${result.total} ${weaponData.damageType || ''}`);
      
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
          result: result,
          total: result.total,
          timestamp: Date.now()
        }
      });
    }
  };

  const handleRemoveWeapon = (weapon) => {
    if (confirm(`Remove ${weapon.name}?`)) {
      dispatch({
        type: 'REMOVE_INVENTORY_ITEM',
        payload: {
          characterId: character.id,
          itemId: weapon.id
        }
      });
    }
  };

  if (weapons.length === 0) {
    return (
      <div className="pc-weapons-empty">
        <p className="pc-empty-message">No weapons equipped</p>
        <button 
          className="pc-add-weapon-btn"
          onClick={() => onEditItem(null)}
        >
          + Add Weapon
        </button>
      </div>
    );
  }

  return (
    <div className="pc-weapons-list">
      {weapons.map(weapon => {
        const weaponData = weapon.weaponData || {};
        const attackBonus = calculateWeaponAttackBonus(weapon);
        const damageBonus = calculateWeaponDamageBonus(weapon);
        const damage = weaponData.damage || '1d6';
        const damageType = weaponData.damageType || 'slashing';
        const properties = weaponData.properties || [];

        return (
          <div
            key={weapon.id}
            className="pc-weapon-row"
            draggable={!isEditMode}
            onDragStart={(e) => handleDragStart(e, weapon)}
          >
            <div className="pc-weapon-header">
              <label className="pc-weapon-equipped">
                <input
                  type="checkbox"
                  checked={weapon.equipped || false}
                  onChange={() => handleEquipToggle(weapon)}
                />
                <span className="pc-weapon-name">{weapon.name}</span>
              </label>
              <button
                className="pc-weapon-remove-btn"
                onClick={() => handleRemoveWeapon(weapon)}
                title="Remove weapon"
              >
                ×
              </button>
            </div>

            <div className="pc-weapon-stats">
              <span className="pc-weapon-attack">
                Attack: {attackBonus >= 0 ? '+' : ''}{attackBonus}
              </span>
              <span className="pc-weapon-damage">
                Damage: {damage}{damageBonus > 0 ? '+' : ''}{damageBonus !== 0 ? damageBonus : ''} {damageType}
              </span>
            </div>

            {properties.length > 0 && (
              <div className="pc-weapon-properties">
                {(() => {
                  const formatted = expandWeaponProperties(properties);
                  return Array.isArray(formatted.display)
                    ? formatted.display.map((prop, idx) => (
                        <span key={idx} className="pc-weapon-property">{prop}</span>
                      ))
                    : formatted.display;
                })()}
              </div>
            )}

            <div className="pc-weapon-actions">
              <button
                className="pc-weapon-roll-btn pc-attack-roll-btn"
                onClick={() => handleAttackRoll(weapon)}
              >
                ⚔️ Attack
              </button>
              <button
                className="pc-weapon-roll-btn pc-damage-roll-btn"
                onClick={() => handleDamageRoll(weapon)}
              >
                🎲 Damage
              </button>
              <button
                className="pc-weapon-edit-btn"
                onClick={() => onEditItem(weapon)}
                title="Edit weapon"
              >
                ✏️
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default WeaponsList;