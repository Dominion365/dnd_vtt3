/**
 * InventoryTab.jsx
 * Inventory tab component for GauntletPlayerHUD
 * Includes item management, gold transfer, item trading between party members,
 * and spell scroll transcription for wizards
 * Long-press on item icon opens item description popup
 */

import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { useGame } from '../../../context/GameContext';
import { useGauntletOptional } from '../../../context/GauntletContext';
import { useDragScroll } from '../../../hooks/useDragScroll';
import ItemDescriptionPopup from '../components/ItemDescriptionPopup';
import PotionTargetModal from '../components/PotionTargetModal';
import GoldTransferPopup from '../components/GoldTransferPopup';
import { getItemType, getEquipSlotForItem } from '../../../utils/itemUtils';
import { getSpellScribingRule } from '../../../utils/spellScrollRules';
import {
  getMissionById,
  formatMissionProgress,
  getDifficultyColor
} from '../../Gauntlet/RestPhase/sponsors/MissionData';

// getEquipSlotForItem moved to itemUtils.js

// Check if an item is currently equipped
export const isItemEquipped = (character, item) => {
  if (!character?.equipment || !item) return false;

  const equipment = character.equipment;

  // Check all equipment slots
  for (const slot of ['mainHand', 'offHand', 'armor', 'shield', 'headband', 'necklace',
    'cloak', 'gloves', 'ring1', 'ring2', 'belt', 'boots']) {
    if (equipment[slot]?.id === item.id) {
      return slot;
    }
  }

  // Check wondrous items array
  if (equipment.wondrous?.some(w => w.id === item.id)) {
    return 'wondrous';
  }

  return false;
};

// Draggable Modal Hook - for touch/mouse drag support on modals
const useDraggableModal = (initialPosition = null) => {
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const modalRef = useRef(null);

  const handleDragStart = useCallback((clientX, clientY) => {
    if (!modalRef.current) return;

    const rect = modalRef.current.getBoundingClientRect();
    setDragOffset({
      x: clientX - rect.left,
      y: clientY - rect.top
    });
    setIsDragging(true);

    // Initialize position if not already set
    if (!position) {
      setPosition({ x: rect.left, y: rect.top });
    }
  }, [position]);

  const handleDragMove = useCallback((clientX, clientY) => {
    if (!isDragging) return;

    const newX = clientX - dragOffset.x;
    const newY = clientY - dragOffset.y;

    // Keep modal within viewport bounds
    const maxX = window.innerWidth - (modalRef.current?.offsetWidth || 350);
    const maxY = window.innerHeight - (modalRef.current?.offsetHeight || 400);

    setPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    });
  }, [isDragging, dragOffset]);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Mouse event handlers
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    handleDragStart(e.clientX, e.clientY);
  }, [handleDragStart]);

  // Touch event handlers
  const handleTouchStart = useCallback((e) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      handleDragStart(touch.clientX, touch.clientY);
    }
  }, [handleDragStart]);

  // Global move/end handlers
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => {
      handleDragMove(e.clientX, e.clientY);
    };

    const handleMouseUp = () => {
      handleDragEnd();
    };

    const handleTouchMove = (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        handleDragMove(touch.clientX, touch.clientY);
      }
    };

    const handleTouchEnd = () => {
      handleDragEnd();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  return {
    modalRef,
    position,
    isDragging,
    handleMouseDown,
    handleTouchStart,
    modalStyle: position ? {
      position: 'fixed',
      left: `${position.x}px`,
      top: `${position.y}px`,
      right: 'auto',
      bottom: 'auto',
      transform: 'none'
    } : {}
  };
};

