/**
 * PotionTargetModal.jsx
 * Modal for selecting a target when using a healing potion
 * Allows using on self (bonus action) or giving to nearby ally (action)
 */

import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import './PotionTargetModal.css';

// Check if target is within 5ft (adjacent square, including diagonal)
const isWithin5ft = (char1, char2) => {
  if (!char1 || !char2) return false;
  if (char1.gridX === undefined || char1.gridY === undefined) return false;
  if (char2.gridX === undefined || char2.gridY === undefined) return false;
  
  const dx = Math.abs(char1.gridX - char2.gridX);
  const dy = Math.abs(char1.gridY - char2.gridY);
  
  // Within 5ft = adjacent (including diagonal) = max distance of 1
  return Math.max(dx, dy) <= 1;
};

// Check if a character is dying (0 HP but not dead)
const isCharacterDying = (character) => {
  const currentHP = character?.hitPoints?.current ?? character?.currentHp ?? character?.hp ?? 0;
  if (currentHP > 0) return false;
  
  // Only player characters have death saves
  if (!character?.isPlayer) return false;
  
  const deathSaves = character?.deathSaves || { successes: 0, failures: 0 };
  return deathSaves.failures < 3; // Still alive if less than 3 failures
};

// Check if a character is conscious (alive and not dying)
const isCharacterConscious = (character) => {
  const currentHP = character?.hitPoints?.current ?? character?.currentHp ?? character?.hp ?? 0;
  return currentHP > 0;
};

const PotionTargetModal = ({
  item,
  character,
  partyMembers = [],
  onSelectSelf,
  onSelectAlly,
  onClose,
  corner = 'bottomLeft',
  isRotated = false
}) => {
  // Get nearby allies within 5ft
  const nearbyAllies = useMemo(() => {
    return partyMembers.filter(member => {
      // Skip self
      if (member.id === character?.id) return false;
      // Skip dead characters (3 death save failures)
      const deathSaves = member?.deathSaves || { successes: 0, failures: 0 };
      if (deathSaves.failures >= 3) return false;
      // Check if within 5ft
      return isWithin5ft(character, member);
    }).map(member => ({
      ...member,
      isDying: isCharacterDying(member),
      isConscious: isCharacterConscious(member),
      currentHP: member?.hitPoints?.current ?? member?.currentHp ?? member?.hp ?? 0,
      maxHP: member?.hitPoints?.max ?? member?.maxHp ?? member?.hp ?? 0
    }));
  }, [character, partyMembers]);
  
  // Determine position based on corner
  const positionClass = corner.includes('top') ? 'position-bottom' : 'position-top';
  const horizontalClass = corner.includes('Left') ? 'align-left' : 'align-right';
  
  const modalClasses = [
    'potion-target-modal-overlay'
  ].filter(Boolean).join(' ');
  
  const contentClasses = [
    'potion-target-modal',
    positionClass,
    horizontalClass,
    isRotated ? 'rotated' : ''
  ].filter(Boolean).join(' ');
  
  return createPortal(
    <div className={modalClasses} onClick={onClose}>
      <div className={contentClasses} onClick={e => e.stopPropagation()}>
        <div className="potion-target-header">
          <span className="potion-icon">🧪</span>
          <span className="potion-title">Use {item?.name || 'Potion'}</span>
          <button className="potion-close-btn" onClick={onClose}>✕</button>
        </div>
        
        <div className="potion-target-content">
          {/* Potion Info */}
          <div className="potion-info">
            <span className="potion-effect">
              {item?.healing ? `Heals: ${item.healing}` : item?.description || 'Use this potion'}
            </span>
          </div>
          
          {/* Use on Self Option */}
          <div className="potion-target-section">
            <div className="potion-section-header">Use on Yourself</div>
            <button 
              className="potion-target-option self-option"
              onClick={onSelectSelf}
            >
              <div className="target-portrait">
                <img 
                  src={character?.images?.token || character?.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
                  alt={character?.name}
                  onError={(e) => {
                    e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                  }}
                />
              </div>
              <div className="target-info">
                <div className="target-name">{character?.name || 'You'}</div>
                <div className="target-hp">
                  HP: {character?.hitPoints?.current ?? character?.currentHp ?? '?'} / {character?.hitPoints?.max ?? character?.maxHp ?? '?'}
                </div>
              </div>
              <div className="action-cost bonus-action">
                <span className="cost-label">Bonus Action</span>
              </div>
            </button>
          </div>
          
          {/* Give to Ally Options */}
          <div className="potion-target-section">
            <div className="potion-section-header">
              Give to Nearby Ally (within 5ft)
            </div>
            
            {nearbyAllies.length === 0 ? (
              <div className="no-allies-message">
                No allies within 5ft
              </div>
            ) : (
              <div className="ally-options-list">
                {nearbyAllies.map(ally => (
                  <button
                    key={ally.id}
                    className={`potion-target-option ally-option ${ally.isDying ? 'dying' : ''}`}
                    onClick={() => onSelectAlly(ally)}
                  >
                    <div className="target-portrait">
                      <img 
                        src={ally.images?.token || ally.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
                        alt={ally.name}
                        onError={(e) => {
                          e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                        }}
                      />
                      {ally.isDying && (
                        <div className="dying-overlay">
                          <span className="dying-icon">💀</span>
                        </div>
                      )}
                    </div>
                    <div className="target-info">
                      <div className="target-name">
                        {ally.name}
                        {ally.isDying && <span className="dying-badge">DYING</span>}
                      </div>
                      <div className="target-hp">
                        HP: {ally.currentHP} / {ally.maxHP}
                        {ally.isDying && ' (Death Saves)'}
                      </div>
                    </div>
                    <div className="action-cost action">
                      <span className="cost-label">Action</span>
                      {!ally.isDying && (
                        <span className="needs-accept">Needs Accept</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        
        <div className="potion-target-footer">
          <button className="potion-cancel-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PotionTargetModal;