// Spell Transcription Modal Component (for Wizards copying scrolls to spellbook)
const SpellTranscribeModal = ({ character, item, onClose, onTranscribe, dispatch }) => {
  const [isTranscribing, setIsTranscribing] = useState(false);

  // Get the spell data from the scroll
  const spellName = item.spellData?.name || item.spell?.name || item.spellName || item.name
    ?.replace(/^Spell Scroll:\s*/i, '')
    .replace(/^Scroll of\s*/i, '') || 'Unknown Spell';
  const scribingRule = getSpellScribingRule(item);
  const spellLevel = scribingRule.level;
  const copyCost = scribingRule.cost;
  const copyTime = scribingRule.time;

  // Get character gold
  const characterGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  const canAfford = characterGold >= copyCost;

  // Check if wizard already knows this spell
  const knownSpells = character?.spellcasting?.knownSpells || [];
  const alreadyKnown = knownSpells.some(spell =>
    spell.name?.toLowerCase() === spellName.toLowerCase()
  );

  const handleTranscribe = () => {
    if (!canAfford || alreadyKnown) return;

    setIsTranscribing(true);

    // Simulate transcription (instant in game, but the time/cost is represented)
    setTimeout(() => {
      onTranscribe(item, copyCost);
      setIsTranscribing(false);
      onClose();
    }, 500);
  };

  return (
    <div className="gold-transfer-modal-overlay" onClick={onClose}>
      <div className="gold-transfer-modal spell-transcribe-modal" onClick={e => e.stopPropagation()}>
        <div className="gold-transfer-header">
          <span className="gold-transfer-title">📜 Copy to Spellbook</span>
          <button className="gold-transfer-close" onClick={onClose}>✕</button>
        </div>

        <div className="gold-transfer-content">
          <div className="spell-transcribe-info">
            <div className="spell-transcribe-icon">📜</div>
            <div className="spell-transcribe-details">
              <div className="spell-transcribe-name">{spellName}</div>
              <div className="spell-transcribe-level">
                {spellLevel === 0 ? 'Cantrip' : `Level ${spellLevel} Spell`}
              </div>
            </div>
          </div>

          <div className="spell-transcribe-costs">
            <div className="spell-transcribe-row">
              <span className="spell-transcribe-label">💰 Gold Cost:</span>
              <span className={`spell-transcribe-value ${!canAfford ? 'cannot-afford' : ''}`}>
                {copyCost} gp {!canAfford && `(You have ${characterGold} gp)`}
              </span>
            </div>
            <div className="spell-transcribe-row">
              <span className="spell-transcribe-label">Scribing Time:</span>
              <span className="spell-transcribe-value">{copyTime}</span>
            </div>
          </div>

          {alreadyKnown && (
            <div className="spell-transcribe-warning">
              ⚠️ You already know this spell!
            </div>
          )}

          {!canAfford && !alreadyKnown && (
            <div className="spell-transcribe-warning">
              ⚠️ Not enough gold to transcribe this spell.
            </div>
          )}

          <div className="spell-transcribe-note">
            <strong>Gauntlet:</strong> The listed scribing time resolves during rest. The spell is permanently
            added to the spellbook, the gold is spent, and the scroll is consumed.
          </div>
        </div>

        <div className="gold-transfer-actions">
          <button className="gold-transfer-cancel" onClick={onClose}>
            Cancel
          </button>
          <button
            className={`gold-transfer-send ${(!canAfford || alreadyKnown || isTranscribing) ? 'disabled' : ''}`}
            onClick={handleTranscribe}
            disabled={!canAfford || alreadyKnown || isTranscribing}
          >
            {isTranscribing ? '📝 Transcribing...' : `📝 Copy for ${copyCost} gp`}
          </button>
        </div>
      </div>
    </div>
  );
};

// Item Transfer Modal Component
const ItemTransferModal = ({ character, item, partyMembers, onClose, onTransfer }) => {
  const [selectedRecipient, setSelectedRecipient] = useState(null);
  const [transferQuantity, setTransferQuantity] = useState(item?.quantity || 1);
  const { modalRef, position, isDragging, handleMouseDown, handleTouchStart, modalStyle } = useDraggableModal();

  const otherMembers = partyMembers.filter(m => m.id !== character?.id);
  const isStackable = (item?.quantity || 1) > 1;

  const handleTransfer = () => {
    if (!selectedRecipient) return;
    onTransfer(selectedRecipient, item, transferQuantity);
    onClose();
  };

  return (
    <div className="gold-transfer-modal-overlay" onClick={onClose}>
      <div
        ref={modalRef}
        className={`gold-transfer-modal ${isDragging ? 'dragging' : ''}`}
        style={modalStyle}
        onClick={e => e.stopPropagation()}
      >
        <div
          className="gold-transfer-header draggable"
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          <span className="gold-transfer-title">📦 Trade Item</span>
          <button className="gold-transfer-close" onClick={onClose} onMouseDown={e => e.stopPropagation()}>✕</button>
        </div>

        <div className="gold-transfer-content">
          <div className="gold-transfer-balance">
            Trading: <strong>{item?.name || 'Unknown Item'}</strong>
            {isStackable && <span className="item-total-qty"> (Total: {item.quantity})</span>}
          </div>

          {isStackable && (
            <div className="gold-transfer-section">
              <div className="gold-transfer-label">Quantity to send: {transferQuantity}</div>
              <div className="gold-transfer-input-row">
                <input
                  type="range"
                  min="1"
                  max={item.quantity}
                  value={transferQuantity}
                  onChange={(e) => setTransferQuantity(parseInt(e.target.value))}
                  className="gold-transfer-slider"
                />
                <input
                  type="number"
                  min="1"
                  max={item.quantity}
                  value={transferQuantity}
                  onChange={(e) => setTransferQuantity(Math.max(1, Math.min(item.quantity, parseInt(e.target.value) || 1)))}
                  className="gold-transfer-number"
                />
              </div>
            </div>
          )}

          <div className="gold-transfer-section">
            <div className="gold-transfer-label">Send to:</div>
            <div className="gold-transfer-recipients">
              {otherMembers.length === 0 ? (
                <div className="gold-transfer-empty">No other party members</div>
              ) : (
                otherMembers.map(member => (
                  <div
                    key={member.id}
                    className={`gold-transfer-recipient ${selectedRecipient === member.id ? 'selected' : ''}`}
                    onClick={() => setSelectedRecipient(member.id)}
                  >
                    <div className="recipient-portrait">
                      <img
                        src={member.images?.token || member.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
                        alt={member.name}
                        onError={(e) => {
                          e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                        }}
                      />
                    </div>
                    <div className="recipient-info">
                      <div className="recipient-name">{member.name}</div>
                      <div className="recipient-gold">{member.class || 'Adventurer'}</div>
                    </div>
                    {selectedRecipient === member.id && (
                      <div className="recipient-check">✓</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="gold-transfer-actions">
          <button className="gold-transfer-cancel" onClick={onClose}>
            Cancel
          </button>
          <button
            className={`gold-transfer-send ${!selectedRecipient ? 'disabled' : ''}`}
            onClick={handleTransfer}
            disabled={!selectedRecipient}
          >
            Trade {item?.name || 'Item'}
          </button>
        </div>
      </div>
    </div>
  );
};
// Check if character is a wizard (for spell transcription)
const isWizardClass = (character) => {
  const charClass = (character?.characterClass || character?.class || '').toLowerCase();
  return charClass.includes('wizard');
};

const isSpellScroll = (item) => {
  if (!item) return false;
  const itemType = (item.type || '').toLowerCase();
  const itemSubtype = (item.subtype || '').toLowerCase();
  const itemName = (item.name || '').toLowerCase();

  return item._isSpellScroll === true ||
    item.isSpellScroll === true ||
    Boolean(item.spellData) ||
    itemSubtype === 'spell scroll' ||
    itemName.includes('spell scroll') ||
    (itemType === 'scroll' && itemName.includes('scroll of'));
};

// Check if item is a spell scroll that can be copied
const isTranscribableScroll = (item) => isSpellScroll(item) && item.wizardCopyable !== false;

const getSpellFromScroll = (item) => {
  if (!isSpellScroll(item)) return null;
  const originalItem = item._compendiumSource?.original;
  const sourceSpell = item.spellData ||
    originalItem?.spellData ||
    originalItem?._compendiumSource?.original ||
    item.spell ||
    originalItem?.spell ||
    {};
  const spellName = sourceSpell.name || item.spellName || item.name
    ?.replace(/^Spell Scroll:\s*/i, '')
    .replace(/^Scroll of\s*/i, '') || 'Unknown Spell';

  return {
    ...sourceSpell,
    name: spellName,
    level: sourceSpell.level ?? item.spellLevel ?? 0,
    school: sourceSpell.school || item.school || 'unknown',
    entries: sourceSpell.entries || item.entries || (item.effect ? [item.effect] : []),
    _castFromScroll: true,
    _scrollItemId: item.id,
    _scrollItemName: item.name
  };
};

// Check if item is a consumable that can be used
const isConsumable = (item) => {
  if (!item) return false;
  const itemType = (item.type || '').toLowerCase();
  const itemName = (item.name || '').toLowerCase();

  // Check for potion type (P = Potion in 5eTools format)
  if (itemType === 'p' || itemType.startsWith('p|')) return true;
  if (itemType === 'consumable' || itemType === 'potion') return true;
  if (itemName.includes('potion')) return true;
  if (item.healing) return true; // Has healing property

  return false;
};

// Check if item is a healing potion specifically (can be given to others)
const isHealingPotion = (item) => {
  if (!item) return false;
  const itemName = (item.name || '').toLowerCase();

  // Must have healing property AND be a potion
  if (!item.healing) return false;

  // Check if it's a potion type or has potion in name
  const itemType = (item.type || '').toLowerCase();
  if (itemType === 'p' || itemType.startsWith('p|')) return true;
  if (itemType === 'consumable' || itemType === 'potion') return true;
  if (itemName.includes('potion')) return true;
  if (itemName.includes('healing')) return true;

  return false;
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

// Check if item is ammunition
const isAmmunition = (item) => {
  if (!item) return false;
  const itemType = (item.type || '').toLowerCase();
  const itemName = (item.name || '').toLowerCase();

  // Check for ammunition types
  if (itemType === 'a' || itemType.startsWith('a|')) return true; // A = Ammunition in 5eTools
  if (item.ammunitionType) return true;
  if (itemName.includes('arrow') || itemName.includes('bolt') || itemName.includes('bullet')) return true;
  if (itemName.includes('quiver') && item.quantity) return true;

  return false;
};

// Mission Display Component (single line with long-press for details)
const MissionDisplayRow = ({
  mission,
  progress,
  type, // 'personal' or 'group'
  factionId,
  onCancel,
  canCancel,
  inCombat,
  onLongPress,
  isLocked
}) => {
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);

  if (!mission) return null;

  const progressText = formatMissionProgress(mission, progress);
  const difficultyColor = getDifficultyColor(mission.difficulty);
  const isComplete = progress?.completed === true ||
    (typeof mission.trigger?.target === 'number' && (progress?.current || 0) >= mission.trigger.target);

  const handleTouchStart = () => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      onLongPress?.(mission, progress, type);
    }, 500);
  };

  const handleTouchEnd = (e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (isLongPressRef.current) {
      e.preventDefault();
    }
    isLongPressRef.current = false;
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      onLongPress?.(mission, progress, type);
    }, 500);
  };

  const handleMouseUp = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    isLongPressRef.current = false;
  };

  const handleMouseLeave = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <div
      className={`mission-display-row ${type} ${isComplete ? 'completed' : ''} ${isLocked ? 'locked' : ''}`}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      title="Hold for mission details"
    >
      <span className="mission-type-icon">
        {type === 'personal' ? '🎯' : '👥'}
      </span>
      <span className="mission-icon">{mission.icon || '📋'}</span>
      <span className="mission-name">{mission.shortDescription || mission.name}</span>
      <span className="mission-progress" style={{ color: difficultyColor }}>
        {isComplete ? '✓' : progressText}
      </span>
      {isLocked && (
        <span className="mission-locked-icon" title="Locked during combat">🔒</span>
      )}
      {canCancel && !isLocked && (
        <button
          className={`mission-cancel-btn ${inCombat ? 'warning' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onCancel?.(mission, type);
          }}
          title={inCombat ? "⚠️ Cancelling now counts as FAILED!" : "Cancel mission"}
        >
          ✕
        </button>
      )}
    </div>
  );
};

// Mission Cancel Confirmation Modal
const MissionCancelConfirmModal = ({ mission, inCombat, onConfirm, onClose }) => {
  if (!mission) return null;

  return (
    <div className="gold-transfer-modal-overlay" onClick={onClose}>
      <div className="gold-transfer-modal mission-cancel-modal" onClick={e => e.stopPropagation()}>
        <div className="gold-transfer-header warning">
          <span className="gold-transfer-title">⚠️ Cancel Mission?</span>
          <button className="gold-transfer-close" onClick={onClose}>✕</button>
        </div>

        <div className="gold-transfer-content">
          <div className="mission-cancel-info">
            <span className="mission-cancel-icon">{mission.icon || '📋'}</span>
            <span className="mission-cancel-name">{mission.name}</span>
          </div>

          {inCombat && (
            <div className="mission-cancel-warning">
              <strong>⚠️ COMBAT IN PROGRESS!</strong>
              <p>Cancelling this mission now will count as a <strong>FAILED</strong> mission!</p>
              <div className="mission-penalties">
                <div className="penalty-row">
                  <span>Crowd Favor:</span>
                  <span className="penalty-value">{mission.penalties?.crowdFavor || -5}</span>
                </div>
                <div className="penalty-row">
                  <span>Faction Standing:</span>
                  <span className="penalty-value">{mission.penalties?.factionStanding || -5}</span>
                </div>
              </div>
            </div>
          )}

          {!inCombat && (
            <div className="mission-cancel-safe">
              <p>You can cancel this mission without penalty before combat starts.</p>
            </div>
          )}
        </div>

        <div className="gold-transfer-actions">
          <button className="gold-transfer-cancel" onClick={onClose}>
            Keep Mission
          </button>
          <button
            className={`gold-transfer-send ${inCombat ? 'danger' : ''}`}
            onClick={() => {
              onConfirm(mission, inCombat);
              onClose();
            }}
          >
            {inCombat ? '⚠️ Cancel (Fail)' : 'Cancel Mission'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Inventory Tab Component
const InventoryTab = ({ character, partyMembers = [], dispatch, corner = 'bottomLeft', isRotated = false, hudRef }) => {
  const { state } = useGame();
  const gauntlet = useGauntletOptional();
  const inventoryRef = useRef(null);
  const [showGoldTransfer, setShowGoldTransfer] = useState(false);
  const [showItemTransfer, setShowItemTransfer] = useState(null);
  const [showSpellTranscribe, setShowSpellTranscribe] = useState(null);
  const [showItemDescription, setShowItemDescription] = useState(null);
  const [showPotionTargetModal, setShowPotionTargetModal] = useState(null);
  const [showMissionDetail, setShowMissionDetail] = useState(null);
  const [showMissionCancelConfirm, setShowMissionCancelConfirm] = useState(null);

  // Long-press handling refs
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);

  // Long-press handlers for item icons
  const handleItemIconTouchStart = (item, e) => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setShowItemDescription(item);
    }, 500); // 500ms for long-press
  };

  const handleItemIconTouchEnd = (e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    // Prevent default only if it was a long press (to avoid closing immediately)
    if (isLongPressRef.current) {
      e.preventDefault();
    }
    isLongPressRef.current = false;
  };

  const handleItemIconMouseDown = (item, e) => {
    e.preventDefault();
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setShowItemDescription(item);
    }, 500);
  };

  const handleItemIconMouseUp = (e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    isLongPressRef.current = false;
  };

  const handleItemIconMouseLeave = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleDragStart = (e, item) => {
    const payload = {
      item,
      source: 'InventoryTab'
    };
    // Set drag data for equipment slots to consume
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';

    // Set global drag data for cross-component compatibility (e.g., Equipment Panel or Character Sheet)
    window.globalDragData = JSON.stringify(payload);
  };

  const handleDragEnd = () => {
    window.globalDragData = null;
  };

  // Add drag scroll to inventory list
  useDragScroll({
    containerRef: inventoryRef,
    enabled: true,
    friction: 0.95,
    threshold: 5
  });

  // Memoize wizard check - MUST be before any early returns to maintain hook order
  const characterIsWizard = useMemo(() => isWizardClass(character), [character]);

  if (!character) {
    return <div className="chat-message system">Assign a character to view inventory.</div>;
  }

  const items = character.inventory?.items || [];

  // Check for gold in multiple places - need to check BOTH state.characters (tokens) 
  // AND state.playerCharacters (source of truth for currency updates)
  // This fixes the bug where UPDATE_PC_CURRENCY updates playerCharacters but not state.characters
  const tokenGold = character.inventory?.gold || character.inventory?.gp || character.gold || 0;

  // Also check playerCharacters Map directly (this is where UPDATE_PC_CURRENCY updates gold)
  const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
  const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;

  // Use the higher value (in case one source is outdated)
  const characterGold = Math.max(tokenGold, pcMapGold);

  const partyGold = gauntlet?.state?.partyGold || state.gauntletState?.partyGold || 0;
  // In VTT mode, always show character gold (even if 0)
  // In Gauntlet mode, fall back to party gold if character has no gold
  const isGauntletModeForGold = state.gauntletModeActive || false;
  const gold = isGauntletModeForGold
    ? (characterGold > 0 ? characterGold : partyGold)
    : characterGold;

  // Get character's individual sponsor tokens (stored in inventory or sponsorTokens property)
  const charTokensFromInventory = character.inventory?.sponsorTokens || character.sponsorTokens || {};
  const pcTokensFromMap = pcFromMap?.inventory?.sponsorTokens || pcFromMap?.sponsorTokens || {};
  const characterTokens = {
    green: Math.max(charTokensFromInventory.green || 0, pcTokensFromMap.green || 0),
    blue: Math.max(charTokensFromInventory.blue || 0, pcTokensFromMap.blue || 0),
    red: Math.max(charTokensFromInventory.red || 0, pcTokensFromMap.red || 0)
  };

  // Check if we're in gauntlet mode to show tokens
  const isGauntletMode = state.gauntletModeActive || false;

  // Check if combat is active
  const inCombat = state.combatState === 'active' || state.combatState === 'rolling_initiative';

  // Get character's crowd favor
  const characterCrowdFavor = character?.id ? state.crowdFavor?.[character.id]?.current : 0;
  const crowdFavor = characterCrowdFavor || 0;

  // Get mission state from gauntlet state
  const missionState = state.gauntletState?.missionState || gauntlet?.state?.missionState || {};
  const personalMissionData = character?.id ? missionState.personalMissions?.[character.id] : null;
  const groupMissionData = missionState.groupMission;

  // Get the actual mission objects
  const personalMission = personalMissionData?.selectedMissionId
    ? getMissionById(personalMissionData.selectedMissionId)
    : null;
  const groupMission = groupMissionData?.selectedMissionId
    ? getMissionById(groupMissionData.selectedMissionId)
    : null;

  // Handle mission cancel
  const handleMissionCancel = (mission, applyPenalty) => {
    if (!dispatch || !character) return;

    dispatch({
      type: 'CANCEL_PERSONAL_MISSION',
      payload: {
        characterId: character.id,
        missionId: mission.id,
        applyPenalty: applyPenalty,
        penalties: applyPenalty ? mission.penalties : null
      }
    });

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: applyPenalty
          ? `abandoned mission "${mission.name}" during combat! (Mission Failed)`
          : `cancelled mission "${mission.name}"`,
        type: applyPenalty ? 'system' : 'system',
        timestamp: Date.now()
      }
    });
  };

  // Handle mission detail popup (long-press)
  const handleMissionLongPress = (mission, progress, type) => {
    setShowMissionDetail({ mission, progress, type });
  };

  // Handle gold transfer
  const handleGoldTransfer = (recipientId, amount) => {
    if (!dispatch) return;

    dispatch({
      type: 'TRANSFER_GOLD',
      payload: {
        fromId: character.id,
        toId: recipientId,
        amount: amount
      }
    });

    // Find recipient name for chat message
    const recipient = partyMembers.find(m => m.id === recipientId);
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `sent ${amount} GP to ${recipient?.name || 'party member'}`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  // Handle item transfer
  const handleItemTransfer = (recipientId, item, quantity = null) => {
    if (!dispatch) return;

    dispatch({
      type: 'TRANSFER_ITEM',
      payload: {
        fromId: character.id,
        toId: recipientId,
        itemId: item.id,
        quantity: quantity
      }
    });

    // Find recipient name for chat message
    const recipient = partyMembers.find(m => m.id === recipientId);
    const quantityStr = quantity && quantity > 1 ? `x${quantity} ` : '';
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `traded ${quantityStr}${item.name} to ${recipient?.name || 'party member'}`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  // Handle equip item
  const handleEquip = (item) => {
    if (!dispatch) return;

    let slot = getEquipSlotForItem(item);
    if (!slot) return;

    // Handle ring slots - check if ring1 is occupied
    if (slot === 'ring1' && character.equipment?.ring1) {
      slot = 'ring2';
    }

    dispatch({
      type: 'EQUIP_ITEM',
      payload: {
        characterId: character.id,
        item: item,
        slot: slot
      }
    });

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `equipped ${item.name}`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  // Handle unequip item
  const handleUnequip = (item, slot) => {
    if (!dispatch) return;

    dispatch({
      type: 'UNEQUIP_ITEM',
      payload: {
        characterId: character.id,
        slot: slot,
        itemId: item.id
      }
    });

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `unequipped ${item.name}`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  // Handle spell transcription (wizard copying scroll to spellbook)
  const handleSpellTranscribe = (item, cost) => {
    if (!dispatch || !character) return;

    const scrollSpell = getSpellFromScroll(item);
    const spellName = scrollSpell?.name || 'Unknown Spell';

    // Dispatch the transcribe action
    dispatch({
      type: 'TRANSCRIBE_SPELL_SCROLL',
      payload: {
        characterId: character.id,
        scrollItem: item,
        spellName: spellName,
        spellLevel: scrollSpell?.level ?? 0,
        school: scrollSpell?.school || 'unknown',
        cost: cost
      }
    });

    // Add chat message
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `transcribed ${spellName} to their spellbook for ${cost} gp`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  const handleCastSpellScroll = (item) => {
    if (!dispatch || !character) return;
    const spell = getSpellFromScroll(item);
    if (!spell || !item.id) return;

    dispatch({
      type: 'START_SPELL_TARGETING',
      payload: {
        spell,
        slotLevel: spell.level || 0,
        casterId: character.id,
        casterName: character.name,
        hudCorner: corner
      }
    });

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `reads ${item.name} and begins casting ${spell.name}...`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  // Handle using a consumable item (potion)
  const handleUseConsumable = (item) => {
    if (!dispatch || !character) return;

    // If it's a healing potion, show the target selection modal
    if (isHealingPotion(item)) {
      setShowPotionTargetModal(item);
      return;
    }

    // For non-healing consumables, use directly on self
    dispatch({
      type: 'USE_CONSUMABLE',
      payload: {
        characterId: character.id,
        item: item,
        healing: item.healing || null
      }
    });

    // Add chat message about using the item
    let message = `used ${item.name}`;
    if (item.healing) {
      message += ` (Heals: ${item.healing})`;
    }

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: message,
        type: 'action',
        timestamp: Date.now()
      }
    });
  };

  // Handle using potion on self (from target modal)
  const handlePotionUseSelf = () => {
    if (!dispatch || !character || !showPotionTargetModal) return;

    const item = showPotionTargetModal;

    dispatch({
      type: 'USE_CONSUMABLE',
      payload: {
        characterId: character.id,
        item: item,
        healing: item.healing || null
      }
    });

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `used ${item.name} (Heals: ${item.healing})`,
        type: 'action',
        timestamp: Date.now()
      }
    });

    setShowPotionTargetModal(null);
  };

  // Handle giving potion to ally (from target modal)
  const handlePotionGiveToAlly = (ally) => {
    if (!dispatch || !character || !showPotionTargetModal) return;

    const item = showPotionTargetModal;

    // Check if ally is dying/unconscious - if so, give directly without needing acceptance
    if (ally.isDying) {
      // Directly give potion to dying ally (no acceptance needed)
      dispatch({
        type: 'GIVE_POTION_TO_ALLY',
        payload: {
          giverId: character.id,
          targetId: ally.id,
          item: item,
          healing: item.healing
        }
      });

      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: character.name,
          content: `administered ${item.name} to ${ally.name} who was dying!`,
          type: 'action',
          timestamp: Date.now()
        }
      });
    } else {
      // Conscious ally - need to offer and wait for acceptance
      dispatch({
        type: 'OFFER_POTION_TO_ALLY',
        payload: {
          giverId: character.id,
          targetId: ally.id,
          item: item,
          giverName: character.name,
          giverToken: character.images?.token || character.tokenPath || null
        }
      });

      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: character.name,
          content: `offers ${item.name} to ${ally.name}`,
          type: 'action',
          timestamp: Date.now()
        }
      });
    }

    setShowPotionTargetModal(null);
  };

  return (
    <div className="inventory-tab-content" ref={inventoryRef}>
      <div className="inventory-header">
        <span>Inventory</span>
        <div className="inventory-resources-section">
          <div className="inventory-gold-section">
            <span className="inventory-gold">💰 {gold} gp</span>
            <button
              className="inventory-send-gold-btn"
              onClick={() => setShowGoldTransfer(true)}
              title="Send gold to party member"
            >
              📤
            </button>
          </div>
          {/* Sponsor Tokens - Only show in Gauntlet mode */}
          {isGauntletMode && (
            <div className="inventory-tokens-section">
              <span className="inventory-token green" title="Green Tokens (Nature/Healing)">
                🌿 {characterTokens.green}
              </span>
              <span className="inventory-token blue" title="Blue Tokens (Magic/Arcane)">
                💎 {characterTokens.blue}
              </span>
              <span className="inventory-token red" title="Red Tokens (Combat/Strength)">
                🔴 {characterTokens.red}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Missions Section - Gauntlet Mode Only */}
      {isGauntletMode && (
        <div className="inventory-missions-section">
          {/* Compact Crowd Favor Display */}
          <div className="crowd-favor-compact inventory-favor">
            <span className="crowd-favor-icon">🏟️</span>
            <div className="crowd-favor-bar-compact">
              <div
                className="crowd-favor-fill-compact"
                style={{ width: `${Math.min(100, crowdFavor)}%` }}
              />
            </div>
            <span className="crowd-favor-value-compact">{crowdFavor}</span>
          </div>

          {/* Personal Mission Display */}
          {personalMission && (
            <MissionDisplayRow
              mission={personalMission}
              progress={personalMissionData?.progress}
              type="personal"
              factionId={personalMissionData?.factionId}
              onCancel={(mission) => setShowMissionCancelConfirm({ mission, type: 'personal' })}
              canCancel={true}
              inCombat={inCombat}
              onLongPress={handleMissionLongPress}
              isLocked={personalMissionData?.lockedIn && inCombat}
            />
          )}

          {/* Group Mission Display */}
          {groupMission && (
            <MissionDisplayRow
              mission={groupMission}
              progress={groupMissionData?.progress}
              type="group"
              factionId={groupMissionData?.factionId}
              canCancel={false}
              inCombat={inCombat}
              onLongPress={handleMissionLongPress}
              isLocked={true} // Group missions always locked during combat
            />
          )}

          {/* No missions selected message */}
          {!personalMission && !groupMission && (
            <div className="no-missions-message">
              No active missions. Visit sponsors to select missions!
            </div>
          )}
        </div>
      )}

      <div className="inventory-list" data-tutorial-id="inventory-list">
        {items.length === 0 ? (
          <div className="chat-message system">Inventory is empty.</div>
        ) : (
          items.map((item, i) => {
            const equippedSlot = isItemEquipped(character, item);
            const isEquipped = !!equippedSlot;
            const canEquip = !!getEquipSlotForItem(item);

            return (
              <div
                key={item.id || i}
                className={`inventory-item ${item.rarity || ''} ${isEquipped ? 'equipped' : ''}`}
                draggable="true"
                onDragStart={(e) => handleDragStart(e, item)}
                onDragEnd={handleDragEnd}
              >
                <div
                  className="inventory-item-icon long-press-target"
                  onMouseDown={(e) => handleItemIconMouseDown(item, e)}
                  onMouseUp={handleItemIconMouseUp}
                  onMouseLeave={handleItemIconMouseLeave}
                  onTouchStart={(e) => handleItemIconTouchStart(item, e)}
                  onTouchEnd={handleItemIconTouchEnd}
                  title="Hold for item details"
                >
                  {item.icon || '📦'}
                </div>
                <div className="inventory-item-details">
                  <div className="inventory-item-name">
                    {item.name}
                    {isEquipped && <span className="equipped-badge">✓</span>}
                  </div>
                  <div className="inventory-item-desc">{item.description || item.type}</div>
                </div>
                {item.quantity > 1 && (
                  <div className="inventory-item-qty">x{item.quantity}</div>
                )}
                <div className="inventory-item-actions">
                  {canEquip && (
                    isEquipped ? (
                      <button
                        className="inv-action-btn unequip"
                        onClick={() => handleUnequip(item, equippedSlot)}
                      >
                        Unequip
                      </button>
                    ) : (
                      <button
                        className="inv-action-btn equip"
                        onClick={() => handleEquip(item)}
                      >
                        Equip
                      </button>
                    )
                  )}
                  {/* Use button for consumables (potions) */}
                  {isConsumable(item) && (
                    <button
                      className="inv-action-btn use"
                      onClick={() => handleUseConsumable(item)}
                      title={item.healing ? `Heals: ${item.healing}` : 'Use this item'}
                    >
                      Use
                    </button>
                  )}
                  {isSpellScroll(item) && (
                    <button
                      className="inv-action-btn cast-scroll"
                      onClick={() => handleCastSpellScroll(item)}
                      title="Cast the spell without using a spell slot"
                    >
                      Cast
                    </button>
                  )}
                  {/* Copy button for spell scrolls (Wizard only) */}
                  {characterIsWizard && isTranscribableScroll(item) && (
                    <button
                      className="inv-action-btn copy"
                      onClick={() => setShowSpellTranscribe(item)}
                      title="Copy spell to spellbook"
                    >
                      Copy
                    </button>
                  )}
                  <button
                    className="inv-action-btn trade"
                    onClick={() => setShowItemTransfer(item)}
                  >
                    Trade
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Gold Transfer Popup */}
      {showGoldTransfer && (
        <GoldTransferPopup
          character={character}
          partyMembers={partyMembers}
          onClose={() => setShowGoldTransfer(false)}
          onTransfer={handleGoldTransfer}
          corner={corner}
          isRotated={isRotated}
          anchorRef={hudRef}
        />
      )}

      {/* Item Transfer Modal */}
      {showItemTransfer && (
        <ItemTransferModal
          character={character}
          item={showItemTransfer}
          partyMembers={partyMembers}
          onClose={() => setShowItemTransfer(null)}
          onTransfer={handleItemTransfer}
        />
      )}

      {/* Spell Transcribe Modal (Wizard only) */}
      {showSpellTranscribe && (
        <SpellTranscribeModal
          character={character}
          item={showSpellTranscribe}
          onClose={() => setShowSpellTranscribe(null)}
          onTranscribe={handleSpellTranscribe}
          dispatch={dispatch}
        />
      )}

      {/* Item Description Popup (long-press) */}
      {showItemDescription && (
        <ItemDescriptionPopup
          item={showItemDescription}
          corner={corner}
          isRotated={isRotated}
          onClose={() => setShowItemDescription(null)}
        />
      )}

      {/* Potion Target Selection Modal */}
      {showPotionTargetModal && (
        <PotionTargetModal
          item={showPotionTargetModal}
          character={character}
          partyMembers={partyMembers}
          onSelectSelf={handlePotionUseSelf}
          onSelectAlly={handlePotionGiveToAlly}
          onClose={() => setShowPotionTargetModal(null)}
          corner={corner}
          isRotated={isRotated}
        />
      )}

      {/* Mission Cancel Confirmation Modal */}
      {showMissionCancelConfirm && (
        <MissionCancelConfirmModal
          mission={showMissionCancelConfirm.mission}
          inCombat={inCombat}
          onConfirm={handleMissionCancel}
          onClose={() => setShowMissionCancelConfirm(null)}
        />
      )}

      {/* Mission Detail Popup (long-press) */}
      {showMissionDetail && (
        <div className="gold-transfer-modal-overlay" onClick={() => setShowMissionDetail(null)}>
          <div className="gold-transfer-modal mission-detail-modal" onClick={e => e.stopPropagation()}>
            <div className="gold-transfer-header">
              <span className="gold-transfer-title">
                {showMissionDetail.type === 'personal' ? '🎯 Personal Mission' : '👥 Group Mission'}
              </span>
              <button className="gold-transfer-close" onClick={() => setShowMissionDetail(null)}>✕</button>
            </div>

            <div className="gold-transfer-content">
              <div className="mission-detail-header">
                <span className="mission-detail-icon">{showMissionDetail.mission.icon || '📋'}</span>
                <div className="mission-detail-title">
                  <div className="mission-detail-name">{showMissionDetail.mission.name}</div>
                  <div
                    className="mission-detail-difficulty"
                    style={{ color: getDifficultyColor(showMissionDetail.mission.difficulty) }}
                  >
                    {showMissionDetail.mission.difficulty?.toUpperCase()}
                  </div>
                </div>
              </div>

              <div className="mission-detail-description">
                {showMissionDetail.mission.description}
              </div>

              {/* Progress */}
              <div className="mission-detail-progress">
                <div className="mission-detail-progress-label">Progress:</div>
                <div className="mission-detail-progress-value">
                  {formatMissionProgress(showMissionDetail.mission, showMissionDetail.progress)}
                </div>
              </div>

              {/* Rewards */}
              <div className="mission-detail-rewards">
                <div className="mission-detail-section-title">✨ Rewards:</div>
                <div className="mission-detail-reward-list">
                  {showMissionDetail.mission.rewards?.crowdFavor && (
                    <span className="reward-item">🏟️ +{showMissionDetail.mission.rewards.crowdFavor} Favor</span>
                  )}
                  {showMissionDetail.mission.rewards?.gold && (
                    <span className="reward-item">💰 +{showMissionDetail.mission.rewards.gold} Gold</span>
                  )}
                  {showMissionDetail.mission.rewards?.crowdFavorAll && (
                    <span className="reward-item">🏟️ +{showMissionDetail.mission.rewards.crowdFavorAll} Favor (All)</span>
                  )}
                  {showMissionDetail.mission.rewards?.partyGold && (
                    <span className="reward-item">💰 +{showMissionDetail.mission.rewards.partyGold} Party Gold</span>
                  )}
                </div>
              </div>

              {/* Penalties */}
              <div className="mission-detail-penalties">
                <div className="mission-detail-section-title">⚠️ Failure Penalties:</div>
                <div className="mission-detail-penalty-list">
                  {showMissionDetail.mission.penalties?.crowdFavor && (
                    <span className="penalty-item">🏟️ {showMissionDetail.mission.penalties.crowdFavor} Favor</span>
                  )}
                  {showMissionDetail.mission.penalties?.factionStanding && (
                    <span className="penalty-item">📉 {showMissionDetail.mission.penalties.factionStanding} Standing</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryTab;
